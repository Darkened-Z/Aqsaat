import { whoAmI, requireModule } from '../../lib/staff';
const wa = require('../../lib/whatsapp');
const QRCode = require('qrcode');

export default async function handler(req, res) {
  // The QR links the shop's WhatsApp to a new device, so only those logins get it.
  const CONTROL = ['udharbook', 'automation'];

  if (req.method === 'GET') {
    const me = await whoAmI(req);
    if (!me) return res.status(401).json({ error: 'Not signed in or no access' });
    const status = wa.getStatus();
    const qrRaw = CONTROL.some(k => me.modules.includes(k)) ? wa.getQR() : null;
    let qrDataUrl = null;

    if (qrRaw) {
      try {
        qrDataUrl = await QRCode.toDataURL(qrRaw, { width: 256, margin: 2 });
      } catch (e) {
        qrDataUrl = null;
      }
    }

    return res.json({ ...status, qr: qrDataUrl });
  }

  if (req.method === 'POST') {
    if (!(await requireModule(req, res, CONTROL))) return;
    const { action } = req.body;

    if (action === 'connect') {
      // WhatsApp Web needs a browser that stays open, which Vercel cannot run.
      if (process.env.VERCEL) return res.status(501).json({ error: 'WhatsApp sending is not set up on the live site yet. Use the manual WhatsApp buttons.' });
      wa.getClient();
      return res.json({ ok: true, message: 'Connecting... refresh for QR code' });
    }

    if (action === 'disconnect') {
      await wa.disconnect();
      return res.json({ ok: true, message: 'Disconnected' });
    }

    if (action === 'bot-toggle') {
      const enabled = wa.setBotEnabled(req.body.enabled !== false);
      return res.json({ ok: true, botEnabled: enabled });
    }

    if (action === 'bot-log') {
      return res.json({ ok: true, log: wa.getBotLog() });
    }

    if (action === 'auto-status') return res.json({ ok: true, ...wa.getAutomationStatus() });
    if (action === 'auto-run') return res.json({ ok: true, last: await wa.runAutomation() });

    if (action === 'send-reminders') {
      const result = await wa.sendBulkReminders();
      return res.json(result);
    }

    return res.status(400).json({ error: 'Unknown action' });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
