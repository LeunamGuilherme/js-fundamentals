# Convenções do projeto

## Ritual pós-alteração (sempre rodar após mudar o jogo)
1. `node _err.cjs` — verifica erros de console/exceções no headless
2. `node _shot.cjs` — tira print atualizado (`node _shot.cjs <url> <out.png> <waitMs> [tecla]`)
3. `node _sync.cjs` — regenera `sync_gemini.txt` com o estado atual do código

## Regras de design
- Arma nova implementada vira a **arma inicial** (facilita teste) — ver `main.js` comentário em `current/owned`
- Direção atual: **sobrevivência tática realista** — sem compra de portas com pontos, sem wall buys/caixa no design final; loot físico nos prédios; portas ≥1.6m, corredores ≥2.5m (preparação p/ IA aliada na Cidade 2)
- `AudioContext` **sempre compartilhado** por módulo (criar um por som crashava a aba ~20s)
- O repo git está em `C:\Users\Usuário` — **nunca** usar `git add -A`; adicionar arquivos por nome

- Botao SALVAR do lab (`lab/chars.html`) precisa do `node _save_server.cjs` rodando (porta 8322) — grava `lab/charmods.json` e regenera `js/charmods.js` (importado por `bandido_mode.js`)
- Pecas custom do lab de personagens: `_custom` em charOpts — `{id,type,parent,pos,rot,scl,color}`, meshes `CX_*` criados por `applyCustomParts` no `bandido_mode.js`
