import * as THREE from 'three';

function getDogAudioCtx() {
  if (typeof window === 'undefined') return null;
  if (!window.__dogAudioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) window.__dogAudioCtx = new Ctx();
  }
  const ctx = window.__dogAudioCtx;
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

export function playDogGrowlSound(isAttack = false) {
  const ctx = getDogAudioCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  const dur = isAttack ? 0.26 : 0.42;

  const osc = ctx.createOscillator();
  const sub = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'sawtooth';
  sub.type = 'triangle';
  const baseFreq = isAttack ? 145 : 95;
  osc.frequency.setValueAtTime(baseFreq, t);
  osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.58, t + dur);
  sub.frequency.setValueAtTime(baseFreq * 0.5, t);
  sub.frequency.exponentialRampToValueAtTime(baseFreq * 0.32, t + dur);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(isAttack ? 620 : 410, t);
  filter.Q.value = 3.2;

  gain.gain.setValueAtTime(0.001, t);
  gain.gain.linearRampToValueAtTime(isAttack ? 0.16 : 0.11, t + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

  osc.connect(filter);
  sub.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(t);
  sub.start(t);
  osc.stop(t + dur);
  sub.stop(t + dur);
}

export function playDogAcidExplosionSound() {
  const ctx = getDogAudioCtx();
  if (!ctx) return;
  const t = ctx.currentTime;

  const popOsc = ctx.createOscillator();
  const popGain = ctx.createGain();
  popOsc.type = 'sine';
  popOsc.frequency.setValueAtTime(190, t);
  popOsc.frequency.exponentialRampToValueAtTime(38, t + 0.24);
  popGain.gain.setValueAtTime(0.24, t);
  popGain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
  popOsc.connect(popGain);
  popGain.connect(ctx.destination);
  popOsc.start(t);
  popOsc.stop(t + 0.24);

  const hissDur = 0.65;
  const bufSize = Math.floor(ctx.sampleRate * hissDur);
  const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.45));
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buf;

  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1450, t);
  bp.frequency.exponentialRampToValueAtTime(680, t + hissDur);
  bp.Q.value = 1.6;

  const hGain = ctx.createGain();
  hGain.gain.setValueAtTime(0.20, t);
  hGain.gain.exponentialRampToValueAtTime(0.001, t + hissDur);

  noise.connect(bp);
  bp.connect(hGain);
  hGain.connect(ctx.destination);
  noise.start(t);
}

let _sharedAssets = null;

function getSharedDogAssets() {
  if (_sharedAssets) return _sharedAssets;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#252924';
  ctx.fillRect(0, 0, 128, 128);

  for (let i = 0; i < 420; i++) {
    const x = (i * 59) % 128;
    const y = (i * 37) % 128;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(56, 82, 44, 0.26)' : 'rgba(14, 16, 14, 0.34)';
    ctx.fillRect(x, y, 4, 2);
  }
  const hideTex = new THREE.CanvasTexture(canvas);

  _sharedAssets = {
    hideMat: new THREE.MeshStandardMaterial({ map: hideTex, roughness: 0.85, metalness: 0.05 }),
    darkHideMat: new THREE.MeshStandardMaterial({ color: 0x181b17, roughness: 0.88 }),
    pustuleMat: new THREE.MeshStandardMaterial({
      color: 0x39ff14,
      emissive: 0x26d900,
      emissiveIntensity: 1.35,
      roughness: 0.28,
    }),
    eyeMat: new THREE.MeshBasicMaterial({ color: 0x7dff3b }),
    mouthInnerMat: new THREE.MeshBasicMaterial({ color: 0x1b3d12 }),
    fangMat: new THREE.MeshStandardMaterial({ color: 0xd8d2be, roughness: 0.35 }),
    collarMat: new THREE.MeshStandardMaterial({ color: 0x362820, roughness: 0.7 }),
    metalSpikeMat: new THREE.MeshStandardMaterial({ color: 0x8c96a0, roughness: 0.3, metalness: 0.7 }),

    pustuleGeo: new THREE.IcosahedronGeometry(0.055, 0),
    gasPuffGeo: new THREE.IcosahedronGeometry(1.0, 1),
    gasRingGeo: new THREE.RingGeometry(0.88, 1.0, 28),
  };

  return _sharedAssets;
}

function buildDogLeg(assets, isFront) {
  const hipPivot = new THREE.Group();

  const upperLen = isFront ? 0.24 : 0.26;
  const upperMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.085, upperLen, 0.105),
    assets.hideMat
  );
  upperMesh.position.set(0, -upperLen * 0.45, 0);
  upperMesh.rotation.x = isFront ? 0.12 : -0.22;
  hipPivot.add(upperMesh);

  const kneePivot = new THREE.Group();
  kneePivot.position.set(0, -upperLen * 0.85, isFront ? -0.02 : -0.04);
  hipPivot.add(kneePivot);

  const lowerLen = 0.22;
  const lowerMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.068, lowerLen, 0.075),
    assets.darkHideMat
  );
  lowerMesh.position.set(0, -lowerLen * 0.45, 0.015);
  lowerMesh.rotation.x = isFront ? -0.14 : 0.24;
  kneePivot.add(lowerMesh);

  const paw = new THREE.Mesh(
    new THREE.BoxGeometry(0.078, 0.045, 0.115),
    assets.darkHideMat
  );
  paw.position.set(0, -lowerLen * 0.92, 0.035);
  kneePivot.add(paw);

  return { hipPivot, kneePivot };
}

export function createPlaguehound(options = {}) {
  const assets = getSharedDogAssets();
  const root = new THREE.Group();
  root.name = 'Plaguehound';

  const bodyGroup = new THREE.Group();
  bodyGroup.position.set(0, 0.72, 0);
  root.add(bodyGroup);

  const modelScale = options.scale || 1.68;
  root.scale.setScalar(modelScale);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.29, 0.38), assets.hideMat);
  chest.position.set(0, 0.02, 0.14);
  chest.rotation.x = -0.06;
  bodyGroup.add(chest);

  const abdomen = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.22, 0.34), assets.darkHideMat);
  abdomen.position.set(0, 0.03, -0.18);
  abdomen.rotation.x = 0.08;
  bodyGroup.add(abdomen);

  for (let r = 0; r < 4; r++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.315, 0.024, 0.024), assets.darkHideMat);
    rib.position.set(0, 0.02, 0.02 + r * 0.065);
    bodyGroup.add(rib);
  }

  const pustules = [];
  const pustuleCoords = [
    [0.0, 0.17, 0.14, 1.25],
    [0.14, 0.11, 0.08, 1.05],
    [-0.14, 0.10, 0.18, 0.95],
    [0.05, 0.16, -0.06, 1.15],
    [-0.11, 0.09, -0.16, 0.90],
    [0.12, 0.08, -0.20, 0.85],
  ];
  pustuleCoords.forEach(([px, py, pz, sc]) => {
    const p = new THREE.Mesh(assets.pustuleGeo, assets.pustuleMat);
    p.position.set(px, py, pz);
    p.scale.setScalar(sc);
    bodyGroup.add(p);
    pustules.push(p);
  });

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.10, 0.32);
  bodyGroup.add(headGroup);

  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.21, 0.18), assets.hideMat);
  neck.position.set(0, 0.02, 0.04);
  neck.rotation.x = -0.35;
  headGroup.add(neck);

  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.23, 0.045), assets.collarMat);
  collar.position.set(0, 0.03, 0.08);
  collar.rotation.x = -0.25;
  headGroup.add(collar);

  [-1, 1].forEach((s) => {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.045, 6), assets.metalSpikeMat);
    spike.position.set(s * 0.13, 0.04, 0.08);
    spike.rotation.z = -s * Math.PI * 0.5;
    headGroup.add(spike);
  });

  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.19, 0.22), assets.hideMat);
  skull.position.set(0, 0.08, 0.18);
  headGroup.add(skull);

  const snoutUpper = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.095, 0.18), assets.darkHideMat);
  snoutUpper.position.set(0, 0.055, 0.34);
  headGroup.add(snoutUpper);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.04, 0.03), assets.darkHideMat);
  nose.position.set(0, 0.082, 0.43);
  headGroup.add(nose);

  const mouthGlow = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.03, 0.14), assets.mouthInnerMat);
  mouthGlow.position.set(0, 0.01, 0.31);
  headGroup.add(mouthGlow);

  [-0.045, 0.045].forEach((fx) => {
    const upperFang = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.036, 5), assets.fangMat);
    upperFang.rotation.x = Math.PI;
    upperFang.position.set(fx, -0.005, 0.40);
    headGroup.add(upperFang);
  });

  const jawGroup = new THREE.Group();
  jawGroup.position.set(0, 0.015, 0.22);
  headGroup.add(jawGroup);

  const jawMesh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.048, 0.17), assets.hideMat);
  jawMesh.position.set(0, -0.015, 0.09);
  jawGroup.add(jawMesh);

  [-0.04, 0.04].forEach((fx) => {
    const lowerFang = new THREE.Mesh(new THREE.ConeGeometry(0.010, 0.032, 5), assets.fangMat);
    lowerFang.position.set(fx, 0.02, 0.155);
    jawGroup.add(lowerFang);
  });

  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.024, 0.025), assets.eyeMat);
    eye.position.set(side * 0.072, 0.115, 0.285);
    headGroup.add(eye);

    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.13, 4), assets.darkHideMat);
    ear.position.set(side * 0.078, 0.22, 0.13);
    ear.rotation.x = -0.25;
    ear.rotation.z = -side * 0.18;
    headGroup.add(ear);
  });

  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.10, -0.34);
  bodyGroup.add(tailGroup);

  const tailSeg1 = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.22), assets.darkHideMat);
  tailSeg1.position.set(0, -0.03, -0.10);
  tailSeg1.rotation.x = 0.35;
  tailGroup.add(tailSeg1);

  const legFL = buildDogLeg(assets, true);
  legFL.hipPivot.position.set(0.145, -0.04, 0.24);
  bodyGroup.add(legFL.hipPivot);

  const legFR = buildDogLeg(assets, true);
  legFR.hipPivot.position.set(-0.145, -0.04, 0.24);
  bodyGroup.add(legFR.hipPivot);

  const legBL = buildDogLeg(assets, false);
  legBL.hipPivot.position.set(0.13, -0.03, -0.24);
  bodyGroup.add(legBL.hipPivot);

  const legBR = buildDogLeg(assets, false);
  legBR.hipPivot.position.set(-0.13, -0.03, -0.24);
  bodyGroup.add(legBR.hipPivot);

  const dog = {
    root,
    isDog: true,
    hp: options.hp || 85,
    maxHp: options.hp || 85,
    speed: options.speed || 4.8,
    damage: options.damage || 20,
    attackRange: 1.45,
    attackCooldown: 0,
    lungeTimer: 0,
    animPhase: Math.random() * Math.PI * 2,
    spawnWindow: options.spawnWindow || null,
    hasEnteredArena: false,

    updateAnimation(dt, isMoving = true) {
      const clampedDt = Math.min(dt, 0.05);
      this.animPhase += clampedDt * (isMoving ? 17.5 : 4.0);

      const pulse = 1.0 + Math.sin(this.animPhase * 0.65) * 0.16;
      for (let i = 0; i < pustules.length; i++) {
        const s = pustuleCoords[i][3] * (i % 2 === 0 ? pulse : 2.0 - pulse);
        pustules[i].scale.setScalar(s);
      }

      if (this.lungeTimer > 0) {
        this.lungeTimer = Math.max(0, this.lungeTimer - clampedDt);
        const p = Math.sin((1 - this.lungeTimer / 0.32) * Math.PI);
        bodyGroup.position.y = 0.72 + p * 0.24;
        bodyGroup.rotation.x = -p * 0.32;
        headGroup.rotation.x = p * 0.25;
        jawGroup.rotation.x = p * 0.58;
        legFL.hipPivot.rotation.x = -p * 0.95;
        legFR.hipPivot.rotation.x = -p * 0.95;
        legBL.hipPivot.rotation.x = p * 0.85;
        legBR.hipPivot.rotation.x = p * 0.85;
        return;
      }

      if (isMoving) {
        const g1 = Math.sin(this.animPhase);
        const g2 = Math.sin(this.animPhase + 0.55);
        const r1 = Math.sin(this.animPhase + Math.PI);
        const r2 = Math.sin(this.animPhase + Math.PI + 0.55);

        bodyGroup.position.y = 0.72 + Math.abs(Math.sin(this.animPhase)) * 0.065;
        bodyGroup.rotation.x = Math.cos(this.animPhase) * 0.09;
        headGroup.rotation.x = -Math.cos(this.animPhase) * 0.07;
        jawGroup.rotation.x = 0.22 + Math.max(0, Math.sin(this.animPhase * 0.5)) * 0.18;
        tailGroup.rotation.y = Math.sin(this.animPhase * 1.2) * 0.35;

        legFL.hipPivot.rotation.x = g1 * 0.78;
        legFL.kneePivot.rotation.x = Math.max(0, -g1) * 0.65;

        legFR.hipPivot.rotation.x = g2 * 0.78;
        legFR.kneePivot.rotation.x = Math.max(0, -g2) * 0.65;

        legBL.hipPivot.rotation.x = r1 * 0.82;
        legBL.kneePivot.rotation.x = -Math.max(0, r1) * 0.60;

        legBR.hipPivot.rotation.x = r2 * 0.82;
        legBR.kneePivot.rotation.x = -Math.max(0, r2) * 0.60;
      } else {
        bodyGroup.position.y = 0.71 + Math.sin(this.animPhase) * 0.015;
        bodyGroup.rotation.x = 0;
        jawGroup.rotation.x = 0.28 + Math.sin(this.animPhase) * 0.08;
        legFL.hipPivot.rotation.x = 0;
        legFR.hipPivot.rotation.x = 0;
        legBL.hipPivot.rotation.x = 0;
        legBR.hipPivot.rotation.x = 0;
      }
    },

    triggerAttack() {
      this.lungeTimer = 0.32;
      playDogGrowlSound(true);
    },
  };

  headGroup.traverse((child) => {
    if (child.isMesh) {
      child.userData.zombie = dog;
      child.userData.isHead = true;
    }
  });
  bodyGroup.traverse((child) => {
    if (child.isMesh && !child.userData.zombie) {
      child.userData.zombie = dog;
      child.userData.isHead = false;
    }
  });

  playDogGrowlSound(false);
  return dog;
}

export class ToxicGasManager {
  constructor(scene) {
    this.scene = scene;
    this.clouds = [];
  }

  spawnCloud(position, radius = 2.4, duration = 4.5) {
    const assets = getSharedDogAssets();
    const group = new THREE.Group();
    group.position.set(position.x, position.y, position.z);
    this.scene.add(group);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x39e629,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(assets.gasRingGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    ring.scale.setScalar(radius);
    group.add(ring);

    const puffs = [];
    for (let i = 0; i < 7; i++) {
      const puffMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x39e629 : 0x62ff3b,
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
      });
      const puff = new THREE.Mesh(assets.gasPuffGeo, puffMat);
      const angle = (i / 7) * Math.PI * 2;
      const dist = i === 0 ? 0 : radius * 0.46;
      puff.position.set(
        Math.cos(angle) * dist,
        0.38 + (i % 3) * 0.22,
        Math.sin(angle) * dist
      );
      const baseScale = i === 0 ? radius * 0.56 : radius * 0.42;
      puff.scale.setScalar(baseScale);
      group.add(puff);
      puffs.push({ mesh: puff, mat: puffMat, baseScale, phase: i * 1.1 });
    }

    this.clouds.push({
      group,
      position: position.clone(),
      radius,
      elapsed: 0,
      duration,
      tickTimer: 0.25,
      ringMat,
      puffs,
    });

    playDogAcidExplosionSound();
  }

  update(dt, playerPos, onPlayerGasDamage) {
    for (let i = this.clouds.length - 1; i >= 0; i--) {
      const c = this.clouds[i];
      c.elapsed += dt;

      if (c.elapsed >= c.duration) {
        this.scene.remove(c.group);
        c.ringMat.dispose();
        for (const p of c.puffs) p.mat.dispose();
        this.clouds.splice(i, 1);
        continue;
      }

      const lifeRatio = c.elapsed / c.duration;
      const fade = lifeRatio > 0.72 ? 1 - (lifeRatio - 0.72) / 0.28 : Math.min(1, c.elapsed / 0.25);

      c.group.rotation.y += dt * 0.45;
      c.ringMat.opacity = 0.36 * fade;

      for (const p of c.puffs) {
        const wobble = 1.0 + Math.sin(c.elapsed * 3.2 + p.phase) * 0.12;
        p.mesh.scale.setScalar(p.baseScale * wobble * (0.85 + Math.min(0.25, lifeRatio * 0.4)));
        p.mat.opacity = 0.25 * fade;
      }

      if (playerPos && onPlayerGasDamage) {
        const dx = playerPos.x - c.position.x;
        const dz = playerPos.z - c.position.z;
        const dy = Math.abs(playerPos.y - c.position.y);
        if (dx * dx + dz * dz <= c.radius * c.radius && dy < 2.0) {
          c.tickTimer -= dt;
          if (c.tickTimer <= 0) {
            c.tickTimer = 0.5;
            onPlayerGasDamage(4);
          }
        } else {
          c.tickTimer = Math.min(c.tickTimer, 0.15);
        }
      }
    }
  }

  clear() {
    for (const c of this.clouds) {
      this.scene.remove(c.group);
      c.ringMat.dispose();
      for (const p of c.puffs) p.mat.dispose();
    }
    this.clouds.length = 0;
  }
}
