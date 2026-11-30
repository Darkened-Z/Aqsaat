import crypto from 'crypto';

// True when the request carries the developer's PIN_SKIP_KEY (saved via /?devkey=…).
export function devKeyOk(req) {
  const key = process.env.PIN_SKIP_KEY || '';
  const sent = String(req.headers['x-pin-skip-key'] || '');
  if (key.length < 32 || sent.length !== key.length) return false;
  return crypto.timingSafeEqual(Buffer.from(sent), Buffer.from(key));
}
