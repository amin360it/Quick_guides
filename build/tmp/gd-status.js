const fs=require('fs');
const path=require('path');
const parts=fs.readdirSync('build/newguides').filter(f=>/^gd-.*-p\d+\.js$/.test(f));
const byKey={};
for(const f of parts){
  const m=f.match(/^gd-(.*)-p(\d+)\.js$/); if(!m) continue;
  byKey[m[1]]=byKey[m[1]]||{}; byKey[m[1]][m[2]]=f;
}
for(const k of Object.keys(byKey).sort()){
  const v=byKey[k];
  const line=[1,2,3,4].map(n=>v[n]?n:'-').join('');
  console.log(k.padEnd(24), line);
}
