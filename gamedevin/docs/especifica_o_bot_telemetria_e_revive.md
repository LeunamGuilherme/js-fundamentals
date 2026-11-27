# ESPECIFICAÇÃO TÉCNICA: TELEMETRIA DE TREINO, BOT ALIADO E SISTEMA DE REVIVE

> **STATUS:** STANDBY / DOCUMENTO DE REFERÊNCIA (NÃO IMPLEMENTAR AGORA)  
> **PÚBLICO-ALVO:** Devin (Engenheiro Executor — ambiente `http://localhost:8321`)  
> **STACK:** JavaScript Vanilla (ES Modules) + Three.js (sem bundler)

---

## 1. Objetivo
Preparar a arquitetura do jogo para, em uma etapa futura, adicionar um **Bot Parceiro (IA Aliada)** capaz de:
1. **Imitar o estilo de gameplay do jogador** (movimentação de *kiting*, distância de engajamento, controle de recarga, troca de armas e mira) treinado via *Behavioral Cloning* a partir de partidas reais gravadas em JSON.
2. **Navegar pela arena sem travar**, combinando inferência leve em combate com o sistema de zonas/waypoints já existente em `js/map.js`.
3. **Participar de um sistema de Squad e Revive mútuo**, onde tanto o jogador quanto o bot entram em estado de sangramento (`DOWNED`) antes de morrer e podem reanimar um ao outro segurando `[F]`.

---

## 2. Etapa 1 — Gravador de Telemetria (`js/recorder.js`)
O primeiro passo quando essa frente for ativada será criar um módulo leve de captura de dados **Estado $\rightarrow$ Ação** durante as partidas reais do usuário, sem impactar o FPS.

### 2.1. Taxa de Amostragem e Exportação
* **Frequência:** $10\text{ Hz}$ (1 amostra a cada $100\text{ ms}$ acumulados no loop de `main.js`).
* **Armazenamento em memória:** Array de frames na sessão atual (uma partida de 10 minutos gera $\approx 6.000$ frames, ocupando $\approx 250\text{ KB}$ em JSON).
* **Gatilhos de exportação:**
  * Download automático de `telemetry_<timestamp>.json` ao finalizar a partida (Game Over) ou via comando manual (`F9` / `window.__exportTelemetry()`).
  * Incluir cabeçalho `meta` (versão do mapa, round alcançado, total de kills, total de headshots) e `summary_stats` (distância média de *kiting*, munição média ao recarregar, porcentagem de uso de cada arma).

### 2.2. Estrutura do Frame (`obs` e `act`)
Todos os vetores espaciais devem ser salvos **relativos à posição e orientação (`yaw`) do jogador**, garantindo que o modelo aprenda padrões invariantes à posição no mapa:

```json
{
  "t": 14.2,
  "round": 4,
  "obs": {
    "hp": 100,
    "staminaState": "sprint",
    "crouching": false,
    "grounded": true,
    "weapon": "shotgun",
    "mag": 1,
    "magSize": 2,
    "reserve": 34,
    "isReloading": false,
    "allyDowned": false,
    "allyDist": -1,
    "nearestZombies": [
      { "dist": 4.2, "relAngle": 0.08, "dy": 0.0, "isCrawler": false },
      { "dist": 6.8, "relAngle": -0.35, "dy": 0.0, "isCrawler": false }
    ],
    "nearestBrokenWindow": { "dist": 9.5, "relAngle": 1.42, "missingPlanks": 3 },
    "wallClearance": { "front": 8.0, "back": 3.2, "left": 4.5, "right": 2.1 }
  },
  "act": {
    "moveForward": -1,
    "moveStrafe": 0.5,
    "sprint": false,
    "crouch": false,
    "jump": false,
    "deltaYaw": -0.04,
    "deltaPitch": 0.01,
    "fire": true,
    "ads": false,
    "reload": false,
    "switchWeapon": null,
    "holdInteract": false
  }
}
```

### 2.3. Pontos de Integração (Quando Autorizado)
* **`main.js`:** Instanciar `const recorder = new TelemetryRecorder()` e chamar `recorder.tick(dt, snapshot)` dentro do loop principal quando o jogo não estiver pausado.
* **Sem `AudioContext` extra e sem overhead gráfico:** Apenas leitura numérica das entidades já existentes em memória.

---

## 3. Etapa 2 — Arquitetura Híbrida do Bot (`js/bot.js`)
Para evitar que o bot fique preso em paredes ou portas, ele deve operar em **duas camadas**:

### 3.1. Camada Tática / Combate (Modelo Treinado)
* Após coletar 15 a 30 partidas em JSON, treinar uma rede MLP compacta (ex.: 2 camadas ocultas de 64 neurônios) exportada para **ONNX Runtime Web** ou **TensorFlow.js** (inferência $< 0.5\text{ ms}$ por tick de $100\text{ ms}$).
* **Entradas:** Vetor normalizado extraído de `obs` (vida, munição, top 5 zumbis mais próximos, espaço livre nas 4 direções).
* **Saídas:** Vetor contínuo/discreto de `act` (recuar atirando, strafe lateral, acionar ADS, disparar rajadas, recarregar ou trocar para secundária).

### 3.2. Camada de Navegação e Prioridades (Determinística)
* Reutilizar `resolveCollisions(bot.pos, 0.45)`, `getFloorHeight(bot.pos)` e o grafo de zonas de `js/map.js` (`unlockedZones`, `_getNextZoneWaypoint`, `_isDoorOpen`).
* **Árvore de Decisão de Alto Nível (ordem de prioridade):**
  1. `REVIVE_PLAYER`: Se o jogador humano estiver `DOWNED`, traçar rota até ele, limpar zumbis num raio de $3.0\text{m}$ e segurar interação de revive até concluir.
  2. `SELF_DEFENSE / KITE`: Se houver zumbis num raio de $12\text{m}$ ou linha de visão direta, delegar movimento e tiro para a Camada Tática (modelo treinado).
  3. `FOLLOW_SQUAD`: Se não houver ameaça imediata e a distância para o jogador for $> 6.0\text{m}$, navegar via waypoints de zona até ficar a $\approx 3.5\text{m}$ do jogador.
  4. `UTILITY`: Reparar tábuas de janelas próximas entre rounds ou comprar munição/arma se tiver pontos sobrando e estiver sem reserva.

### 3.3. Representação Visual do Bot
* Malha humanoide modular no mesmo estilo artístico dos braços/personagem do jogo (cabeça, tronco, braços articulados segurando o modelo 3D da arma equipada e indicador discreto no HUD/mundo).

---

## 4. Etapa 3 — Sistema de Squad e Revive Mútuo
Para suportar tanto o jogador levantando o bot quanto o bot levantando o jogador, o loop de dano e alvo dos zumbis precisará ser generalizado de "1 jogador" para "lista `squad`".

### 4.1. Generalização de Alvos (`main.js` e `js/zombie.js`)
* Criar array `squad` contendo `{ id, type: 'player' | 'bot', pos, hp, maxHp, state: 'ALIVE' | 'DOWNED' | 'DEAD', bleedoutTimer, reviveProgress }`.
* **IA dos Zumbis:** Em vez de perseguir sempre `playerPos`, cada zumbi seleciona o integrante de `squad` com `state === 'ALIVE'` mais próximo. Zumbis ignoram integrantes `DOWNED` enquanto houver pelo menos um integrante `ALIVE` na arena.

### 4.2. Estado `DOWNED` (Sangramento / Last Stand)
Quando qualquer integrante do `squad` sofrer dano que leve `hp <= 0`:
1. Verificar se existe **outro integrante** com `state === 'ALIVE'`.
   * Se **não** houver ninguém de pé: encerrar a partida (Game Over).
   * Se **houver** alguém de pé: transicionar o atingido para `state = 'DOWNED'`.
2. **Regras durante `DOWNED`:**
   * `bleedoutTimer = 28.0` segundos (contagem regressiva). Se zerar sem ser reanimado, passa para `state = 'DEAD'` (renasce no início do próximo round com pistola básica).
   * **Câmera e Física (quando for o jogador):** Altura dos olhos reduzida para `EYE.downed = 0.65`, velocidade máxima reduzida para $1.6\text{ m/s}$ (rastejando), sem pulo e sem sprint.
   * **Armamento:** Força automaticamente a pistola secundária (`pistol` / Glock 19X) com munição limitada para defesa enquanto aguarda socorro.

### 4.3. Mecânica de Reanimação (`Revive`)
* **Condição:** Integrante `ALIVE` a uma distância $\le 2.2\text{m}$ de um integrante `DOWNED`.
* **Ação:** Segurar `[F]` (jogador) ou acionar estado `REVIVE_PLAYER` (bot).
* **Duração:** $3.5\text{s}$ padrão (ou $1.75\text{s}$ caso o perk *Quick Revive* esteja ativo). Se o socorrista se afastar $> 2.5\text{m}$, soltar `[F]` ou sofrer atordoamento pesado, o progresso reseta ou decai rapidamente.
* **Conclusão:** Alvo retorna para `state = 'ALIVE'` com `hp = 50`, recupera suas armas principais e ganha $1.5\text{s}$ de invulnerabilidade contra dano de contato.
* **HUD (`index.html` / `js/hud.js`):**
  * Indicador mundial/direcional quando o parceiro cair (`"ALIADO CAÍDO [28s]"`).
  * Prompt contextual `[F] Segurar para Reanimar` e barra de progresso na tela durante o revive.

---

## 5. Convenções Obrigatórias do Projeto (Lembrete para Implementação Futura)
1. **Sem build/bundler:** Tudo em ES Modules nativos compatíveis com `index.html`.
2. **Áudio:** Reutilizar um único `AudioContext` compartilhado por módulo (nunca instanciar um novo por som).
3. **Estilo de código:** Compacto, direto, sem comentários desnecessários.
4. **Git:** A raiz do repositório fica na pasta pai (`C:\Users\Usuário`); sempre usar `git add gamedevin/<arquivo>` (nunca `git add -A`).
5. **Validação obrigatória após implementar:**
   * `node _err.cjs` (zero erros de console/runtime)
   * `node _shot.cjs` (validação visual)
   * `node _play.cjs` (teste automatizado de loop)
   * `node _sync.cjs` (atualização do `sync_gemini.txt`)