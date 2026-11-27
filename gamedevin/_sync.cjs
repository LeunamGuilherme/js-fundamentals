const fs = require('fs');
const path = require('path');

const IGNORE_DIRS = new Set(['node_modules', '.git', '_chrome_profile', 'assets', 'vendor']);
const ALLOWED_EXT = new Set(['.js', '.html', '.css', '.json']);
const IGNORE_FILES = new Set(['three.module.js', 'package-lock.json']);

let output = `SNAPSHOT DO PROJETO — ${new Date().toLocaleString('pt-BR')}\n`;

// contexto resumido pro Gemini se situar antes do código — edite CONTEXTO.md p/ atualizar
if (fs.existsSync('CONTEXTO.md')) {
  output += '\n' + fs.readFileSync('CONTEXTO.md', 'utf8');
}

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    const relPath = path.relative('.', fullPath).replace(/\\/g, '/');

    if (entry.isDirectory()) {
      if (!IGNORE_DIRS.has(entry.name)) walk(fullPath);
    } else {
      const ext = path.extname(entry.name);
      if (ALLOWED_EXT.has(ext) && !IGNORE_FILES.has(entry.name)) {
        output += `\n==================================================\n`;
        output += `ARQUIVO: ${relPath}\n`;
        output += `==================================================\n`;
        output += fs.readFileSync(fullPath, 'utf8') + '\n';
      }
    }
  }
}

walk('.');
fs.writeFileSync('sync_gemini.txt', output, 'utf8');
console.log(`Snapshot salvo em sync_gemini.txt (${Math.round(output.length / 1024)} KB)`);
