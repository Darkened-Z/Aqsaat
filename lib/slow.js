// [SLOW-TESTING] Artificial latency harness.
//
// WHY: makes the app feel like it is running on a slow shop phone/connection so
// we can exercise loading / timeout / offline states. This file only ADDS delay;
// it never changes what the app does or how data is stored.
//
// ENABLE / DISABLE (read once per page load, highest priority first):
//   • URL  : ?slow=1500        -> +1.5s per network request
//            ?slowTap=400      -> freeze the UI 400ms on every tap
//            ?slow=0 | ?slowTap=0 -> turn that part off
//   • Env  : NEXT_PUBLIC_SLOW_MS=1500
//            NEXT_PUBLIC_SLOW_TAP_MS=400
//   • Default : ON in every build (dev AND production) when nothing is set:
//               network 1000ms, tap 400ms.
//   • Production kill switch: set NEXT_PUBLIC_SLOW_MS=0 in Vercel + redeploy.
//
// TO RESTORE FULL SPEED:
//   ?slow=0&slowTap=0, OR set NEXT_PUBLIC_SLOW_MS=0 and NEXT_PUBLIC_SLOW_TAP_MS=0,
//   OR delete this file and remove the installSlow* calls from pages/_app.js and
//   lib/supabase.js.
//
// Every injected wait is tagged "[SLOW-TESTING]" so a repo search finds them all.

export const SLOW_DEFAULT_MS = 1000;
export const SLOW_TAP_DEFAULT_MS = 3000;

function fromUrl(name) {
  if (typeof window === 'undefined') return null;
  const q = new URLSearchParams(window.location.search).get(name);
  return q === null ? null : (parseInt(q, 10) || 0);
}

export function slowMs() {
  const url = fromUrl('slow');
  if (url !== null) return Math.max(0, url);
  if (process.env.NEXT_PUBLIC_SLOW_MS !== undefined && process.env.NEXT_PUBLIC_SLOW_MS !== '') {
    return Math.max(0, parseInt(process.env.NEXT_PUBLIC_SLOW_MS, 10) || 0);
  }
  return SLOW_DEFAULT_MS; // always-on by default (dev and production)
}

export function slowTapMs() {
  const url = fromUrl('slowTap');
  if (url !== null) return Math.max(0, url);
  if (process.env.NEXT_PUBLIC_SLOW_TAP_MS !== undefined && process.env.NEXT_PUBLIC_SLOW_TAP_MS !== '') {
    return Math.max(0, parseInt(process.env.NEXT_PUBLIC_SLOW_TAP_MS, 10) || 0);
  }
  // Taps only freeze when the harness is otherwise on.
  return slowMs() > 0 ? SLOW_TAP_DEFAULT_MS : 0;
}

let _fetchInstalled = false;

export function installSlowFetch() {
  if (_fetchInstalled || typeof window === 'undefined') return;
  _fetchInstalled = true;

  const ms = slowMs();
  if (!ms) return;

  window.__SLOW_TESTING_MS = ms;
  // eslint-disable-next-line no-console
  console.warn('[SLOW-TESTING] every network request delayed ' + ms + 'ms. ?slow=0 to disable.');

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

// Shows an opaque "Loading…" screen over the app for a fixed time on every real
// tap, so each section looks like it took that long to load. The tapped handler
// still runs immediately underneath, which keeps window.open / clipboard /
// downloads working (they need the real gesture) and avoids freezing the tab.
let _tapInstalled = false;

export function installSlowTap() {
  if (_tapInstalled || typeof window === 'undefined') return;
  _tapInstalled = true;

  const ms = slowTapMs();
  if (!ms) return;

  window.__SLOW_TESTING_TAP_MS = ms;
  // eslint-disable-next-line no-console
  console.warn('[SLOW-TESTING] every tap shows a ' + ms + 'ms loading overlay. ?slowTap=0 to disable.');

  const OVERLAY_ID = '__slow_testing_overlay';
  let overlay = null;
  let timer = null;

  function build() {
    if (overlay) return overlay;
    overlay = document.createElement('div');
    overlay.id = OVERLAY_ID;
    overlay.setAttribute('aria-hidden', 'true');
    overlay.style.cssText = [
      'position:fixed', 'inset:0', 'z-index:2147483647',
      'display:none', 'align-items:center', 'justify-content:center',
      'background:#f4f6f3', 'cursor:progress', 'pointer-events:none',
    ].join(';');

    const style = document.createElement('style');
    style.textContent = '@keyframes __slowspin{to{transform:rotate(360deg)}}';
    document.head.appendChild(style);

    const box = document.createElement('div');
    box.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:12px;font:700 13px system-ui,sans-serif;color:#0f6b4f;letter-spacing:.02em';

    const spinner = document.createElement('div');
    spinner.style.cssText = 'width:30px;height:30px;border:3px solid rgba(15,107,79,.22);border-top-color:#0f6b4f;border-radius:50%;animation:__slowspin .7s linear infinite';

    const label = document.createElement('div');
    label.textContent = 'Loading…';

    box.appendChild(spinner);
    box.appendChild(label);
    overlay.appendChild(box);
    document.body.appendChild(overlay);
    return overlay;
  }

  document.addEventListener('click', function slowOverlay(event) {
    // Ignore programmatic clicks (a.click() for downloads, refs, etc.).
    if (!event.isTrusted) return;
    const o = build();
    if (event.target === o) return;
    // [SLOW-TESTING] show the fake "loading" screen for the configured time
    o.style.display = 'flex';
    o.style.pointerEvents = 'auto';
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () {
      o.style.display = 'none';
      o.style.pointerEvents = 'none';
      timer = null;
    }, ms);
  }, true);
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
