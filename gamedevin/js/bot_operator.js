import * as THREE from 'three';
import { buildGasMask } from './gasmask.js';

// parâmetros da máscara de gás — gerados no lab/mask.html (aba DEVIN·REF)
const GM_PARAMS = {
  "hood": { "color": 1315860 },
  "face": { "sx": 1.05, "sy": 1.1, "sz": 1.18, "y": 0.15, "z": 0.02 },
  "jaw": { "y": 0.078, "z": 0.048, "rotX": 0.2 },
  "eye": { "spacing": 0.046, "y": 0.178, "z": 0.136, "tilt": 0.17, "rimR": 0.04, "lensR": 0.033, "squashX": 1.05 },
  "snout": { "y": 0.106, "z": 0.142, "rotX": 0.06, "scale": 1.32 },
  "filter": { "x": 0.052, "y": 0.07, "z": 0.114, "rotX": -0.4, "rotZ": 0.8, "r": 0.048, "h": 0.07 },
  "valveL": { "x": -0.052, "y": 0.09 },
  "valveR": { "x": 0.046, "y": 0.088 },
  "colors": {
    "mask": 2237982, "trim": 3027497, "filter": 4870707, "glass": 922125,
    "glassOpacity": 0.78, "glassGlow": 0.06, "strap": 2566945, "rivet": 6054487
  },
  "hidden": [
    "GM_EyeL_Eyeball", "GM_EyeL_Iris", "GM_EyeL_Pupil", "GM_EyeL_Glint",
    "GM_EyeR_Eyeball", "GM_EyeR_Iris", "GM_EyeR_Pupil", "GM_EyeR_Glint"
  ],
  "moves": {
    "GM_EyeL_Lens": [0, 0, 0.005],
    "GM_EyeR_Lens": [0, 0, 0.005]
  }
};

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


export function createColdWarOperatorMesh(options = {}) {
  const root = new THREE.Group();
  root.name = options.name || 'BotOperator_ColdWar';
  const pal = options.palette || {};
  const useGoggles = options.goggles !== false;
  const rolledSleeves = Boolean(options.rolledSleeves);
  const fullSleeves = Boolean(options.fullSleeves);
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

  if (options.epaulettes) {
    const epMat = new THREE.MeshStandardMaterial({ color: 0xc22f2f, roughness: 0.5 });
    const epDarkMat = new THREE.MeshStandardMaterial({ color: 0x7a1e1e, roughness: 0.55 });
    [-1, 1].forEach((side) => {
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.014, 0.132), epMat);
      board.position.set(side * 0.272, 0.470, -0.004);
      board.rotation.z = side * 0.30;
      torsoGroup.add(board);

      const epStripe = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.016, 0.104), epDarkMat);
      epStripe.position.set(side * 0.272, 0.471, -0.004);
      epStripe.rotation.z = side * 0.30;
      torsoGroup.add(epStripe);

      const epButton = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.008, 8), buckleMat);
      epButton.position.set(side * 0.266, 0.476, 0.052);
      torsoGroup.add(epButton);
    });
  }

  if (options.yStraps) {
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x4e3f2c, roughness: 0.6 });
    [-1, 1].forEach((side) => {
      const frontY = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.30, 0.014), strapMat);
      frontY.position.set(side * 0.105, 0.315, 0.158);
      frontY.rotation.z = -side * 0.16;
      torsoGroup.add(frontY);

      const backX = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.34, 0.014), strapMat);
      backX.position.set(side * 0.070, 0.270, -0.158);
      backX.rotation.z = side * 0.62;
      torsoGroup.add(backX);
    });
    const chestStrap = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.030, 0.016), leatherMat);
    chestStrap.position.set(0, 0.275, 0.175);
    torsoGroup.add(chestStrap);
  }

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

  const swatV2 = !!options.swatKitV2;
  if (tacticalStance) {
    if (swatV2) {
      // bolsa única de pentes (triple-mag carrier) — pentes enquadrados dentro
      const magBag = new THREE.Mesh(new THREE.BoxGeometry(0.345, 0.15, 0.062), oliveRigMat);
      magBag.position.set(0, 0.157, 0.168);
      torsoGroup.add(magBag);

      const bagFlap = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.042, 0.066), strapMat);
      bagFlap.position.set(0, 0.228, 0.170);
      torsoGroup.add(bagFlap);

      // topo dos pentes saindo da bolsa + divisórias + lingueta
      [-0.125, 0.0, 0.125].forEach((mx) => {
        const magTop = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.03, 0.046), bootMat);
        magTop.position.set(mx, 0.236, 0.170);
        torsoGroup.add(magTop);
        const tab = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.034, 0.006), buckleMat);
        tab.position.set(mx, 0.243, 0.198);
        torsoGroup.add(tab);
      });
      [-0.0625, 0.0625].forEach((dx) => {
        const seam = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.118, 0.006), strapMat);
        seam.position.set(dx, 0.155, 0.199);
        torsoGroup.add(seam);
      });
      const bagMolle = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.014, 0.005), buckleMat);
      bagMolle.position.set(0, 0.116, 0.199);
      torsoGroup.add(bagMolle);
    } else {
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
    }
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

  if (options.usFlag) {
    const fc = document.createElement('canvas');
    fc.width = 64; fc.height = 42;
    const fx = fc.getContext('2d');
    for (let i = 0; i < 7; i++) { fx.fillStyle = i % 2 ? '#b0aa9a' : '#7a3034'; fx.fillRect(0, i * 6, 64, 6); }
    fx.fillStyle = '#2c3450'; fx.fillRect(0, 0, 26, 24);
    fx.fillStyle = '#c4c0b2';
    for (let r = 0; r < 4; r++) for (let s = 0; s < 5; s++) fx.fillRect(3 + s * 5, 3 + r * 5, 2, 2);
    fx.strokeStyle = '#1c1f24'; fx.lineWidth = 4; fx.strokeRect(2, 2, 60, 38);
    const flagTex = new THREE.CanvasTexture(fc);
    flagTex.colorSpace = THREE.SRGBColorSpace;
    const flagPatch = new THREE.Mesh(
      new THREE.PlaneGeometry(0.054, 0.036),
      new THREE.MeshStandardMaterial({ map: flagTex, roughness: 0.9, metalness: 0.0 })
    );
    flagPatch.name = 'UsFlagPatch';
    flagPatch.position.set(-0.088, 0.335, 0.143);
    flagPatch.rotation.y = -0.12;
    torsoGroup.add(flagPatch);

    const shoulderFlag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.048, 0.032),
      flagPatch.material
    );
    shoulderFlag.name = 'UsFlagPatch_Shoulder';
    shoulderFlag.position.set(-0.302, 0.365, 0.012);
    shoulderFlag.rotation.y = -Math.PI / 2;
    shoulderFlag.rotation.z = 0.06;
    torsoGroup.add(shoulderFlag);
  }

  if (options.sovFlag) {
    const fc = document.createElement('canvas');
    fc.width = 64; fc.height = 42;
    const fx = fc.getContext('2d');
    fx.fillStyle = '#a51f1f'; fx.fillRect(0, 0, 64, 42);
    fx.fillStyle = '#d8b23c';
    const star = (cx, cy, r) => {
      fx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
        i ? fx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : fx.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      }
      fx.closePath(); fx.fill();
    };
    star(14, 9, 5);
    fx.strokeStyle = '#d8b23c'; fx.lineWidth = 2.5;
    fx.beginPath(); fx.arc(11, 20, 7, Math.PI * 1.08, Math.PI * 1.95); fx.stroke();
    fx.fillStyle = '#d8b23c';
    fx.save(); fx.translate(14, 21); fx.rotate(-0.7);
    fx.fillRect(-1.2, -8, 2.4, 16); fx.fillRect(-5, -9.5, 10, 3.5);
    fx.restore();
    fx.strokeStyle = '#1c1f24'; fx.lineWidth = 4; fx.strokeRect(2, 2, 60, 38);
    const flagTex = new THREE.CanvasTexture(fc);
    flagTex.colorSpace = THREE.SRGBColorSpace;
    const sovPatch = new THREE.Mesh(
      new THREE.PlaneGeometry(0.054, 0.036),
      new THREE.MeshStandardMaterial({ map: flagTex, roughness: 0.9, metalness: 0.0 })
    );
    sovPatch.name = 'SovFlagPatch';
    sovPatch.position.set(0.06, 0.435, 0.152);
    sovPatch.rotation.y = 0.1;
    torsoGroup.add(sovPatch);

    const sovShoulder = new THREE.Mesh(
      new THREE.PlaneGeometry(0.048, 0.032),
      sovPatch.material
    );
    sovShoulder.name = 'SovFlagPatch_Shoulder';
    sovShoulder.position.set(-0.302, 0.365, 0.012);
    sovShoulder.rotation.y = -Math.PI / 2;
    sovShoulder.rotation.z = 0.06;
    torsoGroup.add(sovShoulder);
  }

  if (options.spetsnazRig) {
    // Center chest crimson & gold shield emblem patch
    const sc = document.createElement('canvas');
    sc.width = 128; sc.height = 128;
    const sx = sc.getContext('2d');
    sx.clearRect(0, 0, 128, 128);
    sx.beginPath();
    sx.moveTo(22, 16);
    sx.lineTo(106, 16);
    sx.lineTo(102, 70);
    sx.quadraticCurveTo(96, 102, 64, 118);
    sx.quadraticCurveTo(32, 102, 26, 70);
    sx.closePath();
    sx.fillStyle = '#6d1616';
    sx.fill();
    sx.strokeStyle = '#c89b3c';
    sx.lineWidth = 7;
    sx.stroke();
    sx.strokeStyle = '#c89b3c';
    sx.lineWidth = 4;
    sx.beginPath();
    sx.arc(64, 58, 22, 0, Math.PI * 2);
    sx.stroke();
    sx.fillStyle = '#c89b3c';
    sx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 7 : 16;
      i ? sx.lineTo(64 + Math.cos(a) * rr, 58 + Math.sin(a) * rr) : sx.moveTo(64 + Math.cos(a) * rr, 58 + Math.sin(a) * rr);
    }
    sx.closePath();
    sx.fill();
    const shieldTex = new THREE.CanvasTexture(sc);
    shieldTex.colorSpace = THREE.SRGBColorSpace;
    const shieldPatch = new THREE.Mesh(
      new THREE.PlaneGeometry(0.098, 0.110),
      new THREE.MeshStandardMaterial({
        map: shieldTex, transparent: true, side: THREE.DoubleSide,
        roughness: 0.65, metalness: 0.15,
        emissiveMap: shieldTex, emissive: 0xffffff, emissiveIntensity: 0.48,
      })
    );
    shieldPatch.name = 'Spetsnaz_ShieldPatch';
    shieldPatch.position.set(0, 0.342, 0.218);
    torsoGroup.add(shieldPatch);

    // Inverted combat knife in sheath on left upper chest
    const knifeGroup = new THREE.Group();
    knifeGroup.name = 'Spetsnaz_ChestKnife';
    knifeGroup.position.set(0.118, 0.372, 0.206);
    knifeGroup.rotation.set(0.08, 0.28, -0.18);
    const sheathMat = new THREE.MeshStandardMaterial({ color: 0x2c323b, roughness: 0.55, metalness: 0.32 });
    const knifeSheath = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.165, 0.022), sheathMat);
    knifeSheath.position.set(0, 0.052, 0);
    knifeGroup.add(knifeSheath);
    const knifeGuard = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.012, 0.026), buckleMat);
    knifeGuard.position.set(0, -0.036, 0);
    knifeGroup.add(knifeGuard);
    const knifeGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.088, 10), bootMat);
    knifeGrip.position.set(0, -0.082, 0);
    knifeGroup.add(knifeGrip);
    torsoGroup.add(knifeGroup);

    // Tactical radio on right chest
    const radioGroup = new THREE.Group();
    radioGroup.name = 'Spetsnaz_ChestRadio';
    radioGroup.position.set(-0.128, 0.345, 0.208);
    radioGroup.rotation.set(0.06, -0.30, 0.10);
    const radioBody = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.122, 0.042), sheathMat);
    radioGroup.add(radioBody);
    const radioScreen = new THREE.Mesh(
      new THREE.BoxGeometry(0.044, 0.028, 0.004),
      new THREE.MeshStandardMaterial({ color: 0x3b4d56, roughness: 0.3 })
    );
    radioScreen.position.set(0, 0.022, 0.021);
    radioGroup.add(radioScreen);
    const radioKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.014, 8), buckleMat);
    radioKnob.position.set(0.016, 0.065, 0);
    radioGroup.add(radioKnob);
    const radioAnt = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0035, 0.155, 6), bootMat);
    radioAnt.position.set(-0.020, 0.132, 0);
    radioGroup.add(radioAnt);
    torsoGroup.add(radioGroup);

    // 4 rifle magazine pouches across lower front chest
    [-0.105, -0.035, 0.035, 0.105].forEach((px, idx) => {
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.122, 0.046), oliveRigMat);
      pouch.position.set(px, 0.148, 0.196 - Math.abs(px) * 0.16);
      pouch.rotation.y = px * 1.2;
      torsoGroup.add(pouch);
      const magTop = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.036, 0.028), buckleMat);
      magTop.position.set(px, 0.214, 0.194 - Math.abs(px) * 0.16);
      magTop.rotation.y = px * 1.2;
      magTop.name = 'Spetsnaz_Mag_' + idx;
      torsoGroup.add(magTop);
    });
  }
  if (options.shellHolder && !swatV2) {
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

  // kit v2 do SWAT: munição de escopeta centralizada no peito + alicate multi-ferramenta
  if (swatV2) {
    const shellMatV2 = new THREE.MeshStandardMaterial({ color: 0xb82525, roughness: 0.42 });
    const shellBrassV2 = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.32, metalness: 0.72 });
    const steelV2 = new THREE.MeshStandardMaterial({ color: 0x9aa2ab, roughness: 0.35, metalness: 0.75 });

    // tira elástica horizontal com 6 cartuchos deitados — peito alto-esquerdo, deitada na curva do colete
    const shellBandG = new THREE.Group();
    shellBandG.position.set(-0.125, 0.298, 0.163);
    shellBandG.rotation.y = 0.32;
    torsoGroup.add(shellBandG);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.036, 0.026), strapMat);
    shellBandG.add(band);
    for (let i = 0; i < 6; i++) {
      const sx = -0.0625 + i * 0.0265;
      const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.040, 8), shellMatV2);
      shell.position.set(sx, 0, 0.019);
      shell.rotation.z = Math.PI / 2;
      shellBandG.add(shell);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.009, 8), shellBrassV2);
      cap.position.set(sx - 0.0245, 0, 0.019);
      cap.rotation.z = Math.PI / 2;
      shellBandG.add(cap);
    }

    // alicate multi-ferramenta: bolsinha no peito dir. com as duas hastes de aço pra fora
    const plierPouch = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.068, 0.026), strapMat);
    plierPouch.position.set(0.152, 0.243, 0.163);
    plierPouch.rotation.y = 0.20;
    torsoGroup.add(plierPouch);
    const plierH1 = new THREE.Mesh(new THREE.BoxGeometry(0.0075, 0.052, 0.009), steelV2);
    plierH1.position.set(0.147, 0.288, 0.166);
    plierH1.rotation.z = 0.14;
    torsoGroup.add(plierH1);
    const plierH2 = new THREE.Mesh(new THREE.BoxGeometry(0.0075, 0.052, 0.009), steelV2);
    plierH2.position.set(0.157, 0.288, 0.164);
    plierH2.rotation.z = -0.14;
    torsoGroup.add(plierH2);
    const plierPivot = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.006, 8), steelV2);
    plierPivot.position.set(0.152, 0.312, 0.165);
    plierPivot.rotation.x = Math.PI / 2;
    torsoGroup.add(plierPivot);
    const plierJaw = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.016, 0.007), steelV2);
    plierJaw.position.set(0.152, 0.318, 0.165);
    torsoGroup.add(plierJaw);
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

  if (options.gasMask) {
    neckCover.visible = false;
    headCore.visible = false;
    chinRound.visible = false;
    noseBump.visible = false;
    const gm = buildGasMask(options.gasMaskParams || GM_PARAMS);
    gm.position.set(0, 0.52, 0);
    torsoGroup.add(gm);
  } else {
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

  if (options.halfMask) {
    const halfMaskMat = new THREE.MeshStandardMaterial({ color: 0x23262c, roughness: 0.5, metalness: 0.25 });
    const maskShell = new THREE.Mesh(new THREE.SphereGeometry(0.078, 14, 10), halfMaskMat);
    maskShell.scale.set(1.02, 0.80, 0.52);
    maskShell.position.set(0, 0.070, 0.098);
    maskShell.name = 'HalfMask_Shell';
    headGroup.add(maskShell);

    const maskNose = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.052, 0.022), halfMaskMat);
    maskNose.position.set(0, 0.112, 0.112);
    maskNose.rotation.x = 0.34;
    headGroup.add(maskNose);

    [-1, 1].forEach((side) => {
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.052, 0.062), halfMaskMat);
      cheek.position.set(side * 0.082, 0.062, 0.072);
      cheek.rotation.y = side * 0.38;
      headGroup.add(cheek);
    });

    const chinCup = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 8), halfMaskMat);
    chinCup.scale.set(1.0, 0.62, 0.75);
    chinCup.position.set(0, 0.022, 0.086);
    headGroup.add(chinCup);

    const ventMat = new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.7 });
    for (let i = 0; i < 3; i++) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.004, 0.006), ventMat);
      vent.position.set(0, 0.038 + i * 0.010, 0.118);
      headGroup.add(vent);
    }

    const maskStrap = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.007, 6, 18), halfMaskMat);
    maskStrap.rotation.x = Math.PI / 2;
    maskStrap.scale.set(1.0, 1.06, 1.0);
    maskStrap.position.set(0, 0.078, -0.004);
    headGroup.add(maskStrap);
  }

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
  }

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

  if (options.ushanka) {
    const furMat = new THREE.MeshStandardMaterial({
      map: createTacticalFabricTexture('#4a4238', '#5a5145', '#332d25'),
      roughness: 0.95,
    });
    const furDark = new THREE.MeshStandardMaterial({ color: 0x3a332b, roughness: 0.92 });
    // coroa de touca: cilindro de pelo + topo levemente abaulado (não casco)
    const crownSide = new THREE.Mesh(new THREE.CylinderGeometry(0.124, 0.13, 0.075, 18), furMat);
    crownSide.scale.set(1.0, 1, 1.05);
    crownSide.position.set(0, 0.185, -0.004);
    headGroup.add(crownSide);
    const crownTop = new THREE.Mesh(new THREE.SphereGeometry(0.124, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), furMat);
    crownTop.scale.set(1.0, 0.75, 1.05);
    crownTop.position.set(0, 0.22, -0.004);
    headGroup.add(crownTop);
    // aba frontal de pelo
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.126, 0.128, 0.05, 18), furDark);
    brim.scale.set(1.02, 1, 1.06);
    brim.position.set(0, 0.168, -0.002);
    headGroup.add(brim);
    // orelheiras amarradas nas laterais
    for (const s of [-1, 1]) {
      const flap = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), furMat);
      flap.scale.set(0.6, 1.1, 0.9);
      flap.position.set(0.118 * s, 0.19, -0.005);
      flap.rotation.z = -0.35 * s;
      headGroup.add(flap);
    }
    // insígnia: disco vermelho + estrela dourada
    const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.006, 14), new THREE.MeshStandardMaterial({ color: 0xa32020, roughness: 0.45 }));
    badge.rotation.x = Math.PI / 2 - 0.12;
    badge.position.set(0, 0.172, 0.127);
    headGroup.add(badge);
    const badgeStar = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.004, 5), new THREE.MeshStandardMaterial({ color: 0xd8b23c, roughness: 0.4 }));
    badgeStar.rotation.x = Math.PI / 2 - 0.12;
    badgeStar.position.set(0, 0.173, 0.13);
    headGroup.add(badgeStar);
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
    const isSteelPot = options.helmetStyle === 'steel_pot';
    const helmetMat = new THREE.MeshStandardMaterial({
      map: createTacticalFabricTexture(
        ...(pal.helmet || (isFastTan ? ['#75644c', '#8a765b', '#524635'] : ['#3b4657', '#4e5d73', '#222933']))
      ),
      roughness: 0.52,
      metalness: 0.18,
    });
    const helmetDarkMat = new THREE.MeshStandardMaterial({ color: 0x1c2129, roughness: 0.55, metalness: 0.35 });

    const dome = new THREE.Mesh(new THREE.SphereGeometry(isSteelPot ? 0.140 : 0.130, 18, 14), helmetMat);
    dome.scale.set(1.06, isSteelPot ? 0.80 : 0.88, 1.12);
    dome.position.set(0, isSteelPot ? 0.196 : 0.20, -0.005);
    headGroup.add(dome);

    if (isSteelPot) {
      const brim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.142, 0.154, 0.032, 18, 1, true),
        helmetMat
      );
      brim.scale.set(1.06, 1.0, 1.12);
      brim.position.set(0, 0.148, -0.005);
      headGroup.add(brim);

      const potStrap = new THREE.Mesh(new THREE.TorusGeometry(0.104, 0.006, 6, 16, Math.PI), helmetDarkMat);
      potStrap.rotation.x = Math.PI * 0.62;
      potStrap.position.set(0, 0.102, 0.012);
      headGroup.add(potStrap);
    } else {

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

    if (options.helmetLight) {
      const lightBracket = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.024, 0.034), helmetDarkMat);
      lightBracket.position.set(-0.126, 0.172, 0.062);
      headGroup.add(lightBracket);
      const lightBody = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.056, 10), helmetDarkMat);
      lightBody.rotation.x = Math.PI / 2;
      lightBody.position.set(-0.138, 0.182, 0.068);
      lightBody.name = 'HelmetLight';
      headGroup.add(lightBody);
      const lightLens = new THREE.Mesh(
        new THREE.CylinderGeometry(0.011, 0.011, 0.006, 10),
        new THREE.MeshStandardMaterial({ color: 0xd8e4f0, roughness: 0.15, metalness: 0.3, emissive: 0x8a98b0, emissiveIntensity: 0.35 })
      );
      lightLens.rotation.x = Math.PI / 2;
      lightLens.position.set(-0.138, 0.182, 0.097);
      headGroup.add(lightLens);
    }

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
        new THREE.MeshStandardMaterial({ color: options.goggleLens || 0xb86e1e, roughness: 0.1, metalness: 0.9 })
      );
      amberLens.position.set(0, 0.194, 0.128);
      headGroup.add(amberLens);
    }
    }
  }

  if (options.tacticalHeadset) {
    const hsMat = new THREE.MeshStandardMaterial({ color: 0x1a1e23, roughness: 0.48, metalness: 0.28 });
    const hsBand = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.014, 8, 22, Math.PI), hsMat);
    hsBand.position.set(0, 0.156, 0.002);
    hsBand.name = 'Headset_Band';
    headGroup.add(hsBand);

    [-1, 1].forEach((side) => {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.048, 0.032, 14), hsMat);
      cup.rotation.z = Math.PI / 2;
      cup.scale.set(1.18, 1.0, 0.88);
      cup.position.set(side * 0.118, 0.140, 0.002);
      cup.name = side > 0 ? 'Headset_CupL' : 'Headset_CupR';
      headGroup.add(cup);

      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.056, 0.016), buckleMat);
      bracket.position.set(side * 0.124, 0.172, 0.002);
      bracket.rotation.z = side * 0.18;
      headGroup.add(bracket);
    });

    const micBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.125, 8), hsMat);
    micBoom.rotation.x = Math.PI / 2;
    micBoom.rotation.z = 0.46;
    micBoom.position.set(0.086, 0.098, 0.072);
    headGroup.add(micBoom);

    const micTip = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), bootMat);
    micTip.position.set(0.048, 0.092, 0.122);
    headGroup.add(micTip);
  }

  // =========================================================
  // 4. BRAÇOS, LUVAS TÁTICAS E MÃO NA ARMA (IK 2 OSSOS)
  // =========================================================
  let ussrArmFlagMat = null;
  if (options.ussrArmFlag) {
    const fc = document.createElement('canvas');
    fc.width = 128; fc.height = 84;
    const fx = fc.getContext('2d');
    fx.fillStyle = '#c4191e';
    fx.fillRect(0, 0, 128, 84);
    for (let i = 0; i < 180; i++) {
      fx.fillStyle = i % 2 ? 'rgba(20, 4, 4, 0.14)' : 'rgba(255, 160, 140, 0.08)';
      fx.fillRect((i * 29) % 128, (i * 19) % 84, 3, 2);
    }
    // Gold 5-pointed star in upper-left canton
    fx.fillStyle = '#f2c94c';
    fx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 4.5 : 10.5;
      i ? fx.lineTo(28 + Math.cos(a) * rr, 18 + Math.sin(a) * rr) : fx.moveTo(28 + Math.cos(a) * rr, 18 + Math.sin(a) * rr);
    }
    fx.closePath();
    fx.fill();
    // Gold sickle arc
    fx.strokeStyle = '#f2c94c';
    fx.lineWidth = 5;
    fx.beginPath();
    fx.arc(27, 41, 14, Math.PI * 1.15, Math.PI * 0.25);
    fx.stroke();
    // Gold sickle handle
    fx.fillStyle = '#f2c94c';
    fx.save();
    fx.translate(15, 53);
    fx.rotate(-0.78);
    fx.fillRect(-3, -6, 6, 14);
    fx.restore();
    // Gold hammer crossed over sickle
    fx.save();
    fx.translate(29, 43);
    fx.rotate(-0.78);
    fx.fillRect(-2.6, -15, 5.2, 32);
    fx.fillRect(-10, -18, 20, 7.5);
    fx.restore();
    // Stitched dark Velcro border
    fx.strokeStyle = '#181a1e';
    fx.lineWidth = 6;
    fx.strokeRect(3, 3, 122, 78);

    const flagTex = new THREE.CanvasTexture(fc);
    flagTex.colorSpace = THREE.SRGBColorSpace;
    ussrArmFlagMat = new THREE.MeshStandardMaterial({
      map: flagTex, side: THREE.DoubleSide, roughness: 0.72, metalness: 0.05,
      emissiveMap: flagTex, emissive: 0xffffff, emissiveIntensity: 0.55,
    });

    // Shoulder / upper-arm Soviet Union flag patches on both outer deltoids
    [-1, 1].forEach((side) => {
      const shoulderPatch = new THREE.Mesh(new THREE.PlaneGeometry(0.088, 0.058), ussrArmFlagMat);
      shoulderPatch.name = side > 0 ? 'USSRFlagPatch_ArmL' : 'USSRFlagPatch_ArmR';
      shoulderPatch.position.set(side * 0.354, 0.405, 0.036);
      shoulderPatch.rotation.y = side * 1.12;
      shoulderPatch.rotation.z = side * -0.08;
      torsoGroup.add(shoulderPatch);
    });
  }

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
    } else if (fullSleeves) {
      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.050, 0.195, 10), jacketMat);
      forearm.position.set(0, -0.098, 0);
      elbow.add(forearm);
    } else {
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.068, 0.048, 10), jacketMat);
      cuff.position.set(0, -0.018, 0);
      elbow.add(cuff);

      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.048, 0.175, 10), skinMat);
      forearm.position.set(0, -0.105, 0);
      elbow.add(forearm);
    }

    if (side === 1 && options.wristWatch) {
      const watchBand = new THREE.Mesh(new THREE.CylinderGeometry(0.057, 0.058, 0.026, 12), strapMat);
      watchBand.position.set(0, -0.152, 0);
      elbow.add(watchBand);
      const watchCase = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.012, 12), bootMat);
      watchCase.rotation.x = Math.PI / 2;
      watchCase.position.set(0, -0.152, 0.052);
      elbow.add(watchCase);
      const watchDial = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 0.013, 12),
        new THREE.MeshStandardMaterial({ color: 0x2e3844, roughness: 0.3, metalness: 0.4 })
      );
      watchDial.rotation.x = Math.PI / 2;
      watchDial.position.set(0, -0.152, 0.055);
      elbow.add(watchDial);
    }

    const glove = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.076, 0.096), gloveMat);
    glove.position.set(0, -0.20, 0.005);
    elbow.add(glove);

    if (rolledSleeves) {
      const knucklePad = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.022, 0.098), strapMat);
      knucklePad.position.set(0, -0.195, 0.006);
      elbow.add(knucklePad);
    }

    const fingers = new THREE.Mesh(new THREE.BoxGeometry(0.080, 0.034, 0.084), (rolledSleeves || fullSleeves) ? gloveMat : skinMat);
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
