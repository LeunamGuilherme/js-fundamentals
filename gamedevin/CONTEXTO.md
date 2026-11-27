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

## Specs em STANDBY (não implementar sem ordem expressa)
- `docs/especifica_o_bot_telemetria_e_revive.md` (V1) + `docs/especifica_o_bot_operador_v2.md` (V2)
  — bot aliado por behavioral cloning: Etapa 1 telemetria 10Hz (obs→act, export JSON);
  Etapa 2 bot híbrido (MLP + navegação por zonas); Etapa 3 squad/revive
  (DOWNED, bleedout ~28s, revive 3.5s [F]).
  ASSETS JÁ CRIADOS (não conectados ao loop): `js/bot_operator.js`
  (`createColdWarOperatorMesh` — operador voxel com AK, estados COMBAT/DOWNED,
  `triggerFire`/`updateAnimation`; ver `docs/Referencia_Bot_Operador_Pixel_ColdWar.jfif`)
  e `js/recorder.js` (`GameplayRecorder` — amostra a 100ms, `exportJson` via Blob).
  ATENÇÃO p/ quando ativar: `getFloorHeight` citado na spec NÃO existe no mapa revertido
  (era da Casa Spawn de 2 andares) — dropar ou reimplementar conforme necessidade.
