// Runs every lesson challenge: the hint solution must pass, the starter must not. node tools/check-challenges.js
global.window = global; const fs = require('fs'), path = require('path');
require('../js/yaml.js'); require('../js/lab.js');
const dir = path.join(__dirname, '../js/lessons');
fs.readdirSync(dir).filter(f => /^\d/.test(f)).sort().forEach(f => eval(fs.readFileSync(path.join(dir, f), 'utf8')));
let bad = 0;
for (const l of LESSONS) {
  const ch = l.challenge; if (!ch || !ch.check) continue;
  const test = text => { const r = CI.run(text, ch.event || 'push:main', ch); try { return ch.check(r, (k, o) => CI.run(text, k, Object.assign({}, ch, o))); } catch (e) { return 'check error: ' + e.message; } };
  const h = test(ch.hint), s = test(ch.starter);
  if (h !== true) { bad++; console.log(`HINT FAILS ${l.num} ${l.id}: ${h}`); }
  if (s === true) { bad++; console.log(`STARTER PASSES ${l.num} ${l.id}`); }
}
console.log(LESSONS.filter(l => l.challenge).length + ' challenges, problems ' + bad);
