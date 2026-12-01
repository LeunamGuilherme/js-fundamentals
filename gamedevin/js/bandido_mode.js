import * as THREE from 'three';
import { createColdWarOperatorMesh } from './bot_operator.js';
import { createAK47Viewmodel, AK47_CONFIG } from './ak47.js';
import { CHAR_MODS } from './charmods.js';
import { buildXm4, buildFfar, buildM4a1 } from './viewmodel.js';
import { M4A1_CONFIG } from './m4a1.js';

// overrides vindo do lab (chars.html "APLICAR NO JOGO" grava aqui)
const labOpt = (k) => { try { return JSON.parse(localStorage.getItem(k) || '{}'); } catch { return {}; } };

export const BOT_MODELS = {
  mw2019: {
    opts: {
      name: 'Operador1_MW2019',
      palette: {
        jacket: ['#46523c', '#56644a', '#2e3627'],
        pants: ['#6e5d47', '#826e55', '#4d4131'],
        vest: ['#7a6850', '#8f7b5f', '#574937'],
        strap: 0x4f4332,
        holster: 0x5e4f3c,
        legStrap: 0x463b2c,
        boot: 0x4a3e30,
        glove: 0x3b352c,
        balaclava: '#262924',
      },
      helmet: true,
      helmetStyle: 'fast_tan',
      goggles: false,
      gogglesOnHelmet: true,
      shemagh: true,
      rolledSleeves: true,
      groinPad: true,
      chestRigMW19: true,
      weapon: 'm4a1',
      stance: 'tactical',
    },
    gun: 'm4a1',
  },
  bell: { opts: { name: 'Bell', palette: { glove: 0xc49473 } }, gun: 'ak47' },
  swat: {
    opts: {
      name: 'SWAT',
      palette: {
        jacket: ['#364356', '#46566e', '#222a36'],
        pants: ['#28303d', '#343e4e', '#181d25'],
        vest: ['#252a33', '#353c48', '#15181e'],
        strap: 0x181c24,
        glove: 0x1b2028,
        balaclava: '#1f252e',
      },
      helmet: true,
      goggles: false,
      rolledSleeves: true,
      groinPad: true,
      shellHolder: true,
      weapon: 'ffar',
      stance: 'tactical',
    },
    gun: 'ffar',
  },
  pmc: {
    opts: {
      name: 'PMC',
      palette: {
        jacket: ['#3c424a', '#4c535d', '#25292e'],
        pants: ['#23272c', '#2f343b', '#14171a'],
        vest: ['#55613e', '#67754b', '#3b442b'],
        strap: 0x3b432b,
        holster: 0x4e5838,
        legStrap: 0x454f31,
        glove: 0x191c20,
        balaclava: '#1d2024',
      },
      cap: true,
      shades: true,
      goggles: false,
      rolledSleeves: true,
      chestMolle: true,
      weapon: 'ak47',
      stance: 'tactical',
    },
    gun: 'ak47',
  },
  tak: {
    opts: {
      name: 'TAK_TOCHNA',
      palette: {
        jacket: ['#4b503a', '#5a6149', '#343a28'],
        pants: ['#4b503a', '#5a6149', '#343a28'],
        vest: ['#5b6347', '#6b7357', '#414a33'],
        strap: 0x4f4231,
        holster: 0x4a3b2a,
        legStrap: 0x4a3b2a,
        boot: 0x17181a,
        glove: 0x2a2d24,
        balaclava: '#2f352a',
        helmet: ['#3e4a33', '#4c5a3e', '#2b3324'],
        mask: 0x1f2224,
      },
      gasMask: true,
      epaulettes: true,
      yStraps: true,
      goggles: false,
      weapon: 'ak47',
      stance: 'tactical',
    },
    gun: 'ak47',
  },
};
// make(extra): opts do preset + overrides do lab (localStorage labopts_<id>) + extras do chamador
// _parts: edições de peça vindas do lab — { nome: {pos,scl,color,hidden} }
function applyPartEdits(root, pe) {
  root.traverse((n) => {
    const e = n.name && pe[n.name];
    if (!e) return;
    if (e.pos) n.position.set(e.pos[0], e.pos[1], e.pos[2]);
    if (e.scl) n.scale.set(e.scl[0], e.scl[1], e.scl[2]);
    if (e.color !== undefined && n.material && n.material.color) {
      if (!n.userData._ownMat) { n.material = n.material.clone(); n.userData._ownMat = true; }
      n.material.color.setHex(e.color);
    }
    if (e.hidden !== undefined) n.visible = !e.hidden;
  });
}
// _custom: peças soltas criadas no lab — { id,type,parent,pos,rot,scl,color }
const CUSTOM_GEOS = {
  box: () => new THREE.BoxGeometry(1, 1, 1),
  sphere: () => new THREE.SphereGeometry(0.5, 16, 12),
  cyl: () => new THREE.CylinderGeometry(0.5, 0.5, 1, 14),
  cone: () => new THREE.ConeGeometry(0.5, 1, 14),
  capsule: () => new THREE.CapsuleGeometry(0.5, 0.6, 4, 12),
  torus: () => new THREE.TorusGeometry(0.5, 0.12, 10, 20),
};
function applyCustomParts(root, list) {
  for (const c of list) {
    const parent = (c.parent && root.getObjectByName(c.parent)) || root;
    const m = new THREE.Mesh(
      (CUSTOM_GEOS[c.type] || CUSTOM_GEOS.box)(),
      new THREE.MeshStandardMaterial({ color: c.color !== undefined ? c.color : 0x888888, roughness: 0.75 })
    );
    m.name = 'CX_' + c.id;
    m.position.fromArray(c.pos || [0, 0, 0]);
    if (c.rot) m.rotation.set(c.rot[0], c.rot[1], c.rot[2]);
    if (c.scl) m.scale.set(c.scl[0], c.scl[1], c.scl[2]);
    else m.scale.setScalar(c.size || 0.05);
    parent.add(m);
  }
}
for (const [k, m] of Object.entries(BOT_MODELS)) {
  m.make = (extra) => {
    const merged = { ...m.opts, ...(CHAR_MODS[k] || {}), ...labOpt('labopts_' + k), ...(extra || {}) };
    const op = createColdWarOperatorMesh(merged);
    if (merged._parts) applyPartEdits(op.root, merged._parts);
    if (merged._custom) applyCustomParts(op.root, merged._custom);
    return op;
  };
}
const AX = 200, ARENA = 46, WALL_H = 4.5, BLD_H = 3.8;
const FROZEN = location.search.includes('freeze'); // ?freeze para bots parados
const MODEL_KEYS = Object.keys(BOT_MODELS);
// portões por onde as hordas entram (vielas N + E/W, como no Resistance)
const SPAWN_POINTS = [
  [AX + 0.5, -21.3], [AX - 7, -21.3], [AX + 8, -21.3],
  [AX + 21.4, 1], [AX - 21.4, 1],
];

export function createBandidoMode({ scene, map, player, weapons, hud, bot, hurtPlayer, extraTargets, getCurrent }) {
  const roundEl = document.getElementById('round');
  const botwrap = document.getElementById('botwrap');
  const group = new THREE.Group();
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const cols = [];
  const bounds = { minX: AX - 22.4, maxX: AX + 22.4, minZ: -22.4, maxZ: 22.4 };
  const bots = [];
  let kills = 0, wave = 0, wavePool = 0, betweenT = 0, spawnT = 0, pending = false, shots = 0, hits = 0;
  const hidden = [];

  const box = (x, y, z, w, h, d, mat, collide) => {
    const m = new THREE.Mesh(unitBox, mat);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    group.add(m);
    if (collide) {
      const c = { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 };
      cols.push(c);
      map.colliders.push(c);
    }
    return m;
  };

  const machinePos = new THREE.Vector3(AX + 6, 0, 18.5);

  const buildArena = () => {
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x1c1f22, roughness: 0.95 });
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x101316, roughness: 0.92 });
    const propMat = new THREE.MeshStandardMaterial({ color: 0x0d0f11, roughness: 0.8, metalness: 0.2 });
    const H = ARENA / 2;

    // chão + perímetro com portões (N centro, E/W no meio)
    box(AX, -0.1, 0, ARENA + 1, 0.2, ARENA + 1, floorMat, false);
    box(AX - 12.5, WALL_H / 2, -H, 21, WALL_H, 1, wallMat, true);
    box(AX + 12.5, WALL_H / 2, -H, 21, WALL_H, 1, wallMat, true);
    box(AX, WALL_H / 2, H, ARENA + 1, WALL_H, 1, wallMat, true);
    box(AX - H, WALL_H / 2, -12, 1, WALL_H, 22, wallMat, true);
    box(AX - H, WALL_H / 2, 13, 1, WALL_H, 20, wallMat, true);
    box(AX + H, WALL_H / 2, -12, 1, WALL_H, 22, wallMat, true);
    box(AX + H, WALL_H / 2, 13, 1, WALL_H, 20, wallMat, true);

    // === Resistance digitalizado (quarteirões pretos, sem textura) ===
    // fileira norte encostada na parede: 4 massas com vielas de entrada
    box(AX - 15, BLD_H / 2, -17.5, 13, BLD_H, 9, wallMat, true);   // NO
    box(AX - 3.25, BLD_H / 2, -18, 4.5, BLD_H, 8, wallMat, true);  // N-centro oeste
    box(AX + 4.25, BLD_H / 2, -18, 4.5, BLD_H, 8, wallMat, true);  // N-centro leste
    box(AX + 15.5, BLD_H / 2, -17.5, 12, BLD_H, 9, wallMat, true); // NE
    // → vielas: x -8.5..-5.5 · x -1..+2 (portão N) · x +6.5..+9.5
    // → rua E-W norte: z -13..-5

    // prédio entrável W: porta pra praça (leste)
    box(AX - 19, BLD_H / 2, 1, 0.5, BLD_H, 12, wallMat, true);
    box(AX - 11, BLD_H / 2, -2.25, 0.5, BLD_H, 5.5, wallMat, true);
    box(AX - 11, BLD_H / 2, 4.75, 0.5, BLD_H, 4.5, wallMat, true);
    box(AX - 15, BLD_H / 2, -5, 8, BLD_H, 0.5, wallMat, true);
    box(AX - 15, BLD_H / 2, 7, 8, BLD_H, 0.5, wallMat, true);

    // prédio entrável E: porta pra praça (oeste)
    box(AX + 19, BLD_H / 2, 1, 0.5, BLD_H, 12, wallMat, true);
    box(AX + 11, BLD_H / 2, -2.25, 0.5, BLD_H, 5.5, wallMat, true);
    box(AX + 11, BLD_H / 2, 4.75, 0.5, BLD_H, 4.5, wallMat, true);
    box(AX + 15, BLD_H / 2, -5, 8, BLD_H, 0.5, wallMat, true);
    box(AX + 15, BLD_H / 2, 7, 8, BLD_H, 0.5, wallMat, true);

    // quarteirões grandes do sul (praça sul entre eles + rua na base)
    box(AX - 14.5, BLD_H / 2, 15.5, 11, BLD_H, 9, wallMat, true);  // SO
    box(AX + 14.5, BLD_H / 2, 15.5, 11, BLD_H, 9, wallMat, true);  // SE

    // cover: monumento na praça central + carros/caixas espalhados nas ruas
    box(AX, 1.3, 0.5, 1.6, 2.6, 1.6, propMat, true);
    box(AX - 4.5, 0.58, -3.5, 1.9, 1.15, 4.4, propMat, true);
    box(AX + 5, 0.58, 3, 1.9, 1.15, 4.4, propMat, true);
    box(AX - 2, 0.58, 8.5, 4.4, 1.15, 1.9, propMat, true);
    box(AX + 3.5, 0.58, -8.5, 4.4, 1.15, 1.9, propMat, true);
    box(AX - 6, 0.58, 13.5, 1.9, 1.15, 4.4, propMat, true);

    const vmMat = new THREE.MeshStandardMaterial({ color: 0x20262e, roughness: 0.45, metalness: 0.65 });
    box(AX + 6, 0.85, 18.5, 1.1, 1.7, 0.62, vmMat, true);
    box(AX + 6, 1.78, 18.5, 1.2, 0.08, 0.72, vmMat, false);
    const scr = document.createElement('canvas');
    scr.width = 256; scr.height = 160;
    const sx = scr.getContext('2d');
    sx.fillStyle = '#04141c'; sx.fillRect(0, 0, 256, 160);
    sx.strokeStyle = '#19d8ff'; sx.lineWidth = 6; sx.strokeRect(6, 6, 244, 148);
    sx.fillStyle = '#19d8ff'; sx.font = 'bold 44px monospace'; sx.textAlign = 'center';
    sx.fillText('ARSENAL', 128, 74);
    sx.font = 'bold 20px monospace'; sx.fillText('[F] TROCAR ARMA', 128, 116);
    const scrMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.86, 0.54),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(scr) })
    );
    scrMesh.position.set(AX + 6, 1.28, 18.18);
    scrMesh.rotation.y = Math.PI;
    group.add(scrMesh);
    const vmGlow = new THREE.PointLight(0x19d8ff, 0.9, 4);
    vmGlow.position.set(AX + 6, 1.4, 17.7);
    group.add(vmGlow);

    scene.add(group);
  };

  const updateHud = () => {
    if (!roundEl) return;
    const left = wavePool + bots.filter(b => !b.dead).length;
    roundEl.textContent = betweenT > 0 ? `WAVE ${wave + 1} EM ${Math.ceil(betweenT)}` : `WAVE ${wave} · ${left} INIMIGOS`;
  };

  const mountGun = (op, gun) => {
    const stripVmArms = (g) => { const a = g.getObjectByName('TacticalArms_MW2019'); if (a) g.remove(a); return g; };
    if (gun === 'ffar') {
      const b = buildFfar();
      op.setWeaponMesh(stripVmArms(b.group), {
        grip: b.anchors.rightHandTarget.pos,
        guard: b.anchors.leftHandTarget.pos,
        muzzle: b.muzzleZ,
        mountPos: new THREE.Vector3(0.0, 0.34, 0.30),
      });
    } else if (gun === 'xm4') {
      const b = buildXm4();
      op.setWeaponMesh(stripVmArms(b.group), {
        grip: b.anchors.rightHandTarget.pos,
        guard: b.anchors.leftHandTarget.pos,
        muzzle: b.muzzleZ,
        mountPos: new THREE.Vector3(0.0, 0.345, 0.34),
      });
    } else if (gun === 'm4a1') {
      const b = buildM4a1();
      op.setWeaponMesh(stripVmArms(b.group), {
        grip: M4A1_CONFIG.rightHandOffset,
        guard: M4A1_CONFIG.leftHandOffset,
        muzzle: b.muzzleZ,
        mountPos: new THREE.Vector3(0.0, 0.345, 0.22),
      });
    } else {
      op.setWeaponMesh(createAK47Viewmodel(), {
        grip: AK47_CONFIG.rightHandOffset,
        guard: new THREE.Vector3(-0.030, -0.034, -0.20),
        muzzle: -0.478,
        mountPos: new THREE.Vector3(-0.01, 0.345, 0.35),
      });
    }
  };

  // tracers das hordas: pool de caixas finas aditivas
  const trMat = new THREE.MeshBasicMaterial({ color: 0xffc45e, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const tracers = [];
  const _mv = new THREE.Vector3(), _tv = new THREE.Vector3();
  const fireTracer = (from, to) => {
    let t = tracers.find(t => t.life <= 0);
    if (!t) {
      if (tracers.length >= 14) return;
      t = { mesh: new THREE.Mesh(unitBox, trMat), life: 0 };
      t.mesh.scale.set(0.006, 0.006, 1);
      group.add(t.mesh);
      tracers.push(t);
    }
    t.life = 0.09;
    t.mesh.visible = true;
    _tv.copy(to).sub(from);
    const len = _tv.length();
    t.mesh.position.copy(from).addScaledVector(_tv, 0.5);
    t.mesh.scale.z = len;
    t.mesh.lookAt(to);
  };

  // LOS 2D: segmento bot→player contra as caixas do mapa
  const losClear = (bx, bz, px, pz) => {
    const dx = px - bx, dz = pz - bz;
    for (const c of cols) {
      let t0 = 0, t1 = 1;
      for (const [p0, d0, mn, mx] of [[bx, dx, c.minX, c.maxX], [bz, dz, c.minZ, c.maxZ]]) {
        if (Math.abs(d0) < 1e-6) { if (p0 < mn || p0 > mx) { t0 = 1; break; } continue; }
        let a = (mn - p0) / d0, b2 = (mx - p0) / d0;
        if (a > b2) [a, b2] = [b2, a];
        t0 = Math.max(t0, a); t1 = Math.min(t1, b2);
        if (t0 > t1) break;
      }
      if (t0 <= t1 && t0 < 0.98 && t1 > 0.02) return false;
    }
    return true;
  };

  const aliveCap = () => Math.min(4 + Math.floor(wave * 0.6), 9);
  const waveSize = () => 4 + wave * 2;

  const spawnBandido = () => {
    const key = MODEL_KEYS[Math.floor(Math.random() * MODEL_KEYS.length)];
    const def = BOT_MODELS[key];
    const op = def.make();
    mountGun(op, def.gun);
    const p = SPAWN_POINTS[Math.floor(Math.random() * SPAWN_POINTS.length)];
    const b = {
      key, op, root: op.root,
      hp: 100 + (wave - 1) * 22, maxHp: 100 + (wave - 1) * 22,
      dead: false, deadT: 0,
      spd: Math.min(2.0 + wave * 0.1, 3.2),
      fireT: 1.2 + Math.random() * 2.2, burst: 0, burstT: 0,
      blockT: 0, blockDir: 1, lastX: 0, lastZ: 0,
    };
    b.hitProxy = {
      root: b.root,
      hit: (dmg, isHead) => {
        b.hp -= isHead ? dmg * 2 : dmg;
        return b.hp <= 0 ? 'kill' : 'hit';
      },
    };
    b.root.traverse(o => { o.userData.zombie = b.hitProxy; });
    b.root.position.set(p[0] + (Math.random() - 0.5) * 1.4, 0, p[1] + (Math.random() - 0.5) * 1.4);
    b.lastX = b.root.position.x; b.lastZ = b.root.position.z;
    scene.add(b.root);
    extraTargets.push(b.root);
    bots.push(b);
    wavePool--;
  };

  const removeBot = (b) => {
    const i = extraTargets.indexOf(b.root);
    if (i >= 0) extraTargets.splice(i, 1);
    scene.remove(b.root);
    const j = bots.indexOf(b);
    if (j >= 0) bots.splice(j, 1);
  };

  const killBot = (b) => {
    const i = extraTargets.indexOf(b.root);
    if (i >= 0) extraTargets.splice(i, 1);
    b.op.state = 'DOWNED';
    b.op.setWeaponMesh(null);
    b.dead = true;
    b.deadT = 1.6;
  };

  const bell = () => bots.find(b => b.key === 'bell') || null;

  return {
    machinePos,
    init() {
      buildArena();
      for (const o of scene.children) {
        if (o.isCamera || o.isLight || o === group || !o.visible) continue;
        o.visible = false;
        hidden.push(o);
      }
      map.playBounds = bounds;
      player.pos.set(AX, 1.68, 19);
      player.vel.set(0, 0, 0);
      player.yaw = 0; player.pitch = 0;
      if (bot) bot.root.visible = false;
      if (botwrap) botwrap.style.display = 'none';
      if (roundEl) roundEl.style.display = '';
      wave = 1; wavePool = waveSize(); kills = 0; betweenT = 0; spawnT = 0;
      hud.announce('WAVE 1', 1800);
      updateHud();
    },
    update(dt) {
      if (FROZEN) { updateHud(); return; }
      const alive = bots.filter(b => !b.dead).length;
      if (wavePool > 0 && alive < aliveCap()) {
        spawnT -= dt;
        if (spawnT <= 0) { spawnBandido(); spawnT = 0.5 + Math.random() * 0.7; }
      } else if (wavePool <= 0 && alive === 0) {
        if (!pending) { pending = true; betweenT = 4; }
        betweenT -= dt;
        if (betweenT <= 0) { pending = false; betweenT = 0; wave++; wavePool = waveSize(); hud.announce(`WAVE ${wave}`, 1600); spawnT = 0; }
      }
      for (const b of [...bots]) {
        if (b.dead) {
          b.op.updateAnimation(dt, 0);
          b.deadT -= dt;
          if (b.deadT <= 0) removeBot(b);
          continue;
        }
        if (b.hp <= 0) {
          kills++;
          killBot(b);
          updateHud();
          continue;
        }
        const dx = player.pos.x - b.root.position.x, dz = player.pos.z - b.root.position.z;
        const dist = Math.hypot(dx, dz);
        let mv = 0;
        if (dist > 6.5) {
          let mx = dx / dist, mz = dz / dist;
          if (b.blockT > 0) { const t2 = mx; mx = -mz * b.blockDir; mz = t2 * b.blockDir; b.blockT -= dt; }
          const ox = b.root.position.x, oz = b.root.position.z;
          b.root.position.x += mx * b.spd * dt;
          b.root.position.z += mz * b.spd * dt;
          b.root.position.x = Math.max(bounds.minX + 0.5, Math.min(bounds.maxX - 0.5, b.root.position.x));
          b.root.position.z = Math.max(bounds.minZ + 0.5, Math.min(bounds.maxZ - 0.5, b.root.position.z));
          map.resolveCollisions(b.root.position, 0.42);
          const moved = Math.hypot(b.root.position.x - ox, b.root.position.z - oz);
          if (moved < b.spd * dt * 0.3 && b.blockT <= 0) { b.blockT = 0.6 + Math.random() * 0.5; b.blockDir = Math.random() < 0.5 ? 1 : -1; }
          mv = b.spd;
        }
        b.root.rotation.y = Math.atan2(dx, dz);
        b.fireT -= dt;
        if (b.fireT <= 0 && dist < 26 && losClear(b.root.position.x, b.root.position.z, player.pos.x, player.pos.z)) {
          b.burst = 2 + Math.floor(Math.random() * 3);
          b.burstT = 0;
          b.fireT = 1.6 + Math.random() * 2.2;
        }
        if (b.burst > 0) {
          b.burstT -= dt;
          if (b.burstT <= 0) {
            b.burstT = 0.11;
            b.burst--;
            if (dist < 30) {
              b.op.getMuzzleWorld(_mv);
              _tv.set(player.pos.x + (Math.random() - 0.5) * 0.8, player.pos.y - 0.25 + (Math.random() - 0.5) * 0.55, player.pos.z + (Math.random() - 0.5) * 0.8);
              fireTracer(_mv, _tv);
              shots++;
              const hitCh = Math.max(0.10, Math.min(0.5, 0.62 - dist * 0.022));
              if (Math.random() < hitCh) { hurtPlayer(Math.round(4 + wave * 1.1)); hits++; }
            }
          }
        }
        b.op.updateAnimation(dt, mv);
      }
      for (const t of tracers) { if (t.life > 0) { t.life -= dt; if (t.life <= 0) t.mesh.visible = false; } }
      updateHud();
    },
    reset() {
      kills = 0;
      updateHud();
    },
    dispose() {
      for (const b of [...bots]) { killBot(b); removeBot(b); }
      for (const t of tracers) group.remove(t.mesh);
      tracers.length = 0;
      for (const c of cols) { const i = map.colliders.indexOf(c); if (i >= 0) map.colliders.splice(i, 1); }
      scene.remove(group);
      for (const o of hidden) o.visible = true;
      hidden.length = 0;
      map.playBounds = null;
      wave = 0; wavePool = 0; betweenT = 0;
      if (bot) bot.root.visible = true;
      if (botwrap) botwrap.style.display = '';
      if (roundEl) roundEl.style.display = '';
    },
    get kills() { return kills; },
    get bell() { return bell(); },
    get bots() { return bots; },
    get _st() { return { wave, wavePool, shots, hits, bots: bots.map(b => ({ key: b.key, hp: b.hp, dead: b.dead })) }; },
  };
}
