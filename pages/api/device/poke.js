import { supabaseAdmin, SHOP_ID, requireMember } from '../../../lib/serverAuth';
import { lockedWithoutDues } from '../../../lib/deviceLock';
import { pokeDevices } from '../../../lib/fcm';

// Any shop login: it only asks the phone to check in. The main app calls this after a payment change has synced, so the
// plan's phone checks in now (unlocks on pay, relocks on undo) instead of in ~6h.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!(await requireMember(req, res))) return;
  const planIds = Array.isArray(req.body && req.body.planIds) ? req.body.planIds.filter(x => typeof x === 'string').slice(0, 20) : [];
  const results = [];
  for (const planId of planIds) results.push(...await pokeDevices({ planId }));
  // A phone the shop locked by hand stays locked after the customer pays, so say so.
  const { data: locked } = planIds.length ? await supabaseAdmin.from('devices').select('id, label, status, lock_mode, plan_id, grace_days')
    .eq('shop_id', SHOP_ID).eq('lock_mode', 'force_lock').in('plan_id', planIds) : {};
  let stillLocked = [];
  if (locked && locked.length) {
    const { data: shop } = await supabaseAdmin.from('shops').select('data').eq('id', SHOP_ID).single();
    stillLocked = locked.filter(d => shop && lockedWithoutDues(d, shop.data || {})).map(d => ({ id: d.id, label: d.label || 'Phone' }));
  }
  res.json({ ok: true, results, stillLocked });
}
