// [SLOW-TESTING] Artificial latency harness.
//
// WHY: makes the app feel like it is running on a slow shop connection so we can
// exercise loading / timeout / offline states. This file only ADDS delay; it
// never changes what the app does or how data is stored.
//
// ENABLE / DISABLE (read once per page load, in this order of precedence):
//   • URL override : ?slow=1500  -> 1.5s added per request
//                    ?slow=0     -> force off
//   • Env default  : NEXT_PUBLIC_SLOW_MS=1500
//   • Dev default  : 1000 ms when NODE_ENV=development and nothing else is set
//   • Production   : 0 ms unless the URL or env above turns it on
//
// TO RESTORE FULL SPEED:
//   ?slow=0 on the URL, OR delete this file and remove the two
//   installSlowFetch() calls (pages/_app.js and lib/supabase.js).
//
// Every injected wait is tagged "[SLOW-TESTING]" so a repo search finds them all.
//
// NOTE: only network requests are slowed — pure UI toggles (modals, tabs) have no
// network hop and stay instant. That is where real-world lag actually shows up.

export const SLOW_DEV_DEFAULT_MS = 1000;

export function slowMs() {
  let ms = SLOW_DEV_DEFAULT_MS;

  if (process.env.NEXT_PUBLIC_SLOW_MS !== undefined) {
    ms = parseInt(process.env.NEXT_PUBLIC_SLOW_MS, 10) || 0;
  } else if (process.env.NODE_ENV !== 'development') {
    ms = 0;
  }

  if (typeof window !== 'undefined') {
    // URL wins over env so a phone/URL test can override a built bundle.
    const q = new URLSearchParams(window.location.search).get('slow');
    if (q !== null) ms = parseInt(q, 10) || 0;
  }

  return Math.max(0, ms);
}

let _installed = false;

export function installSlowFetch() {
  // Runs on the server during SSR too; no-op there.
  if (_installed || typeof window === 'undefined') return;
  _installed = true;

  const ms = slowMs();
  if (!ms) return;

  window.__SLOW_TESTING_MS = ms;
  // eslint-disable-next-line no-console
  console.warn('[SLOW-TESTING] every network request delayed ' + ms + 'ms. Add ?slow=0 to disable.');

  const realFetch = window.fetch.bind(window);
  window.fetch = function slowFetch(input, init) {
    // [SLOW-TESTING] one artificial network wait per request
    return new Promise(function (resolve, reject) {
      setTimeout(function () {
        const signal = init && init.signal;
        if (signal && signal.aborted) {
          reject(new DOMException('Aborted', 'AbortError'));
          return;
        }
        realFetch(input, init).then(resolve, reject);
      }, ms);
    });
  };
}

// Optional per-route server latency. Wrap an API handler to slow the real
// round-trip (useful for device / Android flows that don't run this browser
// bundle). Opt-in only — not applied anywhere by default.
//
//   export default slowApi(async function handler(req, res) { ... });
export function slowApi(handler, ms) {
  const wait = parseInt(ms != null ? ms : process.env.SLOW_API_MS || '0', 10) || 0;
  if (!wait) return handler;
  return function slowedHandler(req, res) {
    // [SLOW-TESTING] server-side wait before the handler runs
    setTimeout(function () { return handler(req, res); }, wait);
  };
}
