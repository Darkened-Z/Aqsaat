// A short canvas fireworks burst over the page. Skipped for reduced-motion users.
export function fireworks(ms = 3200) {
  if (typeof window === 'undefined') return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv = document.createElement('canvas');
  Object.assign(cv.style, { position: 'fixed', inset: '0', width: '100vw', height: '100vh', pointerEvents: 'none', zIndex: 9999 });
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const W = cv.width = window.innerWidth * dpr, H = cv.height = window.innerHeight * dpr;
  const colors = ['#0f6b4b', '#22c55e', '#f59e0b', '#ef4444', '#3b82f6', '#a855f7', '#facc15'];
  const parts = [];
  const burst = () => {
    const x = W * (0.15 + Math.random() * 0.7), y = H * (0.15 + Math.random() * 0.35);
    const c = colors[Math.floor(Math.random() * colors.length)];
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * Math.PI * 2, v = (2 + Math.random() * 5) * dpr;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 60 + Math.random() * 30, c });
    }
  };
  const start = performance.now();
  let next = 0;
  const tick = (t) => {
    const el = t - start;
    if (el < ms - 900 && el >= next) { burst(); next = el + 350 + Math.random() * 300; }
    ctx.clearRect(0, 0, W, H);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.06 * dpr; p.vx *= 0.985; p.vy *= 0.985; p.life--;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, p.life / 40);
      ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.arc(p.x, p.y, 2.4 * dpr, 0, Math.PI * 2); ctx.fill();
    }
    if (el < ms || parts.length) requestAnimationFrame(tick); else cv.remove();
  };
  requestAnimationFrame(tick);
}
