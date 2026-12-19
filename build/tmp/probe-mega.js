const { spawn, execFileSync } = require('child_process');
const path = require('path');
const ROOT = process.cwd();
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9337;
const PROFILE = path.join(ROOT, 'build', 'tmp', 'chrome-prof5');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fileUrl = n => 'file:///' + path.join(ROOT, n).replace(/\\/g, '/');
(async () => {
  const proc = spawn(CHROME, ['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=' + PORT,'--user-data-dir=' + PROFILE,'about:blank'], { stdio: 'ignore' });
  try {
    for (let i = 0; i < 60; i++) { try { await (await fetch('http://127.0.0.1:' + PORT + '/json/version')).json(); break; } catch (e) { await sleep(250); } }
    const targets = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json();
    const page = targets.find(t => t.type === 'page');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    let id = 0; const pending = new Map();
    ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); p(m); } };
    const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, m => m.error ? rej(new Error(method + ' ' + JSON.stringify(m.error))) : res(m.result)); ws.send(JSON.stringify({ id: i, method, params })); });
    const evaluate = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; };
    await send('Page.enable'); await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: fileUrl('index.html') });
    for (let i = 0; i < 80; i++) { await sleep(150); try { if (await evaluate('document.readyState') === 'complete') break; } catch (e) {} }
    await sleep(400);
    await evaluate("document.getElementById('tnGuidesBtn').click()");
    await sleep(300);
    console.log(await evaluate(`(() => {
      const s = document.querySelector('#topnav .tn-scroll');
      const cols = [...document.querySelectorAll('#topnav .tn-col')];
      const tops = cols.map(c => ({ h: c.querySelector('.tn-col-h').textContent, y: Math.round(c.getBoundingClientRect().top), hgt: Math.round(c.getBoundingClientRect().height), links: c.querySelectorAll('a').length }));
      return {
        clientW: s.clientWidth, scrollW: s.scrollWidth, clientH: s.clientHeight, scrollH: s.scrollHeight,
        horizontalOverflow: s.scrollWidth > s.clientWidth + 1,
        columnCount: getComputedStyle(s).columnCount,
        cols: tops
      };
    })()`));
    // focus the last link and confirm it is scrolled into view vertically
    console.log(await evaluate(`(() => {
      const links = document.querySelectorAll('#topnav .tn-link');
      const last = links[links.length - 1];
      last.focus();
      const s = document.querySelector('#topnav .tn-scroll');
      const r = last.getBoundingClientRect(), sr = s.getBoundingClientRect();
      return { lastText: last.textContent, inView: r.top >= sr.top - 1 && r.bottom <= sr.bottom + 1, scrollTop: s.scrollTop, scrollLeft: s.scrollLeft };
    })()`));
    ws.close();
  } finally { try { execFileSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); } catch (e) {} }
})().catch(e => { console.error(e); process.exit(1); });
