import * as THREE from 'three';

let _knifeAudioCtx = null;
function getKnifeAudioCtx() {
  if (!_knifeAudioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) _knifeAudioCtx = new Ctx();
  }
  if (_knifeAudioCtx && _knifeAudioCtx.state === 'suspended') {
    _knifeAudioCtx.resume().catch(() => {});
  }
  return _knifeAudioCtx;
}

function playFlipKnifeDeploySound() {
  const ctx = getKnifeAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  [0, 0.15].forEach((offset, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(idx === 0 ? 1480 : 2420, now + offset);
    osc.frequency.exponentialRampToValueAtTime(idx === 0 ? 540 : 920, now + offset + 0.045);
    gain.gain.setValueAtTime(0.001, now + offset);
    gain.gain.linearRampToValueAtTime(idx === 0 ? 0.11 : 0.16, now + offset + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.055);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + 0.06);
  });
}

function playFlipKnifeSlashSound(heavy = false) {
  const ctx = getKnifeAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = heavy ? 0.19 : 0.13;
  const bufferSize = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    const env = Math.sin((i / bufferSize) * Math.PI);
    data[i] = (Math.random() * 2 - 1) * env;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(heavy ? 620 : 980, now);
  filter.frequency.exponentialRampToValueAtTime(heavy ? 240 : 410, now + dur);
  filter.Q.value = 1.8;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(heavy ? 0.24 : 0.17, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(now);
}

function createFlipBladeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const edgeGrad = ctx.createLinearGradient(0, 0, 150, 512);
  edgeGrad.addColorStop(0, '#eef2f6');
  edgeGrad.addColorStop(0.45, '#cfd6de');
  edgeGrad.addColorStop(0.85, '#f5f8fb');
  edgeGrad.addColorStop(1, '#d8dfe6');
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, 0, 256, 512);

  for (let i = 0; i < 420; i++) {
    const y = (i * 19) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.18)' : 'rgba(65,75,86,0.10)';
    ctx.fillRect(0, y, 256, 1.2);
  }

  ctx.fillStyle = '#2b3036';
  ctx.beginPath();
  ctx.moveTo(256, 512);
  ctx.lineTo(0, 512);
  ctx.lineTo(0, 426);
  ctx.lineTo(122, 408);
  ctx.bezierCurveTo(138, 310, 124, 162, 108, 0);
  ctx.lineTo(256, 0);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(235, 242, 248, 0.65)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(108, 0);
  ctx.bezierCurveTo(124, 162, 138, 310, 122, 408);
  ctx.lineTo(0, 426);
  ctx.stroke();

  const cx = 134;
  const cy = 446;
  ctx.strokeStyle = '#eef2f6';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 14, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#2b3036';
  ctx.fillRect(cx - 20, cy - 2.5, 11, 5);
  ctx.fillRect(cx + 9, cy - 2.5, 11, 5);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

function createG10HandleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#4e563f';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 3) {
    for (let x = 0; x < 256; x += 3) {
      const n = (x * 23 + y * 41) % 9;
      if (n < 3) ctx.fillStyle = 'rgba(28, 33, 22, 0.24)';
      else if (n < 6) ctx.fillStyle = 'rgba(108, 118, 88, 0.18)';
      else continue;
      ctx.fillRect(x, y, 3, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createViewmodelSkinTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#c89b7e';
  ctx.fillRect(0, 0, 128, 128);

  for (let i = 0; i < 420; i++) {
    const x = (i * 53) % 128;
    const y = (i * 37) % 128;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(166, 118, 90, 0.16)' : 'rgba(222, 184, 158, 0.14)';
    ctx.fillRect(x, y, 2, 2);
  }

  return new THREE.CanvasTexture(canvas);
}

function createViewmodelSleeveTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#5c664a';
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = 'rgba(42, 48, 33, 0.25)';
  for (let y = 0; y < 128; y += 16) ctx.fillRect(0, y, 128, 3);
  for (let x = 0; x < 128; x += 16) ctx.fillRect(x, 0, 3, 128);

  ctx.fillStyle = 'rgba(130, 140, 112, 0.16)';
  for (let y = 8; y < 128; y += 16) ctx.fillRect(0, y, 128, 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function getBladeEdgeX(y) {
  const t = THREE.MathUtils.clamp(y / 0.158, 0, 1);
  if (t < 0.14) return 0.0145;
  const u = (t - 0.14) / 0.86;
  return 0.0145 - Math.pow(u, 1.55) * 0.0435;
}

function getBladeSpineX(y) {
  const t = THREE.MathUtils.clamp(y / 0.158, 0, 1);
  return -0.0085 - Math.pow(t, 1.75) * 0.0205;
}

function createCleanRightHandRig(skinMat, sleeveMat, cuffMat) {
  const armGroup = new THREE.Group();
  armGroup.name = 'FlipKnife_RightHandRig';

  const palm = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.0185, 0.044, 6, 12),
    skinMat
  );
  palm.scale.set(0.88, 1.0, 1.18);
  palm.position.set(0.014, -0.056, 0.004);
  palm.rotation.z = -0.14;
  armGroup.add(palm);

  const wrist = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.025, 0.052, 14),
    skinMat
  );
  wrist.scale.set(0.86, 1.0, 1.08);
  wrist.position.set(0.016, -0.112, 0.002);
  wrist.rotation.z = -0.12;
  armGroup.add(wrist);

  const forearm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.034, 0.145, 16),
    skinMat
  );
  forearm.scale.set(0.92, 1.0, 1.06);
  forearm.position.set(0.024, -0.205, -0.002);
  forearm.rotation.z = -0.08;
  armGroup.add(forearm);

  const cuff = new THREE.Mesh(
    new THREE.TorusGeometry(0.034, 0.0075, 8, 18),
    cuffMat
  );
  cuff.rotation.x = Math.PI / 2;
  cuff.rotation.y = 0.08;
  cuff.position.set(0.030, -0.275, -0.004);
  armGroup.add(cuff);

  const sleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.043, 0.15, 16),
    sleeveMat
  );
  sleeve.position.set(0.036, -0.352, -0.006);
  sleeve.rotation.z = -0.07;
  armGroup.add(sleeve);

  const fingerSpecs = [
    { y: -0.028, r: 0.0066, len: 0.036, zBack: 0.014 },
    { y: -0.044, r: 0.0068, len: 0.038, zBack: 0.015 },
    { y: -0.060, r: 0.0065, len: 0.037, zBack: 0.014 },
    { y: -0.075, r: 0.0058, len: 0.033, zBack: 0.013 },
  ];

  fingerSpecs.forEach((f) => {
    const fingerGroup = new THREE.Group();
    fingerGroup.position.set(0.014, f.y, 0.003);

    const knuckle = new THREE.Mesh(new THREE.SphereGeometry(f.r * 1.12, 10, 8), skinMat);
    knuckle.position.set(0.004, 0, f.zBack);
    fingerGroup.add(knuckle);

    const prox = new THREE.Mesh(new THREE.CapsuleGeometry(f.r, f.len * 0.52, 5, 10), skinMat);
    prox.rotation.z = Math.PI / 2;
    prox.position.set(-0.004, 0, f.zBack + 0.001);
    fingerGroup.add(prox);

    const mid = new THREE.Mesh(new THREE.CapsuleGeometry(f.r * 0.96, f.len * 0.44, 5, 10), skinMat);
    mid.rotation.x = Math.PI / 2;
    mid.position.set(-0.016, 0, 0.002);
    fingerGroup.add(mid);

    const tip = new THREE.Mesh(new THREE.CapsuleGeometry(f.r * 0.90, f.len * 0.34, 5, 10), skinMat);
    tip.rotation.z = Math.PI / 2;
    tip.position.set(-0.008, 0, -f.zBack + 0.001);
    fingerGroup.add(tip);

    armGroup.add(fingerGroup);
  });

  const thumbBase = new THREE.Mesh(new THREE.CapsuleGeometry(0.0074, 0.024, 5, 10), skinMat);
  thumbBase.position.set(0.008, -0.038, -0.014);
  thumbBase.rotation.set(0.18, 0, 0.22);
  armGroup.add(thumbBase);

  const thumbTip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0068, 0.020, 5, 10), skinMat);
  thumbTip.position.set(0.001, -0.015, -0.014);
  thumbTip.rotation.set(0.08, 0, 0.14);
  armGroup.add(thumbTip);

  return armGroup;
}

// braço esquerdo aberto (referência CS): preso no `gun`, não no animRoot,
// pra ficar parado enquanto a faca anima
function createCleanLeftHandRig(skinMat, sleeveMat, cuffMat) {
  const armGroup = new THREE.Group();
  armGroup.name = 'FlipKnife_LeftHandRig';

  const wrist = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.025, 0.052, 14),
    skinMat
  );
  wrist.scale.set(0.86, 1.0, 1.08);
  wrist.position.set(0, -0.10, 0);
  armGroup.add(wrist);

  const forearm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.034, 0.15, 16),
    skinMat
  );
  forearm.scale.set(0.92, 1.0, 1.06);
  forearm.position.set(0, -0.20, 0);
  armGroup.add(forearm);

  const cuff = new THREE.Mesh(
    new THREE.TorusGeometry(0.034, 0.0075, 8, 18),
    cuffMat
  );
  cuff.rotation.x = Math.PI / 2;
  cuff.position.set(0, -0.275, 0);
  armGroup.add(cuff);

  const sleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.043, 0.16, 16),
    sleeveMat
  );
  sleeve.position.set(0, -0.36, 0);
  armGroup.add(sleeve);

  // palma aberta, levemente virada pra faca
  const palm = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.020, 0.042, 6, 12),
    skinMat
  );
  palm.scale.set(0.95, 1.0, 0.52);
  palm.position.set(0, -0.045, 0.003);
  palm.rotation.x = -0.12;
  armGroup.add(palm);

  // dedos relaxados, semi-curvados — mão aberta descansando, não "pare"
  const fingerSpecs = [
    { x: 0.0152, len: 0.030, r: 0.0056 },
    { x: 0.0052, len: 0.034, r: 0.0060 },
    { x: -0.0050, len: 0.032, r: 0.0058 },
    { x: -0.0145, len: 0.026, r: 0.0052 },
  ];
  fingerSpecs.forEach((f) => {
    const prox = new THREE.Mesh(new THREE.CapsuleGeometry(f.r, f.len * 0.52, 5, 10), skinMat);
    prox.position.set(f.x, -0.006 + f.len * 0.26, 0.005);
    prox.rotation.x = -0.32;
    prox.rotation.z = -f.x * 0.9;
    armGroup.add(prox);

    const tip = new THREE.Mesh(new THREE.CapsuleGeometry(f.r * 0.92, f.len * 0.42, 5, 10), skinMat);
    tip.position.set(f.x * 1.22, -0.010 + f.len * 0.66, 0.019);
    tip.rotation.x = -0.95;
    tip.rotation.z = -f.x * 0.9;
    armGroup.add(tip);
  });

  // polegar: lado da câmera (palma virada pra direita)
  const thumbBase = new THREE.Mesh(new THREE.CapsuleGeometry(0.0072, 0.024, 5, 10), skinMat);
  thumbBase.position.set(0.012, -0.048, 0.016);
  thumbBase.rotation.set(-0.5, 0, -0.7);
  armGroup.add(thumbBase);

  const thumbTip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0066, 0.020, 5, 10), skinMat);
  thumbTip.position.set(0.020, -0.030, 0.024);
  thumbTip.rotation.set(-0.55, 0, -0.95);
  armGroup.add(thumbTip);

  return armGroup;
}

export function createFlipKnifeViewmodel() {
  const gun = new THREE.Group();
  gun.name = 'FlipKnife_CSGO';
  gun.userData.hasOwnRightHand = true;

  const animRoot = new THREE.Group();
  animRoot.name = 'KnifeAnimRoot';
  gun.animRoot = animRoot;
  gun.add(animRoot);

  const bladeMat = new THREE.MeshStandardMaterial({
    map: createFlipBladeTexture(),
    color: 0xffffff,
    roughness: 0.22,
    metalness: 0.78,
  });

  const handleMat = new THREE.MeshStandardMaterial({
    map: createG10HandleTexture(),
    roughness: 0.68,
    metalness: 0.08,
  });

  const linerMat = new THREE.MeshStandardMaterial({
    color: 0x1d2126,
    roughness: 0.36,
    metalness: 0.72,
  });

  const grooveMat = new THREE.MeshStandardMaterial({
    color: 0x2d3324,
    roughness: 0.78,
    metalness: 0.12,
  });

  const hardwareMat = new THREE.MeshStandardMaterial({
    color: 0x8b949e,
    roughness: 0.28,
    metalness: 0.85,
  });

  const skinMat = new THREE.MeshStandardMaterial({
    map: createViewmodelSkinTexture(),
    roughness: 0.65,
    metalness: 0.04,
  });

  const sleeveMat = new THREE.MeshStandardMaterial({
    map: createViewmodelSleeveTexture(),
    roughness: 0.85,
  });

  const cuffMat = new THREE.MeshStandardMaterial({
    color: 0x4b543b,
    roughness: 0.82,
  });

  const handleGroup = new THREE.Group();
  animRoot.add(handleGroup);

  const handleShape = new THREE.Shape();
  handleShape.moveTo(0.013, 0.011);
  handleShape.quadraticCurveTo(-0.004, 0.016, -0.015, 0.006);
  handleShape.bezierCurveTo(-0.018, -0.036, -0.024, -0.088, -0.036, -0.132);
  handleShape.bezierCurveTo(-0.039, -0.143, -0.025, -0.150, -0.013, -0.143);
  handleShape.bezierCurveTo(-0.008, -0.128, -0.004, -0.114, -0.002, -0.102);
  handleShape.quadraticCurveTo(0.005, -0.092, 0.002, -0.080);
  handleShape.quadraticCurveTo(0.009, -0.068, 0.006, -0.055);
  handleShape.quadraticCurveTo(0.013, -0.042, 0.010, -0.028);
  handleShape.quadraticCurveTo(0.019, -0.016, 0.017, -0.004);
  handleShape.quadraticCurveTo(0.016, 0.006, 0.013, 0.011);
  handleShape.closePath();

  const lanyardHole = new THREE.Path();
  lanyardHole.absarc(-0.024, -0.134, 0.0034, 0, Math.PI * 2, false);
  handleShape.holes.push(lanyardHole);

  const linerGeo = new THREE.ExtrudeGeometry(handleShape, {
    depth: 0.0105,
    bevelEnabled: true,
    bevelThickness: 0.0008,
    bevelSize: 0.0008,
    bevelSegments: 2,
    curveSegments: 32,
  });
  linerGeo.translate(0, 0, -0.00525);
  handleGroup.add(new THREE.Mesh(linerGeo, linerMat));

  [-1, 1].forEach((side) => {
    const scaleGeo = new THREE.ExtrudeGeometry(handleShape, {
      depth: 0.0032,
      bevelEnabled: true,
      bevelThickness: 0.0018,
      bevelSize: 0.0012,
      bevelSegments: 4,
      curveSegments: 32,
    });
    scaleGeo.translate(0, 0, side > 0 ? 0.0042 : -0.0074);
    handleGroup.add(new THREE.Mesh(scaleGeo, handleMat));

    for (let i = 0; i < 5; i++) {
      const slotShape = new THREE.Shape();
      const sw = 0.0072;
      const sh = 0.0017;
      slotShape.moveTo(-sw, -sh);
      slotShape.lineTo(sw, -sh);
      slotShape.absarc(sw, 0, sh, -Math.PI / 2, Math.PI / 2, false);
      slotShape.lineTo(-sw, sh);
      slotShape.absarc(-sw, 0, sh, Math.PI / 2, (Math.PI * 3) / 2, false);
      slotShape.closePath();

      const slotGeo = new THREE.ExtrudeGeometry(slotShape, {
        depth: 0.0012,
        bevelEnabled: true,
        bevelThickness: 0.0004,
        bevelSize: 0.0004,
        bevelSegments: 2,
        curveSegments: 10,
      });
      const slotMesh = new THREE.Mesh(slotGeo, grooveMat);
      const t = i / 4;
      slotMesh.position.set(
        -0.0055 - t * 0.011,
        -0.036 - t * 0.068,
        side * 0.0086
      );
      slotMesh.rotation.z = 0.46;
      handleGroup.add(slotMesh);
    }

    [
      [-0.001, -0.002],
      [-0.013, -0.022],
      [-0.026, -0.118],
    ].forEach(([bx, by], bIdx) => {
      const r = bIdx === 0 ? 0.0038 : 0.0023;
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.0014, 14), hardwareMat);
      screw.rotation.x = Math.PI / 2;
      screw.position.set(bx, by, side * 0.0091);
      handleGroup.add(screw);
    });
  });

  const axisLock = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.022, 14), linerMat);
  axisLock.rotation.x = Math.PI / 2;
  axisLock.position.set(0.008, -0.012, 0);
  handleGroup.add(axisLock);

  const bladePivot = new THREE.Group();
  bladePivot.position.set(-0.001, 0.002, 0);
  animRoot.add(bladePivot);

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0.011, -0.004);
  bladeShape.lineTo(-0.009, -0.004);
  bladeShape.bezierCurveTo(-0.011, 0.048, -0.017, 0.106, -0.029, 0.158);
  bladeShape.bezierCurveTo(-0.009, 0.116, 0.009, 0.068, 0.0145, 0.022);
  bladeShape.lineTo(0.011, 0.018);
  bladeShape.lineTo(0.011, -0.004);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.0026,
    bevelEnabled: true,
    bevelThickness: 0.0010,
    bevelSize: 0.0011,
    bevelSegments: 4,
    curveSegments: 36,
  });
  bladeGeo.translate(0, 0, -0.0013);

  const posAttr = bladeGeo.attributes.position;
  const uvAttr = bladeGeo.attributes.uv;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vy = posAttr.getY(i);
    const vz = posAttr.getZ(i);

    const edgeX = getBladeEdgeX(vy);
    const spineX = getBladeSpineX(vy);
    const uWidth = THREE.MathUtils.clamp((edgeX - vx) / Math.max(0.004, edgeX - spineX), 0, 1);

    const taper = 0.05 + 0.95 * Math.pow(uWidth, 0.62);
    posAttr.setZ(i, vz * taper);

    const texU = THREE.MathUtils.clamp((0.016 - vx) / 0.046, 0, 1);
    const texV = THREE.MathUtils.clamp((vy + 0.004) / 0.164, 0, 1);
    uvAttr.setXY(i, texU, texV);
  }
  bladeGeo.computeVertexNormals();

  const bladeMesh = new THREE.Mesh(bladeGeo, bladeMat);
  bladePivot.add(bladeMesh);

  const rightHandRig = createCleanRightHandRig(skinMat, sleeveMat, cuffMat);
  animRoot.add(rightHandRig);

  // braço esquerdo no `gun`: não herda BASE_ROT do animRoot, fica ancorado embaixo-esq
  const leftArmRig = createCleanLeftHandRig(skinMat, sleeveMat, cuffMat);
  leftArmRig.position.set(-0.185, -0.005, -0.015);
  leftArmRig.rotation.set(-0.22, -0.12, 0.62);
  leftArmRig.visible = false;
  gun.add(leftArmRig);

  const BASE_ROT_X = -0.38;
  const BASE_ROT_Y = 0.42;
  const BASE_ROT_Z = 1.0;
  animRoot.rotation.set(BASE_ROT_X, BASE_ROT_Y, BASE_ROT_Z);

  const state = {
    isEquipping: false,
    equipTime: 0,
    equipDuration: 0.64,
    isAttacking: false,
    attackHeavy: false,
    attackTime: 0,
    attackDuration: 0.34,
    attackVariant: 0,
    isInspecting: false,
    inspectTime: 0,
    inspectDuration: 1.65,
    leftHandAnchor: new THREE.Vector3(-0.35, -0.45, 0.15),
  };

  gun.triggerEquip = function () {
    state.isAttacking = false;
    state.isInspecting = false;
    state.isEquipping = true;
    state.equipTime = 0;
    playFlipKnifeDeploySound();
  };

  gun.triggerFire = function () {
    state.isEquipping = false;
    state.isInspecting = false;
    state.isAttacking = true;
    state.attackHeavy = false;
    state.attackTime = 0;
    state.attackVariant = 1;
    playFlipKnifeSlashSound(false);
  };

  gun.triggerStab = function () {
    state.isEquipping = false;
    state.isInspecting = false;
    state.isAttacking = true;
    state.attackHeavy = true;
    state.attackTime = 0;
    state.attackVariant = 2;
    playFlipKnifeSlashSound(true);
  };

  gun.triggerReload = function () {
    if (state.isInspecting || state.isAttacking) return;
    state.isInspecting = true;
    state.inspectTime = 0;
  };

  gun.triggerInspect = gun.triggerReload;

  gun.getLeftHandOffset = function () {
    return state.leftHandAnchor;
  };

  gun.updateAnimation = function (dt, isAiming = false) {
    const clampedDt = Math.min(dt, 0.05);

    let targetPosX = 0;
    let targetPosY = 0;
    let targetPosZ = 0;
    let targetRotX = BASE_ROT_X;
    let targetRotY = BASE_ROT_Y;
    let targetRotZ = BASE_ROT_Z;
    let targetBladeFold = 0;

    if (state.isEquipping) {
      state.equipTime += clampedDt;
      const t = Math.min(1, state.equipTime / state.equipDuration);

      if (t < 0.25) {
        const k = t / 0.25;
        targetPosY = THREE.MathUtils.lerp(-0.14, 0.015, k);
        targetRotZ = BASE_ROT_Z + THREE.MathUtils.lerp(0.55, -0.25, k);
        targetBladeFold = Math.PI * 0.92;
      } else if (t < 0.68) {
        const k = (t - 0.25) / 0.43;
        const snap = 1 - Math.pow(1 - k, 3);
        targetPosY = THREE.MathUtils.lerp(0.015, 0.005, snap);
        targetRotZ = BASE_ROT_Z + THREE.MathUtils.lerp(-0.25, 0.08, snap);
        targetBladeFold = THREE.MathUtils.lerp(Math.PI * 0.92, -0.04, snap);
      } else {
        const k = (t - 0.68) / 0.32;
        const settle = k * k * (3 - 2 * k);
        targetPosY = THREE.MathUtils.lerp(0.005, 0, settle);
        targetRotZ = BASE_ROT_Z + THREE.MathUtils.lerp(0.08, 0, settle);
        targetBladeFold = THREE.MathUtils.lerp(-0.04, 0, settle);
      }

      if (t >= 1) state.isEquipping = false;
    } else if (state.isAttacking) {
      state.attackTime += clampedDt;
      const t = Math.min(1, state.attackTime / (state.attackHeavy ? 0.52 : state.attackDuration));
      const swing = Math.sin(t * Math.PI);

      if (state.attackVariant === 0) {
        // arraste horizontal dir→esq — movimento sutil
        targetPosX = -0.15 * swing;
        targetPosY = -0.008 * swing;
        targetPosZ = -0.04 * swing;
        targetRotY = BASE_ROT_Y + 0.16 * swing;
        targetRotZ = BASE_ROT_Z + 0.05 * swing;
      } else if (state.attackVariant === 1) {
        // arraste horizontal esq→dir — movimento sutil
        targetPosX = 0.13 * swing;
        targetPosY = -0.008 * swing;
        targetPosZ = -0.04 * swing;
        targetRotY = BASE_ROT_Y - 0.14 * swing;
        targetRotZ = BASE_ROT_Z - 0.04 * swing;
      } else {
        // estocada CS2 — puxa pra trás-direita e estoca reto pra frente
        const pull = t < 0.3 ? Math.sin((t / 0.3) * Math.PI * 0.5) : Math.max(0, 1 - (t - 0.3) / 0.7);
        const thrust = t > 0.3 ? Math.sin(Math.min(1, (t - 0.3) / 0.45) * Math.PI) : 0;
        targetPosX = 0.045 * pull - 0.02 * thrust;
        targetPosY = 0.025 * pull - 0.008 * thrust;
        targetPosZ = 0.07 * pull - 0.24 * thrust;
        targetRotX = BASE_ROT_X + 0.14 * pull - 0.45 * thrust;
        targetRotZ = BASE_ROT_Z + 0.18 * pull - 0.12 * thrust;
      }

      if (t >= 1) state.isAttacking = false;
    } else if (state.isInspecting) {
      state.inspectTime += clampedDt;
      const t = Math.min(1, state.inspectTime / state.inspectDuration);
      const wave = Math.sin(t * Math.PI);
      targetPosX = -0.04 * wave;
      targetPosY = 0.025 * wave;
      targetRotY = BASE_ROT_Y - Math.sin(t * Math.PI * 2) * 0.85;
      targetRotZ = BASE_ROT_Z - 0.28 * wave;
      if (t >= 1) state.isInspecting = false;
    } else if (isAiming) {
      targetPosX = -0.02;
      targetPosY = 0.01;
      targetPosZ = -0.025;
      targetRotZ = BASE_ROT_Z - 0.14;
    }

    const lerpRate = state.isAttacking || state.isEquipping ? 22 : 14;
    animRoot.position.x = THREE.MathUtils.lerp(animRoot.position.x, targetPosX, clampedDt * lerpRate);
    animRoot.position.y = THREE.MathUtils.lerp(animRoot.position.y, targetPosY, clampedDt * lerpRate);
    animRoot.position.z = THREE.MathUtils.lerp(animRoot.position.z, targetPosZ, clampedDt * lerpRate);

    animRoot.rotation.x = THREE.MathUtils.lerp(animRoot.rotation.x, targetRotX, clampedDt * lerpRate);
    animRoot.rotation.y = THREE.MathUtils.lerp(animRoot.rotation.y, targetRotY, clampedDt * lerpRate);
    animRoot.rotation.z = THREE.MathUtils.lerp(animRoot.rotation.z, targetRotZ, clampedDt * lerpRate);

    bladePivot.rotation.z = THREE.MathUtils.lerp(bladePivot.rotation.z, targetBladeFold, clampedDt * 26);
  };

  return gun;
}

export const FLIP_KNIFE_CONFIG = {
  name: 'FLIP KNIFE',
  category: 'MELEE',
  fireMode: 'MELEE',
  automatic: false,
  damage: 85,
  headshotMultiplier: 1.8,
  fireRateMs: 420,
  magSize: 1,
  reserveAmmo: 0,
  reloadTimeMs: 1650,

  hipPosition: new THREE.Vector3(0.128, -0.098, -0.25),
  hipRotation: new THREE.Euler(0.04, -0.08, 0.05),

  adsPosition: new THREE.Vector3(0.125, -0.095, -0.242),
  adsRotation: new THREE.Euler(0.02, -0.05, 0.02),

  inspectPosition: new THREE.Vector3(0.095, -0.085, -0.245),
  inspectRotation: new THREE.Euler(0.06, 0.18, 0.08),

  leftHandOffset: new THREE.Vector3(-0.35, -0.45, 0.15),
  rightHandOffset: new THREE.Vector3(0.014, -0.056, 0.004),
};
