// Probe 2: the interactions around the stack chips - toggle off, category
// hand-off, and a search typed while a stack is active.
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..');
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

const probe = `
<script>
window.addEventListener('load', function () {
  setTimeout(function () {
    var out = [];
    var cards = function () { return document.querySelectorAll('.am-card:not(.hide)').length; };
    var stack = function (k) { return document.querySelector('.am-stack-chip[data-stack="' + k + '"]'); };
    var chip = function (k) { return document.querySelector('.am-chip[data-filter="' + k + '"]'); };
    var pressed = function () {
      return Array.prototype.slice.call(document.querySelectorAll('.am-chip.on'))
        .map(function (c) { return c.getAttribute('data-stack') || c.getAttribute('data-filter'); }).join('+') || 'none';
    };
    out.push('start: cards=' + cards() + ' pressed=' + pressed());
    stack('mern').click();
    out.push('mern: cards=' + cards() + ' pressed=' + pressed());
    stack('mern').click();
    out.push('mern again (clear): cards=' + cards() + ' pressed=' + pressed());
    stack('spring').click();
    out.push('spring: cards=' + cards() + ' pressed=' + pressed());
    chip('web-basics').click();
    out.push('then category web-basics: cards=' + cards() + ' pressed=' + pressed() +
             ' result="' + document.getElementById('resultCount').textContent + '"');
    chip('all').click();
    out.push('category all: cards=' + cards() + ' pressed=' + pressed());
    stack('rust').click();
    var s = document.getElementById('hubSearch');
    s.value = 'cargo'; s.dispatchEvent(new Event('input', { bubbles: true }));
    out.push('rust + search "cargo": cards=' + cards() + ' result="' + document.getElementById('resultCount').textContent + '"');
    s.value = ''; s.dispatchEvent(new Event('input', { bubbles: true }));
    stack('rust').click();
    chip('all').click();
    out.push('back to all: cards=' + cards() + ' pressed=' + pressed() +
             ' result="' + document.getElementById('resultCount').textContent + '"');
    var pre = document.createElement('pre');
    pre.id = 'probe';
    pre.textContent = out.join('\\n');
    document.body.appendChild(pre);
  }, 120);
});
</script>
`;
html = html.replace('</body>', probe + '</body>');
fs.writeFileSync(path.join(root, '_stacktest2.html'), html);
console.log('wrote _stacktest2.html');
