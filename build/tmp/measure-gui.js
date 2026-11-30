// Scratch: measure computed layout of a page in headless Chrome.
// Usage: node build/tmp/measure-gui.js <page.html> [width]
// Copies the page, injects a measuring script, runs Chrome --dump-dom and
// prints the rects. Temporary copy is deleted afterwards. Nothing is written
// to the shipped library.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const page = process.argv[2];
const width = process.argv[3] || '1440';
const root = path.resolve(__dirname, '../..');
const tmp = path.join(root, '_measure.html');

let src = fs.readFileSync(path.join(root, page), 'utf8');
const inject = `<script>
window.addEventListener('load',function(){setTimeout(function(){
  function r(el){ if(!el) return 'none'; var b=el.getBoundingClientRect();
    return [Math.round(b.left),Math.round(b.right),Math.round(b.top),Math.round(b.bottom)].join(','); }
  var m=document.getElementById('content');
  var sid=document.getElementById('sidebar');
  var band=m?m.querySelector('.am-band'):null;
  var p=m?m.querySelector('section.chapter p'):null;
  var ps=m?[].filter.call(m.querySelectorAll('section.chapter p'),function(e){return !e.className;}):[];
  var gap='n/a';
  if(ps.length>1){
    var a=ps[0].getBoundingClientRect(), b=ps[1].getBoundingClientRect();
    gap=Math.round(b.top-a.bottom);
  }
  document.title='M|vw='+innerWidth+'|sidebar='+r(sid)+'|main='+r(m)+'|band='+r(band)+'|p='+r(p)+'|pgap='+gap+'|footer='+r(document.querySelector('footer'));
},400);});
</script></body>`;
src = src.replace('</body>', inject);
fs.writeFileSync(tmp, src);

const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const url = 'file:///' + tmp.replace(/\\/g, '/');
const out = execFileSync(chrome, [
  '--headless=new', '--disable-gpu', '--window-size=' + width + ',900',
  '--virtual-time-budget=5000', '--dump-dom', url
], { encoding: 'utf8', maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] });

const m = out.match(/<title>([^<]*)<\/title>/);
console.log(page + '  ' + (m ? m[1] : '(no measurement)'));
fs.unlinkSync(tmp);
