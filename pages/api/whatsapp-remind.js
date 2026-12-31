import { supabaseAdmin, SHOP_ID } from '../../lib/serverAuth';
import { audit, requireModule } from '../../lib/staff';
import { enqueue } from '../../lib/waBot';
import { pkDate, udharDue } from '../../lib/waAutomation';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const me = await requireModule(req, res, 'udharbook');
  if (!me) return;
  try {
    const { data, error } = await supabaseAdmin.from('shops').select('customers:data->customers, udpiEntries:data->udpiEntries, settings:data->settings').eq('id', SHOP_ID).single();
    if (error) throw new Error(error.message);
    const due = udharDue(data, pkDate(Date.now()));
    if (!due.length) return res.json({ ok: true, names: [] });
    const r = await enqueue(due.map(p => ({ phone: p.phone, text: p.text })));
    if (!r.ok) return res.status(503).json(r);
    if (r.queued) await audit(me, [{ action: 'whatsapp', entity: 'message', summary: `WhatsApp Udhar reminders to ${due.length}: ${due.map(p => p.name).join(', ')}` }]);
    res.json({ ok: true, names: due.map(p => p.name) });
  } catch (e) { res.status(500).json({ error: e.message }); }
}
