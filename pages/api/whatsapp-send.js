import { audit, requireModule } from '../../lib/staff';
import { enqueue } from '../../lib/waBot';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const me = await requireModule(req, res, ['customers', 'plans', 'reminders', 'udharbook']);
  if (!me) return;
  const { phone, message } = req.body || {};
  if (!phone || !message) return res.status(400).json({ error: 'phone and message required' });
  try {
    const r = await enqueue([{ phone, text: message }]);
    if (r.queued) {
      const [hello, about] = String(message).split('\n');
      const name = hello.replace('السلام علیکم', '').trim();
      await audit(me, [{ action: 'whatsapp', entity: 'message', entity_id: phone, summary: `WhatsApp message to ${name || phone}${about ? ': ' + about.trim() : ''}` }]);
    }
    res.status(r.ok ? 200 : 503).json(r);
  } catch (e) { res.status(500).json({ error: e.message }); }
}
