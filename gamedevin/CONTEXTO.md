# CONTEXTO ATUAL DO PROJETO (para o Gemini se situar)

## O que é
FPS de zumbis estilo CoD Zombies (Cold War) em **Three.js vanilla com ES modules**, sem build/bundler.
Serve em `http://localhost:8321` (index.html + importmap → `./js/vendor/three.module.js`).

## Estado atual do mapa
**Arena industrial de um andar** (o mapa "cidade" — Rua Principal + Casa Spawn de 2 andares — foi
DESCARTADO por queda de FPS e problemas de colisão/pathing; revertido ao commit 7c53583).
- Zonas desbloqueáveis por portas compradas com pontos (`unlockedZones`)
- Janelas barricadas nas paredes onde os zumbis entram (arrombar tábuas → entrar → caçar)
- Pathing de zumbi por waypoints de zona (`moveZombie`/`_getNextZoneWaypoint`/`_isDoorOpen`)
- `resolveCollisions` = AABB com slide; `getInteractablePrompt` gera os prompts [F]

## Armas (viewmodels)
Sistema `js/viewmodel.js`: `POSES` (hip/ads por arma), `MODELS`, física (recoil/bob), reload genérico,
inspect genérico. Modelos autocontidos usam o padrão **ownAnims + followHandL**:
`group.triggerEquip/triggerReload/triggerFire/updateAnimation/getLeftHandOffset` — ver `buildAk47`/`buildOlympia` como molde.

| id interno | nome | vm | estado |
|---|---|---|---|
| pistol | Glock 19X | `pistol` (procedural em viewmodel.js) | secundária inicial |
| mp5 | MP5 SD | `mp5` (procedural) | wall buy / caixa |
| shotgun | OLYMPIA | `olympia` → **js/olympia.js** (NOVO: over-under, báscula bascula, 2 balotes, forend puxa no tiro, sons WebAudio próprios) | wall buy |
| xm4 / ffar | XM4 / FFAR 1 | procedural em viewmodel.js | wall buy / caixa |
| ak47 | AK-47 | `ak47` → js/ak47.js (autocontido) | **arma inicial** |

Regra do projeto: arma nova implementada vira a arma inicial (facilita testar).

## Sistemas de gameplay (main.js)
- Economia de pontos (500 inicial), portas por pontos, mystery box (950), wall buys, perks,
  Pack-a-Punch (tiers em js/pap.js), powerups (munição máx / insta-kill), regen de vida
- Movimento: sprint 9.5 / walk 5.6 / crouch 3.4, câmera FOV ads, **anti-bunny-hop**: aterrissar com
  vel.y < -3 aplica 0.4s a 55% de velocidade e bloqueia re-pulo (`landSlowT`)
- Zumbis: rounds crescentes, speed por round, ataque 3D (dy < 1.6), `groundY` p/ andares futuros

## Ferramentas de teste (raiz do projeto)
- `node _err.cjs` — console de erros via Chrome headless (CDP)
- `node _shot.cjs <url> <out.png> <waitMs> [tecla]` — screenshot (`?vm` pula a tela inicial)
- `node _eval.cjs <url> <expr> <waitMs> [out.png]` — eval JS + screenshot
- `node _play.cjs` — playtest scriptado (atira/recarrega/troca arma/espera zumbis 25s)
- `node _sync.cjs` — regenera ESTE arquivo
- Debug global: `window.__dbg()` (pos/cam/hp), `window.__hurt(n)`, `window.__info()` (renderer.info)
- Flags URL: `?vm` (pula menu), `?ak` (spawna com AK), `?papnear`, `?papup=N`

## Convenções e armadilhas
- Git root é a pasta PAI (`C:\Users\Usuário`) — `git add` com caminhos `gamedevin/...`, nunca `-A`
- `AudioContext` compartilhado por módulo (um por som crashava a aba)
- Sem comentários novos salvo pedido; código compacto, estilo existente
- Chrome guarda módulos em cache — se mudança "não aparece", Ctrl+Shift+R

## Decisões recentes (ordem cronológica)
1. Revert mapa cidade → arena industrial (Rua Principal + Casa Spawn descartadas)
2. M1887 pump-action REMOVIDA (arquivo apagado, modelo rejeitado pelo dono)
3. Anti-bunny-hop implementado
4. OLYMPIA v2 (js/olympia.js) substitui o modelo antigo em caixas
5. Limpeza: pistola.json (3.1MB órfão), PNGs de teste, scripts one-off removidos
6. Plaguehound (js/plaguehound.js): cães tóxicos — rounds %5===0 = horda all-dog
   (announce próprio + Max Ammo no último kill); rounds >=6 misturam 18%/spawn (máx 2).
   Morte solta nuvem de gás (ToxicGasManager, 4dmg/0.5s, raio 2.4, 4.5s).
   dog.hit segue contrato Zombie ('kill'/'hit'); inimigos dividem o array `zombies`.
7. Bot aliado v1 (js/bot.js): companheiro determinístico — segue/atira/revive;
   squad-targeting nos zumbis; DOWNED/bleedout/revive 3.5s nos dois sentidos.

## Bot aliado (IMPLEMENTADO v2 — determinístico, sem ML)
- `js/bot.js` (`Bot`) + `js/bot_operator.js` (`createColdWarOperatorMesh`, spec V2).
- Spawnado por padrão (`?nobot` desliga). **Free-roam**: NÃO segue o player —
  kita ameaças (recua <4.5m, avança >9.5m, segura no meio) + navega zonas
  (`_getNextZoneWaypoint` + `resolveCollisions`) + foge de gás. Só vai ao player
  quando ele tá DOWNED (missão de revive).
- Combate: alvo = zumbi `hasEnteredArena` mais próximo (<18m) com LOS limpa
  (slab-test 2D vs `map.colliders`); atira 26dmg a cada 0.34s com tracer+`playAK47Shot`;
  kill do bot dá +50 pts.
- Squad: zumbis e cães miram no membro ALIVE mais próximo (`squadT` no loop).
  Bot hp 120 → DOWNED (pose própria) → **ícone de revive** (sprite ✚ visível
  através de paredes, pulsando) + **banner HUD `✚ ALIADO CAÍDO — Ns`** +
  bleedout 28s → revive com [F] 3.5s <2.2m OU morre de vez (`die()` remove
  da cena permanentemente). Player DOWNED: câmera 0.55, só pistola, crawl 1.8,
  bleedout 28s (hits −2.5s), bot reanima (3.5s <1.9m → hp 55%). Game over =
  squad todo DOWNED ou bleedout.
- `js/recorder.js` (GameplayRecorder) criado mas NÃO conectado — telemetria/ML
  seguem standby (Etapa 1/2). `getFloorHeight` da spec não existe no mapa revertido.
- **Armas reais no bot**: `bot.setWeapon(id)` monta os meshes reais do jogo
  (`ak47`/`mp5`/`xm4`/`ffar`/`pistol`/`shotgun` — builders `export`ados em
  `viewmodel.js`, grupo `TacticalArms_MW2019` removido). `gunMount` no
  `torsoGroup` + **IK de 2 ossos** (`aimArmAt`, plane elbows-down) mira as luvas
  nos `anchors`/`leftHandOffset` reais de cada arma — mãos grudadas em todo frame
  (idle/walk/fogo/recuo via `gunMount.rotation.x`). Muzzle real alimenta o
  tracer (`getMuzzleWorld`); `triggerBlowback`/`triggerFire` do modelo disparam
  junto. Debug: `__bot.setWeapon('mp5'|'pistol'|...)`, `__bot.op._dbg`.
