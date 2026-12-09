# Slow-testing mode

Artificial latency so we can test the app on a slow shop connection (loading
states, timeouts, offline fallbacks, sync retries). It does not change any data
or business logic — it only waits before each network request.

## How it works

`lib/slow.js` patches `window.fetch` once per page load with a fixed delay.
Because everything goes through `fetch`, this covers:

- `this.apiFetch('/api/...')` calls in `pages/index.js`
- direct `supabase.from(...).select/update` calls (the Supabase client uses `fetch`)
- auth/session calls (`getSessionSafe`)
- public pages (`/portal`, `/pay/[token]`) via the `pages/_app.js` hook

Wired in at two points (both idempotent, both no-op on the server):

- `lib/supabase.js` — before `createClient` captures global `fetch`
- `pages/_app.js` — covers pages that don't import the Supabase client

## Turn it on / off

Checked once per page load, highest priority first:

| How | Value | Notes |
| --- | --- | --- |
| URL | `?slow=1500` | Any page, any environment. `?slow=0` forces off. |
| Env | `NEXT_PUBLIC_SLOW_MS=1500` | Needs a rebuild. Put in `.env.local`. |
| Dev default | `1000` ms | `next dev` only, when nothing above is set. |
| Production | `0` ms | Fast unless the URL/env turns it on. |

Example: `http://localhost:3000/?slow=2500` — every request waits 2.5s.

Only **network requests** are slowed. Modal/tab toggles have no network hop and
stay instant, which is intentional — that is how a real slow connection behaves.

## Server-side latency (optional)

For flows that don't run this browser bundle (e.g. Android device-lock API
calls), wrap a handler with `slowApi` from `lib/slow.js` and set `SLOW_API_MS`:

```js
import { slowApi } from '../../lib/slow';
export default slowApi(async function handler(req, res) { ... });
```

Not applied anywhere by default so production stays untouched.

## To restore full speed

1. Set `?slow=0`, or delete `NEXT_PUBLIC_SLOW_MS` from `.env.local`, then rebuild.
2. To remove the harness entirely: delete `lib/slow.js`, remove the
   `installSlowFetch` import/call in `lib/supabase.js` and `pages/_app.js`.
3. Search for `[SLOW-TESTING]` to find every injected wait.

## Real slow spots to fix later

The artificial delay makes these real hotspots obvious. These are genuine
optimization targets, not part of the test harness:

- **Full-shop blob sync.** `pushToSupabase` (`pages/index.js`) writes the entire
  `{customers, products, plans, settings, ledger, ...}` JSON on every edit, and
  does a compare-and-swap loop of up to **4 read+write round trips**. On big
  shops / slow links this is the main source of lag. Consider per-row tables or
  a change-log delta instead of rewriting the whole blob.
- **Realtime re-fetch.** Any `shops` change triggers `_applyCloudData`, re-merging
  the whole blob. Fine at small sizes, expensive as the shop grows.
- **Read retry budget.** `initSupabaseSync` does 4 retries with backoff inside a
  16s timeout. On a very slow link the app drops to "offline" before the read
  finishes — worth tuning once real timings are known.
- **One giant `index.js`.** ~6,600 lines, single route bundle. More `dynamic()`
  splitting (like the existing panels) would cut first-load time.
- **PDF / agreement generation** (`lib/htmlPdf.js`, html2canvas + jsPDF) runs on
  the main thread; large agreements can jank. Consider offloading to a worker.
- **localStorage image previews.** Base64 previews (`toDataURL`) can push the
  ~5MB localStorage cap; watch for eviction on low-end phones.
- **WhatsApp automation** polling loops add background load on the same device.

Use `?slow=` while working on these so improvements are visible as measurable
load-time drops.
