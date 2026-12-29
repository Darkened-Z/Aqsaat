import { requireModule } from '../../lib/staff';
import { enqueue } from '../../lib/waBot';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!(await requireModule(req, res, ['customers', 'plans', 'reminders', 'udharbook']))) return;
  const { phone, message } = req.body || {};
  if (!phone || !message) return res.status(400).json({ error: 'phone and message required' });
  try {
    const r = await enqueue([{ phone, text: message }]);
    res.status(r.ok ? 200 : 503).json(r);
  } catch (e) { res.status(500).json({ error: e.message }); }
}
