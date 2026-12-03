import * as THREE from 'three';

let _m4AudioCtx = null;
function getM4AudioCtx() {
  if (!_m4AudioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) _m4AudioCtx = new Ctx();
  }
  if (_m4AudioCtx && _m4AudioCtx.state === 'suspended') {
    _m4AudioCtx.resume().catch(() => {});
  }
  return _m4AudioCtx;
}

function playM4Click(freqStart, freqEnd, delay, duration, gainPeak) {
  const ctx = getM4AudioCtx();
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

function playM4EquipSound() {
  playM4Click(880, 390, 0.04, 0.05, 0.09);
  playM4Click(1740, 720, 0.28, 0.065, 0.15);
  playM4Click(2520, 960, 0.46, 0.05, 0.17);
}

function playM4ReloadSound() {
  playM4Click(1120, 440, 0.15, 0.055, 0.12);
  playM4Click(820, 1460, 0.90, 0.06, 0.16);
  playM4Click(2680, 1080, 1.38, 0.055, 0.18);
}

function createM4ParkerizedTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#464d56');
  grad.addColorStop(0.28, '#2d3239');
  grad.addColorStop(0.76, '#21252b');
  grad.addColorStop(1, '#181b20');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  for (let i = 0; i < 820; i++) {
    const x = (i * 67) % 256;
    const y = (i * 43) % 128;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(12, 14, 18, 0.24)' : 'rgba(148, 160, 174, 0.10)';
    ctx.fillRect(x, y, 4, 1);
  }

  ctx.fillStyle = 'rgba(210, 220, 232, 0.56)';
  ctx.font = 'bold 8px monospace';
  ctx.fillText('SAFE', 142, 74);
  ctx.fillText('SEMI', 166, 62);
  ctx.fillStyle = 'rgba(220, 74, 66, 0.78)';
  ctx.fillText('AUTO', 188, 74);

  return new THREE.CanvasTexture(canvas);
}

function createSTANAGMagTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, '#3a4048');
  grad.addColorStop(0.5, '#59626e');
  grad.addColorStop(1, '#333840');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  for (let i = 0; i < 360; i++) {
    const x = (i * 47) % 128;
    const y = (i * 29) % 128;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(18, 22, 26, 0.18)' : 'rgba(185, 196, 210, 0.14)';
    ctx.fillRect(x, y, 3, 1);
  }

  return new THREE.CanvasTexture(canvas);
}

function createYellowLatchTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#d4aa24';
  ctx.fillRect(0, 0, 64, 64);

  ctx.strokeStyle = '#26292e';
  ctx.lineWidth = 6;
  ctx.strokeRect(2, 2, 60, 60);

  for (let i = 0; i < 90; i++) {
    const x = (i * 23) % 64;
    const y = (i * 37) % 64;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(28, 31, 36, 0.48)' : 'rgba(245, 215, 92, 0.35)';
    ctx.fillRect(x, y, 4, 2);
  }

  return new THREE.CanvasTexture(canvas);
}

export function createM4A1Viewmodel() {
  const gun = new THREE.Group();
  gun.name = 'M4A1_MW2_Viewmodel';

  const animRoot = new THREE.Group();
  gun.add(animRoot);

  const receiverMat = new THREE.MeshStandardMaterial({
    map: createM4ParkerizedTexture(),
    color: 0xd8dfe8,
    roughness: 0.34,
    metalness: 0.54,
  });

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1d2127,
    roughness: 0.38,
    metalness: 0.58,
  });

  const polymerMat = new THREE.MeshStandardMaterial({
    color: 0x242830,
    roughness: 0.62,
    metalness: 0.12,
  });

  const chromeBoltMat = new THREE.MeshStandardMaterial({
    color: 0xc8d2de,
    roughness: 0.22,
    metalness: 0.78,
  });

  const stanagMat = new THREE.MeshStandardMaterial({
    map: createSTANAGMagTexture(),
    roughness: 0.38,
    metalness: 0.52,
  });

  const yellowLatchMat = new THREE.MeshStandardMaterial({
    map: createYellowLatchTexture(),
    roughness: 0.44,
    metalness: 0.22,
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

  const upperShape = new THREE.Shape();
  upperShape.moveTo(-0.0155, 0.008);
  upperShape.lineTo(0.0155, 0.008);
  upperShape.lineTo(0.0165, 0.025);
  upperShape.lineTo(0.0125, 0.036);
  upperShape.lineTo(-0.0125, 0.036);
  upperShape.lineTo(-0.0165, 0.025);
  upperShape.closePath();

  const upperGeo = new THREE.ExtrudeGeometry(upperShape, {
    depth: 0.182,
    bevelEnabled: true,
    bevelThickness: 0.0018,
    bevelSize: 0.001,
    bevelSegments: 2,
    steps: 1,
  });
  upperGeo.translate(0, 0, -0.072);
  animRoot.add(new THREE.Mesh(upperGeo, receiverMat));

  const lowerReceiver = new THREE.Mesh(new THREE.BoxGeometry(0.029, 0.024, 0.148), receiverMat);
  lowerReceiver.position.set(0, -0.002, 0.018);
  animRoot.add(lowerReceiver);

  const magwell = new THREE.Mesh(new THREE.BoxGeometry(0.031, 0.032, 0.064), receiverMat);
  magwell.position.set(0, -0.014, -0.024);
  magwell.rotation.x = 0.08;
  animRoot.add(magwell);

  const magwellFlare = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.006, 0.068), darkSteelMat);
  magwellFlare.position.set(0, -0.029, -0.025);
  magwellFlare.rotation.x = 0.08;
  animRoot.add(magwellFlare);

  const topRailBridge = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.0055, 0.456), darkSteelMat);
  topRailBridge.position.set(0, 0.041, -0.118);
  animRoot.add(topRailBridge);

  for (let rz = -0.340; rz <= 0.104; rz += 0.0105) {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.023, 0.0034, 0.0052), darkSteelMat);
    tooth.position.set(0, 0.045, rz);
    animRoot.add(tooth);
  }

  const faHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0072, 0.026, 12), darkSteelMat);
  faHousing.rotation.x = Math.PI / 2;
  faHousing.rotation.y = 0.24;
  faHousing.position.set(0.0185, 0.022, 0.072);
  animRoot.add(faHousing);

  const faCap = new THREE.Mesh(new THREE.CylinderGeometry(0.0076, 0.0076, 0.006, 14), chromeBoltMat);
  faCap.rotation.x = Math.PI / 2;
  faCap.rotation.y = 0.24;
  faCap.position.set(0.0215, 0.022, 0.085);
  animRoot.add(faCap);

  const brassDeflector = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.014, 0.018), darkSteelMat);
  brassDeflector.position.set(0.019, 0.021, 0.044);
  brassDeflector.rotation.y = 0.35;
  animRoot.add(brassDeflector);

  const ejectionPort = new THREE.Mesh(
    new THREE.BoxGeometry(0.003, 0.013, 0.068),
    new THREE.MeshBasicMaterial({ color: 0x0b0d10 })
  );
  ejectionPort.position.set(0.0156, 0.023, 0.002);
  animRoot.add(ejectionPort);

  const dustCover = new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.0125, 0.068), darkSteelMat);
  dustCover.position.set(0.0175, 0.012, 0.002);
  dustCover.rotation.z = -0.32;
  animRoot.add(dustCover);

  const boltCarrier = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.0115, 0.064), chromeBoltMat);
  boltCarrier.position.set(0.0144, 0.023, 0.002);
  animRoot.add(boltCarrier);

  const boltCatch = new THREE.Mesh(new THREE.BoxGeometry(0.0045, 0.016, 0.012), darkSteelMat);
  boltCatch.position.set(-0.0172, 0.012, -0.012);
  animRoot.add(boltCatch);

  const selectorSwitch = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.0045, 0.016), darkSteelMat);
  selectorSwitch.position.set(-0.0165, 0.002, 0.056);
  selectorSwitch.rotation.x = -0.45;
  animRoot.add(selectorSwitch);

  const chargingHandleGroup = new THREE.Group();
  chargingHandleGroup.position.set(0, 0.035, 0.114);
  animRoot.add(chargingHandleGroup);

  const chShaft = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.0045, 0.095), chromeBoltMat);
  chShaft.position.set(0, 0, -0.042);
  chargingHandleGroup.add(chShaft);

  const yellowLoopShape = new THREE.Shape();
  yellowLoopShape.moveTo(-0.014, -0.004);
  yellowLoopShape.lineTo(0.002, -0.004);
  yellowLoopShape.lineTo(0.002, 0.007);
  yellowLoopShape.lineTo(-0.014, 0.007);
  yellowLoopShape.closePath();

  const yellowHole = new THREE.Path();
  yellowHole.moveTo(-0.011, -0.0012);
  yellowHole.lineTo(-0.001, -0.0012);
  yellowHole.lineTo(-0.001, 0.0042);
  yellowHole.lineTo(-0.011, 0.0042);
  yellowHole.closePath();
  yellowLoopShape.holes.push(yellowHole);

  const yellowLoopGeo = new THREE.ExtrudeGeometry(yellowLoopShape, {
    depth: 0.0048,
    bevelEnabled: true,
    bevelThickness: 0.0005,
    bevelSize: 0.0005,
    bevelSegments: 2,
  });
  const yellowLatchMesh = new THREE.Mesh(yellowLoopGeo, yellowLatchMat);
  yellowLatchMesh.rotation.x = Math.PI / 2;
  yellowLatchMesh.position.set(-0.011, 0.001, -0.002);
  chargingHandleGroup.add(yellowLatchMesh);

  const rearSightGroup = new THREE.Group();
  rearSightGroup.position.set(0, 0.044, 0.048);
  animRoot.add(rearSightGroup);

  const rearBase = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.007, 0.024), darkSteelMat);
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
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.0032, 0.016, 0.015), darkSteelMat);
    wing.position.set(side * 0.0122, 0.011, 0);
    rearSightGroup.add(wing);
  });

  const rearDiopterRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.0088, 0.0021, 12, 28),
    darkSteelMat
  );
  rearDiopterRing.position.set(0, 0.020, 0);
  rearSightGroup.add(rearDiopterRing);

  const deltaRing = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.015, 20), darkSteelMat);
  deltaRing.rotation.x = Math.PI / 2;
  deltaRing.position.set(0, 0.021, -0.080);
  animRoot.add(deltaRing);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const notch = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.003, 0.016), chromeBoltMat);
    notch.position.set(Math.cos(a) * 0.0192, 0.021 + Math.sin(a) * 0.0192, -0.080);
    notch.rotation.z = a;
    animRoot.add(notch);
  }

  const handguardInner = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.252, 12), chromeBoltMat);
  handguardInner.rotation.x = Math.PI / 2;
  handguardInner.position.set(0, 0.022, -0.218);
  animRoot.add(handguardInner);

  const sirWallShape = new THREE.Shape();
  sirWallShape.moveTo(0.090, 0.016);
  sirWallShape.lineTo(0.344, 0.016);
  sirWallShape.lineTo(0.344, 0.039);
  sirWallShape.lineTo(0.090, 0.039);
  sirWallShape.closePath();

  for (let h = 0; h < 5; h++) {
    const hz = 0.122 + h * 0.048;
    const hole = new THREE.Path();
    hole.absarc(hz, 0.0275, 0.0078, 0, Math.PI * 2, false);
    sirWallShape.holes.push(hole);
  }

  const sirWallGeo = new THREE.ExtrudeGeometry(sirWallShape, {
    depth: 0.0032,
    bevelEnabled: true,
    bevelThickness: 0.0005,
    bevelSize: 0.0005,
    bevelSegments: 2,
    curveSegments: 16,
  });
  sirWallGeo.translate(0, 0, -0.0016);

  [-1, 1].forEach((side) => {
    const wallMesh = new THREE.Mesh(sirWallGeo, receiverMat);
    wallMesh.rotation.y = Math.PI / 2;
    wallMesh.position.set(side * 0.0145, 0, 0);
    animRoot.add(wallMesh);

    const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.0045, 0.011, 0.225), darkSteelMat);
    sideRail.position.set(side * 0.0178, 0.014, -0.222);
    animRoot.add(sideRail);

    for (let rz = -0.326; rz <= -0.116; rz += 0.014) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.0055, 0.012, 0.006), chromeBoltMat);
      rib.position.set(side * 0.0182, 0.014, rz);
      animRoot.add(rib);
    }
  });

  const lowerHeatshield = new THREE.Mesh(
    new THREE.CylinderGeometry(0.017, 0.017, 0.246, 14, 1, false, Math.PI * 0.5, Math.PI),
    polymerMat
  );
  lowerHeatshield.rotation.x = -Math.PI / 2;
  lowerHeatshield.position.set(0, 0.016, -0.218);
  animRoot.add(lowerHeatshield);

  const foregrip = new THREE.Mesh(new THREE.CylinderGeometry(0.0135, 0.0155, 0.088, 14), polymerMat);
  foregrip.position.set(0, -0.038, -0.224);
  foregrip.rotation.x = 0.08;
  animRoot.add(foregrip);

  for (let fy = -0.012; fy >= -0.072; fy -= 0.008) {
    const gripRing = new THREE.Mesh(new THREE.TorusGeometry(0.0148, 0.0012, 6, 16), darkSteelMat);
    gripRing.rotation.x = Math.PI / 2;
    gripRing.position.set(0, fy, -0.224 + (fy + 0.038) * 0.08);
    animRoot.add(gripRing);
  }

  const frontSightZ = -0.342;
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

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0072, 0.0082, 0.148, 14), chromeBoltMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.022, -0.415);
  animRoot.add(barrel);

  const flashHider = new THREE.Mesh(new THREE.CylinderGeometry(0.0096, 0.0090, 0.042, 14), darkSteelMat);
  flashHider.rotation.x = Math.PI / 2;
  flashHider.position.set(0, 0.022, -0.504);
  animRoot.add(flashHider);

  const muzzleHole = new THREE.Mesh(
    new THREE.CircleGeometry(0.0056, 12),
    new THREE.MeshBasicMaterial({ color: 0x060709 })
  );
  muzzleHole.rotation.y = Math.PI;
  muzzleHole.position.set(0, 0.022, -0.5255);
  animRoot.add(muzzleHole);

  const suppressor = new THREE.Group();
  suppressor.position.set(0, 0.022, -0.512);
  animRoot.add(suppressor);

  const suppCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.0142, 0.0142, 0.016, 18), darkSteelMat);
  suppCollar.rotation.x = Math.PI / 2;
  suppCollar.position.z = -0.004;
  suppressor.add(suppCollar);

  const suppBody = new THREE.Mesh(new THREE.CylinderGeometry(0.0128, 0.0128, 0.112, 18), darkSteelMat);
  suppBody.rotation.x = Math.PI / 2;
  suppBody.position.z = -0.066;
  suppressor.add(suppBody);

  for (let sz = -0.020; sz >= -0.108; sz -= 0.011) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0129, 0.0011, 6, 18), chromeBoltMat);
    ring.position.z = sz;
    suppressor.add(ring);
  }

  const suppCap = new THREE.Mesh(new THREE.CylinderGeometry(0.0134, 0.0128, 0.011, 18), darkSteelMat);
  suppCap.rotation.x = Math.PI / 2;
  suppCap.position.z = -0.122;
  suppressor.add(suppCap);

  const suppHole = new THREE.Mesh(
    new THREE.CircleGeometry(0.0048, 12),
    new THREE.MeshBasicMaterial({ color: 0x060709 })
  );
  suppHole.rotation.y = Math.PI;
  suppHole.position.z = -0.1276;
  suppressor.add(suppHole);

  const slingPlate = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.030, 0.005), darkSteelMat);
  slingPlate.position.set(0, 0.020, 0.111);
  animRoot.add(slingPlate);

  const slingLoop = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0022, 8, 16), darkSteelMat);
  slingLoop.position.set(-0.021, 0.017, 0.111);
  slingLoop.rotation.y = 0.35;
  animRoot.add(slingLoop);

  const castleNut = new THREE.Mesh(new THREE.CylinderGeometry(0.0165, 0.0165, 0.011, 16), chromeBoltMat);
  castleNut.rotation.x = Math.PI / 2;
  castleNut.position.set(0, 0.021, 0.118);
  animRoot.add(castleNut);

  const bufferTube = new THREE.Mesh(new THREE.CylinderGeometry(0.0145, 0.0145, 0.165, 16), chromeBoltMat);
  bufferTube.rotation.x = Math.PI / 2;
  bufferTube.position.set(0, 0.021, 0.204);
  animRoot.add(bufferTube);

  for (let tz = 0.132; tz <= 0.196; tz += 0.006) {
    const thread = new THREE.Mesh(new THREE.TorusGeometry(0.0147, 0.0008, 6, 16), darkSteelMat);
    thread.position.set(0, 0.021, tz);
    animRoot.add(thread);
  }

  const ctrShape = new THREE.Shape();
  ctrShape.moveTo(0.155, 0.032);
  ctrShape.lineTo(0.305, 0.032);
  ctrShape.lineTo(0.305, -0.056);
  ctrShape.lineTo(0.285, -0.056);
  ctrShape.lineTo(0.155, 0.008);
  ctrShape.closePath();

  const ctrCutout = new THREE.Path();
  ctrCutout.moveTo(0.215, 0.010);
  ctrCutout.lineTo(0.284, 0.010);
  ctrCutout.lineTo(0.284, -0.032);
  ctrCutout.closePath();
  ctrShape.holes.push(ctrCutout);

  const ctrGeo = new THREE.ExtrudeGeometry(ctrShape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.0015,
    bevelSegments: 2,
  });
  ctrGeo.translate(0, 0, -0.014);
  const ctrStock = new THREE.Mesh(ctrGeo, polymerMat);
  ctrStock.rotation.y = -Math.PI / 2;
  animRoot.add(ctrStock);

  const pistolGrip = new THREE.Mesh(new THREE.BoxGeometry(0.027, 0.088, 0.042), polymerMat);
  pistolGrip.position.set(0, -0.046, 0.068);
  pistolGrip.rotation.x = -0.34;
  animRoot.add(pistolGrip);

  const triggerGuard = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.018, 0.046), darkSteelMat);
  triggerGuard.position.set(0, -0.018, 0.024);
  animRoot.add(triggerGuard);

  const magGroup = new THREE.Group();
  magGroup.name = 'M4A1_STANAG_Magazine';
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
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.0235, 0.125, 0.0055), darkSteelMat);
    rib.position.set(0, -0.064, rz - 0.006);
    rib.rotation.x = -0.13;
    magGroup.add(rib);
  });

  const magpulSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.042, 0.058), polymerMat);
  magpulSleeve.position.set(0, -0.118, -0.014);
  magpulSleeve.rotation.x = -0.16;
  magGroup.add(magpulSleeve);

  const magpulLoop = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0034, 8, 16, Math.PI), polymerMat);
  magpulLoop.rotation.y = Math.PI / 2;
  magpulLoop.rotation.z = Math.PI + 0.16;
  magpulLoop.position.set(0, -0.146, -0.018);
  magGroup.add(magpulLoop);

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

  const muzzleFlashGroup = new THREE.Group();
  muzzleFlashGroup.position.set(0, 0.022, -0.640);
  muzzleFlashGroup.visible = false;
  animRoot.add(muzzleFlashGroup);

  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xffcf66,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  for (let i = 0; i < 4; i++) {
    const fin = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.022), flashMat);
    fin.rotation.y = Math.PI / 2;
    fin.rotation.x = (i * Math.PI) / 4;
    fin.position.z = -0.030;
    muzzleFlashGroup.add(fin);
  }

  const _tmpVec = new THREE.Vector3();
  const state = {
    boltOffset: 0,
    chOffset: 0,
    flashTimer: 0,
    isEquipping: false,
    equipTime: 0,
    equipDuration: 0.80,
    isReloading: false,
    reloadTime: 0,
    reloadDuration: 2.08,
    onReloadComplete: null,
    reloadAmmoApplied: false,
    leftHandAnchor: new THREE.Vector3(0, -0.038, -0.224),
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
    playM4EquipSound();
  };

  gun.triggerReload = function (onCompleteCallback) {
    if (state.isReloading) return;
    state.isEquipping = false;
    state.isReloading = true;
    state.reloadTime = 0;
    state.reloadAmmoApplied = false;
    state.onReloadComplete = onCompleteCallback || null;
    playM4ReloadSound();
  };

  gun.triggerFire = function () {
    state.boltOffset = 0.048;
    state.flashTimer = 0.04;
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
        targetPosX = THREE.MathUtils.lerp(0.04, -0.020, ease);
        targetRotX = THREE.MathUtils.lerp(-0.42, 0.18, ease);
        targetRotY = THREE.MathUtils.lerp(-0.24, -0.18, ease);
        targetRotZ = THREE.MathUtils.lerp(-0.26, -0.44, ease);
      } else if (t < 0.72) {
        const k = (t - 0.28) / 0.44;
        targetPosY = 0.016;
        targetPosX = -0.020;
        targetRotX = 0.18;
        targetRotY = -0.18;
        targetRotZ = -0.44;
        targetCh = k < 0.55 ? (k / 0.55) * 0.062 : Math.max(0, 1 - (k - 0.55) / 0.45) * 0.062;
        customHandMode = 'CHARGING_HANDLE';
      } else {
        const k = (t - 0.72) / 0.28;
        const ease = k * k * (3 - 2 * k);
        targetPosY = THREE.MathUtils.lerp(0.016, 0, ease);
        targetPosX = THREE.MathUtils.lerp(-0.020, 0, ease);
        targetRotX = THREE.MathUtils.lerp(0.18, 0, ease);
        targetRotY = THREE.MathUtils.lerp(-0.18, 0, ease);
        targetRotZ = THREE.MathUtils.lerp(-0.44, 0, ease);
      }

      if (t >= 1) state.isEquipping = false;
    }

    if (state.isReloading) {
      state.reloadTime += clampedDt;
      const t = Math.min(1, state.reloadTime / state.reloadDuration);

      if (t < 0.64) {
        const tilt = t < 0.14 ? t / 0.14 : 1.0;
        const ease = tilt * tilt * (3 - 2 * tilt);
        targetPosX = 0.034 * ease;
        targetPosY = 0.022 * ease;
        targetPosZ = -0.020 * ease;
        targetRotX = 0.38 * ease;
        targetRotY = -0.28 * ease;
        targetRotZ = -0.48 * ease;
        customHandMode = 'MAGAZINE';
      } else if (t < 0.88) {
        const k = (t - 0.64) / 0.24;
        const slap = Math.sin(k * Math.PI);
        targetPosX = 0.024 - 0.010 * slap;
        targetPosY = 0.018;
        targetPosZ = -0.016;
        targetRotX = 0.28;
        targetRotY = -0.20;
        targetRotZ = -0.52 + 0.08 * slap;
        customHandMode = 'BOLT_CATCH';
      } else {
        const k = (t - 0.88) / 0.12;
        const ease = k * k * (3 - 2 * k);
        targetPosX = THREE.MathUtils.lerp(0.024, 0, ease);
        targetPosY = THREE.MathUtils.lerp(0.018, 0, ease);
        targetPosZ = THREE.MathUtils.lerp(-0.016, 0, ease);
        targetRotX = THREE.MathUtils.lerp(0.28, 0, ease);
        targetRotY = THREE.MathUtils.lerp(-0.20, 0, ease);
        targetRotZ = THREE.MathUtils.lerp(-0.52, 0, ease);
      }

      if (t >= 0.14 && t < 0.36) {
        const k = (t - 0.14) / 0.22;
        magGroup.position.y = -0.016 - 0.24 * (k * k);
        magGroup.position.z = -0.024 - 0.03 * k;
        magGroup.rotation.x = -0.25 * k;
      } else if (t >= 0.36 && t < 0.62) {
        const k = (t - 0.36) / 0.26;
        const ease = 1 - Math.pow(1 - k, 2.4);
        const tap = k > 0.86 ? Math.sin(((k - 0.86) / 0.14) * Math.PI) * 0.005 : 0;
        magGroup.position.y = THREE.MathUtils.lerp(-0.256, -0.016, ease) + tap;
        magGroup.position.z = THREE.MathUtils.lerp(-0.054, -0.024, ease);
        magGroup.rotation.x = -0.25 * (1 - ease);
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
    boltCarrier.position.z = 0.002 + state.boltOffset + state.chOffset * 0.85;
    chargingHandleGroup.position.z = 0.114 + state.chOffset;

    if (customHandMode === 'CHARGING_HANDLE') {
      syncHandToAnimRootPoint(-0.032, 0.036, 0.120 + state.chOffset);
    } else if (customHandMode === 'MAGAZINE') {
      syncHandToAnimRootPoint(-0.016, magGroup.position.y - 0.115, magGroup.position.z - 0.016);
    } else if (customHandMode === 'BOLT_CATCH') {
      syncHandToAnimRootPoint(-0.024, 0.012, -0.012);
    } else {
      syncHandToAnimRootPoint(0, -0.038, -0.224);
    }
  };

  return gun;
}

export const M4A1_CONFIG = {
  name: 'M4A1',
  category: 'ASSAULT_RIFLE',
  fireMode: 'AUTO',
  automatic: true,
  damage: 38,
  headshotMultiplier: 2.25,
  fireRateMs: 80,
  magSize: 30,
  reserveAmmo: 210,
  reloadTimeMs: 2080,

  hipPosition: new THREE.Vector3(0.098, -0.114, -0.215),
  hipRotation: new THREE.Euler(0.028, 0.085, 0.12),

  adsPosition: new THREE.Vector3(0.0, -0.064, -0.225),
  adsRotation: new THREE.Euler(0.0, 0.0, 0.0),

  inspectPosition: new THREE.Vector3(0.038, -0.055, -0.225),
  inspectRotation: new THREE.Euler(0.28, 0.52, 0.68),

  leftHandOffset: new THREE.Vector3(0, -0.038, -0.224),
  rightHandOffset: new THREE.Vector3(0.012, -0.046, 0.068),
};
