// Locate the first codeWrap opener that begins while another is still open.
const fs = require('fs');
const path = require('path');
const file = path.resolve(__dirname, '../../react-native.html');
const s = fs.readFileSync(file, 'utf8');
const open = '<div class="codeWrap"><pre><code>';
const close = '</code></pre></div>';
const re = /(<div class="codeWrap"><pre><code>|<\/code><\/pre><\/div>)/g;
let depth = 0, pending = -1, n = 0, m;
while ((m = re.exec(s))) {
  if (m[0] === open) {
    n++;
    if (depth > 0) {
      const line = s.slice(0, m.index).split('\n').length;
      console.log(`nested opener #${n} at byte ${m.index}, line ${line}; previous opener at byte ${pending}`);
      console.log('--- context before suspect ---');
      console.log(s.slice(Math.max(0, pending - 260), m.index + 320));
      console.log('--- end context ---');
      break;
    }
    depth = 1;
    pending = m.index;
  } else {
    if (depth === 0) {
      const line = s.slice(0, m.index).split('\n').length;
      console.log(`stray closer at byte ${m.index}, line ${line}`);
      break;
    }
    depth = 0;
  }
}
if (depth === 1 && m === null) {
  const line = s.slice(0, pending).split('\n').length;
  console.log(`unterminated final opener at byte ${pending}, line ${line}`);
}
