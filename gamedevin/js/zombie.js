// Zumbi: modelo procedural detalhado + perseguição + dano escalonado por round
import * as THREE from 'three';
import { createZombie } from './zombie_model.js';

const SKINS = ['#6f8f52', '#5a7a4a', '#77825a', '#6b8a55', '#4e6e42'];

export class Zombie {
  constructor(scene, pos, round) {
    this.model = createZombie({ seed: (Math.random() * 0xffff) | 0, skin: SKINS[(Math.random() * SKINS.length) | 0] });
    this.root = this.model.group;
    this.root.scale.setScalar(0.95 + Math.random() * 0.12);
    this.root.position.copy(pos);
    scene.add(this.root);
    this.scene = scene;

    this.maxHp = 60 + (round - 1) * 22;
    this.hp = this.maxHp;
    this.speed = Math.min(2.0 + round * 0.28, 5.2) * (0.9 + Math.random() * 0.2);
    this.damage = Math.min(14 + (round - 1) * 4, 40);
    this.attackCd = Math.random() * 0.6;
    this.groundY = 0; // altura do piso sob o zumbi (moveZombie atualiza p/ escadas)
    this.dead = false;
    this.deathT = -1;
    this._lastPos = pos.clone();
  }

  // retorna 'kill' | 'hit' | null ; headshot = multiplicador
  hit(dmg, isHead) {
    if (this.dead) return null;
    this.hp -= isHead ? dmg * 2 : dmg;
    if (this.hp <= 0) { this.die(); return 'kill'; }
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
      dir.normalize();
      this.root.rotation.y = Math.atan2(dir.x, dir.z);
    }

    // ataca só depois de pular a janela e estar em alcance 3D (movimento é do map.moveZombie)
    this.attackCd -= dt;
    const dy = Math.abs(playerPos.y - this.root.position.y);
    if (this.hasEnteredArena && dist <= 1.3 && dy < 1.6 && this.attackCd <= 0) {
      this.attackCd = 1.0;
      onAttack(this.damage);
    }

    const moved = this.root.position.distanceToSquared(this._lastPos);
    this._lastPos.copy(this.root.position);
    this.model.setState(this.hasEnteredArena && dist <= 1.8 ? 'attack' : moved > 1e-4 ? 'walk' : 'idle');
    this.model.speed = this.speed;
    this.model.update(dt);
    if (!this.isClimbingWindow) this.root.position.y = this.groundY;
    return true;
  }
}
