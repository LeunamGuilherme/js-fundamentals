import * as THREE from 'three';

function createKnitBalaclavaTexture(base = '#3f472c', hi = 'rgba(84, 95, 58, 0.34)', lo = 'rgba(24, 28, 16, 0.36)', mid = 'rgba(62, 70, 44, 0.22)') {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 128, 128);

  for (let y = 0; y < 128; y += 2) {
    const rowShift = (y / 2) % 2 === 0 ? 0 : 1;
    for (let x = 0; x < 128; x += 2) {
      const v = (x + y + rowShift) % 4;
      if (v === 0) ctx.fillStyle = hi;
      else if (v === 1) ctx.fillStyle = lo;
      else if (v === 2) ctx.fillStyle = mid;
      else continue;
      ctx.fillRect(x, y, 2, 2);
    }
  }

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(95, 108, 68, 0.14)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
  grad.addColorStop(1, 'rgba(14, 16, 10, 0.34)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGoggleFrameTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, '#6a7069');
  grad.addColorStop(0.5, '#525751');
  grad.addColorStop(1, '#393d38');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 64);

  ctx.strokeStyle = 'rgba(22, 24, 22, 0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    const sx = (i * 29 + 7) % 120;
    const sy = (i * 19 + 5) % 56;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + 6, sy + 4);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTacticalFabricTexture(baseHex, midHex, darkHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);

  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      const h = (x * 17 + y * 31) % 11;
      if (h < 3) ctx.fillStyle = darkHex;
      else if (h < 6) ctx.fillStyle = midHex;
      else continue;
      ctx.fillRect(x, y, 4, 4);
    }
  }

  ctx.strokeStyle = 'rgba(15, 17, 20, 0.42)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 126, 126);

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPropAK47() {
  const gun = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x262a30, roughness: 0.36, metalness: 0.55 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x171a1e, roughness: 0.45, metalness: 0.5 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6f3b1e, roughness: 0.58 });

  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.052, 0.24), metalMat);
  gun.add(receiver);

  const topCover = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.22, 10), darkMetalMat);
  topCover.rotation.x = Math.PI / 2;
  topCover.scale.set(1, 0.65, 1);
  topCover.position.set(0, 0.024, 0.01);
  gun.add(topCover);

  const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.042, 0.16), woodMat);
  handguard.position.set(0, 0.004, 0.19);
  gun.add(handguard);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0095, 0.24, 8), metalMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.010, 0.36);
  gun.add(barrel);

  const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.030, 0.015), metalMat);
  frontSight.position.set(0, 0.027, 0.44);
  gun.add(frontSight);

  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.054, 0.21), woodMat);
  stock.position.set(0, -0.018, -0.21);
  stock.rotation.x = 0.18;
  gun.add(stock);

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.082, 0.036), woodMat);
  grip.position.set(0, -0.056, -0.06);
  grip.rotation.x = 0.28;
  gun.add(grip);

  const magTop = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.088, 0.052), darkMetalMat);
  magTop.position.set(0, -0.062, 0.05);
  magTop.rotation.x = -0.22;
  gun.add(magTop);

  const magBot = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.092, 0.050), darkMetalMat);
  magBot.position.set(0, -0.140, 0.078);
  magBot.rotation.x = -0.44;
  gun.add(magBot);

  return gun;
}

export function createPropSMG() {
  const gun = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2c333d, roughness: 0.4, metalness: 0.5 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x171b21, roughness: 0.48, metalness: 0.45 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.35, metalness: 0.65 });
  const lensMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  const upper = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.048, 0.24), bodyMat);
  upper.position.set(0, 0.01, 0.02);
  gun.add(upper);

  const lower = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.032, 0.16), darkMat);
  lower.position.set(0, -0.022, -0.01);
  gun.add(lower);

  const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.046, 0.14), darkMat);
  handguard.position.set(0, 0.008, 0.19);
  gun.add(handguard);

  const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.008, 0.28), accentMat);
  railTop.position.set(0, 0.037, 0.09);
  gun.add(railTop);

  const opticHood = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.030, 0.048), darkMat);
  opticHood.position.set(0, 0.054, 0.02);
  gun.add(opticHood);

  const opticDot = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.008, 0.050), lensMat);
  opticDot.position.set(0, 0.054, 0.02);
  gun.add(opticDot);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.011, 0.11, 10), accentMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.010, 0.30);
  gun.add(barrel);

  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.032, 10), darkMat);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.set(0, 0.010, 0.36);
  gun.add(muzzle);

  const foregrip = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.068, 0.030), darkMat);
  foregrip.position.set(0, -0.042, 0.20);
  gun.add(foregrip);

  const pistolGrip = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.082, 0.038), darkMat);
  pistolGrip.position.set(0, -0.058, -0.055);
  pistolGrip.rotation.x = 0.25;
  gun.add(pistolGrip);

  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.145, 0.038), darkMat);
  mag.position.set(0, -0.088, 0.065);
  mag.rotation.x = -0.14;
  gun.add(mag);

  const stockBar = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.038, 0.13), darkMat);
  stockBar.position.set(0, 0.002, -0.15);
  gun.add(stockBar);

  return gun;
}

export function createPropPistol() {
  const gun = new THREE.Group();
  const slideMat = new THREE.MeshStandardMaterial({ color: 0x2a2f37, roughness: 0.36, metalness: 0.6 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.52, metalness: 0.35 });
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0x525b66, roughness: 0.3, metalness: 0.75 });
  const sightMat = new THREE.MeshBasicMaterial({ color: 0xe5e7eb });

  const slide = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.028, 0.165), slideMat);
  slide.position.set(0, 0.016, 0.045);
  gun.add(slide);

  const barrelTip = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.018, 8), barrelMat);
  barrelTip.rotation.x = Math.PI / 2;
  barrelTip.position.set(0, 0.017, 0.132);
  gun.add(barrelTip);

  const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.006, 0.008), sightMat);
  frontSight.position.set(0, 0.032, 0.118);
  gun.add(frontSight);

  const rearSight = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.006, 0.008), sightMat);
  rearSight.position.set(0, 0.032, -0.028);
  gun.add(rearSight);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.018, 0.155), frameMat);
  frame.position.set(0, -0.004, 0.042);
  gun.add(frame);

  const tacLight = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.020, 0.052), frameMat);
  tacLight.position.set(0, -0.018, 0.092);
  gun.add(tacLight);

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.088, 0.036), frameMat);
  grip.position.set(0, -0.048, -0.012);
  grip.rotation.x = 0.24;
  gun.add(grip);

  const magBase = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.012, 0.040), slideMat);
  magBase.position.set(0, -0.092, -0.022);
  magBase.rotation.x = 0.24;
  gun.add(magBase);

  return gun;
}

export function createPropM4A1() {
  const gun = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x24282e, roughness: 0.38, metalness: 0.55 });
  const tanMat = new THREE.MeshStandardMaterial({ color: 0x7a6850, roughness: 0.52, metalness: 0.15 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x3d444f, roughness: 0.34, metalness: 0.65 });
  const lensMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  const upper = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.046, 0.23), bodyMat);
  upper.position.set(0, 0.012, 0.01);
  gun.add(upper);

  const lower = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.030, 0.16), bodyMat);
  lower.position.set(0, -0.020, -0.01);
  gun.add(lower);

  const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.044, 0.19), tanMat);
  handguard.position.set(0, 0.010, 0.21);
  gun.add(handguard);

  const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.008, 0.36), railMat);
  topRail.position.set(0, 0.038, 0.11);
  gun.add(topRail);

  const holoHood = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.032, 0.056), bodyMat);
  holoHood.position.set(0, 0.056, 0.02);
  gun.add(holoHood);

  const holoGlass = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.020, 0.006), lensMat);
  holoGlass.position.set(0, 0.056, 0.02);
  gun.add(holoGlass);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0095, 0.16, 10), railMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.012, 0.37);
  gun.add(barrel);

  const flashHider = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.034, 10), bodyMat);
  flashHider.rotation.x = Math.PI / 2;
  flashHider.position.set(0, 0.012, 0.45);
  gun.add(flashHider);

  const angledGrip = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.028, 0.068), tanMat);
  angledGrip.position.set(0, -0.022, 0.22);
  angledGrip.rotation.x = 0.28;
  gun.add(angledGrip);

  const pistolGrip = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.082, 0.038), bodyMat);
  pistolGrip.position.set(0, -0.056, -0.058);
  pistolGrip.rotation.x = 0.26;
  gun.add(pistolGrip);

  const stanagMag = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.135, 0.054), tanMat);
  stanagMag.position.set(0, -0.082, 0.055);
  stanagMag.rotation.x = -0.22;
  gun.add(stanagMag);

  const bufferTube = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.16, 10), bodyMat);
  bufferTube.rotation.x = Math.PI / 2;
  bufferTube.position.set(0, 0.012, -0.17);
  gun.add(bufferTube);

  const craneStock = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.068, 0.13), tanMat);
  craneStock.position.set(0, -0.008, -0.21);
  craneStock.rotation.x = 0.12;
  gun.add(craneStock);

  return gun;
}

export function createColdWarOperatorMesh(options = {}) {
  const root = new THREE.Group();
  root.name = options.name || 'BotOperator_ColdWar';
  const pal = options.palette || {};
  const useGoggles = options.goggles !== false;
  const rolledSleeves = Boolean(options.rolledSleeves);
  const hasGroinPad = Boolean(options.groinPad);
  const tacticalStance = options.stance === 'tactical';

  const balaclavaMat = pal.balaclava
    ? new THREE.MeshStandardMaterial({
        map: createKnitBalaclavaTexture(pal.balaclava, 'rgba(70, 80, 96, 0.32)', 'rgba(10, 13, 18, 0.45)', 'rgba(40, 46, 56, 0.22)'),
        roughness: 0.85,
      })
    : new THREE.MeshStandardMaterial({ map: createKnitBalaclavaTexture(), roughness: 0.88 });
  const jacketMat = new THREE.MeshStandardMaterial({
    map: createTacticalFabricTexture(...(pal.jacket || ['#2c3036', '#373c44', '#1d2024'])),
    roughness: 0.82,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    map: createTacticalFabricTexture(...(pal.pants || ['#353940', '#424750', '#23262b'])),
    roughness: 0.85,
  });
  const oliveRigMat = new THREE.MeshStandardMaterial({
    map: createTacticalFabricTexture(...(pal.vest || ['#586340', '#69764d', '#3e462c'])),
    roughness: 0.78,
  });
  const strapMat = new THREE.MeshStandardMaterial({ color: pal.strap ?? 0x3b422b, roughness: 0.8 });
  const gloveMat = pal.glove
    ? new THREE.MeshStandardMaterial({ color: pal.glove, roughness: 0.65 })
    : oliveRigMat;
  const skinMat = new THREE.MeshStandardMaterial({ color: pal.skin ?? 0xc49473, roughness: 0.65 });
  const bootMat = new THREE.MeshStandardMaterial({ color: pal.boot ?? 0x15171a, roughness: 0.75 });
  const holsterMat = pal.holster
    ? new THREE.MeshStandardMaterial({ color: pal.holster, roughness: 0.68 })
    : bootMat;
  const legStrapMat = pal.legStrap
    ? new THREE.MeshStandardMaterial({ color: pal.legStrap, roughness: 0.72 })
    : strapMat;
  const buckleMat = new THREE.MeshStandardMaterial({ color: 0x8b949e, roughness: 0.35, metalness: 0.65 });

  // =========================================================
  // 1. QUADRIL E CINTURÃO TÁTICO (Y = 0.94)
  // =========================================================
  const pelvisGroup = new THREE.Group();
  pelvisGroup.position.set(0, tacticalStance ? 0.91 : 0.94, 0);
  root.add(pelvisGroup);

  const pelvisMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.198, 0.16, 12), pantsMat);
  pelvisMesh.scale.set(1.06, 1.0, 0.74);
  pelvisGroup.add(pelvisMesh);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.435, 0.056, 0.275), strapMat);
  belt.position.set(0, 0.04, 0);
  pelvisGroup.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.062, 0.024), buckleMat);
  buckle.position.set(0, 0.04, 0.138);
  pelvisGroup.add(buckle);

  const sidePouch = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.13, 0.125), oliveRigMat);
  sidePouch.position.set(0.235, -0.01, 0.02);
  pelvisGroup.add(sidePouch);

  if (hasGroinPad) {
    const groinPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.082, 0.165, 8), oliveRigMat);
    groinPlate.scale.set(1.15, 1.0, 0.32);
    groinPlate.position.set(0, -0.065, 0.135);
    groinPlate.rotation.x = -0.08;
    pelvisGroup.add(groinPlate);

    const groinTrim = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.022, 0.045), strapMat);
    groinTrim.position.set(0, 0.012, 0.14);
    pelvisGroup.add(groinTrim);
  }

  // =========================================================
  // 2. TRONCO, JAQUETA CARVÃO E COLETE VERDE-OLIVA
  // =========================================================
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.08, 0);
  pelvisGroup.add(torsoGroup);

  const torsoMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.202, 0.48, 12), jacketMat);
  torsoMesh.scale.set(1.08, 1.0, 0.72);
  torsoMesh.position.set(0, 0.24, 0);
  torsoGroup.add(torsoMesh);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.125, 0.075, 12), jacketMat);
  collar.position.set(0, 0.49, 0);
  torsoGroup.add(collar);

  const vestBody = new THREE.Mesh(new THREE.CylinderGeometry(0.258, 0.216, 0.36, 12), oliveRigMat);
  vestBody.scale.set(1.08, 1.0, 0.76);
  vestBody.position.set(0, 0.215, 0.005);
  torsoGroup.add(vestBody);

  [-1, 1].forEach((side) => {
    const deltoidPad = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), jacketMat);
    deltoidPad.scale.set(1.12, 1.05, 0.95);
    deltoidPad.position.set(side * 0.265, 0.415, 0);
    torsoGroup.add(deltoidPad);
  });

  [-0.145, 0.145].forEach((sx) => {
    const shoulderStrap = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.14, 0.28), strapMat);
    shoulderStrap.position.set(sx, 0.425, 0);
    torsoGroup.add(shoulderStrap);

    if (tacticalStance) {
      const chestBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.026, 0.018), buckleMat);
      chestBuckle.position.set(sx, 0.365, 0.146);
      torsoGroup.add(chestBuckle);
    }
  });

  if (tacticalStance) {
    [-0.125, 0.0, 0.125].forEach((mx) => {
      const magPouch = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.145, 0.056), oliveRigMat);
      magPouch.position.set(mx, 0.155, 0.175);
      torsoGroup.add(magPouch);

      const pouchFlap = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.038, 0.060), strapMat);
      pouchFlap.position.set(mx, 0.215, 0.177);
      torsoGroup.add(pouchFlap);

      const molleBand = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.016, 0.062), buckleMat);
      molleBand.position.set(mx, 0.135, 0.177);
      torsoGroup.add(molleBand);
    });
  } else {
    [-0.148, -0.05, 0.05, 0.148].forEach((mx) => {
      const magPouch = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.145, 0.054), oliveRigMat);
      magPouch.position.set(mx, 0.16, 0.172);
      torsoGroup.add(magPouch);

      const pouchFlap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.058), strapMat);
      pouchFlap.position.set(mx, 0.218, 0.174);
      torsoGroup.add(pouchFlap);
    });
  }

  if (hasGroinPad) {
    const adminPouch = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.095, 0.044), oliveRigMat);
    adminPouch.position.set(0.01, 0.285, 0.174);
    torsoGroup.add(adminPouch);

    const redRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.016, 0.0045, 8, 14),
      new THREE.MeshStandardMaterial({ color: 0xc92a2a, roughness: 0.4 })
    );
    redRing.position.set(0.055, 0.335, 0.188);
    redRing.rotation.y = 0.25;
    torsoGroup.add(redRing);
  }

  if (options.chestMolle) {
    [0.255, 0.29, 0.325].forEach((wy) => {
      const molleStrip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.014, 0.024), strapMat);
      molleStrip.position.set(0, wy, 0.168);
      torsoGroup.add(molleStrip);
    });

    const upperMag = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.085, 0.036), bootMat);
    upperMag.position.set(-0.115, 0.265, 0.168);
    upperMag.rotation.z = 0.08;
    torsoGroup.add(upperMag);

    const sideRadio = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.135, 0.085), bootMat);
    sideRadio.position.set(0.215, 0.205, 0.055);
    torsoGroup.add(sideRadio);
  }

  if (options.chestRigMW19) {
    [0.265, 0.30].forEach((wy) => {
      const chestMolle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.014, 0.022), strapMat);
      chestMolle.position.set(0, wy, 0.170);
      torsoGroup.add(chestMolle);
    });

    const radioBody = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.125, 0.044), bootMat);
    radioBody.position.set(0.185, 0.255, 0.135);
    radioBody.rotation.y = 0.35;
    torsoGroup.add(radioBody);

    const radioAntenna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0035, 0.005, 0.18, 6),
      new THREE.MeshStandardMaterial({ color: 0x141619, roughness: 0.4 })
    );
    radioAntenna.position.set(0.195, 0.395, 0.128);
    radioAntenna.rotation.z = -0.14;
    torsoGroup.add(radioAntenna);

    const idPatch = new THREE.Mesh(
      new THREE.BoxGeometry(0.064, 0.036, 0.008),
      new THREE.MeshStandardMaterial({ color: 0x2f352b, roughness: 0.6 })
    );
    idPatch.position.set(-0.085, 0.315, 0.174);
    torsoGroup.add(idPatch);
  }

  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.14), oliveRigMat);
  backpack.position.set(0, 0.24, -0.205);
  torsoGroup.add(backpack);

  if (options.shellHolder) {
    const shellMat = new THREE.MeshStandardMaterial({ color: 0xb82525, roughness: 0.42 });
    const shellBrassMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.32, metalness: 0.72 });
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.18, 0.028), strapMat);
    strip.position.set(-0.228, 0.215, 0.105);
    strip.rotation.y = -0.52;
    torsoGroup.add(strip);
    for (let i = 0; i < 6; i++) {
      const sy = 0.145 + i * 0.027;
      const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.044, 8), shellMat);
      shell.position.set(-0.238, sy, 0.112);
      shell.rotation.y = -0.52;
      shell.rotation.z = 0.12;
      torsoGroup.add(shell);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.009, 8), shellBrassMat);
      cap.position.set(-0.240, sy - 0.023, 0.113);
      cap.rotation.y = -0.52;
      cap.rotation.z = 0.12;
      torsoGroup.add(cap);
    }
  }

  // =========================================================
  // 3. CABEÇA EM ESCALA REALISTA MW 2019 (Proporção 1:7.5)
  // =========================================================
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.492, 0.004);
  headGroup.scale.setScalar(0.94);
  torsoGroup.add(headGroup);

  const goggleMat = useGoggles
    ? new THREE.MeshStandardMaterial({ map: createGoggleFrameTexture(), roughness: 0.48, metalness: 0.38 })
    : null;
  const browMat = new THREE.MeshBasicMaterial({ color: 0x111315 });
  const skinShadeMat = new THREE.MeshStandardMaterial({ color: 0xa47456, roughness: 0.72 });

  const neckCover = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.106, 0.088, 16), balaclavaMat);
  neckCover.position.set(0, 0.026, -0.002);
  headGroup.add(neckCover);

  const headCore = new THREE.Mesh(new THREE.SphereGeometry(0.118, 18, 16), balaclavaMat);
  headCore.scale.set(0.94, 1.11, 1.00);
  headCore.position.set(0, 0.146, 0.002);
  headGroup.add(headCore);

  const chinRound = new THREE.Mesh(new THREE.SphereGeometry(0.092, 16, 12), balaclavaMat);
  chinRound.scale.set(0.94, 0.88, 1.00);
  chinRound.position.set(0, 0.068, 0.012);
  headGroup.add(chinRound);

  const noseBump = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), balaclavaMat);
  noseBump.scale.set(0.95, 1.22, 1.15);
  noseBump.position.set(0, 0.122, 0.120);
  headGroup.add(noseBump);

  const faceOpening = new THREE.Mesh(
    new THREE.CylinderGeometry(0.116, 0.116, useGoggles ? 0.040 : 0.038, 20, 1, true, -0.62, 1.24),
    skinMat
  );
  faceOpening.scale.set(0.96, 1.0, 1.04);
  faceOpening.position.set(0, 0.156, 0.003);
  headGroup.add(faceOpening);

  const noseBridgeSkin = new THREE.Mesh(new THREE.BoxGeometry(0.017, 0.030, 0.014), skinShadeMat);
  noseBridgeSkin.position.set(0, 0.153, 0.118);
  headGroup.add(noseBridgeSkin);

  if (useGoggles) {
    const frameShape = new THREE.Shape();
    const fw = 0.072, fh = 0.025, fr = 0.010;
    frameShape.moveTo(-fw + fr, -fh);
    frameShape.lineTo(fw - fr, -fh);
    frameShape.quadraticCurveTo(fw, -fh, fw, -fh + fr);
    frameShape.lineTo(fw, fh - fr);
    frameShape.quadraticCurveTo(fw, fh, fw - fr, fh);
    frameShape.lineTo(-fw + fr, fh);
    frameShape.quadraticCurveTo(-fw, fh, -fw, fh - fr);
    frameShape.lineTo(-fw, -fh + fr);
    frameShape.quadraticCurveTo(-fw, -fh, -fw + fr, -fh);

    const holePath = new THREE.Path();
    const hw = 0.059, hh = 0.017, hr = 0.007;
    holePath.moveTo(-hw + hr, -hh);
    holePath.lineTo(hw - hr, -hh);
    holePath.quadraticCurveTo(hw, -hh, hw, -hh + hr);
    holePath.lineTo(hw, hh - hr);
    holePath.quadraticCurveTo(hw, hh, hw - hr, hh);
    holePath.lineTo(-hw + hr, hh);
    holePath.quadraticCurveTo(-hw, hh, -hw, hh - hr);
    holePath.lineTo(-hw, -hh + hr);
    holePath.quadraticCurveTo(-hw, -hh, -hw + hr, -hh);
    frameShape.holes.push(holePath);

    const goggleFrame = new THREE.Mesh(
      new THREE.ExtrudeGeometry(frameShape, {
        depth: 0.012,
        bevelEnabled: true,
        bevelThickness: 0.0024,
        bevelSize: 0.002,
        bevelSegments: 2,
        curveSegments: 12,
      }),
      goggleMat
    );
    goggleFrame.position.set(0, 0.156, 0.112);
    headGroup.add(goggleFrame);
  }

  [-1, 1].forEach((side) => {
    const ex = side * 0.030;

    const browMain = new THREE.Mesh(new THREE.BoxGeometry(0.031, 0.0055, 0.006), browMat);
    browMain.position.set(ex, 0.166, 0.120);
    browMain.rotation.z = side * -0.14;
    headGroup.add(browMain);

    const browTail = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.0045, 0.006), browMat);
    browTail.position.set(ex + side * 0.015, 0.163, 0.119);
    browTail.rotation.z = side * -0.32;
    headGroup.add(browTail);

    const eyeWhite = new THREE.Mesh(
      new THREE.BoxGeometry(0.028, 0.0125, 0.006),
      new THREE.MeshBasicMaterial({ color: 0xeaeef2 })
    );
    eyeWhite.position.set(ex, 0.153, 0.122);
    headGroup.add(eyeWhite);

    const pupil = new THREE.Mesh(
      new THREE.BoxGeometry(0.0145, 0.0125, 0.007),
      new THREE.MeshBasicMaterial({ color: 0x0e1114 })
    );
    pupil.position.set(ex - side * 0.002, 0.153, 0.123);
    headGroup.add(pupil);

    const eyeGlint = new THREE.Mesh(
      new THREE.BoxGeometry(0.004, 0.004, 0.0075),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    eyeGlint.position.set(ex - side * 0.005, 0.1555, 0.1235);
    headGroup.add(eyeGlint);
  });

  if (options.shades) {
    const shadeFrameMat = new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.4, metalness: 0.4 });
    const shadeLensMat = new THREE.MeshStandardMaterial({ color: 0x14181d, roughness: 0.2, metalness: 0.6, transparent: true, opacity: 0.3 });
    const onCap = !!options.cap;

    [-1, 1].forEach((side) => {
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.022, 0.010), shadeLensMat);
      lens.position.set(side * 0.032, onCap ? 0.196 : 0.154, onCap ? 0.104 : 0.128);
      lens.rotation.y = side * -0.18;
      if (onCap) lens.rotation.x = -0.42;
      headGroup.add(lens);

      const temple = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.008, onCap ? 0.075 : 0.105), shadeFrameMat);
      temple.position.set(side * 0.056, onCap ? 0.196 : 0.157, onCap ? 0.055 : 0.068);
      if (onCap) temple.rotation.x = -0.42;
      headGroup.add(temple);
    });

    const noseBridgeBar = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.009, 0.011), shadeFrameMat);
    noseBridgeBar.position.set(0, onCap ? 0.196 : 0.158, onCap ? 0.106 : 0.131);
    if (onCap) noseBridgeBar.rotation.x = -0.42;
    headGroup.add(noseBridgeBar);
  }

  if (options.cap) {
    const capMat = new THREE.MeshStandardMaterial({
      map: createTacticalFabricTexture('#23272c', '#30353c', '#14171a'),
      roughness: 0.68,
    });
    const capDarkMat = new THREE.MeshStandardMaterial({ color: 0x16191d, roughness: 0.62 });

    const capCrown = new THREE.Mesh(new THREE.SphereGeometry(0.123, 18, 14), capMat);
    capCrown.scale.set(1.01, 0.86, 1.07);
    capCrown.position.set(0, 0.192, -0.004);
    headGroup.add(capCrown);

    const capBand = new THREE.Mesh(new THREE.CylinderGeometry(0.121, 0.123, 0.024, 18), capMat);
    capBand.scale.set(1.01, 1.0, 1.07);
    capBand.position.set(0, 0.178, -0.003);
    headGroup.add(capBand);

    const capButton = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.008, 10), capDarkMat);
    capButton.position.set(0, 0.298, -0.004);
    headGroup.add(capButton);

    const capVisor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.118, 0.124, 0.010, 16, 1, false, -0.76, 1.52),
      capDarkMat
    );
    capVisor.position.set(0, 0.182, 0.048);
    capVisor.rotation.x = 0.07;
    headGroup.add(capVisor);
  }

  if (options.shemagh) {
    const shemaghMat = new THREE.MeshStandardMaterial({
      map: createTacticalFabricTexture('#7a6850', '#8f7b5f', '#4e4131'),
      roughness: 0.85,
    });

    const scarfWrap1 = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.024, 8, 18), shemaghMat);
    scarfWrap1.rotation.x = Math.PI / 2 + 0.08;
    scarfWrap1.position.set(0, 0.022, 0.006);
    headGroup.add(scarfWrap1);

    const scarfWrap2 = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.020, 8, 18), shemaghMat);
    scarfWrap2.rotation.x = Math.PI / 2 - 0.06;
    scarfWrap2.position.set(0, 0.046, 0.008);
    headGroup.add(scarfWrap2);
  }

  if (options.helmet) {
    const isFastTan = options.helmetStyle === 'fast_tan';
    const helmetMat = new THREE.MeshStandardMaterial({
      map: isFastTan
        ? createTacticalFabricTexture('#75644c', '#8a765b', '#524635')
        : createTacticalFabricTexture('#3b4657', '#4e5d73', '#222933'),
      roughness: 0.52,
      metalness: 0.18,
    });
    const helmetDarkMat = new THREE.MeshStandardMaterial({ color: 0x1c2129, roughness: 0.55, metalness: 0.35 });

    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.130, 18, 14), helmetMat);
    dome.scale.set(1.06, 0.88, 1.12);
    dome.position.set(0, 0.20, -0.005);
    headGroup.add(dome);

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.126, 0.133, 0.042, 16, 1, true, 0.7, Math.PI * 2 - 1.4),
      helmetMat
    );
    rim.scale.set(1.06, 1.0, 1.12);
    rim.position.set(0, 0.17, -0.005);
    headGroup.add(rim);

    [-1, 1].forEach((side) => {
      const earCut = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.068, 0.095), helmetMat);
      earCut.position.set(side * 0.122, 0.135, -0.012);
      earCut.rotation.z = side * -0.08;
      headGroup.add(earCut);

      const headsetCup = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.024, 12), helmetDarkMat);
      headsetCup.rotation.z = Math.PI / 2;
      headsetCup.position.set(side * 0.129, 0.128, -0.010);
      headGroup.add(headsetCup);

      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.022, 0.125), helmetDarkMat);
      rail.position.set(side * 0.124, 0.174, 0.006);
      rail.rotation.y = side * 0.06;
      headGroup.add(rail);
    });

    const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.052, 0.022), helmetDarkMat);
    shroud.position.set(0, 0.212, 0.118);
    shroud.rotation.x = -0.22;
    headGroup.add(shroud);

    const shroudInner = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, 0.026), buckleMat);
    shroudInner.position.set(0, 0.212, 0.121);
    shroudInner.rotation.x = -0.22;
    headGroup.add(shroudInner);

    const chinStrap = new THREE.Mesh(new THREE.TorusGeometry(0.102, 0.007, 6, 16, Math.PI), helmetDarkMat);
    chinStrap.rotation.x = Math.PI * 0.62;
    chinStrap.position.set(0, 0.105, 0.012);
    headGroup.add(chinStrap);

    if (options.gogglesOnHelmet) {
      const goggleStrap = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.134, 0.024, 18), strapMat);
      goggleStrap.scale.set(1.06, 1.0, 1.12);
      goggleStrap.position.set(0, 0.188, -0.005);
      headGroup.add(goggleStrap);

      const goggleBody = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.044, 0.036), strapMat);
      goggleBody.position.set(0, 0.194, 0.126);
      headGroup.add(goggleBody);

      const amberLens = new THREE.Mesh(
        new THREE.BoxGeometry(0.132, 0.032, 0.039),
        new THREE.MeshStandardMaterial({ color: 0xb86e1e, roughness: 0.18, metalness: 0.65 })
      );
      amberLens.position.set(0, 0.194, 0.128);
      headGroup.add(amberLens);
    }
  }

  // =========================================================
  // 4. BRAÇOS, LUVAS TÁTICAS E MÃO NA ARMA (IK 2 OSSOS)
  // =========================================================
  function buildArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.285, 0.41, 0);

    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.076, 10, 8), jacketMat);
    shoulder.add(shoulderCap);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.070, 0.062, 0.22, 10), jacketMat);
    upperArm.position.set(0, -0.105, 0);
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.22, 0);
    shoulder.add(elbow);

    if (rolledSleeves) {
      const upperSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.068, 0.055, 10), jacketMat);
      upperSleeve.position.set(0, -0.022, 0);
      elbow.add(upperSleeve);

      const rolledCuff = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.013, 8, 14), jacketMat);
      rolledCuff.rotation.x = Math.PI / 2;
      rolledCuff.position.set(0, -0.052, 0);
      elbow.add(rolledCuff);

      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.057, 0.046, 0.145, 10), skinMat);
      forearm.position.set(0, -0.125, 0);
      elbow.add(forearm);
    } else {
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.068, 0.048, 10), jacketMat);
      cuff.position.set(0, -0.018, 0);
      elbow.add(cuff);

      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.048, 0.175, 10), skinMat);
      forearm.position.set(0, -0.105, 0);
      elbow.add(forearm);
    }

    const glove = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.076, 0.096), gloveMat);
    glove.position.set(0, -0.20, 0.005);
    elbow.add(glove);

    if (rolledSleeves) {
      const knucklePad = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.022, 0.098), strapMat);
      knucklePad.position.set(0, -0.195, 0.006);
      elbow.add(knucklePad);
    }

    const fingers = new THREE.Mesh(new THREE.BoxGeometry(0.080, 0.034, 0.084), rolledSleeves ? gloveMat : skinMat);
    fingers.position.set(0, -0.242, 0.012);
    elbow.add(fingers);

    return { shoulder, elbow };
  }

  const leftArm = buildArm(1);
  const rightArm = buildArm(-1);
  torsoGroup.add(leftArm.shoulder);
  torsoGroup.add(rightArm.shoulder);

  rightArm.shoulder.rotation.order = 'YXZ';
  leftArm.shoulder.rotation.order = 'YXZ';

  const UPPER_LEN = 0.22;
  const LOWER_LEN = 0.245;

  const gunMount = new THREE.Group();
  gunMount.position.set(0.02, 0.345, 0.24);
  torsoGroup.add(gunMount);

  const _dir = new THREE.Vector3();
  const _perp = new THREE.Vector3();
  const _aim = new THREE.Vector3();
  const _t1 = new THREE.Vector3();
  const _t2 = new THREE.Vector3();
  const _DOWN = new THREE.Vector3(0, -1, 0);
  const _footBox = new THREE.Box3();

  function aimArmAt(shoulder, elbow, target) {
    _dir.copy(target).sub(shoulder.position);
    const dist = THREE.MathUtils.clamp(
      _dir.length(),
      Math.abs(UPPER_LEN - LOWER_LEN) + 0.02,
      UPPER_LEN + LOWER_LEN - 0.01
    );
    _dir.normalize();
    _perp.copy(_DOWN).addScaledVector(_dir, -_DOWN.dot(_dir));
    if (_perp.lengthSq() < 1e-4) _perp.set(0, 0, 1); else _perp.normalize();
    const alpha = Math.acos(THREE.MathUtils.clamp(
      (UPPER_LEN * UPPER_LEN + dist * dist - LOWER_LEN * LOWER_LEN) / (2 * UPPER_LEN * dist), -1, 1));
    _aim.copy(_dir).multiplyScalar(Math.cos(alpha)).addScaledVector(_perp, Math.sin(alpha));
    shoulder.rotation.y = Math.atan2(-_aim.x, -_aim.z);
    shoulder.rotation.x = Math.acos(THREE.MathUtils.clamp(-_aim.y, -1, 1));
    shoulder.rotation.z = 0;
    const theta = Math.acos(THREE.MathUtils.clamp(
      (UPPER_LEN * UPPER_LEN + LOWER_LEN * LOWER_LEN - dist * dist) / (2 * UPPER_LEN * LOWER_LEN), -1, 1));
    elbow.rotation.set(Math.PI - theta, 0, 0);
  }

  // =========================================================
  // 5. PERNAS, COLDRE, JOELHEIRAS E COTURNOS
  // =========================================================
  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * (tacticalStance ? 0.138 : 0.122), -0.055, 0);

    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(tacticalStance ? 0.104 : 0.102, tacticalStance ? 0.084 : 0.082, 0.41, 10),
      pantsMat
    );
    thigh.scale.set(1.04, 1.0, 1.08);
    thigh.position.set(0, -0.195, 0);
    hip.add(thigh);

    if (tacticalStance) {
      const cargoPocket = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.145, 0.115), pantsMat);
      cargoPocket.position.set(side * 0.092, -0.20, 0.0);
      hip.add(cargoPocket);
    }

    if (side === -1) {
      const holster = new THREE.Mesh(
        new THREE.BoxGeometry(tacticalStance ? 0.058 : 0.056, tacticalStance ? 0.195 : 0.19, tacticalStance ? 0.118 : 0.115),
        holsterMat
      );
      holster.position.set(tacticalStance ? -0.104 : -0.098, -0.185, 0.01);
      hip.add(holster);

      const pistolGrip = new THREE.Mesh(new THREE.BoxGeometry(tacticalStance ? 0.044 : 0.042, 0.072, 0.054), strapMat);
      pistolGrip.position.set(tacticalStance ? -0.104 : -0.098, -0.088, -0.01);
      pistolGrip.rotation.x = -0.3;
      hip.add(pistolGrip);

      if (tacticalStance) {
        [-0.145, -0.225].forEach((sy) => {
          const legStrap = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.096, 0.022, 12), legStrapMat);
          legStrap.position.set(0, sy, 0);
          hip.add(legStrap);
        });
      }
    }

    const knee = new THREE.Group();
    knee.position.set(0, -0.40, 0);
    hip.add(knee);

    if (tacticalStance) {
      const kneeShell = new THREE.Mesh(
        new THREE.CylinderGeometry(0.088, 0.084, 0.105, 12, 1, false, -0.85, 1.7),
        bootMat
      );
      kneeShell.position.set(0, 0.0, 0.022);
      knee.add(kneeShell);

      const kneeStrap = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.084, 0.038, 12), strapMat);
      kneeStrap.position.set(0, 0.0, 0);
      knee.add(kneeStrap);
    } else {
      const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.096, 0.048), bootMat);
      kneePad.position.set(0, 0.0, 0.09);
      knee.add(kneePad);
    }

    const shin = new THREE.Mesh(
      new THREE.CylinderGeometry(tacticalStance ? 0.082 : 0.080, tacticalStance ? 0.068 : 0.066, 0.335, 10),
      pantsMat
    );
    shin.scale.set(1.02, 1.0, 1.06);
    shin.position.set(0, -0.165, 0);
    knee.add(shin);

    const bootCuff = new THREE.Mesh(
      new THREE.CylinderGeometry(tacticalStance ? 0.074 : 0.072, tacticalStance ? 0.078 : 0.076, tacticalStance ? 0.115 : 0.085, 10),
      bootMat
    );
    bootCuff.position.set(0, tacticalStance ? -0.33 : -0.34, 0.005);
    knee.add(bootCuff);

    if (tacticalStance) {
      const lacePanel = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.095, 0.024), strapMat);
      lacePanel.position.set(0, -0.335, 0.076);
      knee.add(lacePanel);
    }

    const bw = tacticalStance ? 0.142 : 0.138;
    const bh = tacticalStance ? 0.084 : 0.082;
    const bl = tacticalStance ? 0.255 : 0.245;
    const bootFoot = new THREE.Group();
    const footCore = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bl * 0.62), bootMat);
    footCore.position.z = -bl * 0.14;
    bootFoot.add(footCore);
    const toeRound = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), bootMat);
    toeRound.scale.set(bw, bh, bl * 0.66);
    toeRound.position.z = bl * 0.24;
    bootFoot.add(toeRound);
    bootFoot.position.set(0, -0.415, tacticalStance ? 0.052 : 0.048);
    knee.add(bootFoot);

    if (tacticalStance) {
      const bootSole = new THREE.Mesh(new THREE.BoxGeometry(0.148, 0.022, 0.264), strapMat);
      bootSole.position.set(0, -0.448, 0.052);
      knee.add(bootSole);
    }

    return { hip, knee };
  }

  const leftLeg = buildLeg(1);
  const rightLeg = buildLeg(-1);
  pelvisGroup.add(leftLeg.hip);
  pelvisGroup.add(rightLeg.hip);

  // =========================================================
  // 6. MÁQUINA DE POSE E ANIMAÇÃO
  // =========================================================
  const baseHipY = tacticalStance ? 0.91 : 0.94;
  const operator = {
    root,
    isBot: true,
    state: 'COMBAT',
    walkPhase: 0,
    recoilTimer: 0,
    weapon: null,

    setWeaponMesh(mesh, { grip, guard, muzzle, mountPos, flip } = {}) {
      for (const c of [...gunMount.children]) gunMount.remove(c);
      this._gripA = this._guardA = this._muzzleA = null;
      this.weapon = null;
      if (!mesh) return;
      mesh.rotation.set(0, flip === false ? 0 : Math.PI, 0);
      mesh.position.set(0, 0, 0);
      gunMount.add(mesh);
      if (mountPos) gunMount.position.copy(mountPos);
      const mk = (p) => { const o = new THREE.Object3D(); o.position.copy(p); mesh.add(o); return o; };
      this._gripA = mk(grip);
      this._guardA = guard ? mk(guard) : null;
      this._muzzleA = mk(new THREE.Vector3(0, 0.005, muzzle));
      this.weapon = mesh;
      this._mountY = gunMount.position.y;
    },

    getMuzzleWorld(out) {
      this.root.updateMatrixWorld(true);
      return out.setFromMatrixPosition(this._muzzleA.matrixWorld);
    },

    _dbg: { leftArm, rightArm, gunMount, torsoGroup },

    triggerFire() {
      this.recoilTimer = 0.09;
      if (this.weapon && this.weapon.triggerBlowback) this.weapon.triggerBlowback();
      else if (this.weapon && this.weapon.triggerFire) this.weapon.triggerFire();
    },

    updateAnimation(dt, speed = 0) {
      const clampedDt = Math.min(dt, 0.05);

      if (this.recoilTimer > 0) {
        this.recoilTimer = Math.max(0, this.recoilTimer - clampedDt);
      }
      const kick = (this.recoilTimer / 0.09) * 0.06;

      if (this.state === 'DOWNED') {
        pelvisGroup.position.y = THREE.MathUtils.lerp(pelvisGroup.position.y, 0.14, clampedDt * 8);
        pelvisGroup.rotation.x = THREE.MathUtils.lerp(pelvisGroup.rotation.x, -0.82, clampedDt * 8);
        pelvisGroup.rotation.z = THREE.MathUtils.lerp(pelvisGroup.rotation.z, 0.08, clampedDt * 8);
        torsoGroup.rotation.x = 0.18;
        headGroup.rotation.x = 0.48;
        leftLeg.hip.rotation.set(-0.70, 0.12, -0.05);
        rightLeg.hip.rotation.set(-0.64, -0.16, 0.05);
        leftLeg.knee.rotation.x = 0.06;
        rightLeg.knee.rotation.x = 0.12;
        leftArm.shoulder.rotation.set(0.55, 0.12, -0.38);
        leftArm.elbow.rotation.set(-0.30, 0, 0);
        rightArm.shoulder.rotation.set(-0.35, -0.15, 0.12);
        rightArm.elbow.rotation.set(-0.55, 0, 0);
        root.updateMatrixWorld(true);
        _footBox.makeEmpty();
        _footBox.expandByObject(leftLeg.hip);
        _footBox.expandByObject(rightLeg.hip);
        const minWorldY = _footBox.min.y - root.position.y;
        if (minWorldY < 0.01) pelvisGroup.position.y += 0.01 - minWorldY;
        return;
      }

      pelvisGroup.rotation.x = THREE.MathUtils.lerp(pelvisGroup.rotation.x, 0, clampedDt * 10);
      pelvisGroup.rotation.y = THREE.MathUtils.lerp(pelvisGroup.rotation.y, 0, clampedDt * 10);
      pelvisGroup.rotation.z = THREE.MathUtils.lerp(pelvisGroup.rotation.z, 0, clampedDt * 10);
      torsoGroup.rotation.x = 0.06;
      torsoGroup.rotation.y = 0.22;
      headGroup.rotation.y = -0.20;
      headGroup.rotation.x = -0.04;

      if (this.weapon) {
        gunMount.rotation.x = -kick * 0.9;
        root.updateMatrixWorld(true);
        torsoGroup.worldToLocal(_t1.setFromMatrixPosition(this._gripA.matrixWorld));
        aimArmAt(rightArm.shoulder, rightArm.elbow, _t1);
        if (this._guardA) {
          torsoGroup.worldToLocal(_t2.setFromMatrixPosition(this._guardA.matrixWorld));
          aimArmAt(leftArm.shoulder, leftArm.elbow, _t2);
        }
      } else {
        rightArm.shoulder.rotation.set(-1.18 - kick * 1.4, -0.18, 0);
        rightArm.elbow.rotation.set(-0.62 + kick, 0, 0);
        leftArm.shoulder.rotation.set(-1.25 - kick, 0.46, 0);
        leftArm.elbow.rotation.set(-0.48, 0, 0);
      }

      if (speed > 0.25) {
        this.walkPhase += clampedDt * (4.2 + speed * 1.4);
        const s = Math.sin(this.walkPhase);
        const c = Math.cos(this.walkPhase);
        const amp = Math.min(0.85, 0.4 + speed * 0.1);
        const kAmp = Math.min(1.15, 0.55 + speed * 0.14);
        const bob = 0.018 + speed * 0.007;

        pelvisGroup.position.y = baseHipY + Math.abs(c) * bob;
        pelvisGroup.rotation.z = s * 0.055;
        pelvisGroup.rotation.y = -s * 0.05;
        torsoGroup.rotation.x = 0.06 + Math.min(0.14, speed * 0.024);
        torsoGroup.rotation.y = 0.22 + s * 0.07;
        headGroup.rotation.y = -0.20 - s * 0.05;
        headGroup.rotation.x = -0.04 - Math.abs(c) * 0.06;
        if (this._mountY !== undefined) gunMount.position.y = this._mountY + Math.abs(c) * 0.014;
        leftLeg.hip.rotation.set(s * amp, 0, s * 0.05);
        leftLeg.knee.rotation.x = Math.max(0, -s) * kAmp;

        rightLeg.hip.rotation.set(-s * amp, 0, -s * 0.05);
        rightLeg.knee.rotation.x = Math.max(0, s) * kAmp;
      } else {
        this.walkPhase += clampedDt * 2.2;
        pelvisGroup.position.y = baseHipY + Math.sin(this.walkPhase) * 0.007;
        if (this._mountY !== undefined) gunMount.position.y = this._mountY;
        if (tacticalStance) {
          leftLeg.hip.rotation.set(-0.08, 0.16, -0.085);
          rightLeg.hip.rotation.set(0.06, -0.16, 0.085);
          leftLeg.knee.rotation.x = 0.18;
          rightLeg.knee.rotation.x = 0.16;
        } else {
          leftLeg.hip.rotation.set(THREE.MathUtils.lerp(leftLeg.hip.rotation.x, -0.06, clampedDt * 10), 0, 0);
          rightLeg.hip.rotation.set(THREE.MathUtils.lerp(rightLeg.hip.rotation.x, 0.08, clampedDt * 10), 0, 0);
          leftLeg.knee.rotation.x = 0.10;
          rightLeg.knee.rotation.x = 0.12;
        }
      }
    },
  };

  return operator;
}
