
import * as THREE from 'three';

let _rpdAudioCtx = null;
function getRpdAudioCtx() {
  if (!_rpdAudioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) _rpdAudioCtx = new Ctx();
  }
  if (_rpdAudioCtx && _rpdAudioCtx.state === 'suspended') {
    _rpdAudioCtx.resume().catch(() => {});
  }
  return _rpdAudioCtx;
}

function playRpdClick(freqStart, freqEnd, delay, duration, gainPeak, type = 'triangle') {
  const ctx = getRpdAudioCtx();
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, t);
  osc.frequency.exponentialRampToValueAtTime(freqEnd, t + duration);
  gain.gain.setValueAtTime(0.001, t);
  gain.gain.linearRampToValueAtTime(gainPeak, t + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration + 0.01);
}

function playRpdEquipSound() {
  playRpdClick(640, 290, 0.05, 0.06, 0.11);
  playRpdClick(1520, 680, 0.34, 0.075, 0.16);
  playRpdClick(2180, 890, 0.54, 0.06, 0.18);
}

function playRpdReloadSound() {
  playRpdClick(1380, 520, 0.22, 0.065, 0.15);
  playRpdClick(580, 260, 0.65, 0.09, 0.14);
  playRpdClick(740, 1180, 1.38, 0.08, 0.16);
  playRpdClick(1920, 960, 1.82, 0.055, 0.14);
  playRpdClick(1240, 340, 2.28, 0.085, 0.22, 'sawtooth');
  playRpdClick(1760, 760, 2.76, 0.065, 0.17);
  playRpdClick(2380, 940, 2.98, 0.06, 0.19);
}

function createRpdSteelTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#4d535c');
  grad.addColorStop(0.32, '#353a42');
  grad.addColorStop(0.78, '#262a30');
  grad.addColorStop(1, '#1c1f24');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  for (let i = 0; i < 950; i++) {
    const x = (i * 71) % 256;
    const y = (i * 43) % 128;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(130, 110, 86, 0.13)' : (i % 2 === 0 ? 'rgba(14, 16, 20, 0.24)' : 'rgba(165, 176, 190, 0.10)');
    ctx.fillRect(x, y, 4, 2);
  }

  ctx.strokeStyle = 'rgba(195, 204, 216, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(128, 42);
  ctx.lineTo(114, 66);
  ctx.lineTo(142, 66);
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = 'rgba(195, 204, 216, 0.30)';
  ctx.font = 'bold 9px monospace';
  ctx.fillText('46', 122, 62);
  ctx.fillText('220846', 108, 78);

  return new THREE.CanvasTexture(canvas);
}

function createRpdWoodTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#8f3f24');
  grad.addColorStop(0.5, '#76311a');
  grad.addColorStop(1, '#582210');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  for (let y = 0; y < 128; y += 3) {
    ctx.fillStyle = (y / 3) % 2 === 0 ? 'rgba(38, 12, 5, 0.24)' : 'rgba(176, 92, 52, 0.16)';
    ctx.fillRect(0, y, 256, 2);
  }

  for (let i = 0; i < 320; i++) {
    const x = (i * 59) % 256;
    const y = (i * 37) % 128;
    ctx.fillStyle = 'rgba(28, 10, 4, 0.18)';
    ctx.fillRect(x, y, 8, 1);
  }

  return new THREE.CanvasTexture(canvas);
}

function createRpdDrumTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#33383e';
  ctx.fillRect(0, 0, 256, 128);

  for (let i = 0; i < 650; i++) {
    const x = (i * 53) % 256;
    const y = (i * 29) % 128;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(18, 20, 24, 0.24)' : 'rgba(132, 122, 98, 0.12)';
    ctx.fillRect(x, y, 3, 2);
  }

  ctx.fillStyle = 'rgba(218, 178, 72, 0.72)';
  ctx.font = 'bold 26px monospace';
  ctx.fillText('100', 84, 72);

  return new THREE.CanvasTexture(canvas);
}

export function createRPDViewmodel() {
  const gun = new THREE.Group();
  gun.name = 'RPD_LMG_Viewmodel';

  const animRoot = new THREE.Group();
  gun.add(animRoot);

  const steelMat = new THREE.MeshStandardMaterial({
    map: createRpdSteelTexture(),
    color: 0xd4dce6,
    roughness: 0.36,
    metalness: 0.56,
  });

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1e2228,
    roughness: 0.40,
    metalness: 0.60,
  });

  const wornMetalMat = new THREE.MeshStandardMaterial({
    color: 0x7c848e,
    roughness: 0.28,
    metalness: 0.72,
  });

  const woodMat = new THREE.MeshStandardMaterial({
    map: createRpdWoodTexture(),
    roughness: 0.48,
    metalness: 0.06,
  });

  const drumMat = new THREE.MeshStandardMaterial({
    map: createRpdDrumTexture(),
    roughness: 0.42,
    metalness: 0.48,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe0b956,
    roughness: 0.26,
    metalness: 0.74,
  });

  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xb66032,
    roughness: 0.30,
    metalness: 0.64,
  });

  // Receptor inferior longo da RPD
  const receiverLower = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.046, 0.295), steelMat);
  receiverLower.position.set(0, 0.008, -0.025);
  animRoot.add(receiverLower);

  // Bandeja interna de alimentação (visível quando a tampa superior abre na recarga)
  const feedTray = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.008, 0.135), wornMetalMat);
  feedTray.position.set(0, 0.032, -0.085);
  animRoot.add(feedTray);

  for (let fz = -0.14; fz <= -0.03; fz += 0.022) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.041, 0.003, 0.008), darkSteelMat);
    slot.position.set(0, 0.036, fz);
    animRoot.add(slot);
  }

  // Calha de entrada da fita na lateral esquerda (-X) com aba articulada
  const feedChute = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.026, 0.064), steelMat);
  feedChute.position.set(-0.027, 0.024, -0.095);
  feedChute.rotation.z = 0.22;
  animRoot.add(feedChute);

  // Alavanca de manejo recartilhada na lateral direita (+X)
  const chargingHandleGroup = new THREE.Group();
  chargingHandleGroup.position.set(0.024, 0.016, 0.032);
  animRoot.add(chargingHandleGroup);

  const chArm = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.007, 0.012), darkSteelMat);
  chArm.position.set(0.008, 0, 0);
  chargingHandleGroup.add(chArm);

  const chKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0062, 0.026, 12), wornMetalMat);
  chKnob.rotation.z = Math.PI / 2;
  chKnob.position.set(0.024, 0, 0);
  chargingHandleGroup.add(chKnob);

  // Tampa Superior Articulada (Top Cover - abre para cima na recarga!)
  const topCoverGroup = new THREE.Group();
  topCoverGroup.position.set(0, 0.033, -0.168);
  animRoot.add(topCoverGroup);

  const coverBody = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.014, 0.278), steelMat);
  coverBody.position.set(0, 0.007, 0.139);
  topCoverGroup.add(coverBody);

  // Bloco traseiro da tampa com ranhuras laterais, parafuso grande fendido e 3 rebites
  const rearLatchBlock = new THREE.Mesh(new THREE.BoxGeometry(0.047, 0.017, 0.056), steelMat);
  rearLatchBlock.position.set(0, 0.009, 0.254);
  topCoverGroup.add(rearLatchBlock);

  [-1, 1].forEach((side) => {
    for (let gz = 0.232; gz <= 0.276; gz += 0.0045) {
      const serration = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.015, 0.002), darkSteelMat);
      serration.position.set(side * 0.024, 0.009, gz);
      topCoverGroup.add(serration);
    }
  });

  const bigScrewHead = new THREE.Mesh(new THREE.CylinderGeometry(0.0078, 0.0082, 0.0045, 16), wornMetalMat);
  bigScrewHead.position.set(0, 0.0185, 0.244);
  topCoverGroup.add(bigScrewHead);

  const screwSlot = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.002, 0.0022), darkSteelMat);
  screwSlot.position.set(0, 0.0205, 0.244);
  screwSlot.rotation.y = 0.42;
  topCoverGroup.add(screwSlot);

  [
    [-0.009, 0.262],
    [0.009, 0.262],
    [0.0, 0.272],
    [0.0, 0.175],
  ].forEach(([rx, rz]) => {
    const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.0032, 10, 8), wornMetalMat);
    rivet.scale.set(1, 0.55, 1);
    rivet.position.set(rx, 0.0175, rz);
    topCoverGroup.add(rivet);
  });

  // Alça de Mira Traseira Tangente (Calibrada no eixo óptico)
  const rearSightGroup = new THREE.Group();
  rearSightGroup.position.set(0, 0.016, 0.016);
  topCoverGroup.add(rearSightGroup);

  const rearSightBase = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.008, 0.034), darkSteelMat);
  rearSightBase.position.set(0, 0.004, 0);
  rearSightGroup.add(rearSightBase);

  // Espiga traseira + Coronha de Madeira Avermelhada RPD
  const stockTang = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.022, 0.068, 12), darkSteelMat);
  stockTang.rotation.x = Math.PI / 2;
  stockTang.position.set(0, 0.012, 0.152);
  animRoot.add(stockTang);

  const stockShape = new THREE.Shape();
  stockShape.moveTo(0.175, 0.026);
  stockShape.lineTo(0.355, 0.014);
  stockShape.lineTo(0.355, -0.072);
  stockShape.lineTo(0.285, -0.056);
  stockShape.lineTo(0.175, -0.006);
  stockShape.closePath();

  const stockGeo = new THREE.ExtrudeGeometry(stockShape, {
    depth: 0.034,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.002,
    bevelSegments: 2,
  });
  stockGeo.translate(0, 0, -0.017);
  const stockMesh = new THREE.Mesh(stockGeo, woodMat);
  stockMesh.rotation.y = -Math.PI / 2;
  animRoot.add(stockMesh);

  // Pistol Grip Vertical de Madeira + Guarda-Mato
  const pistolGrip = new THREE.Mesh(new THREE.BoxGeometry(0.029, 0.088, 0.042), woodMat);
  pistolGrip.position.set(0, -0.048, 0.052);
  pistolGrip.rotation.x = -0.22;
  animRoot.add(pistolGrip);

  const triggerGuard = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.022, 0.052), darkSteelMat);
  triggerGuard.position.set(0, -0.022, 0.008);
  animRoot.add(triggerGuard);

  // Guarda-Mão de Madeira Avermelhada com Dissipador
  const handguardGroup = new THREE.Group();
  handguardGroup.position.set(0, 0.012, -0.252);
  animRoot.add(handguardGroup);

  const woodHandguard = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.025, 0.155, 12), woodMat);
  woodHandguard.rotation.x = Math.PI / 2;
  woodHandguard.scale.set(1.06, 1.0, 0.92);
  handguardGroup.add(woodHandguard);

  [-0.078, 0.078].forEach((capZ) => {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.012, 12), darkSteelMat);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(0, 0, capZ);
    handguardGroup.add(cap);
  });

  // Cano Pesado, Tubo de Gás, Bipé Dobrável e Massa de Mira Frontal
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0092, 0.0108, 0.34, 14), steelMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.022, -0.345);
  animRoot.add(barrel);

  const gasCylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.25, 12), darkSteelMat);
  gasCylinder.rotation.x = Math.PI / 2;
  gasCylinder.position.set(0, 0.004, -0.305);
  animRoot.add(gasCylinder);

  const gasBlock = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.032, 0.024), darkSteelMat);
  gasBlock.position.set(0, 0.014, -0.415);
  animRoot.add(gasBlock);

  // Bipé dobrado sob o cano
  [-1, 1].forEach((side) => {
    const bipodLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.0042, 0.24, 8), darkSteelMat);
    bipodLeg.rotation.x = Math.PI / 2 - 0.05;
    bipodLeg.rotation.z = side * 0.04;
    bipodLeg.position.set(side * 0.012, -0.010, -0.365);
    animRoot.add(bipodLeg);

    const bipodFoot = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.014, 0.008), wornMetalMat);
    bipodFoot.position.set(side * 0.016, -0.016, -0.245);
    animRoot.add(bipodFoot);
  });

  // Massa de Mira Frontal RPD com Orelhas Curvas (Alinhada com a alça traseira)
  const frontSightZ = -0.488;
  const frontPost = new THREE.Mesh(new THREE.CylinderGeometry(0.0011, 0.0014, 0.030, 8), wornMetalMat);
  frontPost.position.set(0, 0.046, frontSightZ);
  animRoot.add(frontPost);

  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(
      new THREE.TorusGeometry(0.0105, 0.002, 8, 16, Math.PI * 0.72),
      wornMetalMat
    );
    ear.position.set(0, 0.058, frontSightZ);
    ear.rotation.z = side > 0 ? -Math.PI * 0.28 : Math.PI * 0.56;
    animRoot.add(ear);
  });

  const muzzleComp = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0098, 0.024, 12), darkSteelMat);
  muzzleComp.rotation.x = Math.PI / 2;
  muzzleComp.position.set(0, 0.022, -0.524);
  animRoot.add(muzzleComp);

  // Tambor Metálico de 100 Tiros + Fita de Munição 7.62x39mm Articulada
  const drumGroup = new THREE.Group();
  drumGroup.name = 'RPD_100RoundDrum';
  drumGroup.position.set(0, -0.068, -0.095);
  animRoot.add(drumGroup);

  const drumBody = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.056, 24), drumMat);
  drumBody.rotation.z = Math.PI / 2;
  drumGroup.add(drumBody);

  [-1, 1].forEach((side) => {
    const ribRing = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.0024, 8, 24), darkSteelMat);
    ribRing.rotation.y = Math.PI / 2;
    ribRing.position.set(side * 0.0285, 0, 0);
    drumGroup.add(ribRing);

    const centerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.005, 16), steelMat);
    centerCap.rotation.z = Math.PI / 2;
    centerCap.position.set(side * 0.029, 0, 0);
    drumGroup.add(centerCap);
  });

  const drumNeck = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.055, 0.052), steelMat);
  drumNeck.position.set(0, 0.048, 0);
  drumGroup.add(drumNeck);

  const carryHandle = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0032, 8, 16, Math.PI), wornMetalMat);
  carryHandle.rotation.y = Math.PI / 2;
  carryHandle.rotation.z = Math.PI * 0.65;
  carryHandle.position.set(-0.024, -0.038, 0.048);
  drumGroup.add(carryHandle);

  // Fita articulada: elos contínuos saindo do tambor até a calha esquerda;
  // cada elo abraça um cartucho — esvazia do topo (calha) pro fundo (tambor) conforme atira
  const beltGroup = new THREE.Group();
  beltGroup.name = 'RPD_AmmoBelt';
  drumGroup.add(beltGroup);

  const beltLinks = [];
  const totalLinks = 14;
  for (let i = 0; i < totalLinks; i++) {
    const linkUnit = new THREE.Group();
    const u = i / (totalLinks - 1);
    const angle = u * Math.PI * 0.62;
    const lx = -0.006 - Math.sin(angle) * 0.034;
    const ly = -0.022 + u * 0.116;
    const lz = -0.004 + Math.cos(angle) * 0.01;

    linkUnit.position.set(lx, ly, lz);
    linkUnit.rotation.z = -0.45 + u * 0.95;

    // elo: placa que abraça o cartucho + argola de articulação no vizinho
    const steelLink = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.010, 0.011), darkSteelMat);
    linkUnit.add(steelLink);

    const linkLoop = new THREE.Mesh(new THREE.TorusGeometry(0.0058, 0.0016, 6, 10), wornMetalMat);
    linkLoop.rotation.x = Math.PI / 2;
    linkLoop.position.set(0, -0.0045, 0.011);
    linkUnit.add(linkLoop);

    const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.0036, 0.0040, 0.034, 10), brassMat);
    casing.rotation.x = Math.PI / 2;
    casing.position.z = 0.006;
    linkUnit.add(casing);

    const bullet = new THREE.Mesh(new THREE.ConeGeometry(0.0032, 0.016, 10), copperMat);
    bullet.rotation.x = -Math.PI / 2;
    bullet.position.z = -0.018;
    linkUnit.add(bullet);

    beltGroup.add(linkUnit);
    beltLinks.push({ mesh: linkUnit, basePos: linkUnit.position.clone(), casing, bullet });
  }

  // Trecho da fita deitado na bandeja: só aparece com a tampa aberta E tambor acoplado
  const trayBeltGroup = new THREE.Group();
  trayBeltGroup.name = 'RPD_TrayBelt';
  trayBeltGroup.visible = false;
  animRoot.add(trayBeltGroup);

  const trayLinks = [];
  for (let i = 0; i < 6; i++) {
    const linkUnit = new THREE.Group();
    const ramp = Math.min(1, i / 1.5);
    linkUnit.position.set(-0.037 + i * 0.0112, 0.031 + ramp * 0.010, -0.100);
    linkUnit.rotation.z = Math.max(0, 0.45 - i * 0.18);

    const steelLink = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.010, 0.011), darkSteelMat);
    linkUnit.add(steelLink);

    const linkLoop = new THREE.Mesh(new THREE.TorusGeometry(0.0058, 0.0016, 6, 10), wornMetalMat);
    linkLoop.rotation.x = Math.PI / 2;
    linkLoop.position.set(0, -0.0045, 0.011);
    linkUnit.add(linkLoop);

    const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.0036, 0.0040, 0.034, 10), brassMat);
    casing.rotation.x = Math.PI / 2;
    casing.position.z = 0.006;
    linkUnit.add(casing);

    const bullet = new THREE.Mesh(new THREE.ConeGeometry(0.0032, 0.016, 10), copperMat);
    bullet.rotation.x = -Math.PI / 2;
    bullet.position.z = -0.018;
    linkUnit.add(bullet);

    trayBeltGroup.add(linkUnit);
    trayLinks.push({ mesh: linkUnit, baseX: linkUnit.position.x, baseY: linkUnit.position.y });
  }

  // Muzzle Flash
  const muzzleFlashGroup = new THREE.Group();
  muzzleFlashGroup.position.set(0, 0.022, -0.542);
  muzzleFlashGroup.visible = false;
  animRoot.add(muzzleFlashGroup);

  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xffd26a,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  for (let i = 0; i < 4; i++) {
    const fin = new THREE.Mesh(new THREE.PlaneGeometry(0.088, 0.026), flashMat);
    fin.rotation.y = Math.PI / 2;
    fin.rotation.x = (i * Math.PI) / 4;
    fin.position.z = -0.034;
    muzzleFlashGroup.add(fin);
  }

  // Estado e Animações (Equip, Disparo vibrando fita, Recarga abrindo Top Cover)
  const _tmpVec = new THREE.Vector3();
  const state = {
    beltFeed: 0,
    beltPulse: 0,
    beltPull: 0,
    beltAmmo: 100,
    beltSize: 100,
    chOffset: 0,
    coverAngle: 0,
    flashTimer: 0,
    isEquipping: false,
    equipTime: 0,
    equipDuration: 0.88,
    isReloading: false,
    reloadTime: 0,
    reloadDuration: 11.0,
    onReloadComplete: null,
    reloadAmmoApplied: false,
    leftHandAnchor: new THREE.Vector3(-0.026, 0.004, -0.245),
    leftHandRot: new THREE.Euler(),
    rightHandAnchor: new THREE.Vector3(0.014, -0.048, 0.052),
    drumDrop: 0,
    seatK: 0,
    seatHandX: -99,
  };

  const RIGHT_GRIP = new THREE.Vector3(0.014, -0.048, 0.052);

  function syncHandToAnimRootPoint(lx, ly, lz) {
    _tmpVec.set(lx, ly, lz);
    _tmpVec.applyEuler(animRoot.rotation);
    _tmpVec.add(animRoot.position);
    state.leftHandAnchor.copy(_tmpVec);
  }

  const _tmpVecR = new THREE.Vector3();
  function syncRightHandToAnimRootPoint(lx, ly, lz) {
    _tmpVecR.set(lx, ly, lz);
    _tmpVecR.applyEuler(animRoot.rotation);
    _tmpVecR.add(animRoot.position);
    state.rightHandAnchor.copy(_tmpVecR);
  }

  gun.triggerEquip = function () {
    state.isReloading = false;
    state.isEquipping = true;
    state.equipTime = 0;
    playRpdEquipSound();
  };

  gun.triggerReload = function (onCompleteCallback) {
    if (state.isReloading) return;
    state.isEquipping = false;
    state.isReloading = true;
    state.reloadTime = 0;
    state.reloadAmmoApplied = false;
    state.onReloadComplete = onCompleteCallback || null;
    playRpdReloadSound();
  };

  gun.triggerFire = function () {
    state.beltPulse = 1.0;
    state.beltAmmo = Math.max(0, state.beltAmmo - 1);
    state.flashTimer = 0.042;
    muzzleFlashGroup.visible = true;
    muzzleFlashGroup.rotation.z = Math.random() * Math.PI * 2;
  };

  gun.getLeftHandRot = function () {
    return state.leftHandRot;
  };

  gun.getRightHandOffset = function () {
    return state.rightHandAnchor;
  };

  gun.getLeftHandOffset = function () {
    return state.leftHandAnchor;
  };

  gun.setAmmo = function (mag, magSize) {
    state.beltAmmo = Math.max(0, mag);
    if (magSize) state.beltSize = magSize;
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
    let targetCover = 0;
    let targetCh = 0;
    let targetDrumDrop = 0;
    let tHandRotX = 0;
    let tHandRotZ = 0;
    let customHandMode = null;
    let rightHandMode = null;

    if (state.isEquipping) {
      state.equipTime += clampedDt;
      const t = Math.min(1, state.equipTime / state.equipDuration);

      if (t < 0.34) {
        const k = t / 0.34;
        const ease = 1 - Math.pow(1 - k, 3);
        targetPosY = THREE.MathUtils.lerp(-0.16, 0.012, ease);
        targetPosX = THREE.MathUtils.lerp(0.05, -0.015, ease);
        targetRotX = THREE.MathUtils.lerp(-0.45, 0.16, ease);
        targetRotY = THREE.MathUtils.lerp(-0.28, 0.18, ease);
        targetRotZ = THREE.MathUtils.lerp(-0.22, 0.24, ease);
      } else if (t < 0.74) {
        const k = (t - 0.34) / 0.40;
        targetPosY = 0.012;
        targetPosX = -0.015;
        targetRotX = 0.16;
        targetRotY = 0.18;
        targetRotZ = 0.24;
        targetCh = k < 0.55 ? (k / 0.55) * 0.058 : Math.max(0, 1 - (k - 0.55) / 0.45) * 0.058;
        customHandMode = 'CHARGING_HANDLE';
      } else {
        const k = (t - 0.74) / 0.26;
        const ease = k * k * (3 - 2 * k);
        targetPosY = THREE.MathUtils.lerp(0.012, 0, ease);
        targetPosX = THREE.MathUtils.lerp(-0.015, 0, ease);
        targetRotX = THREE.MathUtils.lerp(0.16, 0, ease);
        targetRotY = THREE.MathUtils.lerp(0.18, 0, ease);
        targetRotZ = THREE.MathUtils.lerp(0.24, 0, ease);
      }

      if (t >= 1) state.isEquipping = false;
    }

    if (state.isReloading) {
      state.reloadTime += clampedDt;
      const t = Math.min(1, state.reloadTime / state.reloadDuration);

      // Postura da arma inclinada durante toda a recarga da LMG
      const tiltEnv = t < 0.07 ? t / 0.07 : t > 0.94 ? Math.max(0, 1 - (t - 0.94) / 0.06) : 1;
      const tEase = tiltEnv * tiltEnv * (3 - 2 * tiltEnv);
      targetPosX = 0.025 * tEase;
      targetPosY = -0.018 * tEase;
      targetPosZ = -0.015 * tEase;
      targetRotX = 0.22 * tEase;
      targetRotY = -0.18 * tEase;
      targetRotZ = -0.24 * tEase;

      // 1. Tampa: abre ~103° segurando a borda (0.06->0.16), segura aberta,
      //    mão sobe e prensa fechando (0.68->0.78), apoia em cima (0.78->0.83)
      if (t >= 0.06 && t < 0.16) {
        const k = (t - 0.06) / 0.10;
        targetCover = 1.80 * (1 - Math.pow(1 - k, 2.2));
        customHandMode = 'TOP_COVER';
      } else if (t >= 0.16 && t < 0.68) {
        const work = t > 0.20 ? Math.sin(Math.min(1, (t - 0.20) / 0.48) * Math.PI) : 0;
        targetCover = 1.78 + Math.sin(state.reloadTime * 8.5) * 0.010 * work;
      } else if (t >= 0.68 && t < 0.78) {
        const k = Math.max(0, (t - 0.70) / 0.08);
        targetCover = 1.78 * (1 - k * k * (3 - 2 * k));
        customHandMode = 'COVER_SLAM';
      } else if (t >= 0.78 && t < 0.83) {
        customHandMode = 'COVER_SLAM';
      } else {
        targetCover = 0;
      }

      // 2. Pente: puxa o chumbo da fita (0.16->0.21), tambor vazio sai por baixo
      //    (0.21->0.30), pausa com bandeja vazia (0.30->0.43), pente cheio assenta
      //    (0.43->0.55), mão prensa os elos na bandeja 2x (0.55->0.68)
      if (t >= 0.16 && t < 0.21) {
        customHandMode = 'BELT_LEAD';
      } else if (t >= 0.21 && t < 0.30) {
        const k = (t - 0.21) / 0.09;
        targetDrumDrop = k * k;
        customHandMode = 'DRUM';
      } else if (t >= 0.30 && t < 0.43) {
        targetDrumDrop = 1;
        customHandMode = 'OFFSCREEN';
      } else if (t >= 0.43 && t < 0.55) {
        const k = (t - 0.43) / 0.12;
        targetDrumDrop = Math.pow(1 - k, 1.6);
        if (k > 0.75) state.beltAmmo = state.beltSize;
        customHandMode = 'DRUM';
      } else if (t >= 0.55 && t < 0.68) {
        const k = (t - 0.55) / 0.13;
        state.seatK = k;
        state.beltFeed = Math.sin(k * Math.PI * 2) * (1 - k);
        state.beltPull = Math.max(0, Math.sin(k * Math.PI * 4));
        customHandMode = 'SEAT_BELT';
      } else {
        state.beltFeed = 0;
        state.beltPull = 0;
        state.seatK = 0;
        state.seatHandX = -99;
      }

      // 3. Mão DIREITA puxa a alavanca de manejo do lado direito (0.82 -> 0.92)
      if (t >= 0.82 && t < 0.92) {
        const k = (t - 0.82) / 0.10;
        targetCh = k < 0.45 ? (k / 0.45) * 0.058 : Math.max(0, 1 - (k - 0.45) / 0.55) * 0.058;
        targetRotY = 0.16;
        targetRotZ = 0.22;
        rightHandMode = 'CHARGE';
      }
      if (t >= 0.88 && !state.reloadAmmoApplied) {
        state.reloadAmmoApplied = true;
        if (state.onReloadComplete) state.onReloadComplete();
      }

      if (t >= 1) {
        state.isReloading = false;
        if (!state.reloadAmmoApplied) {
          state.reloadAmmoApplied = true;
          if (state.onReloadComplete) state.onReloadComplete();
        }
      }
    }

    if (isAiming && !state.isReloading && !state.isEquipping) {
      targetPosX = targetPosY = targetPosZ = 0;
      targetRotX = targetRotY = targetRotZ = 0;
    }

    const lerpSpeed = state.isReloading ? 12 : state.isEquipping ? 18 : 15;
    animRoot.position.x = THREE.MathUtils.lerp(animRoot.position.x, targetPosX, clampedDt * lerpSpeed);
    animRoot.position.y = THREE.MathUtils.lerp(animRoot.position.y, targetPosY, clampedDt * lerpSpeed);
    animRoot.position.z = THREE.MathUtils.lerp(animRoot.position.z, targetPosZ, clampedDt * lerpSpeed);

    animRoot.rotation.x = THREE.MathUtils.lerp(animRoot.rotation.x, targetRotX, clampedDt * lerpSpeed);
    animRoot.rotation.y = THREE.MathUtils.lerp(animRoot.rotation.y, targetRotY, clampedDt * lerpSpeed);
    animRoot.rotation.z = THREE.MathUtils.lerp(animRoot.rotation.z, targetRotZ, clampedDt * lerpSpeed);

    state.coverAngle = THREE.MathUtils.lerp(state.coverAngle, targetCover, Math.min(1, clampedDt * 24));
    state.chOffset = THREE.MathUtils.lerp(state.chOffset, targetCh, Math.min(1, clampedDt * 30));
    state.beltPulse = THREE.MathUtils.lerp(state.beltPulse, 0, Math.min(1, clampedDt * 28));
    state.drumDrop = THREE.MathUtils.lerp(state.drumDrop, targetDrumDrop, Math.min(1, clampedDt * 16));

    // sinal negativo: pivô dianteiro, a tampa tomba pra trás expondo a bandeja
    topCoverGroup.rotation.x = -state.coverAngle;
    chargingHandleGroup.position.z = 0.032 + state.chOffset + state.beltPulse * 0.025;

    // tambor sai de cena na troca de pente (a fita vai junto — é filha do drumGroup)
    drumGroup.position.set(-0.03 * state.drumDrop, -0.068 - 0.22 * state.drumDrop, -0.095 + 0.02 * state.drumDrop);
    drumGroup.rotation.z = 0.2 * state.drumDrop - 0.08 * state.beltFeed - 0.05 * state.beltPull;

    // rotação da mão esquerda conforme a fase (alvo setado no dispatch abaixo)
    const hrLerp = Math.min(1, clampedDt * 14);
    state.leftHandRot.x += (tHandRotX - state.leftHandRot.x) * hrLerp;
    state.leftHandRot.z += (tHandRotZ - state.leftHandRot.z) * hrLerp;

    const loadedCount = Math.min(beltLinks.length, Math.ceil(state.beltAmmo));
    for (let i = 0; i < beltLinks.length; i++) {
      const item = beltLinks[i];
      const loaded = i >= beltLinks.length - loadedCount;
      item.mesh.visible = state.drumDrop < 0.7;
      item.casing.visible = loaded;
      item.bullet.visible = loaded;
      const wave = Math.sin(i * 0.9 + state.beltPulse * 5.0) * state.beltPulse * 0.004;
      const seat = Math.sin(i * 0.7 - state.beltFeed * 6.0) * state.beltFeed * 0.006;
      const pullW = Math.pow(i / (totalLinks - 1), 1.7) * state.beltPull;
      item.mesh.position.set(
        item.basePos.x + wave + pullW * 0.052,
        item.basePos.y + state.beltPulse * 0.005 - seat + pullW * 0.006,
        item.basePos.z - pullW * 0.018
      );
      item.mesh.rotation.z = (-0.45 + (i / (totalLinks - 1)) * 0.95) + pullW * 0.35;
    }

    // fita deitada na bandeja: tampa aberta + tambor acoplado; afunda nas pressões
    trayBeltGroup.visible = state.coverAngle > 0.4 && state.drumDrop < 0.35;
    for (const tl of trayLinks) {
      const prox = Math.max(0, 1 - Math.abs(tl.baseX - state.seatHandX) / 0.022);
      tl.mesh.position.y = tl.baseY - prox * state.beltPull * 0.006 - Math.abs(state.beltFeed) * 0.002;
    }

    if (customHandMode === 'TOP_COVER') {
      // mão na borda traseira da tampa: acompanha a rotação real (pivô em (0,0.033,-0.168), borda local ~z 0.26)
      tHandRotX = -0.75; tHandRotZ = -0.3;
      const cs = Math.cos(state.coverAngle), sn = Math.sin(state.coverAngle);
      syncHandToAnimRootPoint(-0.012, 0.033 + 0.016 * cs + 0.26 * sn, -0.168 - 0.016 * sn + 0.26 * cs);
    } else if (customHandMode === 'COVER_SLAM') {
      // prensa a tampa fechando: segue a borda e termina apoiada em cima
      tHandRotX = -0.95; tHandRotZ = -0.25;
      const cs = Math.cos(state.coverAngle), sn = Math.sin(state.coverAngle);
      const edgeY = 0.033 + 0.016 * cs + 0.26 * sn;
      const edgeZ = -0.168 - 0.016 * sn + 0.26 * cs;
      const rest = Math.min(1, Math.max(0, 1 - state.coverAngle / 0.5));
      syncHandToAnimRootPoint(-0.012, edgeY + rest * (0.055 - edgeY), edgeZ + rest * (0.045 - edgeZ));
    } else if (customHandMode === 'BELT_LEAD') {
      tHandRotX = -0.8; tHandRotZ = -0.2;
      syncHandToAnimRootPoint(-0.03, 0.04, -0.105 + Math.sin(state.reloadTime * 9) * 0.006);
    } else if (customHandMode === 'DRUM') {
      tHandRotX = -0.55; tHandRotZ = -0.15;
      syncHandToAnimRootPoint(drumGroup.position.x - 0.025, drumGroup.position.y - 0.025, drumGroup.position.z);
    } else if (customHandMode === 'OFFSCREEN') {
      tHandRotX = -0.35; tHandRotZ = -0.1;
      syncHandToAnimRootPoint(-0.07, -0.19, -0.02);
    } else if (customHandMode === 'SEAT_BELT') {
      // ajeita a fita na bandeja: varre a fileira da esq. pra dir. mergulhando nos elos (2 pressões)
      const hx = -0.033 + state.seatK * 0.050;
      state.seatHandX = hx;
      tHandRotX = -1.0; tHandRotZ = -0.4;
      syncHandToAnimRootPoint(hx, 0.054 - state.beltPull * 0.013, -0.100);
    } else {
      syncHandToAnimRootPoint(-0.026, 0.004, -0.245);
    }

    // mão direita: sai do grip só pra puxar a alavanca de manejo
    if (rightHandMode === 'CHARGE') {
      syncRightHandToAnimRootPoint(0.035, 0.010, 0.030 + state.chOffset);
    } else {
      state.rightHandAnchor.copy(RIGHT_GRIP);
    }
  };

  return gun;
}

export const RPD_CONFIG = {
  name: 'RPD',
  category: 'LMG',
  fireMode: 'AUTO',
  automatic: true,
  damage: 42,
  headshotMultiplier: 2.2,
  fireRateMs: 92,
  magSize: 100,
  reserveAmmo: 300,
  reloadTimeMs: 11000,

  hipPosition: new THREE.Vector3(0.112, -0.116, -0.228),
  hipRotation: new THREE.Euler(0.026, 0.072, 0.13),

  adsPosition: new THREE.Vector3(0.0, -0.063, -0.238),
  adsRotation: new THREE.Euler(0.0, 0.0, 0.0),

  inspectPosition: new THREE.Vector3(0.042, -0.055, -0.235),
  inspectRotation: new THREE.Euler(0.26, 0.55, 0.64),

  leftHandOffset: new THREE.Vector3(-0.026, 0.004, -0.245),
  rightHandOffset: new THREE.Vector3(0.014, -0.048, 0.052),
};

