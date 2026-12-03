// Zumbi: modelo articulado + marcha animada + perseguição + dano escalonado por round
import * as THREE from 'three';

const SKIN = [0x5a7a4a, 0x6b8a55, 0x4e6e42, 0x77825a];
const SHIRT = [0x3a3f45, 0x4a3f3a, 0x3f4a52, 0x55503f];

function limb(w, h, d, color, x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness: 0.85 })
  );
  m.position.y = -h / 2; // pivô no topo (ombro/quadril)
  g.add(m);
  return g;
}

function makeZombie() {
  const skin = SKIN[Math.floor(Math.random() * SKIN.length)];
  const shirt = SHIRT[Math.floor(Math.random() * SHIRT.length)];
  const root = new THREE.Group();

  // torso levemente curvado
  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.75, 0.34),
    new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.9 })
  );
  torso.position.y = 1.12;
  torso.rotation.x = 0.18;
  root.add(torso);

  // cabeça + mandíbula + olhos neon
  const headG = new THREE.Group();
  headG.position.set(0, 1.62, 0.05);
  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.36, 0.34),
    new THREE.MeshStandardMaterial({ color: skin, roughness: 0.85 })
  );
  head.position.y = 0.18;
  const jaw = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.1, 0.28),
    new THREE.MeshStandardMaterial({ color: skin, roughness: 0.85 })
  );
  jaw.position.set(0, 0.0, 0.04);
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, emissive: 0xff3020, emissiveIntensity: 2.2 });
  const e1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.02), eyeMat);
  const e2 = e1.clone();
  e1.position.set(-0.08, 0.22, 0.175); e2.position.set(0.08, 0.22, 0.175);
  headG.add(head, jaw, e1, e2);
  root.add(headG);

  // braços estendidos à frente (pivô no ombro)
  const armL = limb(0.16, 0.62, 0.16, skin, -0.4, 1.42, 0.1);
  const armR = limb(0.16, 0.62, 0.16, skin, 0.4, 1.42, 0.1);
  armL.rotation.x = -Math.PI / 2 + 0.25;
  armR.rotation.x = -Math.PI / 2 + 0.2;
  root.add(armL, armR);

  // pernas (pivô no quadril)
  const lL = limb(0.2, 0.72, 0.2, 0x2c3038, -0.16, 0.75, 0);
  const lR = limb(0.2, 0.72, 0.2, 0x2c3038, 0.16, 0.75, 0);
  root.add(lL, lR);

  return { root, headG, jaw, armL, armR, legL: lL, legR: lR, head };
}

export class Zombie {
  constructor(scene, pos, round) {
    const r = makeZombie();
    Object.assign(this, r);
    this.root.position.copy(pos);
    scene.add(this.root);
    this.scene = scene;

    this.maxHp = 60 + (round - 1) * 22;
    this.hp = this.maxHp;
    this.speed = Math.min(2.0 + round * 0.28, 5.2) * (0.9 + Math.random() * 0.2);
    this.damage = Math.min(14 + (round - 1) * 4, 40);
    this.attackCd = Math.random() * 0.6;
    this.walkT = Math.random() * 10;
    this.groundY = 0; // altura do piso sob o zumbi (moveZombie atualiza p/ escadas)
    this.dead = false;
    this.deathT = -1;
  }

  // retorna 'kill' | 'hit' | null ; headshot = multiplicador
  hit(dmg, isHead) {
    if (this.dead) return null;
    this.hp -= isHead ? dmg * 2 : dmg;
    if (this.hp <= 0) { this.die(); return 'kill'; }
    // flash de dano (restaura cor e intensidade originais)
    this.root.traverse(o => {
      if (o.material && o.material.emissive) {
        const c0 = o.material.emissive.getHex(), i0 = o.material.emissiveIntensity;
        o.material.emissive.setHex(0x881111); o.material.emissiveIntensity = 0.8;
        setTimeout(() => { o.material.emissive.setHex(c0); o.material.emissiveIntensity = i0; }, 70);
      }
    });
    return 'hit';
  }

  die() {
    this.dead = true;
    this.deathT = 0;
  }

  update(dt, playerPos, onAttack) {
    if (this.dead) {
      this.deathT += dt;
      this.root.rotation.x = Math.min(this.deathT * 3, Math.PI / 2);
      this.root.position.y = this.groundY - Math.min(this.deathT * 0.4, 0.5);
      if (this.deathT > 1.6) { this.scene.remove(this.root); return false; }
      return true;
    }

    const dir = new THREE.Vector3().subVectors(playerPos, this.root.position);
    dir.y = 0;
    const dist = dir.length();

    if (this.hasEnteredArena && dist > 0.01) {
      const aimYaw = Math.atan2(dir.x, dir.z);
      const useAimYaw = dist <= 2.2 || !(this._detourT > 0);
      const targetYaw = useAimYaw ? aimYaw : (this._moveYaw ?? aimYaw);

      let diff = targetYaw - this.root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.root.rotation.y += diff * Math.min(1, dt * 12);
    }

    // ataca só depois de pular a janela e estar em alcance 3D (movimento é do map.moveZombie)
    this.attackCd -= dt;
    const dy = Math.abs(playerPos.y - this.root.position.y);
    if (this.hasEnteredArena && dist <= 1.3 && dy < 1.6 && this.attackCd <= 0) {
      this.attackCd = 1.0;
      onAttack(this.damage);
    }

    // marcha: pernas alternadas, braços balançam, cabeça treme, mandíbula abre/fecha
    this.walkT += dt * this.speed * 2.4;
    const s = Math.sin(this.walkT), c = Math.cos(this.walkT);
    this.legL.rotation.x = s * 0.55;
    this.legR.rotation.x = -s * 0.55;
    this.armL.rotation.x = -Math.PI / 2 + 0.25 + s * 0.12;
    this.armR.rotation.x = -Math.PI / 2 + 0.2 - s * 0.12;
    this.armL.rotation.z = 0.15 + c * 0.08;
    this.armR.rotation.z = -0.15 - c * 0.08;
    this.headG.rotation.z = s * 0.1;
    this.headG.rotation.x = 0.15 + Math.sin(this.walkT * 0.5) * 0.06;
    this.jaw.position.y = -0.01 - Math.abs(c) * 0.045;
    if (!this.isClimbingWindow) this.root.position.y = this.groundY + Math.abs(s) * 0.05;
    return true;
  }
}
