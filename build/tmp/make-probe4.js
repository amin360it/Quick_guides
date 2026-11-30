// Probe 4: the empty-state card. It must be absent at rest, appear only when a
// filter matches nothing, and name what was searched for.
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..');
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

const probe = `
<script>
window.addEventListener('load', function () {
  setTimeout(function () {
    var rows = [];
    var e = document.getElementById('emptyState');
    var vis = function () {
      if (!e) return 'missing';
      var r = e.getBoundingClientRect();
      return (getComputedStyle(e).display === 'none' || r.height === 0) ? 'hidden' : 'VISIBLE';
    };
    var s = document.getElementById('hubSearch');
    var on = function () { return document.querySelectorAll('.am-card:not(.hide)').length; };
    rows.push('on load: empty=' + vis() + ' cards=' + on());
    s.value = 'zzzznotathing'; s.dispatchEvent(new Event('input', { bubbles: true }));
    rows.push('no-match search: empty=' + vis() + ' term="' + (document.getElementById('emptyTerm') || {}).textContent + '" cards=' + on());
    s.value = ''; s.dispatchEvent(new Event('input', { bubbles: true }));
    rows.push('cleared: empty=' + vis() + ' cards=' + on());
    document.querySelector('.am-stack-chip[data-stack="rust"]').click();
    s.value = 'zzzznotathing'; s.dispatchEvent(new Event('input', { bubbles: true }));
    rows.push('rust + no-match: empty=' + vis() + ' term="' + (document.getElementById('emptyTerm') || {}).textContent + '"');
    s.value = ''; s.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('.am-stack-chip[data-stack="rust"]').click();
    rows.push('back to all: empty=' + vis() + ' cards=' + on());
    var pre = document.createElement('pre');
    pre.id = 'probe';
    pre.textContent = rows.join('\\n');
    document.body.appendChild(pre);
  }, 150);
});
</script>
`;
fs.writeFileSync(path.join(root, '_probe4.html'), html.replace('</body>', probe + '</body>'));
console.log('wrote _probe4.html');
