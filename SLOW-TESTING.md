# Slow-testing mode

Artificial latency so we can test the app on a slow shop phone/connection
(loading states, timeouts, offline fallbacks, sync retries). It only adds delay —
no data or business logic changes.

## Two knobs (both ON by default in every build)

| Knob | Default | What it does |
| --- | --- | --- |
| Network | **1000 ms** | Waits before every `fetch` (API + Supabase + auth). |
| Tap | **3000 ms** | Synchronously freezes the main thread on every click, like a slow CPU. |

Taps are stalled **synchronously** on purpose: browsers only allow
`window.open`, `navigator.clipboard` and `a.click()` downloads during the real
gesture, so a delayed callback would break WhatsApp/popups. A synchronous stall
keeps the gesture valid while still making the UI visibly lag.

## Turn on / off

Checked once per page load, highest priority first:

| How | Value | Notes |
| --- | --- | --- |
| URL | `?slow=1500` | +1.5s per request |
| URL | `?slowTap=3000` | 3000ms tap freeze |
| URL | `?slow=0` / `?slowTap=0` | disable that knob |
| Env | `NEXT_PUBLIC_SLOW_MS=0` | turn network delay off |
| Env | `NEXT_PUBLIC_SLOW_TAP_MS=0` | turn tap freeze off |
| Default | `1000` / `3000` | applied when no URL/env value is given (dev **and** production) |

Example: `https://aqsaat.vercel.app/` is already slow. To make it slower:
`?slow=2500&slowTap=800`. To make it fast: `?slow=0&slowTap=0`.

### Kill switch for production

Set `NEXT_PUBLIC_SLOW_MS=0` **and** `NEXT_PUBLIC_SLOW_TAP_MS=0` in Vercel →
Settings → Environment Variables, then redeploy. That restores full speed
without touching code.

## How it works

`lib/slow.js`:

- `installSlowFetch()` patches `window.fetch` with a `setTimeout` delay. Covers
  `apiFetch`, direct Supabase calls, auth/session, and public pages.
- `installSlowTap()` wraps `addEventListener('click')` so each click busy-waits
  once (tracked per event) before the handler runs. This delays React's delegated
  handler, so every button/tab/modal feels slow.

Wired at two earliest client points (idempotent, no-op on the server):

- `lib/supabase.js` — before `createClient` captures global `fetch`
- `pages/_app.js` — public pages (`/portal`, `/pay/[token]`)

Note: the app is local-first — saves update in-memory state and sync to Supabase
in the background (debounced). The tap freeze is what makes those local actions
feel slow; the network delay is what makes loads/syncs slow.

## To restore full speed

1. Fastest: `?slow=0&slowTap=0`.
2. Live-wide: set `NEXT_PUBLIC_SLOW_MS=0` + `NEXT_PUBLIC_SLOW_TAP_MS=0` in
   Vercel and redeploy.
3. Remove the harness entirely: delete `lib/slow.js`, remove the `installSlow*`
   imports/calls in `lib/supabase.js` and `pages/_app.js`.
4. Search for `[SLOW-TESTING]` to find every injected wait.

## Real slow spots to fix later

The delay makes these genuine hotspots obvious:

- **Full-shop blob sync.** `pushToSupabase` (`pages/index.js`) writes the entire
  `{customers, products, plans, settings, ledger, ...}` JSON on every edit, and
  does a compare-and-swap loop of up to **4 read+write round trips**. On big
  shops / slow links this is the main real lag. Consider per-row tables or a
  delta change-log.
- **Realtime re-fetch.** Any `shops` change triggers `_applyCloudData`, re-merging
  the whole blob. Fine small, expensive as the shop grows.
- **Read retry budget.** `initSupabaseSync` retries 4x with backoff inside a 16s
  timeout; a very slow link drops to "offline" before the read finishes.
- **One giant `index.js`.** ~6,600 lines, single route bundle. More `dynamic()`
  splitting (like the existing panels) cuts first-load time.
- **PDF / agreement generation** (`lib/htmlPdf.js`, html2canvas + jsPDF) runs on
  the main thread; large agreements can jank.
- **localStorage image previews.** Base64 previews (`toDataURL`) can hit the
  ~5MB cap on low-end phones.
- **WhatsApp automation** polling adds background load on the same device.
