'use strict';
const fs=require('fs');
for(const f of ['network-design.html','tech-networking.html']){
  const s=fs.readFileSync(f,'utf8');
  const h2=(s.match(/<h2 [^>]*data-toc/g)||[]).length;
  const h3=(s.match(/<h3 [^>]*data-toc/g)||[]).length;
  const code=(s.match(/<div class="codeWrap"><pre><code/g)||[]).length;
  console.log(JSON.stringify({f,h2,h3,topics:h2+h3,code,bytes:s.length}));
}
