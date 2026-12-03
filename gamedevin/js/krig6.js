import * as THREE from 'three';

let _krigAudioCtx = null;
function getKrigAudioCtx() {
  if (!_krigAudioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) _krigAudioCtx = new Ctx();
  }
  if (_krigAudioCtx && _krigAudioCtx.state === 'suspended') {
    _krigAudioCtx.resume().catch(() => {});
  }
  return _krigAudioCtx;
}

function playKrigClick(freqStart, freqEnd, delay, duration, gainPeak) {
  const ctx = getKrigAudioCtx();
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freqStart, t);
  osc.frequency.exponentialRampToValueAtTime(freqEnd, t + duration);
  gain.gain.setValueAtTime(0.001, t);
  gain.gain.linearRampToValueAtTime(gainPeak, t + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration + 0.01);
}

function playKrigEquipSound() {
  playKrigClick(820, 360, 0.04, 0.05, 0.09);
  playKrigClick(1620, 680, 0.28, 0.065, 0.14);
  playKrigClick(2380, 910, 0.46, 0.055, 0.16);
}

function playKrigReloadSound() {
  playKrigClick(1040, 420, 0.16, 0.055, 0.12);
  playKrigClick(780, 1380, 0.88, 0.06, 0.16);
  playKrigClick(2480, 980, 1.42, 0.055, 0.18);
}

function drawStarPath(ctx, cx, cy, spikes, outerR, innerR) {
  let rot = -Math.PI / 2;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
  for (let i = 0; i < spikes; i++) {
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
  }
  ctx.closePath();
}

function createKrigOliveTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#495244');
  grad.addColorStop(0.28, '#384035');
  grad.addColorStop(0.75, '#2b3129');
  grad.addColorStop(1, '#1f241e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  for (let i = 0; i < 900; i++) {
    const x = (i * 71) % 256;
    const y = (i * 41) % 128;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(14, 17, 13, 0.26)' : 'rgba(162, 174, 152, 0.09)';
    ctx.fillRect(x, y, 4, 1);
  }

  ctx.fillStyle = 'rgba(218, 214, 176, 0.58)';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('-07', 58, 34);
  ctx.fillStyle = 'rgba(202, 206, 188, 0.36)';
  ctx.font = 'bold 7px monospace';
  ctx.fillText('K.05-06-9-6', 44, 44);

  return new THREE.CanvasTexture(canvas);
}

function createKrigPolymerTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#3a4042');
  grad.addColorStop(0.5, '#2c3133');
  grad.addColorStop(1, '#202426');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  for (let i = 0; i < 600; i++) {
    const x = (i * 53) % 128;
    const y = (i * 37) % 128;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(12, 14, 16, 0.22)' : 'rgba(140, 150, 154, 0.08)';
    ctx.fillRect(x, y, 2, 2);
  }

  return new THREE.CanvasTexture(canvas);
}

function createKrigMagTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, '#2a2f36');
  grad.addColorStop(0.45, '#464f5a');
  grad.addColorStop(0.75, '#333942');
  grad.addColorStop(1, '#22262c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  for (let i = 0; i < 420; i++) {
    const x = (i * 47) % 128;
    const y = (i * 29) % 128;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(14, 16, 20, 0.20)' : 'rgba(182, 194, 208, 0.13)';
    ctx.fillRect(x, y, 2, 5);
  }

  return new THREE.CanvasTexture(canvas);
}

function createEstrelaWhiteTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#dde2e6');
  grad.addColorStop(0.35, '#c4cbd1');
  grad.addColorStop(0.75, '#a9b1b8');
  grad.addColorStop(1, '#8a9299');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  for (let i = 0; i < 1100; i++) {
    const x = (i * 67) % 256;
    const y = (i * 43) % 128;
    ctx.fillStyle = i % 4 === 0 ? 'rgba(42, 34, 30, 0.24)' : 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(x, y, 6, 1);
  }
  for (let i = 0; i < 24; i++) {
    const x = (i * 37 + 11) % 240;
    const y = (i * 23) % 110;
    ctx.fillStyle = 'rgba(72, 58, 50, 0.18)';
    ctx.fillRect(x, y, 18, 2);
  }

  return new THREE.CanvasTexture(canvas);
}

function createEstrelaRedTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#b8181d');
  grad.addColorStop(0.45, '#921116');
  grad.addColorStop(0.85, '#6d0b0f');
  grad.addColorStop(1, '#4f080b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  for (let i = 0; i < 900; i++) {
    const x = (i * 59) % 256;
    const y = (i * 37) % 128;
    ctx.fillStyle = i % 5 === 0 ? 'rgba(18, 12, 12, 0.30)' : i % 7 === 0 ? 'rgba(215, 210, 200, 0.18)' : 'rgba(130, 18, 22, 0.22)';
    ctx.fillRect(x, y, 4, 2);
  }

  return new THREE.CanvasTexture(canvas);
}

function createEstrelaChromeMagTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, '#8e97a1');
  grad.addColorStop(0.32, '#dce2e8');
  grad.addColorStop(0.60, '#b5bec8');
  grad.addColorStop(1, '#7c858f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  for (let i = 0; i < 420; i++) {
    const x = (i * 41) % 128;
    const y = (i * 29) % 128;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(30, 34, 40, 0.16)' : 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(x, y, 2, 7);
  }

  return new THREE.CanvasTexture(canvas);
}

function createEstrelaTapeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#6f1a1d';
  ctx.fillRect(0, 0, 128, 128);

  for (let y = 0; y < 128; y += 16) {
    ctx.fillStyle = 'rgba(24, 6, 8, 0.35)';
    ctx.fillRect(0, y, 128, 2);
    ctx.fillStyle = 'rgba(180, 62, 62, 0.14)';
    ctx.fillRect(0, y + 3, 128, 4);
  }
  for (let i = 0; i < 700; i++) {
    const x = (i * 31) % 128;
    const y = (i * 47) % 128;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(20, 8, 8, 0.20)' : 'rgba(165, 58, 56, 0.12)';
    ctx.fillRect(x, y, 2, 2);
  }

  return new THREE.CanvasTexture(canvas);
}

function createMagwellStarDecalTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);

  // Worn olive-green paint scrape along the lower-front edge
  const gGrad = ctx.createLinearGradient(0, 128, 90, 60);
  gGrad.addColorStop(0, 'rgba(116, 134, 58, 0.92)');
  gGrad.addColorStop(0.55, 'rgba(92, 110, 48, 0.65)');
  gGrad.addColorStop(1, 'rgba(92, 110, 48, 0)');
  ctx.fillStyle = gGrad;
  ctx.beginPath();
  ctx.moveTo(0, 56);
  ctx.lineTo(74, 128);
  ctx.lineTo(0, 128);
  ctx.closePath();
  ctx.fill();

  // Small white stencil hash marks above star
  ctx.fillStyle = 'rgba(245, 246, 248, 0.88)';
  ctx.fillRect(28, 12, 14, 5);
  ctx.fillRect(48, 12, 14, 5);
  ctx.fillRect(28, 21, 14, 4);
  ctx.fillRect(48, 21, 14, 4);

  // Crisp white 5-pointed star
  drawStarPath(ctx, 68, 66, 5, 38, 15);
  ctx.fillStyle = '#f3f5f7';
  ctx.fill();

  // Subtle distressed speckles over the star
  for (let i = 0; i < 45; i++) {
    const x = 30 + ((i * 29) % 76);
    const y = 30 + ((i * 19) % 76);
    ctx.fillStyle = 'rgba(130, 18, 22, 0.35)';
    ctx.fillRect(x, y, 2, 2);
  }

  return new THREE.CanvasTexture(canvas);
}

function createMagFacetedStarTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);

  const cx = 64;
  const cy = 64;
  const outerR = 52;
  const innerR = 20;

  // Outer white/silver border glow
  drawStarPath(ctx, cx, cy, 5, outerR + 3, innerR + 2);
  ctx.fillStyle = 'rgba(240, 244, 248, 0.9)';
  ctx.fill();

  // Faceted black & crimson red star (alternating left/right halves of each point)
  for (let i = 0; i < 5; i++) {
    const aOuter = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    const aPrev = aOuter - Math.PI / 5;
    const aNext = aOuter + Math.PI / 5;

    const ox = cx + Math.cos(aOuter) * outerR;
    const oy = cy + Math.sin(aOuter) * outerR;
    const px = cx + Math.cos(aPrev) * innerR;
    const py = cy + Math.sin(aPrev) * innerR;
    const nx = cx + Math.cos(aNext) * innerR;
    const ny = cy + Math.sin(aNext) * innerR;

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(px, py);
    ctx.lineTo(ox, oy);
    ctx.closePath();
    ctx.fillStyle = '#c4191e';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(ox, oy);
    ctx.lineTo(nx, ny);
    ctx.closePath();
    ctx.fillStyle = '#15171a';
    ctx.fill();
  }

  return new THREE.CanvasTexture(canvas);
}

export function createKrig6Viewmodel(skin = 'estrela') {
  const isEstrela = skin === 'estrela';
  const gun = new THREE.Group();
  gun.name = 'KRIG6_BOCW_Viewmodel';

  const animRoot = new THREE.Group();
  gun.add(animRoot);

  const upperMat = isEstrela
    ? new THREE.MeshStandardMaterial({
        map: createEstrelaWhiteTexture(),
        color: 0xeaf0f4,
        roughness: 0.36,
        metalness: 0.44,
      })
    : new THREE.MeshStandardMaterial({
        map: createKrigOliveTexture(),
        color: 0xdbe2d4,
        roughness: 0.42,
        metalness: 0.48,
      });

  const lowerMat = isEstrela
    ? new THREE.MeshStandardMaterial({
        map: createEstrelaRedTexture(),
        color: 0xe6d6d6,
        roughness: 0.40,
        metalness: 0.36,
      })
    : upperMat;

  const oliveStockMat = new THREE.MeshStandardMaterial({
    color: isEstrela ? 0x9aa2a8 : 0x3b4337,
    roughness: 0.44,
    metalness: 0.50,
  });

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1d2126,
    roughness: 0.36,
    metalness: 0.62,
  });

  const wornSteelMat = new THREE.MeshStandardMaterial({
    color: isEstrela ? 0x6f7780 : 0x343a42,
    roughness: 0.34,
    metalness: 0.66,
  });

  const handguardMat = isEstrela
    ? new THREE.MeshStandardMaterial({
        map: createEstrelaWhiteTexture(),
        color: 0xdce2e6,
        roughness: 0.46,
        metalness: 0.28,
      })
    : new THREE.MeshStandardMaterial({
        map: createKrigPolymerTexture(),
        color: 0xcfd6d8,
        roughness: 0.66,
        metalness: 0.10,
      });

  const estrelaGreenWearMat = new THREE.MeshStandardMaterial({
    color: 0x526434,
    roughness: 0.58,
    metalness: 0.18,
  });

  const gripPolymerMat = isEstrela
    ? lowerMat
    : new THREE.MeshStandardMaterial({
        color: 0x1f2226,
        roughness: 0.64,
        metalness: 0.12,
      });

  const gripTapeMat = isEstrela
    ? new THREE.MeshStandardMaterial({
        map: createEstrelaTapeTexture(),
        roughness: 0.88,
        metalness: 0.04,
      })
    : null;

  const chromeBoltMat = new THREE.MeshStandardMaterial({
    color: 0xc2ccd6,
    roughness: 0.24,
    metalness: 0.78,
  });

  const stanagMat = isEstrela
    ? new THREE.MeshStandardMaterial({
        map: createEstrelaChromeMagTexture(),
        roughness: 0.26,
        metalness: 0.74,
      })
    : new THREE.MeshStandardMaterial({
        map: createKrigMagTexture(),
        roughness: 0.36,
        metalness: 0.56,
      });

  const brassCaseMat = new THREE.MeshStandardMaterial({
    color: 0xe3be5b,
    roughness: 0.26,
    metalness: 0.72,
  });

  const copperTipMat = new THREE.MeshStandardMaterial({
    color: 0xb86234,
    roughness: 0.30,
    metalness: 0.64,
  });

  const accentHardwareMat = isEstrela ? lowerMat : darkSteelMat;

  // --- Upper Receiver (boxy stamped steel FN FNC / Ak 5 profile) ---
  const upperShape = new THREE.Shape();
  upperShape.moveTo(-0.0165, 0.008);
  upperShape.lineTo(0.0165, 0.008);
  upperShape.lineTo(0.0165, 0.032);
  upperShape.lineTo(0.0135, 0.041);
  upperShape.lineTo(-0.0135, 0.041);
  upperShape.lineTo(-0.0165, 0.032);
  upperShape.closePath();

  const upperGeo = new THREE.ExtrudeGeometry(upperShape, {
    depth: 0.194,
    bevelEnabled: true,
    bevelThickness: 0.0016,
    bevelSize: 0.001,
    bevelSegments: 2,
    steps: 1,
  });
  upperGeo.translate(0, 0, -0.084);
  animRoot.add(new THREE.Mesh(upperGeo, upperMat));

  const topReceiverRib = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.004, 0.188), oliveStockMat);
  topReceiverRib.position.set(0, 0.043, 0.012);
  animRoot.add(topReceiverRib);

  const leftStampGroove = new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.0055, 0.168), darkSteelMat);
  leftStampGroove.position.set(-0.0168, 0.016, 0.012);
  animRoot.add(leftStampGroove);

  // --- Lower Receiver & Magwell ---
  const lowerReceiver = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.024, 0.158), lowerMat);
  lowerReceiver.position.set(0, -0.003, 0.020);
  animRoot.add(lowerReceiver);

  const magwell = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.034, 0.064), lowerMat);
  magwell.position.set(0, -0.016, -0.024);
  magwell.rotation.x = 0.07;
  animRoot.add(magwell);

  const magwellFlare = new THREE.Mesh(
    new THREE.BoxGeometry(0.0345, 0.0055, 0.068),
    isEstrela ? estrelaGreenWearMat : darkSteelMat
  );
  magwellFlare.position.set(0, -0.032, -0.025);
  magwellFlare.rotation.x = 0.07;
  animRoot.add(magwellFlare);

  if (isEstrela) {
    const magwellStarMat = new THREE.MeshStandardMaterial({
      map: createMagwellStarDecalTexture(),
      transparent: true,
      roughness: 0.45,
      metalness: 0.15,
      depthWrite: false,
    });
    [-1, 1].forEach((side) => {
      const decal = new THREE.Mesh(new THREE.PlaneGeometry(0.052, 0.032), magwellStarMat);
      decal.position.set(side * 0.0164, -0.015, -0.024);
      decal.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      decal.rotation.z = side > 0 ? -0.07 : 0.07;
      animRoot.add(decal);
    });
  }

  // Pivot & takedown pins
  [-0.050, 0.012, 0.088].forEach((pz, i) => {
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.035, 10), accentHardwareMat);
    pin.rotation.z = Math.PI / 2;
    pin.position.set(0, i === 0 ? 0.002 : -0.001, pz);
    animRoot.add(pin);
  });

  // Left-side fire selector & mag release
  const selectorBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0062, 0.004, 14), accentHardwareMat);
  selectorBoss.rotation.z = Math.PI / 2;
  selectorBoss.position.set(-0.0165, 0.000, 0.056);
  animRoot.add(selectorBoss);

  const selectorLever = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.0042, 0.018), accentHardwareMat);
  selectorLever.position.set(-0.0178, 0.003, 0.050);
  selectorLever.rotation.x = -0.38;
  animRoot.add(selectorLever);

  const magRelease = new THREE.Mesh(new THREE.BoxGeometry(0.0038, 0.007, 0.016), accentHardwareMat);
  magRelease.position.set(-0.0172, -0.008, -0.012);
  animRoot.add(magRelease);

  // --- Right-side Ejection Port, Bolt & Reciprocating Charging Handle ---
  const ejectionPort = new THREE.Mesh(
    new THREE.BoxGeometry(0.003, 0.012, 0.068),
    new THREE.MeshBasicMaterial({ color: 0x0a0c0f })
  );
  ejectionPort.position.set(0.0162, 0.025, -0.012);
  animRoot.add(ejectionPort);

  const chSlot = new THREE.Mesh(
    new THREE.BoxGeometry(0.003, 0.005, 0.112),
    new THREE.MeshBasicMaterial({ color: 0x0a0c0f })
  );
  chSlot.position.set(0.0162, 0.025, 0.024);
  animRoot.add(chSlot);

  const boltCarrier = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.011, 0.062), chromeBoltMat);
  boltCarrier.position.set(0.0148, 0.025, -0.012);
  animRoot.add(boltCarrier);

  const chargingHandleGroup = new THREE.Group();
  chargingHandleGroup.position.set(0.017, 0.025, -0.016);
  animRoot.add(chargingHandleGroup);

  const chStem = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.0048, 0.009), darkSteelMat);
  chStem.position.set(0.009, 0, 0);
  chargingHandleGroup.add(chStem);

  const chKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0046, 0.018, 12), darkSteelMat);
  chKnob.rotation.z = Math.PI / 2 - 0.18;
  chKnob.position.set(0.021, 0.002, 0);
  chargingHandleGroup.add(chKnob);

  // --- Rear Iron Sight (M4A1 style, aligned to Y = 0.064) ---
  const rearSightGroup = new THREE.Group();
  rearSightGroup.position.set(0, 0.044, 0.056);
  animRoot.add(rearSightGroup);

  const rearSightBaseMat = isEstrela ? oliveStockMat : darkSteelMat;
  const rearBase = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.007, 0.024), rearSightBaseMat);
  rearBase.position.set(0, 0.003, 0);
  rearSightGroup.add(rearBase);

  const hingeBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.024, 14), chromeBoltMat);
  hingeBarrel.rotation.z = Math.PI / 2;
  hingeBarrel.position.set(0, 0.0085, 0);
  rearSightGroup.add(hingeBarrel);

  const windageKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.0058, 0.0058, 0.0075, 16), darkSteelMat);
  windageKnob.rotation.z = Math.PI / 2;
  windageKnob.position.set(0.0165, 0.0085, 0);
  rearSightGroup.add(windageKnob);

  [-1, 1].forEach((side) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.0032, 0.016, 0.015), rearSightBaseMat);
    wing.position.set(side * 0.0122, 0.011, 0);
    rearSightGroup.add(wing);
  });

  const rearDiopterRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.0088, 0.0021, 12, 28),
    darkSteelMat
  );
  rearDiopterRing.position.set(0, 0.020, 0);
  rearSightGroup.add(rearDiopterRing);

  // --- Handguard Ferrule & Iconic Chunky Polymer Handguard ---
  const hgFerrule = new THREE.Mesh(new THREE.CylinderGeometry(0.0185, 0.0185, 0.012, 18), darkSteelMat);
  hgFerrule.rotation.x = Math.PI / 2;
  hgFerrule.position.set(0, 0.018, -0.090);
  animRoot.add(hgFerrule);

  const hgShape = new THREE.Shape();
  hgShape.moveTo(-0.013, -0.013);
  hgShape.lineTo(0.013, -0.013);
  hgShape.lineTo(0.0195, -0.004);
  hgShape.lineTo(0.0195, 0.024);
  hgShape.lineTo(0.0145, 0.035);
  hgShape.lineTo(-0.0145, 0.035);
  hgShape.lineTo(-0.0195, 0.024);
  hgShape.lineTo(-0.0195, -0.004);
  hgShape.closePath();

  const hgGeo = new THREE.ExtrudeGeometry(hgShape, {
    depth: 0.214,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.0018,
    bevelSegments: 2,
  });
  hgGeo.translate(0, 0, -0.310);
  animRoot.add(new THREE.Mesh(hgGeo, handguardMat));

  if (isEstrela) {
    // Crimson red lower half + worn olive-green underside matching reference blueprint
    const hgRedBand = new THREE.Mesh(new THREE.BoxGeometry(0.0415, 0.017, 0.194), lowerMat);
    hgRedBand.position.set(0, -0.001, -0.210);
    animRoot.add(hgRedBand);

    const hgGreenBelly = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.007, 0.188), estrelaGreenWearMat);
    hgGreenBelly.position.set(0, -0.0115, -0.210);
    animRoot.add(hgGreenBelly);
  }

  const hgFrontNose = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.034, 0.022), darkSteelMat);
  hgFrontNose.position.set(0, 0.016, -0.320);
  animRoot.add(hgFrontNose);

  // Side recessed finger grooves + mounting screw pins (both sides)
  [-1, 1].forEach((side) => {
    const groove = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.0095, 0.148), darkSteelMat);
    groove.position.set(side * 0.0196, 0.014, -0.198);
    animRoot.add(groove);

    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.004, 10), wornSteelMat);
    screw.rotation.z = Math.PI / 2;
    screw.position.set(side * 0.0205, 0.014, -0.258);
    animRoot.add(screw);

    for (let s = 0; s < 10; s++) {
      const serration = new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.007, 0.0032), darkSteelMat);
      serration.position.set(side * 0.0198, -0.006, -0.212 - s * 0.0075);
      animRoot.add(serration);
    }
  });

  // Top vented heat-shield strip above handguard
  const topHeatShield = new THREE.Mesh(
    new THREE.BoxGeometry(0.022, 0.005, 0.216),
    isEstrela ? oliveStockMat : darkSteelMat
  );
  topHeatShield.position.set(0, 0.0385, -0.203);
  animRoot.add(topHeatShield);

  for (let vz = -0.112; vz >= -0.296; vz -= 0.022) {
    const vent = new THREE.Mesh(
      new THREE.BoxGeometry(0.015, 0.0022, 0.011),
      new THREE.MeshBasicMaterial({ color: 0x0b0d10 })
    );
    vent.position.set(0, 0.0406, vz);
    animRoot.add(vent);
  }

  // --- Gas Block & Front Iron Sight (M4A1 style, aligned to Y = 0.064) ---
  const frontSightZ = -0.342;
  const gasBlock = new THREE.Mesh(new THREE.BoxGeometry(0.021, 0.036, 0.028), darkSteelMat);
  gasBlock.position.set(0, 0.028, frontSightZ);
  animRoot.add(gasBlock);

  const frontSlingLoop = new THREE.Mesh(new THREE.TorusGeometry(0.007, 0.0018, 8, 14), darkSteelMat);
  frontSlingLoop.position.set(0, 0.004, frontSightZ - 0.006);
  frontSlingLoop.rotation.y = Math.PI / 2;
  animRoot.add(frontSlingLoop);

  const frontBase = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.008, 0.020), darkSteelMat);
  frontBase.position.set(0, 0.047, frontSightZ);
  animRoot.add(frontBase);

  const frontPost = new THREE.Mesh(new THREE.CylinderGeometry(0.0009, 0.0012, 0.015, 8), chromeBoltMat);
  frontPost.position.set(0, 0.0585, frontSightZ);
  animRoot.add(frontPost);

  [-1, 1].forEach((side) => {
    const curvedEar = new THREE.Mesh(
      new THREE.TorusGeometry(0.0085, 0.0014, 8, 18, Math.PI * 0.72),
      darkSteelMat
    );
    curvedEar.position.set(0, 0.0615, frontSightZ);
    curvedEar.rotation.z = side > 0 ? -Math.PI * 0.28 : Math.PI * 0.56;
    animRoot.add(curvedEar);
  });

  // --- Exposed Barrel & Tactical Suppressor ---
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0070, 0.0078, 0.118, 14), wornSteelMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.022, -0.408);
  animRoot.add(barrel);

  const suppressor = new THREE.Group();
  suppressor.name = 'KRIG6_Suppressor';
  suppressor.position.set(0, 0.022, -0.468);
  animRoot.add(suppressor);

  const suppCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.0145, 0.0145, 0.018, 18), darkSteelMat);
  suppCollar.rotation.x = Math.PI / 2;
  suppCollar.position.z = -0.004;
  suppressor.add(suppCollar);

  const suppBody = new THREE.Mesh(new THREE.CylinderGeometry(0.0132, 0.0132, 0.126, 20), darkSteelMat);
  suppBody.rotation.x = Math.PI / 2;
  suppBody.position.z = -0.072;
  suppressor.add(suppBody);

  for (let sz = -0.022; sz >= -0.120; sz -= 0.014) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0134, 0.0010, 6, 18), wornSteelMat);
    ring.position.z = sz;
    suppressor.add(ring);
  }

  const suppCap = new THREE.Mesh(new THREE.CylinderGeometry(0.0136, 0.0132, 0.012, 18), darkSteelMat);
  suppCap.rotation.x = Math.PI / 2;
  suppCap.position.z = -0.138;
  suppressor.add(suppCap);

  const suppHole = new THREE.Mesh(
    new THREE.CircleGeometry(0.0050, 12),
    new THREE.MeshBasicMaterial({ color: 0x060709 })
  );
  suppHole.rotation.y = Math.PI;
  suppHole.position.z = -0.1445;
  suppressor.add(suppHole);

  // --- Side-Folding Skeletonized Tubular Stock ---
  const hingeBlock = new THREE.Mesh(
    new THREE.BoxGeometry(0.032, 0.044, 0.022),
    isEstrela ? lowerMat : darkSteelMat
  );
  hingeBlock.position.set(0, 0.016, 0.118);
  animRoot.add(hingeBlock);

  const rearSlingSwivel = new THREE.Mesh(new THREE.TorusGeometry(0.0075, 0.0020, 8, 14), darkSteelMat);
  rearSlingSwivel.position.set(-0.020, 0.014, 0.118);
  rearSlingSwivel.rotation.y = 0.35;
  animRoot.add(rearSlingSwivel);

  const stockCollar = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, 0.032, 0.026),
    isEstrela ? lowerMat : wornSteelMat
  );
  stockCollar.position.set(0, 0.016, 0.140);
  animRoot.add(stockCollar);

  const stockTopTube = new THREE.Mesh(new THREE.CylinderGeometry(0.0066, 0.0066, 0.168, 12), oliveStockMat);
  stockTopTube.rotation.x = Math.PI / 2;
  stockTopTube.position.set(0, 0.026, 0.228);
  animRoot.add(stockTopTube);

  const stockLowerFront = new THREE.Mesh(new THREE.CylinderGeometry(0.0060, 0.0060, 0.078, 12), oliveStockMat);
  stockLowerFront.rotation.x = Math.PI / 2;
  stockLowerFront.position.set(0, 0.005, 0.184);
  animRoot.add(stockLowerFront);

  const stockLowerDiag = new THREE.Mesh(new THREE.CylinderGeometry(0.0060, 0.0060, 0.104, 12), oliveStockMat);
  stockLowerDiag.rotation.x = Math.PI / 2 + 0.56;
  stockLowerDiag.position.set(0, -0.022, 0.264);
  animRoot.add(stockLowerDiag);

  const buttpad = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.088, 0.014), darkSteelMat);
  buttpad.position.set(0, -0.012, 0.312);
  buttpad.rotation.x = 0.06;
  animRoot.add(buttpad);

  // --- Pistol Grip & Trigger Guard ---
  const pistolGrip = new THREE.Mesh(new THREE.BoxGeometry(0.027, 0.090, 0.041), gripPolymerMat);
  pistolGrip.position.set(0, -0.048, 0.068);
  pistolGrip.rotation.x = -0.36;
  animRoot.add(pistolGrip);

  if (isEstrela && gripTapeMat) {
    const gripWrap = new THREE.Mesh(new THREE.BoxGeometry(0.0295, 0.044, 0.0435), gripTapeMat);
    gripWrap.position.set(0, -0.052, 0.070);
    gripWrap.rotation.x = -0.36;
    animRoot.add(gripWrap);
  }

  const gripBaseCap = new THREE.Mesh(new THREE.BoxGeometry(0.029, 0.007, 0.044), accentHardwareMat);
  gripBaseCap.position.set(0, -0.090, 0.084);
  gripBaseCap.rotation.x = -0.36;
  animRoot.add(gripBaseCap);

  const triggerGuardBottom = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.0035, 0.046), accentHardwareMat);
  triggerGuardBottom.position.set(0, -0.028, 0.026);
  animRoot.add(triggerGuardBottom);

  const triggerGuardFront = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.018, 0.004), accentHardwareMat);
  triggerGuardFront.position.set(0, -0.020, 0.004);
  animRoot.add(triggerGuardFront);

  const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.016, 0.005), darkSteelMat);
  trigger.position.set(0, -0.017, 0.030);
  trigger.rotation.x = 0.28;
  animRoot.add(trigger);

  // --- Curved 30-Round STANAG Magazine ---
  const magGroup = new THREE.Group();
  magGroup.name = 'KRIG6_STANAG_Magazine';
  magGroup.position.set(0, -0.016, -0.024);
  animRoot.add(magGroup);

  const stanagShape = new THREE.Shape();
  stanagShape.moveTo(-0.026, 0.012);
  stanagShape.lineTo(0.026, 0.012);
  stanagShape.bezierCurveTo(0.027, -0.036, 0.032, -0.088, 0.042, -0.144);
  stanagShape.lineTo(-0.010, -0.152);
  stanagShape.bezierCurveTo(-0.018, -0.096, -0.023, -0.042, -0.026, 0.012);
  stanagShape.closePath();

  const stanagGeo = new THREE.ExtrudeGeometry(stanagShape, {
    depth: 0.021,
    bevelEnabled: true,
    bevelThickness: 0.0012,
    bevelSize: 0.001,
    bevelSegments: 2,
    curveSegments: 16,
  });
  stanagGeo.translate(0, 0, -0.0105);

  const stanagMesh = new THREE.Mesh(stanagGeo, stanagMat);
  stanagMesh.rotation.y = Math.PI / 2;
  magGroup.add(stanagMesh);

  [-0.013, 0.0, 0.013].forEach((rz) => {
    const rib = new THREE.Mesh(
      new THREE.BoxGeometry(0.0235, 0.125, 0.0055),
      isEstrela ? wornSteelMat : darkSteelMat
    );
    rib.position.set(0, -0.064, rz - 0.006);
    rib.rotation.x = -0.13;
    magGroup.add(rib);
  });

  if (isEstrela) {
    const magStarMat = new THREE.MeshStandardMaterial({
      map: createMagFacetedStarTexture(),
      transparent: true,
      roughness: 0.35,
      metalness: 0.25,
      depthWrite: false,
    });
    [-1, 1].forEach((side) => {
      const magStar = new THREE.Mesh(new THREE.PlaneGeometry(0.036, 0.036), magStarMat);
      magStar.position.set(side * 0.0124, -0.070, -0.006);
      magStar.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      magStar.rotation.z = side > 0 ? 0.13 : -0.13;
      magGroup.add(magStar);
    });
  }

  const magFloorplate = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.006, 0.056), darkSteelMat);
  magFloorplate.position.set(0, -0.148, -0.016);
  magFloorplate.rotation.x = -0.16;
  magGroup.add(magFloorplate);

  [-0.0042, 0.0042].forEach((cx, idx) => {
    const roundGroup = new THREE.Group();
    roundGroup.position.set(cx, 0.013 - idx * 0.0015, 0.002);

    const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0035, 0.032, 10), brassCaseMat);
    casing.rotation.x = Math.PI / 2;
    casing.position.z = 0.006;
    roundGroup.add(casing);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.0028, 0.015, 10), copperTipMat);
    tip.rotation.x = -Math.PI / 2;
    tip.position.z = -0.018;
    roundGroup.add(tip);

    magGroup.add(roundGroup);
  });

  // --- Subtle Suppressed Muzzle Flash ---
  const muzzleFlashGroup = new THREE.Group();
  muzzleFlashGroup.position.set(0, 0.022, -0.618);
  muzzleFlashGroup.visible = false;
  animRoot.add(muzzleFlashGroup);

  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xffd888,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  for (let i = 0; i < 4; i++) {
    const fin = new THREE.Mesh(new THREE.PlaneGeometry(0.038, 0.012), flashMat);
    fin.rotation.y = Math.PI / 2;
    fin.rotation.x = (i * Math.PI) / 4;
    fin.position.z = -0.016;
    muzzleFlashGroup.add(fin);
  }

  // --- Animation State ---
  const _tmpVec = new THREE.Vector3();
  const state = {
    boltOffset: 0,
    chOffset: 0,
    flashTimer: 0,
    isEquipping: false,
    equipTime: 0,
    equipDuration: 0.78,
    isReloading: false,
    reloadTime: 0,
    reloadDuration: 2.05,
    onReloadComplete: null,
    reloadAmmoApplied: false,
    leftHandAnchor: new THREE.Vector3(-0.016, -0.014, -0.190),
  };

  function syncHandToAnimRootPoint(lx, ly, lz) {
    _tmpVec.set(lx, ly, lz);
    _tmpVec.applyEuler(animRoot.rotation);
    _tmpVec.add(animRoot.position);
    state.leftHandAnchor.copy(_tmpVec);
  }

  gun.triggerEquip = function () {
    state.isReloading = false;
    state.isEquipping = true;
    state.equipTime = 0;
    playKrigEquipSound();
  };

  gun.triggerReload = function (onCompleteCallback) {
    if (state.isReloading) return;
    state.isEquipping = false;
    state.isReloading = true;
    state.reloadTime = 0;
    state.reloadAmmoApplied = false;
    state.onReloadComplete = onCompleteCallback || null;
    playKrigReloadSound();
  };

  gun.triggerFire = function () {
    state.boltOffset = 0.052;
    state.flashTimer = 0.032;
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
    let targetCh = 0;
    let customHandMode = null;

    if (state.isEquipping) {
      state.equipTime += clampedDt;
      const t = Math.min(1, state.equipTime / state.equipDuration);

      if (t < 0.28) {
        const k = t / 0.28;
        const ease = 1 - Math.pow(1 - k, 3);
        targetPosY = THREE.MathUtils.lerp(-0.14, 0.016, ease);
        targetPosX = THREE.MathUtils.lerp(0.04, -0.022, ease);
        targetRotX = THREE.MathUtils.lerp(-0.42, 0.16, ease);
        targetRotY = THREE.MathUtils.lerp(-0.24, -0.18, ease);
        targetRotZ = THREE.MathUtils.lerp(-0.26, 0.42, ease);
      } else if (t < 0.72) {
        const k = (t - 0.28) / 0.44;
        targetPosY = 0.016;
        targetPosX = -0.022;
        targetRotX = 0.16;
        targetRotY = -0.18;
        targetRotZ = 0.42;
        targetCh = k < 0.55 ? (k / 0.55) * 0.068 : Math.max(0, 1 - (k - 0.55) / 0.45) * 0.068;
        customHandMode = 'CHARGING_HANDLE';
      } else {
        const k = (t - 0.72) / 0.28;
        const ease = k * k * (3 - 2 * k);
        targetPosY = THREE.MathUtils.lerp(0.016, 0, ease);
        targetPosX = THREE.MathUtils.lerp(-0.022, 0, ease);
        targetRotX = THREE.MathUtils.lerp(0.16, 0, ease);
        targetRotY = THREE.MathUtils.lerp(-0.18, 0, ease);
        targetRotZ = THREE.MathUtils.lerp(0.42, 0, ease);
      }

      if (t >= 1) state.isEquipping = false;
    }

    if (state.isReloading) {
      state.reloadTime += clampedDt;
      const t = Math.min(1, state.reloadTime / state.reloadDuration);

      if (t < 0.64) {
        const tilt = t < 0.14 ? t / 0.14 : 1.0;
        const ease = tilt * tilt * (3 - 2 * tilt);
        targetPosX = 0.032 * ease;
        targetPosY = 0.020 * ease;
        targetPosZ = -0.018 * ease;
        targetRotX = 0.36 * ease;
        targetRotY = -0.26 * ease;
        targetRotZ = -0.44 * ease;
        customHandMode = 'MAGAZINE';
      } else if (t < 0.88) {
        const k = (t - 0.64) / 0.24;
        targetPosX = -0.018;
        targetPosY = 0.016;
        targetPosZ = -0.014;
        targetRotX = 0.22;
        targetRotY = -0.20;
        targetRotZ = 0.44;
        targetCh = k < 0.55 ? (k / 0.55) * 0.068 : Math.max(0, 1 - (k - 0.55) / 0.45) * 0.068;
        customHandMode = 'CHARGING_HANDLE';
      } else {
        const k = (t - 0.88) / 0.12;
        const ease = k * k * (3 - 2 * k);
        targetPosX = THREE.MathUtils.lerp(-0.018, 0, ease);
        targetPosY = THREE.MathUtils.lerp(0.016, 0, ease);
        targetPosZ = THREE.MathUtils.lerp(-0.014, 0, ease);
        targetRotX = THREE.MathUtils.lerp(0.22, 0, ease);
        targetRotY = THREE.MathUtils.lerp(-0.20, 0, ease);
        targetRotZ = THREE.MathUtils.lerp(0.44, 0, ease);
      }

      if (t >= 0.14 && t < 0.36) {
        const k = (t - 0.14) / 0.22;
        magGroup.position.y = -0.016 - 0.24 * (k * k);
        magGroup.position.z = -0.024 - 0.03 * k;
        magGroup.rotation.x = -0.24 * k;
      } else if (t >= 0.36 && t < 0.62) {
        const k = (t - 0.36) / 0.26;
        const ease = 1 - Math.pow(1 - k, 2.4);
        const tap = k > 0.86 ? Math.sin(((k - 0.86) / 0.14) * Math.PI) * 0.005 : 0;
        magGroup.position.y = THREE.MathUtils.lerp(-0.256, -0.016, ease) + tap;
        magGroup.position.z = THREE.MathUtils.lerp(-0.054, -0.024, ease);
        magGroup.rotation.x = -0.24 * (1 - ease);
      } else {
        magGroup.position.set(0, -0.016, -0.024);
        magGroup.rotation.x = 0;
        if (t >= 0.62 && !state.reloadAmmoApplied) {
          state.reloadAmmoApplied = true;
          if (state.onReloadComplete) state.onReloadComplete();
        }
      }

      if (t >= 1) {
        state.isReloading = false;
        magGroup.position.set(0, -0.016, -0.024);
        magGroup.rotation.x = 0;
      }
    }

    if (isAiming && !state.isReloading && !state.isEquipping) {
      targetPosX = targetPosY = targetPosZ = 0;
      targetRotX = targetRotY = targetRotZ = 0;
    }

    const lerpSpeed = state.isReloading || state.isEquipping ? 19 : 15;
    animRoot.position.x = THREE.MathUtils.lerp(animRoot.position.x, targetPosX, clampedDt * lerpSpeed);
    animRoot.position.y = THREE.MathUtils.lerp(animRoot.position.y, targetPosY, clampedDt * lerpSpeed);
    animRoot.position.z = THREE.MathUtils.lerp(animRoot.position.z, targetPosZ, clampedDt * lerpSpeed);

    animRoot.rotation.x = THREE.MathUtils.lerp(animRoot.rotation.x, targetRotX, clampedDt * lerpSpeed);
    animRoot.rotation.y = THREE.MathUtils.lerp(animRoot.rotation.y, targetRotY, clampedDt * lerpSpeed);
    animRoot.rotation.z = THREE.MathUtils.lerp(animRoot.rotation.z, targetRotZ, clampedDt * lerpSpeed);

    state.boltOffset = THREE.MathUtils.lerp(state.boltOffset, 0, Math.min(1, clampedDt * 36));
    state.chOffset = THREE.MathUtils.lerp(state.chOffset, targetCh, Math.min(1, clampedDt * 32));
    const travel = state.boltOffset + state.chOffset;
    boltCarrier.position.z = -0.012 + travel * 0.9;
    chargingHandleGroup.position.z = -0.016 + travel;

    if (customHandMode === 'CHARGING_HANDLE') {
      syncHandToAnimRootPoint(0.036, 0.024, -0.014 + travel);
    } else if (customHandMode === 'MAGAZINE') {
      syncHandToAnimRootPoint(-0.016, magGroup.position.y - 0.115, magGroup.position.z - 0.016);
    } else {
      syncHandToAnimRootPoint(-0.016, -0.014, -0.190);
    }
  };

  return gun;
}

export const KRIG6_CONFIG = {
  name: 'KRIG 6',
  category: 'ASSAULT_RIFLE',
  fireMode: 'AUTO',
  automatic: true,
  damage: 39,
  headshotMultiplier: 2.25,
  fireRateMs: 92,
  magSize: 30,
  reserveAmmo: 210,
  reloadTimeMs: 2050,

  hipPosition: new THREE.Vector3(0.098, -0.114, -0.215),
  hipRotation: new THREE.Euler(0.028, 0.085, 0.12),

  adsPosition: new THREE.Vector3(0.0, -0.064, -0.225),
  adsRotation: new THREE.Euler(0.0, 0.0, 0.0),

  inspectPosition: new THREE.Vector3(0.038, -0.055, -0.225),
  inspectRotation: new THREE.Euler(0.28, 0.52, 0.68),

  leftHandOffset: new THREE.Vector3(-0.016, -0.014, -0.190),
  rightHandOffset: new THREE.Vector3(0.012, -0.046, 0.068),
};
