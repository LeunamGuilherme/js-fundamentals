import * as THREE from 'three';
import { createColdWarOperatorMesh } from './bot_operator.js';
import { createAK47Viewmodel, AK47_CONFIG } from './ak47.js';
import { buildXm4, buildFfar, buildM4a1 } from './viewmodel.js';
import { M4A1_CONFIG } from './m4a1.js';
import { createKrig6Viewmodel, KRIG6_CONFIG } from './krig6.js';
import { CHAR_MODS } from './charmods.js';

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
    team: 'sov',
  },
  mw19: {
    opts: {
      name: 'Op_MW19',
      palette: {
        jacket: ['#565b52', '#666b5e', '#40453c'],
        pants: ['#4a4f46', '#5a5f54', '#343832'],
        vest: ['#3c4238', '#4a5044', '#2a2e26'],
        strap: 0x383d33,
        holster: 0x2c312a,
        legStrap: 0x2e332c,
        glove: 0x9c8660,
        balaclava: '#22262c',
        helmet: ['#444a3e', '#545b4c', '#2f342b'],
        boot: 0x191b1d,
      },
      helmet: true,
      gogglesOnHelmet: true,
      goggles: false,
      chestRigMW19: true,
      rolledSleeves: true,
      halfMask: true,
      helmetLight: true,
      goggleLens: 0xdfe6f0,
      usFlag: true,
      wristWatch: true,
      stance: 'tactical',
    },
    gun: 'xm4',
  },
  spetsnaz: {
    opts: {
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
      weapon: 'krig6',
      stance: 'tactical',
    },
    gun: 'krig6',
    team: 'sov',
  },
};
// make(extra): opts do preset + overrides do lab (localStorage labopts_<id>) + extras do chamador
// _parts: edições de peça vindas do lab — { nome: {pos,scl,color,hidden} }
export function applyPartEdits(root, pe) {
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
export function applyCustomParts(root, list) {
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
const AX = 200, ARENA = 36, WALL_H = 4.2;
const MODEL_KEYS = Object.keys(BOT_MODELS);
const teamOf = (key) => BOT_MODELS[key].team || 'cia';
const TEAM_MODELS = (t) => MODEL_KEYS.filter(k => teamOf(k) === t);
const SPAWN_SETS = {
  teste: {
    sov: [[AX - 7, -12], [AX - 3, -12], [AX + 1, -12], [AX + 5, -12]],
    cia: [[AX - 9, 12], [AX - 4, 12], [AX + 4, 12], [AX + 9, 12]],
  },
  lubyanka: {
    sov: [[AX - 8, -20], [AX - 4, -20], [AX, -20], [AX + 4, -20], [AX + 8, -20]],
    cia: [[AX - 10, 19], [AX - 4, 19], [AX + 3, 19], [AX + 10, 19]],
  },
};
const LINEUPS = {
  teste: { sov: ['spetsnaz', 'tak'], cia: ['mw2019', 'bell', 'swat', 'pmc'] },
  lubyanka: { sov: ['spetsnaz', 'tak', 'spetsnaz', 'tak', 'spetsnaz'], cia: ['mw2019', 'bell', 'swat', 'pmc'] },
};

export function createBandidoMode({ scene, map, player, weapons, hud, bot, hurtPlayer, extraTargets, getCurrent, layout = 'teste' }) {
  const roundEl = document.getElementById('round');
  const botwrap = document.getElementById('botwrap');
  const group = new THREE.Group();
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const cols = [];
  const bounds = layout === 'lubyanka'
    ? { minX: AX - 31, maxX: AX + 31, minZ: -27, maxZ: 25 }
    : { minX: AX - ARENA / 2, maxX: AX + ARENA / 2, minZ: -ARENA / 2, maxZ: ARENA / 2 };
  const spts = (t) => SPAWN_SETS[layout][t];
  const bots = [];
  let kills = 0, killsSov = 0, killsCia = 0;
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

  const machinePos = layout === 'lubyanka' ? new THREE.Vector3(AX + 6, 0, 22.5) : new THREE.Vector3(AX + 4, 0, 15.0);

  const buildMachine = (mx, mz) => {
    const vmMat = new THREE.MeshStandardMaterial({ color: 0x20262e, roughness: 0.45, metalness: 0.65 });
    box(mx, 0.85, mz, 1.1, 1.7, 0.62, vmMat, true);
    box(mx, 1.78, mz, 1.2, 0.08, 0.72, vmMat, false);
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
    scrMesh.position.set(mx, 1.28, mz - 0.32);
    scrMesh.rotation.y = Math.PI;
    group.add(scrMesh);
    const vmGlow = new THREE.PointLight(0x19d8ff, 0.9, 4);
    vmGlow.position.set(mx, 1.4, mz - 0.8);
    group.add(vmGlow);
  };

  const buildTeste = () => {
    box(AX, -0.1, 0, ARENA + 1, 0.2, ARENA + 1, map.materials.floor, false);
    box(AX, WALL_H / 2, -ARENA / 2, ARENA + 1, WALL_H, 1, map.materials.wall, true);
    box(AX, WALL_H / 2, ARENA / 2, ARENA + 1, WALL_H, 1, map.materials.wall, true);
    box(AX - ARENA / 2, WALL_H / 2, 0, 1, WALL_H, ARENA + 1, map.materials.wall, true);
    box(AX + ARENA / 2, WALL_H / 2, 0, 1, WALL_H, ARENA + 1, map.materials.wall, true);
    buildMachine(AX + 4, 15.0);
  };

  const buildLubyanka = () => {
    const H = 7, WH = WALL_H;
    const marble = new THREE.MeshStandardMaterial({ color: 0xa8a39a, roughness: 0.65 });
    const green = new THREE.MeshStandardMaterial({ color: 0x36584a, roughness: 0.45 });
    const wood = new THREE.MeshStandardMaterial({ color: 0x4a3524, roughness: 0.8 });
    const woodDark = new THREE.MeshStandardMaterial({ color: 0x35251a, roughness: 0.85 });
    const stone = new THREE.MeshStandardMaterial({ color: 0x8f8b84, roughness: 0.7 });
    const glow = new THREE.MeshBasicMaterial({ color: 0xffd9a0 });
    const sky = new THREE.MeshBasicMaterial({ color: 0xdfe9f2 });
    const cv = (w, h, fn) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      fn(c.getContext('2d'));
      const t = new THREE.CanvasTexture(c); return t;
    };
    const bannerTex = cv(128, 192, (g) => {
      g.fillStyle = '#a32020'; g.fillRect(0, 0, 128, 192);
      const star = (cx, cy, r) => {
        g.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
          i ? g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
        }
        g.closePath(); g.fill();
      };
      // estrela no topo
      g.fillStyle = '#d8b23c'; star(64, 30, 11);
      // louros (arcos laterais do medalhão)
      g.strokeStyle = '#d8b23c'; g.lineWidth = 5;
      g.beginPath(); g.arc(64, 88, 46, Math.PI * 0.55, Math.PI * 1.08); g.stroke();
      g.beginPath(); g.arc(64, 88, 46, Math.PI * -0.08, Math.PI * 0.45); g.stroke();
      // medalhão com foice + martelo
      g.fillStyle = '#d8b23c'; g.beginPath(); g.arc(64, 86, 31, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#a32020'; g.beginPath(); g.arc(64, 86, 25, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#d8b23c'; g.lineWidth = 4;
      g.beginPath(); g.arc(59, 90, 16, Math.PI * 1.12, Math.PI * 1.92); g.stroke(); // foice
      g.save(); g.translate(64, 86); g.rotate(-0.7);
      g.fillStyle = '#d8b23c'; g.fillRect(-3, -16, 6, 32); g.fillRect(-12, -19, 24, 8); // martelo
      g.restore();
      star(64, 64, 6);
      // franja inferior
      g.fillStyle = '#d8b23c'; g.fillRect(0, 182, 128, 10);
    });
    const posterTex = cv(128, 160, (g) => {
      g.fillStyle = '#a03428'; g.fillRect(0, 0, 128, 160);
      g.fillStyle = '#7c2018'; g.beginPath(); g.moveTo(30, 150); g.lineTo(64, 30); g.lineTo(98, 150); g.fill();
      g.fillStyle = '#d8b23c'; g.beginPath(); g.arc(64, 34, 12, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#e8dcc8'; g.font = 'bold 26px monospace'; g.textAlign = 'center'; g.fillText('39', 64, 148);
    });
    const carpetTex = cv(128, 128, (g) => {
      g.fillStyle = '#6e2326'; g.fillRect(0, 0, 128, 128);
      g.strokeStyle = '#8a4038'; g.lineWidth = 3;
      for (let i = -128; i < 256; i += 32) {
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke();
        g.beginPath(); g.moveTo(i + 128, 0); g.lineTo(i, 128); g.stroke();
      }
    });
    carpetTex.wrapS = carpetTex.wrapT = THREE.RepeatWrapping;
    const skyTex = cv(256, 256, (g) => {
      const gr = g.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, '#f2f7fb'); gr.addColorStop(1, '#c8d8e4');
      g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
      g.strokeStyle = '#5a5650'; g.lineWidth = 6;
      for (let i = 0; i <= 256; i += 64) {
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke();
        g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke();
      }
    });
    const booksTex = cv(128, 128, (g) => {
      g.fillStyle = '#241a12'; g.fillRect(0, 0, 128, 128);
      const cols = ['#7a4a2a', '#5a3a24', '#8a5a30', '#4a3220', '#6e3a28'];
      for (let y = 4; y < 128; y += 26) {
        let x = 3;
        while (x < 120) { const w = 6 + ((x * 7 + y) % 9); g.fillStyle = cols[(x + y) % 5]; g.fillRect(x, y, w, 20); x += w + 2; }
      }
    });
    const emblemTex = cv(128, 128, (g) => {
      g.strokeStyle = '#c8a24a'; g.lineWidth = 7;
      g.beginPath(); g.arc(64, 64, 46, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#c8a24a'; g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 14 : 34;
        g[i ? 'lineTo' : 'moveTo'](64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
      }
      g.closePath(); g.fill();
    });
    const wl = (cx, cz, w, d, h) => {
      box(cx, 0.85, cz, w, 1.7, d, green, true);
      box(cx, 1.7 + (h - 1.7) / 2, cz, w, h - 1.7, d, marble, false);
    };
    const wm = (cx, cz, w, d, h) => box(cx, h / 2, cz, w, h, d, marble, true);
    const carpet = (x, z, w, d) => {
      const t = carpetTex.clone(); t.needsUpdate = true; t.repeat.set(w / 4, d / 4);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }));
      m.rotation.x = -Math.PI / 2; m.position.set(x, 0.01, z); group.add(m);
    };
    const banner = (x, z, ry, s = 1) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7 * s, 2.9 * s), new THREE.MeshStandardMaterial({ map: bannerTex, side: THREE.DoubleSide, roughness: 0.9 }));
      m.position.set(x, 4.4, z); m.rotation.y = ry; group.add(m);
    };
    const sconce = (x, y, z) => box(x, y, z, 0.18, 0.3, 0.14, glow, false);
    const desk = (x, z) => {
      box(x, 0.78, z, 1.9, 0.12, 0.9, wood, true);
      box(x - 0.7, 0.36, z, 0.5, 0.72, 0.8, woodDark, false);
      box(x + 0.7, 0.36, z, 0.5, 0.72, 0.8, woodDark, false);
    };
    box(AX, -0.1, -1, 62, 0.2, 52, stone, false);
    wl(AX - 13, -14, 6, 1, H); wl(AX + 13, -14, 6, 1, H);
    wl(AX - 12, 14, 8, 1, H); wl(AX + 12, 14, 8, 1, H);
    wl(AX - 16, -12, 1, 4, H); wl(AX - 16, 12, 1, 4, H);
    wl(AX + 16, -12, 1, 4, H); wl(AX + 16, 12, 1, 4, H);
    wm(AX - 30, 0, 1, 20, WH); wm(AX - 23, -10, 14, 1, WH); wm(AX - 23, 10, 14, 1, WH);
    wm(AX + 30, 0, 1, 20, WH); wm(AX + 23, -10, 14, 1, WH); wm(AX + 23, 10, 14, 1, WH);
    wl(AX, -26, 21, 1, WH); wm(AX - 10, -20, 1, 12, WH); wm(AX + 10, -20, 1, 12, WH);
    wm(AX, 24, 29, 1, WH); wm(AX - 14, 19, 1, 10, WH); wm(AX + 14, 19, 1, 10, WH);
    box(AX, H + 0.15, -12, 33, 0.3, 5, marble, false);
    box(AX, H + 0.15, 12, 33, 0.3, 5, marble, false);
    box(AX - 12.5, H + 0.15, 0, 9, 0.3, 19, marble, false);
    box(AX + 12.5, H + 0.15, 0, 9, 0.3, 19, marble, false);
    const sk = new THREE.Mesh(new THREE.PlaneGeometry(16, 20), new THREE.MeshBasicMaterial({ map: skyTex }));
    sk.rotation.x = Math.PI / 2; sk.position.set(AX, 7.02, 0); group.add(sk);
    for (const px of [-8, 8]) for (const pz of [-8, 8]) {
      box(AX + px, 0.85, pz, 1.5, 1.7, 1.5, green, true);
      box(AX + px, 1.7 + 5.3 / 2, pz, 1.4, 5.3, 1.4, marble, false);
      box(AX + px, H - 0.3, pz, 1.8, 0.6, 1.8, marble, false);
      sconce(AX + px - Math.sign(px) * 0.78, 2.1, pz);
    }
    box(AX - 5, WH / 2, -20, 1, WH, 1, marble, true);
    box(AX + 5, WH / 2, -20, 1, WH, 1, marble, true);
    for (const s of [-1, 1]) {
      box(AX + 15.3 * s, 3.55, 0, 1.4, 0.25, 28, marble, false);
      box(AX + 14.6 * s, 4.2, 0, 0.08, 0.1, 28, wood, false);
      for (let z = -13; z <= 13; z += 2.6) box(AX + 14.6 * s, 3.9, z, 0.07, 0.62, 0.07, woodDark, false);
    }
    box(AX, 0.7, 0, 6, 1.4, 9, wood, true);
    box(AX, 1.95, 0, 5, 1.1, 7, woodDark, true);
    for (const [sx, sz, w, ry] of [[-3.05, 0, 9, -Math.PI / 2], [3.05, 0, 9, Math.PI / 2], [0, -4.55, 6, Math.PI], [0, 4.55, 6, 0]]) {
      const sp = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.2), new THREE.MeshStandardMaterial({ map: booksTex }));
      sp.position.set(AX + sx, 0.75, sz); sp.rotation.y = ry; group.add(sp);
    }
    for (const s of [-1, 1]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 2.6, 8), woodDark);
      pole.position.set(AX + 3.8 * s, 1.3, -5.4); group.add(pole);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.1), new THREE.MeshStandardMaterial({ map: bannerTex, side: THREE.DoubleSide }));
      fl.position.set(AX + 3.8 * s + 0.42, 2.0, -5.4); group.add(fl);
    }
    for (const [dx, dz] of [[-4.5, 6.5], [4.5, 6.5], [-4.5, 9.5], [4.5, 9.5], [-4.5, 12.5], [4.5, 12.5]]) desk(AX + dx, dz);
    box(AX - 4, 1.1, -24.6, 3, 2.2, 0.45, wood, true);
    box(AX + 4, 1.1, -24.6, 3, 2.2, 0.45, wood, true);
    for (const s of [-1, 1]) {
      const sp = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.0), new THREE.MeshStandardMaterial({ map: booksTex }));
      sp.position.set(AX + 4 * s, 1.1, -24.35); group.add(sp);
    }
    for (const [vx, vz] of [[-13.5, -13], [13.5, -13], [-13.5, 13], [13.5, 13]]) {
      const v = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 1.5, 10), woodDark);
      v.position.set(AX + vx, 0.75, vz); group.add(v);
    }
    const chand = (x, z) => {
      const g = new THREE.Group();
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 6), woodDark);
      chain.position.y = -0.8; g.add(chain);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.09, 8, 20), woodDark);
      ring.rotation.x = Math.PI / 2; ring.position.y = -1.6; g.add(ring);
      for (let i = 0; i < 8; i++) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), glow);
        const a = i / 8 * Math.PI * 2;
        b.position.set(Math.cos(a) * 0.85, -1.5, Math.sin(a) * 0.85); g.add(b);
      }
      g.position.set(x, 6.9, z); group.add(g);
    };
    chand(AX, -5); chand(AX, 5);
    for (const s of [-1, 1]) for (const z of [-10, -4, 4, 10]) banner(AX + 14.6 * s, z, s * -Math.PI / 2);
    banner(AX, -13.4, 0, 1.4);
    const poster = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 3.8), new THREE.MeshStandardMaterial({ map: posterTex, roughness: 0.9 }));
    poster.position.set(AX, 2.6, -25.45); group.add(poster);
    for (const s of [-1, 1]) {
      for (const x of [-12, 12]) {
        const e = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: emblemTex, transparent: true }));
        e.position.set(AX + x, 4.9, s * 13.45); e.rotation.y = s > 0 ? Math.PI : 0; group.add(e);
      }
      for (const wx of [-6.5, 6.5]) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.4), sky);
        win.position.set(AX + wx, 2.7, -25.45); group.add(win);
      }
      for (const wx of [-12, 12]) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.2), sky);
        win.position.set(AX + wx, 4.8, s * 13.45); win.rotation.y = s > 0 ? Math.PI : 0; group.add(win);
      }
    }
    sconce(AX - 8, 2.0, 23.4); sconce(AX + 8, 2.0, 23.4);
    sconce(AX - 6, 2.0, -25.4); sconce(AX + 6, 2.0, -25.4);
    carpet(AX, 9, 16, 10); carpet(AX, -7, 16, 10);
    carpet(AX, 19, 20, 8); carpet(AX, -20, 12, 6);
    group.add(new THREE.HemisphereLight(0xd8e2ea, 0x403830, 0.9));
    buildMachine(AX + 6, 22.5);
  };

  const buildArena = () => {
    if (layout === 'lubyanka') buildLubyanka(); else buildTeste();
    scene.add(group);
  };

  const updateHud = () => {
    if (roundEl) roundEl.textContent = `SOV ${killsSov} × ${killsCia} CIA`;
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
    } else if (gun === 'krig6') {
      op.setWeaponMesh(createKrig6Viewmodel('estrela'), {
        grip: KRIG6_CONFIG.rightHandOffset,
        guard: KRIG6_CONFIG.leftHandOffset,
        muzzle: -0.62,
        mountPos: new THREE.Vector3(0.01, 0.345, 0.24),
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

  const spawnBandido = (key, x, z) => {
    const def = BOT_MODELS[key];
    const op = def.make();
    mountGun(op, def.gun);
    const b = {
      key, op, root: op.root, hp: 100, maxHp: 100, dead: false, respawnT: 0,
      modelIdx: MODEL_KEYS.indexOf(key), team: def.team || 'cia',
    };
    b.hitProxy = {
      root: b.root,
      hit: (dmg, isHead) => {
        b.hp -= isHead ? dmg * 2 : dmg;
        return b.hp <= 0 ? 'kill' : 'hit';
      },
    };
    b.root.traverse(o => { o.userData.zombie = b.hitProxy; });
    b.root.position.set(x, 0, z);
    scene.add(b.root);
    extraTargets.push(b.root);
    bots.push(b);
  };

  const farthestSpawn = (team) => {
    const pts = spts(team);
    let best = pts[0], bd = -1;
    for (const p of pts) {
      let d = Math.hypot(player.pos.x - p[0], player.pos.z - p[1]);
      for (const o of bots) if (!o.dead) d = Math.min(d, Math.hypot(o.root.position.x - p[0], o.root.position.z - p[1]) * 0.5);
      if (d > bd) { bd = d; best = p; }
    }
    return best;
  };

  const respawnBot = (b) => {
    scene.remove(b.root);
    const pool = TEAM_MODELS(b.team);
    b.key = pool[Math.floor(Math.random() * pool.length)];
    b.modelIdx = MODEL_KEYS.indexOf(b.key);
    b.op = BOT_MODELS[b.key].make();
    mountGun(b.op, BOT_MODELS[b.key].gun);
    b.root = b.op.root;
    b.hitProxy.root = b.root;
    b.root.traverse(o => { o.userData.zombie = b.hitProxy; });
    const p = farthestSpawn(b.team);
    b.root.position.set(p[0], 0, p[1]);
    b.hp = b.maxHp;
    b.dead = false;
    scene.add(b.root);
    extraTargets.push(b.root);
  };

  const killBot = (b) => {
    const i = extraTargets.indexOf(b.root);
    if (i >= 0) extraTargets.splice(i, 1);
    b.op.state = 'DOWNED';
    b.op.setWeaponMesh(null);
    b.dead = true;
    b.respawnT = 1.8;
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
      player.pos.set(AX, 1.68, layout === 'lubyanka' ? 21 : 12);
      player.vel.set(0, 0, 0);
      player.yaw = 0; player.pitch = 0;
      if (bot) bot.root.visible = false;
      if (botwrap) botwrap.style.display = 'none';
      if (roundEl) roundEl.style.display = '';
      const cp = spts('cia'), sp = spts('sov'), lu = LINEUPS[layout];
      lu.cia.forEach((k, i) => spawnBandido(k, ...cp[i]));
      lu.sov.forEach((k, i) => spawnBandido(k, ...sp[i]));
      updateHud();
      hud.announce(layout === 'lubyanka' ? 'LUBYANKA — SOV × CIA' : 'ÁREA DE TESTE', 2000);
    },
    update(dt) {
      for (const b of bots) {
        if (b.dead) {
          b.op.updateAnimation(dt, 0);
          b.respawnT -= dt;
          if (b.respawnT <= 0) respawnBot(b);
          continue;
        }
        if (b.hp <= 0) {
          kills++;
          if (b.team === 'sov') killsSov++; else killsCia++;
          hud.announce(`${b.key.toUpperCase()} (${b.team.toUpperCase()}) ABATIDO`, 1000);
          killBot(b);
          updateHud();
          continue;
        }
        b.op.updateAnimation(dt, 0);
      }
    },
    reset() {
      kills = killsSov = killsCia = 0;
      updateHud();
    },
    dispose() {
      for (const b of bots) { killBot(b); scene.remove(b.root); }
      bots.length = 0;
      for (const c of cols) { const i = map.colliders.indexOf(c); if (i >= 0) map.colliders.splice(i, 1); }
      scene.remove(group);
      for (const o of hidden) o.visible = true;
      hidden.length = 0;
      map.playBounds = null;
      if (bot) bot.root.visible = true;
      if (botwrap) botwrap.style.display = '';
      if (roundEl) roundEl.style.display = '';
    },
    get kills() { return kills; },
    get bell() { return bell(); },
    get bots() { return bots; },
    get _st() { return bots.map(b => ({ key: b.key, hp: b.hp, dead: b.dead, respawnT: b.respawnT })); },
  };
}
