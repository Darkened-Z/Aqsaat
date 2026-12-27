import { supabaseAdmin, SHOP_ID, requireMember } from '../../../lib/serverAuth';

// Any shop login. Tells the main app whether a plan's phone is actually enrolled and
// provisioned (claimed), so handover can be gated on it. Without a planId it lists every
// plan whose phone has the lock app installed, for the label on the plan list.
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  if (!(await requireMember(req, res))) return;

  const planId = String(req.query.planId || '');
  if (!planId) {
    const { data, error } = await supabaseAdmin
      .from('devices').select('plan_id').eq('shop_id', SHOP_ID)
      .eq('claimed', true).not('plan_id', 'is', null).not('status', 'in', '(released,deleted)');
    if (error) return res.status(500).json({ error: error.message });
    return res.json({ planIds: [...new Set(data.map(d => d.plan_id))] });
  }

  const { data: devices } = await supabaseAdmin
    .from('devices').select('id,status,claimed')
    .eq('shop_id', SHOP_ID).eq('plan_id', planId);

  const live = (devices || []).find(d => d.claimed && d.status === 'active');
  res.json({ enrolled: !!live, deviceId: live ? live.id : null });
}
