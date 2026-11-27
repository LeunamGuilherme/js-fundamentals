const { spawn } = require('child_process');
const fs = require('fs');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const url = process.argv[2] || 'http://localhost:8321/?vm';
const wait = parseInt(process.argv[3] || '4000', 10);
const expr = process.argv[4] || 'window.__dbg && window.__dbg()';

const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=9224', '--enable-unsafe-swiftshader',
  '--window-size=1280,720', '--hide-scrollbars', '--user-data-dir=' + process.env.TEMP + '/chrome-vm-eval',
  'about:blank'
], { stdio: 'ignore' });

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function main() {
  let targets = null;
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch('http://localhost:9224/json');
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
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  console.log(JSON.stringify(r.result && r.result.value !== undefined ? r.result.value : r, null, 1));
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(process.argv[5] || '_eval.png', Buffer.from(shot.data, 'base64'));
  ws.close();
  chrome.kill();
  process.exit(0);
}
main().catch(e => { console.error(e); chrome.kill(); process.exit(1); });
