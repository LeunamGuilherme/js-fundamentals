import * as THREE from 'three';
import { createColdWarOperatorMesh } from './bot_operator.js';
import { playAK47Shot } from './ak47.js';

const _v = new THREE.Vector3();
const _muzzle = new THREE.Vector3();
const _aim = new THREE.Vector3();

export class Bot {
  constructor(scene, map, pos) {
    this.op = createColdWarOperatorMesh();
    this.root = this.op.root;
    this.root.position.copy(pos);
    scene.add(this.root);
    this.scene = scene;
    this.map = map;

    this.status = 'ALIVE';
    this.hp = 120;
    this.maxHp = 120;
    this.speed = 5.4;
    this.damage = 26;
    this.fireCd = 0;
    this.reviveT = 0;
    this.beingRevivedT = 0;
    this.reviving = false;
    this.moveSpd = 0;
    this.bleedT = 0;

    const mc = document.createElement('canvas');
    mc.width = mc.height = 64;
    const mx = mc.getContext('2d');
    mx.fillStyle = 'rgba(14,42,14,0.9)';
    mx.beginPath(); mx.arc(32, 32, 28, 0, Math.PI * 2); mx.fill();
    mx.strokeStyle = '#7dff3b'; mx.lineWidth = 4;
    mx.beginPath(); mx.arc(32, 32, 26, 0, Math.PI * 2); mx.stroke();
    mx.fillStyle = '#e8ffe0';
    mx.fillRect(27, 14, 10, 36); mx.fillRect(14, 27, 36, 10);
    this.marker = new THREE.Sprite(new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(mc), depthTest: false, transparent: true,
    }));
    this.marker.scale.setScalar(0.55);
    this.marker.position.y = 1.9;
    this.marker.renderOrder = 99;
    this.marker.visible = false;
    this.root.add(this.marker);

    this.tracers = [];
    const tGeo = new THREE.BoxGeometry(0.018, 0.018, 1);
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(tGeo, new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.9 }));
      m.visible = false;
      scene.add(m);
      this.tracers.push({ m, t: 0 });
    }
  }

  takeDamage(dmg, onDowned) {
    if (this.status !== 'ALIVE') return;
    this.hp -= dmg;
    if (this.hp <= 0) {
      this.hp = 0;
      this.status = 'DOWNED';
      this.op.state = 'DOWNED';
      this.bleedT = 28;
      this.reviveT = 0;
      this.beingRevivedT = 0;
      this.marker.visible = true;
      if (onDowned) onDowned();
    }
  }

  revive() {
    this.status = 'ALIVE';
    this.op.state = 'COMBAT';
    this.hp = this.maxHp;
    this.reviveT = 0;
    this.beingRevivedT = 0;
    this.marker.visible = false;
  }

  die() {
    this.status = 'DEAD';
    this.marker.visible = false;
    this.scene.remove(this.root);
    for (const tr of this.tracers) { tr.m.visible = false; this.scene.remove(tr.m); }
  }

  _losClear(from, to) {
    const dx = to.x - from.x, dz = to.z - from.z;
    for (const b of this.map.colliders) {
      const minX = b.minX + 0.06, maxX = b.maxX - 0.06;
      const minZ = b.minZ + 0.06, maxZ = b.maxZ - 0.06;
      let tmin = 0, tmax = 1, hit = true;
      for (const [p0, d, mn, mx] of [[from.x, dx, minX, maxX], [from.z, dz, minZ, maxZ]]) {
        if (Math.abs(d) < 1e-9) {
          if (p0 < mn || p0 > mx) { hit = false; break; }
        } else {
          let t1 = (mn - p0) / d, t2 = (mx - p0) / d;
          if (t1 > t2) { const tt = t1; t1 = t2; t2 = tt; }
          tmin = Math.max(tmin, t1);
          tmax = Math.min(tmax, t2);
          if (tmin > tmax) { hit = false; break; }
        }
      }
      if (hit) return false;
    }
    return true;
  }

  _navigate(dt, targetPos, speed) {
    const bp = this.root.position;
    let goal = targetPos;
    const bz = this.map.getZoneAtPosition(bp);
    const tz = this.map.getZoneAtPosition(targetPos);
    if (bz !== tz) {
      const wp = this.map._getNextZoneWaypoint(bz, tz);
      if (wp) goal = wp;
    }
    _v.subVectors(goal, bp);
    _v.y = 0;
    const d = _v.length();
    if (d > 0.08) {
      _v.normalize();
      bp.addScaledVector(_v, Math.min(speed * dt, d));
      this.moveSpd = speed;
    } else {
      this.moveSpd = 0;
    }
    this.map.resolveCollisions(bp, 0.38);
    return d;
  }

  _nearestThreat(zombies) {
    const bp = this.root.position;
    let best = null, bd = Infinity;
    for (const z of zombies) {
      if (z.dead || !z.hasEnteredArena) continue;
      const zp = z.root.position;
      const d2 = (zp.x - bp.x) ** 2 + (zp.z - bp.z) ** 2;
      if (d2 < bd) { bd = d2; best = z; }
    }
    return best;
  }

  _acquireTarget(zombies) {
    const bp = this.root.position;
    let best = null, bd = 18 * 18;
    for (const z of zombies) {
      if (z.dead || !z.hasEnteredArena) continue;
      const zp = z.root.position;
      const d2 = (zp.x - bp.x) ** 2 + (zp.z - bp.z) ** 2;
      if (d2 < bd && this._losClear(bp, zp)) { best = z; bd = d2; }
    }
    return best;
  }

  _tracer(from, to) {
    let tr = this.tracers.find(t => !t.m.visible) || this.tracers[0];
    tr.t = 0.07;
    tr.m.visible = true;
    tr.m.material.opacity = 0.9;
    tr.m.position.copy(from).add(to).multiplyScalar(0.5);
    tr.m.lookAt(to);
    tr.m.scale.set(1, 1, from.distanceTo(to));
  }

  _combat(dt, ctx) {
    this.fireCd -= dt;
    const t = this._acquireTarget(ctx.zombies);
    if (!t) return;
    const bp = this.root.position, zp = t.root.position;
    this.root.rotation.y = Math.atan2(zp.x - bp.x, zp.z - bp.z);
    if (this.fireCd > 0) return;
    this.fireCd = 0.34;

    this.op.triggerFire();
    playAK47Shot();
    const fx = Math.sin(this.root.rotation.y), fz = Math.cos(this.root.rotation.y);
    _muzzle.set(bp.x + fx * 0.62, 1.28, bp.z + fz * 0.62);
    _aim.set(zp.x, zp.y + 1.05, zp.z);
    this._tracer(_muzzle, _aim);
    const res = t.hit(this.damage, Math.random() < 0.18);
    if (res === 'kill' && ctx.onBotKill) ctx.onBotKill(t);
  }

  update(dt, ctx) {
    for (const tr of this.tracers) {
      if (!tr.m.visible) continue;
      tr.t -= dt;
      tr.m.material.opacity = Math.max(0, tr.t / 0.07) * 0.9;
      if (tr.t <= 0) tr.m.visible = false;
    }

    if (this.status !== 'ALIVE') {
      if (this.status === 'DOWNED') {
        const t = performance.now();
        this.marker.position.y = 1.9 + Math.sin(t / 220) * 0.08;
        this.marker.scale.setScalar(0.55 + Math.sin(t / 150) * 0.07);
      }
      this.op.updateAnimation(dt, 0);
      return;
    }

    const bp = this.root.position;
    this.reviving = false;

    for (const c of ctx.gasClouds || []) {
      const dx = bp.x - c.position.x, dz = bp.z - c.position.z;
      if (dx * dx + dz * dz < c.radius * c.radius) {
        _v.set(dx, 0, dz).normalize();
        this._navigate(dt, _aim.set(bp.x + _v.x * 4, 0, bp.z + _v.z * 4), this.speed);
        this._combat(dt, ctx);
        bp.y = 0;
        this.op.updateAnimation(dt, this.moveSpd);
        return;
      }
    }

    if (ctx.playerDowned) {
      const d = this._navigate(dt, ctx.playerPos, 6.4);
      if (d < 1.9) {
        this.reviving = true;
        this.reviveT += dt;
        if (this.reviveT >= 3.5) ctx.onRevivePlayer();
      } else {
        this.reviveT = Math.max(0, this.reviveT - dt * 2);
      }
      this._combat(dt, ctx);
    } else {
      this.reviveT = 0;
      const threat = this._nearestThreat(ctx.zombies);
      if (threat) {
        const zp = threat.root.position;
        const d = Math.hypot(zp.x - bp.x, zp.z - bp.z);
        if (d < 4.5) {
          const fx = (bp.x - zp.x) / d, fz = (bp.z - zp.z) / d;
          this._navigate(dt, _aim.set(bp.x + fx * 5, 0, bp.z + fz * 5), 6.2);
        } else if (d > 9.5) {
          this._navigate(dt, zp, this.speed);
        } else {
          this.moveSpd = 0;
        }
      } else {
        this.moveSpd = 0;
      }
      this._combat(dt, ctx);
    }

    bp.y = 0;
    this.op.updateAnimation(dt, this.moveSpd);
  }
}
