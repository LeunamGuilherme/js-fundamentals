# Pacote Completo — Bot Operador (Estilo Cold War / Pixel Art Tático), Telemetria e Revive (V2)

> **STATUS: parcialmente implementado.** `js/bot_operator.js` e `js/recorder.js`
> foram criados verbatim desta spec (assets prontos). **NÃO estão conectados ao
> loop principal** — a fiação de squad/revive/telemetria continua em STANDBY.
>
> Imagem de referência: `docs/Referencia_Bot_Operador_Pixel_ColdWar.jfif`
> (balaclava verde-oliva, colete modular com bolsos frontais, jaqueta escura,
> calça cargo com joelheiras, luvas verde-oliva, AK-47 de madeira).

Este pacote reúne:

1. O modelo 3D de `js/bot_operator.js` seguindo a estética voxel/pixel art
   tática (`THREE.NearestFilter` em texturas de `<canvas>`, contornos nítidos
   e volumes bem definidos). **Criado.**
2. `js/recorder.js` — gravação de telemetria Estado→Ação a cada 100 ms para
   treinamento futuro por imitação, export JSON ao fim da partida ou via F9.
   **Criado (não instanciado).**
3. Arquitetura do sistema de squad e revive mútuo entre jogador e bot.
   **Não implementado.**

## 1. Visual e Geometria (bot_operator.js)

`createColdWarOperatorMesh(options)` — operador voxel ~1.9m:

- Texturas pixeladas via `createPixelGridTexture` (NearestFilter, SRGB)
- `createBalaclavaPixelTex` (ruído 2px verde-oliva + borda), `createCamoPixelTex`
  (5 patches de camuflagem), `createSolidPixelTex` (sólido + sombra + borda)
- Hierarquia: `pelvisGroup` → `torsoGroup` → `headGroup`; braços
  `shoulder→elbow` (arma no `weaponPivot` do cotovelo direito), pernas
  `hip→knee` (joelheira, bota, coldre na perna direita)
- `createPropAK47Pixel` — AK com coronha/empunhadura/guarda-mão de madeira,
  ferrolho+caninhos metálicos, mag curvo em 2 peças
- API: `state` ('COMBAT'|'DOWNED'), `triggerFire()` (kick 0.09s),
  `updateAnimation(dt, speed)` — pose de combate (AK em 2 mãos, torso girado
  0.22), marcha com balanço de quadril, pose DOWNED (ajoelhado caído)

## 2. Coleta de dados (recorder.js)

`GameplayRecorder`: `recordShot(isHeadshot)`, `recordReload()`,
`update(dt, {state, action})` (amostra a cada `sampleIntervalMs`, default 100ms),
`exportJson(filename)` — baixa `bot_training_<ts>.json` com summary
(shotsFired, headshots, reloads, headshotRate) + samples `{t, state, action}`.

Campos recomendados de `snapshot` quando ativar a gravação no main.js:

- `state`: hp, stance (stand/crouch/sprint), weapon, mag, reserve, round,
  nearestZombies (até 5 com dist, relYaw, dy), nearestBrokenWindowDist,
  allyDowned, allyDist
- `action`: moveForward, moveRight, sprint, crouch, jump, deltaYaw,
  deltaPitch, firing, aiming, reloading, interact

## 3. Squad e Revive (pendente)

- **Lista de alvos (squad)**: array `squad` com jogador e bot aliado; zumbis
  escolhem o integrante `status === 'ALIVE'` mais próximo
- **Estado DOWNED**: hp zerado → `status='DOWNED'` com sangramento
  (`bleedTimer` 25–30s), câmera baixa (`EYE.downed = 0.55`), movimento lento e
  só pistola. Partida só acaba quando TODOS caírem ou bleedout expirar
- **Revive [F]**: raio de interação → `[F] Reanimar Aliado`, `reviveProgress`
  ~3.5s. Bot prioriza `ALLY_DOWNED`, limpa ameaças e se aproxima pra reanimar

## 4. Notas de integração futura

- `getFloorHeight` (spec V1) não existe no mapa revertido — era da Casa Spawn
- `wallClearance` precisa de probes novas contra colliders AABB
- Retarget zumbi `playerPos → squad[]`: ponto cirúrgico em `zombie.update` +
  `map.moveZombie` (escolher ALIVE mais próximo, ignorar DOWNED)
- `__dbg`/`__info`/`__killDogs` já servem de base pro recorder
