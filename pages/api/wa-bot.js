import { botByToken, poll } from '../../lib/waBot';

// The shop-PC bot's only door. Its token can fetch queued messages and nothing else.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const bot = await botByToken(req.headers['x-bot-token']);
    if (!bot) return res.status(401).json({ error: 'Wrong or old setup code' });
    res.json(await poll(bot, req.body || {}));
  } catch (e) { res.status(500).json({ error: e.message }); }
}
