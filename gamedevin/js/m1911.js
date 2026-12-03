import * as THREE from 'three';

let _m1911AudioCtx = null;
function getM1911AudioCtx() {
  if (!_m1911AudioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) _m1911AudioCtx = new Ctx();
  }
  if (_m1911AudioCtx && _m1911AudioCtx.state === 'suspended') {
    _m1911AudioCtx.resume().catch(() => {});
  }
  return _m1911AudioCtx;
}

function playM1911Click(freqStart, freqEnd, delay, duration, gainPeak) {
  const ctx = getM1911AudioCtx();
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freqStart, t);
  osc.frequency.exponentialRampToValueAtTime(freqEnd, t + duration);
  gain.gain.setValueAtTime(0.001, t);
  gain.gain.linearRampToValueAtTime(gainPeak, t + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration + 0.01);
}

function playM1911EquipSound() {
  playM1911Click(1150, 480, 0.04, 0.04, 0.09);
  playM1911Click(2400, 980, 0.22, 0.05, 0.14);
}

function playM1911ReloadSound() {
  playM1911Click(1320, 520, 0.12, 0.045, 0.11);
  playM1911Click(960, 1680, 0.78, 0.055, 0.15);
  playM1911Click(2620, 1120, 1.18, 0.05, 0.16);
}

function createBluedSteelTexture(withSerrations = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#3a4048');
  grad.addColorStop(0.22, '#22262c');
  grad.addColorStop(0.75, '#171a1f');
  grad.addColorStop(1, '#101216');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // Edge wear highlight along top
  ctx.fillStyle = 'rgba(195, 208, 222, 0.28)';
  ctx.fillRect(0, 2, 256, 3);

  // Scratches & holster wear
  for (let i = 0; i < 850; i++) {
    const x = (i * 67) % 256;
    const y = (i * 41) % 128;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(10, 12, 15, 0.30)' : 'rgba(170, 182, 196, 0.13)';
    ctx.fillRect(x, y, 5, 1);
  }

  if (withSerrations) {
    for (let i = 0; i < 12; i++) {
      const sx = 24 + i * 5;
      ctx.fillStyle = '#0c0e11';
      ctx.fillRect(sx, 14, 2.5, 96);
      ctx.fillStyle = 'rgba(190, 202, 214, 0.24)';
      ctx.fillRect(sx + 2.5, 14, 1.2, 96);
    }
  }

  return new THREE.CanvasTexture(canvas);
}

function createWalnutGripTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Rich dark walnut base
  const grad = ctx.createLinearGradient(0, 0, 128, 256);
  grad.addColorStop(0, '#5a311c');
  grad.addColorStop(0.5, '#472413');
  grad.addColorStop(1, '#32180c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);

  // Subtle wood grain
  for (let i = 0; i < 180; i++) {
    const x = (i * 19) % 128;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(28, 12, 5, 0.16)' : 'rgba(128, 72, 42, 0.10)';
    ctx.fillRect(x, 0, 2, 256);
  }

  // Classic M1911A1 diamond checkering
  ctx.strokeStyle = 'rgba(22, 9, 4, 0.58)';
  ctx.lineWidth = 2;
  for (let i = -256; i < 384; i += 9) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 160, 256);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i + 160, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
  }

  // Smooth central walnut diamond emblem (iconic M1911 detail)
  ctx.beginPath();
  ctx.moveTo(64, 88);
  ctx.lineTo(94, 128);
  ctx.lineTo(64, 168);
  ctx.lineTo(34, 128);
  ctx.closePath();
  ctx.fillStyle = '#4f2917';
  ctx.fill();
  ctx.strokeStyle = '#251007';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Subtle highlight bevel on center diamond
  ctx.beginPath();
  ctx.moveTo(64, 92);
  ctx.lineTo(90, 128);
  ctx.lineTo(64, 128);
  ctx.closePath();
  ctx.fillStyle = 'rgba(138, 82, 50, 0.22)';
  ctx.fill();

  return new THREE.CanvasTexture(canvas);
}

export function createM1911Viewmodel() {
  const gun = new THREE.Group();
  gun.name = 'M1911_Suppressed_Viewmodel';

  const animRoot = new THREE.Group();
  gun.add(animRoot);

  const bluedSteelMat = new THREE.MeshStandardMaterial({
    map: createBluedSteelTexture(false),
    color: 0xd0d8e0,
    roughness: 0.34,
    metalness: 0.68,
  });

  const slideSideMat = new THREE.MeshStandardMaterial({
    map: createBluedSteelTexture(true),
    color: 0xd4dce4,
    roughness: 0.32,
    metalness: 0.72,
  });

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x181b20,
    roughness: 0.38,
    metalness: 0.64,
  });

  const suppressorMat = new THREE.MeshStandardMaterial({
    color: 0x16191d,
    roughness: 0.44,
    metalness: 0.56,
  });

  const silverSteelMat = new THREE.MeshStandardMaterial({
    color: 0xbac4ce,
    roughness: 0.24,
    metalness: 0.84,
  });

  const walnutMat = new THREE.MeshStandardMaterial({
    map: createWalnutGripTexture(),
    roughness: 0.68,
    metalness: 0.06,
  });

  const sightDotMat = new THREE.MeshBasicMaterial({ color: 0xf4f8ff });
  const frontDotMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe3be5b,
    roughness: 0.26,
    metalness: 0.74,
  });

  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xb86234,
    roughness: 0.30,
    metalness: 0.64,
  });

  // --- 1. Frame (Dust cover, rail frame, beavertail, grip frame) ---
  const frameUpper = new THREE.Mesh(new THREE.BoxGeometry(0.0215, 0.011, 0.140), bluedSteelMat);
  frameUpper.position.set(0, 0.004, -0.045);
  animRoot.add(frameUpper);

  // Classic M1911 rounded dust cover under front of frame
  const dustCover = new THREE.Mesh(new THREE.CylinderGeometry(0.0082, 0.0082, 0.072, 12), bluedSteelMat);
  dustCover.rotation.x = Math.PI / 2;
  dustCover.position.set(0, 0.002, -0.088);
  animRoot.add(dustCover);

  // Beavertail grip safety sweeping back under hammer
  const beavertail = new THREE.Mesh(new THREE.BoxGeometry(0.017, 0.009, 0.024), bluedSteelMat);
  beavertail.position.set(0, 0.004, 0.030);
  beavertail.rotation.x = -0.22;
  animRoot.add(beavertail);

  // Grip frame (slim single-stack M1911 angle)
  const gripFrame = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.092, 0.042), bluedSteelMat);
  gripFrame.position.set(0, -0.044, 0.013);
  gripFrame.rotation.x = -0.22;
  animRoot.add(gripFrame);

  // Mainspring housing (arched rear strap)
  const mainspringHousing = new THREE.Mesh(new THREE.BoxGeometry(0.019, 0.058, 0.010), darkSteelMat);
  mainspringHousing.position.set(0, -0.058, 0.036);
  mainspringHousing.rotation.x = -0.22;
  animRoot.add(mainspringHousing);

  // Lanyard loop at bottom-rear heel of grip (matching reference image)
  const lanyardLoop = new THREE.Mesh(new THREE.TorusGeometry(0.0042, 0.0011, 8, 14), silverSteelMat);
  lanyardLoop.position.set(0, -0.091, 0.039);
  lanyardLoop.rotation.y = Math.PI / 2;
  animRoot.add(lanyardLoop);

  // Checkered walnut grip panels + 2 slotted silver screws per side
  [-1, 1].forEach((side) => {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.0038, 0.084, 0.034), walnutMat);
    panel.position.set(side * 0.0118, -0.045, 0.013);
    panel.rotation.x = -0.22;
    animRoot.add(panel);

    [-0.026, 0.028].forEach((dy) => {
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.0016, 12), silverSteelMat);
      screw.rotation.z = Math.PI / 2;
      screw.position.set(side * 0.0138, -0.045 - dy * Math.cos(0.22), 0.013 + dy * Math.sin(0.22));
      animRoot.add(screw);
    });
  });

  // Trigger guard & short M1911 straight-face trigger
  const tgBottom = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.0032, 0.038), bluedSteelMat);
  tgBottom.position.set(0, -0.024, -0.030);
  animRoot.add(tgBottom);

  const tgFront = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.024, 0.0038), bluedSteelMat);
  tgFront.position.set(0, -0.012, -0.049);
  tgFront.rotation.x = 0.12;
  animRoot.add(tgFront);

  const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.0055, 0.015, 0.008), darkSteelMat);
  trigger.position.set(0, -0.010, -0.024);
  animRoot.add(trigger);

  // Left-side thumb safety & slide stop lever
  const thumbSafety = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.0055, 0.018), darkSteelMat);
  thumbSafety.position.set(-0.0122, 0.007, 0.016);
  thumbSafety.rotation.x = 0.25;
  animRoot.add(thumbSafety);

  const slideStop = new THREE.Mesh(new THREE.BoxGeometry(0.0035, 0.004, 0.026), darkSteelMat);
  slideStop.position.set(-0.012, 0.007, -0.022);
  animRoot.add(slideStop);

  // Exposed spurred hammer (pivots on fire)
  const hammerGroup = new THREE.Group();
  hammerGroup.position.set(0, 0.010, 0.023);
  animRoot.add(hammerGroup);

  const hammerSpur = new THREE.Mesh(new THREE.BoxGeometry(0.0055, 0.014, 0.012), darkSteelMat);
  hammerSpur.position.set(0, 0.006, 0.007);
  hammerSpur.rotation.x = -0.55;
  hammerGroup.add(hammerSpur);

  // --- 2. Classic Rounded-Top M1911 Slide (reciprocating) ---
  const slideGroup = new THREE.Group();
  slideGroup.name = 'M1911_Slide';
  animRoot.add(slideGroup);

  const slideW = 0.0224;
  const slideH = 0.0195;
  const slideL = 0.184;
  const hw = slideW * 0.5;

  const slideShape = new THREE.Shape();
  slideShape.moveTo(-hw, 0);
  slideShape.lineTo(hw, 0);
  slideShape.lineTo(hw, slideH * 0.62);
  slideShape.quadraticCurveTo(hw, slideH, 0, slideH);
  slideShape.quadraticCurveTo(-hw, slideH, -hw, slideH * 0.62);
  slideShape.closePath();

  const slideGeo = new THREE.ExtrudeGeometry(slideShape, {
    depth: slideL,
    bevelEnabled: true,
    bevelThickness: 0.001,
    bevelSize: 0.0006,
    bevelSegments: 2,
    curveSegments: 12,
  });
  slideGeo.translate(0, 0.0085, -0.158);
  slideGroup.add(new THREE.Mesh(slideGeo, [bluedSteelMat, slideSideMat]));

  // Ejection port & brushed silver chamber hood
  const ejectionPort = new THREE.Mesh(
    new THREE.BoxGeometry(0.004, 0.009, 0.038),
    new THREE.MeshBasicMaterial({ color: 0x090b0e })
  );
  ejectionPort.position.set(0.0102, 0.022, -0.054);
  slideGroup.add(ejectionPort);

  const chamberHood = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.003, 0.036), silverSteelMat);
  chamberHood.position.set(0.0035, 0.0268, -0.054);
  slideGroup.add(chamberHood);

  // Suppressor-height GI iron sights (aligned at Y = 0.0365, clearing suppressor cleanly!)
  const rearZ = 0.014;
  const rearBase = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.0035, 0.006), darkSteelMat);
  rearBase.position.set(0, 0.0295, rearZ);
  slideGroup.add(rearBase);

  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.0050, 0.0080, 0.006), darkSteelMat);
    ear.position.set(side * 0.0056, 0.0345, rearZ);
    slideGroup.add(ear);

    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.0011, 10), sightDotMat);
    dot.position.set(side * 0.0052, 0.0365, rearZ + 0.0032);
    slideGroup.add(dot);
  });

  const frontZ = -0.148;
  const frontBlade = new THREE.Mesh(new THREE.BoxGeometry(0.0026, 0.0095, 0.0075), darkSteelMat);
  frontBlade.position.set(0, 0.0335, frontZ);
  slideGroup.add(frontBlade);

  const frontDot = new THREE.Mesh(new THREE.CircleGeometry(0.0011, 10), frontDotMat);
  frontDot.position.set(0, 0.0365, frontZ + 0.0039);
  slideGroup.add(frontDot);

  // --- 3. Fixed Barrel, Guide Rod & Tactical Pistol Suppressor ---
  const barrelBushing = new THREE.Mesh(new THREE.CylinderGeometry(0.0074, 0.0074, 0.010, 14), silverSteelMat);
  barrelBushing.rotation.x = Math.PI / 2;
  barrelBushing.position.set(0, 0.019, -0.159);
  animRoot.add(barrelBushing);

  const guidePlug = new THREE.Mesh(new THREE.CylinderGeometry(0.0046, 0.0046, 0.012, 10), darkSteelMat);
  guidePlug.rotation.x = Math.PI / 2;
  guidePlug.position.set(0, 0.0105, -0.157);
  animRoot.add(guidePlug);

  const threadedBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0064, 0.0064, 0.016, 12), silverSteelMat);
  threadedBarrel.rotation.x = Math.PI / 2;
  threadedBarrel.position.set(0, 0.019, -0.168);
  animRoot.add(threadedBarrel);

  // Slim tactical pistol suppressor (top edge at Y = 0.019 + 0.0115 = 0.0305, well below sightY = 0.0365)
  const suppressor = new THREE.Group();
  suppressor.name = 'M1911_Suppressor';
  suppressor.position.set(0, 0.019, -0.172);
  animRoot.add(suppressor);

  const suppPiston = new THREE.Mesh(new THREE.CylinderGeometry(0.0122, 0.0114, 0.016, 18), darkSteelMat);
  suppPiston.rotation.x = Math.PI / 2;
  suppPiston.position.z = -0.006;
  suppressor.add(suppPiston);

  const suppBody = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.112, 20), suppressorMat);
  suppBody.rotation.x = Math.PI / 2;
  suppBody.position.z = -0.068;
  suppressor.add(suppBody);

  [-0.018, -0.026, -0.106, -0.114].forEach((rz) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0117, 0.0008, 6, 18), bluedSteelMat);
    ring.position.z = rz;
    suppressor.add(ring);
  });

  const suppCap = new THREE.Mesh(new THREE.CylinderGeometry(0.0118, 0.0115, 0.010, 18), darkSteelMat);
  suppCap.rotation.x = Math.PI / 2;
  suppCap.position.z = -0.128;
  suppressor.add(suppCap);

  const suppBore = new THREE.Mesh(
    new THREE.CircleGeometry(0.0046, 12),
    new THREE.MeshBasicMaterial({ color: 0x050608 })
  );
  suppBore.rotation.y = Math.PI;
  suppBore.position.z = -0.1335;
  suppressor.add(suppBore);

  // --- 4. Single-Stack .45 ACP Magazine (animated on reload) ---
  const magGroup = new THREE.Group();
  magGroup.name = 'M1911_Magazine';
  magGroup.position.set(0, -0.044, 0.013);
  animRoot.add(magGroup);

  const magBody = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.088, 0.032), darkSteelMat);
  magBody.rotation.x = -0.22;
  magGroup.add(magBody);

  const magBaseplate = new THREE.Mesh(new THREE.BoxGeometry(0.019, 0.006, 0.038), bluedSteelMat);
  magBaseplate.position.set(0, -0.046, 0.011);
  magBaseplate.rotation.x = -0.22;
  magGroup.add(magBaseplate);

  const roundCase = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.018, 10), brassMat);
  roundCase.rotation.x = Math.PI / 2;
  roundCase.position.set(0, 0.044, -0.008);
  magGroup.add(roundCase);

  const roundTip = new THREE.Mesh(new THREE.SphereGeometry(0.0044, 10, 8), copperMat);
  roundTip.position.set(0, 0.044, -0.018);
  magGroup.add(roundTip);

  // --- 5. Subtle Suppressed Muzzle Flash ---
  const muzzleFlashGroup = new THREE.Group();
  muzzleFlashGroup.position.set(0, 0.019, -0.312);
  muzzleFlashGroup.visible = false;
  animRoot.add(muzzleFlashGroup);

  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xffdc90,
    transparent: true,
    opacity: 0.50,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  for (let i = 0; i < 4; i++) {
    const fin = new THREE.Mesh(new THREE.PlaneGeometry(0.030, 0.010), flashMat);
    fin.rotation.y = Math.PI / 2;
    fin.rotation.x = (i * Math.PI) / 4;
    fin.position.z = -0.012;
    muzzleFlashGroup.add(fin);
  }

  // --- Animation State ---
  const state = {
    slideOffset: 0,
    slideLocked: false,
    hammerAngle: 0,
    flashTimer: 0,
    isEquipping: false,
    equipTime: 0,
    equipDuration: 0.56,
    isReloading: false,
    reloadTime: 0,
    reloadDuration: 1.65,
    onReloadComplete: null,
    reloadAmmoApplied: false,
  };

  gun.triggerEquip = function () {
    state.isReloading = false;
    state.isEquipping = true;
    state.equipTime = 0;
    playM1911EquipSound();
  };

  gun.triggerReload = function (onCompleteCallback) {
    if (state.isReloading) return;
    state.isEquipping = false;
    state.isReloading = true;
    state.reloadTime = 0;
    state.reloadAmmoApplied = false;
    state.onReloadComplete = onCompleteCallback || null;
    playM1911ReloadSound();
  };

  gun.triggerFire = function () {
    state.slideOffset = 0.034;
    state.hammerAngle = -0.65;
    state.flashTimer = 0.03;
    muzzleFlashGroup.visible = true;
    muzzleFlashGroup.rotation.z = Math.random() * Math.PI * 2;
  };

  gun.setSlideLocked = function (locked) {
    state.slideLocked = !!locked;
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
    let targetSlide = state.slideLocked ? 0.030 : 0;

    if (state.isEquipping) {
      state.equipTime += clampedDt;
      const t = Math.min(1, state.equipTime / state.equipDuration);
      if (t < 0.35) {
        const k = t / 0.35;
        const ease = 1 - Math.pow(1 - k, 3);
        targetPosY = THREE.MathUtils.lerp(-0.14, 0.010, ease);
        targetRotX = THREE.MathUtils.lerp(-0.48, 0.12, ease);
        targetRotZ = THREE.MathUtils.lerp(-0.22, -0.20, ease);
      } else if (t < 0.72) {
        targetPosY = 0.010;
        targetRotX = 0.12;
        targetRotZ = -0.20;
      } else {
        const k = (t - 0.72) / 0.28;
        const ease = k * k * (3 - 2 * k);
        targetPosY = THREE.MathUtils.lerp(0.010, 0, ease);
        targetRotX = THREE.MathUtils.lerp(0.12, 0, ease);
        targetRotZ = THREE.MathUtils.lerp(-0.20, 0, ease);
      }
      if (t >= 1) state.isEquipping = false;
    }

    if (state.isReloading) {
      state.reloadTime += clampedDt;
      const t = Math.min(1, state.reloadTime / state.reloadDuration);

      if (t < 0.65) {
        const tilt = t < 0.15 ? t / 0.15 : 1.0;
        const ease = tilt * tilt * (3 - 2 * tilt);
        targetPosX = 0.025 * ease;
        targetPosY = 0.022 * ease;
        targetRotX = 0.34 * ease;
        targetRotY = -0.24 * ease;
        targetRotZ = -0.45 * ease;
      } else if (t < 0.86) {
        const k = (t - 0.65) / 0.21;
        targetPosX = 0.016;
        targetPosY = 0.014;
        targetRotX = 0.18;
        targetRotY = -0.14;
        targetRotZ = -0.26;
        targetSlide = k < 0.5 ? (k / 0.5) * 0.034 : Math.max(0, 1 - (k - 0.5) / 0.5) * 0.034;
      } else {
        const k = (t - 0.86) / 0.14;
        const ease = k * k * (3 - 2 * k);
        targetPosX = THREE.MathUtils.lerp(0.016, 0, ease);
        targetPosY = THREE.MathUtils.lerp(0.014, 0, ease);
        targetRotX = THREE.MathUtils.lerp(0.18, 0, ease);
        targetRotY = THREE.MathUtils.lerp(-0.14, 0, ease);
        targetRotZ = THREE.MathUtils.lerp(-0.26, 0, ease);
      }

      if (t >= 0.14 && t < 0.36) {
        const k = (t - 0.14) / 0.22;
        magGroup.position.y = -0.044 - 0.20 * (k * k);
        magGroup.position.z = 0.013 + 0.044 * (k * k);
      } else if (t >= 0.36 && t < 0.62) {
        const k = (t - 0.36) / 0.26;
        const ease = 1 - Math.pow(1 - k, 2.4);
        magGroup.position.y = THREE.MathUtils.lerp(-0.244, -0.044, ease);
        magGroup.position.z = THREE.MathUtils.lerp(0.057, 0.013, ease);
      } else {
        magGroup.position.set(0, -0.044, 0.013);
        if (t >= 0.62 && !state.reloadAmmoApplied) {
          state.reloadAmmoApplied = true;
          state.slideLocked = false;
          if (state.onReloadComplete) state.onReloadComplete();
        }
      }

      if (t >= 1) {
        state.isReloading = false;
        magGroup.position.set(0, -0.044, 0.013);
      }
    }

    if (isAiming && !state.isReloading && !state.isEquipping) {
      targetPosX = targetPosY = targetPosZ = 0;
      targetRotX = targetRotY = targetRotZ = 0;
    }

    const lerpSpeed = state.isReloading || state.isEquipping ? 20 : 16;
    animRoot.position.x = THREE.MathUtils.lerp(animRoot.position.x, targetPosX, clampedDt * lerpSpeed);
    animRoot.position.y = THREE.MathUtils.lerp(animRoot.position.y, targetPosY, clampedDt * lerpSpeed);
    animRoot.position.z = THREE.MathUtils.lerp(animRoot.position.z, targetPosZ, clampedDt * lerpSpeed);

    animRoot.rotation.x = THREE.MathUtils.lerp(animRoot.rotation.x, targetRotX, clampedDt * lerpSpeed);
    animRoot.rotation.y = THREE.MathUtils.lerp(animRoot.rotation.y, targetRotY, clampedDt * lerpSpeed);
    animRoot.rotation.z = THREE.MathUtils.lerp(animRoot.rotation.z, targetRotZ, clampedDt * lerpSpeed);

    state.slideOffset = THREE.MathUtils.lerp(state.slideOffset, targetSlide, Math.min(1, clampedDt * 34));
    state.hammerAngle = THREE.MathUtils.lerp(state.hammerAngle, 0, Math.min(1, clampedDt * 24));
    slideGroup.position.z = state.slideOffset;
    hammerGroup.rotation.x = state.hammerAngle;
  };

  return gun;
}

export const M1911_CONFIG = {
  name: 'M1911 SD',
  category: 'PISTOL',
  fireMode: 'SEMI',
  automatic: false,
  damage: 42,
  headshotMultiplier: 2.3,
  fireRateMs: 85,
  magSize: 8,
  reserveAmmo: 96,
  reloadTimeMs: 1650,

  hipPosition: new THREE.Vector3(0.038, -0.115, -0.38),
  hipRotation: new THREE.Euler(-0.02, 0.09, 0.14),

  adsPosition: new THREE.Vector3(0.0, -0.0365, -0.29),
  adsRotation: new THREE.Euler(0.0, 0.0, 0.0),

  inspectPosition: new THREE.Vector3(0.035, -0.06, -0.30),
  inspectRotation: new THREE.Euler(0.22, 0.56, 0.52),

  leftHandOffset: new THREE.Vector3(-0.028, -0.04, 0.005),
  rightHandOffset: new THREE.Vector3(0.02, -0.045, 0.035),
};
