package com.warraich.devicelock

import android.app.admin.DeviceAdminReceiver
import android.content.ComponentName
import android.content.Context

class AdminReceiver : DeviceAdminReceiver() {
    override fun onEnabled(context: Context, intent: android.content.Intent) {
        // Device Owner just granted — apply restrictions straight away.
        LockManager(context).applyOwnerPolicies()
    }

    // Android 9 and older finish QR setup here; the per-phone QR's claim code rides along.
    override fun onProfileProvisioningComplete(context: Context, intent: android.content.Intent) {
        LockManager(context).applyOwnerPolicies()
        SelfClaim.capture(context, intent)
        runCatching {
            context.startActivity(android.content.Intent(context, MainActivity::class.java)
                .addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK))
        }
    }

    companion object {
        fun component(ctx: Context) = ComponentName(ctx, AdminReceiver::class.java)
    }
}
