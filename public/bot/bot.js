// Aqsaat WhatsApp bot for the shop PC. It asks the site what to send, sends it, and
// reports back. It holds no customer data and no database key.
const fs = require('fs');
const net = require('net');
const path = require('path');
const { execFileSync } = require('child_process');

const POLL_MS = 30000;
const QR_POLL_MS = 8000;
const GAP_MS = 8000;          // a steady, human pace between messages
const LOCK_PORT = 47813;
const ALREADY_RUNNING = 3;    // run.cmd stops its loop on this
const wait = ms => new Promise(r => setTimeout(r, ms));

function browserPath() {
  const roots = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA].filter(Boolean);
  const names = ['Microsoft\\Edge\\Application\\msedge.exe', 'Google\\Chrome\\Application\\chrome.exe'];
  return names.flatMap(n => roots.map(r => path.join(r, n))).find(p => fs.existsSync(p));
}

// After a power cut a hidden browser can keep this bot's own profile locked.
function closeLeftovers(session) {
  try {
    execFileSync('powershell', ['-NoProfile', '-Command',
      "Get-CimInstance Win32_Process | Where-Object { ($_.Name -eq 'msedge.exe' -or $_.Name -eq 'chrome.exe') -and $_.CommandLine -and $_.CommandLine.Contains($env:BOT_SESSION) } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"],
    { env: { ...process.env, BOT_SESSION: session }, windowsHide: true, timeout: 30000 });
  } catch (e) { /* nothing left to close */ }
}

function createBot({ call, client, log = () => {}, gap = GAP_MS }) {
  const st = { status: 'starting', qr: null, results: [] };
  client.on('qr', qr => { if (st.status !== 'qr') log('Waiting for the QR scan'); st.status = 'qr'; st.qr = qr; });
  client.on('ready', () => { st.status = 'ready'; st.qr = null; log('WhatsApp connected'); });

  async function send(m) {
    if (st.status !== 'ready') return { id: m.id, retry: true };
    try {
      const to = await client.getNumberId(m.phone);
      if (!to) return { id: m.id, ok: false, error: 'This number is not on WhatsApp' };
      await client.sendMessage(to._serialized, m.text);
      return { id: m.id, ok: true };
    } catch (e) { return { id: m.id, ok: false, error: e.message }; }
  }

  async function step() {
    const results = st.results;
    const r = await call({ status: st.status, qr: st.qr, results });
    st.results = st.results.slice(results.length);
    if (r.logout) { log('Unlinked from the site'); await client.logout(); return 'restart'; }
    for (const m of r.messages || []) {
      await wait(gap);
      const x = await send(m);
      st.results = [...st.results, x];
      log(`Message ${m.id}: ${x.ok ? 'sent' : x.retry ? 'put back' : 'failed, ' + x.error}`);
    }
    return st.results.length ? 'again' : 'wait';
  }
  return { st, step };
}

async function main() {
  const dir = __dirname;
  const logFile = path.join(dir, 'bot.log');
  if (fs.existsSync(logFile) && fs.statSync(logFile).size > 1e6) fs.renameSync(logFile, logFile + '.old');
  const log = t => { const line = `${new Date().toLocaleString('en-GB')}  ${t}`; console.log(line); fs.appendFileSync(logFile, line + '\n'); };

  await new Promise(ok => net.createServer().once('error', () => { log('Already running'); process.exit(ALREADY_RUNNING); }).listen(LOCK_PORT, '127.0.0.1', ok));
  fs.writeFileSync(path.join(dir, 'bot.pid'), String(process.pid));

  const cfg = JSON.parse(fs.readFileSync(path.join(dir, 'config.json'), 'utf8').replace(/^\uFEFF/, ''));
  const call = async body => {
    const r = await fetch(cfg.site + '/api/wa-bot', { method: 'POST', headers: { 'content-type': 'application/json', 'x-bot-token': cfg.token }, body: JSON.stringify(body), signal: AbortSignal.timeout(60000) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`${r.status} ${j.error || ''}`);
    return j;
  };

  const { Client, LocalAuth } = require('whatsapp-web.js');
  const session = path.join(dir, 'session');
  const linked = path.join(dir, 'linked');
  closeLeftovers(session);
  // A half-made session from before the first scan gets stuck without a QR code.
  if (!fs.existsSync(linked)) fs.rmSync(session, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 });
  const executablePath = browserPath();
  if (!executablePath) { log('Microsoft Edge or Google Chrome is needed'); process.exit(1); }
  const client = new Client({ authTimeoutMs: 180000, authStrategy: new LocalAuth({ dataPath: session }), puppeteer: { headless: true, executablePath, args: ['--disable-gpu', '--no-first-run'] } });
  client.on('ready', () => fs.writeFileSync(linked, ''));
  client.on('disconnected', why => { if (why === 'LOGOUT') fs.rmSync(linked, { force: true }); log('WhatsApp disconnected: ' + why); process.exit(1); });
  client.on('auth_failure', why => { log('WhatsApp login failed: ' + why); process.exit(1); });
  process.on('unhandledRejection', e => { log('Error: ' + (e && e.message)); process.exit(1); });

  const bot = createBot({ call, client, log });
  const started = Date.now();
  client.initialize().catch(e => { log('Could not start WhatsApp: ' + e.message); process.exit(1); });
  log('Bot started');
  for (;;) {
    let next = 'wait';
    try { next = await bot.step(); } catch (e) { log('Site not reachable: ' + e.message); }
    if (next === 'restart') { fs.rmSync(linked, { force: true }); process.exit(1); }
    if (bot.st.status === 'starting' && Date.now() - started > 5 * 60000) {
      if (client.pupPage && client.pupPage.url().includes('/login')) fs.rmSync(linked, { force: true });
      log('WhatsApp did not load, starting again');
      process.exit(1);
    }
    if (next !== 'again') await wait(bot.st.status === 'ready' ? POLL_MS : QR_POLL_MS);
  }
}

module.exports = { createBot, browserPath };
if (require.main === module) main();
