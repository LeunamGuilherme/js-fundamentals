// Mini-server do lab: recebe o botao SALVAR do lab/chars.html e grava as mods
// de personagem no projeto. Rode junto com o http-server (porta 8322):
//   node _save_server.cjs
// Escreve lab/charmods.json (fonte) e regenera js/charmods.js (importado pelo jogo).
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const JSON_PATH = path.join(ROOT, 'lab', 'charmods.json');
const JS_PATH = path.join(ROOT, 'js', 'charmods.js');

function loadMods() {
  try { return JSON.parse(fs.readFileSync(JSON_PATH, 'utf8')); } catch { return {}; }
}
function writeMods(mods) {
  fs.writeFileSync(JSON_PATH, JSON.stringify(mods, null, 2) + '\n');
  const js = '// gerado por _save_server.cjs — nao editar a mao (botao SALVAR do lab/chars.html grava aqui)\n' +
    'export const CHAR_MODS = ' + JSON.stringify(mods, null, 2) + ';\n';
  fs.writeFileSync(JS_PATH, js);
}

http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  if (req.method === 'OPTIONS') { res.end(); return; }

  if (req.method === 'GET' && req.url === '/ping') { res.end('ok'); return; }

  if (req.method === 'POST' && req.url === '/save-char') {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      try {
        const { id, data } = JSON.parse(body);
        if (!id || typeof data !== 'object') throw new Error('payload invalido');
        const mods = loadMods();
        mods[id] = data;
        writeMods(mods);
        console.log('[save] ' + id + ' -> js/charmods.js (' + Object.keys(mods).length + ' personagens)');
        res.end('ok');
      } catch (e) {
        res.statusCode = 500;
        res.end(String(e));
      }
    });
    return;
  }
  res.statusCode = 404;
  res.end();
}).listen(8322, () => console.log('save server: http://localhost:8322 (POST /save-char)'));
