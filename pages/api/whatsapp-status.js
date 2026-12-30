import { whoAmI, requireModule, requireRole } from '../../lib/staff';
import { askLogout, botStatus, monthlyUsage, newToken, recent } from '../../lib/waBot';
const QRCode = require('qrcode');

// The QR links the shop's WhatsApp to a new device, so only these logins get it.
const CONTROL = ['udharbook', 'automation'];

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const me = await whoAmI(req);
      if (!me) return res.status(401).json({ error: 'Not signed in or no access' });
      const s = await botStatus();
      const qr = s.qr && CONTROL.some(k => me.modules.includes(k)) ? await QRCode.toDataURL(s.qr, { width: 264, margin: 2 }) : null;
      return res.json({ ...s, qr, info: me.modules.includes('automation') ? s.info : null });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    const { action } = req.body || {};
    if (action === 'new-token') {
      if (!(await requireRole(req, res, ['owner']))) return;
      return res.json({ ok: true, token: await newToken() });
    }
    if (action === 'log') {
      if (!(await requireModule(req, res, 'automation'))) return;
      return res.json({ ok: true, messages: await recent() });
    }
    if (action === 'usage') {
      if (!(await requireModule(req, res, 'automation'))) return;
      return res.json({ ok: true, ...(await monthlyUsage()) });
    }
    if (action === 'disconnect') {
      if (!(await requireModule(req, res, CONTROL))) return;
      await askLogout();
      return res.json({ ok: true });
    }
    return res.status(400).json({ error: 'Unknown action' });
  } catch (e) { res.status(500).json({ error: e.message }); }
}
