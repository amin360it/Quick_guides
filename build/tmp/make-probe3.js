// Probe 3: a stack plus a search term that does match its cards.
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..');
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

const probe = `
<script>
window.addEventListener('load', function () {
  setTimeout(function () {
    var n = function () { return document.querySelectorAll('.am-card:not(.hide)').length; };
    var rows = [];
    var rust = document.querySelector('.am-stack-chip[data-stack="rust"]');
    rust.click();
    rows.push('rust alone: ' + n() + ' cards');
    var s = document.getElementById('hubSearch');
    s.value = 'rust'; s.dispatchEvent(new Event('input', { bubbles: true }));
    rows.push('rust + search "rust": ' + n() + ' cards, result="' +
      document.getElementById('resultCount').textContent + '"');
    var pre = document.createElement('pre');
    pre.id = 'probe';
    pre.textContent = rows.join('\\n');
    document.body.appendChild(pre);
  }, 120);
});
</script>
`;
fs.writeFileSync(path.join(root, '_probe3.html'), html.replace('</body>', probe + '</body>'));
console.log('wrote _probe3.html');
