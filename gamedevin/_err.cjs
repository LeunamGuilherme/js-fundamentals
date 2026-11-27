const { spawn } = require('child_process');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const url = process.argv[2] || 'http://localhost:8321/?vm';
const wait = parseInt(process.argv[3] || '5000', 10);
const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=9224', '--enable-unsafe-swiftshader',
  '--window-size=1280,720', '--user-data-dir=' + process.env.TEMP + '/chrome-vm-err',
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
    if (m.method === 'Runtime.exceptionThrown') errors.push(JSON.stringify(m.params.exceptionDetails, null, 1));
    if (m.method === 'Runtime.consoleAPICalled' && ['error','warning'].includes(m.params.type))
      errors.push(m.params.type + ': ' + m.params.args.map(a => a.value || a.description || '').join(' '));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error')
      errors.push('log: ' + m.params.entry.text + ' ' + (m.params.entry.url || '') + ':' + (m.params.entry.lineNumber || ''));
  };
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Page.enable');
  await send('Network.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Page.navigate', { url });
  await sleep(wait);
  console.log(errors.length ? errors.join('\n---\n') : 'NO ERRORS');
  ws.close(); chrome.kill(); process.exit(0);
}
main().catch(e => { console.error(e); chrome.kill(); process.exit(1); });
