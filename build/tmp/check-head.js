var fs = require('fs');
var NON=['index.html','topics.html','search.html','favorites.html'];
var guides=fs.readdirSync('.').filter(f=>/\.html$/.test(f)&&NON.indexOf(f)<0);
// group by head-tag count and diff which tag is present
var byCount={};
guides.forEach(function(f){
  var c=fs.readFileSync(f,'utf8');
  var head=c.slice(c.indexOf('<head>'), c.indexOf('</head>'));
  var n=(head.match(/<(meta|link|title|script)\b/g)||[]).length;
  (byCount[n]=byCount[n]||[]).push(f);
});
Object.keys(byCount).sort().forEach(function(n){
  console.log('count '+n+': '+byCount[n].length+' files');
  console.log('   '+byCount[n].slice(0,6).join(', ')+(byCount[n].length>6?' ...':''));
});
// Diff two counts only when they actually differ. All guides now carry the
// same 34-tag head; the old 33/34 comparison was from the pre-SEO era and
// crashed once the counts converged.
function tags(f){
  var c=fs.readFileSync(f,'utf8');
  var head=c.slice(c.indexOf('<head>'), c.indexOf('</head>'));
  return (head.match(/<(?:meta|link|title|script)\b[^>]*>/g)||[]).map(t=>t.replace(/content="[^"]*"/,'content=".."'));
}
var counts=Object.keys(byCount).sort();
if(counts.length<2){
  console.log('\nall guides have the same head-tag count: '+counts[0]);
}else{
  var a=byCount[counts[0]][0], b=byCount[counts[counts.length-1]][0];
  console.log('\ncompare '+a+' ('+counts[0]+') vs '+b+' ('+counts[counts.length-1]+')');
  var ta=tags(a), tb=tags(b);
  tb.filter(t=>ta.indexOf(t)<0).forEach(t=>console.log('  only in '+counts[counts.length-1]+'-file: '+t));
  ta.filter(t=>tb.indexOf(t)<0).forEach(t=>console.log('  only in '+counts[0]+'-file: '+t));
}
console.log('\nsearch.html desc:');
var s=fs.readFileSync('search.html','utf8');
console.log('  '+(s.match(/<meta name="description" content="([^"]*)"/)||[])[1]);