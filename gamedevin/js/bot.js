import * as THREE from 'three';
import { createColdWarOperatorMesh } from './bot_operator.js';
import { playAK47Shot, createAK47Viewmodel, AK47_CONFIG } from './ak47.js';
import { createOlympiaViewmodel, OLYMPIA_CONFIG } from './olympia.js';
import { buildMp5, buildXm4, buildFfar, buildPistol } from './viewmodel.js';

const _v = new THREE.Vector3();
const _muzzle = new THREE.Vector3();
const _aim = new THREE.Vector3();

const RIFLE_MOUNT = new THREE.Vector3(0.02, 0.345, 0.24);
const PISTOL_MOUNT = new THREE.Vector3(0.005, 0.34, 0.34);

function stripArms(g) {
  const arms = g.getObjectByName('TacticalArms_MW2019');
  if (arms) g.remove(arms);
  return g;
}

const GUN_DEFS = {
  ak47: () => ({ mesh: createAK47Viewmodel(), grip: AK47_CONFIG.rightHandOffset, guard: AK47_CONFIG.leftHandOffset, muzzle: -0.478, mountPos: RIFLE_MOUNT }),
  mp5: () => { const b = buildMp5(); return { mesh: stripArms(b.group), grip: b.anchors.rightHandTarget.pos, guard: b.anchors.leftHandTarget.pos, muzzle: b.muzzleZ, mountPos: RIFLE_MOUNT }; },
  xm4: () => { const b = buildXm4(); return { mesh: stripArms(b.group), grip: b.anchors.rightHandTarget.pos, guard: b.anchors.leftHandTarget.pos, muzzle: b.muzzleZ, mountPos: RIFLE_MOUNT }; },
  ffar: () => { const b = buildFfar(); return { mesh: stripArms(b.group), grip: b.anchors.rightHandTarget.pos, guard: b.anchors.leftHandTarget.pos, muzzle: b.muzzleZ, mountPos: RIFLE_MOUNT }; },
  shotgun: () => ({ mesh: createOlympiaViewmodel(), grip: OLYMPIA_CONFIG.rightHandOffset, guard: OLYMPIA_CONFIG.leftHandOffset, muzzle: -0.52, mountPos: RIFLE_MOUNT }),
  pistol: () => { const b = buildPistol(); return { mesh: stripArms(b.group), grip: b.anchors.rightHandTarget.pos, guard: b.anchors.leftHandTarget.pos, muzzle: b.muzzleZ, mountPos: PISTOL_MOUNT }; },
};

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
    this.baseDamage = 26;
    this.papLevel = 0;
    this.interactT = 0;
    this.points = 500;
    this.mission = null;
    this.missionT = 0;
    this.setWeapon('pistol');
  }

  callTo(pos, target) {
    this.mission = { type: 'call', pos: pos.clone ? pos.clone() : pos, target: target || null };
    this.missionT = 0;
  }

  setWeapon(id) {
    const def = GUN_DEFS[id];
    if (!def) return;
    const cfg = def();
    this.op.setWeaponMesh(cfg.mesh, cfg);
    this.weaponId = id;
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
      if (this._detourT > 0 && d > 1.2) {
        this._detourT -= dt;
        bp.x += -_v.z * this._detourSign * speed * dt;
        bp.z += _v.x * this._detourSign * speed * dt;
      } else {
        bp.addScaledVector(_v, Math.min(speed * dt, d));
      }
      this.moveSpd = speed;
    } else {
      this.moveSpd = 0;
    }
    this.map.resolveCollisions(bp, 0.38);
    if (d <= 1.2) {
      this._progT = 0; this._refX = bp.x; this._refZ = bp.z;
    } else {
      this._progT = (this._progT || 0) + dt;
      this._detourCoolT = Math.max(0, (this._detourCoolT || 0) - dt);
      if (this._progT > 0.6) {
        const prog = Math.hypot(bp.x - (this._refX ?? bp.x), bp.z - (this._refZ ?? bp.z));
        this._refX = bp.x; this._refZ = bp.z; this._progT = 0;
        if (!(this._detourT > 0) && prog < speed * 0.18) {
          const committed = this._detourCoolT > 0 ? this._detourSign : 0;
          const toTX = targetPos.x - bp.x, toTZ = targetPos.z - bp.z;
          let s = committed || (((-_v.z * toTX + _v.x * toTZ) >= 0) ? 1 : -1);
          const px = bp.x - _v.z * s * 1.4, pz = bp.z + _v.x * s * 1.4;
          _aim.set(px, 0, pz);
          this.map.resolveCollisions(_aim, 0.38);
          if (!committed && Math.abs(_aim.x - px) + Math.abs(_aim.z - pz) > 0.01) s = -s;
          this._detourSign = s;
          this._detourT = 3.0;
          this._detourCoolT = 5;
        }
      }
    }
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

  _pickMission(ctx) {
    const sh = ctx.shop;
    if (!sh) return null;
    const bp = this.root.position;
    for (const d of sh.doors) {
      if (!d.isOpen && sh.points() >= d.cost) return { type: 'door', pos: d.position };
    }
    const ORDER = { pistol: 0, shotgun: 1, mp5: 2, xm4: 3, ffar: 4, ak47: 5 };
    for (const wb of sh.wallBuys) {
      const wid = sh.buyToWeapon[wb.weaponId];
      if (wid && (ORDER[wid] || 0) > (ORDER[this.weaponId] || 0) && sh.points() >= wb.cost + 400) {
        return { type: 'wallbuy', pos: wb.position };
      }
    }
    for (const pm of sh.perks) {
      if (!sh.playerHasPerk(pm.id) && sh.points() >= pm.price + 400) {
        return { type: 'perk', pos: pm.group.position };
      }
    }
    if (sh.papSys && this.papLevel < 3) {
      const next = sh.papSys.tiers[this.papLevel + 1];
      if (next && sh.points() >= next.cost + 400) return { type: 'pap', pos: sh.papPos };
    }
    const spots = [
      ...sh.wallBuys.map(w => w.position),
      ...sh.perks.map(p => p.group.position),
      ...sh.doors.map(d => d.position),
    ];
    const far = spots.filter(s => s.distanceTo(bp) > 7);
    return far.length ? { type: 'patrol', pos: far[Math.floor(Math.random() * far.length)] } : null;
  }

  _interact(ctx) {
    const sh = ctx.shop;
    if (!sh) return;
    const bp = this.root.position;
    const dxz = (p) => Math.hypot(bp.x - p.x, bp.z - p.z);
    const call = this.mission && this.mission.type === 'call' ? this.mission.target : null;
    if (call) {
      if (call.kind === 'door' && !call.obj.isOpen && dxz(call.obj.position) < 3.0) {
        if (sh.tryDoor(call.obj)) { sh.announce(`ALIADO COMPROU ${call.obj.label.toUpperCase()}`); this.mission = null; return; }
      } else if (call.kind === 'wallbuy' && dxz(call.obj.position) < 2.8) {
        const wid = sh.buyToWeapon[call.obj.weaponId];
        if (wid && sh.points() >= call.obj.cost) {
          sh.spend(call.obj.cost);
          this.setWeapon(wid);
          this.papLevel = 0;
          this.damage = this.baseDamage;
          sh.announce(`ALIADO COMPROU ${call.obj.weaponName.toUpperCase()}`);
          this.mission = null;
          return;
        }
      } else if (call.kind === 'perk' && dxz(call.obj.group.position) < 2.6 && !sh.playerHasPerk(call.obj.id) && sh.points() >= call.obj.price) {
        sh.spend(call.obj.price);
        sh.givePerk(call.obj);
        sh.announce(`ALIADO COMPROU ${call.obj.name.toUpperCase()}`);
        this.mission = null;
        return;
      } else if (call.kind === 'pap' && sh.papSys && this.papLevel < 3 && dxz(sh.papPos) < 3.0) {
        const next = sh.papSys.tiers[this.papLevel + 1];
        if (next && sh.points() >= next.cost) {
          sh.spend(next.cost);
          this.papLevel = next.tier;
          this.damage = this.baseDamage * next.damageMult;
          for (const tr of this.tracers) tr.m.material.color.setHex(next.tracerColor);
          if (this.op.weapon) sh.papSys.applyCamoToWeapon(this.op.weapon, this.papLevel);
          sh.announce(`ALIADO: ${next.name}`);
          this.mission = null;
          return;
        }
      }
    }
    for (const d of sh.doors) {
      if (d.isOpen || dxz(d.position) >= 3.0) continue;
      if (sh.tryDoor(d)) { sh.announce(`ALIADO COMPROU ${d.label.toUpperCase()}`); return; }
    }
    const ORDER = { pistol: 0, shotgun: 1, mp5: 2, xm4: 3, ffar: 4, ak47: 5 };
    for (const wb of sh.wallBuys) {
      if (dxz(wb.position) >= 2.8) continue;
      const wid = sh.buyToWeapon[wb.weaponId];
      if (wid && (ORDER[wid] || 0) > (ORDER[this.weaponId] || 0) && sh.points() >= wb.cost + 400) {
        sh.spend(wb.cost);
        this.setWeapon(wid);
        this.papLevel = 0;
        this.damage = this.baseDamage;
        sh.announce(`ALIADO COMPROU ${wb.weaponName.toUpperCase()}`);
        return;
      }
    }
    for (const pm of sh.perks) {
      if (dxz(pm.group.position) >= 2.6 || sh.playerHasPerk(pm.id)) continue;
      if (sh.points() >= pm.price + 400) {
        sh.spend(pm.price);
        sh.givePerk(pm);
        sh.announce(`ALIADO COMPROU ${pm.name.toUpperCase()}`);
        return;
      }
    }
    if (sh.papSys && this.papLevel < 3 && dxz(sh.papPos) < 3.0) {
      const next = sh.papSys.tiers[this.papLevel + 1];
      if (next && sh.points() >= next.cost + 400) {
        sh.spend(next.cost);
        this.papLevel = next.tier;
        this.damage = this.baseDamage * next.damageMult;
        for (const tr of this.tracers) tr.m.material.color.setHex(next.tracerColor);
        if (this.op.weapon) sh.papSys.applyCamoToWeapon(this.op.weapon, this.papLevel);
        sh.announce(`ALIADO: ${next.name}`);
      }
    }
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
    this.op.getMuzzleWorld(_muzzle);
    _aim.set(zp.x, zp.y + 1.05, zp.z);
    this._tracer(_muzzle, _aim);
    const res = t.hit(ctx.insta ? 9999 : this.damage, Math.random() < 0.18);
    this.points += 10;
    if (res === 'kill') this.points += 50;
  }

  update(dt, ctx) {
    for (const tr of this.tracers) {
      if (!tr.m.visible) continue;
      tr.t -= dt;
      tr.m.material.opacity = Math.max(0, tr.t / 0.07) * 0.9;
      if (tr.t <= 0) tr.m.visible = false;
    }
    if (this.op.weapon && this.op.weapon.updateAnimation) this.op.weapon.updateAnimation(dt);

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

    this.interactT -= dt;
    if (this.interactT <= 0) {
      this.interactT = 0.4;
      this._interact(ctx);
    }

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
      this.missionT += dt;
      if (this.mission && this.mission.type === 'call') {
        const mp = this.mission.pos;
        const dxz = Math.hypot(bp.x - mp.x, bp.z - mp.z);
        if (this.missionT > 30 || dxz < (this.mission.target ? 2.3 : 1.6)) {
          this.mission = null;
          this.missionT = 0;
          this.moveSpd = 0;
        } else {
          _aim.copy(mp);
          if (this.mission.target) {
            _v.subVectors(bp, mp); _v.y = 0;
            if (_v.lengthSq() > 0.01) _aim.copy(mp).addScaledVector(_v.normalize(), 1.2);
          }
          this._navigate(dt, _aim, this.speed);
        }
      } else if (threat) {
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
        if (!this.mission || this.missionT > 25 ||
            Math.hypot(bp.x - this.mission.pos.x, bp.z - this.mission.pos.z) < 1.7) {
          this.mission = this._pickMission(ctx);
          this.missionT = 0;
        }
        if (this.mission) this._navigate(dt, this.mission.pos, this.speed);
        else this.moveSpd = 0;
      }
      this._combat(dt, ctx);
    }

    bp.y = 0;
    this.op.updateAnimation(dt, this.moveSpd);
  }
}
