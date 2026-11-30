// Scratch: report computed paragraph margins and a real gap between two
// consecutive plain paragraphs in a guide. Reads only; deletes its temp copy.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const root = path.resolve(__dirname, '../..');
const tmp = path.join(root, '_measure.html');
let src = fs.readFileSync(path.join(root, 'alpinejs.html'), 'utf8');
src = src.replace('</body>', `<script>
window.addEventListener('load',function(){setTimeout(function(){
  var m=document.getElementById('content');
  var plain=[].filter.call(m.querySelectorAll('section.chapter p'),function(e){return !e.className;});
  var d=m.querySelector('.topic-desc'), n=m.querySelector('.code-note');
  var out='p-mb='+getComputedStyle(plain[0]).marginBottom+' td='+getComputedStyle(d).margin+' cn='+getComputedStyle(n).margin;
  var pair=[].filter.call(plain,function(e,i,a){return a[i+1]&&!a[i+1].className;})[0];
  if(pair){var a=pair.getBoundingClientRect(),b=pair.nextElementSibling.getBoundingClientRect();out+=' gap='+Math.round(b.top-a.bottom);}
  document.title=out;
},400);});
</script></body>`);
fs.writeFileSync(tmp, src);
const out = execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--disable-gpu', '--window-size=1440,900',
  '--virtual-time-budget=5000', '--dump-dom',
  'file:///' + tmp.replace(/\\/g, '/')
], { encoding: 'utf8', maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] });
console.log((out.match(/<title>([^<]*)<\/title>/) || [])[1]);
fs.unlinkSync(tmp);
