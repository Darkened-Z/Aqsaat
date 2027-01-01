// Aqsaat WhatsApp bot for the shop PC. It asks the site what to send, sends it, and
// reports back. It holds no customer data and no database key. launcher.js starts it
// and replaces it when a new version is on the site.
const fs = require('fs');
const path = require('path');
const { execFileSync, spawn } = require('child_process');

const POLL_MS = 30000;
const QR_POLL_MS = 8000;
const GAP_MS = 8000;          // a steady, human pace between messages
const PROBE_MS = 20000;
const OFFLINE_MS = 5 * 60000;
const CHECK_MS = 10 * 60000;
// The hidden page can die, often when the internet drops, without WhatsApp saying so.
const PAGE_GONE = /detached|closed|destroyed|crash|Protocol error|find context|timed out|not answering/i;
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

// Windows does not go to sleep by itself while this runs. The screen can still turn
// off, and it ends with the bot. Closing the lid or shutting down works as usual.
function stayAwake(log) {
  const ps = "$t = Add-Type -PassThru -Name Power -Namespace Aqsaat -MemberDefinition '[DllImport(\"kernel32.dll\")] public static extern uint SetThreadExecutionState(uint f);'; if ($t::SetThreadExecutionState([uint32]2147483649)) { 'awake' } else { 'refused' }; Wait-Process -Id $env:BOT_PID -ErrorAction SilentlyContinue";
  const child = spawn('powershell', ['-NoProfile', '-EncodedCommand', Buffer.from(ps, 'utf16le').toString('base64')], { env: { ...process.env, BOT_PID: String(process.pid) }, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
  child.stdout.on('data', d => log(/awake/.test(d) ? 'Keeping this PC awake' : 'Could not keep this PC awake'));
  child.on('error', () => log('Could not keep this PC awake'));
  return child;
}

function createBot({ call, client, log = () => {}, gap = GAP_MS, ackMs = 60000, probeMs = PROBE_MS, offlineMs = OFFLINE_MS, checkMs = CHECK_MS, info = () => undefined }) {
  const st = { status: 'starting', qr: null, results: [], broken: false, offlineSince: 0 };
  client.on('qr', qr => { if (st.status !== 'qr') log('Waiting for the QR scan'); st.status = 'qr'; st.qr = qr; });
  client.on('ready', () => { st.status = 'ready'; st.qr = null; log('WhatsApp connected'); });

  // WhatsApp's ticks: 0 waiting, 1 accepted by WhatsApp, 2 on the customer's phone, -1 refused.
  const ours = new Map();
  client.on('message_ack', (msg, ack) => {
    const o = ours.get(msg.id._serialized);
    if (!o) return;
    o.ack = ack < 0 ? ack : Math.max(o.ack, ack);
    if (o.ack >= 2 && !o.told) { o.told = true; st.results = [...st.results, { id: o.id, delivered: true }]; log(`Message ${o.id}: delivered`); }
  });

  const broke = why => { if (!st.broken) log('WhatsApp page stopped working: ' + why); st.broken = true; };

  async function probe() {
    let timer;
    try {
      const state = await Promise.race([client.getState(), new Promise((_, no) => { timer = setTimeout(() => no(new Error('not answering')), probeMs); })]);
      st.offlineSince = ['OPENING', 'TIMEOUT', 'PAIRING', 'UNPAIRED', 'UNPAIRED_IDLE'].includes(state) ? st.offlineSince || Date.now() : 0;
      if (st.offlineSince && Date.now() - st.offlineSince > offlineMs) broke('no connection to WhatsApp');
    } catch (e) { broke(e.message); }
    clearTimeout(timer);
  }

  async function send(m) {
    if (st.status !== 'ready' || st.broken) return { id: m.id, retry: true };
    let handed = false;
    try {
      const to = await client.getNumberId(m.phone);
      if (!to) return { id: m.id, ok: false, error: 'This number is not on WhatsApp' };
      handed = true;
      const msg = await client.sendMessage(to._serialized, m.text);
      if (!msg) return { id: m.id, ok: false, error: 'WhatsApp did not open the chat' };
      // The call above returns before the message has left this PC.
      const o = { id: m.id, ack: msg.ack || 0, told: false };
      ours.set(msg.id._serialized, o);
      if (ours.size > 300) ours.delete(ours.keys().next().value);
      for (const end = Date.now() + ackMs; o.ack === 0 && Date.now() < end;) await wait(Math.min(500, ackMs));
      if (o.ack < 0) return { id: m.id, ok: false, error: 'WhatsApp refused the message' };
      if (o.ack === 0) return { id: m.id, unconfirmed: true, error: 'WhatsApp did not confirm it' };
      return { id: m.id, ok: true };
    } catch (e) {
      if (!PAGE_GONE.test(e.message)) return { id: m.id, ok: false, error: e.message };
      broke(e.message);
      // Once handed over it may have gone out, except when the page was already gone.
      return handed && !/detached Frame/.test(e.message) ? { id: m.id, unconfirmed: true, error: 'WhatsApp did not confirm it' } : { id: m.id, retry: true };
    }
  }

  // Ticks that came while this PC was off are not announced, so they are looked up.
  const looked = new Map();
  let checkAt = 0;
  async function check(list) {
    for (const m of list) {
      if (st.broken) return;
      try {
        const to = await client.getNumberId(m.phone);
        const chat = to && await client.getChatById(to._serialized);
        const mine = chat ? (await chat.fetchMessages({ limit: 10, fromMe: true })).filter(x => String(x.body).trim() === String(m.text).trim()) : [];
        const ack = mine.length ? Math.max(...mine.map(x => x.ack || 0)) : null;
        if (ack >= 2) st.results = [...st.results, { id: m.id, delivered: true }];
        if (looked.get(m.id) !== ack) log(`Message ${m.id}: ${ack === null ? 'not found in WhatsApp' : ack >= 2 ? 'delivered' : ack === 1 ? 'not on the phone yet' : 'never left this PC'}`);
        looked.set(m.id, ack);
      } catch (e) {
        if (PAGE_GONE.test(e.message)) return broke(e.message);
        log(`Message ${m.id}: could not be looked up, ${e.message}`);
      }
    }
  }

  async function step() {
    if (st.status === 'ready' && !st.broken) await probe();
    const results = st.results;
    const up = st.status === 'ready' && !st.broken && !st.offlineSince;
    const due = up && Date.now() >= checkAt;
    const r = await call({ status: up || st.status !== 'ready' ? st.status : 'starting', qr: st.qr, results, info: info(), check: due });
    if (due) checkAt = Date.now() + checkMs;
    st.results = st.results.slice(results.length);
    if (r.logout) { log('Unlinked from the site'); await client.logout(); return 'restart'; }
    if (st.broken && !st.results.length) return 'reload';
    for (const m of r.messages || []) {
      if (!st.broken) await wait(gap);
      const x = await send(m);
      st.results = [...st.results, x];
      log(`Message ${m.id}: ${x.ok ? 'sent' : x.retry ? 'put back' : x.unconfirmed ? x.error : 'failed, ' + x.error}`);
    }
    await check(r.check || []);
    return st.results.length ? 'again' : 'wait';
  }
  return { st, step };
}

async function main() {
  const dir = process.env.AQSAAT_DIR || __dirname;
  const version = process.env.AQSAAT_VERSION || '';
  const logFile = path.join(dir, 'bot.log');
  const log = t => { const line = `${new Date().toLocaleString('en-GB')}  ${t}`; console.log(line); fs.appendFileSync(logFile, line + '\n'); };
  // The last log lines go to the site, so a problem can be seen without going to the PC.
  const info = () => { const number = (client.info && client.info.wid && client.info.wid.user) || ''; try { return { version, number, log: fs.readFileSync(logFile, 'utf8').trim().split('\n').slice(-20) }; } catch (e) { return { version, number, log: [] }; } };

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

  const bot = createBot({ call, client, log, info });
  let stopping = false;
  const quit = async () => { await Promise.race([client.destroy().catch(() => {}), wait(10000)]); process.exit(0); };
  process.on('message', m => { if (m === 'stop') stopping = true; });
  process.on('disconnect', () => process.exit(0));
  const started = Date.now();
  client.initialize().catch(e => { log('Could not start WhatsApp: ' + e.message); process.exit(1); });
  log('Bot started' + (version && ', version ' + version));
  stayAwake(log);
  for (;;) {
    let next = 'wait';
    try {
      next = await bot.step();
      if (bot.st.status !== 'starting' && process.send) process.send('healthy');
    } catch (e) { log('Site not reachable: ' + e.message); }
    if (stopping && next !== 'again' && next !== 'restart') await quit();
    if (next === 'reload') { log('Starting WhatsApp again'); await Promise.race([client.destroy().catch(() => {}), wait(10000)]); process.exit(1); }
    if (next === 'restart') { fs.rmSync(linked, { force: true }); process.exit(1); }
    if (bot.st.status === 'starting' && Date.now() - started > 5 * 60000) {
      if (client.pupPage && client.pupPage.url().includes('/login')) fs.rmSync(linked, { force: true });
      log('WhatsApp did not load, starting again');
      process.exit(1);
    }
    if (next !== 'again') for (let t = bot.st.status === 'ready' ? POLL_MS : QR_POLL_MS; t > 0 && !stopping; t -= 1000) await wait(1000);
  }
}

module.exports = { createBot, browserPath, stayAwake };
if (require.main === module) main();
