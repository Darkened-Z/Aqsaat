package com.warraich.devicelock

import android.app.admin.DevicePolicyManager
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.PersistableBundle
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import java.util.concurrent.TimeUnit

/**
 * Per-phone setup QR (v1.25+): the shop's QR carries this phone's claim code in the
 * provisioning admin-extras bundle, so the phone enrolls itself right after setup and
 * nobody has to type the code. The plain shop QR (no code) still works as before.
 */
object SelfClaim {
    const val EXTRA_KEY = "claimCode"
    private const val WORK = "devicelock-selfclaim"
    private val CODE = Regex("^[A-Z0-9]{6,8}$")

    /** Keep the code from a provisioning intent, then try to claim (now and on retry). */
    fun capture(ctx: Context, intent: Intent?) {
        val code = fromIntent(intent) ?: return
        val p = Prefs(ctx)
        if (p.enrolled) return
        p.pendingClaim = code
        p.claimError = ""
        // GET_PROVISIONING_MODE arrives before Device Owner is granted: only keep the code
        // then. Claiming marks the plan handed over, so it waits until setup has succeeded.
        if (LockManager(ctx).isDeviceOwner()) schedule(ctx)
    }

    private fun fromIntent(intent: Intent?): String? {
        intent ?: return null
        val extras: PersistableBundle? = if (Build.VERSION.SDK_INT >= 33)
            intent.getParcelableExtra(DevicePolicyManager.EXTRA_PROVISIONING_ADMIN_EXTRAS_BUNDLE, PersistableBundle::class.java)
        else @Suppress("DEPRECATION") intent.getParcelableExtra<PersistableBundle>(DevicePolicyManager.EXTRA_PROVISIONING_ADMIN_EXTRAS_BUNDLE)
        val code = extras?.getString(EXTRA_KEY)?.trim()?.uppercase() ?: return null
        return code.takeIf { CODE.matches(it) }
    }

    /** Retries with backoff whenever there is a network, until claimed or the code is refused. */
    fun schedule(ctx: Context) {
        val req = OneTimeWorkRequestBuilder<ClaimWorker>()
            .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
            .setBackoffCriteria(BackoffPolicy.LINEAR, 30, TimeUnit.SECONDS)
            .build()
        WorkManager.getInstance(ctx).enqueueUniqueWork(WORK, ExistingWorkPolicy.KEEP, req)
    }

    sealed class Outcome {
        object Done : Outcome()
        object Idle : Outcome()
        data class Refused(val error: String) : Outcome()   // bad / used / expired code: stop retrying
        data class Offline(val error: String) : Outcome()   // try again later
    }

    /**
     * Claims with [code] (or the pending one) and finishes enrollment on success.
     * Synchronized: the setup screen and [ClaimWorker] may both try; the second then
     * sees the phone enrolled instead of a spurious "used code" from the server.
     */
    @Synchronized
    fun claim(ctx: Context, code: String? = null): Outcome {
        val p = Prefs(ctx)
        if (p.enrolled) { p.pendingClaim = ""; return Outcome.Done }
        val c = (code ?: p.pendingClaim).trim().uppercase()
        if (c.isBlank()) return Outcome.Idle
        val base = p.baseUrl ?: return Outcome.Refused("App has no server URL compiled in")
        val r = Api.claim(base, c)
        if (r.ok) {
            complete(ctx, r)
            return Outcome.Done
        }
        val refused = r.httpStatus in 400..499
        if (refused) { p.pendingClaim = ""; p.claimError = r.error }
        return if (refused) Outcome.Refused(r.error) else Outcome.Offline(r.error)
    }

    /** Everything a successful claim switches on (shared with the typed-code path). */
    fun complete(ctx: Context, r: ClaimResult) {
        val p = Prefs(ctx)
        p.saveEnrollment(r.deviceId, r.secret, r.baseUrl)
        p.pendingClaim = ""; p.claimError = ""
        CheckinWorker.schedule(ctx)
        LockManager(ctx).applyOwnerPolicies()
        Notify.managed(ctx)
        Push.init(ctx)
    }
}

class ClaimWorker(ctx: Context, params: WorkerParameters) : CoroutineWorker(ctx, params) {
    override suspend fun doWork(): Result = if (!LockManager(applicationContext).isDeviceOwner()) Result.success() else when (SelfClaim.claim(applicationContext)) {
        is SelfClaim.Outcome.Done -> { Checkin.run(applicationContext); Result.success() }
        is SelfClaim.Outcome.Offline -> if (runAttemptCount < 200) Result.retry() else Result.failure()
        else -> Result.success()
    }
}
