import { supabaseAdmin } from '../../../lib/serverAuth';
import { requireModule } from '../../../lib/staff';
import { devKeyOk } from '../../../lib/devKey';

// Lock billing payments. Any shop member reads; only the developer's browser marks months paid.
export default async function handler(req, res) {
  if (!(await requireModule(req, res, 'devices'))) return;
  const dev = devKeyOk(req);

  if (req.method === 'POST') {
    if (!dev) return res.status(403).json({ error: 'Only the developer can mark billing paid' });
    const { month, amount, paid } = req.body || {};
    if (!/^\d{4}-\d{2}$/.test(String(month))) return res.status(400).json({ error: 'month must be YYYY-MM' });
    const r = paid
      ? await supabaseAdmin.from('lock_bill_payments').upsert({ month, amount: Math.max(0, Math.round(+amount || 0)), paid_at: new Date().toISOString() })
      : await supabaseAdmin.from('lock_bill_payments').delete().eq('month', month);
    if (r.error) return res.status(500).json({ error: r.error.message });
  } else if (req.method !== 'GET') return res.status(405).end();

  const { data, error } = await supabaseAdmin.from('lock_bill_payments').select('month, amount, paid_at');
  if (error) return res.status(500).json({ error: error.message });
  const payments = {};
  (data || []).forEach(p => { payments[p.month] = { amount: p.amount, paidAt: p.paid_at }; });
  res.json({ payments, dev });
}
