// The launcher against a local fake site with tiny stand-in bots. Run: npm run test:wa
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const http = require('http');
const path = require('path');
const { spawnSync } = require('child_process');
const { createLauncher } = require('../public/bot/launcher.js');

const good = n => `require('fs').appendFileSync(process.env.AQSAAT_DIR + '/ran', '${n} ' + process.env.AQSAAT_VERSION + '\\n'); process.send('healthy'); process.on('message', m => m === 'stop' && process.exit(0)); process.on('disconnect', () => process.exit()); setInterval(() => {}, 1000);`;
const crash = "require('fs').appendFileSync(process.env.AQSAAT_DIR + '/ran', 'crash\\n'); process.exit(1);";
const until = async (fn, what) => { for (let i = 0; i < 200; i++) { if (fn()) return; await new Promise(r => setTimeout(r, 50)); } throw new Error('never: ' + what); };

(async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wa-launcher-'));
  const www = path.join(root, 'bot'), dir = path.join(root, 'pc one');
  fs.mkdirSync(www); fs.mkdirSync(dir);
  let up = true, spoil = false;
  const server = http.createServer((q, r) => { const f = path.join(root, q.url.split('?')[0]); if (!up || !fs.existsSync(f)) { r.statusCode = 500; return r.end(); } r.end(spoil && f.endsWith('bot.js') ? 'cut off' : fs.readFileSync(f)); });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const release = (bot, lock = '{"a":1}') => { fs.writeFileSync(www + '/bot.js', bot); fs.writeFileSync(www + '/package.json', '{}'); fs.writeFileSync(www + '/package-lock.json', lock); spawnSync(process.execPath, [path.join(__dirname, 'bot-version.js'), www]); return JSON.parse(fs.readFileSync(www + '/version.json')).id; };
  const logs = []; let installs = 0;
  const l = createLauncher({ dir, site: `http://127.0.0.1:${server.address().port}`, log: t => logs.push(t), checkMs: 150, restartMs: 50, stopMs: 2000, npm: d => { installs++; fs.mkdirSync(d + '/node_modules'); fs.writeFileSync(d + '/node_modules/x', 'x'); } });
  const ran = () => (fs.existsSync(dir + '/ran') ? fs.readFileSync(dir + '/ran', 'utf8') : '');
  const has = t => ran().includes(t);
  const step = async (name, fn) => { try { await fn(); console.log('ok   ' + name); } catch (e) { console.log('FAIL ' + name + '\n     ' + e.message + '\n     ' + logs.slice(-6).join('\n     ')); process.exit(1); } };
  let running, a, b;

  await step('first start downloads and runs the bot', async () => { a = release(good('one')); running = l.run(); await until(() => has('one ' + a), 'one'); await until(() => l.versions.proven, 'proven'); assert.equal(installs, 1); });
  await step('a new version on the site replaces it by itself', async () => { b = release(good('two')); await until(() => has('two ' + b), 'two'); await until(() => l.versions.proven, 'proven'); assert.equal(l.versions.previous, a); assert.equal(installs, 1); assert.ok(fs.existsSync(path.join(dir, 'app-' + b, 'node_modules/x'))); });
  await step('a version that crashes is dropped for the one before', async () => { const c = release(crash); await until(() => l.versions.bad.includes(c), 'bad'); await until(() => ran().split('two ' + b).length > 2, 'two again'); assert.equal(l.versions.current, b); assert.equal(ran().split('crash').length - 1, 3); });
  await step('a version with a typing mistake never starts', async () => { const c = release('this is (not code'); await until(() => l.versions.bad.includes(c), 'bad'); assert.equal(l.versions.current, b); });
  await step('a broken download is refused and tried again', async () => { spoil = true; const c = release(good('three'), '{"a":2}'); await until(() => logs.some(x => x.includes('did not download correctly')), 'refused'); assert.equal(l.versions.current, b); spoil = false; await until(() => has('three ' + c), 'three'); assert.equal(installs, 2); });
  await step('the bot keeps running while the site is down', async () => { const n = ran(); up = false; await new Promise(r => setTimeout(r, 500)); assert.equal(ran(), n); up = true; });
  l.stop('quit'); await running; server.close();
  fs.rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  console.log('6 passed, 0 failed'); process.exit(0);
})();
