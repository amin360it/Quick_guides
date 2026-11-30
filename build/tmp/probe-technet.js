// Probe: render tech-networking.html and read chapter 10b back from the DOM.
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..');
let html = fs.readFileSync(path.join(root, 'tech-networking.html'), 'utf8');

const probe = `
<script>
window.addEventListener('load', function () {
  var rows = [];
  var h2 = document.getElementById('ch10b');
  var sec = h2.closest('section');
  rows.push('chapter h3: ' + sec.querySelectorAll('h3[data-toc]').length +
            '  h4: ' + sec.querySelectorAll('h4').length);
  rows.push('first heading text: "' + sec.querySelector('h3').textContent.trim() + '"');
  var bad = [];
  sec.querySelectorAll('h3').forEach(function (h) {
    if (h.children.length) bad.push(h.id + ' contains ' + h.children.length + ' elements');
  });
  rows.push('headings containing markup: ' + (bad.length ? bad.join('; ') : 'none'));
  var emptyP = 0;
  sec.querySelectorAll('p').forEach(function (p) { if (!p.textContent.trim()) emptyP++; });
  rows.push('empty paragraphs: ' + emptyP);
  rows.push('prose after each heading: ' + Array.prototype.map.call(
    sec.querySelectorAll('h3[data-toc]'), function (h) {
      return h.id.replace('ch10b-', '') + '=' + (h.nextElementSibling ? h.nextElementSibling.tagName : 'NONE');
    }).join(' '));
  var pre = document.createElement('pre');
  pre.id = 'probe';
  pre.textContent = rows.join('\\n');
  document.body.appendChild(pre);
});
</script>
`;
fs.writeFileSync(path.join(root, '_probetn.html'), html.replace('</body>', probe + '</body>'));
console.log('wrote _probetn.html');
