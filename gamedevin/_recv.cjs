// Receptor das gravações de movimento: POST /moves -> runs/moves_<run>_r<round>.json
// node _recv.cjs  (roda na :8322, não interfere no http-server :8321)
const http = require('http');
const fs = require('fs');
const path = require('path');
const DIR = path.join(__dirname, 'runs');
fs.mkdirSync(DIR, { recursive: true });

http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
  if (req.method === 'POST' && req.url === '/moves') {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
      try {
        const d = JSON.parse(body);
        const n = (d.frames || []).length;
        const file = path.join(DIR, `moves_${d.run || 'x'}_r${d.round ?? '?'}.json`);
        fs.writeFileSync(file, JSON.stringify(d.frames ?? d));
        console.log(`[recv] ${file} <- ${n} amostras`);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end('{"ok":true}');
      } catch (e) {
        res.writeHead(400); res.end();
      }
    });
    return;
  }
  res.writeHead(404); res.end();
}).listen(8322, () => console.log('[recv] ouvindo em http://localhost:8322/moves -> ' + DIR));
