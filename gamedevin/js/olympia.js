import * as THREE from 'three';

function getAudioCtx() {
  if (typeof window === 'undefined') return null;
  if (!window.__olympiaAudioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) window.__olympiaAudioCtx = new Ctx();
  }
  const ctx = window.__olympiaAudioCtx;
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function playMetalClick(delay = 0, freq = 950, duration = 0.055, gainVal = 0.14) {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.35, t + duration);
  gain.gain.setValueAtTime(gainVal, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration);
}

function playWoodSlide(delay = 0, duration = 0.11) {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const bufferSize = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(620, t);
  filter.Q.value = 2.4;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.16, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(t);
}

function playOlympiaEquipSound() {
  playMetalClick(0.04, 520, 0.07, 0.10);
  playWoodSlide(0.24, 0.10);
  playMetalClick(0.36, 1280, 0.08, 0.22); // Estalo seco fechando o cano
  playMetalClick(0.39, 410, 0.09, 0.18);
}

function playOlympiaForendSound() {
  playWoodSlide(0.02, 0.08);
  playMetalClick(0.05, 840, 0.05, 0.14);
  playWoodSlide(0.11, 0.07);
}

function playOlympiaReloadSound() {
  playMetalClick(0.12, 1100, 0.06, 0.16); // Destrava alavanca
  playMetalClick(0.22, 480, 0.09, 0.15);  // Abre cano + ejeta estojos
  playWoodSlide(0.76, 0.09);              // Insere 1º balote
  playMetalClick(0.84, 920, 0.05, 0.13);
  playWoodSlide(1.36, 0.09);              // Insere 2º balote
  playMetalClick(1.44, 960, 0.05, 0.13);
  playMetalClick(1.94, 1320, 0.08, 0.24); // Golpe fechando a culatra
  playMetalClick(1.97, 390, 0.10, 0.20);
}

function createOlympiaWoodTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#5c2f16';
  ctx.fillRect(0, 0, 256, 128);

  for (let y = 0; y < 128; y += 3) {
    const wave = Math.sin(y * 0.22) * 16;
    ctx.fillStyle = wave > 0 ? 'rgba(138, 74, 36, 0.34)' : 'rgba(34, 14, 6, 0.34)';
    ctx.fillRect(0, y, 256, 2);
  }

  ctx.strokeStyle = 'rgba(28, 12, 5, 0.32)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 16; i++) {
    const y0 = 4 + i * 8;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(80, y0 + 6, 175, y0 - 6, 256, y0 + 2);
    ctx.stroke();
  }

  return new THREE.CanvasTexture(canvas);
}

function createBluedBarrelTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#3a414a');
  grad.addColorStop(0.3, '#23282e');
  grad.addColorStop(0.7, '#181c21');
  grad.addColorStop(1, '#2c323a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  for (let i = 0; i < 700; i++) {
    const x = (i * 61) % 256;
    const y = (i * 31) % 128;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.18)';
    ctx.fillRect(x, y, 8, 1);
  }

  return new THREE.CanvasTexture(canvas);
}

function createReceiverEngravingTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#7d8691');
  grad.addColorStop(0.5, '#5b636d');
  grad.addColorStop(1, '#41474f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // Moldura gravada estilo Cold War Olympia
  ctx.strokeStyle = 'rgba(26, 30, 35, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 16, 228, 96);
  ctx.strokeStyle = 'rgba(215, 225, 236, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(18, 20, 220, 88);

  // Arabescos geométricos simples na lateral da báscula
  ctx.strokeStyle = 'rgba(30, 34, 40, 0.45)';
  for (let x = 36; x <= 212; x += 28) {
    ctx.beginPath();
    ctx.arc(x, 64, 10, 0, Math.PI * 2);
    ctx.stroke();
  }

  return new THREE.CanvasTexture(canvas);
}

function create12GaugeShellMesh() {
  const shell = new THREE.Group();

  const redHullMat = new THREE.MeshStandardMaterial({
    color: 0xc41e24,
    roughness: 0.38,
    metalness: 0.08,
  });
  const brassHeadMat = new THREE.MeshStandardMaterial({
    color: 0xe0b952,
    roughness: 0.25,
    metalness: 0.78,
  });
  const primerMat = new THREE.MeshStandardMaterial({
    color: 0xd0d7de,
    roughness: 0.22,
    metalness: 0.85,
  });

  // Corpo plástico vermelho (0.044m)
  const hull = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0086, 0.0086, 0.044, 14),
    redHullMat
  );
  hull.rotation.x = Math.PI / 2;
  hull.position.z = -0.014;
  shell.add(hull);

  // Base de latão dourado (0.016m)
  const brass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0089, 0.0089, 0.016, 14),
    brassHeadMat
  );
  brass.rotation.x = Math.PI / 2;
  brass.position.z = 0.016;
  shell.add(brass);

  // Aro extrator traseiro (rim)
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0097, 0.0097, 0.0024, 14),
    brassHeadMat
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.z = 0.024;
  shell.add(rim);

  // Espoleta prateada no centro da base
  const primer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0026, 0.0026, 0.001, 10),
    primerMat
  );
  primer.rotation.x = Math.PI / 2;
  primer.position.z = 0.0253;
  shell.add(primer);

  return shell;
}

/**
 * Decalque "HANGMAN" (skin) — laranja com lettering preto estêncil nos dois lados
 */
function createHangmanDecalTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e0720e';
  ctx.fillRect(0, 0, 256, 64);
  // desgaste leve
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(60,40,20,${0.05 + Math.random() * 0.1})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 64, 2, 1.4);
  }
  // logo losango antes do nome
  ctx.fillStyle = '#181410';
  ctx.save();
  ctx.translate(20, 32);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-9, -9, 18, 18);
  ctx.restore();
  ctx.font = '900 italic 34px Arial Black, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#181410';
  ctx.fillText('HANGMAN', 140, 34);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createOlympiaViewmodel(skin) {
  const gun = new THREE.Group();
  gun.name = 'Olympia_OverUnder_Viewmodel';

  const animRoot = new THREE.Group();
  gun.add(animRoot);

  const woodMat = new THREE.MeshStandardMaterial({
    map: createOlympiaWoodTexture(),
    roughness: 0.52,
    metalness: 0.06,
  });

  const darkWoodMat = new THREE.MeshStandardMaterial({
    map: createOlympiaWoodTexture(),
    color: 0x8f6b54,
    roughness: 0.62,
    metalness: 0.05,
  });

  const barrelMat = new THREE.MeshStandardMaterial({
    map: createBluedBarrelTexture(),
    roughness: 0.30,
    metalness: 0.62,
  });

  const receiverMat = new THREE.MeshStandardMaterial({
    map: createReceiverEngravingTexture(),
    roughness: 0.34,
    metalness: 0.55,
  });

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1d2126,
    roughness: 0.42,
    metalness: 0.55,
  });

  const rubberPadMat = new THREE.MeshStandardMaterial({
    color: 0x16181b,
    roughness: 0.90,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe3be5b,
    roughness: 0.25,
    metalness: 0.75,
  });

  // =========================================================
  // 1. RECEPTOR / BÁSCULA (Boxlock Action)
  // =========================================================
  const receiverShape = new THREE.Shape();
  receiverShape.moveTo(-0.017, -0.004);
  receiverShape.lineTo(0.017, -0.004);
  receiverShape.lineTo(0.017, 0.036);
  receiverShape.absarc(0, 0.036, 0.017, 0, Math.PI, false);
  receiverShape.lineTo(-0.017, -0.004);
  receiverShape.closePath();

  const receiverGeo = new THREE.ExtrudeGeometry(receiverShape, {
    depth: 0.105,
    bevelEnabled: true,
    bevelThickness: 0.0022,
    bevelSize: 0.0012,
    bevelSegments: 3,
    curveSegments: 16,
  });
  receiverGeo.translate(0, 0, -0.058);
  const receiverMesh = new THREE.Mesh(receiverGeo, receiverMat);
  animRoot.add(receiverMesh);

  // Face interna da culatra (visível quando os canos abrem)
  const breechFace = new THREE.Mesh(
    new THREE.BoxGeometry(0.031, 0.048, 0.004),
    darkSteelMat
  );
  breechFace.position.set(0, 0.024, -0.059);
  animRoot.add(breechFace);

  // Pinos percussores na face da báscula
  [0.035, 0.014].forEach((py) => {
    const pin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.002, 0.002, 0.003, 8),
      brassMat
    );
    pin.rotation.x = Math.PI / 2;
    pin.position.set(0, py, -0.061);
    animRoot.add(pin);
  });

  // Alavanca Superior de Abertura (Top Lever)
  const topLeverGroup = new THREE.Group();
  topLeverGroup.position.set(0, 0.054, 0.026);
  animRoot.add(topLeverGroup);

  const leverPivot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0055, 0.0055, 0.006, 12),
    darkSteelMat
  );
  topLeverGroup.add(leverPivot);

  const leverArm = new THREE.Mesh(
    new THREE.BoxGeometry(0.005, 0.0045, 0.034),
    darkSteelMat
  );
  leverArm.position.set(0.002, 0.001, 0.016);
  leverArm.rotation.y = -0.14;
  topLeverGroup.add(leverArm);

  // Trava de segurança atrás da alavanca
  const safetySwitch = new THREE.Mesh(
    new THREE.BoxGeometry(0.007, 0.003, 0.012),
    darkSteelMat
  );
  safetySwitch.position.set(0, 0.052, 0.056);
  animRoot.add(safetySwitch);

  // Guarda-mato + Dois Gatilhos
  const triggerGuard = new THREE.Mesh(
    new THREE.TorusGeometry(0.018, 0.0025, 8, 16, Math.PI * 1.15),
    darkSteelMat
  );
  triggerGuard.rotation.y = Math.PI / 2;
  triggerGuard.rotation.z = Math.PI;
  triggerGuard.position.set(0, -0.006, 0.022);
  animRoot.add(triggerGuard);

  [0.016, 0.027].forEach((tz) => {
    const trig = new THREE.Mesh(
      new THREE.BoxGeometry(0.0022, 0.013, 0.004),
      brassMat
    );
    trig.position.set(0, -0.011, tz);
    trig.rotation.x = 0.25;
    animRoot.add(trig);
  });

  // =========================================================
  // 2. CORONHA DE NOGUEIRA E EMPUNHADURA
  // =========================================================
  const pistolGrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.029, 0.075, 0.044),
    woodMat
  );
  pistolGrip.position.set(0, -0.028, 0.078);
  pistolGrip.rotation.x = -0.46;
  animRoot.add(pistolGrip);

  const stockBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.032, 0.068, 0.185),
    woodMat
  );
  stockBody.position.set(0, -0.026, 0.165);
  stockBody.rotation.x = -0.22;
  animRoot.add(stockBody);

  const cheekComb = new THREE.Mesh(
    new THREE.BoxGeometry(0.028, 0.022, 0.145),
    woodMat
  );
  cheekComb.position.set(0, 0.006, 0.155);
  cheekComb.rotation.x = -0.14;
  animRoot.add(cheekComb);

  const recoilPad = new THREE.Mesh(
    new THREE.BoxGeometry(0.033, 0.074, 0.016),
    rubberPadMat
  );
  recoilPad.position.set(0, -0.044, 0.256);
  recoilPad.rotation.x = -0.22;
  animRoot.add(recoilPad);

  // =========================================================
  // 3. CONJUNTO BASCULANTE DE CANOS (Over-Under Barrels)
  // Pivô exato na dobradiça frontal da báscula: (0, 0.004, -0.060)
  // =========================================================
  const barrelPivotGroup = new THREE.Group();
  barrelPivotGroup.position.set(0, 0.004, -0.060);
  animRoot.add(barrelPivotGroup);

  const hingePin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.005, 0.005, 0.038, 12),
    darkSteelMat
  );
  hingePin.rotation.z = Math.PI / 2;
  barrelPivotGroup.add(hingePin);

  // Bloco reforçado das câmaras (Monobloc)
  const monobloc = new THREE.Mesh(
    new THREE.BoxGeometry(0.029, 0.046, 0.088),
    barrelMat
  );
  monobloc.position.set(0, 0.021, -0.044);
  barrelPivotGroup.add(monobloc);

  // Cano Superior (Over) e Cano Inferior (Under)
  const barrelLength = 0.435;
  const topBarrelY = 0.032;
  const botBarrelY = 0.010;

  const topBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0108, 0.0116, barrelLength, 18),
    barrelMat
  );
  topBarrel.rotation.x = Math.PI / 2;
  topBarrel.position.set(0, topBarrelY, -barrelLength * 0.5);
  barrelPivotGroup.add(topBarrel);

  const botBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0106, 0.0114, barrelLength - 0.006, 18),
    barrelMat
  );
  botBarrel.rotation.x = Math.PI / 2;
  botBarrel.position.set(0, botBarrelY, -(barrelLength - 0.006) * 0.5);
  barrelPivotGroup.add(botBarrel);

  // Nervura lateral unindo os 2 canos
  const sideJoiner = new THREE.Mesh(
    new THREE.BoxGeometry(0.014, 0.014, barrelLength - 0.095),
    darkSteelMat
  );
  sideJoiner.position.set(0, 0.021, -0.255);
  barrelPivotGroup.add(sideJoiner);

  // Fita Ventilada Superior (Ventilated Rib)
  const topRib = new THREE.Mesh(
    new THREE.BoxGeometry(0.0085, 0.0024, barrelLength - 0.012),
    darkSteelMat
  );
  topRib.position.set(0, 0.0475, -barrelLength * 0.5 + 0.004);
  barrelPivotGroup.add(topRib);

  for (let i = 0; i < 10; i++) {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.0065, 0.0045, 0.006),
      darkSteelMat
    );
    post.position.set(0, 0.0445, -0.055 - i * 0.039);
    barrelPivotGroup.add(post);
  }

  // Massa de mira frontal vermelha/fibra óptica + base de latão
  const frontBeadBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.004, 0.003, 0.012),
    brassMat
  );
  frontBeadBase.position.set(0, 0.0498, -barrelLength + 0.014);
  barrelPivotGroup.add(frontBeadBase);

  const frontBead = new THREE.Mesh(
    new THREE.SphereGeometry(0.0020, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xff3b30 })
  );
  frontBead.position.set(0, 0.0522, -barrelLength + 0.012);
  barrelPivotGroup.add(frontBead);

  // Bocas escuras dos 2 canos (Muzzle Bores)
  [topBarrelY, botBarrelY].forEach((by, idx) => {
    const bore = new THREE.Mesh(
      new THREE.CircleGeometry(0.0086, 14),
      new THREE.MeshBasicMaterial({ color: 0x050608 })
    );
    bore.rotation.y = Math.PI;
    bore.position.set(0, by, -barrelLength + (idx === 0 ? -0.0004 : 0.0056));
    barrelPivotGroup.add(bore);
  });

  // Câmaras traseiras escuras (onde os 2 balotes são inseridos na recarga)
  [topBarrelY, botBarrelY].forEach((cy) => {
    const chamber = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0094, 0.0094, 0.018, 14),
      new THREE.MeshBasicMaterial({ color: 0x090b0e })
    );
    chamber.rotation.x = Math.PI / 2;
    chamber.position.set(0, cy, -0.008);
    barrelPivotGroup.add(chamber);
  });

  // =========================================================
  // 4. GUARDA-MÃO DE MADEIRA MÓVEL (Puxado no disparo!)
  // =========================================================
  const forendGroup = new THREE.Group();
  forendGroup.position.set(0, 0, 0);
  barrelPivotGroup.add(forendGroup);

  const forendShape = new THREE.Shape();
  forendShape.moveTo(-0.013, -0.014);
  forendShape.lineTo(0.013, -0.014);
  forendShape.quadraticCurveTo(0.018, -0.002, 0.014, 0.011);
  forendShape.lineTo(-0.014, 0.011);
  forendShape.quadraticCurveTo(-0.018, -0.002, -0.013, -0.014);
  forendShape.closePath();

  const forendGeo = new THREE.ExtrudeGeometry(forendShape, {
    depth: 0.185,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.0015,
    bevelSegments: 3,
  });
  forendGeo.translate(0, 0, -0.248);
  const forendWood = new THREE.Mesh(forendGeo, darkWoodMat);
  forendGroup.add(forendWood);

  // Ponteira metálica frontal do guarda-mão (Schnabel tip)
  const forendCap = new THREE.Mesh(
    new THREE.BoxGeometry(0.025, 0.020, 0.014),
    darkSteelMat
  );
  forendCap.position.set(0, -0.002, -0.255);
  forendGroup.add(forendCap);

  // Sulcos laterais de pegada no guarda-mão
  [-1, 1].forEach((side) => {
    const gripGroove = new THREE.Mesh(
      new THREE.BoxGeometry(0.0016, 0.006, 0.135),
      darkSteelMat
    );
    gripGroove.position.set(side * 0.0165, -0.002, -0.158);
    forendGroup.add(gripGroove);
  });

  // =========================================================
  // 5. BALOTES CALIBRE 12 (2 novos para recarga + 2 estojos ejetados)
  // =========================================================
  const shell1 = create12GaugeShellMesh();
  shell1.visible = false;
  barrelPivotGroup.add(shell1);

  const shell2 = create12GaugeShellMesh();
  shell2.visible = false;
  barrelPivotGroup.add(shell2);

  const spentShell1 = create12GaugeShellMesh();
  spentShell1.visible = false;
  gun.add(spentShell1);

  const spentShell2 = create12GaugeShellMesh();
  spentShell2.visible = false;
  gun.add(spentShell2);

  // =========================================================
  // 6. MUZZLE FLASH DUPLO (Calibre 12)
  // =========================================================
  const muzzleFlashGroup = new THREE.Group();
  muzzleFlashGroup.position.set(0, 0.022, -barrelLength - 0.012);
  muzzleFlashGroup.visible = false;
  barrelPivotGroup.add(muzzleFlashGroup);

  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xffbe44,
    transparent: true,
    opacity: 0.90,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  for (let i = 0; i < 4; i++) {
    const fin = new THREE.Mesh(new THREE.PlaneGeometry(0.115, 0.036), flashMat);
    fin.rotation.y = Math.PI / 2;
    fin.rotation.x = (i * Math.PI) / 4;
    fin.position.z = -0.045;
    muzzleFlashGroup.add(fin);
  }

  // =========================================================
  // 7. MÁQUINA DE ANIMAÇÕES (Equip, Forend Shot Pull, 2-Shell Reload)
  // =========================================================
  const _tmpVec = new THREE.Vector3();
  const state = {
    flashTimer: 0,
    forendTimer: 0,
    forendDuration: 0.46,
    forendOffset: 0,

    isEquipping: false,
    equipTime: 0,
    equipDuration: 0.72,

    isReloading: false,
    reloadTime: 0,
    reloadDuration: 2.35,
    reloadAmmoApplied: false,
    onReloadComplete: null,

    eject1Origin: new THREE.Vector3(),
    eject2Origin: new THREE.Vector3(),
    eject1Ready: false,
    eject2Ready: false,

    leftHandAnchor: new THREE.Vector3(-0.016, -0.010, -0.205),
  };

  function syncHandToBarrelPoint(bx, by, bz) {
    _tmpVec.set(bx, by, bz);
    _tmpVec.applyEuler(barrelPivotGroup.rotation);
    _tmpVec.add(barrelPivotGroup.position);
    _tmpVec.applyEuler(animRoot.rotation);
    _tmpVec.add(animRoot.position);
    state.leftHandAnchor.copy(_tmpVec);
  }

  gun.triggerEquip = function () {
    state.isReloading = false;
    state.isEquipping = true;
    state.equipTime = 0;
    shell1.visible = false;
    shell2.visible = false;
    spentShell1.visible = false;
    spentShell2.visible = false;
    playOlympiaEquipSound();
  };

  gun.triggerFire = function () {
    state.flashTimer = 0.055;
    state.forendTimer = state.forendDuration;
    muzzleFlashGroup.visible = true;
    muzzleFlashGroup.rotation.z = Math.random() * Math.PI * 2;
    playOlympiaForendSound();
  };

  gun.triggerReload = function (onCompleteCallback) {
    if (state.isReloading) return;
    state.isEquipping = false;
    state.isReloading = true;
    state.reloadTime = 0;
    state.reloadAmmoApplied = false;
    state.eject1Ready = false;
    state.eject2Ready = false;
    state.onReloadComplete = onCompleteCallback || null;
    playOlympiaReloadSound();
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

    // Puxada tátil da parte marrom do cano (guarda-mão) ao disparar
    let targetForendZ = 0;
    if (state.forendTimer > 0) {
      state.forendTimer = Math.max(0, state.forendTimer - clampedDt);
      const p = 1 - state.forendTimer / state.forendDuration; // 0 -> 1
      // Puxa rápido até p=0.38, segura no fundo um instante, retorna firme
      const pullCurve = p < 0.38
        ? Math.sin((p / 0.38) * (Math.PI * 0.5))
        : p < 0.55 ? 1
        : Math.cos(((p - 0.55) / 0.45) * (Math.PI * 0.5));
      targetForendZ = pullCurve * 0.085;
    }
    state.forendOffset = THREE.MathUtils.lerp(state.forendOffset, targetForendZ, Math.min(1, clampedDt * 36));
    forendGroup.position.z = state.forendOffset;

    let targetPosX = 0;
    let targetPosY = 0;
    let targetPosZ = 0;
    let targetRotX = 0;
    let targetRotY = 0;
    let targetRotZ = 0;
    let targetBarrelAngle = 0;
    let targetLeverAngle = 0;
    let handTarget = { x: -0.016, y: -0.010, z: -0.178 + state.forendOffset };

    // ---------------------------------------------------------
    // ANIMAÇÃO 1: PUXAR / SELECIONAR ARMA (Estilo Cold War)
    // Sobe com cano aberto e fecha num golpe de pulso ("snap")
    // ---------------------------------------------------------
    if (state.isEquipping) {
      state.equipTime += clampedDt;
      const t = Math.min(1, state.equipTime / state.equipDuration);

      if (t < 0.46) {
        const k = t / 0.46;
        const ease = 1 - Math.pow(1 - k, 3);
        targetPosX = THREE.MathUtils.lerp(0.06, -0.012, ease);
        targetPosY = THREE.MathUtils.lerp(-0.16, 0.022, ease);
        targetPosZ = THREE.MathUtils.lerp(0.04, -0.018, ease);
        targetRotX = THREE.MathUtils.lerp(-0.55, 0.16, ease);
        targetRotY = THREE.MathUtils.lerp(-0.28, -0.14, ease);
        targetRotZ = THREE.MathUtils.lerp(-0.35, -0.22, ease);
        targetBarrelAngle = -0.54; // Cano começa basculado aberto
        targetLeverAngle = 0.35;
      } else if (t < 0.66) {
        // Golpe rápido para cima fechando o cano
        const k = (t - 0.46) / 0.20;
        const snap = k * k * (3 - 2 * k);
        targetPosX = -0.012;
        targetPosY = THREE.MathUtils.lerp(0.022, 0.046, Math.sin(k * Math.PI));
        targetPosZ = -0.018;
        targetRotX = THREE.MathUtils.lerp(0.16, 0.26, Math.sin(k * Math.PI));
        targetRotY = -0.14;
        targetRotZ = -0.22;
        targetBarrelAngle = THREE.MathUtils.lerp(-0.54, 0.0, snap);
        targetLeverAngle = THREE.MathUtils.lerp(0.35, 0.0, snap);
      } else {
        // Estabilização na posição de combate
        const k = (t - 0.66) / 0.34;
        const ease = k * k * (3 - 2 * k);
        targetPosX = THREE.MathUtils.lerp(-0.012, 0, ease);
        targetPosY = THREE.MathUtils.lerp(0.022, 0, ease);
        targetPosZ = THREE.MathUtils.lerp(-0.018, 0, ease);
        targetRotX = THREE.MathUtils.lerp(0.16, 0, ease);
        targetRotY = THREE.MathUtils.lerp(-0.14, 0, ease);
        targetRotZ = THREE.MathUtils.lerp(-0.22, 0, ease);
        targetBarrelAngle = 0;
        targetLeverAngle = 0;
      }

      if (t >= 1) state.isEquipping = false;
    }

    // ---------------------------------------------------------
    // ANIMAÇÃO 2: RECARGA COM OS 2 BALOTES (Olympia 2 Tiros)
    // ---------------------------------------------------------
    if (state.isReloading) {
      state.reloadTime += clampedDt;
      const t = Math.min(1, state.reloadTime / state.reloadDuration);

      // Postura da arma inclinada para expor bem a culatra ao jogador
      if (t < 0.16) {
        const k = t / 0.16;
        const ease = k * k * (3 - 2 * k);
        targetPosX = 0.028 * ease;
        targetPosY = 0.026 * ease;
        targetPosZ = -0.024 * ease;
        targetRotX = 0.24 * ease;
        targetRotY = -0.24 * ease;
        targetRotZ = -0.28 * ease;
        targetLeverAngle = 0.48 * ease;
        targetBarrelAngle = -0.60 * ease;
      } else if (t < 0.84) {
        targetPosX = 0.028;
        targetPosY = 0.026;
        targetPosZ = -0.024;
        targetRotX = 0.24;
        targetRotY = -0.24;
        targetRotZ = -0.28;
        targetLeverAngle = 0.42;
        targetBarrelAngle = -0.60;
      } else {
        // Fecha o cano com golpe firme e volta ao centro
        const k = (t - 0.84) / 0.16;
        const ease = k * k * (3 - 2 * k);
        const snapBump = Math.sin(k * Math.PI) * 0.032;
        targetPosX = THREE.MathUtils.lerp(0.028, 0, ease);
        targetPosY = THREE.MathUtils.lerp(0.026, 0, ease) + snapBump;
        targetPosZ = THREE.MathUtils.lerp(-0.024, 0, ease);
        targetRotX = THREE.MathUtils.lerp(0.24, 0, ease) + snapBump * 3.5;
        targetRotY = THREE.MathUtils.lerp(-0.24, 0, ease);
        targetRotZ = THREE.MathUtils.lerp(-0.28, 0, ease);
        targetLeverAngle = THREE.MathUtils.lerp(0.42, 0, ease);
        targetBarrelAngle = THREE.MathUtils.lerp(-0.60, 0, Math.min(1, k * 1.4));
      }

      // Ejeção dos 2 estojos vazios — arco em world-space (independe do pivot do cano)
      if (t >= 0.15 && t < 0.46) {
        const dt1 = (t - 0.15) * state.reloadDuration;
        if (!state.eject1Ready) {
          barrelPivotGroup.updateWorldMatrix(true, false);
          _tmpVec.set(0.010, topBarrelY, 0.004);
          barrelPivotGroup.localToWorld(_tmpVec);
          gun.worldToLocal(_tmpVec);
          state.eject1Origin.copy(_tmpVec);
          state.eject1Ready = true;
        }
        spentShell1.visible = true;
        spentShell1.position.set(
          state.eject1Origin.x + 0.44 * dt1,
          state.eject1Origin.y + 0.25 * dt1 - 1.15 * dt1 * dt1,
          state.eject1Origin.z + 0.07 * dt1
        );
        spentShell1.rotation.set(dt1 * 11.0, dt1 * 5.5, -dt1 * 9.0);
      } else {
        spentShell1.visible = false;
      }

      if (t >= 0.18 && t < 0.49) {
        const dt2 = (t - 0.18) * state.reloadDuration;
        if (!state.eject2Ready) {
          barrelPivotGroup.updateWorldMatrix(true, false);
          _tmpVec.set(0.010, botBarrelY, 0.004);
          barrelPivotGroup.localToWorld(_tmpVec);
          gun.worldToLocal(_tmpVec);
          state.eject2Origin.copy(_tmpVec);
          state.eject2Ready = true;
        }
        spentShell2.visible = true;
        spentShell2.position.set(
          state.eject2Origin.x + 0.38 * dt2,
          state.eject2Origin.y + 0.20 * dt2 - 1.15 * dt2 * dt2,
          state.eject2Origin.z + 0.05 * dt2
        );
        spentShell2.rotation.set(dt2 * 9.5, -dt2 * 4.8, -dt2 * 8.2);
      } else {
        spentShell2.visible = false;
      }

      // Inserção do 1º balote na câmara superior (t: 0.30 -> 0.56)
      if (t >= 0.30 && t < 0.56) {
        const k = (t - 0.30) / 0.26;
        const arc = Math.sin(k * Math.PI);
        shell1.visible = true;
        shell1.position.set(
          THREE.MathUtils.lerp(-0.065, 0, Math.min(1, k * 1.35)),
          THREE.MathUtils.lerp(topBarrelY - 0.055, topBarrelY, k) + arc * 0.014,
          THREE.MathUtils.lerp(0.088, -0.004, k)
        );
        shell1.rotation.set(THREE.MathUtils.lerp(-0.35, 0, k), THREE.MathUtils.lerp(0.28, 0, k), 0);
        handTarget = {
          x: shell1.position.x - 0.016,
          y: shell1.position.y - 0.012,
          z: shell1.position.z + 0.022,
        };
      } else if (t >= 0.56 && t < 0.88) {
        // 1º balote já encaixado na câmara superior
        shell1.visible = true;
        shell1.position.set(0, topBarrelY, -0.004);
        shell1.rotation.set(0, 0, 0);
      } else {
        shell1.visible = false;
      }

      // Inserção do 2º balote na câmara inferior (t: 0.56 -> 0.82)
      if (t >= 0.56 && t < 0.82) {
        const k = (t - 0.56) / 0.26;
        const arc = Math.sin(k * Math.PI);
        shell2.visible = true;
        shell2.position.set(
          THREE.MathUtils.lerp(-0.068, 0, Math.min(1, k * 1.35)),
          THREE.MathUtils.lerp(botBarrelY - 0.060, botBarrelY, k) + arc * 0.012,
          THREE.MathUtils.lerp(0.090, -0.004, k)
        );
        shell2.rotation.set(THREE.MathUtils.lerp(-0.38, 0, k), THREE.MathUtils.lerp(0.30, 0, k), 0);
        handTarget = {
          x: shell2.position.x - 0.016,
          y: shell2.position.y - 0.012,
          z: shell2.position.z + 0.022,
        };
      } else if (t >= 0.82 && t < 0.88) {
        // 2º balote encaixado na câmara inferior antes do fechamento
        shell2.visible = true;
        shell2.position.set(0, botBarrelY, -0.004);
        shell2.rotation.set(0, 0, 0);
      } else {
        shell2.visible = false;
      }

      if (t >= 0.86 && !state.reloadAmmoApplied) {
        state.reloadAmmoApplied = true;
        if (state.onReloadComplete) state.onReloadComplete();
      }

      if (t >= 1) {
        state.isReloading = false;
        shell1.visible = false;
        shell2.visible = false;
      }
    }

    if (isAiming && !state.isReloading && !state.isEquipping) {
      targetPosX = targetPosY = targetPosZ = 0;
      targetRotX = targetRotY = targetRotZ = 0;
    }

    const lerpSpeed = state.isReloading || state.isEquipping ? 20 : 15;
    animRoot.position.x = THREE.MathUtils.lerp(animRoot.position.x, targetPosX, clampedDt * lerpSpeed);
    animRoot.position.y = THREE.MathUtils.lerp(animRoot.position.y, targetPosY, clampedDt * lerpSpeed);
    animRoot.position.z = THREE.MathUtils.lerp(animRoot.position.z, targetPosZ, clampedDt * lerpSpeed);

    animRoot.rotation.x = THREE.MathUtils.lerp(animRoot.rotation.x, targetRotX, clampedDt * lerpSpeed);
    animRoot.rotation.y = THREE.MathUtils.lerp(animRoot.rotation.y, targetRotY, clampedDt * lerpSpeed);
    animRoot.rotation.z = THREE.MathUtils.lerp(animRoot.rotation.z, targetRotZ, clampedDt * lerpSpeed);

    barrelPivotGroup.rotation.x = THREE.MathUtils.lerp(
      barrelPivotGroup.rotation.x,
      targetBarrelAngle,
      Math.min(1, clampedDt * 24)
    );
    topLeverGroup.rotation.y = THREE.MathUtils.lerp(
      topLeverGroup.rotation.y,
      targetLeverAngle,
      Math.min(1, clampedDt * 24)
    );

    syncHandToBarrelPoint(handTarget.x, handTarget.y, handTarget.z);
  };

  if (skin === 'hangman') {
    const hangmanMat = new THREE.MeshStandardMaterial({
      color: 0xe0720e,
      roughness: 0.36,
      metalness: 0.5,
    });
    receiverMesh.material = hangmanMat;

    // forend (a puxada) marrom → laranja também
    forendWood.material = hangmanMat;

    // madeira da coronha/grip → branco pintado
    woodMat.map = null;
    woodMat.color.setHex(0xe6e2da);
    woodMat.roughness = 0.62;
    woodMat.metalness = 0.08;
    woodMat.needsUpdate = true;

    // canos cinza → branco frio (como na ref da skin)
    barrelMat.map = null;
    barrelMat.color.setHex(0xe8ecf0);
    barrelMat.roughness = 0.28;
    barrelMat.metalness = 0.55;
    barrelMat.needsUpdate = true;

    const decalTex = createHangmanDecalTexture();
    [-1, 1].forEach((side) => {
      const decal = new THREE.Mesh(
        new THREE.PlaneGeometry(0.086, 0.0215),
        new THREE.MeshStandardMaterial({ map: decalTex, roughness: 0.4, metalness: 0.4 })
      );
      decal.name = 'HangmanDecal';
      decal.position.set(side * 0.0183, 0.016, -0.005);
      decal.rotation.y = side * Math.PI / 2;
      animRoot.add(decal);
    });
  }

  return gun;
}

export const OLYMPIA_CONFIG = {
  name: 'OLYMPIA',
  category: 'SHOTGUN',
  fireMode: 'SEMI',
  automatic: false,
  damage: 28,              // Por balim (x8 pellets = 224 dano à queima-roupa)
  pellets: 8,
  spread: 0.068,
  headshotMultiplier: 1.8,
  fireRateMs: 320,
  magSize: 2,              // 2 tiros (cano duplo sobreposto)
  reserveAmmo: 38,
  reloadTimeMs: 2350,

  hipPosition: new THREE.Vector3(0.168, -0.156, -0.215),
  hipRotation: new THREE.Euler(-0.024, 0.068, 0.11),

  adsPosition: new THREE.Vector3(0.0, -0.084, -0.255),
  adsRotation: new THREE.Euler(0.0, 0.0, 0.0),

  inspectPosition: new THREE.Vector3(0.04, -0.04, -0.25),
  inspectRotation: new THREE.Euler(0.28, 0.52, 0.68),

  leftHandOffset: new THREE.Vector3(-0.016, -0.010, -0.205),
  rightHandOffset: new THREE.Vector3(0.012, -0.032, 0.078),
};
