package com.warraich.devicelock

import android.content.Context

/** Local persisted state. Survives reboots; cleared only on uninstall or release. */
class Prefs(ctx: Context) {
    private val sp = ctx.getSharedPreferences("devicelock", Context.MODE_PRIVATE)

    var deviceId: String?  get() = sp.getString("deviceId", null);  set(v) = sp.edit().putString("deviceId", v).apply()
    var secret: String?    get() = sp.getString("secret", null);    set(v) = sp.edit().putString("secret", v).apply()
    // Falls back to the compiled-in shop URL when not set by enrollment.
    var baseUrl: String?
        get() = sp.getString("baseUrl", null) ?: BuildConfig.APP_BASE_URL.ifBlank { null }
        set(v) = sp.edit().putString("baseUrl", v).apply()

    val enrolled: Boolean get() = deviceId != null && secret != null && baseUrl != null

    // "none" | "warn" | "hard"
    var lockState: String get() = sp.getString("lockState", "none") ?: "none"; set(v) = sp.edit().putString("lockState", v).apply()
    var message: String   get() = sp.getString("message", "") ?: "";          set(v) = sp.edit().putString("message", v).apply()

    // Last time the server was reached with any valid answer (for the offline deadline).
    var lastOkMs: Long       get() = sp.getLong("lastOkMs", 0L);       set(v) = sp.edit().putLong("lastOkMs", v).apply()
    // Temporary unlock granted by an offline code: ignore server 'lock' until this time.
    var unlockUntilMs: Long  get() = sp.getLong("unlockUntilMs", 0L);  set(v) = sp.edit().putLong("unlockUntilMs", v).apply()
    /** End of an offline-code unlock; kept apart from the shop's timed unlock so a plan lock can't cut it short. */
    var codeUntilMs: Long    get() = sp.getLong("codeUntilMs", 0L);    set(v) = sp.edit().putLong("codeUntilMs", v).apply()
    var offlineLockDays: Int get() = sp.getInt("offlineLockDays", 7);  set(v) = sp.edit().putInt("offlineLockDays", v).apply()

    // Call policy pushed from the server. "open" = all calls; "shop_only" = block
    // every call except allowNumber (lost/stolen recovery).
    var callMode: String    get() = sp.getString("callMode", "open") ?: "open"; set(v) = sp.edit().putString("callMode", v).apply()
    var allowNumber: String get() = sp.getString("allowNumber", "") ?: "";      set(v) = sp.edit().putString("allowNumber", v).apply()

    // FCM registration token, reported to the server on every check-in.
    var pushToken: String   get() = sp.getString("pushToken", "") ?: "";        set(v) = sp.edit().putString("pushToken", v).apply()

    // Online payment link + amount for the lock screen, from the last check-in.
    var payUrl: String      get() = sp.getString("payUrl", "") ?: "";           set(v) = sp.edit().putString("payUrl", v).apply()
    var dueAmount: Int      get() = sp.getInt("dueAmount", 0);                  set(v) = sp.edit().putInt("dueAmount", v).apply()

    // Heartbeat interval the server asked for, and the FRP accounts last applied.
    var checkinMinutes: Int get() = sp.getInt("checkinMinutes", 360);         set(v) = sp.edit().putInt("checkinMinutes", v).apply()
    var frpIds: String      get() = sp.getString("frpIds", "") ?: "";           set(v) = sp.edit().putString("frpIds", v).apply()

    // Last self-update attempt, reported to the shop so a stuck update shows why.
    var cmdSeen: String     get() = sp.getString("cmdSeen", "") ?: "";          set(v) = sp.edit().putString("cmdSeen", v).apply()
    var cmdAcks: String     get() = sp.getString("cmdAcks", "") ?: "";          set(v) = sp.edit().putString("cmdAcks", v).apply()
    var cmdLog: String      get() = sp.getString("cmdLog", "") ?: "";           set(v) = sp.edit().putString("cmdLog", v).apply()
    var appsFix: String     get() = sp.getString("appsFix", "") ?: "";          set(v) = sp.edit().putString("appsFix", v).apply()
    var pinFix: String      get() = sp.getString("pinFix", "") ?: "";           set(v) = sp.edit().putString("pinFix", v).apply()
    /** Last failed check-in: time + reason (e.g. a TLS error when the phone's date is wrong). */
    var netErr: String      get() = sp.getString("netErr", "") ?: "";           set(v) = sp.edit().putString("netErr", v).apply()
    var updStatus: String   get() = sp.getString("updStatus", "") ?: "";        set(v) = sp.edit().putString("updStatus", v).apply()
    var updTryMs: Long      get() = sp.getLong("updTryMs", 0L);                 set(v) = sp.edit().putLong("updTryMs", v).apply()
    fun simNumber(iccid: String): String = sp.getString("simNum_$iccid", "") ?: ""
    fun setSimNumber(iccid: String, v: String) = sp.edit().putString("simNum_$iccid", v).apply()
    fun simReply(iccid: String): String = sp.getString("simReply_$iccid", "") ?: ""
    fun setSimReply(iccid: String, v: String) = sp.edit().putString("simReply_$iccid", v).apply()
    fun simNumberTry(iccid: String): Long = sp.getLong("simNumTry_$iccid", 0L)
    fun setSimNumberTry(iccid: String, v: Long) = sp.edit().putLong("simNumTry_$iccid", v).apply()
    var updTryVer: Int      get() = sp.getInt("updTryVer", 0);                  set(v) = sp.edit().putInt("updTryVer", v).apply()

    // SIM lock from the server, and whether the current hard lock was set by the SIM guard.
    var simMode: String     get() = sp.getString("simMode", "off") ?: "off";    set(v) = sp.edit().putString("simMode", v).apply()
    var simIccids: String   get() = sp.getString("simIccids", "") ?: "";        set(v) = sp.edit().putString("simIccids", v).apply()
    var simLocked: Boolean  get() = sp.getBoolean("simLocked", false);          set(v) = sp.edit().putBoolean("simLocked", v).apply()

    // Last plan shown on the "My Plan" screen, so it still opens offline.
    var planJson: String    get() = sp.getString("planJson", "") ?: "";        set(v) = sp.edit().putString("planJson", v).apply()
    var planAtMs: Long      get() = sp.getLong("planAtMs", 0L);                 set(v) = sp.edit().putLong("planAtMs", v).apply()

    // Claim code from a per-phone setup QR, kept until the claim succeeds (SelfClaim).
    var pendingClaim: String get() = sp.getString("pendingClaim", "") ?: "";     set(v) = sp.edit().putString("pendingClaim", v).apply()
    var claimError: String   get() = sp.getString("claimError", "") ?: "";       set(v) = sp.edit().putString("claimError", v).apply()

    // Server said release, but Device Owner couldn't be dropped yet: restrictions stay off
    // and the enrollment is kept so the next check-in can try again (never orphan the phone).
    var releasing: Boolean   get() = sp.getBoolean("releasing", false);          set(v) = sp.edit().putBoolean("releasing", v).apply()

    fun saveEnrollment(id: String, sec: String, url: String) {
        deviceId = id; secret = sec; baseUrl = url.trimEnd('/'); releasing = false
        lastOkMs = System.currentTimeMillis()
    }

    fun clear() = sp.edit().clear().apply()
}
