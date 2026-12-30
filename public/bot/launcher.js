// Keeps the bot running and up to date. The bot itself lives in app-<version> folders;
// a new version is fully downloaded and checked before the switch, and one that does
// not start is dropped for the version before it. Kept small: this file is only
// replaced by running the setup again.
const fs = require('fs');
const net = require('net');
const path = require('path');
const crypto = require('crypto');
const { fork, spawnSync } = require('child_process');

const LOCK_PORT = 47813;
const ALREADY_RUNNING = 3;    // run.cmd stops its loop on this
const FILES = ['bot.js', 'package.json', 'package-lock.json'];
const wait = ms => new Promise(r => setTimeout(r, ms));
const sha = b => crypto.createHash('sha256').update(b).digest('hex');

function createLauncher({ dir, site, log, checkMs = 10 * 60000, restartMs = 15000, stopMs = 3 * 60000, sickMs = 15 * 60000, npm = npmInstall }) {
  const file = path.join(dir, 'versions.json');
  const app = id => path.join(dir, 'app-' + id);
  const usable = id => !!id && fs.existsSync(path.join(app(id), 'bot.js'));
  let v = { current: null, previous: null, bad: [], proven: false };
  try { v = { ...v, ...JSON.parse(fs.readFileSync(file, 'utf8')) }; } catch (e) { /* first run */ }
  const save = () => { fs.writeFileSync(file + '.tmp', JSON.stringify(v)); fs.renameSync(file + '.tmp', file); };

  async function get(name) {
    const r = await fetch(`${site}/bot/${name}?t=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(60000) });
    if (!r.ok) throw new Error(`${name}: ${r.status}`);
    return Buffer.from(await r.arrayBuffer());
  }
  const latest = async () => JSON.parse(await get('version.json'));
  const siteUp = () => latest().then(() => true, () => false);

  // Returns true when a new version is ready to run.
  async function update() {
    const next = await latest();
    if (!/^[0-9a-f]{12}$/.test(next.id) || (next.id === v.current && usable(v.current)) || v.bad.includes(next.id)) return false;
    log(`Downloading version ${next.id}`);
    const tmp = app('new');
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
    fs.mkdirSync(tmp, { recursive: true });
    for (const f of FILES) {
      const body = await get(f);
      if (sha(body) !== next.files[f]) throw new Error(`${f} did not download correctly`);
      fs.writeFileSync(path.join(tmp, f), body);
    }
    const check = spawnSync(process.execPath, ['--check', path.join(tmp, 'bot.js')], { windowsHide: true });
    if (check.status !== 0) { v.bad.push(next.id); save(); throw new Error('the new version has a mistake in it, keeping the old one'); }
    const lock = 'package-lock.json';
    if (usable(v.current) && sha(fs.readFileSync(path.join(app(v.current), lock))) === next.files[lock]) await fs.promises.cp(path.join(app(v.current), 'node_modules'), path.join(tmp, 'node_modules'), { recursive: true });
    else await npm(tmp);
    fs.rmSync(app(next.id), { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
    fs.renameSync(tmp, app(next.id));
    const old = [v.previous, v.current];
    // Only a version that has worked is worth going back to.
    v = { ...v, previous: v.proven && usable(v.current) ? v.current : v.previous, current: next.id, proven: false, bad: v.bad.slice(-20) };
    save();
    old.filter(id => id && id !== v.previous && id !== v.current).forEach(id => { try { fs.rmSync(app(id), { recursive: true, force: true }); } catch (e) { /* still in use, harmless */ } });
    log(`Version ${next.id} is ready`);
    return true;
  }

  function rollBack() {
    log(`Version ${v.current} does not start, going back to ${v.previous}`);
    v = { ...v, bad: [...v.bad, v.current], current: v.previous, previous: null, proven: true };
    save();
  }

  // Runs the bot until it stops. 'updated' = stopped on purpose for a new version.
  function runOnce() {
    return new Promise(done => {
      const child = fork(path.join(app(v.current), 'bot.js'), [], { cwd: dir, env: { ...process.env, AQSAAT_DIR: dir, AQSAAT_VERSION: v.current }, windowsHide: true });
      let healthy = false, why = null, killer = null;
      const stop = reason => {
        if (why) return;
        why = reason;
        if (child.connected) child.send('stop', () => {});
        killer = setTimeout(() => child.kill(), stopMs);
      };
      child.on('message', m => { if (m === 'healthy') { healthy = true; if (!v.proven) { v.proven = true; save(); } } });
      const sick = setTimeout(() => { if (!healthy) stop('sick'); }, sickMs);
      let busy = false;
      const timer = setInterval(async () => {
        if (busy || why) return;
        busy = true;
        try { if (await update()) stop('updated'); } catch (e) { log('Update check: ' + e.message); }
        busy = false;
      }, checkMs);
      child.on('error', e => log('Bot: ' + e.message));
      child.on('close', () => { clearInterval(timer); clearTimeout(sick); clearTimeout(killer); done({ healthy, why }); });
      api.stop = stop;
    });
  }

  async function run() {
    let fails = 0;
    for (;;) {
      try { if (await update()) fails = 0; } catch (e) { log('Update check: ' + e.message); }
      if (!usable(v.current)) { if (usable(v.previous)) rollBack(); else { await wait(restartMs); continue; } }
      const r = await runOnce();
      if (r.why === 'quit') return;
      if (r.why === 'updated') { fails = 0; continue; }
      // Without internet no version can start, so that is not held against this one.
      if (r.healthy) fails = 0; else if (await siteUp()) fails++;
      if (fails >= 3 && !v.proven && usable(v.previous)) { rollBack(); fails = 0; }
      await wait(restartMs);
    }
  }
  const api = { run, update, stop: () => {}, get versions() { return v; } };
  return api;
}

function npmInstall(cwd) {
  const cli = path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js');
  const r = spawnSync(process.execPath, [cli, 'ci', '--no-audit', '--no-fund', '--loglevel=error', '--prefer-offline'], { cwd, env: { ...process.env, PATH: path.dirname(process.execPath) + ';' + process.env.PATH, PUPPETEER_SKIP_DOWNLOAD: '1' }, windowsHide: true, encoding: 'utf8', timeout: 15 * 60000 });
  if (r.status !== 0) throw new Error('the bot files did not download fully: ' + String(r.stderr || r.error || '').trim().slice(-200));
}

async function main() {
  const dir = __dirname;
  const logFile = path.join(dir, 'bot.log');
  if (fs.existsSync(logFile) && fs.statSync(logFile).size > 1e6) fs.renameSync(logFile, logFile + '.old');
  const log = t => { const line = `${new Date().toLocaleString('en-GB')}  ${t}`; console.log(line); fs.appendFileSync(logFile, line + '\n'); };
  const { site } = JSON.parse(fs.readFileSync(path.join(dir, 'config.json'), 'utf8').replace(/^\uFEFF/, ''));
  const launcher = createLauncher({ dir, site, log });

  if (process.argv.includes('--install')) {
    try { await launcher.update(); } catch (e) { log(e.message); }
    process.exit(launcher.versions.current ? 0 : 1);
  }
  await new Promise(ok => net.createServer().once('error', () => { log('Already running'); process.exit(ALREADY_RUNNING); }).listen(LOCK_PORT, '127.0.0.1', ok));
  fs.writeFileSync(path.join(dir, 'bot.pid'), String(process.pid));
  await launcher.run();
}

module.exports = { createLauncher };
if (require.main === module) main();
