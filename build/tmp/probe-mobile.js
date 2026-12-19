const { spawn, execFileSync } = require('child_process');
const path = require('path');
const ROOT = process.cwd();
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9334;
const PROFILE = path.join(ROOT, 'build', 'tmp', 'chrome-prof2');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fileUrl = n => 'file:///' + path.join(ROOT, n).replace(/\\/g, '/');

(async () => {
  const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, 'about:blank'], { stdio: 'ignore' });
  try {
    let version;
    for (let i = 0; i < 60; i++) { try { version = await (await fetch('http://127.0.0.1:' + PORT + '/json/version')).json(); break; } catch (e) { await sleep(250); } }
    const targets = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json();
    const page = targets.find(t => t.type === 'page');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    let id = 0; const pending = new Map();
    ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); p(m); } };
    const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, m => m.error ? rej(new Error(method + ' ' + JSON.stringify(m.error))) : res(m.result)); ws.send(JSON.stringify({ id: i, method, params })); });
    const evaluate = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; };
    await send('Page.enable'); await send('Runtime.enable');
    const W = Number(process.argv[2] || 390);
    const PAGE = process.argv[4] || 'index.html';
    const H = Number(process.argv[3] || 844);
    await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true });
    await send('Page.navigate', { url: fileUrl(PAGE) });
    for (let i = 0; i < 80; i++) { await sleep(150); try { if (await evaluate('document.readyState') === 'complete') break; } catch (e) {} }
    await sleep(600);
    console.log('before open:', await evaluate("({iw:innerWidth,ih:innerHeight,dw:document.documentElement.clientWidth,sw:document.documentElement.scrollWidth,vv:visualViewport?{w:visualViewport.width,h:visualViewport.height,scale:visualViewport.scale,off:visualViewport.offsetLeft}:null})"));
    console.log('overflowing elements:', await evaluate(`(()=>{
      const vw = ${W}; const out=[];
      for (const el of document.querySelectorAll('body *')) {
        const cs = getComputedStyle(el); if (cs.display==='none' || cs.visibility==='hidden') continue;
        const r = el.getBoundingClientRect();
        if (r.width===0 && r.height===0) continue;
        if (r.right > vw + 1 || r.left < -1) {
          out.push({ tag: el.tagName, id: el.id, cls: (el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className || '').toString().slice(0,50), l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width), pos: cs.position });
        }
      }
      return out.slice(0,40);
    })()`));
    await evaluate("window.scrollTo(500,0)");
    console.log('after scrollTo(500):', await evaluate("({sx:scrollX,max:document.documentElement.scrollWidth})"));
    console.log('media probes:', await evaluate(`(()=>{
      const m520=matchMedia('(max-width:520px)').matches, m560=matchMedia('(max-width:560px)').matches;
      const mb=document.getElementById('modeBtn'), ml=document.getElementById('modeLabel'), tb=document.getElementById('themeBtn');
      const cs=getComputedStyle(mb), ct=getComputedStyle(tb);
      return {m520,m560,innerWidth,modeBtnW:mb.getBoundingClientRect().width,modeFs:cs.fontSize,modePad:cs.padding,modeDisplay:cs.display,labelW:ml.getBoundingClientRect().width,labelFs:getComputedStyle(ml).fontSize,themeW:tb.getBoundingClientRect().width,themeFs:ct.fontSize,navBtnDisplay:getComputedStyle(document.getElementById('navBtn')).display,logoW:document.querySelector('.logo').getBoundingClientRect().width,burgerW:document.getElementById('burger').getBoundingClientRect().width};
    })()`));
    ws.close();
  } finally { try { execFileSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); } catch (e) {} }
})().catch(e => { console.error(e); process.exit(1); });

