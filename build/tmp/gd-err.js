'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const dir = path.resolve('build/newguides');
for (const f of fs.readdirSync(dir).filter((x) => /^gd-.*-p\d+\.js$/.test(x)).sort()) {
  const src = fs.readFileSync(path.join(dir, f), 'utf8').replace(/^\uFEFF/, '');
  try { new vm.Script(src, { filename: f }); }
  catch (e) {
    console.log('=== ' + f);
    console.log(String(e.stack).split('\n').slice(0, 8).join('\n'));
  }
}
