'use strict';
const fs = require('fs');
const path = require('path');
const dir = path.resolve('build/newguides');
const { buildFragment } = require(dir + '/gd-lib.js');
for (const f of fs.readdirSync(dir).filter((x) => /^gd-.*-p\d+\.js$/.test(x)).sort()) {
  let v;
  try { v = require(path.join(dir, f)); } catch (e) { continue; }
  for (const ch of v) {
    let status = 'OK';
    try { buildFragment({ key: ch.id, chapters: [ch] }, { chapters: 1 }); }
    catch (e) { status = 'BAD: ' + e.message; }
    console.log(ch.id, '|', ch.title, '| topics:', ch.topics.length, '|', status);
  }
}
