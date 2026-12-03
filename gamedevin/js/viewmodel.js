// Viewmodel: arma em primeira pessoa — pose hip estilo MW2019, ADS, bob,
// recuo de ferrolho animado, muzzle flash, ejeção de cápsula, inspeção (X)
import * as THREE from 'three';
import { createAK47Viewmodel, AK47_CONFIG } from './ak47.js';
import { createOlympiaViewmodel, OLYMPIA_CONFIG } from './olympia.js';
import { createFlipKnifeViewmodel, FLIP_KNIFE_CONFIG } from './flipknife.js';
import { createM4A1Viewmodel, M4A1_CONFIG } from './m4a1.js';
import { createRPDViewmodel, RPD_CONFIG } from './rpd.js';
import { createKrig6Viewmodel, KRIG6_CONFIG } from './krig6.js';
import { createM1911Viewmodel, M1911_CONFIG } from './m1911.js';
import { createPerkCan } from './perkcan.js';
import { equippedSkin } from './skins.js';

const PALETTE = {
  slide_black: 0x1b1d20, ridge: 0x3d4146, frame_fde: 0xa68f68, frame_dark: 0x8e7952,
  metal_dark: 0x101214, steel: 0x74787e, dot_white: 0xffffff, dot_red: 0xff2200,
  brass: 0xc8a24a, glove: 0x8a7650, glove_dark: 0x5d4f36, sleeve: 0x3a3d30,
  optic_body: 0x23252a, glass: 0x88bbdd,
};
const ROUGH = { steel: 0.35, brass: 0.3, glass: 0.1 };

function mat(name) {
  return new THREE.MeshStandardMaterial({
    color: PALETTE[name] ?? 0x888888,
    roughness: ROUGH[name] ?? 0.62,
    metalness: name === 'steel' || name === 'brass' || name === 'ridge' ? 0.7 : 0.15,
    emissive: name.startsWith('dot_') ? (PALETTE[name] ?? 0) : 0x000000,
    emissiveIntensity: name.startsWith('dot_') ? 1.4 : 0,
  });
}

function box(w, h, d, color, x = 0, y = 0, z = 0, matOpts = {}) {
  const { rough, metal, ...rest } = matOpts;
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness: rough ?? 0.6, metalness: metal ?? 0.2, ...rest })
  );
  m.position.set(x, y, z);
  return m;
}
function cyl(r, len, color, x = 0, y = 0, z = 0, axis = 'z', matOpts = {}) {
  const { rough, metal, ...rest } = matOpts;
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, len, 14),
    new THREE.MeshStandardMaterial({ color, roughness: rough ?? 0.45, metalness: metal ?? 0.65, ...rest })
  );
  if (axis === 'z') m.rotation.x = Math.PI / 2;
  if (axis === 'x') m.rotation.z = Math.PI / 2;
  m.position.set(x, y, z);
  return m;
}
function grp(...children) { const g = new THREE.Group(); children.forEach(c => g.add(c)); return g; }

// ---------- braços/mãos táticas MW2019: pele realista + mangas verde-oliva ----------
// pele com variação térmica, poros e vincos de nós de dedo
export function createRealisticSkinTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  const grad = x.createLinearGradient(0, 0, 128, 128);
  grad.addColorStop(0, '#c2845e'); grad.addColorStop(0.5, '#b0724e'); grad.addColorStop(1, '#965d3d');
  x.fillStyle = grad; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 600; i++) {
    x.fillStyle = i % 2 === 0 ? 'rgba(110,58,35,.12)' : 'rgba(225,175,140,.10)';
    x.fillRect((i * 73) % 128, (i * 41) % 128, 2, 2);
  }
  x.strokeStyle = 'rgba(85,45,28,.22)'; x.lineWidth = 1.2;
  for (let y = 24; y < 128; y += 32) {
    x.beginPath(); x.moveTo(16, y); x.quadraticCurveTo(64, y + 3, 112, y); x.stroke();
  }
  return new THREE.CanvasTexture(c);
}

// tecido militar ripstop com dobras
export function createTacticalSleeveTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#3f4d3c'; x.fillRect(0, 0, 128, 128);
  x.fillStyle = 'rgba(24,30,22,.22)';
  for (let y = 0; y < 128; y += 4) x.fillRect(0, y, 128, 1);
  for (let px = 0; px < 128; px += 4) x.fillRect(px, 0, 1, 128);
  for (let i = 0; i < 8; i++) {
    const y = 10 + i * 15;
    x.strokeStyle = 'rgba(20,26,19,.45)'; x.lineWidth = 3;
    x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(42, y + 6, 86, y - 6, 128, y + 2); x.stroke();
    x.strokeStyle = 'rgba(98,116,92,.28)'; x.lineWidth = 1.5;
    x.beginPath(); x.moveTo(0, y + 2.5); x.bezierCurveTo(42, y + 8.5, 86, y - 3.5, 128, y + 4.5); x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// antebraço com punho de pele + punho de jaqueta dobrado (origem pulso, +Y → cotovelo)
export function createSleevedForearm(skinMat, sleeveMat) {
  const group = new THREE.Group();
  const wristGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.022, 0.0), new THREE.Vector2(0.025, 0.025),
    new THREE.Vector2(0.027, 0.055), new THREE.Vector2(0.029, 0.09),
  ], 14);
  const wristMesh = new THREE.Mesh(wristGeo, skinMat);
  wristMesh.scale.set(0.86, 1.0, 1.14);
  group.add(wristMesh);
  const cuffGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.028, 0.082), new THREE.Vector2(0.037, 0.088),
    new THREE.Vector2(0.039, 0.115), new THREE.Vector2(0.036, 0.138),
    new THREE.Vector2(0.033, 0.142),
  ], 16);
  const cuffMesh = new THREE.Mesh(cuffGeo, sleeveMat);
  cuffMesh.scale.set(0.92, 1.0, 1.16);
  group.add(cuffMesh);
  const cuffSeam = new THREE.Mesh(new THREE.TorusGeometry(0.0375, 0.0018, 6, 18), sleeveMat);
  cuffSeam.rotation.x = Math.PI / 2;
  cuffSeam.scale.set(0.92, 1.16, 1.0);
  cuffSeam.position.y = 0.132;
  group.add(cuffSeam);
  const sleeveGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.034, 0.138), new THREE.Vector2(0.043, 0.175),
    new THREE.Vector2(0.046, 0.23), new THREE.Vector2(0.051, 0.3),
    new THREE.Vector2(0.054, 0.38),
  ], 16);
  const sleeveMesh = new THREE.Mesh(sleeveGeo, sleeveMat);
  sleeveMesh.scale.set(0.95, 1.0, 1.15);
  group.add(sleeveMesh);
  return group;
}

function connectForearm(forearm, wristPos, elbowPos) {
  forearm.position.copy(wristPos);
  const d = new THREE.Vector3().subVectors(elbowPos, wristPos);
  const dist = d.length();
  forearm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  forearm.scale.y = (dist * 1.1) / 0.38; // lathe tem 0.38 de comprimento
}

// dedo curvo contínuo (TubeGeometry + pontas arredondadas) pra abraçar a empunhadura
export function createCurvedFingerTube(pointsArray, radius, material) {
  const curve = new THREE.CatmullRomCurve3(pointsArray);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, radius, 8, false), material);
  const startCap = new THREE.Mesh(new THREE.SphereGeometry(radius, 8, 6), material);
  startCap.position.copy(pointsArray[0]);
  mesh.add(startCap);
  const endCap = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.92, 8, 6), material);
  endCap.position.copy(pointsArray[pointsArray.length - 1]);
  mesh.add(endCap);
  return mesh;
}

// pegada dupla de pistola estilo MW2019 (X16/Glock) — coordenadas na empunhadura da G19X
function createMW2019PistolHands(skinMat, sleeveMat) {
  const rig = new THREE.Group();
  rig.name = 'MW2019_PistolHands';

  const webBridge = createCurvedFingerTube([
    new THREE.Vector3(0.013, -0.008, 0.008), new THREE.Vector3(0.009, -0.003, 0.019),
    new THREE.Vector3(0.0, -0.002, 0.022), new THREE.Vector3(-0.011, -0.002, 0.016),
  ], 0.0085, skinMat);
  rig.add(webBridge);

  const rightPalm = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.036, 6, 12), skinMat);
  rightPalm.scale.set(0.75, 1.0, 1.35);
  rightPalm.position.set(0.0135, -0.028, 0.007);
  rightPalm.rotation.set(-0.32, 0.12, -0.08);
  rig.add(rightPalm);

  const backstrapCover = new THREE.Mesh(new THREE.CapsuleGeometry(0.0115, 0.044, 6, 10), skinMat);
  backstrapCover.scale.set(1.05, 1.0, 0.85);
  backstrapCover.position.set(0.002, -0.032, 0.021);
  backstrapCover.rotation.x = -0.34;
  rig.add(backstrapCover);

  for (let i = 0; i < 3; i++) {
    const y = -0.027 - i * 0.0125, zBase = -0.012 + i * 0.0042;
    rig.add(createCurvedFingerTube([
      new THREE.Vector3(0.015, y + 0.002, zBase + 0.008), new THREE.Vector3(0.014, y, zBase - 0.008),
      new THREE.Vector3(0.0, y - 0.001, zBase - 0.012), new THREE.Vector3(-0.012, y - 0.001, zBase - 0.006),
    ], 0.0058 - i * 0.0003, skinMat));
  }

  rig.add(createCurvedFingerTube([
    new THREE.Vector3(0.0155, -0.01, -0.004), new THREE.Vector3(0.0152, -0.006, -0.026),
    new THREE.Vector3(0.0142, -0.003, -0.048), new THREE.Vector3(0.013, -0.001, -0.064),
  ], 0.0054, skinMat));

  rig.add(createCurvedFingerTube([
    new THREE.Vector3(-0.011, -0.002, 0.016), new THREE.Vector3(-0.0138, 0.001, 0.004),
    new THREE.Vector3(-0.0142, 0.003, -0.011), new THREE.Vector3(-0.0135, 0.003, -0.022),
  ], 0.0064, skinMat));

  const leftPalm = new THREE.Mesh(new THREE.CapsuleGeometry(0.0145, 0.038, 6, 12), skinMat);
  leftPalm.scale.set(0.78, 1.0, 1.38);
  leftPalm.position.set(-0.0145, -0.034, 0.004);
  leftPalm.rotation.set(-0.32, -0.1, 0.08);
  rig.add(leftPalm);

  for (let i = 0; i < 4; i++) {
    const y = -0.028 - i * 0.012, zBase = -0.016 + i * 0.0042;
    rig.add(createCurvedFingerTube([
      new THREE.Vector3(-0.016, y + 0.002, zBase + 0.006), new THREE.Vector3(-0.016, y, zBase - 0.011),
      new THREE.Vector3(0.0, y - 0.001, zBase - 0.016), new THREE.Vector3(0.0155, y - 0.001, zBase - 0.009),
    ], 0.0058 - i * 0.00035, skinMat));
  }

  rig.add(createCurvedFingerTube([
    new THREE.Vector3(-0.0155, -0.012, -0.004), new THREE.Vector3(-0.0155, -0.006, -0.024),
    new THREE.Vector3(-0.0148, -0.003, -0.044), new THREE.Vector3(-0.0138, -0.002, -0.058),
  ], 0.0065, skinMat));

  const rightForearm = createSleevedForearm(skinMat, sleeveMat);
  connectForearm(rightForearm, new THREE.Vector3(0.018, -0.046, 0.026), new THREE.Vector3(0.145, -0.195, 0.245));
  rig.add(rightForearm);
  const leftForearm = createSleevedForearm(skinMat, sleeveMat);
  connectForearm(leftForearm, new THREE.Vector3(-0.018, -0.05, 0.024), new THREE.Vector3(-0.155, -0.195, 0.245));
  rig.add(leftForearm);

  return rig;
}

// pegada de arma longa (C-clamp no guarda-mão + grip) com mangas realistas
function createRifleHands(skinMat, sleeveMat) {
  const rig = new THREE.Group();
  rig.name = 'Tactical_RifleHands';

  const leftForearm = createSleevedForearm(skinMat, sleeveMat);
  const rightForearm = createSleevedForearm(skinMat, sleeveMat);
  rig.add(leftForearm, rightForearm);

  const leftHand = new THREE.Group();
  const rightHand = new THREE.Group();
  rig.add(leftHand, rightHand);

  const lPalm = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.036, 6, 10), skinMat);
  lPalm.rotation.set(Math.PI / 2, 0, 0.25);
  lPalm.scale.set(1.2, 1.0, 0.7);
  leftHand.add(lPalm);

  leftHand.add(createCurvedFingerTube([
    new THREE.Vector3(-0.012, 0.004, 0.015), new THREE.Vector3(-0.016, 0.014, -0.008),
    new THREE.Vector3(-0.014, 0.018, -0.032),
  ], 0.0062, skinMat));

  for (let i = 0; i < 4; i++) {
    const z = -0.024 + i * 0.012;
    leftHand.add(createCurvedFingerTube([
      new THREE.Vector3(0.012, -0.008, z), new THREE.Vector3(0.022, -0.002, z),
      new THREE.Vector3(0.02, 0.012, z),
    ], 0.0055, skinMat));
  }

  const rPalm = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.036, 6, 10), skinMat);
  rPalm.scale.set(0.75, 1.0, 1.25);
  rightHand.add(rPalm);

  for (let i = 0; i < 3; i++) {
    const y = -0.004 - i * 0.012;
    rightHand.add(createCurvedFingerTube([
      new THREE.Vector3(0.012, y, -0.01), new THREE.Vector3(0.0, y, -0.022),
      new THREE.Vector3(-0.012, y, -0.014),
    ], 0.0055, skinMat));
  }

  // refs + cotovelos por arma (elbowL/R podem ser sobrescritos em applyWeaponPose)
  rig.leftHand = leftHand; rig.rightHand = rightHand;
  rig.leftForearm = leftForearm; rig.rightForearm = rightForearm;
  rig.elbowL = new THREE.Vector3(-0.24, -0.21, 0.2);
  rig.elbowR = new THREE.Vector3(0.21, -0.25, 0.32);

  rig.updateOffsets = function (leftOffset, rightOffset) {
    leftHand.position.copy(leftOffset);
    rightHand.position.copy(rightOffset);
    connectForearm(leftForearm, leftOffset.clone().add(new THREE.Vector3(-0.01, -0.01, 0.028)), rig.elbowL);
    connectForearm(rightForearm, rightOffset.clone().add(new THREE.Vector3(0.012, -0.014, 0.02)), rig.elbowR);
  };

  return rig;
}

// conjunto completo: rigs de pistola + fuzil, alternados por applyWeaponPose(config)
function createTacticalArms() {
  const armsGroup = new THREE.Group();
  armsGroup.name = 'TacticalArms_MW2019';

  const skinMat = new THREE.MeshStandardMaterial({ map: createRealisticSkinTexture(), roughness: 0.68, metalness: 0.03 });
  const sleeveMat = new THREE.MeshStandardMaterial({ map: createTacticalSleeveTexture(), roughness: 0.85, metalness: 0.04 });

  const pistolHands = createMW2019PistolHands(skinMat, sleeveMat);
  const rifleHands = createRifleHands(skinMat, sleeveMat);
  rifleHands.visible = false;
  armsGroup.add(pistolHands, rifleHands);

  // refs públicas (rifle) pra coreografia de recarga / reparenting da Olympia
  armsGroup.leftHand = rifleHands.leftHand;
  armsGroup.rightHand = rifleHands.rightHand;
  armsGroup.leftForearm = rifleHands.leftForearm;
  armsGroup.rightForearm = rifleHands.rightForearm;

  // move a mão esquerda mantendo o antebraço colado (usado na recarga)
  armsGroup.moveLeftHand = function (pos) {
    rifleHands.updateOffsets(pos, rifleHands.rightHand.position);
  };

  // idem p/ a direita (alavanca de manejo da RPD é do lado direito)
  armsGroup.moveRightHand = function (pos) {
    rifleHands.updateOffsets(rifleHands.leftHand.position, pos);
  };

  armsGroup.applyWeaponPose = function (cfg) {
    const isPistol = cfg && cfg.category === 'PISTOL';
    pistolHands.visible = isPistol;
    rifleHands.visible = !isPistol;
    if (!isPistol && cfg) {
      if (cfg.leftElbow) { rifleHands.elbowL.copy(cfg.leftElbow); rifleHands.elbowLBase = cfg.leftElbow.clone(); }
      if (cfg.rightElbow) rifleHands.elbowR.copy(cfg.rightElbow);
      rifleHands.updateOffsets(
        cfg.leftHandOffset || new THREE.Vector3(-0.02, -0.014, -0.16),
        cfg.rightHandOffset || new THREE.Vector3(0.012, -0.062, 0.115)
      );
    }
  };

  armsGroup.setAimDrop = function (a) {
    const b = rifleHands.elbowLBase;
    if (!b) return;
    rifleHands.elbowL.set(b.x - 0.025 * (1 - a), b.y - (0.045 - a * 0.035), b.z);
    rifleHands.updateOffsets(rifleHands.leftHand.position, rifleHands.rightHand.position);
  };

  // Pack-a-Punch não deve pintar pele/manga — marca o grupo inteiro
  armsGroup.userData.papIgnore = true;
  return armsGroup;
}

// ---------- física do viewmodel: sway de mouse, bob, pouso, recuo em mola ----------
class ViewmodelPhysics {
  constructor(holder) {
    this.holder = holder;
    this.swayPos = new THREE.Vector3();
    this.swayRot = new THREE.Vector3();
    this.recoilPos = new THREE.Vector3();
    this.recoilRot = new THREE.Vector3();
    this.recoilVel = new THREE.Vector3();
    this.bobTimer = 0;
    this.verticalVelSmooth = 0;
    this.landDip = 0;
    this.wasGrounded = true;
  }
  addRecoil(kickBack = 0.032, kickUp = 0.048, sideJitter = 0.015) {
    this.recoilPos.z += kickBack;
    this.recoilPos.y += kickBack * 0.22;
    this.recoilVel.x += kickUp;
    this.recoilVel.y += (Math.random() - 0.5) * sideJitter;
    this.recoilVel.z += (Math.random() - 0.5) * sideJitter * 1.6;
  }
  update(dt, state) {
    const d = Math.min(dt, 0.05);
    const aim = state.isAiming ? 0.25 : 1;
    const tsx = THREE.MathUtils.clamp(-state.mouseDeltaX * 0.00045, -0.024, 0.024) * aim;
    const tsy = THREE.MathUtils.clamp(state.mouseDeltaY * 0.00045, -0.024, 0.024) * aim;
    this.swayPos.x = THREE.MathUtils.lerp(this.swayPos.x, tsx, d * 11);
    this.swayPos.y = THREE.MathUtils.lerp(this.swayPos.y, tsy, d * 11);
    this.swayRot.y = THREE.MathUtils.lerp(this.swayRot.y, tsx * 1.8, d * 11);
    this.swayRot.z = THREE.MathUtils.lerp(this.swayRot.z, tsx * 2.2, d * 11);
    this.swayRot.x = THREE.MathUtils.lerp(this.swayRot.x, tsy * 1.5, d * 11);

    let bobX = 0, bobY = 0, bobRoll = 0;
    if (state.isGrounded && state.moveSpeed > 0.1) {
      this.bobTimer += d * (8.5 + state.moveSpeed * 0.8);
      bobX = Math.cos(this.bobTimer * 0.5) * 0.007 * aim;
      bobY = Math.abs(Math.sin(this.bobTimer)) * -0.008 * aim;
      bobRoll = Math.cos(this.bobTimer * 0.5) * 0.02 * aim;
    } else {
      this.bobTimer += d * 2;
      bobY = Math.sin(this.bobTimer) * 0.0014 * aim;
    }

    if (!this.wasGrounded && state.isGrounded)
      this.landDip = THREE.MathUtils.clamp(Math.abs(this.verticalVelSmooth) * 0.004, 0.014, 0.05);
    this.wasGrounded = state.isGrounded;
    this.verticalVelSmooth = THREE.MathUtils.lerp(this.verticalVelSmooth, state.velocityY || 0, d * 12);
    this.landDip = THREE.MathUtils.lerp(this.landDip, 0, d * 9);
    const airOff = THREE.MathUtils.clamp(-this.verticalVelSmooth * 0.0022, -0.028, 0.028) * aim;

    const stiff = 190, damp = 17;
    this.recoilVel.x += (-stiff * this.recoilRot.x - damp * this.recoilVel.x) * d;
    this.recoilVel.y += (-stiff * this.recoilRot.y - damp * this.recoilVel.y) * d;
    this.recoilVel.z += (-stiff * this.recoilRot.z - damp * this.recoilVel.z) * d;
    this.recoilRot.addScaledVector(this.recoilVel, d);
    this.recoilPos.lerp(new THREE.Vector3(), d * 18);

    this.holder.position.set(
      state.basePos.x + this.swayPos.x + bobX + this.recoilPos.x,
      state.basePos.y + this.swayPos.y + bobY + airOff - this.landDip + this.recoilPos.y,
      state.basePos.z + this.recoilPos.z
    );
    this.holder.rotation.set(
      state.baseRot.x + this.swayRot.x + this.recoilRot.x - this.landDip * 1.4,
      state.baseRot.y + this.swayRot.y + this.recoilRot.y,
      state.baseRot.z + this.swayRot.z + bobRoll + this.recoilRot.z
    );
  }
}

// ---------- SMG silenciada voxel/PS1 ----------
// receiver/handguard: linhas de estamparia, pinos e desgaste de borda
function mp5BodyTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#363d47'; x.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 550; i++) {
    x.fillStyle = i % 2 === 0 ? 'rgba(18,22,28,.18)' : 'rgba(95,108,124,.14)';
    x.fillRect((i * 67) % 256, (i * 43) % 128, 2, 2);
  }
  x.fillStyle = '#22272e'; x.fillRect(0, 28, 256, 4);
  x.fillStyle = '#525d6b'; x.fillRect(0, 32, 256, 2);
  x.fillStyle = '#22272e'; x.fillRect(0, 88, 256, 4);
  x.fillStyle = '#525d6b'; x.fillRect(0, 92, 256, 2);
  x.strokeStyle = 'rgba(130,145,165,.35)'; x.lineWidth = 2;
  x.strokeRect(2, 2, 252, 124);
  for (const px of [32, 128, 220]) {
    x.fillStyle = '#1b1f24';
    x.beginPath(); x.arc(px, 64, 5, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#6c7888'; x.lineWidth = 1.2; x.stroke();
  }
  return new THREE.CanvasTexture(c);
}

// ressaltos do handguard Navy / recartilhado do silenciador
function mp5GripTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#282c32'; x.fillRect(0, 0, 64, 128);
  for (let y = 0; y < 128; y += 8) {
    x.fillStyle = '#17191d'; x.fillRect(0, y, 64, 3);
    x.fillStyle = '#3f4650'; x.fillRect(0, y + 3, 64, 1.5);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 2);
  return t;
}

// tampão traseiro granulado (visto de perto no ADS)
function mp5StippledTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#2a2e34'; x.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 320; i++) {
    x.fillStyle = i % 2 === 0 ? '#16181c' : '#434952';
    x.fillRect((i * 53) % 64, (i * 37) % 64, 2, 2);
  }
  return new THREE.CanvasTexture(c);
}

// trilho Picatinny superior
function mp5RailTexture() {
  const c = document.createElement('canvas'); c.width = 32; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#2d333b'; x.fillRect(0, 0, 32, 128);
  for (let y = 0; y < 128; y += 8) {
    x.fillStyle = '#15181c'; x.fillRect(2, y, 28, 4);
    x.fillStyle = '#56606e'; x.fillRect(2, y + 4, 28, 1.5);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 2);
  return t;
}

// decalque do seletor HK (safe/semi/auto)
function mp5SelectorTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const x = c.getContext('2d');
  x.clearRect(0, 0, 128, 64);
  x.fillStyle = '#e8edf2';
  x.fillRect(22, 28, 14, 4);
  x.fillStyle = '#e04848';
  x.fillRect(46, 18, 14, 4);
  x.fillRect(70, 20, 14, 3); x.fillRect(70, 26, 14, 3); x.fillRect(70, 32, 14, 3);
  x.strokeStyle = 'rgba(160,175,195,.45)'; x.lineWidth = 1.5;
  x.strokeRect(12, 10, 100, 42);
  return new THREE.CanvasTexture(c);
}

// face do tambor diopter HK com o "4" dourado
function mp5DrumTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#292e36'; x.fillRect(0, 0, 64, 64);
  x.fillStyle = '#424954';
  for (let y = 0; y < 64; y += 4) { x.fillRect(0, y, 16, 2); x.fillRect(48, y, 16, 2); }
  x.fillStyle = '#d4af57';
  x.font = 'bold 24px sans-serif'; x.textAlign = 'center';
  x.fillText('4', 32, 46);
  return new THREE.CanvasTexture(c);
}

export function buildMp5() {
  const g = new THREE.Group();
  const bluedSteel = new THREE.MeshStandardMaterial({ map: mp5BodyTexture(), color: 0xb8c2cf, roughness: 0.44, metalness: 0.36 });
  const darkSteel = new THREE.MeshStandardMaterial({ color: 0x343a42, roughness: 0.42, metalness: 0.42 });
  const polymer = new THREE.MeshStandardMaterial({ color: 0x282c32, roughness: 0.62, metalness: 0.14 });
  const handguardMat = new THREE.MeshStandardMaterial({ map: mp5GripTexture(), color: 0xa6aeb8, roughness: 0.58, metalness: 0.18 });
  const stippled = new THREE.MeshStandardMaterial({ map: mp5StippledTexture(), color: 0xb0b8c2, roughness: 0.52, metalness: 0.25 });
  const suppMat = new THREE.MeshStandardMaterial({ color: 0x2c3138, roughness: 0.46, metalness: 0.4 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0x9aa4b0, roughness: 0.28, metalness: 0.65 });
  const railMat = new THREE.MeshStandardMaterial({ map: mp5RailTexture(), color: 0xb0bac7, roughness: 0.42, metalness: 0.38 });

  // ---- 1. coronha retrátil MP5A3 (duas hastes + buttplate) + tampão ----
  const endCap = new THREE.Mesh(new THREE.CylinderGeometry(0.0195, 0.0205, 0.042, 16), stippled);
  endCap.rotation.x = Math.PI / 2;
  endCap.position.set(0, 0.016, 0.185);
  g.add(endCap);
  const rearBufferRing = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.014, 16), darkSteel);
  rearBufferRing.rotation.x = Math.PI / 2;
  rearBufferRing.position.set(0, 0.016, 0.208);
  g.add(rearBufferRing);
  for (const s of [-1, 1]) {
    const stockRail = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.285, 8), chrome);
    stockRail.rotation.x = Math.PI / 2;
    stockRail.position.set(s * 0.0205, 0.014, 0.125);
    g.add(stockRail);
    g.add(box(0.008, 0.012, 0.016, 0x343a42, s * 0.0205, 0.014, 0.195));
  }
  const buttplate = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.078, 0.016), polymer);
  buttplate.position.set(0, -0.006, 0.268);
  g.add(buttplate);
  const buttpad = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.082, 0.006), handguardMat);
  buttpad.position.set(0, -0.006, 0.277);
  g.add(buttpad);

  // ---- 2. receiver: upper tubular + mid + lower + ejection port/bolt ----
  const upperTube = new THREE.Mesh(new THREE.CylinderGeometry(0.0185, 0.0185, 0.235, 16), bluedSteel);
  upperTube.rotation.x = Math.PI / 2;
  upperTube.position.set(0, 0.019, 0.052);
  g.add(upperTube);
  const midReceiver = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.022, 0.232), bluedSteel);
  midReceiver.position.set(0, 0.008, 0.052);
  g.add(midReceiver);
  const ejection = new THREE.Mesh(
    new THREE.BoxGeometry(0.004, 0.013, 0.042),
    new THREE.MeshBasicMaterial({ color: 0x111317 })
  );
  ejection.position.set(0.0175, 0.018, -0.012);
  g.add(ejection);
  const boltCarrier = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.01, 0.034), chrome);
  boltCarrier.position.set(0.0182, 0.018, -0.012);
  g.add(boltCarrier);
  const lower = new THREE.Mesh(new THREE.BoxGeometry(0.033, 0.028, 0.228), polymer);
  lower.position.set(0, -0.014, 0.05);
  g.add(lower);

  // decalques pictográficos + alavancas de seletor ambidextras
  const selTex = mp5SelectorTexture();
  for (const s of [-1, 1]) {
    const decal = new THREE.Mesh(
      new THREE.PlaneGeometry(0.075, 0.036),
      new THREE.MeshBasicMaterial({ map: selTex, transparent: true, depthWrite: false })
    );
    decal.rotation.y = s * (Math.PI / 2);
    decal.position.set(s * 0.017, -0.014, 0.065);
    g.add(decal);
    const lever = box(0.004, 0.005, 0.018, 0x343a42, s * 0.0185, -0.012, 0.072);
    lever.rotation.x = 0.45;
    g.add(lever);
  }

  // guarda-mato + gatilho + grip
  g.add(box(0.016, 0.0045, 0.052, 0x282c32, 0, -0.038, 0.022));
  const tgf = box(0.016, 0.016, 0.005, 0x282c32, 0, -0.031, -0.003);
  tgf.rotation.x = 0.22;
  g.add(tgf);
  const trigger = box(0.0045, 0.016, 0.005, 0x9aa4b0, 0, -0.026, 0.028);
  trigger.rotation.x = 0.32;
  g.add(trigger);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.086, 0.042), handguardMat);
  grip.position.set(0, -0.062, 0.098);
  grip.rotation.x = -0.3;
  g.add(grip);
  const gripCap = box(0.03, 0.007, 0.045, 0x282c32, 0, -0.102, 0.111);
  gripCap.rotation.x = -0.3;
  g.add(gripCap);

  // ---- 3. trilho + diopter traseiro HK (linha de mira y = 0.064) ----
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.021, 0.007, 0.145), railMat);
  topRail.position.set(0, 0.038, 0.022);
  g.add(topRail);
  const rearSight = new THREE.Group();
  rearSight.position.set(0, 0.036, 0.132);
  rearSight.add(new THREE.Mesh(new THREE.BoxGeometry(0.031, 0.014, 0.028), darkSteel));
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.0045, 0.026, 0.022), bluedSteel);
    ear.position.set(s * 0.013, 0.017, 0);
    rearSight.add(ear);
  }
  const hkDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0105, 0.0105, 0.016, 14),
    new THREE.MeshStandardMaterial({ map: mp5DrumTexture(), roughness: 0.4, metalness: 0.45 })
  );
  hkDrum.rotation.x = 0.45;
  hkDrum.position.y = 0.016;
  rearSight.add(hkDrum);
  const rearRing = new THREE.Mesh(new THREE.TorusGeometry(0.0075, 0.0018, 8, 18), darkSteel);
  rearRing.position.set(0, 0.028, -0.002);
  rearSight.add(rearRing);
  g.add(rearSight);

  // ---- 4. tubo de armar + maneta HK (animável) + handguard Navy ----
  const cockingTube = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.168, 14), bluedSteel);
  cockingTube.rotation.x = Math.PI / 2;
  cockingTube.position.set(0, 0.022, -0.142);
  g.add(cockingTube);
  g.add(box(0.008, 0.007, 0.016, 0x343a42, -0.011, 0.024, -0.192));
  const maneta = new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.005, 0.022, 8), polymer);
  maneta.rotation.z = Math.PI / 2 - 0.32;
  maneta.position.set(-0.02, 0.027, -0.192);
  g.add(maneta);
  const handguard = new THREE.Mesh(new THREE.CylinderGeometry(0.0195, 0.0225, 0.156, 16), handguardMat);
  handguard.rotation.x = Math.PI / 2;
  handguard.scale.set(0.94, 1.16, 1);
  handguard.position.set(0, 0.003, -0.14);
  g.add(handguard);

  // ---- 5. massa tripla + aro de mira + sling loop + silenciador QD ----
  g.add(box(0.018, 0.036, 0.02, 0x343a42, 0, 0.016, -0.224));
  const frontHood = new THREE.Mesh(new THREE.TorusGeometry(0.01, 0.0021, 8, 20), darkSteel);
  frontHood.position.set(0, 0.064, -0.224);
  g.add(frontHood);
  const frontPost = box(0.002, 0.01, 0.002, 0x9aa4b0, 0, 0.06, -0.224);
  g.add(frontPost);
  const slingLoop = new THREE.Mesh(new THREE.TorusGeometry(0.007, 0.0018, 6, 12), chrome);
  slingLoop.rotation.y = Math.PI / 2;
  slingLoop.position.set(-0.013, 0.012, -0.224);
  g.add(slingLoop);

  const suppG = new THREE.Group();
  suppG.position.set(0, 0.007, -0.234);
  const qdCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.0145, 0.0135, 0.022, 16), darkSteel);
  qdCollar.rotation.x = Math.PI / 2; qdCollar.position.z = -0.011;
  suppG.add(qdCollar);
  const suppTube = new THREE.Mesh(new THREE.CylinderGeometry(0.0162, 0.0162, 0.148, 18), suppMat);
  suppTube.rotation.x = Math.PI / 2; suppTube.position.z = -0.095;
  suppG.add(suppTube);
  const suppKnurl = new THREE.Mesh(new THREE.CylinderGeometry(0.0168, 0.0168, 0.032, 18), handguardMat);
  suppKnurl.rotation.x = Math.PI / 2; suppKnurl.position.z = -0.072;
  suppG.add(suppKnurl);
  const suppCap = new THREE.Mesh(new THREE.CylinderGeometry(0.0135, 0.0162, 0.01, 16), darkSteel);
  suppCap.rotation.x = Math.PI / 2; suppCap.position.z = -0.174;
  suppG.add(suppCap);
  const suppBore = new THREE.Mesh(
    new THREE.CircleGeometry(0.0055, 12),
    new THREE.MeshBasicMaterial({ color: 0x050608 })
  );
  suppBore.rotation.y = Math.PI; suppBore.position.z = -0.1795;
  suppG.add(suppBore);
  g.add(suppG);

  // ---- 6. magwell + mag curvo 9mm (grupo p/ animar recarga) ----
  g.add(box(0.03, 0.018, 0.044, 0x343a42, 0, -0.028, -0.042));
  const magG = new THREE.Group();
  const magU = box(0.021, 0.056, 0.035, 0xb8c2cf, 0, -0.058, -0.048); magU.rotation.x = -0.14; magU.material = bluedSteel;
  const magM = box(0.021, 0.052, 0.035, 0xb8c2cf, 0, -0.104, -0.06); magM.rotation.x = -0.28; magM.material = bluedSteel;
  const magL = box(0.021, 0.048, 0.035, 0xb8c2cf, 0, -0.146, -0.078); magL.rotation.x = -0.4; magL.material = bluedSteel;
  const magBand = new THREE.Mesh(
    new THREE.BoxGeometry(0.0222, 0.012, 0.0365),
    new THREE.MeshStandardMaterial({ color: 0x2b6cb0, roughness: 0.5 })
  );
  magBand.position.set(0, -0.122, -0.068); magBand.rotation.x = -0.34;
  const magFloor = box(0.023, 0.006, 0.038, 0x282c32, 0, -0.168, -0.088);
  magFloor.rotation.x = -0.4;
  magG.add(magU, magM, magL, magBand, magFloor);
  g.add(magG);

  // ---- 7. blowback do bolt carrier ----
  let boltOff = 0;
  g.triggerBlowback = () => { boltOff = 0.014; };
  g.updateAnimation = dt => {
    boltOff = THREE.MathUtils.lerp(boltOff, 0, Math.min(1, dt * 30));
    boltCarrier.position.z = -0.012 + boltOff;
  };

  // âncoras das mãos (do MP5_CONFIG: handguard e grip)
  const anchors = {
    leftHandTarget: { pos: new THREE.Vector3(-0.018, -0.014, -0.145), rot: new THREE.Euler(0.1, Math.PI / 2 - 0.15, 0.3) },
    rightHandTarget: { pos: new THREE.Vector3(0.01, -0.056, 0.098), rot: new THREE.Euler(-Math.PI / 2 + 0.1, -Math.PI / 2, 0.15) },
  };
  const arms = createTacticalArms();
  arms.applyWeaponPose({
    leftHandOffset: anchors.leftHandTarget.pos,
    rightHandOffset: anchors.rightHandTarget.pos,
    leftElbow: new THREE.Vector3(-0.25, -0.45, -0.05),
    rightElbow: new THREE.Vector3(0.25, -0.4, 0.3),
  });
  g.add(arms);

  g.scale.setScalar(1.55); // modelo bruto ~0.7 de comprimento → enche a tela como as outras
  return { group: g, sightY: 0.064 * 1.55, muzzleZ: -0.414 * 1.55, magG, maneta, arms, handL: arms.leftHand, handL0: arms.leftHand.position.clone(), moveHandL: p => arms.moveLeftHand(p), anchors };
}

// ---------- Olympia: over-under double-barrel ----------
export function buildOlympia(skin) {
  const g = createOlympiaViewmodel(skin === 'default' ? undefined : skin);
  const anchors = {
    leftHandTarget: { pos: OLYMPIA_CONFIG.leftHandOffset },
    rightHandTarget: { pos: OLYMPIA_CONFIG.rightHandOffset },
  };
  const arms = createTacticalArms();
  arms.applyWeaponPose({
    leftHandOffset: anchors.leftHandTarget.pos,
    rightHandOffset: anchors.rightHandTarget.pos,
    leftElbow: new THREE.Vector3(-0.5, -0.32, 0.05),
    rightElbow: new THREE.Vector3(0.3, -0.42, 0.32),
  });
  g.add(arms);
  return {
    group: g, sightY: 0.052, muzzleZ: -0.5,
    arms, handL: arms.leftHand, handL0: arms.leftHand.position.clone(),
    moveHandL: p => arms.moveLeftHand(p), anchors,
    ownAnims: true, // coreografia própria (animRoot): saque com snap, recarga 2 balotes, forend no tiro
    followHandL: true,
    triggerBlowback: () => g.triggerFire(),
  };
}

// ---------- XM4: rifle de assalto (receiver oliva, handguard canelado) ----------
function ribbedHandguardTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#252922'; x.fillRect(0, 0, 64, 128);
  for (let y = 0; y < 128; y += 8) {
    x.fillStyle = '#141713'; x.fillRect(0, y, 64, 3);
    x.fillStyle = '#363b31'; x.fillRect(0, y + 3, 64, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 2);
  return t;
}
// XM4 — texturas procedurais (desgaste de metal, tecido, marcações, mag, birdcage)
function xm4MetalTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#26292a'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) {
    const v = 30 + Math.random() * 26;
    x.fillStyle = `rgba(${v},${v + 2},${v + 1},0.5)`;
    x.fillRect(Math.random() * 128, Math.random() * 128, 1.5, 1.5);
  }
  x.strokeStyle = 'rgba(140,150,150,0.16)';
  for (let i = 0; i < 26; i++) {
    x.lineWidth = Math.random() * 1.2;
    x.beginPath();
    const sx = Math.random() * 128, sy = Math.random() * 128;
    x.moveTo(sx, sy);
    x.lineTo(sx + (Math.random() - 0.5) * 46, sy + (Math.random() - 0.5) * 18);
    x.stroke();
  }
  x.fillStyle = 'rgba(160,165,158,0.08)';
  for (let i = 0; i < 12; i++) x.fillRect(Math.random() * 128, 0, 1.5, 128);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function xm4OliveTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#3b4234'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 800; i++) {
    const v = 42 + Math.random() * 24;
    x.fillStyle = `rgba(${v},${v + 8},${v - 8},0.45)`;
    x.fillRect(Math.random() * 128, Math.random() * 128, 1.6, 1.6);
  }
  x.strokeStyle = 'rgba(20,22,16,0.25)';
  for (let i = 0; i < 14; i++) {
    x.beginPath();
    const sx = Math.random() * 128, sy = Math.random() * 128;
    x.moveTo(sx, sy); x.lineTo(sx + (Math.random() - 0.5) * 30, sy + (Math.random() - 0.5) * 30);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function xm4FabricTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#4a5234'; x.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 64; i += 3) {
    x.fillStyle = i % 6 ? '#424a2e' : '#565f3c';
    x.fillRect(0, i, 64, 1.4);
    x.fillRect(i, 0, 1.4, 64);
  }
  for (let i = 0; i < 120; i++) {
    x.fillStyle = 'rgba(30,34,20,0.35)';
    x.fillRect(Math.random() * 64, Math.random() * 64, 1.2, 1.2);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
// fibra de carbono — trama 2x2 diagonal, grafite escuro com brilho nos fios
function carbonFiberTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#101114'; x.fillRect(0, 0, 64, 64);
  const cell = 8;
  for (let cy = 0; cy < 8; cy++) {
    for (let cx = 0; cx < 8; cx++) {
      const horiz = (cx + cy) % 2 === 0;
      const px = cx * cell, py = cy * cell;
      // cada célula = feixe de fios (2 direções alternadas = trama)
      for (let i = 0; i < 4; i++) {
        const shade = 30 + (i % 2) * 14 + ((cx * 7 + cy * 3) % 5) * 4;
        x.fillStyle = `rgb(${shade},${shade + 2},${shade + 6})`;
        if (horiz) x.fillRect(px, py + i * 2, cell, 1.6);
        else x.fillRect(px + i * 2, py, 1.6, cell);
      }
      // brilho de topo no feixe
      x.fillStyle = 'rgba(120,128,150,0.28)';
      if (horiz) x.fillRect(px, py, cell, 1);
      else x.fillRect(px, py, 1, cell);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function xm4MarkingTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 96;
  const x = c.getContext('2d');
  x.clearRect(0, 0, 256, 96);
  x.fillStyle = 'rgba(196,198,188,0.92)';
  x.font = 'bold 30px monospace';
  x.fillText('STATE', 8, 34);
  x.font = '15px monospace';
  x.fillText('CAL 5.56×45 MM', 8, 58);
  x.fillText('S/N 884021', 8, 76);
  x.fillStyle = 'rgba(170,172,162,0.75)';
  x.font = '13px monospace';
  x.fillText('SAFE · SEMI · AUTO', 130, 30);
  x.fillText('MFG. ARMALITE', 130, 50);
  return new THREE.CanvasTexture(c);
}
function xm4MagTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#33382f'; x.fillRect(0, 0, 64, 128);
  for (let xx = 6; xx < 64; xx += 14) {
    x.fillStyle = '#262a24'; x.fillRect(xx, 0, 4, 128);
    x.fillStyle = '#41473a'; x.fillRect(xx + 4, 0, 2, 128);
  }
  for (let i = 0; i < 200; i++) {
    x.fillStyle = 'rgba(150,155,140,0.12)';
    x.fillRect(Math.random() * 64, Math.random() * 128, 1.4, 1.4);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function xm4BirdcageTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 32;
  const x = c.getContext('2d');
  x.fillStyle = '#232628'; x.fillRect(0, 0, 64, 32);
  for (let i = 0; i < 160; i++) {
    const v = 30 + Math.random() * 22;
    x.fillStyle = `rgba(${v},${v + 2},${v + 4},0.5)`;
    x.fillRect(Math.random() * 64, Math.random() * 32, 1.3, 1.3);
  }
  x.fillStyle = '#0c0d0e';
  for (const sx of [10, 26, 42, 58]) x.fillRect(sx, 9, 5, 14);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function buildXm4(skin) {
  const g = new THREE.Group();
  const metalT = xm4MetalTexture(), oliveT = xm4OliveTexture(), fabT = xm4FabricTexture();
  const magT = xm4MagTexture(), cageT = xm4BirdcageTexture(), markT = xm4MarkingTexture();
  const isPurp = skin === 'purpura';
  // skin Púrpura — partes de acento anodizadas violeta sobre corpo grafite/carbono
  const purpMat = new THREE.MeshStandardMaterial({ map: metalT, color: 0x8a5cf0, roughness: 0.38, metalness: 0.72 });
  const purpMagMat = new THREE.MeshStandardMaterial({ map: magT, color: 0xa878f5, roughness: 0.5, metalness: 0.5 });
  const purpDarkMat = new THREE.MeshStandardMaterial({ map: metalT, color: 0x5a38a8, roughness: 0.45, metalness: 0.65 });
  // corpo grafite escuro + fibra de carbono nas peças táticas (coronha, handguard)
  const graphiteMat = new THREE.MeshStandardMaterial({ map: metalT, color: 0x3a3d44, roughness: 0.42, metalness: 0.8 });
  const carbonMat = new THREE.MeshStandardMaterial({ map: carbonFiberTexture(), roughness: 0.5, metalness: 0.35 });
  const am = isPurp ? purpMat : null;
  const pm = isPurp ? purpMagMat : null;
  const gunmetalMat = new THREE.MeshStandardMaterial({ map: metalT, roughness: 0.45, metalness: 0.75 });
  const oliveMat = new THREE.MeshStandardMaterial({ map: oliveT, roughness: 0.55, metalness: 0.45 });
  const strapMat = new THREE.MeshStandardMaterial({ map: fabT, roughness: 0.9, metalness: 0.05 });
  const hgMat = new THREE.MeshStandardMaterial({ map: ribbedHandguardTexture(), roughness: 0.65, metalness: 0.25 });
  const magMat = new THREE.MeshStandardMaterial({ map: magT, roughness: 0.6, metalness: 0.35 });
  const cageMat = new THREE.MeshStandardMaterial({ map: cageT, roughness: 0.5, metalness: 0.7 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.3, metalness: 0.9 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x141615, roughness: 0.6, metalness: 0.5 });
  const markMat = new THREE.MeshStandardMaterial({ map: markT, transparent: true, roughness: 0.6, metalness: 0.3 });
  const zcyl = (r1, r2, len, m, x, y, z, seg = 14) => {
    const me = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, seg), m);
    me.rotation.x = Math.PI / 2;
    me.position.set(x, y, z);
    return me;
  };
  const xcyl = (r, len, m, x, y, z, seg = 10) => {
    const me = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), m);
    me.rotation.z = Math.PI / 2;
    me.position.set(x, y, z);
    return me;
  };
  const tbox = (w, h, d, m, x, y, z) => {
    const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    me.position.set(x, y, z);
    return me;
  };

  // coronha regulável sobre o buffer tube + castle nut + cinta verde-oliva na traseira
  g.add(zcyl(0.023, 0.025, 0.28, isPurp ? purpDarkMat : gunmetalMat, 0, 0.008, 0.34));
  g.add(zcyl(0.027, 0.027, 0.022, gunmetalMat, 0, 0.008, 0.21));
  g.add(tbox(0.037, 0.05, 0.15, isPurp ? carbonMat : oliveMat, 0, 0.002, 0.34));
  g.add(tbox(0.041, 0.019, 0.14, isPurp ? carbonMat : strapMat, 0, 0.034, 0.34));
  g.add(tbox(0.04, 0.075, 0.016, darkMat, 0, 0.005, 0.422));
  g.add(tbox(0.03, 0.013, 0.15, gunmetalMat, 0, -0.026, 0.34));
  const slingLoop = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0025, 6, 12), gunmetalMat);
  slingLoop.position.set(0, -0.032, 0.28);
  g.add(slingLoop);
  const slingWrap = zcyl(0.029, 0.03, 0.045, isPurp ? carbonMat : strapMat, 0, 0.014, 0.17);
  slingWrap.scale.set(1.05, 1, 1.15);
  g.add(slingWrap);

  // charging handle em T (animável — puxa no fim da recarga)
  const charging = new THREE.Group();
  charging.add(tbox(0.068, 0.013, 0.022, isPurp ? purpDarkMat : oliveMat, 0, 0.036, 0.195));
  charging.add(tbox(0.016, 0.011, 0.026, gunmetalMat, -0.028, 0.036, 0.195));
  g.add(charging);

  // upper/lower receiver + trilho picatinny + argola de bandoleira
  g.add(tbox(0.044, 0.042, 0.24, isPurp ? graphiteMat : oliveMat, 0, 0.014, 0.06));
  g.add(tbox(0.042, 0.048, 0.2, isPurp ? graphiteMat : gunmetalMat, 0, -0.022, 0.05));
  g.add(tbox(0.024, 0.008, 0.22, gunmetalMat, 0, 0.039, 0.05));
  const swivel = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0028, 8, 16, Math.PI * 1.2), gunmetalMat);
  swivel.rotation.set(0.3, Math.PI / 2, 0.2);
  swivel.position.set(-0.024, 0.008, -0.035);
  g.add(swivel);

  // janela de ejeção aberta + estojo dourado + dust cover + forward assist + defletor (lado dir.)
  g.add(tbox(0.003, 0.02, 0.048, darkMat, 0.0228, 0.016, 0.02));
  g.add(xcyl(0.0034, 0.017, brassMat, 0.0228, 0.018, 0.022));
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.003, 0.008, 8), brassMat);
  tip.rotation.z = Math.PI / 2;
  tip.position.set(0.0228, 0.018, 0.0145);
  g.add(tip);
  const dustCover = tbox(0.002, 0.013, 0.05, gunmetalMat, 0.0242, -0.001, 0.02);
  dustCover.rotation.z = -0.18;
  g.add(dustCover);
  g.add(tbox(0.007, 0.014, 0.013, oliveMat, 0.0235, 0.017, 0.078));
  g.add(xcyl(0.0035, 0.008, gunmetalMat, 0.024, 0.022, 0.135));
  g.add(xcyl(0.004, 0.006, gunmetalMat, 0.0235, -0.003, 0.016));

  // seletor (lado esq.) + guarda-mato + gatilho + pinos do receiver
  const selector = tbox(0.004, 0.007, 0.034, gunmetalMat, -0.024, -0.008, 0.1);
  selector.rotation.x = 0.45;
  g.add(selector);
  const tguard = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0026, 6, 14, Math.PI), gunmetalMat);
  tguard.rotation.set(0, Math.PI / 2, 0);
  tguard.position.set(0, -0.052, 0.085);
  g.add(tguard);
  const trig = tbox(0.004, 0.022, 0.005, darkMat, 0, -0.048, 0.082);
  trig.rotation.x = 0.25;
  g.add(trig);
  for (const [px, pz] of [[-0.023, -0.03], [0.023, -0.03], [-0.023, 0.145], [0.023, 0.145]])
    g.add(xcyl(0.0032, 0.004, gunmetalMat, px, -0.005, pz));

  // decalque de marcações nos dois lados do mag well
  const decalL = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.028), markMat);
  decalL.rotation.y = -Math.PI / 2;
  decalL.position.set(-0.0218, -0.022, 0.05);
  const decalR = decalL.clone();
  decalR.rotation.y = Math.PI / 2;
  decalR.position.x = 0.0218;
  g.add(decalL, decalR);

  // mira traseira carry handle A2: torre com aro de dioptria grande, orelhas,
  // drum de elevação com furo + marca vermelha e knob de windage serrilhado à dir.
  const rear = new THREE.Group();
  rear.position.set(0, 0.045, 0.11);
  // riser sob a mira na versão purpura (trilho elevado da ref)
  if (isPurp) rear.add(box(0.02, 0.008, 0.052, 0x1d2126, 0, -0.004, 0.008, { rough: 0.5, metal: 0.7 }));
  // corpo do carry handle — base + torre que sustenta o aro
  rear.add(box(0.032, 0.012, 0.042, isPurp ? 0x3d2a78 : 0x222523, 0, 0, 0.004, { rough: 0.45, metal: 0.75 }));
  rear.add(box(0.024, 0.024, 0.026, isPurp ? 0x4a3490 : 0x2a2d2a, 0, 0.014, 0.006, { rough: 0.5, metal: 0.6 }));
  // aro da dioptria (centro local y=0.027 — alinhado com sightY) + borda interna escura
  const peep = new THREE.Mesh(new THREE.TorusGeometry(0.0115, 0.0032, 8, 22), am || gunmetalMat);
  peep.position.set(0, 0.027, -0.001);
  rear.add(peep);
  const peepIn = new THREE.Mesh(new THREE.TorusGeometry(0.0092, 0.0012, 6, 20), darkMat);
  peepIn.position.copy(peep.position);
  rear.add(peepIn);
  // orelhas de proteção altas flanqueando o aro
  rear.add(box(0.0055, 0.038, 0.018, 0x222523, -0.0145, 0.019, -0.001, { rough: 0.45, metal: 0.75 }));
  rear.add(box(0.0055, 0.038, 0.018, 0x222523, 0.0145, 0.019, -0.001, { rough: 0.45, metal: 0.75 }));
  // drum de elevação virado pro atirador + furo central + marca testemunha vermelha vertical
  rear.add(zcyl(0.0108, 0.0108, 0.005, gunmetalMat, 0, 0.0085, 0.0205, 18));
  rear.add(zcyl(0.0024, 0.0024, 0.006, darkMat, 0, 0.0085, 0.023, 8));
  rear.add(box(0.0016, 0.0095, 0.0012, 0xb22a2a, 0, 0.019, 0.0242, { rough: 0.4, metal: 0.2 }));
  // roda de elevação (esq.) + knob serrilhado de windage grande com cap (dir.)
  rear.add(xcyl(0.0105, 0.007, gunmetalMat, -0.0175, 0.012, 0.004, 10));
  rear.add(xcyl(0.0095, 0.012, gunmetalMat, 0.02, 0.013, 0.002, 12));
  rear.add(xcyl(0.0115, 0.007, darkMat, 0.0285, 0.013, 0.002, 12));
  g.add(rear);

  // delta ring + handguard — padrão: cilíndrico canelado + correias;
  // purpura: handguard curto CQBR com rail covers roxas nos 4 lados
  g.add(zcyl(0.029, 0.033, 0.026, gunmetalMat, 0, 0.014, -0.07, 16));
  if (isPurp) {
    g.add(zcyl(0.026, 0.03, 0.13, carbonMat, 0, 0.014, -0.155, 16));
    for (const [rx, ry] of [[0, 0.0325], [0, -0.0045], [-0.0325, 0.014], [0.0325, 0.014]])
      g.add(tbox(ry === 0.014 ? 0.008 : 0.048, ry === 0.014 ? 0.048 : 0.008, 0.115, purpMat, rx, ry, -0.155));
    for (const vz of [-0.115, -0.155, -0.195])
      g.add(zcyl(0.0315, 0.0315, 0.011, purpDarkMat, 0, 0.014, vz, 14));
  } else {
    g.add(zcyl(0.026, 0.03, 0.22, hgMat, 0, 0.014, -0.19, 16));
    g.add(zcyl(0.0305, 0.0305, 0.024, strapMat, 0, 0.014, -0.125, 16));
    g.add(zcyl(0.0305, 0.0305, 0.024, strapMat, 0, 0.014, -0.245, 16));
  }

  // massa de mira — padrão: torre triangular A2; purpura: bloco low-profile no gas block
  const fs = new THREE.Group();
  fs.position.set(0, 0.014, isPurp ? -0.255 : -0.33);
  if (isPurp) {
    fs.add(zcyl(0.015, 0.017, 0.03, purpMat, 0, 0, 0, 10));
    fs.add(tbox(0.012, 0.03, 0.012, purpMat, 0, 0.028, 0));
    fs.add(tbox(0.003, 0.013, 0.003, darkMat, 0, 0.05, 0));
  } else {
    fs.add(zcyl(0.014, 0.014, 0.032, gunmetalMat, 0, 0, 0, 10));
    const fp1 = box(0.008, 0.056, 0.01, 0x222523, 0, 0.032, -0.008, { rough: 0.45, metal: 0.75 });
    fp1.rotation.x = -0.22;
    const fp2 = box(0.008, 0.056, 0.01, 0x222523, 0, 0.032, 0.008, { rough: 0.45, metal: 0.75 });
    fp2.rotation.x = 0.22;
    fs.add(fp1, fp2, box(0.0022, 0.014, 0.0022, 0x222523, 0, 0.056, 0, { rough: 0.45, metal: 0.75 }));
  }
  g.add(fs);

  // cano + quebra-chamas — purpura: cano curto grafite + brake roxo gordo
  if (isPurp) {
    g.add(zcyl(0.0085, 0.0085, 0.10, graphiteMat, 0, 0.014, -0.30, 10));
    g.add(zcyl(0.0135, 0.0135, 0.055, purpMat, 0, 0.014, -0.375, 12));
    g.add(zcyl(0.0085, 0.0085, 0.008, darkMat, 0, 0.014, -0.405, 10));
  } else {
    g.add(zcyl(0.0085, 0.0085, 0.16, gunmetalMat, 0, 0.014, -0.38, 10));
    g.add(zcyl(0.011, 0.011, 0.045, cageMat, 0, 0.014, -0.47, 10));
  }

  // magazine curvo STANAG texturizado + correia de tecido (grupo animável — sai/volta na recarga)
  const magG = new THREE.Group();
  magG.add(tbox(0.026, 0.08, 0.058, pm || magMat, 0, -0.075, -0.015));
  const magB = tbox(0.026, 0.085, 0.058, pm || magMat, 0, -0.148, -0.028);
  magB.rotation.x = isPurp ? 0.38 : 0.26;
  magG.add(magB);
  magG.add(tbox(0.0295, 0.02, 0.062, isPurp ? carbonMat : strapMat, 0, -0.098, -0.014));
  const magPl = tbox(0.028, 0.008, 0.058, am || darkMat, 0, -0.185, -0.041);
  magPl.rotation.x = isPurp ? 0.38 : 0.26;
  magG.add(magPl);
  g.add(magG);

  // pistol grip
  const pg = box(0.032, 0.095, 0.046, isPurp ? 0x4a2c96 : 0x222523, 0, -0.075, 0.125, { rough: 0.45, metal: 0.75 });
  pg.rotation.x = -0.32;
  g.add(pg);

  // mãos táticas — offsets dedicados (C-clamp no handguard / grip)
  const anchors = {
    leftHandTarget: { pos: new THREE.Vector3(-0.042, -0.045, -0.185), rot: new THREE.Euler(0.15, Math.PI / 2 - 0.15, 0.45) },
    rightHandTarget: { pos: new THREE.Vector3(0.02, -0.078, 0.13), rot: new THREE.Euler(-Math.PI / 2 + 0.1, -Math.PI / 2, 0.15) },
  };
  const arms = createTacticalArms();
  arms.applyWeaponPose({
    leftHandOffset: anchors.leftHandTarget.pos,
    rightHandOffset: anchors.rightHandTarget.pos,
    leftElbow: new THREE.Vector3(-0.55, -0.32, 0.05),
    rightElbow: new THREE.Vector3(0.3, -0.45, 0.4),
  });
  if (arms.leftHand) arms.leftHand.visible = false;
  g.add(arms);

  return { group: g, sightY: 0.072, muzzleZ: isPurp ? -0.42 : -0.5, magG, charging, arms, handL: arms.leftHand, handL0: arms.leftHand.position.clone(), moveHandL: p => arms.moveLeftHand(p), anchors };
}

// ---------- FFAR 1: bullpup (alça de transporte, bipé dobrado, mag atrás do grip) ----------
function picatinnyTexture() {
  const c = document.createElement('canvas'); c.width = 32; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#252729'; x.fillRect(0, 0, 32, 128);
  for (let y = 0; y < 128; y += 8) {
    x.fillStyle = '#111214'; x.fillRect(2, y, 28, 4);
    x.fillStyle = '#3d4145'; x.fillRect(2, y + 4, 28, 1.5);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 3);
  return t;
}
function knurledTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 32;
  const x = c.getContext('2d');
  x.fillStyle = '#1e2022'; x.fillRect(0, 0, 64, 32);
  x.strokeStyle = '#3a3e42'; x.lineWidth = 1;
  for (let xx = -32; xx < 96; xx += 4) {
    x.beginPath(); x.moveTo(xx, 0); x.lineTo(xx + 32, 32); x.stroke();
    x.beginPath(); x.moveTo(xx + 32, 0); x.lineTo(xx, 32); x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function serialDecalTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const x = c.getContext('2d');
  x.clearRect(0, 0, 128, 64);
  x.fillStyle = 'rgba(215,220,225,.78)';
  x.font = 'bold 13px monospace'; x.textAlign = 'center';
  x.fillText('S/N: 5M007H', 64, 28);
  x.font = '9px sans-serif';
  x.fillText('Fabriqué en France', 64, 43);
  return new THREE.CanvasTexture(c);
}

export const FFAR_CONFIG = {
  reloadTimeMs: 1950,
  hipPosition: new THREE.Vector3(0.13, -0.16, -0.4),
  hipRotation: new THREE.Euler(0.025, 0.04, 0.22),
};

export function buildFfar() {
  const g = new THREE.Group();
  const animRoot = new THREE.Group();
  g.add(animRoot);
  const polymer = new THREE.MeshStandardMaterial({ color: 0x26282a, roughness: 0.58, metalness: 0.25 });
  const wornMetal = new THREE.MeshStandardMaterial({ color: 0x35383c, roughness: 0.42, metalness: 0.75 });
  const darkBarrel = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.38, metalness: 0.85 });
  const railMat = new THREE.MeshStandardMaterial({ map: picatinnyTexture(), roughness: 0.45, metalness: 0.65 });
  const knurled = new THREE.MeshStandardMaterial({ map: knurledTexture(), roughness: 0.4, metalness: 0.7 });
  const zcyl = (r1, r2, len, m, x, y, z, seg = 14) => {
    const me = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, seg), m);
    me.rotation.x = Math.PI / 2;
    me.position.set(x, y, z);
    return me;
  };
  const bx = (w, h, d, m, x, y, z) => { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); me.position.set(x, y, z); return me; };

  // chassi traseiro bullpup + tampa circular
  g.add(bx(0.044, 0.068, 0.3, polymer, 0, 0.002, 0.14));
  const rearCap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.012, 16), wornMetal);
  rearCap.position.set(0, 0.039, 0.135);
  g.add(rearCap);
  const rearCapC = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.015, 14), darkBarrel);
  rearCapC.position.set(0, 0.04, 0.135);
  g.add(rearCapC);

  // ponte da mira traseira + decalque S/N + tambores recartilhados
  g.add(bx(0.042, 0.026, 0.11, wornMetal, 0, 0.044, 0.065));
  const serial = new THREE.Mesh(
    new THREE.PlaneGeometry(0.034, 0.017),
    new THREE.MeshBasicMaterial({ map: serialDecalTexture(), transparent: true, depthWrite: false })
  );
  serial.rotation.x = -Math.PI / 2;
  serial.position.set(0, 0.0575, 0.092);
  g.add(serial);
  for (const side of [-1, 1]) {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.014, 16), knurled);
    drum.rotation.z = Math.PI / 2;
    drum.position.set(side * 0.026, 0.056, 0.048);
    g.add(drum);
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.016, 12), wornMetal);
    screw.rotation.z = Math.PI / 2;
    screw.position.set(side * 0.026, 0.056, 0.048);
    g.add(screw);
  }
  g.add(bx(0.014, 0.024, 0.012, wornMetal, 0, 0.066, 0.048));
  const peep = new THREE.Mesh(new THREE.TorusGeometry(0.0115, 0.0023, 8, 22), wornMetal);
  peep.position.set(0, 0.088, 0.048);
  g.add(peep);

  // alça de transporte (carry handle) + trilho picatinny + coluna dianteira vazada
  g.add(bx(0.026, 0.011, 0.34, wornMetal, 0, 0.066, -0.135));
  g.add(bx(0.022, 0.003, 0.32, railMat, 0, 0.0725, -0.135));
  const strut = bx(0.024, 0.045, 0.028, wornMetal, 0, 0.045, -0.295);
  strut.rotation.x = -0.28;
  g.add(strut);

  // massa de mira frontal com abas + pino (y=0.088 = linha do anel)
  for (const side of [-1, 1])
    g.add(bx(0.0035, 0.026, 0.018, wornMetal, side * 0.0095, 0.082, -0.305));
  g.add(bx(0.002, 0.016, 0.002, darkBarrel, 0, 0.086, -0.305));

  // guarda-mão frontal + anel de retenção + cano + quebra-chamas
  g.add(bx(0.04, 0.048, 0.31, polymer, 0, 0.006, -0.165));
  g.add(bx(0.043, 0.05, 0.014, new THREE.MeshStandardMaterial({ color: 0x6b675c, roughness: 0.65 }), 0, 0.006, -0.315));
  g.add(zcyl(0.008, 0.008, 0.14, darkBarrel, 0, 0.014, -0.38, 10));
  g.add(zcyl(0.0105, 0.0105, 0.042, darkBarrel, 0, 0.014, -0.45, 10));

  // bipé dobrado nas laterais (pernas curvas + sapatas)
  for (const side of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.023, 0.024, -0.29),
      new THREE.Vector3(side * 0.026, 0.02, -0.14),
      new THREE.Vector3(side * 0.028, 0.016, 0.01),
      new THREE.Vector3(side * 0.031, 0.024, 0.095),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.0042, 6, false), darkBarrel));
    const foot = bx(0.014, 0.022, 0.024, wornMetal, side * 0.033, 0.028, 0.105);
    foot.rotation.set(0.25, side * -0.15, side * -0.22);
    g.add(foot);
  }

  // empunhadura + guarda-mato integral estilo FAMAS
  const pg = bx(0.03, 0.095, 0.044, polymer, 0, -0.062, -0.035);
  pg.rotation.x = -0.22;
  g.add(pg);
  const hgF = bx(0.024, 0.092, 0.012, polymer, 0, -0.058, -0.115);
  hgF.rotation.x = 0.18;
  g.add(hgF);
  g.add(bx(0.024, 0.012, 0.085, polymer, 0, -0.102, -0.072));

  // carregador bullpup ATRÁS da empunhadura (grupo animável)
  const magG = new THREE.Group();
  const mag = bx(0.025, 0.135, 0.056, wornMetal, 0, -0.085, 0.175);
  mag.rotation.x = 0.14;
  magG.add(mag);
  g.add(magG);

  // alavanca de carga na lateral DIREITA do receiver (rack no fim da recarga)
  const charging = bx(0.008, 0.006, 0.034, knurled, 0.018, 0.055, 0.02);
  g.add(charging);

  // todas as peças da arma vão pro animRoot (coreografia própria de recarga)
  for (const c of [...g.children]) if (c !== animRoot) animRoot.add(c);

  // mãos táticas — esquerda sob o forend, direita no grip bullpup
  const anchors = {
    leftHandTarget: { pos: new THREE.Vector3(-0.036, -0.04, -0.17) },
    rightHandTarget: { pos: new THREE.Vector3(0.018, -0.075, -0.03) },
  };
  const arms = createTacticalArms();
  arms.applyWeaponPose({
    leftHandOffset: anchors.leftHandTarget.pos,
    rightHandOffset: anchors.rightHandTarget.pos,
    leftElbow: new THREE.Vector3(-0.55, -0.32, 0.0),
    rightElbow: new THREE.Vector3(0.3, -0.45, 0.35),
  });
  g.add(arms);

  // ---- coreografia própria (estilo BOCW bullpup): mão vai ATRÁS no pente,
  //      saca pra baixo, repõe e dá rack na alavanca dentro da alça de transporte ----
  const state = {
    isReloading: false,
    reloadTime: 0,
    reloadDuration: 1.95,
    isEquipping: false,
    equipTime: 0,
    leftHandAnchor: anchors.leftHandTarget.pos.clone(),
  };

  g.triggerEquip = function () {
    state.isReloading = false;
    state.isEquipping = true;
    state.equipTime = 0;
  };

  g.triggerReload = function () {
    state.isEquipping = false;
    state.isReloading = true;
    state.reloadTime = 0;
  };

  g.getLeftHandOffset = function () {
    return state.leftHandAnchor;
  };

  g.updateAnimation = function (dt, isAiming) {
    const cdt = Math.min(dt, 0.05);
    let px = 0, py = 0, pz = 0, rx = 0, ry = 0, rz = 0;
    let hand = anchors.leftHandTarget.pos;
    const magOff = new THREE.Vector3();

    if (state.isEquipping) {
      state.equipTime += cdt;
      const t = Math.min(1, state.equipTime / 0.55);
      const e = 1 - Math.pow(1 - t, 3);
      py -= (1 - e) * 0.16;
      rx += (1 - e) * 0.55;
      rz += (1 - e) * 0.25;
      pz += (1 - e) * 0.05;
      if (t >= 1) state.isEquipping = false;
    } else if (state.isReloading) {
      state.reloadTime += cdt;
      const t = Math.min(1, state.reloadTime / state.reloadDuration);
      const seg = (a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
      const sm = (u) => u * u * (3 - 2 * u);

      // canta forte pra ESQUERDA (lado direito da arma vira pra câmera —
      // onde o pente e a alavanca são visíveis)
      const cant = Math.sin(Math.PI * seg(0, 0.94));
      rz -= cant * 0.55;
      px -= cant * 0.03;
      rx -= cant * 0.04;

      // focinho ERGUIDO na fase do rack (muzzle vai pro topo da tela)
      const lift = sm(seg(0.66, 0.78)) * (1 - sm(seg(0.94, 1)));
      rx += lift * 0.5;
      pz += lift * 0.02;

      // pente bullpup: cai pra direita-EMBAIXO-À-FRENTE (visível no POV)
      // 26%→46%, pente novo entra pelo mesmo caminho 56%→76%
      const mOut = sm(seg(0.26, 0.46));
      const mIn = sm(seg(0.56, 0.76));
      const magK = mOut * (1 - mIn);
      magOff.set(0.11 * magK, -0.2 * magK, -0.14 * magK);

      // rack lento COM HOLD: puxa 80%→88%, segura 88%→93%, solta 93%→97%
      const rackPull = sm(seg(0.8, 0.88));
      const rackRel = sm(seg(0.93, 0.97));
      const rack = rackPull * (1 - rackRel);
      charging.position.z = 0.02 + 0.05 * rack;

      // mão esquerda: forend → pente traseiro pela DIREITA → acompanha pra
      // direita-embaixo (novo pente visível) → assenta → sobe na lateral
      // direita até a alavanca → segue o rack → volta pro forend
      const hBack = sm(seg(0.02, 0.26));
      const hAway = sm(seg(0.42, 0.6));
      const hSeat = sm(seg(0.6, 0.76));
      const hCharge = sm(seg(0.76, 0.85));
      const hRest = sm(seg(0.93, 1));
      const hp = anchors.leftHandTarget.pos.clone()
        .lerp(new THREE.Vector3(0.05, -0.1, 0.14), hBack)
        .lerp(new THREE.Vector3(0.12, -0.26, 0.02), hAway)
        .lerp(new THREE.Vector3(0.05, -0.1, 0.14), hSeat)
        .lerp(new THREE.Vector3(0.035, 0.05, 0.02), hCharge)
        .lerp(anchors.leftHandTarget.pos, hRest);
      hp.z += 0.05 * rack * hCharge * (1 - hRest);
      hand = hp;

      if (t >= 1) state.isReloading = false;
    } else {
      charging.position.z = 0.02;
    }

    const rate = state.isReloading || state.isEquipping ? 22 : 16;
    animRoot.position.x = THREE.MathUtils.lerp(animRoot.position.x, px, cdt * rate);
    animRoot.position.y = THREE.MathUtils.lerp(animRoot.position.y, py, cdt * rate);
    animRoot.position.z = THREE.MathUtils.lerp(animRoot.position.z, pz, cdt * rate);
    animRoot.rotation.x = THREE.MathUtils.lerp(animRoot.rotation.x, rx, cdt * rate);
    animRoot.rotation.y = THREE.MathUtils.lerp(animRoot.rotation.y, ry, cdt * rate);
    animRoot.rotation.z = THREE.MathUtils.lerp(animRoot.rotation.z, rz, cdt * rate);
    magG.position.copy(magOff);
    state.leftHandAnchor.copy(hand);
  };

  return {
    group: g, sightY: 0.088, muzzleZ: -0.48, magG, arms, handL: arms.leftHand, handL0: arms.leftHand.position.clone(),
    moveHandL: p => arms.moveLeftHand(p), anchors, charging,
    ownAnims: true, // recarga bullpup própria: pente traseiro + rack na alça
    followHandL: true,
  };
}

// ---------- AK-47 (modelo autônomo de js/ak47.js — equip/reload/blowback internos) ----------
export function buildAk47(skin) {
  const g = createAK47Viewmodel(skin === 'default' ? undefined : skin);
  const anchors = {
    leftHandTarget: { pos: AK47_CONFIG.leftHandOffset },
    rightHandTarget: { pos: AK47_CONFIG.rightHandOffset },
  };
  const arms = createTacticalArms();
  arms.applyWeaponPose({
    leftHandOffset: anchors.leftHandTarget.pos,
    rightHandOffset: anchors.rightHandTarget.pos,
    leftElbow: new THREE.Vector3(-0.5, -0.38, 0.05),
    rightElbow: new THREE.Vector3(0.3, -0.46, 0.32),
  });
  g.add(arms);
  return {
    group: g, sightY: 0.056, muzzleZ: -0.478,
    arms, handL: arms.leftHand, handL0: arms.leftHand.position.clone(),
    moveHandL: p => arms.moveLeftHand(p), anchors,
    ownAnims: true, // coreografia própria (animRoot): saque, recarga rock-and-lock, blowback
    followHandL: true,
    triggerBlowback: () => g.triggerFire(),
  };
}

// ---------- M4A1 (MW2): módulo próprio + relógio tático no pulso esquerdo ----------
export function buildM4a1() {
  const g = createM4A1Viewmodel();
  const anchors = {
    leftHandTarget: { pos: M4A1_CONFIG.leftHandOffset },
    rightHandTarget: { pos: M4A1_CONFIG.rightHandOffset },
  };
  const arms = createTacticalArms();
  arms.applyWeaponPose({
    leftHandOffset: anchors.leftHandTarget.pos,
    rightHandOffset: anchors.rightHandTarget.pos,
    leftElbow: new THREE.Vector3(-0.5, -0.38, 0.05),
    rightElbow: new THREE.Vector3(0.3, -0.46, 0.32),
  });
  const skinMat = new THREE.MeshStandardMaterial({ map: createRealisticSkinTexture(), roughness: 0.68, metalness: 0.03 });
  const fist = new THREE.Group();
  fist.position.set(0.004, -0.012, 0.006);
  const vPalm = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.034, 6, 10), skinMat);
  vPalm.scale.set(0.85, 1.0, 1.35);
  vPalm.position.set(-0.017, -0.002, 0.006);
  fist.add(vPalm);
  for (let i = 0; i < 4; i++) {
    const fy = 0.015 - i * 0.0095;
    fist.add(createCurvedFingerTube([
      new THREE.Vector3(-0.014, fy, 0.009), new THREE.Vector3(-0.015, fy, -0.011),
      new THREE.Vector3(0, fy, -0.02), new THREE.Vector3(0.014, fy, -0.013),
      new THREE.Vector3(0.017, fy, 0.001),
    ], 0.0056, skinMat));
  }
  fist.add(createCurvedFingerTube([
    new THREE.Vector3(-0.016, -0.024, 0.011), new THREE.Vector3(-0.013, -0.012, -0.013),
    new THREE.Vector3(0.001, -0.002, -0.019), new THREE.Vector3(0.013, -0.006, -0.008),
  ], 0.0064, skinMat));
  arms.leftHand.clear();
  arms.leftHand.add(fist);
  g.add(arms);
  return {
    group: g, sightY: 0.064, muzzleZ: -0.645,
    arms, handL: arms.leftHand, handL0: arms.leftHand.position.clone(),
    moveHandL: p => arms.moveLeftHand(p), anchors,
    ownAnims: true, // animRoot próprio: saque com charging handle, recarga STANAG, bolt no tiro
    followHandL: true,
    triggerBlowback: () => g.triggerFire(),
  };
}

export function buildRpd() {
  const g = createRPDViewmodel();
  const anchors = {
    leftHandTarget: { pos: RPD_CONFIG.leftHandOffset },
    rightHandTarget: { pos: RPD_CONFIG.rightHandOffset },
  };
  const arms = createTacticalArms();
  arms.applyWeaponPose({
    leftHandOffset: anchors.leftHandTarget.pos,
    rightHandOffset: anchors.rightHandTarget.pos,
    leftElbow: new THREE.Vector3(-0.5, -0.38, 0.05),
    rightElbow: new THREE.Vector3(0.3, -0.46, 0.32),
  });
  g.add(arms);
  return {
    group: g, sightY: 0.055, muzzleZ: -0.54,
    arms, handL: arms.leftHand, handL0: arms.leftHand.position.clone(),
    moveHandL: p => arms.moveLeftHand(p), moveHandR: p => arms.moveRightHand(p), anchors,
    ownAnims: true,
    followHandL: true,
    triggerBlowback: () => g.triggerFire(),
  };
}

export function buildKrig6(skin) {
  const g = createKrig6Viewmodel(skin || 'estrela');
  const anchors = {
    leftHandTarget: { pos: KRIG6_CONFIG.leftHandOffset },
    rightHandTarget: { pos: KRIG6_CONFIG.rightHandOffset },
  };
  const arms = createTacticalArms();
  arms.applyWeaponPose({
    leftHandOffset: anchors.leftHandTarget.pos,
    rightHandOffset: anchors.rightHandTarget.pos,
    leftElbow: new THREE.Vector3(-0.5, -0.38, 0.05),
    rightElbow: new THREE.Vector3(0.3, -0.46, 0.32),
  });
  g.add(arms);
  return {
    group: g, sightY: 0.064, muzzleZ: -0.62,
    arms, handL: arms.leftHand, handL0: arms.leftHand.position.clone(),
    moveHandL: p => arms.moveLeftHand(p), anchors,
    ownAnims: true,
    followHandL: true,
    triggerBlowback: () => g.triggerFire(),
  };
}

export function buildM1911() {
  const g = createM1911Viewmodel();
  const anchors = {
    rightHandTarget: { pos: M1911_CONFIG.rightHandOffset, rot: new THREE.Euler(-Math.PI / 2 + 0.1, -Math.PI / 2 + 0.05, Math.PI - 0.15) },
    leftHandTarget: { pos: M1911_CONFIG.leftHandOffset, rot: new THREE.Euler(-Math.PI / 2 + 0.1, Math.PI / 2 - 0.05, -Math.PI + 0.15) },
  };
  const arms = createTacticalArms();
  arms.applyWeaponPose({ category: 'PISTOL' });
  g.add(arms);
  return {
    group: g, sightY: 0.0365, muzzleZ: -0.31,
    arms, anchors,
    ownAnims: true,
    triggerBlowback: () => g.triggerFire(),
  };
}

// ---------- pistola: Glock 19X procedural (frame extrudado contínuo) ----------

// ferrolho bronze acetinado: gradiente + linha de brilho + 7 serrilhados + gravação
function glockSlideTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const x = c.getContext('2d');
  const grad = x.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, '#786e64'); grad.addColorStop(0.25, '#5e554d');
  grad.addColorStop(0.85, '#4a433d'); grad.addColorStop(1, '#38322e');
  x.fillStyle = grad; x.fillRect(0, 0, 256, 64);
  x.fillStyle = 'rgba(225,212,198,.35)'; x.fillRect(0, 2, 256, 2);
  for (let i = 0; i < 7; i++) {
    const sx = 16 + i * 8;
    x.fillStyle = '#292421'; x.fillRect(sx, 10, 3.5, 44);
    x.fillStyle = 'rgba(210,196,182,.32)'; x.fillRect(sx + 3.5, 10, 1.5, 44);
  }
  x.fillStyle = 'rgba(220,210,200,.32)';
  x.font = 'bold 9px monospace';
  x.fillText('19X   9x19', 112, 36);
  return new THREE.CanvasTexture(c);
}

// placa traseira do ferrolho (alojamento do percussor)
function glockBackplateTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#3b3734'; x.fillRect(0, 0, 64, 64);
  x.strokeStyle = '#6e665f'; x.lineWidth = 3; x.strokeRect(3, 3, 58, 58);
  x.fillStyle = '#24211f'; x.fillRect(22, 10, 20, 36);
  x.fillStyle = '#57514c'; x.fillRect(26, 14, 12, 26);
  return new THREE.CanvasTexture(c);
}

// câmara de aço escovado ("9x19") embutida no topo do ferrolho
function glockBarrelTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  const grad = x.createLinearGradient(0, 0, 64, 0);
  grad.addColorStop(0, '#7c848c'); grad.addColorStop(0.5, '#b8c2cc'); grad.addColorStop(1, '#707880');
  x.fillStyle = grad; x.fillRect(0, 0, 64, 64);
  x.strokeStyle = '#25282b'; x.lineWidth = 4; x.strokeRect(0, 0, 64, 64);
  x.fillStyle = '#23272b';
  x.font = 'bold 12px monospace'; x.textAlign = 'center';
  x.fillText('9x19', 32, 36);
  return new THREE.CanvasTexture(c);
}

// polímero Coyote Tan (FDE) com micro-granulação
function glockGripTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#9e8866'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 500; i++) {
    x.fillStyle = i % 2 === 0 ? 'rgba(72,60,42,.14)' : 'rgba(195,174,138,.14)';
    x.fillRect((i * 53) % 128, (i * 37) % 128, 1.5, 1.5);
  }
  return new THREE.CanvasTexture(c);
}

export function buildPistol() {
  const g = new THREE.Group();
  const slideSideMat = new THREE.MeshStandardMaterial({ map: glockSlideTexture(), roughness: 0.42, metalness: 0.25 });
  const slideTopMat = new THREE.MeshStandardMaterial({ color: 0x696057, roughness: 0.38, metalness: 0.28 });
  const backplateMat = new THREE.MeshStandardMaterial({ map: glockBackplateTexture(), roughness: 0.48, metalness: 0.22 });
  const fdeMat = new THREE.MeshStandardMaterial({ map: glockGripTexture(), roughness: 0.65, metalness: 0.05 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x2c3035, roughness: 0.5, metalness: 0.2 });
  const steelMat = new THREE.MeshStandardMaterial({ map: glockBarrelTexture(), roughness: 0.3, metalness: 0.35 });
  const dotMat = new THREE.MeshBasicMaterial({ color: 0xf5fbff });

  // ---- 1. frame extrudado contínuo (chassi + guarda-mato vazado + grip) ----
  const corpo = new THREE.Group();
  const frameShape = new THREE.Shape();
  frameShape.moveTo(0.152, 0.008);
  frameShape.lineTo(0.152, -0.001);
  frameShape.lineTo(0.064, -0.001);
  frameShape.lineTo(0.067, -0.023);
  frameShape.lineTo(0.028, -0.023);
  frameShape.lineTo(0.024, -0.013);
  frameShape.lineTo(-0.006, -0.09);
  frameShape.lineTo(-0.042, -0.096);
  frameShape.lineTo(-0.013, -0.01);
  frameShape.lineTo(-0.025, 0.005);
  frameShape.lineTo(-0.021, 0.008);
  frameShape.closePath();
  const trigHole = new THREE.Path();
  trigHole.moveTo(0.058, 0.003);
  trigHole.lineTo(0.06, -0.018);
  trigHole.lineTo(0.032, -0.018);
  trigHole.lineTo(0.029, 0.003);
  trigHole.closePath();
  frameShape.holes.push(trigHole);
  const frameW = 0.021;
  const frameGeo = new THREE.ExtrudeGeometry(frameShape, {
    depth: frameW, bevelEnabled: true,
    bevelThickness: 0.0012, bevelSize: 0.001, bevelSegments: 2, steps: 1,
  });
  frameGeo.translate(0, 0, -frameW * 0.5);
  const frameMesh = new THREE.Mesh(frameGeo, fdeMat);
  frameMesh.rotation.y = Math.PI / 2;
  corpo.add(frameMesh);
  const magBaseplate = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.006, 0.04), fdeMat);
  magBaseplate.position.set(0, -0.095, 0.025);
  magBaseplate.rotation.x = -0.16;
  corpo.add(magBaseplate);
  const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.0035, 0.014, 0.004), darkMat);
  trigger.position.set(0, -0.008, -0.04);
  trigger.rotation.x = 0.32;
  corpo.add(trigger);
  const slideStop = new THREE.Mesh(new THREE.BoxGeometry(0.0245, 0.003, 0.015), darkMat);
  slideStop.position.set(0, 0.006, -0.018);
  corpo.add(slideStop);

  // ---- 2. ferrolho chanfrado extrudado (parts.ferrolho: animado) ----
  const ferrolho = new THREE.Group();
  const slideW = 0.0235, slideH = 0.0185, slideL = 0.175, slideZCenter = -0.066;
  const slideShape = new THREE.Shape();
  const hw = slideW * 0.5, bevel = 0.0032;
  slideShape.moveTo(-hw, 0);
  slideShape.lineTo(hw, 0);
  slideShape.lineTo(hw, slideH - bevel);
  slideShape.lineTo(hw - bevel, slideH);
  slideShape.lineTo(-hw + bevel, slideH);
  slideShape.lineTo(-hw, slideH - bevel);
  slideShape.closePath();
  const slideGeo = new THREE.ExtrudeGeometry(slideShape, {
    depth: slideL, bevelEnabled: true,
    bevelThickness: 0.001, bevelSize: 0.0007, bevelSegments: 2, steps: 1,
  });
  slideGeo.translate(0, 0.008, -slideL * 0.5 + slideZCenter);
  ferrolho.add(new THREE.Mesh(slideGeo, [slideTopMat, slideSideMat]));

  // placa traseira texturizada
  const backplate = new THREE.Mesh(
    new THREE.PlaneGeometry(slideW * 0.86, slideH * 0.88), backplateMat
  );
  backplate.position.set(0, 0.0172, 0.0226);
  ferrolho.add(backplate);
  // câmara embutida no topo direito (janela de ejeção)
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.0012, 0.032), steelMat);
  hood.position.set(0.0042, 0.0268, -0.054);
  ferrolho.add(hood);
  // miras baixas — pontos luminosos em y = 0.0304
  const rearZ = 0.013;
  const rearBase = new THREE.Mesh(new THREE.BoxGeometry(0.017, 0.0018, 0.0055), darkMat);
  rearBase.position.set(0, 0.0281, rearZ);
  ferrolho.add(rearBase);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.0052, 0.0034, 0.0055), darkMat);
    ear.position.set(s * 0.0058, 0.0302, rearZ);
    ferrolho.add(ear);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.001, 10), dotMat);
    dot.position.set(s * 0.0054, 0.0304, rearZ + 0.0029);
    ferrolho.add(dot);
  }
  const frontZ = -0.145;
  const frontBlade = new THREE.Mesh(new THREE.BoxGeometry(0.0028, 0.0042, 0.0068), darkMat);
  frontBlade.position.set(0, 0.0294, frontZ);
  ferrolho.add(frontBlade);
  const frontDot = new THREE.Mesh(new THREE.CircleGeometry(0.001, 10), dotMat);
  frontDot.position.set(0, 0.0304, frontZ + 0.0035);
  ferrolho.add(frontDot);

  // ---- 3. cano + haste guia na boca (presos ao frame — não recuam com o slide) ----
  const muzzleBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0054, 0.0054, 0.016, 12), darkMat);
  muzzleBarrel.rotation.x = Math.PI / 2;
  muzzleBarrel.position.set(0, 0.0185, -0.151);
  corpo.add(muzzleBarrel);
  const muzzleBore = new THREE.Mesh(
    new THREE.CircleGeometry(0.0038, 12),
    new THREE.MeshBasicMaterial({ color: 0x050608 })
  );
  muzzleBore.rotation.y = Math.PI;
  muzzleBore.position.set(0, 0.0185, -0.1595);
  corpo.add(muzzleBore);
  const guideRod = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.014, 8), darkMat);
  guideRod.rotation.x = Math.PI / 2;
  guideRod.position.set(0, 0.011, -0.15);
  corpo.add(guideRod);

  const parts = { ferrolho, corpo };
  g.add(corpo, ferrolho);

  // mãos MW2019 calibradas na empunhadura da G19X (posições já em espaço da arma)
  const anchors = {
    rightHandTarget: { pos: new THREE.Vector3(0.02, -0.045, 0.035), rot: new THREE.Euler(-Math.PI / 2 + 0.1, -Math.PI / 2 + 0.05, Math.PI - 0.15) },
    leftHandTarget: { pos: new THREE.Vector3(-0.028, -0.04, 0.005), rot: new THREE.Euler(-Math.PI / 2 + 0.1, Math.PI / 2 - 0.05, -Math.PI + 0.15) },
  };
  const arms = createTacticalArms();
  arms.applyWeaponPose({ category: 'PISTOL' });
  g.add(arms);

  return { group: g, parts, sightY: 0.0304, muzzleZ: -0.16, anchors };
}

// ---------- viewmodel ----------
export async function createViewModel(camera) {
  const holder = new THREE.Group();
  camera.add(holder);

  const pistol = await buildPistol();
  const mp5 = buildMp5();
  const olympia = buildOlympia(equippedSkin('olympia'));
  const xm4 = buildXm4(equippedSkin('xm4'));
  const ffar = buildFfar();
  const ak47 = buildAk47(equippedSkin('ak47'));
  const m4a1 = buildM4a1();
  const rpd = buildRpd();
  const krig6 = buildKrig6(equippedSkin('krig6'));
  const m1911 = buildM1911();
  const knife = { group: createFlipKnifeViewmodel(), muzzleZ: -0.16, ownAnims: true };
  holder.add(pistol.group, mp5.group, olympia.group, xm4.group, ffar.group, ak47.group, m4a1.group, rpd.group, krig6.group, m1911.group, knife.group);
  mp5.group.visible = false;
  olympia.group.visible = false;
  xm4.group.visible = false;
  ffar.group.visible = false;
  ak47.group.visible = false;
  m4a1.group.visible = false;
  rpd.group.visible = false;
  krig6.group.visible = false;
  m1911.group.visible = false;
  knife.group.visible = false;

  // muzzle flash
  const flashTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 2, 32, 32, 30);
    gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(0.4, 'rgba(255,180,94,.85)');
    gr.addColorStop(1, 'rgba(255,140,60,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const flash = new THREE.Mesh(
    new THREE.PlaneGeometry(0.1, 0.1),
    new THREE.MeshBasicMaterial({ map: flashTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  const flashLight = new THREE.PointLight(0xffb45e, 0, 1.2, 2);
  holder.add(flash, flashLight);
  flash.visible = false;

  const phys = new ViewmodelPhysics(holder);
  const _zeroV = new THREE.Vector3();
  const _zeroE = new THREE.Euler();

  // cápsulas ejetadas
  const shells = [];
  const shellGeo = new THREE.CylinderGeometry(0.004, 0.004, 0.014, 6);
  const shellMat = new THREE.MeshStandardMaterial({ color: PALETTE.brass, metalness: 0.8, roughness: 0.3 });

  // pose por arma (hip) — centralizada, leve dir., roll esq., boca caída
  const POSES = {
    pistol: { pos: new THREE.Vector3(0.035, -0.115, -0.4), rot: new THREE.Euler(-0.02, 0.09, 0.15), adsPos: new THREE.Vector3(0, -0.0304, -0.3) },
    mp5: { pos: new THREE.Vector3(0.115, -0.215, -0.58), rot: new THREE.Euler(0.05, 0.11, 0.26), adsPos: new THREE.Vector3(0, -0.099, -0.38) },
    olympia: { pos: OLYMPIA_CONFIG.hipPosition, rot: OLYMPIA_CONFIG.hipRotation, adsPos: OLYMPIA_CONFIG.adsPosition },
    xm4: { pos: new THREE.Vector3(0.135, -0.155, -0.42), rot: new THREE.Euler(0.03, 0.045, 0.21), adsPos: new THREE.Vector3(0, -0.072, -0.3) },
    ffar: { pos: new THREE.Vector3(0.13, -0.16, -0.4), rot: new THREE.Euler(0.025, 0.04, 0.22), adsPos: new THREE.Vector3(0, -0.088, -0.28) },
    ak47: { pos: AK47_CONFIG.hipPosition, rot: AK47_CONFIG.hipRotation, adsPos: AK47_CONFIG.adsPosition },
    m4a1: { pos: M4A1_CONFIG.hipPosition, rot: M4A1_CONFIG.hipRotation, adsPos: M4A1_CONFIG.adsPosition },
    rpd: { pos: RPD_CONFIG.hipPosition, rot: RPD_CONFIG.hipRotation, adsPos: RPD_CONFIG.adsPosition },
    krig6: { pos: KRIG6_CONFIG.hipPosition, rot: KRIG6_CONFIG.hipRotation, adsPos: KRIG6_CONFIG.adsPosition },
    m1911: { pos: M1911_CONFIG.hipPosition, rot: M1911_CONFIG.hipRotation, adsPos: M1911_CONFIG.adsPosition },
    knife: { pos: FLIP_KNIFE_CONFIG.hipPosition, rot: FLIP_KNIFE_CONFIG.hipRotation, adsPos: FLIP_KNIFE_CONFIG.adsPosition },
  };
  const MODELS = { pistol, mp5, olympia, xm4, ffar, ak47, m4a1, rpd, krig6, m1911, knife };
  // armas que aceitam skin — rebuild com a skin selecionada (loja do menu)
  const REBUILDERS = { xm4: (s) => buildXm4(s), ak47: (s) => buildAk47(s), olympia: (s) => buildOlympia(s), krig6: (s) => buildKrig6(s) };

  const st = {
    weapon: 'pistol', adsDamp: 0, kick: 0, slideT: -1, slideLocked: false,
    bobT: 0, bobAmp: 0.005, reloadT: -1, reloadDur: 1.9, inspectT: -1,
    flashT: 1, sprintDamp: 0, moving: false, speed: 0, drinkT: -1, drinkDur: 3.8,
  };

  const canGroup = new THREE.Group();
  canGroup.visible = false;
  holder.add(canGroup);

  const vm = {
    _st: st,
    get busy() { return st.reloadT >= 0 || st.inspectT >= 0 || st.drinkT >= 0; },
    get weaponName() { return st.weapon; },
    get group() { return MODELS[st.weapon].group; },

    setWeapon(name) {
      if (!name || !MODELS[name]) { // desarmado: esconde todos os modelos
        for (const m of Object.values(MODELS)) m.group.visible = false;
        return;
      }
      st.weapon = name;
      for (const [k, m] of Object.entries(MODELS)) m.group.visible = k === name;
      if (MODELS[name].ownAnims) MODELS[name].group.triggerEquip();
    },

    applySkin(name, sid) {
      const rb = REBUILDERS[name], m = MODELS[name];
      if (!rb || !m) return;
      const wasVisible = m.group.visible;
      holder.remove(m.group);
      const nb = rb(sid);
      Object.assign(m, nb);
      holder.add(m.group);
      m.group.visible = wasVisible;
    },

    shoot(power = 1) {
      phys.addRecoil(0.035 * power, 0.045 * power, 0.018 * power);
      st.slideT = 0;
      st.flashT = 0;
      flash.rotation.z = Math.random() * Math.PI * 2;
      const M = MODELS[st.weapon].group;
      if (M.triggerBlowback) M.triggerBlowback();
      const mz = new THREE.Vector3(0, 0.04, MODELS[st.weapon].muzzleZ)
        .applyQuaternion(M.quaternion).add(M.position);
      flash.position.copy(mz);
      flashLight.position.copy(mz);
      flash.scale.setScalar(0.8 + Math.random() * 0.5);
      // cápsula
      const s = new THREE.Mesh(shellGeo, shellMat);
      s.position.copy(new THREE.Vector3(0.035, 0.02, -0.06)
        .applyQuaternion(M.quaternion).add(M.position));
      s.userData.v = new THREE.Vector3(0.5 + Math.random() * 0.3, 0.5 + Math.random() * 0.2, 0.15);
      s.userData.r = new THREE.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8);
      s.userData.t = 0;
      holder.add(s); shells.push(s);
    },

    reload(dur) {
      st.reloadT = 0; st.reloadDur = dur; st.slideLocked = false;
      if (MODELS[st.weapon].ownAnims) MODELS[st.weapon].group.triggerReload();
    },
    inspect() { if (st.inspectT < 0 && st.reloadT < 0) st.inspectT = 0; },
    drink(color, name) {
      if (st.drinkT >= 0) return;
      canGroup.clear();
      canGroup.add(createPerkCan(color, name));
      canGroup.visible = true;
      st.drinkT = 0;
    },
    setSlideLocked(b) {
      st.slideLocked = b;
      const g = MODELS[st.weapon] && MODELS[st.weapon].group;
      if (g && g.setSlideLocked) g.setSlideLocked(b);
    },

    update(dt, input) {
      const P = POSES[st.weapon];
      const M = MODELS[st.weapon].group;
      if (M.updateAnimation) M.updateAnimation(dt, input.ads);
      if (M.setAmmo && input.mag !== undefined) M.setAmmo(input.mag, input.magSize);
      if (MODELS[st.weapon].followHandL) MODELS[st.weapon].moveHandL(MODELS[st.weapon].group.getLeftHandOffset());
      if (MODELS[st.weapon].handL && M.getLeftHandRot) MODELS[st.weapon].handL.rotation.copy(M.getLeftHandRot());
      if (MODELS[st.weapon].moveHandR && M.getRightHandOffset) MODELS[st.weapon].moveHandR(M.getRightHandOffset());

      // ADS / sprint damping
      st.adsDamp += ((input.ads ? 1 : 0) - st.adsDamp) * Math.min(1, dt * 12);
      st.sprintDamp += ((input.sprint ? 1 : 0) - st.sprintDamp) * Math.min(1, dt * 7);
      const _arms = MODELS[st.weapon].arms;
      if (_arms && _arms.setAimDrop) _arms.setAimDrop(st.adsDamp);

      // pose base → ads → sprint (bob/recuo agora são física no holder)
      const pos = new THREE.Vector3().lerpVectors(P.pos, P.adsPos, st.adsDamp);

      const rot = new THREE.Euler(
        P.rot.x * (1 - st.adsDamp) + st.sprintDamp * 0.5,
        P.rot.y * (1 - st.adsDamp) - st.sprintDamp * 0.12,
        P.rot.z * (1 - st.adsDamp) + st.sprintDamp * 0.55
      );

      // recarga: MP5 tem coreografia própria (mag fora/dentro + HK slap); pistola mergulha
      if (st.reloadT >= 0) {
        st.reloadT += dt;
        const t = st.reloadT / st.reloadDur;
        if (t >= 1) {
          st.reloadT = -1;
          if (mp5.magG) {
            mp5.magG.position.set(0, 0, 0);
            mp5.maneta.position.z = -0.26;
            mp5.moveHandL(mp5.handL0);
          }
          for (const W of [xm4, ffar]) {
            if (W.magG) {
              W.magG.position.set(0, 0, 0);
              if (W.charging) W.charging.position.z = 0;
              W.moveHandL(W.handL0);
            }
          }
        } else if (st.weapon === 'xm4' && MODELS[st.weapon].magG) {
          // AR: canta pra esquerda, mag sai → entra, charging handle no fim
          const W = MODELS[st.weapon];
          const seg = (a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
          const sm = u => u * u * (3 - 2 * u);
          const cant = Math.sin(Math.PI * seg(0, 0.92));
          rot.z += cant * 0.38;
          pos.x += cant * 0.03;
          rot.x -= cant * 0.05;
          const mOut = sm(seg(0.08, 0.32)), mIn = sm(seg(0.36, 0.56));
          const magK = mOut * (1 - mIn);
          W.magG.position.set(0.015 * magK, -0.3 * magK, 0.1 * magK);
          const hMag = sm(seg(0.02, 0.2)), hMan = sm(seg(0.6, 0.74)), hRest = sm(seg(0.85, 1));
          const hp = W.handL0.clone()
            .lerp(new THREE.Vector3(0.01, -0.13 - 0.24 * magK, -0.02 + 0.08 * magK), hMag)
            .lerp(new THREE.Vector3(-0.05, 0.02, 0.16), hMan)
            .lerp(W.handL0, hRest);
          W.moveHandL(hp);
          // charging handle puxa 68%→80% e solta 80%→86% (XM4; FFAR não tem)
          if (W.charging) W.charging.position.z = 0.045 * sm(seg(0.66, 0.8)) * (1 - sm(seg(0.8, 0.86)));
        } else if (st.weapon === 'mp5' && mp5.magG) {
          const seg = (a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
          const sm = u => u * u * (3 - 2 * u);
          // canta a arma pra mostrar o lado esquerdo (estilo MW2019)
          const cant = Math.sin(Math.PI * seg(0, 0.92));
          rot.z += cant * 0.4;
          pos.x += cant * 0.035;
          rot.x -= cant * 0.06;
          // mag: arranca 8%→32%, reinsere 34%→52%
          const mOut = sm(seg(0.08, 0.3)), mIn = sm(seg(0.34, 0.52));
          const magK = mOut * (1 - mIn);
          mp5.magG.position.set(0.02 * magK, -0.45 * magK, 0.12 * magK);
          // mão esquerda: pega o mag → vai pra maneta → volta pro handguard
          const hMag = sm(seg(0.02, 0.2)), hMan = sm(seg(0.55, 0.7)), hRest = sm(seg(0.85, 1));
          const hp = mp5.handL0.clone()
            .lerp(new THREE.Vector3(0.01, -0.15 - 0.3 * magK, -0.06 + 0.08 * magK), hMag)
            .lerp(new THREE.Vector3(-0.02, 0.03, -0.19), hMan)
            .lerp(mp5.handL0, hRest);
          mp5.moveHandL(hp);
          // maneta: puxa 70%→80%, solta/slap 80%→86%
          mp5.maneta.position.z = -0.192 + 0.03 * sm(seg(0.7, 0.8)) * (1 - sm(seg(0.8, 0.86)));
        } else if (st.weapon === 'ak47') {
          // coreografia interna do modelo (animRoot): rock-and-lock + rack do ferrolho
        } else {
          const d = Math.sin(Math.min(t * 1.35, 1) * Math.PI);
          pos.y -= d * 0.13; rot.x -= d * 0.5; rot.z += d * 0.2;
        }
      }

      // perk: arma desce, lata sobe na boca, bebe, desce e arma volta
      if (st.drinkT >= 0) {
        st.drinkT += dt;
        const t = Math.min(1, st.drinkT / st.drinkDur);
        const seg = (a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
        const sm = u => u * u * (3 - 2 * u);
        const out = sm(seg(0.04, 0.14)) * (1 - sm(seg(0.8, 1)));
        pos.y -= 0.3 * out; pos.x += 0.05 * out;
        rot.x -= 0.55 * out; rot.z += 0.22 * out;
        const raise = sm(seg(0.1, 0.32));
        const hold = seg(0.32, 0.66);
        const drop = sm(seg(0.66, 0.88));
        const bob = Math.sin(st.drinkT * 14) * 0.004 * raise * (1 - drop);
        canGroup.position.set(
          THREE.MathUtils.lerp(0.15, 0.022, raise) + 0.1 * drop,
          THREE.MathUtils.lerp(-0.32, -0.032, raise) + bob - 0.24 * drop,
          THREE.MathUtils.lerp(-0.34, -0.19, raise) + 0.02 * drop
        );
        canGroup.rotation.set(1.25 * raise - 0.5 * drop, -0.15 * raise, -0.18 * raise - 0.4 * drop);
        if (hold > 0 && hold < 1) canGroup.rotation.x += Math.sin(hold * Math.PI * 3) * 0.06;
        if (t >= 1) { st.drinkT = -1; canGroup.visible = false; canGroup.clear(); }
      }

      // inspeção: gira pra esquerda mostrando a lateral direita, levantando a arma
      if (st.inspectT >= 0) {
        st.inspectT += dt;
        const t = st.inspectT / 2.3;
        if (t >= 1) st.inspectT = -1;
        else {
          const d = Math.sin(Math.min(t * 1.25, 1) * Math.PI);
          rot.y += d * 1.15; rot.z += d * 0.3; rot.x -= d * 0.08;
          pos.x -= d * 0.045; pos.y += d * 0.05; pos.z += d * 0.02;
        }
      }

      M.position.copy(pos);
      M.rotation.copy(rot);

      // física: sway de mouse, bob de passo, inércia de pulo, recuo em mola
      phys.update(dt, {
        mouseDeltaX: input.mdx || 0,
        mouseDeltaY: input.mdy || 0,
        moveSpeed: input.speed || 0,
        isGrounded: input.grounded !== false,
        velocityY: input.velY || 0,
        isAiming: input.ads,
        basePos: _zeroV,
        baseRot: _zeroE,
      });

      // ferrolho: recuo 31mm com basculamento do cano (destravamento estilo Glock)
      if (st.weapon === 'pistol' && pistol.parts.ferrolho) {
        const f = pistol.parts.ferrolho;
        if (st.reloadT >= 0) {
          // recarga: ferrolho trava atrás na troca do mag e retorna no fim
          const t = st.reloadT / st.reloadDur;
          const sm = u => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
          const z = 0.031 * sm((t - 0.05) / 0.15) * (1 - sm((t - 0.82) / 0.1));
          f.position.z = z;
          f.rotation.x = -z * 1.4;
        } else if (st.slideLocked) {
          f.position.z = 0.031;
          f.rotation.x = -0.031 * 1.4;
        } else if (st.slideT >= 0) {
          st.slideT += dt;
          const t = st.slideT;
          let z;
          if (t < 0.032) { const u = t / 0.032; z = 0.031 * (1 - (1 - u) * (1 - u)); }
          else if (t < 0.137) { const u = (t - 0.032) / 0.105; z = 0.031 * (1 - Math.pow(u, 2.2)); }
          else { z = 0; st.slideT = -1; }
          f.position.z = z;
          f.rotation.x = -z * 1.4;
        }
      }

      // muzzle flash
      st.flashT += dt;
      flash.visible = st.flashT < 0.05;
      flashLight.intensity = st.flashT < 0.07 ? 5 * (1 - st.flashT / 0.07) : 0;

      // cápsulas
      for (let i = shells.length - 1; i >= 0; i--) {
        const s = shells[i];
        s.userData.t += dt;
        s.position.addScaledVector(s.userData.v, dt);
        s.userData.v.y -= 4 * dt;
        s.rotation.x += s.userData.r.x * dt; s.rotation.y += s.userData.r.y * dt;
        if (s.userData.t > 0.5) { holder.remove(s); shells.splice(i, 1); }
      }
    },
  };
  vm.setWeapon('pistol');
  window.addEventListener('skinchange', (e) => {
    if (e.detail) vm.applySkin(e.detail.weapon, e.detail.skin);
  });

  return vm;
}
