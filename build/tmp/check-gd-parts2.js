const fs=require('fs');
const path=require('path');
function check(f){
  try{ delete require.cache[require.resolve(path.resolve(f))]; require(path.resolve(f)); return 'OK'; }
  catch(e){ return String(e.message).split('\n')[0].slice(0,140); }
}
const files=fs.readdirSync('build/newguides').filter(f=>/^gd-.*-p\d+\.js$/.test(f)).sort();
for(const f of files) console.log(check('build/newguides/'+f)+'\t'+f);
