const fs = require('fs');
const s = fs.readFileSync(process.argv[2], 'utf8');
const crlf = (s.match(/\r\n/g) || []).length;
const lf = (s.match(/\n/g) || []).length;
console.log(`${process.argv[2]} bytes=${Buffer.byteLength(s)} CRLF=${crlf} LF=${lf}`);
