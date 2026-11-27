import * as THREE from 'three';

function createPixelGridTexture(w, h, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBalaclavaPixelTex() {
  return createPixelGridTexture(32, 32, (ctx) => {
    ctx.fillStyle = '#5c6638';
    ctx.fillRect(0, 0, 32, 32);

    for (let y = 0; y < 32; y += 2) {
      for (let x = 0; x < 32; x += 2) {
        const n = ((x * 7 + y * 13) % 11);
        if (n < 2) ctx.fillStyle = '#6c7742';
        else if (n < 4) ctx.fillStyle = '#4c552d';
        else ctx.fillStyle = '#5c6638';
        ctx.fillRect(x, y, 2, 2);
      }
    }

    ctx.fillStyle = '#262b17';
    ctx.fillRect(0, 0, 32, 2);
    ctx.fillRect(0, 30, 32, 2);
    ctx.fillRect(0, 0, 2, 32);
    ctx.fillRect(30, 0, 2, 32);
  });
}

function createCamoPixelTex(baseHex, lightHex, darkHex, borderHex) {
  return createPixelGridTexture(32, 32, (ctx) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 32, 32);

    const patches = [
      [3, 4, 8, 5, lightHex],
      [16, 6, 9, 6, darkHex],
      [7, 15, 10, 5, lightHex],
      [20, 17, 7, 7, darkHex],
      [4, 23, 9, 5, darkHex],
    ];
    for (const [px, py, pw, ph, col] of patches) {
      ctx.fillStyle = col;
      ctx.fillRect(px, py, pw, ph);
    }

    ctx.fillStyle = borderHex;
    ctx.fillRect(0, 0, 32, 2);
    ctx.fillRect(0, 30, 32, 2);
    ctx.fillRect(0, 0, 2, 32);
    ctx.fillRect(30, 0, 2, 32);
  });
}

function createSolidPixelTex(fillHex, shadeHex, borderHex) {
  return createPixelGridTexture(24, 24, (ctx) => {
    ctx.fillStyle = fillHex;
    ctx.fillRect(0, 0, 24, 24);
    ctx.fillStyle = shadeHex;
    ctx.fillRect(2, 18, 20, 4);
    ctx.fillStyle = borderHex;
    ctx.fillRect(0, 0, 24, 2);
    ctx.fillRect(0, 22, 24, 2);
    ctx.fillRect(0, 0, 2, 24);
    ctx.fillRect(22, 0, 2, 24);
  });
}

export function createColdWarOperatorMesh(options = {}) {
  const root = new THREE.Group();
  root.name = options.name || 'BotOperator_PixelColdWar';

  const balaclavaMat = new THREE.MeshStandardMaterial({
    map: createBalaclavaPixelTex(),
    roughness: 0.88,
  });
  const jacketMat = new THREE.MeshStandardMaterial({
    map: createCamoPixelTex('#31363c', '#3c424a', '#22262b', '#14171a'),
    roughness: 0.85,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    map: createCamoPixelTex('#3d423b', '#495046', '#2b2f29', '#161915'),
    roughness: 0.88,
  });
  const oliveRigMat = new THREE.MeshStandardMaterial({
    map: createCamoPixelTex('#626c3b', '#748046', '#4a522b', '#222713'),
    roughness: 0.82,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    map: createSolidPixelTex('#586235', '#424a26', '#1e2211'),
    roughness: 0.85,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    map: createSolidPixelTex('#c99474', '#a87456', '#4d2f1e'),
    roughness: 0.72,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    map: createSolidPixelTex('#1b1e23', '#121418', '#090a0c'),
    roughness: 0.8,
  });

  const pelvisGroup = new THREE.Group();
  pelvisGroup.position.set(0, 0.94, 0);
  root.add(pelvisGroup);

  const pelvisMesh = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.24), pantsMat);
  pelvisGroup.add(pelvisMesh);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.06, 0.26), oliveRigMat);
  belt.position.set(0, 0.04, 0);
  pelvisGroup.add(belt);

  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.08, 0);
  pelvisGroup.add(torsoGroup);

  const torsoMesh = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.48, 0.25), jacketMat);
  torsoMesh.position.set(0, 0.24, 0);
  torsoGroup.add(torsoMesh);

  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.22), balaclavaMat);
  collar.position.set(0, 0.49, 0);
  torsoGroup.add(collar);

  const vestBody = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.36, 0.29), oliveRigMat);
  vestBody.position.set(0, 0.21, 0.005);
  torsoGroup.add(vestBody);

  [-0.135, -0.045, 0.045, 0.135].forEach((mx) => {
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.15, 0.065), oliveRigMat);
    pouch.position.set(mx, 0.16, 0.165);
    torsoGroup.add(pouch);
  });

  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.34, 0.15), oliveRigMat);
  backpack.position.set(0, 0.24, -0.195);
  torsoGroup.add(backpack);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.52, 0);
  torsoGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.26, 0.24), balaclavaMat);
  skull.position.set(0, 0.15, 0.005);
  headGroup.add(skull);

  const eyeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.045, 0.018), skinMat);
  eyeStrip.position.set(0, 0.165, 0.125);
  headGroup.add(eyeStrip);

  [-0.038, 0.038].forEach((ex) => {
    const eye = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.02, 0.008),
      new THREE.MeshBasicMaterial({ color: 0x1b2024 })
    );
    eye.position.set(ex, 0.165, 0.132);
    headGroup.add(eye);
  });

  function buildArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.25, 0.42, 0);

    const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.12), jacketMat);
    upperArm.position.set(0, -0.11, 0);
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.23, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.19, 0.115), jacketMat);
    forearm.position.set(0, -0.095, 0);
    elbow.add(forearm);

    const glove = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.10, 0.115), gloveMat);
    glove.position.set(0, -0.22, 0.005);
    elbow.add(glove);

    return { shoulder, elbow };
  }

  const leftArm = buildArm(1);
  const rightArm = buildArm(-1);
  torsoGroup.add(leftArm.shoulder);
  torsoGroup.add(rightArm.shoulder);

  rightArm.shoulder.rotation.order = 'YXZ';
  leftArm.shoulder.rotation.order = 'YXZ';

  const UPPER_LEN = 0.23;
  const LOWER_LEN = 0.27;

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

  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.11, -0.06, 0);

    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.42, 0.16), pantsMat);
    thigh.position.set(0, -0.20, 0);
    hip.add(thigh);

    if (side === -1) {
      const holster = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.19, 0.11), bootMat);
      holster.position.set(-0.09, -0.19, 0.01);
      hip.add(holster);
    }

    const knee = new THREE.Group();
    knee.position.set(0, -0.41, 0);
    hip.add(knee);

    const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.10, 0.05), oliveRigMat);
    kneePad.position.set(0, 0, 0.088);
    knee.add(kneePad);

    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.34, 0.14), pantsMat);
    shin.position.set(0, -0.17, 0);
    knee.add(shin);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.13, 0.25), bootMat);
    boot.position.set(0, -0.40, 0.045);
    knee.add(boot);

    return { hip, knee };
  }

  const leftLeg = buildLeg(1);
  const rightLeg = buildLeg(-1);
  pelvisGroup.add(leftLeg.hip);
  pelvisGroup.add(rightLeg.hip);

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

        pelvisGroup.position.y = 0.94 + Math.abs(c) * 0.032;
        leftLeg.hip.rotation.x = s * 0.65;
        leftLeg.knee.rotation.x = Math.max(0, -s) * 0.75;

        rightLeg.hip.rotation.x = -s * 0.65;
        rightLeg.knee.rotation.x = Math.max(0, s) * 0.75;
      } else {
        this.walkPhase += clampedDt * 2.2;
        pelvisGroup.position.y = 0.94 + Math.sin(this.walkPhase) * 0.008;
        leftLeg.hip.rotation.x = THREE.MathUtils.lerp(leftLeg.hip.rotation.x, -0.08, clampedDt * 10);
        rightLeg.hip.rotation.x = THREE.MathUtils.lerp(rightLeg.hip.rotation.x, 0.10, clampedDt * 10);
        leftLeg.knee.rotation.x = 0.12;
        rightLeg.knee.rotation.x = 0.14;
      }
    },
  };

  return operator;
}
