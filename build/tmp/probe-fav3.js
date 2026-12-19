const { spawn, execFileSync } = require('child_process');
const path = require('path');
const ROOT = process.cwd();
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9340;
const PROFILE = path.join(ROOT, 'build', 'tmp', 'chrome-prof8');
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
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await send('Page.navigate', { url: fileUrl('wordpress.html') });
    for (let i = 0; i < 80; i++) { await sleep(150); try { if (await evaluate('document.readyState') === 'complete') break; } catch (e) {} }
    await sleep(400);
    const probe = `(() => {
      const d = document.getElementById('favDrawer');
      const r = d.getBoundingClientRect();
      return { iw: innerWidth, dw: document.documentElement.clientWidth, dh: document.documentElement.clientHeight, sw: document.documentElement.scrollWidth, x: Math.round(r.x), right: Math.round(r.right), w: Math.round(r.width), bodyOv: getComputedStyle(document.body).overflow, htmlOv: getComputedStyle(document.documentElement).overflow };
    })()`;
    console.log('closed, no lock      :', await evaluate(probe));
    await evaluate("document.getElementById('favBtn').click()");
    await sleep(300);
    console.log('open, body lock      :', await evaluate(probe));
    await evaluate("document.body.classList.remove('fav-open')");
    await sleep(150);
    console.log('open, no lock        :', await evaluate(probe));
    await evaluate("document.documentElement.style.overflow='hidden'");
    await sleep(150);
    console.log('open, html lock      :', await evaluate(probe));
    await evaluate("document.documentElement.style.overflow=''");
    await evaluate("document.body.classList.add('fav-open')");
    await sleep(150);
    console.log('open, body lock again:', await evaluate(probe));
    ws.close();
  } finally { try { execFileSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); } catch (e) {} }
})().catch(e => { console.error(e); process.exit(1); });
