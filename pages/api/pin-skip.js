import { devKeyOk } from '../../lib/devKey';

// Developer browsers skip the app PIN: either the saved PIN_SKIP_KEY (survives IP changes)
// or an IP in PIN_SKIP_IPS. Login is still required.
export default function handler(req, res) {
  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  const allowed = (process.env.PIN_SKIP_IPS || '').split(',').map(s => s.trim()).filter(Boolean);
  const local = process.env.NODE_ENV === 'development' && /^(::1|127\.0\.0\.1|::ffff:127\.0\.0\.1)$/.test(ip);
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ skip: local || allowed.includes(ip) || devKeyOk(req) });
}
