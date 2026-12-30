'use strict';
const { makeGuide } = require('../newguides/gd-compose');
const R = require('../newguides/gd-roster');
const { buildFragment } = require('../newguides/gd-lib');
const d = makeGuide(R[0].key, R[0]);
console.log('chapters', d.chapters.length, 'topics', d.chapters.reduce((a, c) => a + c.topics.length, 0));
const h = buildFragment(d);
console.log('bytes', h.length, 'h4', (h.match(/<h4>/g) || []).length, 'code', (h.match(/<div class="codeWrap"><pre><code>/g) || []).length);
console.log('sample h4:', d.chapters[0].topics[0].h4[0][1]);
