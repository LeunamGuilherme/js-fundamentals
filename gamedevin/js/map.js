import * as THREE from 'three';

// AudioContext compartilhado (criar um por som trava a aba)
let _mapCtx = null;
function mapAudio() {
  if (!_mapCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    _mapCtx = new AudioCtx();
  }
  if (_mapCtx.state === 'suspended') _mapCtx.resume();
  return _mapCtx;
}

function playWoodTear() {
  const ctx = mapAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * 0.09);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.3));
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 300 + Math.random() * 300;
  f.Q.value = 0.8;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.4, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  src.connect(f); f.connect(g); g.connect(ctx.destination);
  src.start(now);
}

function playHammer() {
  const ctx = mapAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.exponentialRampToValueAtTime(120, now + 0.05);
  g.gain.setValueAtTime(0.2, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
  osc.connect(g); g.connect(ctx.destination);
  osc.start(now); osc.stop(now + 0.07);
}

/**
 * Textura procedural de asfalto urbano com faixa dupla amarela e desgaste
 */
function createAsphaltTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#25282e';
  ctx.fillRect(0, 0, 256, 256);

  // Granulação do asfalto
  for (let i = 0; i < 2400; i++) {
    const x = (i * 73) % 256;
    const y = (i * 41) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(14, 16, 20, 0.28)' : 'rgba(72, 78, 88, 0.22)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Sarjetas laterais
  ctx.fillStyle = '#1b1d22';
  ctx.fillRect(0, 0, 12, 256);
  ctx.fillRect(244, 0, 12, 256);

  // Faixa central tracejada amarela
  ctx.fillStyle = '#c89d28';
  ctx.fillRect(125, 18, 6, 86);
  ctx.fillRect(125, 146, 6, 86);

  return new THREE.CanvasTexture(canvas);
}

/**
 * Textura procedural de calçada de concreto em placas
 */
function createSidewalkTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#565b63';
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = '#3b3f45';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 126, 62);
  ctx.strokeRect(1, 65, 126, 62);

  for (let i = 0; i < 450; i++) {
    const x = (i * 59) % 128;
    const y = (i * 31) % 128;
    ctx.fillStyle = 'rgba(30, 32, 36, 0.16)';
    ctx.fillRect(x, y, 2, 2);
  }

  return new THREE.CanvasTexture(canvas);
}

/**
 * Textura de fachada provisória dos lotes com placa identificando cada construção
 */
function createLotSignTexture(title, subtitle) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#181b20';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#c89d28';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 144);

  ctx.fillStyle = '#f2f4f8';
  ctx.font = 'bold 42px Segoe UI, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 74);

  ctx.fillStyle = '#9aa4b2';
  ctx.font = '600 22px monospace';
  ctx.fillText(subtitle, 256, 122);

  return new THREE.CanvasTexture(canvas);
}

export class ZombiesMapManager {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'RuaPrincipal_Map';
    scene.add(this.group);

    this.unlockedZones = new Set(['RUA_PRINCIPAL']);
    this.colliders = []; // { min: Vector3, max: Vector3, tag?: 'win' }
    this.doors = [];
    this.windows = [];
    this.wallBuys = [];
    this.powerOn = false;

    // Âncoras oficiais do mapa (Pack-a-Punch mantido em standby fora da cena)
    this.anchors = {
      playerSpawn: new THREE.Vector3(0, 0, 26),
      mysteryBox: new THREE.Vector3(-5.8, 0, -16),
      packAPunch: new THREE.Vector3(0, -50, 0), // STANDBY
    };

    // Reserva geométrica dos lotes do croqui para as próximas etapas
    this.lots = {
      // Lado Esquerdo (Oeste: X = -24 até -7)
      casaSpawn: { label: 'CASA SPAWN', side: 'W', xMin: -24, xMax: -7, zMin: 11, zMax: 32, doorZ: 22 },
      casa2:     { label: 'CASA 2',     side: 'W', xMin: -24, xMax: -7, zMin: -11, zMax: 11, doorZ: 0 },
      casa1:     { label: 'CASA 1',     side: 'W', xMin: -24, xMax: -7, zMin: -32, zMax: -11, doorZ: -22 },
      // Lado Direito (Leste: X = +7 até +24)
      casa3:     { label: 'CASA 3',     side: 'E', xMin: 7, xMax: 24, zMin: 11, zMax: 32, doorZ: 22 },
      delegacia: { label: 'DELEGACIA',  side: 'E', xMin: 7, xMax: 24, zMin: -11, zMax: 11, doorZ: 0 },
      farmacia:  { label: 'FARMÁCIA',   side: 'E', xMin: 7, xMax: 24, zMin: -32, zMax: -11, doorZ: -22 },
    };

    this._buildMainStreet();
    this._buildLotPerimeters();
    this._buildStreetProps();
    this._buildStreetWindows();
    this._buildWallBuys();
  }

  _addCollider(xMin, zMin, xMax, zMax, yMax = 4.0, tag = null) {
    this.colliders.push({
      min: new THREE.Vector3(Math.min(xMin, xMax), 0, Math.min(zMin, zMax)),
      max: new THREE.Vector3(Math.max(xMin, xMax), yMax, Math.max(zMin, zMax)),
      tag,
    });
  }

  _buildMainStreet() {
    // 0. Chão base escuro sob todos os lotes (evita void até as próximas etapas)
    const base = new THREE.Mesh(
      new THREE.PlaneGeometry(56, 82),
      new THREE.MeshStandardMaterial({ color: 0x14161b, roughness: 0.95 })
    );
    base.rotation.x = -Math.PI / 2;
    base.position.set(0, -0.02, -5);
    this.group.add(base);

    // 1. Asfalto da Rua Principal (X: -5 a +5, Z: -32 a +32)
    const roadTex = createAsphaltTexture();
    roadTex.wrapS = THREE.RepeatWrapping;
    roadTex.wrapT = THREE.RepeatWrapping;
    roadTex.repeat.set(1, 8);

    const roadMat = new THREE.MeshStandardMaterial({
      map: roadTex,
      roughness: 0.88,
      metalness: 0.05,
    });

    const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(10, 64), roadMat);
    mainRoad.rotation.x = -Math.PI / 2;
    mainRoad.position.set(0, 0, 0);
    this.group.add(mainRoad);

    // 2. Gargalo/Beco Norte no topo da rua (X: -2.6 a +2.6, Z: -42 a -32)
    const northAlleyTex = createAsphaltTexture();
    northAlleyTex.wrapS = THREE.RepeatWrapping;
    northAlleyTex.wrapT = THREE.RepeatWrapping;
    northAlleyTex.repeat.set(1, 2);

    const northAlley = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 10),
      new THREE.MeshStandardMaterial({ map: northAlleyTex, roughness: 0.9 })
    );
    northAlley.rotation.x = -Math.PI / 2;
    northAlley.position.set(0, 0, -37);
    this.group.add(northAlley);

    // 3. Calçadas Oeste e Leste (X: -7 a -5 e +5 a +7, Z: -32 a +32)
    const walkTex = createSidewalkTexture();
    walkTex.wrapS = THREE.RepeatWrapping;
    walkTex.wrapT = THREE.RepeatWrapping;
    walkTex.repeat.set(1, 32);

    const walkMat = new THREE.MeshStandardMaterial({
      map: walkTex,
      roughness: 0.82,
      metalness: 0.04,
    });

    [-6, 6].forEach((sx) => {
      const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(2, 0.08, 64), walkMat);
      sidewalk.position.set(sx, 0.04, 0);
      this.group.add(sidewalk);

      // Meio-fio (guia de concreto)
      const curbX = sx < 0 ? -5.05 : 5.05;
      const curb = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.11, 64),
        new THREE.MeshStandardMaterial({ color: 0x767c85, roughness: 0.8 })
      );
      curb.position.set(curbX, 0.055, 0);
      this.group.add(curb);
    });

    // 4. Faixas de pedestres (Sul Z = 29, Centro Z = 0, Norte Z = -29)
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xd8dde6 });
    [-29, 0, 29].forEach((cz) => {
      for (let x = -4.0; x <= 4.0; x += 1.33) {
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 2.2), stripeMat);
        stripe.rotation.x = -Math.PI / 2;
        stripe.position.set(x, 0.01, cz);
        this.group.add(stripe);
      }
    });
  }

  /**
   * Fecha provisoriamente as testadas dos 6 lotes ao longo de X = -7 e X = +7
   * com placas identificando onde cada construção vai entrar nas próximas etapas
   */
  _buildLotPerimeters() {
    const facadeMat = new THREE.MeshStandardMaterial({
      color: 0x2f353f,
      roughness: 0.85,
      metalness: 0.08,
    });

    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x1c2026,
      roughness: 0.7,
    });

    // Paredes laterais em X = -7.2 e X = +7.2, segmentadas com vãos nas janelas
    // (zumbis entram pelas janelas: precisam de abertura física no muro)
    // Vãos: Oeste em z=-11; Leste em z=+11 e z=-11 (largura 2.6 cada)
    const wallSegments = {
      W: [[-32, -12.3], [-9.7, 32]],
      E: [[-32, -12.3], [-9.7, 9.7], [12.3, 32]],
    };
    const wallGaps = { W: [-11], E: [-11, 11] };

    [['W', -7.2], ['E', 7.2]].forEach(([side, wx]) => {
      wallSegments[side].forEach(([z0, z1]) => {
        const len = z1 - z0;
        const wall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.4, len), facadeMat);
        wall.position.set(wx, 2.2, (z0 + z1) / 2);
        this.group.add(wall);
        this._addCollider(wx - 0.25, z0, wx + 0.25, z1, 4.4);
      });

      // Verge (lintel) sobre cada vão de janela — fecha o vão acima de y=2.8
      wallGaps[side].forEach((gz) => {
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.6, 2.6), facadeMat);
        lintel.position.set(wx, 3.6, gz);
        this.group.add(lintel);
      });
    });

    // Placas e marcos de porta provisórios para cada lote do croqui
    Object.values(this.lots).forEach((lot) => {
      const isWest = lot.side === 'W';
      const wallX = isWest ? -6.98 : 6.98;
      const rotY = isWest ? Math.PI / 2 : -Math.PI / 2;

      // Placa identificando o lote
      const signMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(3.4, 1.05),
        new THREE.MeshBasicMaterial({
          map: createLotSignTexture(lot.label, 'EM CONSTRUÇÃO'),
        })
      );
      signMesh.position.set(wallX, 2.85, lot.doorZ);
      signMesh.rotation.y = rotY;
      this.group.add(signMesh);

      // Marco de entrada fechada (onde abriremos a passagem de cada prédio)
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.3, 1.6), trimMat);
      doorFrame.position.set(wallX, 1.15, lot.doorZ);
      doorFrame.rotation.y = rotY;
      this.group.add(doorFrame);
    });

    // Fechamento Norte (paredes laterais do beco superior Z: -42 a -32)
    const northWallLeft = new THREE.Mesh(new THREE.BoxGeometry(4.8, 4.4, 0.4), facadeMat);
    northWallLeft.position.set(-5.0, 2.2, -32.2);
    this.group.add(northWallLeft);
    this._addCollider(-7.4, -32.4, -2.6, -32.0, 4.4);

    const northWallRight = new THREE.Mesh(new THREE.BoxGeometry(4.8, 4.4, 0.4), facadeMat);
    northWallRight.position.set(5.0, 2.2, -32.2);
    this.group.add(northWallRight);
    this._addCollider(2.6, -32.4, 7.4, -32.0, 4.4);

    // Corredor do beco norte (X = -2.8 e X = +2.8, Z: -42 a -32)
    [-2.8, 2.8].forEach((ax) => {
      const alleyWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.4, 10), facadeMat);
      alleyWall.position.set(ax, 2.2, -37);
      this.group.add(alleyWall);
      this._addCollider(ax - 0.25, -42, ax + 0.25, -32, 4.4);
    });

    // Fechamento Sul (atrás do spawn inicial em Z = +32.2)
    const southWall = new THREE.Mesh(new THREE.BoxGeometry(14.8, 4.4, 0.4), facadeMat);
    southWall.position.set(0, 2.2, 32.2);
    this.group.add(southWall);
    this._addCollider(-7.4, 32.0, 7.4, 32.4, 4.4);
  }

  /**
   * Postes de iluminação urbana nas calçadas (sem bloquear o centro da rua)
   */
  _buildStreetProps() {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x262a30, roughness: 0.5, metalness: 0.4 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd599 });

    const zPositions = [-26, -10, 8, 25];
    [-5.35, 5.35].forEach((px) => {
      zPositions.forEach((pz) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 4.6, 8), poleMat);
        pole.position.set(px, 2.3, pz);
        this.group.add(pole);

        // Braço luminária projetado sobre a rua
        const armDir = px < 0 ? 1 : -1;
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.06), poleMat);
        arm.position.set(px + armDir * 0.42, 4.55, pz);
        this.group.add(arm);

        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.16), bulbMat);
        lamp.position.set(px + armDir * 0.78, 4.48, pz);
        this.group.add(lamp);

        this._addCollider(px - 0.14, pz - 0.14, px + 0.14, pz + 0.14, 4.6);
      });
    });
  }

  /**
   * Pontos de spawn de zumbis com barricadas de tábuas na Rua Principal
   */
  _buildStreetWindows() {
    const specs = [
      // Beco Norte (topo do croqui)
      { id: 'win_north_alley', pos: new THREE.Vector3(0, 0, -41.5), spawnPos: new THREE.Vector3(0, 0, -43.2), rotY: 0, width: 4.8 },
      // Beco Oeste (entre Casa 2 e Casa 1)
      { id: 'win_west_mid', pos: new THREE.Vector3(-6.9, 0, -11), spawnPos: new THREE.Vector3(-8.6, 0, -11), rotY: Math.PI / 2, width: 2.4 },
      // Beco Leste (entre Delegacia e Casa 3)
      { id: 'win_east_mid', pos: new THREE.Vector3(6.9, 0, 11), spawnPos: new THREE.Vector3(8.6, 0, 11), rotY: -Math.PI / 2, width: 2.4 },
      // Barricada entre Delegacia e Farmácia
      { id: 'win_east_north', pos: new THREE.Vector3(6.9, 0, -11), spawnPos: new THREE.Vector3(8.6, 0, -11), rotY: -Math.PI / 2, width: 2.4 },
    ];

    const plankMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.85 });
    const barMat = new THREE.MeshStandardMaterial({ color: 0x1a1d22, metalness: 0.5, roughness: 0.5 });

    specs.forEach((s) => {
      const winGroup = new THREE.Group();
      winGroup.position.copy(s.pos);
      winGroup.rotation.y = s.rotY;
      this.group.add(winGroup);

      // Grades verticais
      const count = Math.floor(s.width / 0.45);
      for (let i = 0; i <= count; i++) {
        const bx = -s.width * 0.5 + (i / count) * s.width;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.8, 6), barMat);
        bar.position.set(bx, 1.4, 0);
        winGroup.add(bar);
      }

      // Tábuas horizontais reconstruíveis
      const planks = [];
      for (let p = 0; p < 4; p++) {
        const plank = new THREE.Mesh(new THREE.BoxGeometry(s.width * 0.96, 0.16, 0.06), plankMat);
        plank.position.set(0, 0.65 + p * 0.42, 0.05);
        plank.rotation.z = (p % 2 === 0 ? 1 : -1) * 0.03;
        winGroup.add(plank);
        planks.push(plank);
      }

      // Collider de janela (tag 'win'): bloqueia o jogador, zumbis atravessam
      const half = s.width / 2;
      if (Math.abs(Math.sin(s.rotY)) > 0.5) {
        this._addCollider(s.pos.x - 0.25, s.pos.z - half, s.pos.x + 0.25, s.pos.z + half, 2.8, 'win');
      } else {
        this._addCollider(s.pos.x - half, s.pos.z - 0.25, s.pos.x + half, s.pos.z + 0.25, 2.8, 'win');
      }

      this.windows.push({
        id: s.id,
        zone: 'RUA_PRINCIPAL',
        position: s.pos.clone(),
        spawnPos: s.spawnPos.clone(),
        entryPos: s.pos.clone().add(new THREE.Vector3(Math.sin(s.rotY) * 1.4, 0, Math.cos(s.rotY) * 1.4)),
        planks,
        plankCount: 4,
        maxPlanks: 4,
        tearTimer: 0,
      });
    });
  }

  /**
   * Armas de parede iniciais na Rua Principal
   */
  _buildWallBuys() {
    const buys = [
      { weaponId: 'olympia', weaponName: 'OLYMPIA', cost: 500, ammoCost: 250, pos: new THREE.Vector3(-6.95, 1.4, 16), rotY: Math.PI / 2 },
      { weaponId: 'mp5', weaponName: 'MP5 SD', cost: 1000, ammoCost: 500, pos: new THREE.Vector3(6.95, 1.4, -4), rotY: -Math.PI / 2 },
    ];

    buys.forEach((b) => {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 96;
      const ctx = canvas.getContext('2d');
      ctx.strokeStyle = '#d8e2ee';
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(6, 6, 244, 84);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 24px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(b.weaponName, 128, 46);
      ctx.font = '18px monospace';
      ctx.fillStyle = '#ffd24d';
      ctx.fillText(`${b.cost} PTS`, 128, 74);

      const chalk = new THREE.Mesh(
        new THREE.PlaneGeometry(1.5, 0.56),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true })
      );
      chalk.position.copy(b.pos);
      chalk.rotation.y = b.rotY;
      this.group.add(chalk);

      this.wallBuys.push({
        weaponId: b.weaponId,
        weaponName: b.weaponName,
        cost: b.cost,
        ammoCost: b.ammoCost,
        position: new THREE.Vector3(b.pos.x, 0, b.pos.z),
      });
    });
  }

  getActiveSpawnPoints() {
    return this.windows.map((w) => ({
      pos: w.spawnPos.clone(),
      window: w,
    }));
  }

  tryOpenDoor(door, points, onSpend) {
    if (door.isOpen || points < door.cost) return false;
    door.isOpen = true;
    if (door.mesh) door.mesh.visible = false;
    if (door.unlocksZone) this.unlockedZones.add(door.unlocksZone);
    if (onSpend) onSpend(door.cost);
    return true;
  }

  repairWindowPlank(win, onEarn) {
    if (win.plankCount >= win.maxPlanks) return false;
    win.planks[win.plankCount].visible = true;
    win.plankCount++;
    playHammer();
    if (onEarn) onEarn(10);
    return true;
  }

  resolveCollisions(pos, radius, skipWindows = false) {
    for (const c of this.colliders) {
      if (pos.y >= c.max.y) continue;
      if (skipWindows && c.tag === 'win') continue;
      const nx = Math.max(c.min.x, Math.min(c.max.x, pos.x));
      const nz = Math.max(c.min.z, Math.min(c.max.z, pos.z));
      const dx = pos.x - nx;
      const dz = pos.z - nz;
      const d2 = dx * dx + dz * dz;
      if (d2 < radius * radius) {
        const d = Math.sqrt(d2) || 0.001;
        const push = (radius - d) / d;
        pos.x += dx * push;
        pos.z += dz * push;
      }
    }
  }

  moveZombie(z, playerPos, speed, dt) {
    const pos = z.root.position;
    const win = z.spawnWindow;

    // 1. Se ainda não entrou na rua, vai até a barricada e quebra as tábuas
    if (win && !z.hasEnteredArena) {
      const toWin = new THREE.Vector3().subVectors(win.position, pos);
      toWin.y = 0;
      const dist = toWin.length();

      if (dist > 0.65) {
        toWin.normalize();
        pos.addScaledVector(toWin, speed * dt);
        z.root.rotation.y = Math.atan2(toWin.x, toWin.z);
        return;
      }

      if (win.plankCount > 0) {
        win.tearTimer += dt;
        if (win.tearTimer >= 1.1) {
          win.tearTimer = 0;
          win.plankCount--;
          win.planks[win.plankCount].visible = false;
          playWoodTear();
        }
        return;
      }

      // Atravessa a janela para dentro da Rua Principal
      const toEntry = new THREE.Vector3().subVectors(win.entryPos, pos);
      toEntry.y = 0;
      if (toEntry.length() > 0.35) {
        toEntry.normalize();
        pos.addScaledVector(toEntry, speed * dt);
        z.root.rotation.y = Math.atan2(toEntry.x, toEntry.z);
        return;
      }
      z.hasEnteredArena = true;
    }

    // 2. Persegue o jogador pela Rua Principal
    const dir = new THREE.Vector3().subVectors(playerPos, pos);
    dir.y = 0;
    const dist = dir.length();
    if (dist > 0.85) {
      dir.normalize();
      pos.addScaledVector(dir, speed * dt);
      z.root.rotation.y = Math.atan2(dir.x, dir.z);
    }
    this.resolveCollisions(pos, 0.38, true);
  }

  update(dt) {
    // Reservado para efeitos futuros da rua (postes piscando, fumaça de bueiro, etc.)
  }
}
