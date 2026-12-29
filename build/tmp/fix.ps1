node - <<'NODE'
const fs=require('fs');
let s=fs.readFileSync('build/newguides/gd-free-fire-online-p1.js','utf8');
s=s.replace('for c in "${components[@]}"; do', 'for c in \"\${components[@]}\"; do'); // wrong but shows
fs.writeFileSync('build/newguides/gd-free-fire-online-p1.js',s);
NODE
