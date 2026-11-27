const { spawn } = require('child_process');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const url = 'http://localhost:8321/?vm';
const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=9224', '--enable-unsafe-swiftshader',
  '--window-size=1280,720', '--user-data-dir=' + process.env.TEMP + '/chrome-vm-play',
  'about:blank'
], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function main() {
  let targets = null;
  for (let i = 0; i < 40; i++) {
    try { const r = await fetch('http://localhost:9224/json'); targets = await r.json(); if (targets.length) break; } catch {}
    await sleep(300);
  }
  const page = targets.find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0; const pending = new Map();
  const send = (method, params = {}) => new Promise(res => {
    const mid = ++id; pending.set(mid, res);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  const errors = [];
  await new Promise(r => ws.onopen = r);
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') errors.push(JSON.stringify(m.params.exceptionDetails.exception || m.params.exceptionDetails, null, 1));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error')
      errors.push('log: ' + m.params.entry.text);
  };
  const key = (k, code, type) => send('Input.dispatchKeyEvent', { type, key: k, code, windowsVirtualKeyCode: k.length === 1 ? k.toUpperCase().charCodeAt(0) : 0 });
  const tap = async (k, code) => { await key(k, code, 'keyDown'); await sleep(60); await key(k, code, 'keyUp'); };
  const click = async (btn) => {
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 640, y: 360, button: btn, clickCount: 1 });
    await sleep(50);
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 640, y: 360, button: btn, clickCount: 1 });
  };
  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
  await send('Network.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Page.navigate', { url });
  await sleep(3500);
  // falsifica pointer lock pra destravar handlers de mouse
  await send('Runtime.evaluate', { expression: `Object.defineProperty(document,'pointerLockElement',{get:()=>document.body,configurable:true})` });
  await sleep(300);

  // simula partida real: mira, atira semi-auto, recarrega, troca de arma, F em tudo
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 640, y: 360, button: 'right', clickCount: 1 });
  await sleep(400);
  for (let i = 0; i < 6; i++) { await click('left'); await sleep(150); }
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 640, y: 360, button: 'right', clickCount: 1 });
  await tap('r', 'KeyR'); await sleep(2000);
  await tap('x', 'KeyX'); await sleep(2500);
  await tap('f', 'KeyF'); await sleep(400);
  await tap('2', 'Digit2'); await sleep(600);
  await tap('3', 'Digit3'); await sleep(600);
  await tap('5', 'Digit5'); await sleep(600);
  for (let i = 0; i < 4; i++) { await click('left'); await sleep(150); }
  // deixa zumbis jogarem: 25s sem input
  await sleep(25000);
  await tap('f', 'KeyF'); await sleep(300);
  await tap('f', 'KeyF'); await sleep(300);

  const r = await send('Runtime.evaluate', { expression: 'window.__dbg && JSON.stringify(window.__dbg())', returnByValue: true });
  console.log('DBG:', r.result && r.result.value);
  console.log(errors.length ? 'ERRORS:\n' + errors.join('\n---\n') : 'NO ERRORS');
  ws.close(); chrome.kill(); process.exit(0);
}
main().catch(e => { console.error(e); chrome.kill(); process.exit(1); });
