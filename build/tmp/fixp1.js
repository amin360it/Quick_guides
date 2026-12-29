const fs=require('fs');
const p='build/newguides/gd-free-fire-online-p1.js';
let s=fs.readFileSync(p,'utf8');
// Fix unescaped ${components[@]} inside template literal
s = s.split('for c in "${components[@]}"; do').join('for c in "\\${components[@]}"; do');
fs.writeFileSync(p,s);
console.log(s.includes('\\${components[@]}') ? 'fixed' : 'not-found');
