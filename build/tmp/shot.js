const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9333;
const TMP = path.join(ROOT, 'build', 'tmp');
const PROFILE = path.join(TMP, 'chrome-prof');

function fileUrl(name) {
  return 'file:///' + path.join(ROOT, name).replace(/\\/g, '/');
}
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function getJson(url) {
  const res = await fetch(url);
  return res.json();
}

(async () => {
  const proc = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE,
    '--allow-file-access-from-files', 'about:blank'
  ], { stdio: 'ignore' });

  try {
    let version = null;
    for (let i = 0; i < 60; i++) {
      try { version = await getJson('http://127.0.0.1:' + PORT + '/json/version'); break; } catch (e) { await sleep(250); }
    }
    if (!version) throw new Error('chrome devtools did not start');

    const targets = await getJson('http://127.0.0.1:' + PORT + '/json/list');
    const page = targets.find(t => t.type === 'page');
    if (!page) throw new Error('no page target');

    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

    let id = 0;
    const pending = new Map();
    const events = [];
    ws.onmessage = ev => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) { const p = pending.get(msg.id); pending.delete(msg.id); p(msg); }
      else if (msg.method) events.push(msg);
    };
    function send(method, params = {}) {
      return new Promise((resolve, reject) => {
        const i = ++id;
        pending.set(i, m => m.error ? reject(new Error(method + ': ' + JSON.stringify(m.error))) : resolve(m.result));
        ws.send(JSON.stringify({ id: i, method, params }));
      });
    }
    async function evaluate(expression) {
      const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error('eval: ' + JSON.stringify(r.exceptionDetails));
      return r.result.value;
    }
    async function navigate(url) {
      await send('Page.navigate', { url });
      for (let i = 0; i < 80; i++) {
        await sleep(150);
        try {
          const ready = await evaluate('document.readyState');
          if (ready === 'complete') break;
        } catch (e) {}
      }
      await sleep(500);
    }
    async function shot(name, clip) {
      const params = { format: 'png', captureBeyondViewport: false };
      if (clip) params.clip = clip;
      const r = await send('Page.captureScreenshot', params);
      const out = path.join(TMP, name);
      fs.writeFileSync(out, Buffer.from(r.data, 'base64'));
      console.log('wrote', out, fs.statSync(out).size);
    }

    await send('Page.enable');
    await send('Runtime.enable');

    // -------- Desktop: index + open mega panel --------
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await navigate(fileUrl('index.html'));
    console.log('desktop nav buttons:', await evaluate("document.querySelectorAll('#topnav .tn-btn').length"));
    console.log('desktop category cols:', await evaluate("document.querySelectorAll('#topnav .tn-col').length"));
    console.log('desktop guide links:', await evaluate("document.querySelectorAll('#topnav .tn-link').length"));
    console.log('panel before click display:', await evaluate("getComputedStyle(document.querySelector('#topnav .tn-mega-panel')).display"));
    await evaluate("document.getElementById('tnGuidesBtn').click()");
    await sleep(350);
    console.log('panel after click display:', await evaluate("getComputedStyle(document.querySelector('#topnav .tn-mega-panel')).display"));
    console.log('panel rect:', await evaluate("(()=>{const r=document.querySelector('#topnav .tn-mega-panel').getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}})()"));
    await shot('shot-mega-desktop.png');

    // filter check
    await evaluate("(()=>{const i=document.querySelector('#topnav .tn-filter input'); i.value='wordpress'; i.dispatchEvent(new Event('input',{bubbles:true}));})()");
    await sleep(150);
    console.log('visible links after filter:', await evaluate("[...document.querySelectorAll('#topnav .tn-link')].filter(a=>a.style.display!=='none' && a.offsetParent!==null).length"));
    await shot('shot-mega-filter.png');
    await evaluate("document.getElementById('tnGuidesBtn').click()");

    // -------- Guide page: ch-toc dot alignment --------
    await navigate(fileUrl('wordpress.html'));
    console.log('guide header:', await evaluate("(()=>{const n=document.getElementById('topnav');const nx=n.nextElementSibling;return {triggers:n.querySelectorAll('.tn-btn').length,links:n.querySelectorAll('.tn-link').length,next: nx? nx.tagName+'.'+nx.className : null};})()"));
    await evaluate("document.getElementById('tnGuidesBtn').click()");
    await sleep(250);
    console.log('guide panel display:', await evaluate("getComputedStyle(document.querySelector('#topnav .tn-mega-panel')).display"));
    await evaluate("document.getElementById('tnGuidesBtn').click()");
    const rect = await evaluate("(()=>{const el=document.querySelector('.ch-toc'); el.scrollIntoView({block:'center'}); const r=el.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:Math.min(r.height,360)};})()");
    await sleep(300);
    const r2 = await evaluate("(()=>{const el=document.querySelector('.ch-toc'); const r=el.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:Math.min(r.height,360)};})()");
    await shot('shot-chtoc.png', { x: r2.x, y: r2.y, width: r2.w, height: r2.h, scale: 2 });
    console.log('dot geometry:', await evaluate("(()=>{const a=document.querySelector('.ch-toc-list a'); const dot=getComputedStyle(a,'::before'); const line=getComputedStyle(document.querySelector('.ch-toc-list'),'::before'); return {dotLeft:dot.left,dotWidth:dot.width,dotBorder:dot.borderLeftWidth,lineLeft:line.left,lineWidth:line.width};})()"));

    // -------- Mobile: index + open off-canvas --------
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await navigate(fileUrl('index.html'));
    console.log('mobile topnav display:', await evaluate("getComputedStyle(document.getElementById('topnav')).display"));
    console.log('mobile navBtn display:', await evaluate("(()=>{const b=document.getElementById('navBtn'); return b?getComputedStyle(b).display:'missing';})()"));
    await evaluate("document.getElementById('navBtn').click()");
    await sleep(400);
    console.log('canvas open:', await evaluate("document.getElementById('navCanvas').classList.contains('open')"));
    console.log('canvas rect:', await evaluate("(()=>{const r=document.getElementById('navCanvas').getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}})()"));
    console.log('viewport probe:', await evaluate("({iw:innerWidth,ih:innerHeight,dw:document.documentElement.clientWidth,dh:document.documentElement.clientHeight,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,vv:visualViewport?{w:visualViewport.width,h:visualViewport.height,scale:visualViewport.scale}:null,dpr:devicePixelRatio,sx:scrollX,sy:scrollY,bodyT:getComputedStyle(document.body).transform,htmlT:getComputedStyle(document.documentElement).transform})"));
    await sleep(1200);
    console.log('canvas rect after 1.6s:', await evaluate("(()=>{const c=document.getElementById('navCanvas');const r=c.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,transform:getComputedStyle(c).transform}})()"));
    console.log('canvas categories:', await evaluate("document.querySelectorAll('#navCanvas .nav-cg').length"));
    console.log('canvas links:', await evaluate("document.querySelectorAll('#navCanvas .nav-cg-link').length"));
    await shot('shot-mega-mobile.png');

    ws.close();
  } finally {
    try { execFileSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); } catch (e) {}
  }
})().catch(e => { console.error(e); process.exit(1); });
