import { supabaseAdmin, SHOP_ID } from '../../../lib/serverAuth';
import { whoAmI } from '../../../lib/staff';

// The app posts this every 60s while its tab is in front. `seconds` is how long
// since the last beat; it's capped so a tab that was hidden/asleep can't inflate
// the total, and the day is Pakistan time so a shift never splits across midnight.
const MAX_BEAT = 120;
const pktDay = (ms = Date.now()) => new Date(ms + 5 * 3600000).toISOString().slice(0, 10);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const me = await whoAmI(req);
  if (!me) return res.status(401).json({ error: 'No access' });

  const seconds = Math.min(MAX_BEAT, Math.max(0, Math.round(Number((req.body || {}).seconds) || 0)));
  if (!seconds) return res.json({ ok: true });

  const { error } = await supabaseAdmin.rpc('bump_app_usage', {
    p_shop: SHOP_ID, p_day: pktDay(), p_user: me.userId, p_actor: me.name, p_role: me.role, p_seconds: seconds,
  });
  if (error) return res.status(500).json({ error: error.message });
  res.json({ ok: true });
}
