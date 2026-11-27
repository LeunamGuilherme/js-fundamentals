const { spawn } = require('child_process');
const fs = require('fs');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
// uso: node _shot.cjs <url> <out.png> <waitMs> [tecla]
const url = process.argv[2] || 'http://localhost:8321/?vm';
const out = process.argv[3] || '_shot.png';
const wait = parseInt(process.argv[4] || '4000', 10);
const key = process.argv[5] || null; // ex: Digit1, Digit2, Digit3
const evalExpr = process.argv[6] || null; // ex: JS pra rodar antes do print

const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=9223', '--enable-unsafe-swiftshader',
  '--window-size=1280,720', '--hide-scrollbars', '--user-data-dir=' + process.env.TEMP + '/chrome-vm-shot',
  'about:blank'
], { stdio: 'ignore' });

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function main() {
  let targets = null;
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch('http://localhost:9223/json');
      targets = await r.json();
      if (targets.length) break;
    } catch {}
    await sleep(300);
  }
  const page = targets.find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  const send = (method, params = {}) => new Promise(res => {
    const mid = ++id;
    pending.set(mid, res);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  await new Promise(r => ws.onopen = r);
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); }
  };
  await send('Network.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Page.navigate', { url });
  await sleep(wait);
  if (evalExpr) {
    const r = await send('Runtime.evaluate', { expression: evalExpr, awaitPromise: true, returnByValue: true });
    console.log('eval:', JSON.stringify(r.result && r.result.value !== undefined ? r.result.value : r.result));
    await sleep(900);
  }
  if (key && key !== '-') {
    const kc = { Digit1: 49, Digit2: 50, Digit3: 51, KeyR: 82 }[key] || key.charCodeAt(0);
    await send('Input.dispatchKeyEvent', { type: 'keyDown', code: key, key: key.slice(-1), windowsVirtualKeyCode: kc });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', code: key, key: key.slice(-1), windowsVirtualKeyCode: kc });
    await sleep(1200); // espera animação de troca
  }
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(out, Buffer.from(shot.data, 'base64'));
  console.log('saved', out, fs.statSync(out).size, 'bytes');
  ws.close();
  chrome.kill();
  process.exit(0);
}
main().catch(e => { console.error(e); chrome.kill(); process.exit(1); });
