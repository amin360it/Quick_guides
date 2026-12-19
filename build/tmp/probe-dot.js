const { spawn, execFileSync } = require('child_process');
const path = require('path');
const ROOT = process.cwd();
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9336;
const PROFILE = path.join(ROOT, 'build', 'tmp', 'chrome-prof4');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fileUrl = n => 'file:///' + path.join(ROOT, n).replace(/\\/g, '/');
const measure = `(() => {
  const a = document.querySelector('.ch-toc-list a');
  const d = getComputedStyle(a, '::before');
  const l = getComputedStyle(document.querySelector('.ch-toc-list'), '::before');
  const w = parseFloat(d.width), b = parseFloat(d.borderLeftWidth);
  const total = d.boxSizing === 'border-box' ? w : w + 2 * b;
  const centre = parseFloat(d.left) + total / 2;
  const spineCentre = parseFloat(l.left) + parseFloat(l.width) / 2;
  return { boxSizing: d.boxSizing, total, dotCentre: centre, spineCentre, delta: centre - spineCentre };
})()`;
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
    const evaluate = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; };
    await send('Page.enable'); await send('Runtime.enable');
    for (const [w, h] of [[1440, 900], [768, 1024], [390, 844]]) {
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: w < 800 });
      await send('Page.navigate', { url: fileUrl('wordpress.html') });
      for (let i = 0; i < 80; i++) { await sleep(150); try { if (await evaluate('document.readyState') === 'complete') break; } catch (e) {} }
      await sleep(350);
      console.log(w + 'x' + h, await evaluate(measure));
    }
    ws.close();
  } finally { try { execFileSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); } catch (e) {} }
})().catch(e => { console.error(e); process.exit(1); });
