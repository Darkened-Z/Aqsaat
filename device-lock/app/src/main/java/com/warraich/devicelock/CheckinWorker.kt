package com.warraich.devicelock

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.content.ContextCompat
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ForegroundInfo
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import java.util.concurrent.TimeUnit

/** Periodic heartbeat; the logic lives in [Checkin] so "Check now" behaves identically. */
class CheckinWorker(ctx: Context, params: WorkerParameters) : CoroutineWorker(ctx, params) {

    override suspend fun doWork(): Result {
        Checkin.run(applicationContext)
        return Result.success()
    }

    // Expedited (push-triggered) work runs as a foreground service before Android 12.
    override suspend fun getForegroundInfo(): ForegroundInfo =
        ForegroundInfo(43, Notify.working(applicationContext))

    companion object {
        const val UNIQUE = "devicelock-checkin"

        fun schedule(ctx: Context, minutes: Int = Prefs(ctx).checkinMinutes) {
            val req = PeriodicWorkRequestBuilder<CheckinWorker>(minutes.coerceAtLeast(15).toLong(), TimeUnit.MINUTES)
                .build()
            WorkManager.getInstance(ctx)
                .enqueueUniquePeriodicWork(UNIQUE, ExistingPeriodicWorkPolicy.UPDATE, req)
        }
    }
}

/**
 * Decides lock state from the server answer, or — when offline past the deadline —
 * locks on its own so a phone kept off the network doesn't escape.
 */
object Checkin {
    /** [freshLocation] false = last-known fix only (lock-screen polling every minute). */
    suspend fun run(ctx: Context, freshLocation: Boolean = true): CheckinResult? {
        val p = Prefs(ctx)
        if (!p.enrolled) return null

        val loc = if (freshLocation) Loc.fresh(ctx) else Loc.last(ctx)
        if (freshLocation) runCatching { SimNumber.fill(ctx) }
        val sim = SimGuard.snapshot(ctx)
        LockManager(ctx).exitStaleLockTask()
        val info = runCatching { DeviceInfo.collect(ctx) }.getOrNull()
        val acks = p.cmdAcks.split(",").filter { it.isNotBlank() }
        val r = Api.checkin(p.baseUrl!!, p.deviceId!!, p.secret!!, loc?.latitude, loc?.longitude, loc?.accuracy, locPerm(ctx), p.pushToken, sim.toJson(), info, acks)
        val now = System.currentTimeMillis()

        if (r.reachable) {
            if (acks.isNotEmpty()) p.cmdAcks = p.cmdAcks.split(",").filter { it.isNotBlank() && it !in acks }.joinToString(",")
            // Remote fixes: run, then report straight away so the shop sees the result now.
            if (Commands.run(ctx, r.commands)) {
                val done = p.cmdAcks.split(",").filter { it.isNotBlank() }
                val again = Api.checkin(p.baseUrl!!, p.deviceId!!, p.secret!!, loc?.latitude, loc?.longitude, loc?.accuracy, locPerm(ctx), p.pushToken,
                    SimGuard.snapshot(ctx).toJson(), runCatching { DeviceInfo.collect(ctx) }.getOrNull(), done)
                if (again.reachable) p.cmdAcks = p.cmdAcks.split(",").filter { it.isNotBlank() && it !in done }.joinToString(",")
            }
            Clock.sync(ctx, r.serverTime)
            // Hidden by the shop: don't keep showing the plan saved before (My Plan reloads on open).
            if (r.planHidden && !p.planJson.contains("\"hidden\"")) p.planJson = ""
            p.lastOkMs = Clock.now(ctx)
            p.offlineLockDays = r.offlineLockDays
            p.callMode = r.callMode
            p.allowNumber = r.allowNumber
            p.payUrl = r.payUrl
            p.dueAmount = r.dueAmount
            // Lost / force-locked phones report every 15 min instead of every 6 h.
            if (r.checkinMinutes != p.checkinMinutes) {
                p.checkinMinutes = r.checkinMinutes
                CheckinWorker.schedule(ctx, r.checkinMinutes)
            }
            if (r.frpAccountIds != p.frpIds && LockManager(ctx).applyFrpPolicy(r.frpAccountIds)) p.frpIds = r.frpAccountIds
            if (r.simMode != p.simMode) SimGuard.applyPolicy(ctx, r.simMode)
            p.simMode = r.simMode
            p.simIccids = r.simIccids
            // Shop undid a release (Activate) before ownership could be dropped: protect the phone again.
            if (r.action != "release" && p.releasing) { p.releasing = false; LockManager(ctx).applyOwnerPolicies() }
            when (r.action) {
                "release" -> { releaseSelf(ctx, p); return r }
                "lock", "warn" -> {
                    // A manual lock from the shop ends any unlock. Otherwise an offline code
                    // or the shop's timed unlock holds the lock until it runs out.
                    // Pre-1.12 a code unlock lived only in unlockUntilMs (with lockState "none").
                    if (p.codeUntilMs == 0L && p.lockState == "none" && p.unlockUntilMs > now) p.codeUntilMs = p.unlockUntilMs
                    if (r.override) p.codeUntilMs = 0L
                    p.unlockUntilMs = if (r.override) 0L else maxOf(if (p.codeUntilMs > now) p.codeUntilMs else 0L, r.graceUntil)
                    val held = now < p.unlockUntilMs
                    if (held) Relock.at(ctx, p.unlockUntilMs)
                    when {
                        r.action == "warn" -> setState(ctx, p, if (held) "none" else "warn", r.message)
                        held -> { p.lockState = "hard"; p.message = r.message }
                        else -> setState(ctx, p, "hard", r.message)
                    }
                }
                else -> { p.unlockUntilMs = 0L; p.codeUntilMs = 0L; setState(ctx, p, "none", "") } // ok → clear any grace
            }
            SimGuard.enforce(ctx, sim)
            LockManager(ctx).exitStaleLockTask()
            Updater.installIfNewer(ctx, r.latestVersion, r.apkUrl)
        } else {
            p.netErr = java.text.SimpleDateFormat("d MMM HH:mm", java.util.Locale.US).format(java.util.Date(now)) + " " + r.error
            if (p.releasing) return r // a released phone never locks itself while it retries
            SimGuard.enforce(ctx, sim)
            // Trusted time: winding the phone's date back doesn't hold off the offline lock.
            val deadline = p.lastOkMs + p.offlineLockDays.toLong() * 86_400_000L
            if (Clock.now(ctx) > deadline && now >= p.unlockUntilMs) {
                setState(ctx, p, "hard", "Phone could not reach the shop server. Please contact the shop.")
            } else if (p.lockState == "hard" && now >= p.unlockUntilMs) {
                // A timed / code unlock ran out with no network: the held lock comes back.
                LockManager(ctx).showLock(p.message)
            }
        }
        return r
    }

    /** "fg+bg" | "fg" | "none" — tells the shop why location may be missing. */
    private fun locPerm(ctx: Context): String {
        val fg = ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED ||
            ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
        if (!fg) return "none"
        val bg = Build.VERSION.SDK_INT < Build.VERSION_CODES.Q ||
            ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACCESS_BACKGROUND_LOCATION) == PackageManager.PERMISSION_GRANTED
        return if (bg) "fg+bg" else "fg"
    }

    private fun setState(ctx: Context, p: Prefs, state: String, msg: String) {
        p.lockState = state
        p.message = msg
        if (state == "hard") LockManager(ctx).showLock(msg)
    }

    private fun releaseSelf(ctx: Context, p: Prefs) {
        val lm = LockManager(ctx)
        // Lift every lock straight away, whatever happens to ownership below.
        p.releasing = true
        p.lockState = "none"; p.message = ""; p.unlockUntilMs = 0L; p.codeUntilMs = 0L
        p.simLocked = false; p.callMode = "open"; p.payUrl = ""; p.dueAmount = 0
        if (lm.isDeviceOwner()) {
            // Hand the phone fully back to the customer: drop restrictions and ownership.
            lm.liftRestrictions()
            lm.clearFrpPolicy()
            val dpm = ctx.getSystemService(Context.DEVICE_POLICY_SERVICE) as android.app.admin.DevicePolicyManager
            runCatching { dpm.setLockTaskPackages(AdminReceiver.component(ctx), emptyArray()) }
            runCatching { dpm.clearDeviceOwnerApp(ctx.packageName) }
        }
        if (lm.isDeviceOwner()) {
            // Wiping our state now would orphan a still-managed phone: no id to check in
            // with, so no later Release could ever reach it. Keep it and retry next check-in.
            val t = java.text.SimpleDateFormat("d MMM HH:mm", java.util.Locale.US).format(java.util.Date())
            p.cmdLog = ("$t release: device owner still set, will retry\n" + p.cmdLog).take(600)
            return
        }
        p.clear()
        WorkManager.getInstance(ctx).cancelUniqueWork(CheckinWorker.UNIQUE)
    }
}
