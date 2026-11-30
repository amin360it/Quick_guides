// Scratch: horizontal overflow check at several widths. Reads only.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const root = path.resolve(__dirname, '../..');
const tmp = path.join(root, '_measure.html');
const page = process.argv[2] || 'alpinejs.html';
let src = fs.readFileSync(path.join(root, page), 'utf8');
src = src.replace('</body>', `<script>
window.addEventListener('load',function(){setTimeout(function(){
  document.title='O|sw='+document.documentElement.scrollWidth+'|cw='+document.documentElement.clientWidth+
    '|mainRight='+Math.round(document.getElementById('content').getBoundingClientRect().right);
},400);});
</script></body>`);
fs.writeFileSync(tmp, src);
for (const w of [1600, 1440, 1200, 1024, 960, 901, 900, 760, 400, 360]) {
  const out = execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe', [
    '--headless=new', '--disable-gpu', '--window-size=' + w + ',900',
    '--virtual-time-budget=4000', '--dump-dom',
    'file:///' + tmp.replace(/\\/g, '/')
  ], { encoding: 'utf8', maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] });
  console.log(String(w).padStart(4) + '  ' + ((out.match(/<title>([^<]*)<\/title>/) || [])[1] || ''));
}
fs.unlinkSync(tmp);
