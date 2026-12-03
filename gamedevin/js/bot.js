import * as THREE from 'three';
import { createColdWarOperatorMesh } from './bot_operator.js';
import { playAK47Shot, createAK47Viewmodel, AK47_CONFIG } from './ak47.js';
import { createOlympiaViewmodel, OLYMPIA_CONFIG } from './olympia.js';
import { createKrig6Viewmodel, KRIG6_CONFIG } from './krig6.js';
import { createM1911Viewmodel, M1911_CONFIG } from './m1911.js';
import { buildMp5, buildXm4, buildFfar, buildPistol } from './viewmodel.js';

const _v = new THREE.Vector3();
const _muzzle = new THREE.Vector3();
const _aim = new THREE.Vector3();

const RIFLE_MOUNT = new THREE.Vector3(0.02, 0.345, 0.24);
const PISTOL_MOUNT = new THREE.Vector3(0.005, 0.34, 0.34);

// circuito de kite aprendido das gravações: perímetro do pátio (oeste↓sul→leste→norte),
// sentido anti-horário — igual às rotas que o jogador correu nas 10 partidas
const KITE_LOOP = [
  [-20.5, -9], [-21, 5], [-20.5, 15.5], [-17, 20.3], [-8, 21], [3, 20.8], [13, 20.3], [19, 18.5],
  [21, 9], [21, -2], [20.5, -11], [16, -12.5], [7, -11.8], [-2, -11.5], [-11, -11.5], [-17.5, -11],
];

function stripArms(g) {
  const arms = g.getObjectByName('TacticalArms_MW2019');
  if (arms) g.remove(arms);
  return g;
}

const GUN_DEFS = {
  ak47: () => ({ mesh: createAK47Viewmodel(), grip: AK47_CONFIG.rightHandOffset, guard: AK47_CONFIG.leftHandOffset, muzzle: -0.478, mountPos: RIFLE_MOUNT }),
  krig6: () => ({ mesh: createKrig6Viewmodel('estrela'), grip: KRIG6_CONFIG.rightHandOffset, guard: KRIG6_CONFIG.leftHandOffset, muzzle: -0.62, mountPos: RIFLE_MOUNT }),
  mp5: () => { const b = buildMp5(); return { mesh: stripArms(b.group), grip: b.anchors.rightHandTarget.pos, guard: b.anchors.leftHandTarget.pos, muzzle: b.muzzleZ, mountPos: RIFLE_MOUNT }; },
  xm4: () => { const b = buildXm4(); return { mesh: stripArms(b.group), grip: b.anchors.rightHandTarget.pos, guard: b.anchors.leftHandTarget.pos, muzzle: b.muzzleZ, mountPos: RIFLE_MOUNT }; },
  ffar: () => { const b = buildFfar(); return { mesh: stripArms(b.group), grip: b.anchors.rightHandTarget.pos, guard: b.anchors.leftHandTarget.pos, muzzle: b.muzzleZ, mountPos: RIFLE_MOUNT }; },
  shotgun: () => ({ mesh: createOlympiaViewmodel(), grip: OLYMPIA_CONFIG.rightHandOffset, guard: OLYMPIA_CONFIG.leftHandOffset, muzzle: -0.52, mountPos: RIFLE_MOUNT }),
  pistol: () => { const b = buildPistol(); return { mesh: stripArms(b.group), grip: b.anchors.rightHandTarget.pos, guard: b.anchors.leftHandTarget.pos, muzzle: b.muzzleZ, mountPos: PISTOL_MOUNT }; },
  m1911: () => ({ mesh: createM1911Viewmodel(), grip: M1911_CONFIG.rightHandOffset, guard: M1911_CONFIG.leftHandOffset, muzzle: -0.31, mountPos: PISTOL_MOUNT }),
};

export class Bot {
  constructor(scene, map, pos) {
    this.op = createColdWarOperatorMesh({
      name: 'Spetsnaz_USSR',
      palette: {
        jacket: ['#2a3038', '#363d47', '#1a1e24'],
        pants: ['#20242a', '#2c3139', '#14171b'],
        vest: ['#1e2228', '#2a3038', '#13161a'],
        strap: 0x1a1e24,
        holster: 0x1c2026,
        legStrap: 0x181c22,
        boot: 0x14161a,
        glove: 0x171a1f,
        balaclava: '#181b20',
      },
      goggles: false,
      fullSleeves: true,
      tacticalHeadset: true,
      spetsnazRig: true,
      ussrArmFlag: true,
      stance: 'tactical',
    });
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
    this.fireDelay = 0.34;
    this.regenWait = 0;
    this.regenTick = 0;
    this.perks = new Map();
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
    this.setWeapon('krig6');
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
    if (this.regenWait <= 0) this.regenWait = 4;
    if (this.hp <= 0) {
      this.hp = 0;
      this.status = 'DOWNED';
      this.op.state = 'DOWNED';
      this.op.setWeaponMesh(null);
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
    this.setWeapon(this.weaponId);
    this.hp = this.maxHp;
    this.reviveT = 0;
    this.beingRevivedT = 0;
    this.marker.visible = false;
  }

  _takePerk(pm) {
    this.perks.set(pm.id, pm);
    if (pm.id === 'jugg') { this.maxHp = 250; this.hp = 250; }
    if (pm.id === 'tap') this.damage = Math.round(this.damage * 1.35);
    if (pm.id === 'cola') this.fireDelay *= 0.72;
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
      const wp = this.map._getNextZoneWaypoint(bz, tz, bp);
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
    const ORDER = { pistol: 0, shotgun: 1, mp5: 2, xm4: 3, ffar: 4, ak47: 5, m4a1: 6, krig6: 7, rpd: 8 };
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
      } else if (call.kind === 'perk' && dxz(call.obj.group.position) < 2.6 && !this.perks.has(call.obj.id) && sh.points() >= call.obj.price) {
        sh.spend(call.obj.price);
        this._takePerk(call.obj);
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
    const ORDER = { pistol: 0, shotgun: 1, mp5: 2, xm4: 3, ffar: 4, ak47: 5, m4a1: 6, krig6: 7, rpd: 8 };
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
      if (dxz(pm.group.position) >= 2.6 || this.perks.has(pm.id)) continue;
      if (sh.points() >= pm.price + 400) {
        sh.spend(pm.price);
        this._takePerk(pm);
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
    this.fireCd = this.fireDelay;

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

    // catch-up: ficou preso numa zona fechada / longe demais -> reposiciona perto do jogador
    const dp = Math.hypot(bp.x - ctx.playerPos.x, bp.z - ctx.playerPos.z);
    const farLim = ctx.playerDowned ? 18 : 24, farWait = ctx.playerDowned ? 2500 : 6000;
    if (dp > farLim) this._farSince = this._farSince || performance.now();
    else this._farSince = 0;
    if (this._farSince && performance.now() - this._farSince > farWait) {
      const a = Math.random() * Math.PI * 2;
      bp.set(ctx.playerPos.x + Math.sin(a) * 1.6, 0, ctx.playerPos.z + Math.cos(a) * 1.6);
      this.map.resolveCollisions(bp, 0.38);
      this.mission = null;
      this._farSince = 0;
      this._detourT = 0;
    }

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
        const rt = ctx.shop && ctx.shop.playerHasPerk && ctx.shop.playerHasPerk('revive') ? 1.75 : 3.5;
        if (this.reviveT >= rt) ctx.onRevivePlayer();
      } else {
        this.reviveT = Math.max(0, this.reviveT - dt * 2);
      }
      this._combat(dt, ctx);
    } else {
      this.reviveT = 0;
      const threat = this._nearestThreat(ctx.zombies);
      this.missionT += dt;
      if (this.mission && this.mission.type === 'call') {
        const th = this._nearestThreat(ctx.zombies);
        if (th && Math.hypot(th.root.position.x - bp.x, th.root.position.z - bp.z) < 3) this.mission = null;
        const mp = this.mission ? this.mission.pos : bp;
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
        let crowd = 0;
        for (const z of ctx.zombies) {
          if (z.dead || !z.hasEnteredArena) continue;
          const zp2 = z.root.position;
          if ((zp2.x - bp.x) ** 2 + (zp2.z - bp.z) ** 2 < 64) crowd++;
        }
        if (!this._kiting && (d < 4.2 || crowd >= 4)) {
          this._kiting = true;
          let bi = 0, bd = Infinity;
          for (let i = 0; i < KITE_LOOP.length; i++) {
            const dd = (KITE_LOOP[i][0] - bp.x) ** 2 + (KITE_LOOP[i][1] - bp.z) ** 2;
            if (dd < bd) { bd = dd; bi = i; }
          }
          this._kiteI = bi;
        }
        if (this._kiting && d > 7 && crowd <= 1) this._kiting = false;
        if (this._kiting) {
          let wp = KITE_LOOP[this._kiteI % KITE_LOOP.length];
          let wpd = Math.hypot(wp[0] - bp.x, wp[1] - bp.z);
          if (wpd < 2.2) { this._kiteI++; wp = KITE_LOOP[this._kiteI % KITE_LOOP.length]; }
          let blocked = false;
          for (const z of ctx.zombies) {
            if (z.dead || !z.hasEnteredArena) continue;
            const zp2 = z.root.position;
            if ((zp2.x - wp[0]) ** 2 + (zp2.z - wp[1]) ** 2 < 9) { blocked = true; break; }
          }
          if (blocked) { this._kiteI++; wp = KITE_LOOP[this._kiteI % KITE_LOOP.length]; }
          this._navigate(dt, _aim.set(wp[0], 0, wp[1]), 6.4);
        } else if (d < 9.5) {
          if (!this._orbitSign || Math.random() < dt * 0.25) this._orbitSign = Math.random() < 0.5 ? 1 : -1;
          const fx = (zp.x - bp.x) / d, fz = (zp.z - bp.z) / d;
          const s = this._orbitSign;
          const ring = Math.max(-2, Math.min(2, 6 - d));
          _aim.set(bp.x - fz * s * 3.2 + fx * ring, 0, bp.z + fx * s * 3.2 + fz * ring);
          this._navigate(dt, _aim, 5.6);
        } else {
          this._navigate(dt, zp, this.speed);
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
