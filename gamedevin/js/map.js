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

function createAsphaltTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#25282e';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 2400; i++) {
    const x = (i * 73) % 256;
    const y = (i * 41) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(14, 16, 20, 0.28)' : 'rgba(72, 78, 88, 0.22)';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.fillStyle = '#1b1d22';
  ctx.fillRect(0, 0, 12, 256);
  ctx.fillRect(244, 0, 12, 256);
  ctx.fillStyle = '#c89d28';
  ctx.fillRect(125, 18, 6, 86);
  ctx.fillRect(125, 146, 6, 86);
  return new THREE.CanvasTexture(canvas);
}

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
  return new THREE.CanvasTexture(canvas);
}

function createWoodFloorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#5e3d24';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = (y / 32) % 2 === 0 ? '#583820' : '#654227';
    ctx.fillRect(0, y, 256, 30);
    ctx.fillStyle = '#362011';
    ctx.fillRect(0, y + 30, 256, 2);
  }
  return new THREE.CanvasTexture(canvas);
}

function createTileFloorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#b9c0c7';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#8b949e';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillRect(64, 64, 64, 64);
  return new THREE.CanvasTexture(canvas);
}


function createPlasterWallTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#c4beb2';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1800; i++) {
    const x = (i * 67) % 256;
    const y = (i * 43) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(90, 84, 74, 0.08)' : 'rgba(255, 252, 245, 0.10)';
    ctx.fillRect(x, y, 3, 2);
  }
  // Faixa sutil de desgaste próximo ao rodapé
  const grad = ctx.createLinearGradient(0, 200, 0, 256);
  grad.addColorStop(0, 'rgba(70, 65, 58, 0)');
  grad.addColorStop(1, 'rgba(70, 65, 58, 0.18)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 200, 256, 56);
  return new THREE.CanvasTexture(canvas);
}

function createBathWallTileTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#9bb0b8';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#6f838b';
  ctx.lineWidth = 2;
  for (let y = 0; y < 256; y += 32) {
    const offset = (y / 32) % 2 === 0 ? 0 : 32;
    for (let x = -32; x < 256; x += 64) {
      ctx.fillStyle = ((x + y) / 32) % 2 === 0 ? '#a3b8c0' : '#95abb3';
      ctx.fillRect(x + offset + 1, y + 1, 62, 30);
      ctx.strokeRect(x + offset, y, 64, 32);
    }
  }
  return new THREE.CanvasTexture(canvas);
}

function createFabricTexture(baseHex, stripeHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = stripeHex;
  for (let i = 0; i < 128; i += 16) {
    ctx.fillRect(0, i, 128, 3);
    ctx.fillRect(i, 0, 3, 128);
  }
  return new THREE.CanvasTexture(canvas);
}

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

/**
 * Modelo 3D da Glock 19X para ficar bem enquadrada dentro do armário do quarto
 */
function createWorldGlockMesh() {
  const g = new THREE.Group();
  const slideMat = new THREE.MeshStandardMaterial({ color: 0x262a30, roughness: 0.32, metalness: 0.65 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x8c7355, roughness: 0.55, metalness: 0.1 }); // Coyote Tan 19X
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.25, metalness: 0.8 });

  // Ferrolho (Slide)
  const slide = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, 0.215), slideMat);
  slide.position.set(0, 0.088, 0);
  g.add(slide);

  // Cano e miras
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.025, 10), barrelMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.092, -0.112);
  g.add(barrel);

  const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.008, 0.010), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  frontSight.position.set(0, 0.107, -0.095);
  g.add(frontSight);

  // Armação inferior (Frame)
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.022, 0.205), frameMat);
  frame.position.set(0, 0.062, 0.004);
  g.add(frame);

  // Empunhadura inclinada (Grip)
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.029, 0.105, 0.048), frameMat);
  grip.position.set(0, 0.012, 0.068);
  grip.rotation.x = -0.26;
  g.add(grip);

  // Guarda-mato
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.026, 0.046), frameMat);
  guard.position.set(0, 0.042, -0.004);
  g.add(guard);

  // Carregador reserva ao lado
  const spareMag = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.016, 0.115), slideMat);
  spareMag.position.set(0.075, 0.008, 0.02);
  spareMag.rotation.y = 0.28;
  g.add(spareMag);

  g.scale.setScalar(1.38); // Escala levemente ampliada para leitura nítida no armário
  return g;
}

export class ZombiesMapManager {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'Cidade1_Rua_CasaSpawn';
    scene.add(this.group);

    this.unlockedZones = new Set(['CASA_SPAWN']);
    this.colliders = []; // { min: Vector3, max: Vector3, tag?: 'win' }
    this.doors = [];
    this.windows = [];
    this.wallBuys = [];
    this.lootItems = []; // Itens físicos exploráveis (Glock, Pé de Cabra, Kit Médico, Munição)
    this.powerOn = false;

    // Jogador nasce no 2º andar (Quarto 1) olhando direto para o armário com a Glock 19X
    this.anchors = {
      playerSpawn: new THREE.Vector3(-13.2, 3.40, 24.8),
      playerSpawnYaw: -Math.PI / 2, // Olhando para Leste (X = -7.55, Z = 24.8)
      mysteryBox: new THREE.Vector3(-5.8, 0.08, -16),
      packAPunch: new THREE.Vector3(0, -50, 0), // STANDBY
    };

    // Demais lotes ainda em construção
    this.futureLots = [
      { label: 'CASA 2',    side: 'W', x: -6.98, z: 0 },
      { label: 'CASA 1',    side: 'W', x: -6.98, z: -22 },
      { label: 'CASA 3',    side: 'E', x: 6.98,  z: 22 },
      { label: 'DELEGACIA', side: 'E', x: 6.98,  z: 0 },
      { label: 'FARMÁCIA',  side: 'E', x: 6.98,  z: -22 },
    ];

    this._buildMainStreet();
    this._buildFutureLotFacades();
    this._buildSpawnHouse();
    this._buildStreetProps();
    this._buildWindows();
  }

  _addBox(w, h, d, x, y, z, mat, collide = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    this.group.add(mesh);
    if (collide) {
      this.colliders.push({
        min: new THREE.Vector3(x - w * 0.5, y - h * 0.5, z - d * 0.5),
        max: new THREE.Vector3(x + w * 0.5, y + h * 0.5, z + d * 0.5),
      });
    }
    return mesh;
  }

  _addCollider(xMin, yMin, zMin, xMax, yMax, zMax, tag = null) {
    this.colliders.push({
      min: new THREE.Vector3(Math.min(xMin, xMax), Math.min(yMin, yMax), Math.min(zMin, zMax)),
      max: new THREE.Vector3(Math.max(xMin, xMax), Math.max(yMin, yMax), Math.max(zMin, zMax)),
      tag,
    });
  }

  /**
   * Calcula a altura exata do piso (térreo = 0.0, escada = 0..3.40, 2º andar = 3.40)
   */
  getFloorHeight(pos) {
    if (pos.x >= -21.1 && pos.x <= -6.9 && pos.z >= 11.9 && pos.z <= 31.1) {
      if (pos.z >= 27.35 && pos.z <= 30.85 && pos.x >= -18.2 && pos.x <= -10.8) {
        const t = THREE.MathUtils.clamp((-11.0 - pos.x) / 6.4, 0, 1);
        const rampY = t * 3.40;
        // embaixo da escada é térreo (cozinha/porão), em cima é rampa
        return pos.y >= rampY - 0.5 ? rampY : 0.0;
      }
      if (pos.z >= 27.35 && pos.z <= 30.85 && pos.x < -17.8) {
        // embaixo do patamar é térreo, em cima é o 2º andar
        return pos.y >= 2.5 ? 3.40 : 0.0;
      }
      if (pos.y >= 2.75) {
        return 3.40;
      }
    }
    return 0.0;
  }

  _buildMainStreet() {
    // Chão base escuro sob todos os lotes (evita void até as próximas etapas)
    const base = new THREE.Mesh(
      new THREE.PlaneGeometry(56, 82),
      new THREE.MeshStandardMaterial({ color: 0x14161b, roughness: 0.95 })
    );
    base.rotation.x = -Math.PI / 2;
    base.position.set(0, -0.02, -5);
    this.group.add(base);

    const roadTex = createAsphaltTexture();
    roadTex.wrapS = THREE.RepeatWrapping;
    roadTex.wrapT = THREE.RepeatWrapping;
    roadTex.repeat.set(1, 8);

    const mainRoad = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 64),
      new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.88 })
    );
    mainRoad.rotation.x = -Math.PI / 2;
    this.group.add(mainRoad);

    // Beco Norte
    const northAlley = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 10),
      new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.9 })
    );
    northAlley.rotation.x = -Math.PI / 2;
    northAlley.position.set(0, 0, -37);
    this.group.add(northAlley);

    // Calçadas
    const walkTex = createSidewalkTexture();
    walkTex.wrapS = THREE.RepeatWrapping;
    walkTex.wrapT = THREE.RepeatWrapping;
    walkTex.repeat.set(1, 32);
    const walkMat = new THREE.MeshStandardMaterial({ map: walkTex, roughness: 0.82 });

    [-6, 6].forEach((sx) => {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(2, 0.08, 64), walkMat);
      sw.position.set(sx, 0.04, 0);
      this.group.add(sw);
    });

    // Faixas de pedestres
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

  _buildFutureLotFacades() {
    const facadeMat = new THREE.MeshStandardMaterial({ color: 0x2f353f, roughness: 0.85 });

    // Lado Oeste Norte (Z: -32 até 12, deixando Z: 12..31 livre para a Casa Spawn!)
    // Segmentado com vão de janela em z = -11 (barricada oeste)
    const westSegs = [[-32, -12.3], [-9.7, 12]];
    westSegs.forEach(([z0, z1]) => {
      this._addBox(0.4, 4.4, z1 - z0, -7.2, 2.2, (z0 + z1) / 2, facadeMat, true);
    });
    const wLintel = this._addBox(0.4, 1.6, 2.6, -7.2, 3.6, -11, facadeMat, false);

    // Fechamento sul após a Casa Spawn (Z: 31..32)
    this._addBox(0.4, 4.4, 1.2, -7.2, 2.2, 31.6, facadeMat, true);

    // Lado Leste (Z: -32 até +32) com vãos de janela em z = -11 e z = +11
    const eastSegs = [[-32, -12.3], [-9.7, 9.7], [12.3, 32]];
    eastSegs.forEach(([z0, z1]) => {
      this._addBox(0.4, 4.4, z1 - z0, 7.2, 2.2, (z0 + z1) / 2, facadeMat, true);
    });
    [-11, 11].forEach((gz) => {
      this._addBox(0.4, 1.6, 2.6, 7.2, 3.6, gz, facadeMat, false);
    });

    // Fechamentos Norte/Sul e Beco
    this._addBox(4.8, 4.4, 0.4, -5.0, 2.2, -32.2, facadeMat, true);
    this._addBox(4.8, 4.4, 0.4, 5.0, 2.2, -32.2, facadeMat, true);
    this._addBox(0.4, 4.4, 10, -2.8, 2.2, -37, facadeMat, true);
    this._addBox(0.4, 4.4, 10, 2.8, 2.2, -37, facadeMat, true);
    this._addBox(14.8, 4.4, 0.4, 0, 2.2, 32.2, facadeMat, true);

    this.futureLots.forEach((lot) => {
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(3.4, 1.05),
        new THREE.MeshBasicMaterial({ map: createLotSignTexture(lot.label, 'EM CONSTRUÇÃO') })
      );
      sign.position.set(lot.x, 2.85, lot.z);
      sign.rotation.y = lot.side === 'W' ? Math.PI / 2 : -Math.PI / 2;
      this.group.add(sign);
    });
  }

  /**
   * CASA SPAWN — 2 Andares completos
   * Térreo: Sala + Cozinha (Pé de cabra) + Escada larga
   * 2º Andar: Quarto 1 (Spawn + Armário com Glock 19X) + Quarto 2 + Banheiro (Kit Médico)
   */
  _buildSpawnHouse() {
    const extWallMat = new THREE.MeshStandardMaterial({ color: 0x5c6470, roughness: 0.82 });

    const plasterTex = createPlasterWallTexture();
    plasterTex.wrapS = THREE.RepeatWrapping;
    plasterTex.wrapT = THREE.RepeatWrapping;
    plasterTex.repeat.set(3, 2);
    const intWallMat = new THREE.MeshStandardMaterial({ map: plasterTex, roughness: 0.86 });

    const bathTileTex = createBathWallTileTexture();
    bathTileTex.wrapS = THREE.RepeatWrapping;
    bathTileTex.wrapT = THREE.RepeatWrapping;
    bathTileTex.repeat.set(4, 3);
    const bathWallMat = new THREE.MeshStandardMaterial({ map: bathTileTex, roughness: 0.58 });

    const trimMat = new THREE.MeshStandardMaterial({ color: 0x3b2818, roughness: 0.68 });
    const ceilingMat = new THREE.MeshStandardMaterial({ color: 0xd6d0c4, roughness: 0.9 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x3a261d, roughness: 0.85 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x8fb2c9,
      roughness: 0.15,
      metalness: 0.1,
      transparent: true,
      opacity: 0.34,
    });

    const woodTex = createWoodFloorTexture();
    woodTex.wrapS = THREE.RepeatWrapping;
    woodTex.wrapT = THREE.RepeatWrapping;
    woodTex.repeat.set(6, 8);
    const woodFloorMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.75 });

    const tileTex = createTileFloorTexture();
    tileTex.wrapS = THREE.RepeatWrapping;
    tileTex.wrapT = THREE.RepeatWrapping;
    tileTex.repeat.set(6, 6);
    const tileFloorMat = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.55 });

    // Pisos Térreo
    const livingFloor = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 19.0), woodFloorMat);
    livingFloor.rotation.x = -Math.PI / 2;
    livingFloor.position.set(-10.75, 0.02, 21.5);
    this.group.add(livingFloor);

    const kitchenFloor = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 19.0), tileFloorMat);
    kitchenFloor.rotation.x = -Math.PI / 2;
    kitchenFloor.position.set(-17.75, 0.02, 21.5);
    this.group.add(kitchenFloor);

    // Piso 2º Andar + Guarda-corpo da escada
    this._addBox(14.0, 0.22, 15.4, -14.0, 3.29, 19.7, woodFloorMat, true);
    this._addBox(3.5, 0.22, 3.6, -8.75, 3.29, 29.2, woodFloorMat, true);
    this._addBox(3.2, 0.22, 3.6, -19.4, 3.29, 29.2, woodFloorMat, true);
    // Guarda-corpo apenas no corredor do topo da escada (X: -17.8 a -15.5)
    this._addBox(2.3, 1.05, 0.14, -16.65, 3.92, 27.45, trimMat, true);
    this._addBox(2.4, 0.08, 0.22, -16.65, 4.46, 27.45, trimMat, false);

    // Paredes fechando o poço da escada em relação ao Quarto 1 (piso Y=3.40 ao teto Y=6.60)
    this._addBox(5.1, 3.2, 0.22, -13.0, 5.0, 27.45, intWallMat, true);   // Fechamento Sul (X: -15.5 a -10.5)
    this._addBox(0.22, 3.2, 3.55, -10.5, 5.0, 29.225, intWallMat, true); // Fechamento Leste ao lado da cama (Z: 27.45 a 31.0)

    // Rodapés internos dessas novas paredes no Quarto 1
    this._addBox(5.0, 0.12, 0.04, -13.0, 3.46, 27.32, trimMat, false);
    this._addBox(0.04, 0.12, 3.4, -10.37, 3.46, 29.15, trimMat, false);

    // Forro/Teto do 2º Andar (Y = 6.62) + Vigas de Madeira
    this._addBox(14.1, 0.16, 19.1, -14.0, 6.64, 21.5, ceilingMat, false);
    [14.5, 18.0, 21.5, 25.0, 28.5].forEach((bz) => {
      this._addBox(13.8, 0.18, 0.22, -14.0, 6.48, bz, trimMat, false);
    });

    // Paredes Externas Norte, Sul e Oeste
    this._addBox(14.3, 6.6, 0.30, -14.0, 3.3, 12.0, extWallMat, true);
    this._addBox(14.3, 6.6, 0.30, -14.0, 3.3, 31.0, extWallMat, true);
    this._addBox(0.30, 6.6, 4.8, -21.0, 3.3, 14.4, extWallMat, true);
    this._addBox(0.30, 6.6, 11.8, -21.0, 3.3, 25.1, extWallMat, true);
    this._addBox(0.30, 1.0, 2.4, -21.0, 0.5, 18.0, extWallMat, true);
    // Parede Oeste 2º andar com janela basculante do banheiro em Z = 18.0 (Y: 5.0..6.0)
    this._addBox(0.30, 1.6, 2.4, -21.0, 4.2, 18.0, extWallMat, true);
    this._addBox(0.30, 0.6, 2.4, -21.0, 6.3, 18.0, extWallMat, true);
    this._addBox(0.06, 1.0, 2.4, -21.0, 5.5, 18.0, glassMat, false);
    this._addBox(0.36, 0.08, 2.5, -20.95, 5.0, 18.0, trimMat, false);

    // Parede Leste Térreo (janelas barricadas e porta principal)
    this._addBox(0.30, 3.4, 1.3, -7.0, 1.7, 12.65, extWallMat, true);
    this._addBox(0.30, 0.95, 2.4, -7.0, 0.475, 14.5, extWallMat, true);
    this._addBox(0.30, 1.0, 2.4, -7.0, 2.9, 14.5, extWallMat, true);
    this._addBox(0.30, 3.4, 1.1, -7.0, 1.7, 16.25, extWallMat, true);
    this._addBox(0.30, 0.95, 2.4, -7.0, 0.475, 18.0, extWallMat, true);
    this._addBox(0.30, 1.0, 2.4, -7.0, 2.9, 18.0, extWallMat, true);
    this._addBox(0.30, 3.4, 1.1, -7.0, 1.7, 19.75, extWallMat, true);
    this._addBox(0.30, 0.95, 1.8, -7.0, 2.925, 21.2, extWallMat, true);
    this._addBox(0.30, 3.4, 8.9, -7.0, 1.7, 26.55, extWallMat, true);

    // Parede Leste 2º Andar com 2 janelas voltadas para a rua (Z=15.5 Quarto 2 e Z=22.4 Quarto 1)
    this._addBox(0.30, 3.2, 2.6, -7.0, 5.0, 13.3, extWallMat, true);
    this._addBox(0.30, 1.0, 1.8, -7.0, 3.9, 15.5, extWallMat, true);
    this._addBox(0.30, 0.8, 1.8, -7.0, 6.2, 15.5, extWallMat, true);
    this._addBox(0.30, 3.2, 5.1, -7.0, 5.0, 18.95, extWallMat, true);
    this._addBox(0.30, 1.0, 1.8, -7.0, 3.9, 22.4, extWallMat, true);
    this._addBox(0.30, 0.8, 1.8, -7.0, 6.2, 22.4, extWallMat, true);
    this._addBox(0.30, 3.2, 7.7, -7.0, 5.0, 27.15, extWallMat, true);

    // Esquadrias, peitoris e vidros das janelas do 2º andar
    [15.5, 22.4].forEach((wz) => {
      this._addBox(0.05, 1.4, 1.8, -7.0, 5.1, wz, glassMat, false);
      this._addBox(0.38, 0.07, 1.92, -7.05, 4.4, wz, trimMat, false);
      this._addBox(0.34, 0.07, 1.92, -7.02, 5.8, wz, trimMat, false);
      this._addBox(0.10, 1.4, 0.06, -7.02, 5.1, wz, trimMat, false);
    });

    // Telhado
    const roofWest = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.25, 19.8), roofMat);
    roofWest.position.set(-17.6, 7.3, 21.5);
    roofWest.rotation.z = 0.24;
    this.group.add(roofWest);

    const roofEast = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.25, 19.8), roofMat);
    roofEast.position.set(-10.4, 7.3, 21.5);
    roofEast.rotation.z = -0.24;
    this.group.add(roofEast);

    // Porta Principal Térreo
    const frontDoorMesh = this._addBox(0.14, 2.42, 1.76, -7.0, 1.23, 21.2, trimMat, true);
    const doorCollider = this.colliders[this.colliders.length - 1];
    this.doors.push({
      id: 'spawn_front_door',
      label: 'Forçar Porta da Casa (Pé de Cabra)',
      cost: 0,
      requiresItem: 'crowbar',
      isOpen: false,
      position: new THREE.Vector3(-7.0, 0, 21.2),
      mesh: frontDoorMesh,
      collider: doorCollider,
      unlocksZone: 'RUA_PRINCIPAL',
    });

    // Escada Larga (2.9m)
    const stepMat = new THREE.MeshStandardMaterial({ color: 0x4d311c, roughness: 0.78 });
    for (let i = 0; i < 16; i++) {
      const sx = -11.2 - i * 0.425;
      const sy = (i + 1) * 0.2125;
      this._addBox(0.45, 0.22, 2.9, sx, sy - 0.11, 29.1, stepMat, false);
    }
    this._addBox(6.8, 3.2, 0.22, -14.4, 1.6, 27.45, intWallMat, true);

    // Divisórias 2º Andar (Portas com 1.7m a 1.8m livres para IA aliada)
    this._addBox(0.22, 3.2, 3.2, -15.5, 5.0, 13.6, intWallMat, true);
    this._addBox(0.22, 0.8, 1.8, -15.5, 6.2, 16.1, intWallMat, false);
    this._addBox(0.22, 3.2, 6.6, -15.5, 5.0, 20.3, intWallMat, true);
    this._addBox(0.22, 0.8, 1.8, -15.5, 6.2, 24.5, intWallMat, false);
    this._addBox(0.22, 3.2, 2.0, -15.5, 5.0, 26.4, intWallMat, true);

    this._addBox(8.5, 3.2, 0.22, -11.25, 5.0, 20.5, intWallMat, true);

    // Paredes Azulejadas do Banheiro
    this._addBox(2.2, 3.2, 0.22, -19.9, 5.0, 20.5, bathWallMat, true);
    this._addBox(1.7, 0.8, 0.22, -17.95, 6.2, 20.5, bathWallMat, false);
    this._addBox(1.6, 3.2, 0.22, -16.3, 5.0, 20.5, bathWallMat, true);
    // Revestimento interno azulejado nas outras paredes do banheiro
    this._addBox(0.05, 3.1, 8.3, -20.83, 4.95, 16.3, bathWallMat, false);
    this._addBox(5.3, 3.1, 0.05, -18.2, 4.95, 12.18, bathWallMat, false);
    this._addBox(0.05, 3.1, 8.3, -15.63, 4.95, 16.3, bathWallMat, false);

    // Batentes de madeira nas 3 portas do 2º andar
    [16.1, 24.5].forEach((dz) => {
      this._addBox(0.28, 2.4, 0.08, -15.5, 4.6, dz - 0.88, trimMat, false);
      this._addBox(0.28, 2.4, 0.08, -15.5, 4.6, dz + 0.88, trimMat, false);
      this._addBox(0.28, 0.08, 1.84, -15.5, 5.8, dz, trimMat, false);
    });
    this._addBox(0.08, 2.4, 0.28, -18.78, 4.6, 20.5, trimMat, false);
    this._addBox(0.08, 2.4, 0.28, -17.12, 4.6, 20.5, trimMat, false);
    this._addBox(1.74, 0.08, 0.28, -17.95, 5.8, 20.5, trimMat, false);

    // Rodapés nos quartos
    this._addBox(8.2, 0.12, 0.04, -11.3, 3.46, 20.63, trimMat, false);
    this._addBox(8.2, 0.12, 0.04, -11.3, 3.46, 20.37, trimMat, false);
    this._addBox(8.2, 0.12, 0.04, -11.3, 3.46, 12.17, trimMat, false);
    this._addBox(8.2, 0.12, 0.04, -11.3, 3.46, 30.83, trimMat, false);

    this._buildSecondFloorFurniture(trimMat);
    this._buildGroundFloorFurniture(trimMat);
  }

  _buildSecondFloorFurniture(woodMat) {
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x2b1c10, roughness: 0.65 });
    const mattressMat = new THREE.MeshStandardMaterial({ color: 0xd9d4c7, roughness: 0.88 });
    const quilt1Mat = new THREE.MeshStandardMaterial({
      map: createFabricTexture('#3c5269', '#2b3b4d'),
      roughness: 0.88,
    });
    const quilt2Mat = new THREE.MeshStandardMaterial({
      map: createFabricTexture('#5e4334', '#422e23'),
      roughness: 0.88,
    });
    const rug1Mat = new THREE.MeshStandardMaterial({
      map: createFabricTexture('#6b3a2e', '#8c5848'),
      roughness: 0.95,
    });
    const rug2Mat = new THREE.MeshStandardMaterial({
      map: createFabricTexture('#3f4f47', '#5a6e64'),
      roughness: 0.95,
    });
    const pillowMat = new THREE.MeshStandardMaterial({ color: 0xe6e8ed, roughness: 0.82 });
    const cabinetBackMat = new THREE.MeshStandardMaterial({ color: 0xe3dac9, roughness: 0.75 });
    const porcelainMat = new THREE.MeshStandardMaterial({ color: 0xf0f4f8, roughness: 0.22 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xc8d2dc, roughness: 0.25, metalness: 0.75 });
    const cardboardMat = new THREE.MeshStandardMaterial({ color: 0x8f6d46, roughness: 0.88 });

    // =========================================================
    // 1. QUARTO 1 — SPAWN (X: -15.5 a -7.0, Z: 20.5 a 31.0)
    // =========================================================

    // Guarda-roupa aberto com Glock 19X (posição original preservada)
    const wardGroup = new THREE.Group();
    wardGroup.position.set(-7.52, 3.40, 24.8);
    wardGroup.rotation.y = -Math.PI / 2;
    this.group.add(wardGroup);

    const wBottom = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 0.64), woodMat);
    wBottom.position.set(0, 0.04, 0);
    wardGroup.add(wBottom);

    const wTop = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 0.64), woodMat);
    wTop.position.set(0, 2.20, 0);
    wardGroup.add(wTop);

    const wBack = new THREE.Mesh(new THREE.BoxGeometry(1.52, 2.16, 0.05), cabinetBackMat);
    wBack.position.set(0, 1.12, -0.29);
    wardGroup.add(wBack);

    [-0.75, 0.75].forEach((lx) => {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.16, 0.64), woodMat);
      side.position.set(lx, 1.12, 0);
      wardGroup.add(side);
    });

    const mainShelf = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.04, 0.58), woodMat);
    mainShelf.position.set(0, 1.24, 0);
    wardGroup.add(mainShelf);

    const lowShelf = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.04, 0.58), woodMat);
    lowShelf.position.set(0, 0.58, 0);
    wardGroup.add(lowShelf);

    // Varão + cabides no compartimento superior
    const hangerRod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.46, 8), chromeMat);
    hangerRod.rotation.z = Math.PI / 2;
    hangerRod.position.set(0, 1.98, 0);
    wardGroup.add(hangerRod);

    [-0.45, -0.28, 0.35].forEach((hx, idx) => {
      const shirt = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.52, 0.38),
        new THREE.MeshStandardMaterial({ color: idx === 0 ? 0x3b4d3e : 0x525c68, roughness: 0.9 })
      );
      shirt.position.set(hx, 1.68, 0);
      wardGroup.add(shirt);
    });

    // Roupas dobradas + caixa no topo do guarda-roupa
    const foldedClothes = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.16, 0.36),
      new THREE.MeshStandardMaterial({ color: 0x3b4d3e, roughness: 0.9 })
    );
    foldedClothes.position.set(-0.35, 0.68, 0);
    wardGroup.add(foldedClothes);

    const topBox = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.28, 0.44), cardboardMat);
    topBox.position.set(0.32, 2.38, 0);
    topBox.rotation.y = 0.15;
    wardGroup.add(topBox);

    const leftDoor = new THREE.Mesh(new THREE.BoxGeometry(0.74, 2.12, 0.04), woodMat);
    leftDoor.position.set(-0.92, 1.12, 0.62);
    leftDoor.rotation.y = -1.15;
    wardGroup.add(leftDoor);

    const rightDoor = new THREE.Mesh(new THREE.BoxGeometry(0.74, 2.12, 0.04), woodMat);
    rightDoor.position.set(0.92, 1.12, 0.62);
    rightDoor.rotation.y = 1.15;
    wardGroup.add(rightDoor);

    const lightStrip = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 0.02, 0.06),
      new THREE.MeshBasicMaterial({ color: 0xffe4b5 })
    );
    lightStrip.position.set(0, 2.14, 0.05);
    wardGroup.add(lightStrip);

    const glockMesh = createWorldGlockMesh();
    glockMesh.position.set(-0.04, 1.26, 0.05);
    glockMesh.rotation.y = 0.62;
    wardGroup.add(glockMesh);

    this._addCollider(-7.90, 3.40, 24.0, -7.15, 5.65, 25.6);

    this.lootItems.push({
      id: 'pickup_spawn_glock',
      type: 'weapon',
      weaponId: 'pistol',
      prompt: '[F] Pegar Glock 19X',
      position: new THREE.Vector3(-7.75, 4.66, 24.8),
      mesh: glockMesh,
      collected: false,
    });

    // Cama de Casal Detalhada (encostada na parede Leste, Z = 29.5)
    this._addBox(2.15, 0.24, 1.72, -8.35, 3.58, 29.5, darkWoodMat, true); // Estrado
    this._addBox(0.10, 1.15, 1.80, -7.24, 3.98, 29.5, darkWoodMat, true); // Cabeceira
    this._addBox(2.04, 0.22, 1.64, -8.36, 3.80, 29.5, mattressMat, false); // Colchão
    this._addBox(1.48, 0.24, 1.68, -8.65, 3.82, 29.5, quilt1Mat, false); // Edredom
    this._addBox(0.42, 0.14, 0.64, -7.56, 3.97, 29.08, pillowMat, false); // Travesseiro 1
    this._addBox(0.42, 0.14, 0.64, -7.56, 3.97, 29.92, pillowMat, false); // Travesseiro 2
    // Tapete ao lado da cama (ajustado para não atravessar a parede em X = -10.5)
    this._addBox(0.85, 0.02, 2.0, -9.85, 3.41, 29.3, rug1Mat, false);

    // Criado-mudo + Abajur Quente (X: -7.52, Z: 28.15)
    this._addBox(0.52, 0.56, 0.54, -7.52, 3.68, 28.15, woodMat, true);
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.10, 0.18, 10), chromeMat);
    lampBase.position.set(-7.52, 4.05, 28.15);
    this.group.add(lampBase);
    const lampShade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.18, 0.22, 12),
      new THREE.MeshStandardMaterial({
        color: 0xffe0b2,
        emissive: 0xffb74d,
        emissiveIntensity: 0.85,
        roughness: 0.7,
      })
    );
    lampShade.position.set(-7.52, 4.24, 28.15);
    this.group.add(lampShade);

    const bedroomLight = new THREE.PointLight(0xffc98b, 2.2, 11.5, 1.8);
    bedroomLight.position.set(-7.85, 4.45, 28.15);
    this.group.add(bedroomLight);

    // Luz de teto no corredor/escada para iluminar o 2º andar sem pesar no FPS
    const hallBulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffe8c2 })
    );
    hallBulb.position.set(-16.6, 6.45, 24.5);
    this.group.add(hallBulb);

    const hallLight = new THREE.PointLight(0xffdfb0, 2.0, 13.0, 1.8);
    hallLight.position.set(-16.6, 6.25, 24.5);
    this.group.add(hallLight);

    // Escrivaninha de Evacuação no lado Oeste do Quarto 1 (X: -15.0, Z: 22.0)
    this._addBox(0.68, 0.06, 1.56, -15.0, 4.14, 22.0, woodMat, true); // Tampo
    [21.3, 22.7].forEach((lz) => {
      this._addBox(0.60, 0.72, 0.06, -15.0, 3.76, lz, darkWoodMat, false);
    });
    // Mala aberta revirada + lanterna caída (pista narrativa de fuga)
    this._addBox(0.42, 0.14, 0.62, -15.0, 4.24, 21.75, darkWoodMat, false);
    const suitcaseLid = this._addBox(0.04, 0.36, 0.62, -15.20, 4.42, 21.75, darkWoodMat, false);
    suitcaseLid.rotation.z = -0.25;
    const flashlight = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.24, 8), chromeMat);
    flashlight.rotation.z = Math.PI / 2;
    flashlight.rotation.y = 0.5;
    flashlight.position.set(-14.92, 4.20, 22.35);
    this.group.add(flashlight);

    // Quadro na parede Sul do Quarto 1
    this._addBox(1.15, 0.78, 0.04, -11.4, 5.15, 20.64, darkWoodMat, false);
    this._addBox(0.98, 0.62, 0.05, -11.4, 5.15, 20.65,
      new THREE.MeshStandardMaterial({ color: 0x4b6358, roughness: 0.7 }), false);

    // =========================================================
    // 2. QUARTO 2 (X: -15.5 a -7.0, Z: 12.0 a 20.5)
    // =========================================================

    // Cama de Solteiro Detalhada (Z = 13.4)
    this._addBox(2.05, 0.22, 1.24, -8.3, 3.56, 13.4, darkWoodMat, true);
    this._addBox(0.09, 1.02, 1.30, -7.24, 3.92, 13.4, darkWoodMat, true);
    this._addBox(1.96, 0.20, 1.16, -8.32, 3.76, 13.4, mattressMat, false);
    this._addBox(1.38, 0.22, 1.20, -8.62, 3.78, 13.4, quilt2Mat, false);
    const messyPillow = this._addBox(0.38, 0.13, 0.58, -7.58, 3.92, 13.35, pillowMat, false);
    messyPillow.rotation.y = 0.22;
    this._addBox(1.3, 0.02, 1.8, -10.1, 3.41, 13.6, rug2Mat, false);

    // Mesa Lateral com 4 pernas + Caixa de Munição 9mm (X: -7.7, Z: 17.5)
    this._addBox(0.82, 0.06, 1.56, -7.7, 4.14, 17.5, woodMat, true);
    [[-8.04, 16.8], [-7.36, 16.8], [-8.04, 18.2], [-7.36, 18.2]].forEach(([lx, lz]) => {
      this._addBox(0.06, 0.72, 0.06, lx, 3.76, lz, darkWoodMat, false);
    });

    const ammoBox = this._addBox(0.24, 0.12, 0.18, -7.7, 4.24, 17.5,
      new THREE.MeshStandardMaterial({ color: 0x3f6b3c, roughness: 0.6 }), false);
    this.lootItems.push({
      id: 'pickup_room2_ammo',
      type: 'ammo',
      amount: 34,
      prompt: '[F] Pegar Munição 9mm (+34)',
      position: new THREE.Vector3(-7.7, 4.24, 17.5),
      mesh: ammoBox,
      collected: false,
    });

    // Estante de Livros na parede Oeste do Quarto 2 (X: -15.08, Z: 13.4)
    this._addBox(0.46, 1.85, 1.26, -15.08, 4.32, 13.4, darkWoodMat, true);
    [3.95, 4.45, 4.95].forEach((sy, sIdx) => {
      this._addBox(0.42, 0.04, 1.18, -15.08, sy, 13.4, woodMat, false);
      for (let b = 0; b < 4; b++) {
        const book = this._addBox(
          0.24,
          0.26,
          0.06,
          -15.05,
          sy + 0.15,
          13.0 + b * 0.14 + sIdx * 0.06,
          new THREE.MeshStandardMaterial({ color: (b + sIdx) % 2 === 0 ? 0x6e352c : 0x2f4858, roughness: 0.8 }),
          false
        );
        if (b === 3) book.rotation.x = 0.28;
      }
    });

    // Caixas de mudança no canto NW do Quarto 2
    this._addBox(0.62, 0.48, 0.62, -14.8, 3.64, 19.6, cardboardMat, true);
    const upperBox = this._addBox(0.48, 0.38, 0.48, -14.8, 4.07, 19.6, cardboardMat, false);
    upperBox.rotation.y = 0.35;

    // =========================================================
    // 3. BANHEIRO (X: -21.0 a -15.5, Z: 12.0 a 20.5)
    // =========================================================

    // Gabinete + Bancada de Porcelana + Torneira + Espelho (Z = 15.0)
    this._addBox(0.58, 0.74, 1.32, -20.42, 3.77, 15.0, woodMat, true); // Gabinete
    this._addBox(0.66, 0.10, 1.40, -20.40, 4.19, 15.0, porcelainMat, false); // Tampo
    // Torneira cromada
    this._addBox(0.05, 0.16, 0.05, -20.66, 4.32, 14.85, chromeMat, false);
    this._addBox(0.14, 0.04, 0.04, -20.60, 4.39, 14.85, chromeMat, false);
    // Espelho com moldura acima da pia
    this._addBox(0.05, 0.92, 1.18, -20.78, 5.15, 15.0, darkWoodMat, false);
    this._addBox(0.06, 0.80, 1.06, -20.76, 5.15, 15.0,
      new THREE.MeshStandardMaterial({ color: 0xbfd4e3, roughness: 0.12, metalness: 0.85 }), false);

    // Kit Médico em destaque na bancada da pia
    const medkit = this._addBox(0.28, 0.12, 0.22, -20.35, 4.30, 15.32,
      new THREE.MeshStandardMaterial({ color: 0xd93838, roughness: 0.4 }), false);
    this._addBox(0.14, 0.13, 0.04, -20.35, 4.30, 15.32, porcelainMat, false);
    this._addBox(0.04, 0.13, 0.14, -20.35, 4.30, 15.32, porcelainMat, false);

    this.lootItems.push({
      id: 'pickup_bath_medkit',
      type: 'medkit',
      heal: 60,
      prompt: '[F] Usar Kit Médico (+60 HP)',
      position: new THREE.Vector3(-20.35, 4.30, 15.32),
      mesh: medkit,
      collected: false,
    });

    // Vaso Sanitário Completo (base, assento e caixa acoplada em Z = 17.3)
    this._addBox(0.46, 0.40, 0.44, -20.38, 3.60, 17.3, porcelainMat, true); // Base
    this._addBox(0.52, 0.06, 0.48, -20.36, 3.83, 17.3, porcelainMat, false); // Tampa
    this._addBox(0.22, 0.42, 0.48, -20.66, 4.04, 17.3, porcelainMat, false); // Caixa acoplada

    // Box de Chuveiro com vidro translúcido e chuveiro metálico (Z = 13.0)
    const showerGlassMat = new THREE.MeshStandardMaterial({
      color: 0xa8c8d8,
      roughness: 0.15,
      transparent: true,
      opacity: 0.30,
    });
    this._addBox(1.42, 0.12, 1.42, -20.08, 3.46, 13.0, porcelainMat, false); // Base box
    this._addBox(0.05, 1.95, 1.40, -19.40, 4.48, 13.0, showerGlassMat, true); // Vidro lateral
    this._addBox(0.80, 1.95, 0.05, -20.38, 4.48, 13.68, showerGlassMat, true); // Vidro frontal
    this._addBox(0.22, 0.04, 0.04, -20.68, 5.45, 13.0, chromeMat, false); // Cano chuveiro
    this._addBox(0.08, 0.08, 0.08, -20.56, 5.42, 13.0, chromeMat, false); // Ducha

    // Tapete de banho + Toalheiro na parede Leste do banheiro
    this._addBox(0.65, 0.02, 1.1, -19.2, 3.41, 15.2, rug1Mat, false);
    this._addBox(0.06, 0.04, 0.72, -15.72, 4.65, 15.2, chromeMat, false);
    this._addBox(0.04, 0.56, 0.58, -15.76, 4.38, 15.2, pillowMat, false);
  }

  _buildGroundFloorFurniture(woodMat) {
    const sofaMat = new THREE.MeshStandardMaterial({ color: 0x4a5240, roughness: 0.9 });
    const counterMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.4, metalness: 0.15 });
    const fridgeMat = new THREE.MeshStandardMaterial({ color: 0xc9ced4, roughness: 0.35, metalness: 0.5 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x22262c, roughness: 0.6 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x5a2f2f, roughness: 0.35, metalness: 0.7 });

    // === SALA (X: -14.5 a -7.0) ===
    // Sofá em L contra a parede norte
    this._addBox(2.6, 0.55, 0.9, -9.6, 0.30, 13.0, sofaMat, true);
    this._addBox(0.9, 0.55, 1.8, -10.45, 0.30, 14.3, sofaMat, true);
    this._addBox(2.6, 0.45, 0.25, -9.6, 0.85, 12.7, sofaMat, false); // encosto

    // Mesa de centro + caixa de munição esquecida
    this._addBox(1.1, 0.35, 0.6, -10.2, 0.20, 15.6, woodMat, true);
    const ammoBox2 = this._addBox(0.24, 0.12, 0.18, -10.1, 0.44, 15.55,
      new THREE.MeshStandardMaterial({ color: 0x3f6b3c, roughness: 0.6 }), false);
    this.lootItems.push({
      id: 'pickup_living_ammo',
      type: 'ammo',
      amount: 30,
      prompt: '[F] Pegar Munição 9mm (+30)',
      position: new THREE.Vector3(-10.1, 0.44, 15.55),
      mesh: ammoBox2,
      collected: false,
    });

    // Rack de TV + televisão apagada (pistas de abandono)
    this._addBox(1.6, 0.45, 0.4, -13.6, 0.25, 20.0, woodMat, true);
    this._addBox(1.3, 0.75, 0.06, -13.6, 0.95, 20.0, darkMat, false);

    // Estante tombada (sinal de saque)
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.6, 0.3), woodMat);
    shelf.position.set(-13.9, 0.28, 24.5);
    shelf.rotation.z = Math.PI / 2 - 0.12;
    shelf.rotation.y = 0.4;
    this.group.add(shelf);
    this._addCollider(-14.6, 0, 23.9, -13.2, 0.9, 25.1);

    // === COZINHA (X: -21.0 a -14.5) ===
    // Bancada em L na parede oeste + sul
    this._addBox(0.65, 0.9, 4.2, -20.6, 0.45, 24.6, counterMat, true); // X: -20.9..-20.3, Z: 22.5..26.7
    this._addBox(3.4, 0.9, 0.65, -19.2, 0.45, 30.6, counterMat, true); // X: -20.9..-17.5, Z: 30.3..30.9

    // Fogão (ao lado da bancada sul)
    this._addBox(0.7, 0.92, 0.7, -16.9, 0.46, 30.5, darkMat, true);
    this._addBox(0.55, 0.02, 0.55, -16.9, 0.93, 30.5,
      new THREE.MeshStandardMaterial({ color: 0x3a3f45, roughness: 0.3, metalness: 0.6 }), false);

    // Geladeira no canto noroeste
    this._addBox(0.85, 1.9, 0.8, -20.5, 0.95, 13.2, fridgeMat, true);

    // Pia com louça acumulada
    this._addBox(0.65, 0.9, 1.1, -20.6, 0.45, 21.4, counterMat, true);
    this._addBox(0.5, 0.08, 0.8, -20.6, 0.94, 21.4,
      new THREE.MeshStandardMaterial({ color: 0x6d7680, roughness: 0.25, metalness: 0.7 }), false);

    // PÉ DE CABRA sobre a bancada — ferramenta-chave da casa
    const crowGroup = new THREE.Group();
    crowGroup.position.set(-20.55, 0.96, 24.0);
    crowGroup.rotation.y = 0.5;
    crowGroup.rotation.z = 0.06;
    this.group.add(crowGroup);

    const crowShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.62, 8), metalMat);
    crowShaft.rotation.z = Math.PI / 2;
    crowGroup.add(crowShaft);

    const crowHook = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.013, 8, 10, Math.PI * 0.9), metalMat);
    crowHook.position.set(0.32, 0.01, 0);
    crowHook.rotation.y = Math.PI / 2;
    crowGroup.add(crowHook);

    this.lootItems.push({
      id: 'pickup_crowbar',
      type: 'tool',
      toolId: 'crowbar',
      prompt: '[F] Pegar Pé de Cabra',
      position: new THREE.Vector3(-20.55, 0.96, 24.0),
      mesh: crowGroup,
      collected: false,
    });

    // Mesa de jantar + cadeiras (uma caída — sinal de luta)
    this._addBox(1.4, 0.08, 0.9, -17.5, 0.78, 16.5, woodMat, true);
    [-18.0, -17.0].forEach((lx) => {
      [-16.0, -17.0].forEach((lz) => {
        this._addBox(0.06, 0.74, 0.06, lx, 0.37, lz + 16.5, woodMat, false);
      });
    });
    this._addBox(0.42, 0.45, 0.42, -16.6, 0.24, 15.8, woodMat, true); // cadeira em pé
    const fallenChair = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.45, 0.9), woodMat);
    fallenChair.position.set(-18.6, 0.22, 17.6);
    fallenChair.rotation.z = Math.PI / 2 - 0.15;
    this.group.add(fallenChair);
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

        const armDir = px < 0 ? 1 : -1;
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.06), poleMat);
        arm.position.set(px + armDir * 0.42, 4.55, pz);
        this.group.add(arm);

        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.16), bulbMat);
        lamp.position.set(px + armDir * 0.78, 4.48, pz);
        this.group.add(lamp);

        this._addCollider(px - 0.14, 0, pz - 0.14, px + 0.14, 4.6, pz + 0.14);
      });
    });
  }

  /**
   * Pontos de spawn de zumbis: barricadas da rua + janelas da Casa Spawn
   */
  _buildWindows() {
    const specs = [
      // Beco Norte (fim da rua)
      { id: 'win_north_alley', pos: new THREE.Vector3(0, 0, -41.5), spawnPos: new THREE.Vector3(0, 0, -43.2), rotY: 0, width: 4.8, ownCollider: true },
      // Barricada oeste (entre Casa 2 e Casa 1)
      { id: 'win_west_mid', pos: new THREE.Vector3(-7.2, 0, -11), spawnPos: new THREE.Vector3(-8.8, 0, -11), rotY: Math.PI / 2, width: 2.4, ownCollider: true },
      // Barricadas leste (entre os prédios)
      { id: 'win_east_mid', pos: new THREE.Vector3(7.2, 0, 11), spawnPos: new THREE.Vector3(8.8, 0, 11), rotY: -Math.PI / 2, width: 2.4, ownCollider: true },
      { id: 'win_east_north', pos: new THREE.Vector3(7.2, 0, -11), spawnPos: new THREE.Vector3(8.8, 0, -11), rotY: -Math.PI / 2, width: 2.4, ownCollider: true },
      // Janelas da Casa Spawn — fachada leste (zumbis vêm da calçada)
      { id: 'win_casa_j1', pos: new THREE.Vector3(-7.0, 0, 14.5), spawnPos: new THREE.Vector3(-5.6, 0, 14.5), rotY: -Math.PI / 2, width: 2.4, ownCollider: false },
      { id: 'win_casa_j2', pos: new THREE.Vector3(-7.0, 0, 18.0), spawnPos: new THREE.Vector3(-5.6, 0, 18.0), rotY: -Math.PI / 2, width: 2.4, ownCollider: false },
      // Janela da cozinha (fundo da casa, lado oeste)
      { id: 'win_casa_cozinha', pos: new THREE.Vector3(-21.0, 0, 18.0), spawnPos: new THREE.Vector3(-22.6, 0, 18.0), rotY: Math.PI / 2, width: 2.4, ownCollider: false },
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

      // Collider 'win' nas barricadas soltas (as da casa já foram feitos no _buildSpawnHouse)
      if (s.ownCollider) {
        const half = s.width / 2;
        if (Math.abs(Math.sin(s.rotY)) > 0.5) {
          this._addCollider(s.pos.x - 0.25, 0, s.pos.z - half, s.pos.x + 0.25, 2.8, s.pos.z + half, 'win');
        } else {
          this._addCollider(s.pos.x - half, 0, s.pos.z - 0.25, s.pos.x + half, 2.8, s.pos.z + 0.25, 'win');
        }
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

  getActiveSpawnPoints() {
    return this.windows.map((w) => ({
      pos: w.spawnPos.clone(),
      window: w,
    }));
  }

  /**
   * Abre porta se o jogador tiver o item exigido (ex: 'crowbar' no inventário)
   */
  tryOpenDoor(door, inventory, onOpen) {
    if (door.isOpen) return false;
    if (door.requiresItem && !inventory.has(door.requiresItem)) return false;
    door.isOpen = true;
    if (door.mesh) door.mesh.visible = false;
    if (door.collider) {
      const i = this.colliders.indexOf(door.collider);
      if (i >= 0) this.colliders.splice(i, 1);
    }
    if (door.unlocksZone) this.unlockedZones.add(door.unlocksZone);
    if (onOpen) onOpen();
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
      if (pos.y >= c.max.y || pos.y + 1.6 <= c.min.y) continue;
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

    // 1. Se ainda não entrou, vai até a barricada e quebra as tábuas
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

    const inHouse = (x, zz) => x >= -21.1 && x <= -6.9 && zz >= 11.9 && zz <= 31.1;
    const floorY = this.getFloorHeight(pos);
    const playerFloorY = this.getFloorHeight(playerPos);
    const onStairs = pos.z >= 27.3 && pos.z <= 30.9 && pos.x >= -21.0 && pos.x <= -10.5;

    // Zumbi na rua com jogador dentro da casa: vai até a janela da casa mais próxima e invade
    if (!inHouse(pos.x, pos.z) && inHouse(playerPos.x, playerPos.z)) {
      let best = null, bd = Infinity;
      for (const w of this.windows) {
        if (!w.id.startsWith('win_casa')) continue;
        const d = (pos.x - w.position.x) ** 2 + (pos.z - w.position.z) ** 2;
        if (d < bd) { bd = d; best = w; }
      }
      if (best) { z.spawnWindow = best; z.hasEnteredArena = false; return; }
    }

    // 2. Persegue o jogador (com waypoints de escada quando os andares diferem)
    let tx = playerPos.x, tz = playerPos.z;
    if (inHouse(pos.x, pos.z) && Math.abs(playerFloorY - floorY) > 1.0) {
      if (playerFloorY > floorY) { // subir: base da rampa -> topo
        if (floorY > 0.4 || (onStairs && pos.x > -11.6)) { tx = -18.5; tz = 29.1; }
        else { tx = -11.2; tz = 29.1; }
      } else { // descer: patamar -> base da rampa
        if (onStairs) { tx = -10.5; tz = 29.1; }
        else { tx = -18.5; tz = 29.1; }
      }
    } else if (inHouse(pos.x, pos.z) && !inHouse(playerPos.x, playerPos.z)) {
      // jogador fora da casa: sai pela porta da frente se estiver aberta
      const frontDoor = this.doors.find((d) => d.id === 'spawn_front_door');
      if (frontDoor && frontDoor.isOpen) { tx = -6.2; tz = 21.2; }
    }

    // Desvio ativo: ignora o alvo normal e segue o waypoint lateral
    if (z.detourT > 0) {
      z.detourT -= dt;
      tx = z.detourX; tz = z.detourZ;
    }

    const dir = new THREE.Vector3(tx - pos.x, 0, tz - pos.z);
    const dist = dir.length();
    if (dist > 0.85) {
      dir.normalize();
      pos.addScaledVector(dir, speed * dt);
      z.root.rotation.y = Math.atan2(dir.x, dir.z);
    }
    this.resolveCollisions(pos, 0.38, true);
    z.groundY = this.getFloorHeight(pos);

    // Detector de "preso": longe do jogador e quase sem deslocamento real
    const goalD2 = (playerPos.x - pos.x) ** 2 + (playerPos.z - pos.z) ** 2;
    const moved = Math.hypot(pos.x - (z.stuckLX ?? pos.x), pos.z - (z.stuckLZ ?? pos.z));
    z.stuckLX = pos.x; z.stuckLZ = pos.z;
    if (goalD2 > 1.0 && moved < Math.max(0.005, speed * dt * 0.3)) {
      z.stuckT = (z.stuckT || 0) + dt;
      if (z.stuckT > 0.9) {
        z.stuckT = 0;
        z.detourT = 1.8;
        // alterna o lado a cada travamento pra não ficar oscilando no mesmo canto
        z.detourSide = -(z.detourSide || (Math.random() < 0.5 ? 1 : -1));
        const a = Math.atan2(tz - pos.z, tx - pos.x) + z.detourSide * 2.1;
        z.detourX = pos.x + Math.cos(a) * 2.4;
        z.detourZ = pos.z + Math.sin(a) * 2.4;
      }
    } else {
      z.stuckT = Math.max(0, (z.stuckT || 0) - dt * 0.5);
    }
  }

  update(dt) {
    // Reservado para efeitos futuros (postes piscando, fumaça de bueiro, etc.)
  }
}
