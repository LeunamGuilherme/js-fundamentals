const { spawn } = require('child_process');
const fs = require('fs');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const chrome = spawn(CHROME, ['--headless=new','--remote-debugging-port=9224','--enable-unsafe-swiftshader','--window-size=1280,720','--user-data-dir=' + process.env.TEMP + '/chrome-vm-ak','about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function main() {
  let targets;
  for (let i = 0; i < 40; i++) { try { targets = await (await fetch('http://localhost:9224/json')).json(); if (targets.length) break; } catch {} await sleep(300); }
  const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  let id = 0; const pending = new Map(); const errors = [];
  const send = (m, p = {}) => new Promise(res => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
  const evals = expr => send('Runtime.evaluate', { expression: expr, returnByValue: true }).then(r => r.result && r.result.value);
  await new Promise(r => ws.onopen = r);
  ws.onmessage = e => { const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') errors.push(JSON.stringify(m.params.exceptionDetails).slice(0, 600));
  };
  await send('Runtime.enable');
  await send('Page.navigate', { url: 'http://localhost:8321/?vm&ak' });
  await sleep(4000);
  const shot = async (name) => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(name, Buffer.from(s.data, 'base64')); };
  await shot('ak_hip.png');
  // ADS
  await send('Runtime.evaluate', { expression: `Object.defineProperty(document,'pointerLockElement',{get:()=>document.body,configurable:true})` });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 640, y: 360, button: 'right', clickCount: 1 });
  await sleep(900);
  await shot('ak_ads.png');
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 640, y: 360, button: 'right', clickCount: 1 });
  // atira 3x
  for (let i = 0; i < 3; i++) {
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 640, y: 360, button: 'left', clickCount: 1 });
    await sleep(60);
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 640, y: 360, button: 'left', clickCount: 1 });
    await sleep(140);
  }
  await shot('ak_fire.png');
  // recarrega e captura no meio (mag saindo)
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'r', code: 'KeyR', windowsVirtualKeyCode: 82 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'r', code: 'KeyR', windowsVirtualKeyCode: 82 });
  await sleep(1800);
  await shot('ak_reload.png');
  await sleep(3000);
  console.log('dbg:', await evals('JSON.stringify(__dbg())'));
  console.log('EXCEPTIONS:', errors.length ? errors.join('\n') : 'none');
  ws.close(); chrome.kill(); process.exit(0);
}
main().catch(e => { console.error(e); chrome.kill(); process.exit(1); });
