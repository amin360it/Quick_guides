const fs = require('fs');
const s = fs.readFileSync('system-design-mastery.html', 'utf8');
console.log('logoRe', /<span class="logo-page">[^<]*<\/span>/.test(s));
console.log('footRe', /<footer>\s*<div class="foot-inner">\s*<p><strong>[^<]*<\/strong>/.test(s));
const r = require('./../newguides/gd-roster.js').find(x => x.key === '3d-game-development');
console.log('desc len', r.description.length, r.description);
