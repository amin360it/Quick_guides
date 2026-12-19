const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const ROOT = process.cwd();
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9338;
const TMP = path.join(ROOT, 'build', 'tmp');
const PROFILE = path.join(TMP, 'chrome-prof6');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fileUrl = n => 'file:///' + path.join(ROOT, n).replace(/\\/g, '/');
(async () => {
  const proc = spawn(CHROME, ['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=' + PORT,'--user-data-dir=' + PROFILE,'--allow-file-access-from-files','about:blank'], { stdio: 'ignore' });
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
    async function nav(url) {
      await send('Page.navigate', { url });
      for (let i = 0; i < 80; i++) { await sleep(150); try { if (await evaluate('document.readyState') === 'complete') break; } catch (e) {} }
      await sleep(450);
    }
    async function shot(name, clip) {
      const params = { format: 'png' };
      if (clip) params.clip = clip;
      const r = await send('Page.captureScreenshot', params);
      fs.writeFileSync(path.join(TMP, name), Buffer.from(r.data, 'base64'));
      console.log('wrote', name);
    }
    await send('Page.enable'); await send('Runtime.enable');

    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await nav(fileUrl('wordpress.html'));
    const seed = [
      { href: 'terraform.html', title: 'Terraform', page: 'terraform.html', added: '2026-12-19T10:00:00.000Z' },
      { href: 'index.html', title: 'Amin360iT Quick Guides - 159 HTML Guides', page: 'index.html', added: '2026-12-19T10:01:00.000Z' },
      { href: 'go-advanced.html#ch1', title: 'Go Advanced', page: 'go-advanced.html', added: '2026-12-19T10:02:00.000Z' }
    ];
    console.log('localStorage write:', await evaluate(`(()=>{try{localStorage.setItem('amin360it-favs', JSON.stringify(${JSON.stringify(seed)})); return 'ok';}catch(e){return String(e);}})()`));
    await nav(fileUrl('wordpress.html'));
    console.log('star state:', await evaluate(`(()=>{const b=document.getElementById('favBtn');return {saved:b.getAttribute('data-saved'),expanded:b.getAttribute('aria-expanded'),label:b.getAttribute('aria-label')};})()`));
    await evaluate("document.getElementById('favBtn').click()");
    await sleep(350);
    const measure = `(() => {
      const d = document.getElementById('favDrawer');
      const rows = [...document.querySelectorAll('#favDrawerList .fav-row')];
      const r = d.getBoundingClientRect();
      return {
        open: d.classList.contains('open'),
        rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
        rows: rows.length,
        rowHeights: rows.map(x => Math.round(x.getBoundingClientRect().height)),
        firstRow: rows[0] ? rows[0].textContent : null,
        removeBtn: rows[0] ? (() => { const b = rows[0].querySelector('button'); const br = b.getBoundingClientRect(); return { text: b.textContent, w: Math.round(br.width), h: Math.round(br.height), label: b.getAttribute('aria-label') }; })() : null,
        linkOverflow: rows.map(x => { const a = x.querySelector('a'); return a.scrollWidth > a.clientWidth + 1; }),
        toggle: (() => { const t = document.getElementById('favToggle'); return { pressed: t.getAttribute('aria-pressed'), text: t.textContent.trim() }; })(),
        count: document.getElementById('favDrawerCount').textContent,
        bodyLocked: getComputedStyle(document.body).overflow
      };
    })()`;
    console.log('drawer:', await evaluate(measure));
    await shot('shot-fav-drawer.png', await evaluate("(()=>{const r=document.getElementById('favDrawer').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,scale:1};})()"));
    // toggle saves the current section
    await evaluate("document.getElementById('favToggle').click()");
    await sleep(200);
    console.log('after toggle:', await evaluate(`(()=>{const t=document.getElementById('favToggle');return {pressed:t.getAttribute('aria-pressed'),text:t.textContent.trim(),count:document.getElementById('favDrawerCount').textContent,stored:JSON.parse(localStorage.getItem('amin360it-favs')).length,rows:document.querySelectorAll('#favDrawerList .fav-row').length};})()`));
    // remove the first row
    await evaluate("document.querySelector('#favDrawerList .fav-row button').click()");
    await sleep(150);
    console.log('after remove:', await evaluate(`(()=>({count:document.getElementById('favDrawerCount').textContent,stored:JSON.parse(localStorage.getItem('amin360it-favs')).length,rows:document.querySelectorAll('#favDrawerList .fav-row').length}))()`));
    // Escape closes and returns focus
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape' });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape' });
    await sleep(300);
    console.log('after Escape:', await evaluate(`(()=>({open:document.getElementById('favDrawer').classList.contains('open'), focus:document.activeElement && document.activeElement.id, expanded:document.getElementById('favBtn').getAttribute('aria-expanded')}))()`));

    // Mobile pass
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await nav(fileUrl('wordpress.html'));
    await evaluate("document.getElementById('favBtn').click()");
    await sleep(350);
    console.log('mobile drawer:', await evaluate(`(()=>{const d=document.getElementById('favDrawer');const r=d.getBoundingClientRect();return {open:d.classList.contains('open'),x:Math.round(r.x),w:Math.round(r.width),h:Math.round(r.height),docW:document.documentElement.clientWidth,scrollW:document.documentElement.scrollWidth};})()`));
    await shot('shot-fav-drawer-mobile.png');
    ws.close();
  } finally { try { execFileSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); } catch (e) {} }
})().catch(e => { console.error(e); process.exit(1); });
