# Zombies — Web (Three.js)

FPS de zumbis por rounds estilo Call of Duty Zombies, em JavaScript vanilla + Three.js,
sem engine e sem build — só servir os arquivos estáticos.

## Rodar

```
python -m http.server 8321
```

e abrir http://localhost:8321

## Controles

- **Mouse**: olhar · **Clique**: atirar · **Botão direito**: mirar (ADS)
- **WASD**: mover · **Shift**: correr · **Espaço**: pular · **C**: agachar
- **R**: recarregar · **X**: inspecionar arma · **F**: comprar (wall buy / Mystery Box)
- **1 / 2 / 3** ou **rodinha**: trocar de arma

## Armas

| Arma | Slot | Onde conseguir |
|---|---|---|
| X13 Auto (pistola) | 1 | inicial |
| MP5 (SMG silenciada) | 2 | inicial |
| Olympia (shotgun over-under) | 3 | wall buy 500 pts / Mystery Box |

## Mecânicas

- Rounds com mais zumbis, +HP e +velocidade por round
- Pontos: +10 acerto · +60 kill · +100 headshot
- Mystery Box (feixe ciano no mapa): 950 pts, arma aleatória
- Power-ups dropados de zumbis (10%): Max Ammo / Insta-Kill (20s)
- Hitmarkers, sangue em partículas, sons reais (X16 / Breacher 12G)

## Estrutura

- `index.html` — página + HUD (CSS)
- `main.js` — loop do jogo, armas, rounds, compras, áudio
- `js/viewmodel.js` — viewmodels procedurais (armas, mãos, animações)
- `js/zombie.js` — zumbis · `js/machines.js` — wall buy/perks/Mystery Box · `js/hud.js` — HUD
- `assets/` — `pistola.json` (modelo da X13) + `sfx/` (áudios das armas)
- `?_shot.cjs` — screenshot headless do jogo via Chrome DevTools (`node _shot.cjs "http://localhost:8321/?vm" out.png 5000 Digit1`)
