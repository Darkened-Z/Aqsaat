import { supabaseAdmin, SHOP_ID } from '../../../lib/serverAuth';
import { whoAmI } from '../../../lib/staff';
import { pinMatches } from '../../../lib/staffPin';

const MAX_TRIES = 5;
const BLOCK_MS = 5 * 60000;

// A staff login checks its own unlock PIN.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const me = await whoAmI(req);
  if (!me || !me.username) return res.status(401).json({ error: 'No access' });
  const { data: st } = await supabaseAdmin.from('shop_staff').select('pin_hash, pin_fails, pin_block_until')
    .eq('user_id', me.userId).eq('shop_id', SHOP_ID).maybeSingle();
  if (!st || !st.pin_hash) return res.json({ ok: true });

  const blocked = st.pin_block_until && Date.parse(st.pin_block_until) > Date.now();
  if (blocked) return res.status(429).json({ error: 'Too many wrong tries. Wait a few minutes.' });

  if (pinMatches((req.body || {}).pin, st.pin_hash)) {
    if (st.pin_fails) await supabaseAdmin.from('shop_staff').update({ pin_fails: 0, pin_block_until: null }).eq('user_id', me.userId);
    return res.json({ ok: true });
  }
  const fails = (st.pin_fails || 0) + 1;
  const block = fails >= MAX_TRIES;
  await supabaseAdmin.from('shop_staff').update({ pin_fails: block ? 0 : fails, pin_block_until: block ? new Date(Date.now() + BLOCK_MS).toISOString() : null }).eq('user_id', me.userId);
  res.status(403).json({ error: block ? 'Too many wrong tries. Wait 5 minutes.' : 'Wrong PIN', left: block ? 0 : MAX_TRIES - fails });
}
