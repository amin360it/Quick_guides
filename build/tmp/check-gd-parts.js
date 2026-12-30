const fs=require('fs');
const files=fs.readdirSync('build/newguides').filter(f=>/^gd-.*-p\d+\.js$/.test(f)).sort();
for(const f of files){
  try{ const d=require(fs.resolve?fs.resolve: (p)=>require('path').resolve(p)); }catch(e){}
  try{
    delete require.cache[require.resolve(require('path').join(process.cwd(),'build/newguides',f))];
    const v=require(require('path').join(process.cwd(),'build/newguides',f));
    const n=Array.isArray(v)?v.length:0;
    const ok=n>0 && v.every(ch=>ch&&ch.id&&Array.isArray(ch.topics)&&ch.topics.length===5 && ch.topics.every(t=>t&&Array.isArray(t.h4)&&t.h4.length>=3&&Array.isArray(t.code)&&t.code.length===2));
    console.log((ok?'OK':'BAD')+'\t'+f+'\t'+n);
  }catch(e){
    console.log('ERR\t'+f+'\t'+String(e.message).split('\n')[0].slice(0,120));
  }
}
