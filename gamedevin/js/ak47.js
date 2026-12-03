import * as THREE from 'three';

// AudioContext compartilhado (criar um por som trava a aba — mesmo bug do map.js)
let _akCtx = null;
function akAudio() {
  if (!_akCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    _akCtx = new AudioCtx();
  }
  if (_akCtx.state === 'suspended') _akCtx.resume();
  return _akCtx;
}

/**
 * Textura procedural de aço oxidado gasto com rebites e marcações russas
 */
function createAKSteelTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#6c747e');
  grad.addColorStop(0.35, '#4e555e');
  grad.addColorStop(0.8, '#3b4148');
  grad.addColorStop(1, '#2b3036');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // Escovado metálico fino
  for (let i = 0; i < 650; i++) {
    const x = (i * 71) % 256;
    const y = (i * 37) % 128;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(20, 24, 28, 0.16)' : 'rgba(185, 198, 214, 0.14)';
    ctx.fillRect(x, y, 5, 1);
  }

  // Rebites do receptor estampado
  const rivets = [
    [28, 42], [52, 42], [28, 98], [116, 46], [116, 94], [218, 46], [218, 94],
  ];
  rivets.forEach(([rx, ry]) => {
    ctx.fillStyle = '#202429';
    ctx.beginPath();
    ctx.arc(rx, ry, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#929eab';
    ctx.beginPath();
    ctx.arc(rx - 0.8, ry - 0.8, 2.0, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = 'rgba(215, 225, 235, 0.42)';
  ctx.font = 'bold 10px monospace';
  ctx.fillText('АВ', 156, 62);
  ctx.fillText('ОД', 156, 88);

  return new THREE.CanvasTexture(canvas);
}

/**
 * Tampa superior do receptor — acabamento fosco envelhecido (poeira, riscos, tinta de calor)
 */
function createAKCoverTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#787868');
  grad.addColorStop(0.45, '#5c5c50');
  grad.addColorStop(1, '#3e3e36');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // poeira/grãos finos
  for (let i = 0; i < 700; i++) {
    const v = 60 + Math.random() * 50;
    ctx.fillStyle = `rgba(${v},${v},${v - 8},${0.10 + Math.random() * 0.14})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 128, 1.6, 1.2);
  }
  // riscos longitudinais claros (desgaste de uso)
  ctx.strokeStyle = 'rgba(190, 192, 178, 0.16)';
  for (let i = 0; i < 22; i++) {
    ctx.lineWidth = Math.random() * 1.1;
    ctx.beginPath();
    const y = Math.random() * 128;
    ctx.moveTo(Math.random() * 90, y);
    ctx.lineTo(110 + Math.random() * 146, y + (Math.random() - 0.5) * 14);
    ctx.stroke();
  }
  // manchas escuras de calor/desgaste
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = 'rgba(30, 30, 24, 0.10)';
    ctx.beginPath();
    ctx.ellipse(Math.random() * 256, Math.random() * 128, 14 + Math.random() * 22, 6 + Math.random() * 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/**
 * Textura de pavê de diamantes (skin "Diamante") — losangos facetados em fileiras
 */
function createAKDiamondTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#565b64';
  ctx.fillRect(0, 0, 256, 256);

  const s = 16; // altura do losango
  for (let ry = -1; ry < 256 / s + 1; ry++) {
    const off = ry % 2 ? s / 2 : 0;
    for (let cx = -1; cx < 256 / s + 1; cx++) {
      const px = cx * s + off + s / 2;
      const py = ry * s + s / 2;
      ctx.fillStyle = '#cfd4dc';
      ctx.beginPath(); ctx.moveTo(px - s / 2, py); ctx.lineTo(px, py - s / 2); ctx.lineTo(px, py); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#aeb4be';
      ctx.beginPath(); ctx.moveTo(px, py - s / 2); ctx.lineTo(px + s / 2, py); ctx.lineTo(px, py); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#83898f';
      ctx.beginPath(); ctx.moveTo(px - s / 2, py); ctx.lineTo(px, py + s / 2); ctx.lineTo(px, py); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6a707a';
      ctx.beginPath(); ctx.moveTo(px + s / 2, py); ctx.lineTo(px, py + s / 2); ctx.lineTo(px, py); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(40, 44, 52, 0.5)';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(px - s / 2, py); ctx.lineTo(px, py - s / 2); ctx.lineTo(px + s / 2, py); ctx.lineTo(px, py + s / 2);
      ctx.closePath(); ctx.stroke();
      if (Math.random() < 0.35) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.fillRect(px - s / 4 + Math.random() * 2, py - s / 4, 1.4, 1.4);
      }
    }
  }
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/**
 * Textura ouro com pontinhos de diamante (corpo da skin "Diamante")
 * — base dourada + gemas facetadas esparsas; 1 canvas, custo zero de geometria
 */
function createAKGoldDiamondTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#cfa54c');
  grad.addColorStop(0.5, '#b8923e');
  grad.addColorStop(1, '#96742c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // riscos finos no metal dourado
  ctx.strokeStyle = 'rgba(240, 220, 160, 0.14)';
  for (let i = 0; i < 30; i++) {
    ctx.lineWidth = Math.random();
    ctx.beginPath();
    const y = Math.random() * 256;
    ctx.moveTo(Math.random() * 80, y);
    ctx.lineTo(120 + Math.random() * 136, y + (Math.random() - 0.5) * 18);
    ctx.stroke();
  }

  // pontinhos de diamante — losangos facetados pequenos e esparsos
  const drawGem = (px, py, s) => {
    ctx.fillStyle = '#dde3ec';
    ctx.beginPath(); ctx.moveTo(px - s / 2, py); ctx.lineTo(px, py - s / 2); ctx.lineTo(px, py); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b8c0cc';
    ctx.beginPath(); ctx.moveTo(px, py - s / 2); ctx.lineTo(px + s / 2, py); ctx.lineTo(px, py); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a929e';
    ctx.beginPath(); ctx.moveTo(px - s / 2, py); ctx.lineTo(px, py + s / 2); ctx.lineTo(px, py); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6e7683';
    ctx.beginPath(); ctx.moveTo(px + s / 2, py); ctx.lineTo(px, py + s / 2); ctx.lineTo(px, py); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillRect(px - 1.2, py - s / 3, 1.4, 1.4);
  };
  for (let ry = 0; ry < 256 / 18; ry++) {
    for (let cx = 0; cx < 256 / 18; cx++) {
      const px = cx * 18 + 9 + (ry % 2 ? 9 : 0) + (Math.random() - 0.5) * 4;
      const py = ry * 18 + 9 + (Math.random() - 0.5) * 4;
      drawGem(px, py, 6 + Math.random() * 2);
    }
  }
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/**
 * Textura de madeira laminada envernizada (guarda-mão e coronha)
 */
function createAKWoodTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#734122';
  ctx.fillRect(0, 0, 256, 128);

  for (let y = 0; y < 128; y += 4) {
    const shade = Math.sin(y * 0.25) * 18;
    ctx.fillStyle = shade > 0 ? 'rgba(162, 96, 50, 0.30)' : 'rgba(46, 22, 10, 0.30)';
    ctx.fillRect(0, y, 256, 2.5);
  }

  ctx.strokeStyle = 'rgba(38, 18, 8, 0.26)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 14; i++) {
    const y0 = 6 + i * 9;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(85, y0 + 5, 170, y0 - 5, 256, y0 + 2);
    ctx.stroke();
  }

  return new THREE.CanvasTexture(canvas);
}

/**
 * Textura do carregador curvo estampado em aço fosco
 */
function createAKMagTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, '#3a4048');
  grad.addColorStop(0.5, '#505863');
  grad.addColorStop(1, '#32373e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  for (let i = 0; i < 300; i++) {
    const x = (i * 53) % 128;
    const y = (i * 29) % 128;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(18, 20, 24, 0.16)' : 'rgba(155, 168, 182, 0.12)';
    ctx.fillRect(x, y, 2, 2);
  }

  return new THREE.CanvasTexture(canvas);
}

/**
 * Textura da régua graduada da alça de mira tangente
 */
function createRearSightScaleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#2d3238';
  ctx.fillRect(0, 0, 64, 128);

  ctx.fillStyle = '#d0dae4';
  for (let y = 12; y < 116; y += 12) {
    ctx.fillRect(10, y, 14, 2);
    ctx.fillRect(40, y, 14, 2);
  }
  ctx.fillRect(30, 8, 4, 112);

  return new THREE.CanvasTexture(canvas);
}

/**
 * Constrói a AK-47 / AKM refinada com corpo esculpido, carregador curvo contínuo
 * e puxada do ferrolho corretamente posicionada no lado direito (+X)
 */
export function createAK47Viewmodel(skin) {
  const gun = new THREE.Group();
  gun.name = 'AK47_RefinedViewmodel';
  const jewelParts = []; // peças cravejadas quando skin === 'diamante'

  const animRoot = new THREE.Group();
  gun.add(animRoot);

  // Materiais calibrados
  const steelMat = new THREE.MeshStandardMaterial({
    map: createAKSteelTexture(),
    color: 0xcbd3dd,
    roughness: 0.38,
    metalness: 0.34,
  });

  const dustCoverMat = new THREE.MeshStandardMaterial({
    map: createAKCoverTexture(),
    roughness: 0.46,
    metalness: 0.38,
  });

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x2a2f36,
    roughness: 0.44,
    metalness: 0.35,
  });

  const chromeBoltMat = new THREE.MeshStandardMaterial({
    color: 0xc2ccd8,
    roughness: 0.24,
    metalness: 0.55,
  });

  const woodMat = new THREE.MeshStandardMaterial({
    map: createAKWoodTexture(),
    roughness: 0.56,
    metalness: 0.05,
  });

  const bakeliteGripMat = new THREE.MeshStandardMaterial({
    color: 0x5c2c18,
    roughness: 0.60,
    metalness: 0.08,
  });

  const magMat = new THREE.MeshStandardMaterial({
    map: createAKMagTexture(),
    roughness: 0.42,
    metalness: 0.34,
  });

  const brassCaseMat = new THREE.MeshStandardMaterial({
    color: 0xe3be5b,
    roughness: 0.26,
    metalness: 0.68,
  });

  const copperTipMat = new THREE.MeshStandardMaterial({
    color: 0xb86234,
    roughness: 0.30,
    metalness: 0.62,
  });

  // ==========================================
  // 1. RECEPTOR & TAMPA SUPERIOR ESCULPIDA (Peça Única Sólida e Chanfrada)
  // ==========================================
  const bodyShape = new THREE.Shape();
  const halfW = 0.0155;
  bodyShape.moveTo(-halfW, 0.000);
  bodyShape.lineTo(halfW, 0.000);
  bodyShape.lineTo(halfW, 0.028);
  // Arco superior contínuo do dust cover (sem degrau entre caixa e cilindro)
  bodyShape.absarc(0, 0.028, halfW, 0, Math.PI, false);
  bodyShape.lineTo(-halfW, 0.000);
  bodyShape.closePath();

  const bodyLen = 0.206;
  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: bodyLen,
    bevelEnabled: true,
    bevelThickness: 0.0024,
    bevelSize: 0.0012,
    bevelSegments: 3,
    curveSegments: 16,
    steps: 1,
  });
  bodyGeo.translate(0, 0, -0.042);

  const receiverMesh = new THREE.Mesh(bodyGeo, [dustCoverMat, steelMat]);
  animRoot.add(receiverMesh);
  jewelParts.push(receiverMesh);

  // Nervura central discreta no topo do dust cover
  const topSpine = new THREE.Mesh(
    new THREE.BoxGeometry(0.0046, 0.0015, 0.174),
    dustCoverMat
  );
  topSpine.position.set(0, 0.0445, 0.060);
  animRoot.add(topSpine);
  jewelParts.push(topSpine);

  // 3 nervuras estampadas RENTES à curva do dust cover (sem parecer arame solto)
  [0.016, 0.064, 0.112].forEach((rz) => {
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(0.0158, 0.0009, 6, 18, Math.PI * 0.92),
      dustCoverMat
    );
    rib.rotation.z = Math.PI * 0.04;
    rib.position.set(0, 0.0284, rz);
    animRoot.add(rib);
    jewelParts.push(rib);
  });

  // Marca estampada oval acima do encaixe do carregador (Magwell Dimple)
  [-1, 1].forEach((side) => {
    const dimple = new THREE.Mesh(
      new THREE.BoxGeometry(0.0012, 0.007, 0.024),
      darkSteelMat
    );
    dimple.position.set(side * 0.0162, 0.010, -0.012);
    animRoot.add(dimple);
  });

  // Receptor inferior estampado (as "paredes" que faltavam — encorpa a arma na visão do jogador)
  const lowerRecv = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.030, 0.192), steelMat);
  lowerRecv.position.set(0, -0.015, 0.058);
  animRoot.add(lowerRecv);
  jewelParts.push(lowerRecv);

  // Rebites do estampado (padrão real: 2 dianteiros do trunnion + 2 traseiros) — leem muito na lateral
  const rivetGeo = new THREE.CylinderGeometry(0.0018, 0.0018, 0.0032, 8);
  [[-0.002, -0.026], [-0.014, -0.026], [-0.002, 0.106], [-0.014, 0.152]].forEach(([ry, rz]) => {
    [-1, 1].forEach((side) => {
      const rv = new THREE.Mesh(rivetGeo, darkSteelMat);
      rv.rotation.z = Math.PI / 2;
      rv.position.set(side * 0.0156, ry, rz);
      animRoot.add(rv);
    });
  });
  // Pino do eixo do martelo/gatilho
  const trigPin = new THREE.Mesh(rivetGeo, darkSteelMat);
  trigPin.rotation.z = Math.PI / 2;
  trigPin.position.set(0.0156, -0.013, 0.066);
  animRoot.add(trigPin);

  // Alavanca de liberação do carregador (paddle na frente do guarda-mato — assinatura AK)
  const magRelease = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.016, 0.030), darkSteelMat);
  magRelease.position.set(0, -0.032, 0.020);
  magRelease.rotation.x = 0.10;
  animRoot.add(magRelease);

  // Botão traseiro da mola recuperadora (encaixado rente na tampa traseira)
  const rearRecoilButton = new THREE.Mesh(
    new THREE.BoxGeometry(0.0085, 0.0085, 0.006),
    darkSteelMat
  );
  rearRecoilButton.position.set(0, 0.0285, 0.1665);
  animRoot.add(rearRecoilButton);

  // Alavanca seletora de tiro rente à lateral direita (+X)
  const selectorLever = new THREE.Mesh(
    new THREE.BoxGeometry(0.0016, 0.0055, 0.062),
    darkSteelMat
  );
  selectorLever.position.set(0.0168, 0.016, 0.088);
  selectorLever.rotation.x = 0.06;
  animRoot.add(selectorLever);

  const selectorPivot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0032, 0.0032, 0.0022, 10),
    darkSteelMat
  );
  selectorPivot.rotation.z = Math.PI / 2;
  selectorPivot.position.set(0.0168, 0.014, 0.116);
  animRoot.add(selectorPivot);

  // ==========================================
  // 2. FERROLHO MÓVEL & ALAVANCA DE MANEJO NA DIREITA (+X)
  // ==========================================
  const ejectionSlot = new THREE.Mesh(
    new THREE.BoxGeometry(0.0025, 0.0115, 0.074),
    new THREE.MeshBasicMaterial({ color: 0x0e1013 })
  );
  ejectionSlot.position.set(0.0154, 0.026, 0.014);
  animRoot.add(ejectionSlot);

  const boltGroup = new THREE.Group();
  boltGroup.position.set(0, 0.026, 0.008);
  animRoot.add(boltGroup);

  // Recuado em X = 0.0148 para deslizar para trás (+Z) por dentro do receptor sem atravessar o aço
  const boltCarrier = new THREE.Mesh(
    new THREE.BoxGeometry(0.0032, 0.010, 0.066),
    chromeBoltMat
  );
  boltCarrier.position.set(0.0148, 0, 0);
  boltGroup.add(boltCarrier);

  // Haste e manopla do ferrolho no lado DIREITO (+X)
  const handleStem = new THREE.Mesh(
    new THREE.BoxGeometry(0.020, 0.005, 0.0075),
    darkSteelMat
  );
  handleStem.position.set(0.024, 0.001, -0.018);
  handleStem.rotation.y = -0.22;
  boltGroup.add(handleStem);

  const handleKnob = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0042, 0.0038, 0.011, 10),
    darkSteelMat
  );
  handleKnob.rotation.z = Math.PI / 2;
  handleKnob.position.set(0.034, 0.002, -0.020);
  boltGroup.add(handleKnob);

  // ==========================================
  // 3. ALÇA DE MIRA TANGENTE ESCULPIDA (Perfil Baixo, Alinhada em Y = 0.056)
  // ==========================================
  const trunnionShape = new THREE.Shape();
  trunnionShape.moveTo(0.036, 0.026);
  trunnionShape.lineTo(0.082, 0.026);
  trunnionShape.lineTo(0.082, 0.042);
  trunnionShape.lineTo(0.046, 0.051);
  trunnionShape.lineTo(0.036, 0.049);
  trunnionShape.closePath();

  const trunnionGeo = new THREE.ExtrudeGeometry(trunnionShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.0012,
    bevelSize: 0.001,
    bevelSegments: 2,
    steps: 1,
  });
  trunnionGeo.translate(0, 0, -0.012);
  const rearSightBase = new THREE.Mesh(trunnionGeo, darkSteelMat);
  rearSightBase.rotation.y = Math.PI / 2;
  animRoot.add(rearSightBase);

  // Régua graduada inclinada
  const rearSightLeaf = new THREE.Mesh(
    new THREE.BoxGeometry(0.014, 0.0032, 0.042),
    new THREE.MeshStandardMaterial({
      map: createRearSightScaleTexture(),
      roughness: 0.38,
      metalness: 0.38,
    })
  );
  rearSightLeaf.position.set(0, 0.051, -0.056);
  rearSightLeaf.rotation.x = 0.14;
  animRoot.add(rearSightLeaf);

  // Cursor da régua (o bloco que desliza sobre a leaf — detalhe que lee de cima)
  const sightSlider = new THREE.Mesh(
    new THREE.BoxGeometry(0.016, 0.006, 0.009),
    darkSteelMat
  );
  sightSlider.position.set(0, 0.0555, -0.052);
  sightSlider.rotation.x = 0.14;
  animRoot.add(sightSlider);

  // Bloco do entalhe em U da alça de mira — vão largo com fundo ABAIXO da linha
  // de mira (y ≈ 0.0535) para o poste frontal ler como "( I )" de qualquer ângulo
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(
      new THREE.BoxGeometry(0.006, 0.016, 0.009),
      darkSteelMat
    );
    ear.position.set(side * 0.0115, 0.058, -0.0335);
    animRoot.add(ear);
  });
  const notchBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.029, 0.004, 0.009),
    darkSteelMat
  );
  notchBase.position.set(0, 0.048, -0.0335);
  animRoot.add(notchBase);

  // ==========================================
  // 4. GUARDA-MÃO DE MADEIRA LAMINADA ESCULPIDO
  // ==========================================
  const handguardShape = new THREE.Shape();
  handguardShape.moveTo(-0.012, -0.002);
  handguardShape.lineTo(0.012, -0.002);
  handguardShape.quadraticCurveTo(0.0185, 0.010, 0.0155, 0.021);
  handguardShape.lineTo(-0.0155, 0.021);
  handguardShape.quadraticCurveTo(-0.0185, 0.010, -0.012, -0.002);
  handguardShape.closePath();

  const lowerHandguardGeo = new THREE.ExtrudeGeometry(handguardShape, {
    depth: 0.142,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.0015,
    bevelSegments: 2,
    steps: 1,
  });
  lowerHandguardGeo.translate(0, 0, -0.224);
  const lowerHandguard = new THREE.Mesh(lowerHandguardGeo, woodMat);
  animRoot.add(lowerHandguard);

  // Guarda-mão superior de madeira — peça cheia sobre o tubo de gases (lê de trás e de lado)
  const upperHandguard = new THREE.Mesh(
    new THREE.BoxGeometry(0.030, 0.019, 0.132),
    woodMat
  );
  upperHandguard.position.set(0, 0.028, -0.152);
  animRoot.add(upperHandguard);
  const upperHGRound = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0145, 0.0145, 0.132, 14),
    woodMat
  );
  upperHGRound.rotation.x = Math.PI / 2;
  upperHGRound.position.set(0, 0.0375, -0.152);
  animRoot.add(upperHGRound);
  // gás escape vents (2 fendas escuras na lateral da madeira)
  [-0.115, -0.145].forEach((vz) => {
    [-1, 1].forEach((side) => {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.0016, 0.007, 0.016), darkSteelMat);
      vent.position.set(side * 0.0154, 0.030, vz);
      animRoot.add(vent);
    });
  });

  // Abraçadeiras metálicas dianteira e traseira
  [-0.082, -0.224].forEach((fz) => {
    const ferrule = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.032, 0.009),
      darkSteelMat
    );
    ferrule.position.set(0, 0.018, fz);
    animRoot.add(ferrule);
  });

  // Tubo de gases + Bloco de tomada de gases inclinado a 45°
  const gasTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0082, 0.0082, 0.072, 12),
    darkSteelMat
  );
  gasTube.rotation.x = Math.PI / 2;
  gasTube.position.set(0, 0.031, -0.258);
  animRoot.add(gasTube);

  const gasBlock = new THREE.Mesh(
    new THREE.BoxGeometry(0.015, 0.023, 0.018),
    darkSteelMat
  );
  gasBlock.position.set(0, 0.024, -0.290);
  gasBlock.rotation.x = -0.35;
  animRoot.add(gasBlock);

  // ==========================================
  // 5. CANO, VARETA DE LIMPEZA, QUEBRA-CHAMAS & MASSA DE MIRA ( | )
  // ==========================================
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0070, 0.0080, 0.225, 12),
    darkSteelMat
  );
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.016, -0.338);
  animRoot.add(barrel);

  const cleaningRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0020, 0.0020, 0.195, 8),
    chromeBoltMat
  );
  cleaningRod.rotation.x = Math.PI / 2;
  cleaningRod.position.set(0, 0.005, -0.322);
  animRoot.add(cleaningRod);

  const muzzleBrake = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0084, 0.0084, 0.028, 12),
    darkSteelMat
  );
  muzzleBrake.rotation.x = Math.PI / 2;
  muzzleBrake.position.set(0, 0.016, -0.456);
  animRoot.add(muzzleBrake);

  const muzzleHole = new THREE.Mesh(
    new THREE.CircleGeometry(0.0052, 10),
    new THREE.MeshBasicMaterial({ color: 0x07080a })
  );
  muzzleHole.rotation.y = Math.PI;
  muzzleHole.position.set(0, 0.016, -0.4705);
  animRoot.add(muzzleHole);

  // Massa de mira circular aberta ( | ) alinhada em y = 0.056
  const frontSightZ = -0.422;
  const frontSightTower = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.032, 0.015),
    darkSteelMat
  );
  frontSightTower.position.set(0, 0.031, frontSightZ);
  animRoot.add(frontSightTower);

  const sightPostMat = new THREE.MeshStandardMaterial({
    color: 0x565e66,
    roughness: 0.45,
    metalness: 0.6,
  });
  const frontSightPin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0022, 0.0026, 0.019, 8),
    sightPostMat
  );
  frontSightPin.position.set(0, 0.0525, frontSightZ);
  animRoot.add(frontSightPin);

  const frontSightHood = new THREE.Mesh(
    new THREE.TorusGeometry(0.0070, 0.0015, 8, 18, Math.PI * 1.45),
    darkSteelMat
  );
  frontSightHood.rotation.z = Math.PI * 0.775;
  frontSightHood.position.set(0, 0.053, frontSightZ);
  animRoot.add(frontSightHood);

  // ==========================================
  // 6. CORONHA DE MADEIRA & EMPUNHADURA
  // ==========================================
  const stockNeck = new THREE.Mesh(
    new THREE.BoxGeometry(0.032, 0.046, 0.150),
    woodMat
  );
  stockNeck.position.set(0, 0.0, 0.236);
  stockNeck.rotation.x = -0.14;
  animRoot.add(stockNeck);
  jewelParts.push(stockNeck);

  // Soleira metálica da coronha + fenda de bandoleira na lateral esquerda
  const buttPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.033, 0.052, 0.007),
    darkSteelMat
  );
  buttPlate.position.set(0, -0.0085, 0.312);
  buttPlate.rotation.x = -0.14;
  animRoot.add(buttPlate);
  const slingSlot = new THREE.Mesh(
    new THREE.BoxGeometry(0.006, 0.017, 0.024),
    darkSteelMat
  );
  slingSlot.position.set(-0.017, 0.010, 0.196);
  animRoot.add(slingSlot);

  const pistolGrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.027, 0.088, 0.040),
    bakeliteGripMat
  );
  pistolGrip.position.set(0, -0.044, 0.118);
  pistolGrip.rotation.x = -0.32;
  animRoot.add(pistolGrip);
  jewelParts.push(pistolGrip);

  // Guarda-mato aberto + gatilho visível (arco real em vez de caixa)
  const triggerGuard = new THREE.Mesh(
    new THREE.TorusGeometry(0.0135, 0.0026, 6, 14, Math.PI * 0.9),
    darkSteelMat
  );
  triggerGuard.rotation.set(0, Math.PI / 2, Math.PI * 0.05);
  triggerGuard.position.set(0, -0.034, 0.072);
  animRoot.add(triggerGuard);

  const triggerShoe = new THREE.Mesh(
    new THREE.BoxGeometry(0.004, 0.020, 0.006),
    darkSteelMat
  );
  triggerShoe.position.set(0, -0.038, 0.068);
  triggerShoe.rotation.x = 0.18;
  animRoot.add(triggerShoe);

  // ==========================================
  // 7. CARREGADOR CURVO CONTÍNUO (BANANA MAG REAL + BALAS 3D 7.62MM)
  // ==========================================
  const magGroup = new THREE.Group();
  magGroup.name = 'AK47_CurvedMagazine';
  magGroup.position.set(0, 0.002, -0.012);
  animRoot.add(magGroup);

  // Corpo único curvo em ExtrudeGeometry (zero degraus de caixas!)
  const magShape = new THREE.Shape();
  magShape.moveTo(-0.027, 0.012);
  magShape.lineTo(0.027, 0.012);
  // Curva frontal contínua
  magShape.bezierCurveTo(0.032, -0.055, 0.048, -0.122, 0.074, -0.178);
  // Base inferior
  magShape.lineTo(0.024, -0.194);
  // Curva traseira contínua
  magShape.bezierCurveTo(0.002, -0.132, -0.016, -0.062, -0.027, 0.012);
  magShape.closePath();

  const magThickness = 0.022;
  const magGeo = new THREE.ExtrudeGeometry(magShape, {
    depth: magThickness,
    bevelEnabled: true,
    bevelThickness: 0.0014,
    bevelSize: 0.001,
    bevelSegments: 2,
    curveSegments: 18,
    steps: 1,
  });
  magGeo.translate(0, 0, -magThickness * 0.5);

  const magBodyMesh = new THREE.Mesh(magGeo, magMat);
  magBodyMesh.rotation.y = Math.PI / 2;
  magGroup.add(magBodyMesh);

  // Painel estampado lateral em relevo (Stamped Waffle Ribbing)
  const sideRibShape = new THREE.Shape();
  sideRibShape.moveTo(-0.016, -0.018);
  sideRibShape.lineTo(0.016, -0.018);
  sideRibShape.bezierCurveTo(0.022, -0.068, 0.036, -0.118, 0.056, -0.162);
  sideRibShape.lineTo(0.030, -0.170);
  sideRibShape.bezierCurveTo(0.012, -0.122, -0.004, -0.070, -0.016, -0.018);
  sideRibShape.closePath();

  const sideRibGeo = new THREE.ExtrudeGeometry(sideRibShape, {
    depth: 0.0252,
    bevelEnabled: false,
    curveSegments: 14,
  });
  sideRibGeo.translate(0, 0, -0.0126);
  const sideRibMesh = new THREE.Mesh(sideRibGeo, darkSteelMat);
  sideRibMesh.rotation.y = Math.PI / 2;
  magGroup.add(sideRibMesh);

  // Soleira metálica chanfrada no fundo do carregador
  const magFloorplate = new THREE.Mesh(
    new THREE.BoxGeometry(0.026, 0.007, 0.056),
    darkSteelMat
  );
  magFloorplate.position.set(0, -0.187, -0.049);
  magFloorplate.rotation.x = -0.31;
  magGroup.add(magFloorplate);

  // Trava traseira de engate do carregador (Magazine Catch Lug)
  const rearLug = new THREE.Mesh(
    new THREE.BoxGeometry(0.014, 0.008, 0.010),
    darkSteelMat
  );
  rearLug.position.set(0, -0.014, 0.026);
  magGroup.add(rearLug);

  // 2 Cartuchos 3D 7.62x39mm (estojo de latão + ogiva de cobre) visíveis no topo do pente!
  [-0.0045, 0.0045].forEach((cx, idx) => {
    const roundGroup = new THREE.Group();
    roundGroup.position.set(cx, 0.012 - idx * 0.0018, 0.002);

    const casing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0038, 0.0042, 0.034, 10),
      brassCaseMat
    );
    casing.rotation.x = Math.PI / 2;
    casing.position.z = 0.006;
    roundGroup.add(casing);

    const bulletTip = new THREE.Mesh(
      new THREE.ConeGeometry(0.0036, 0.016, 10),
      copperTipMat
    );
    bulletTip.rotation.x = -Math.PI / 2;
    bulletTip.position.z = -0.019;
    roundGroup.add(bulletTip);

    magGroup.add(roundGroup);
  });

  // ==========================================
  // 8. CLARÃO DE DISPARO (MUZZLE FLASH)
  // ==========================================
  const muzzleFlashGroup = new THREE.Group();
  muzzleFlashGroup.position.set(0, 0.016, -0.478);
  muzzleFlashGroup.visible = false;
  animRoot.add(muzzleFlashGroup);

  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xffc857,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  for (let i = 0; i < 3; i++) {
    const fin = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.026), flashMat);
    fin.rotation.y = Math.PI / 2;
    fin.rotation.x = (i * Math.PI) / 3;
    fin.position.z = -0.035;
    muzzleFlashGroup.add(fin);
  }

  // ==========================================
  // 9. ANIMAÇÕES COMPLETAS (ALCANÇAR -> PUXAR PARA TRÁS (+Z) -> SOLTAR)
  // ==========================================
  const _tmpVec = new THREE.Vector3();
  const state = {
    boltOffset: 0, // Sempre >= 0 (+Z = PARA TRÁS, em direção à coronha)
    flashTimer: 0,
    isEquipping: false,
    equipTime: 0,
    equipDuration: 0.86,
    isReloading: false,
    reloadTime: 0,
    reloadDuration: 2.25,
    onReloadComplete: null,
    reloadAmmoApplied: false,
    spentEjected: false,
    leftHandAnchor: new THREE.Vector3(-0.020, -0.004, -0.165),
  };
  let spentMagGroup = null;
  const spentMagVel = new THREE.Vector3();
  const spentMagAngVel = new THREE.Vector3();

  function clearSpentMag() {
    if (!spentMagGroup) return;
    if (spentMagGroup.parent) spentMagGroup.parent.remove(spentMagGroup);
    spentMagGroup = null;
  }

  /**
   * Converte uma coordenada local de animRoot (ex: alavanca do ferrolho na direita +X)
   * para o espaço do weaponHolder, garantindo que a mão sempre encoste na peça real
   */
  function syncHandToAnimRootPoint(lx, ly, lz) {
    _tmpVec.set(lx, ly, lz);
    _tmpVec.applyEuler(animRoot.rotation);
    _tmpVec.add(animRoot.position);
    state.leftHandAnchor.copy(_tmpVec);
  }

  /**
   * Curva realista de puxada de ferrolho (0 -> 1):
   * 0.00..0.25: Mão encosta na alavanca fechada (0)
   * 0.25..0.72: Puxa PARA TRÁS até o curso máximo (1.0)
   * 0.72..1.00: Solta a alavanca e a mola fecha rápido (0)
   */
  function getBoltPullCurve(k) {
    if (k < 0.25) return 0;
    if (k < 0.72) {
      const p = (k - 0.25) / 0.47;
      return 1 - Math.pow(1 - p, 2); // Puxa firme para trás
    }
    const r = (k - 0.72) / 0.28;
    return Math.max(0, 1 - r * r * 2.2); // Mola bate de volta para frente
  }

  gun.triggerEquip = function () {
    state.isReloading = false;
    clearSpentMag();
    state.isEquipping = true;
    state.equipTime = 0;
    playAK47EquipSound();
  };

  gun.triggerReload = function (onCompleteCallback) {
    if (state.isReloading) return;
    clearSpentMag();
    state.isEquipping = false;
    state.isReloading = true;
    state.reloadTime = 0;
    state.reloadAmmoApplied = false;
    state.spentEjected = false;
    state.onReloadComplete = onCompleteCallback || null;
    spentMagGroup = magGroup.clone(true);
    spentMagGroup.position.copy(magGroup.position);
    spentMagGroup.rotation.copy(magGroup.rotation);
    spentMagGroup.scale.copy(magGroup.scale);
    animRoot.add(spentMagGroup);
    magGroup.position.set(0, -0.32, 0.055);
    magGroup.rotation.set(-0.55, 0, 0);
    playAK47ReloadSound();
  };

  gun.triggerFire = function () {
    state.boltOffset = 0.056; // Recua +0.056m para trás (+Z) a cada tiro
    state.flashTimer = 0.045;
    muzzleFlashGroup.visible = true;
    muzzleFlashGroup.rotation.z = Math.random() * Math.PI * 2;
  };

  gun.getLeftHandOffset = function () {
    return state.leftHandAnchor;
  };

  gun.updateAnimation = function (dt, isAiming = false) {
    const clampedDt = Math.min(dt, 0.05);

    if (state.flashTimer > 0) {
      state.flashTimer -= clampedDt;
      if (state.flashTimer <= 0) muzzleFlashGroup.visible = false;
    }

    let targetPosX = 0;
    let targetPosY = 0;
    let targetPosZ = 0;
    let targetRotX = 0;
    let targetRotY = 0;
    let targetRotZ = 0;
    let targetBolt = 0;
    let customHandMode = null; // 'BOLT_RIGHT' | 'MAGAZINE' | null

    // 1. ANIMAÇÃO DE SAQUE: gira o lado direito para cima e puxa o ferrolho PARA TRÁS (+Z)
    if (state.isEquipping) {
      state.equipTime += clampedDt;
      const t = Math.min(1, state.equipTime / state.equipDuration);

      if (t < 0.28) {
        const k = t / 0.28;
        const ease = 1 - Math.pow(1 - k, 3);
        targetPosY = THREE.MathUtils.lerp(-0.15, 0.018, ease);
        targetPosX = THREE.MathUtils.lerp(0.05, -0.025, ease);
        targetRotX = THREE.MathUtils.lerp(-0.50, 0.24, ease);
        targetRotY = THREE.MathUtils.lerp(-0.30, 0.24, ease);
        targetRotZ = THREE.MathUtils.lerp(-0.30, 0.72, ease);
      } else if (t < 0.76) {
        const k = (t - 0.28) / 0.48;
        targetPosY = 0.018;
        targetPosX = -0.025;
        targetRotX = 0.24;
        targetRotY = 0.24;
        targetRotZ = 0.72;
        targetBolt = getBoltPullCurve(k) * 0.058; // +Z = PARA TRÁS
        customHandMode = 'BOLT_RIGHT';
      } else {
        const k = (t - 0.76) / 0.24;
        const ease = k * k * (3 - 2 * k);
        targetPosY = THREE.MathUtils.lerp(0.018, 0, ease);
        targetPosX = THREE.MathUtils.lerp(-0.025, 0, ease);
        targetRotX = THREE.MathUtils.lerp(0.24, 0, ease);
        targetRotY = THREE.MathUtils.lerp(0.24, 0, ease);
        targetRotZ = THREE.MathUtils.lerp(0.72, 0, ease);
      }

      if (t >= 1) state.isEquipping = false;
    }

    // 2. ANIMAÇÃO DE RECARGA COMPLETA
    if (state.isReloading) {
      state.reloadTime += clampedDt;
      const t = Math.min(1, state.reloadTime / state.reloadDuration);

      if (t < 0.60) {
        const tilt = t < 0.14 ? t / 0.14 : 1.0;
        const ease = tilt * tilt * (3 - 2 * tilt);
        targetPosX = 0.035 * ease;
        targetPosY = 0.024 * ease;
        targetPosZ = -0.022 * ease;
        targetRotX = 0.44 * ease;
        targetRotY = -0.28 * ease;
        targetRotZ = -0.38 * ease;
        customHandMode = 'MAGAZINE';
      } else if (t < 0.90) {
        const blend = Math.min(1, (t - 0.60) / 0.08);
        const s = blend * blend * (3 - 2 * blend);
        targetPosX = THREE.MathUtils.lerp(0.035, -0.028, s);
        targetPosY = THREE.MathUtils.lerp(0.024, 0.020, s);
        targetPosZ = THREE.MathUtils.lerp(-0.022, -0.010, s);
        targetRotX = THREE.MathUtils.lerp(0.44, 0.22, s);
        targetRotY = THREE.MathUtils.lerp(-0.28, 0.25, s);
        targetRotZ = THREE.MathUtils.lerp(-0.38, 0.74, s);

        const rackT = (t - 0.60) / 0.30;
        targetBolt = getBoltPullCurve(rackT) * 0.058; // +Z = PARA TRÁS
        customHandMode = 'BOLT_RIGHT';
      } else {
        const k = (t - 0.90) / 0.10;
        const ease = k * k * (3 - 2 * k);
        targetPosX = THREE.MathUtils.lerp(-0.028, 0, ease);
        targetPosY = THREE.MathUtils.lerp(0.020, 0, ease);
        targetPosZ = THREE.MathUtils.lerp(-0.010, 0, ease);
        targetRotX = THREE.MathUtils.lerp(0.22, 0, ease);
        targetRotY = THREE.MathUtils.lerp(0.25, 0, ease);
        targetRotZ = THREE.MathUtils.lerp(0.74, 0, ease);
      }

      if (t < 0.10) {
        magGroup.position.set(0, -0.32, 0.055);
        magGroup.rotation.set(-0.55, 0, 0);
      } else if (t < 0.22) {
        const k = (t - 0.10) / 0.12;
        const ease = 1 - Math.pow(1 - k, 2.2);
        magGroup.position.set(0, THREE.MathUtils.lerp(-0.32, -0.05, ease), THREE.MathUtils.lerp(0.055, 0.018, ease));
        magGroup.rotation.set(-0.55, 0, 0);
      } else if (t < 0.55) {
        if (!state.spentEjected && spentMagGroup) {
          state.spentEjected = true;
          spentMagVel.set(0.38, -0.55, -0.95);
          spentMagAngVel.set(-9.0, 2.5, 5.5);
        }
        const k = (t - 0.22) / 0.33;
        if (k < 0.45) {
          const p = k / 0.45;
          const ease = p * p * (3 - 2 * p);
          magGroup.position.set(0, THREE.MathUtils.lerp(-0.05, -0.006, ease), THREE.MathUtils.lerp(0.018, -0.006, ease));
          magGroup.rotation.set(THREE.MathUtils.lerp(-0.55, -0.32, ease), 0, 0);
        } else {
          const p = (k - 0.45) / 0.55;
          const ease = 1 - Math.pow(1 - p, 2.6);
          const tap = p > 0.85 ? Math.sin(((p - 0.85) / 0.15) * Math.PI) * 0.006 : 0;
          magGroup.position.set(0, THREE.MathUtils.lerp(-0.006, 0.002, ease) + tap, THREE.MathUtils.lerp(-0.006, -0.012, ease));
          magGroup.rotation.set(-0.32 * (1 - ease), 0, 0);
        }
      } else {
        const tap = t < 0.60 ? Math.sin(((t - 0.55) / 0.05) * Math.PI) * 0.006 : 0;
        magGroup.rotation.set(0, 0, 0);
        magGroup.position.set(0, 0.002 + tap, -0.012);
        if (!state.reloadAmmoApplied) {
          state.reloadAmmoApplied = true;
          if (state.onReloadComplete) state.onReloadComplete();
        }
      }

      if (state.spentEjected && spentMagGroup) {
        spentMagGroup.position.addScaledVector(spentMagVel, clampedDt);
        spentMagVel.y -= 6.0 * clampedDt;
        spentMagGroup.rotation.x += spentMagAngVel.x * clampedDt;
        spentMagGroup.rotation.y += spentMagAngVel.y * clampedDt;
        spentMagGroup.rotation.z += spentMagAngVel.z * clampedDt;
        if (spentMagGroup.position.y < -1.4) clearSpentMag();
      }

      if (t >= 1) {
        state.isReloading = false;
        clearSpentMag();
        magGroup.rotation.set(0, 0, 0);
        magGroup.position.set(0, 0.002, -0.012);
      }
    }

    if (isAiming && !state.isReloading && !state.isEquipping) {
      targetPosX = targetPosY = targetPosZ = 0;
      targetRotX = targetRotY = targetRotZ = 0;
    }

    const lerpSpeed = state.isReloading || state.isEquipping ? 18 : 14;
    animRoot.position.x = THREE.MathUtils.lerp(animRoot.position.x, targetPosX, clampedDt * lerpSpeed);
    animRoot.position.y = THREE.MathUtils.lerp(animRoot.position.y, targetPosY, clampedDt * lerpSpeed);
    animRoot.position.z = THREE.MathUtils.lerp(animRoot.position.z, targetPosZ, clampedDt * lerpSpeed);

    animRoot.rotation.x = THREE.MathUtils.lerp(animRoot.rotation.x, targetRotX, clampedDt * lerpSpeed);
    animRoot.rotation.y = THREE.MathUtils.lerp(animRoot.rotation.y, targetRotY, clampedDt * lerpSpeed);
    animRoot.rotation.z = THREE.MathUtils.lerp(animRoot.rotation.z, targetRotZ, clampedDt * lerpSpeed);

    // Soma +boltOffset no eixo Z (0.008 -> 0.066 = PARA TRÁS em direção à coronha)
    state.boltOffset = THREE.MathUtils.lerp(state.boltOffset, targetBolt, Math.min(1, clampedDt * 38));
    boltGroup.position.z = 0.008 + state.boltOffset;

    if (customHandMode === 'BOLT_RIGHT') {
      // Mão começa em z = -0.012 e recua até z = +0.046 (PARA TRÁS junto com a manopla)
      syncHandToAnimRootPoint(0.034, 0.028, -0.012 + state.boltOffset);
    } else if (customHandMode === 'MAGAZINE') {
      syncHandToAnimRootPoint(-0.018, magGroup.position.y - 0.115, magGroup.position.z - 0.032);
    } else {
      syncHandToAnimRootPoint(-0.020, -0.004, -0.165);
    }
  };

  if (skin === 'diamante') {
    const diamondMat = new THREE.MeshStandardMaterial({
      map: createAKGoldDiamondTexture(),
      roughness: 0.24,
      metalness: 0.6,
    });
    jewelParts.forEach((m) => {
      m.material = Array.isArray(m.material) ? m.material.map(() => diamondMat) : diamondMat;
    });
    // dourado em todo o resto — cano, gas, miras, guarda-mão, coronha, pente, ferrolho
    const jewelSet = new Set(jewelParts);
    const goldMat = new THREE.MeshStandardMaterial({
      map: createAKSteelTexture(),
      color: 0xdbb054,
      roughness: 0.3,
      metalness: 0.8,
    });
    animRoot.traverse((n) => {
      if (!n.isMesh || jewelSet.has(n)) return;
      const mats = Array.isArray(n.material) ? n.material : [n.material];
      if (mats.some((m) => m && m.isMeshBasicMaterial)) return; // flash de boca
      n.material = goldMat;
    });
  }

  return gun;
}

export const AK47_CONFIG = {
  name: 'AK-47',
  category: 'ASSAULT_RIFLE',
  fireMode: 'AUTO',
  automatic: true,
  damage: 42,
  headshotMultiplier: 2.3,
  fireRateMs: 100,
  magSize: 30,
  reserveAmmo: 180,
  reloadTimeMs: 2200,

  hipPosition: new THREE.Vector3(0.10, -0.115, -0.27),
  hipRotation: new THREE.Euler(0.012, -0.07, 0.12),

  adsPosition: new THREE.Vector3(0.0, -0.062, -0.375),
  adsRotation: new THREE.Euler(0.0, 0.0, 0.0),

  inspectPosition: new THREE.Vector3(0.04, -0.04, -0.24),
  inspectRotation: new THREE.Euler(0.32, 0.56, 0.72),

  leftHandOffset: new THREE.Vector3(-0.020, -0.004, -0.165),
  rightHandOffset: new THREE.Vector3(0.012, -0.044, 0.118),
};

export function playAK47Shot() {
  const ctx = akAudio();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(155, now);
  osc.frequency.exponentialRampToValueAtTime(34, now + 0.11);

  oscGain.gain.setValueAtTime(0.30, now);
  oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

  osc.connect(oscGain);
  oscGain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.12);

  const bufSize = Math.floor(ctx.sampleRate * 0.12);
  const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.24));
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1450, now);
  filter.Q.value = 0.9;

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.32, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(ctx.destination);
  noise.start(now);
}

export function playAK47EquipSound() {
  const ctx = akAudio();
  if (!ctx) return;
  const now = ctx.currentTime;

  [0.28, 0.44].forEach((delay, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(idx === 0 ? 780 : 1050, now + delay);
    osc.frequency.exponentialRampToValueAtTime(240, now + delay + 0.055);
    gain.gain.setValueAtTime(0.08, now + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + delay);
    osc.stop(now + delay + 0.065);
  });
}

export function playAK47ReloadSound() {
  const ctx = akAudio();
  if (!ctx) return;
  const now = ctx.currentTime;

  const cues = [
    { t: 0.35, f1: 620, f2: 190 },
    { t: 1.38, f1: 920, f2: 280 },
    { t: 1.62, f1: 820, f2: 250 },
    { t: 1.78, f1: 1120, f2: 310 },
  ];

  cues.forEach((c) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(c.f1, now + c.t);
    osc.frequency.exponentialRampToValueAtTime(c.f2, now + c.t + 0.06);
    gain.gain.setValueAtTime(0.11, now + c.t);
    gain.gain.exponentialRampToValueAtTime(0.001, now + c.t + 0.065);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + c.t);
    osc.stop(now + c.t + 0.07);
  });
}
