package com.warraich.devicelock

import android.content.Context
import android.os.SystemClock

/**
 * Time the customer can't wind back: never behind a moment already seen (carried
 * forward by uptime within a boot), and reset to the server's clock on each check-in.
 * The offline lock counts days with this, so setting the date back doesn't stop it.
 */
object Clock {
    private fun sp(ctx: Context) = ctx.getSharedPreferences("clock", Context.MODE_PRIVATE)

    fun now(ctx: Context): Long {
        val sp = sp(ctx)
        val up = SystemClock.elapsedRealtime()
        val hw = sp.getLong("hw", 0L)
        val hwUp = sp.getLong("hwUp", -1L)
        val carried = if (hwUp in 0..up) hw + (up - hwUp) else hw
        val t = maxOf(System.currentTimeMillis(), carried)
        sp.edit().putLong("hw", t).putLong("hwUp", up).apply()
        return t
    }

    fun sync(ctx: Context, serverMs: Long) {
        if (serverMs <= 0L) return
        sp(ctx).edit().putLong("hw", serverMs).putLong("hwUp", SystemClock.elapsedRealtime()).apply()
    }

    /** Minutes the phone's own clock is behind the trusted time. */
    fun behindMin(ctx: Context): Long = maxOf(0L, (now(ctx) - System.currentTimeMillis()) / 60_000L)
}
