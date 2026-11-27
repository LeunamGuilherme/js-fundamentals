import * as THREE from 'three';

function createKnitBalaclavaTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#3f472c';
  ctx.fillRect(0, 0, 128, 128);

  for (let y = 0; y < 128; y += 2) {
    const rowShift = (y / 2) % 2 === 0 ? 0 : 1;
    for (let x = 0; x < 128; x += 2) {
      const v = (x + y + rowShift) % 4;
      if (v === 0) ctx.fillStyle = 'rgba(84, 95, 58, 0.34)';
      else if (v === 1) ctx.fillStyle = 'rgba(24, 28, 16, 0.36)';
      else if (v === 2) ctx.fillStyle = 'rgba(62, 70, 44, 0.22)';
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

  const balaclavaMat = new THREE.MeshStandardMaterial({
    map: createKnitBalaclavaTexture(),
    roughness: 0.88,
  });
  const jacketMat = new THREE.MeshStandardMaterial({
    map: createTacticalFabricTexture('#2c3036', '#373c44', '#1d2024'),
    roughness: 0.82,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    map: createTacticalFabricTexture('#353940', '#424750', '#23262b'),
    roughness: 0.85,
  });
  const oliveRigMat = new THREE.MeshStandardMaterial({
    map: createTacticalFabricTexture('#586340', '#69764d', '#3e462c'),
    roughness: 0.78,
  });
  const strapMat = new THREE.MeshStandardMaterial({ color: 0x3b422b, roughness: 0.8 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc49473, roughness: 0.65 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.75 });
  const buckleMat = new THREE.MeshStandardMaterial({ color: 0x8b949e, roughness: 0.35, metalness: 0.65 });

  // =========================================================
  // 1. QUADRIL E CINTURÃO TÁTICO (Y = 0.94)
  // =========================================================
  const pelvisGroup = new THREE.Group();
  pelvisGroup.position.set(0, 0.94, 0);
  root.add(pelvisGroup);

  const pelvisMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.165, 0.15, 10), pantsMat);
  pelvisMesh.scale.set(1.0, 1.0, 0.68);
  pelvisGroup.add(pelvisMesh);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.355, 0.052, 0.235), strapMat);
  belt.position.set(0, 0.04, 0);
  pelvisGroup.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.058, 0.022), buckleMat);
  buckle.position.set(0, 0.04, 0.118);
  pelvisGroup.add(buckle);

  const sidePouch = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.12, 0.11), oliveRigMat);
  sidePouch.position.set(0.19, -0.01, 0.02);
  pelvisGroup.add(sidePouch);

  // =========================================================
  // 2. TRONCO, JAQUETA CARVÃO E COLETE VERDE-OLIVA
  // =========================================================
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.08, 0);
  pelvisGroup.add(torsoGroup);

  const torsoMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.172, 0.47, 10), jacketMat);
  torsoMesh.scale.set(1.0, 1.0, 0.64);
  torsoMesh.position.set(0, 0.235, 0);
  torsoGroup.add(torsoMesh);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.112, 0.075, 12), jacketMat);
  collar.position.set(0, 0.485, 0);
  torsoGroup.add(collar);

  const vestBody = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.184, 0.35, 10), oliveRigMat);
  vestBody.scale.set(1.0, 1.0, 0.69);
  vestBody.position.set(0, 0.21, 0.004);
  torsoGroup.add(vestBody);

  [-0.115, 0.115].forEach((sx) => {
    const shoulderStrap = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.135, 0.24), strapMat);
    shoulderStrap.position.set(sx, 0.42, 0);
    torsoGroup.add(shoulderStrap);
  });

  [-0.125, -0.042, 0.042, 0.125].forEach((mx) => {
    const magPouch = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.14, 0.048), oliveRigMat);
    magPouch.position.set(mx, 0.16, 0.145);
    torsoGroup.add(magPouch);

    const pouchFlap = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.038, 0.052), strapMat);
    pouchFlap.position.set(mx, 0.215, 0.147);
    torsoGroup.add(pouchFlap);
  });

  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.12), oliveRigMat);
  backpack.position.set(0, 0.24, -0.175);
  torsoGroup.add(backpack);

  // =========================================================
  // 3. CABEÇA COM BALACLAVA VERDE-OLIVA
  // =========================================================
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.515, 0);
  torsoGroup.add(headGroup);

  const goggleMat = new THREE.MeshStandardMaterial({
    map: createGoggleFrameTexture(),
    roughness: 0.48,
    metalness: 0.38,
  });
  const browMat = new THREE.MeshBasicMaterial({ color: 0x111315 });
  const skinShadeMat = new THREE.MeshStandardMaterial({ color: 0xa47456, roughness: 0.72 });

  const neckCover = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.104, 0.095, 16), balaclavaMat);
  neckCover.position.set(0, 0.032, -0.002);
  headGroup.add(neckCover);

  const headCore = new THREE.Mesh(new THREE.SphereGeometry(0.124, 18, 16), balaclavaMat);
  headCore.scale.set(0.94, 1.16, 1.02);
  headCore.position.set(0, 0.158, 0.002);
  headGroup.add(headCore);

  const chinRound = new THREE.Mesh(new THREE.SphereGeometry(0.096, 16, 12), balaclavaMat);
  chinRound.scale.set(0.94, 0.88, 1.02);
  chinRound.position.set(0, 0.072, 0.012);
  headGroup.add(chinRound);

  const noseBump = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), balaclavaMat);
  noseBump.scale.set(0.95, 1.28, 1.15);
  noseBump.position.set(0, 0.132, 0.124);
  headGroup.add(noseBump);

  const faceOpening = new THREE.Mesh(
    new THREE.CylinderGeometry(0.121, 0.121, 0.044, 20, 1, true, -0.56, 1.12),
    skinMat
  );
  faceOpening.scale.set(0.94, 1.0, 1.025);
  faceOpening.position.set(0, 0.172, 0.003);
  headGroup.add(faceOpening);

  const noseBridgeSkin = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.034, 0.014), skinShadeMat);
  noseBridgeSkin.position.set(0, 0.168, 0.122);
  headGroup.add(noseBridgeSkin);

  const frameShape = new THREE.Shape();
  const fw = 0.074, fh = 0.027, fr = 0.011;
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
  const hw = 0.061, hh = 0.018, hr = 0.007;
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
      bevelThickness: 0.0025,
      bevelSize: 0.002,
      bevelSegments: 2,
      curveSegments: 12,
    }),
    goggleMat
  );
  goggleFrame.position.set(0, 0.172, 0.116);
  headGroup.add(goggleFrame);

  [-1, 1].forEach((side) => {
    const ex = side * 0.031;

    const browMain = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.006, 0.006), browMat);
    browMain.position.set(ex, 0.183, 0.124);
    browMain.rotation.z = side * -0.14;
    headGroup.add(browMain);

    const browTail = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.005, 0.006), browMat);
    browTail.position.set(ex + side * 0.016, 0.180, 0.123);
    browTail.rotation.z = side * -0.32;
    headGroup.add(browTail);

    const eyeWhite = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.011, 0.005),
      new THREE.MeshBasicMaterial({ color: 0xeaeef2 })
    );
    eyeWhite.position.set(ex, 0.169, 0.123);
    headGroup.add(eyeWhite);

    const pupil = new THREE.Mesh(
      new THREE.BoxGeometry(0.013, 0.011, 0.006),
      new THREE.MeshBasicMaterial({ color: 0x0e1114 })
    );
    pupil.position.set(ex - side * 0.002, 0.169, 0.124);
    headGroup.add(pupil);

    const eyeGlint = new THREE.Mesh(
      new THREE.BoxGeometry(0.0035, 0.0035, 0.0065),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    eyeGlint.position.set(ex - side * 0.005, 0.171, 0.1245);
    headGroup.add(eyeGlint);
  });

  // =========================================================
  // 4. BRAÇOS, LUVAS TÁTICAS E MÃO NA ARMA (IK 2 OSSOS)
  // =========================================================
  function buildArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.225, 0.41, 0);

    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), jacketMat);
    shoulder.add(shoulderCap);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.050, 0.22, 8), jacketMat);
    upperArm.position.set(0, -0.105, 0);
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.22, 0);
    shoulder.add(elbow);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.058, 0.045, 8), jacketMat);
    cuff.position.set(0, -0.018, 0);
    elbow.add(cuff);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.040, 0.175, 8), skinMat);
    forearm.position.set(0, -0.105, 0);
    elbow.add(forearm);

    const glove = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.072, 0.088), oliveRigMat);
    glove.position.set(0, -0.20, 0.005);
    elbow.add(glove);

    const fingers = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.032, 0.076), skinMat);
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
    hip.position.set(side * 0.10, -0.055, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.068, 0.41, 8), pantsMat);
    thigh.scale.set(1.0, 1.0, 1.05);
    thigh.position.set(0, -0.195, 0);
    hip.add(thigh);

    if (side === -1) {
      const holster = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.18, 0.10), bootMat);
      holster.position.set(-0.078, -0.185, 0.01);
      hip.add(holster);

      const pistolGrip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.065, 0.045), strapMat);
      pistolGrip.position.set(-0.078, -0.088, -0.01);
      pistolGrip.rotation.x = -0.3;
      hip.add(pistolGrip);
    }

    const knee = new THREE.Group();
    knee.position.set(0, -0.40, 0);
    hip.add(knee);

    const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.088, 0.042), bootMat);
    kneePad.position.set(0, 0.0, 0.076);
    knee.add(kneePad);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.056, 0.335, 8), pantsMat);
    shin.scale.set(1.0, 1.0, 1.05);
    shin.position.set(0, -0.165, 0);
    knee.add(shin);

    const bootCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.066, 0.08, 8), bootMat);
    bootCuff.position.set(0, -0.34, 0.005);
    knee.add(bootCuff);

    const bootFoot = new THREE.Mesh(new THREE.BoxGeometry(0.122, 0.075, 0.225), bootMat);
    bootFoot.position.set(0, -0.415, 0.045);
    knee.add(bootFoot);

    return { hip, knee };
  }

  const leftLeg = buildLeg(1);
  const rightLeg = buildLeg(-1);
  pelvisGroup.add(leftLeg.hip);
  pelvisGroup.add(rightLeg.hip);

  // =========================================================
  // 6. MÁQUINA DE POSE E ANIMAÇÃO
  // =========================================================
  const operator = {
    root,
    isBot: true,
    state: 'COMBAT',
    walkPhase: 0,
    recoilTimer: 0,
    weapon: null,

    setWeaponMesh(mesh, { grip, guard, muzzle, mountPos } = {}) {
      for (const c of [...gunMount.children]) gunMount.remove(c);
      this._gripA = this._guardA = this._muzzleA = null;
      this.weapon = null;
      if (!mesh) return;
      mesh.rotation.set(0, Math.PI, 0);
      mesh.position.set(0, 0, 0);
      gunMount.add(mesh);
      if (mountPos) gunMount.position.copy(mountPos);
      const mk = (p) => { const o = new THREE.Object3D(); o.position.copy(p); mesh.add(o); return o; };
      this._gripA = mk(grip);
      this._guardA = guard ? mk(guard) : null;
      this._muzzleA = mk(new THREE.Vector3(0, 0.005, muzzle));
      this.weapon = mesh;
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
        pelvisGroup.position.y = THREE.MathUtils.lerp(pelvisGroup.position.y, 0.22, clampedDt * 8);
        pelvisGroup.rotation.x = THREE.MathUtils.lerp(pelvisGroup.rotation.x, -0.95, clampedDt * 8);
        torsoGroup.rotation.x = 0.35;
        headGroup.rotation.x = 0.45;
        leftLeg.hip.rotation.x = 0.95;
        rightLeg.hip.rotation.x = 0.85;
        leftLeg.knee.rotation.x = -0.35;
        rightLeg.knee.rotation.x = -0.25;
        rightArm.shoulder.rotation.x = -0.85;
        rightArm.elbow.rotation.x = -0.55;
        leftArm.shoulder.rotation.x = -0.40;
        leftArm.elbow.rotation.x = -0.30;
        return;
      }

      pelvisGroup.rotation.x = THREE.MathUtils.lerp(pelvisGroup.rotation.x, 0, clampedDt * 10);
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
        this.walkPhase += clampedDt * (4.5 + speed * 1.35);
        const s = Math.sin(this.walkPhase);
        const c = Math.cos(this.walkPhase);

        pelvisGroup.position.y = 0.94 + Math.abs(c) * 0.028;
        leftLeg.hip.rotation.x = s * 0.62;
        leftLeg.knee.rotation.x = Math.max(0, -s) * 0.72;

        rightLeg.hip.rotation.x = -s * 0.62;
        rightLeg.knee.rotation.x = Math.max(0, s) * 0.72;
      } else {
        this.walkPhase += clampedDt * 2.2;
        pelvisGroup.position.y = 0.94 + Math.sin(this.walkPhase) * 0.007;
        leftLeg.hip.rotation.x = THREE.MathUtils.lerp(leftLeg.hip.rotation.x, -0.06, clampedDt * 10);
        rightLeg.hip.rotation.x = THREE.MathUtils.lerp(rightLeg.hip.rotation.x, 0.08, clampedDt * 10);
        leftLeg.knee.rotation.x = 0.10;
        rightLeg.knee.rotation.x = 0.12;
      }
    },
  };

  return operator;
}
