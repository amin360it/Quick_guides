// Build a temporary copy of index.html with an inline probe that clicks every
// stack chip and reports how many cards the reader actually sees.
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..');
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

const probe = `
<script>
window.addEventListener('load', function () {
  setTimeout(function () {
    var out = [];
    var chips = document.querySelectorAll('.am-stack-chip');
    chips.forEach(function (chip) {
      chip.click();
      var shown = document.querySelectorAll('.am-card:not(.hide)').length;
      var bandsShown = 0;
      document.querySelectorAll('.am-band[data-cat]').forEach(function (b) {
        if (getComputedStyle(b).display !== 'none') bandsShown++;
      });
      var visibleCards = 0;
      document.querySelectorAll('.am-card').forEach(function (c) {
        var r = c.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && getComputedStyle(c).display !== 'none') visibleCards++;
      });
      out.push(chip.getAttribute('data-stack') + ' | cards=' + shown +
               ' | bands=' + bandsShown + ' | rendered=' + visibleCards +
               ' | count="' + (document.getElementById('resultCount') || {}).textContent + '"');
      chip.click(); // clear
    });
    var pre = document.createElement('pre');
    pre.id = 'probe';
    pre.textContent = out.join('\\n');
    document.body.appendChild(pre);
  }, 120);
});
</script>
`;
html = html.replace('</body>', probe + '</body>');
fs.writeFileSync(path.join(root, '_stacktest.html'), html);
console.log('wrote _stacktest.html');
