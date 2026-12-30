// Runs before every build: the shop PC compares this file with what it has and
// updates itself when it differs.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const dir = process.argv[2] || path.join(__dirname, '../public/bot');
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const files = {};
for (const f of ['bot.js', 'package.json', 'package-lock.json']) files[f] = sha(fs.readFileSync(path.join(dir, f)));
const id = sha(Object.values(files).join()).slice(0, 12);
fs.writeFileSync(path.join(dir, 'version.json'), JSON.stringify({ id, files }) + '\n');
console.log('WhatsApp bot version ' + id);
