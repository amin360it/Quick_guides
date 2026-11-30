// Probe 5: topics.html empty state.
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..');
let html = fs.readFileSync(path.join(root, 'topics.html'), 'utf8');

const probe = `
<script>
window.addEventListener('load', function () {
  setTimeout(function () {
    var rows = [];
    var e = document.getElementById('topicEmpty');
    var vis = function () {
      if (!e) return 'missing';
      var r = e.getBoundingClientRect();
      return (getComputedStyle(e).display === 'none' || r.height === 0) ? 'hidden' : 'VISIBLE';
    };
    var s = document.getElementById('topicSearch');
    rows.push('on load: empty=' + vis());
    s.value = 'zzzznotathing'; s.dispatchEvent(new Event('input', { bubbles: true }));
    rows.push('no-match: empty=' + vis() + ' term="' + (document.getElementById('topicTerm') || {}).textContent + '"');
    s.value = 'docker'; s.dispatchEvent(new Event('input', { bubbles: true }));
    rows.push('match: empty=' + vis() + ' count="' + (document.getElementById('topicCount') || {}).textContent + '"');
    s.value = ''; s.dispatchEvent(new Event('input', { bubbles: true }));
    rows.push('cleared: empty=' + vis() + ' count="' + (document.getElementById('topicCount') || {}).textContent + '"');
    var pre = document.createElement('pre');
    pre.id = 'probe';
    pre.textContent = rows.join('\\n');
    document.body.appendChild(pre);
  }, 150);
});
</script>
`;
fs.writeFileSync(path.join(root, '_probe5.html'), html.replace('</body>', probe + '</body>'));
console.log('wrote _probe5.html');
