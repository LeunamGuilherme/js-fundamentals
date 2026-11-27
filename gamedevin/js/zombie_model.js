import * as THREE from 'three';

// ---------------------------------------------------------------- geometrias arredondadas
const G = {
  // elipsoide
  ell(rx, ry, rz) { const g = new THREE.SphereGeometry(1, 20, 14); g.scale(rx, ry, rz); return g; },
  // capsula afilada que PENDE de y=0 (raio r0) ate y=-len (raio r1): bracos, pernas, dedos
  cap(r0, r1, len) {
    const pts = [], n = 6;
    for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (Math.PI / 2) * i / n; pts.push(new THREE.Vector2(r1 * Math.cos(a), -len + r1 * Math.sin(a))); }
    for (let i = 0; i <= n; i++) { const a = (Math.PI / 2) * i / n; pts.push(new THREE.Vector2(r0 * Math.cos(a), r0 * Math.sin(a))); }
    return new THREE.LatheGeometry(pts, 16);
  },
  // caixa com quinas arredondadas
  box(w, h, d, r) {
    const hs = [w / 2, h / 2, d / 2]; r = Math.min(r, hs[0] * 0.95, hs[1] * 0.95, hs[2] * 0.95);
    const b = [0, 0.55, 1];
    const U = hs.map(hh => [-hh + b[0] * r, -hh + b[1] * r, -hh + b[2] * r, hh - b[2] * r, hh - b[1] * r, hh - b[0] * r]);
    const pos = [], nor = [], uv = [], idx = [];
    for (let a = 0; a < 3; a++) for (const sg of [-1, 1]) {
      const bi = (a + 1) % 3, ci = (a + 2) % 3, base = pos.length / 3;
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
        const p = [0, 0, 0]; p[a] = sg * hs[a]; p[bi] = U[bi][i]; p[ci] = U[ci][j];
        const inner = p.map((v, k) => Math.max(-(hs[k] - r), Math.min(hs[k] - r, v)));
        const d2 = p.map((v, k) => v - inner[k]); const L = Math.hypot(d2[0], d2[1], d2[2]) || 1;
        pos.push(inner[0] + d2[0] / L * r, inner[1] + d2[1] / L * r, inner[2] + d2[2] / L * r);
        nor.push(d2[0] / L, d2[1] / L, d2[2] / L); uv.push(i / 5, j / 5);
      }
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
        const k = base + i * 6 + j;
        if (sg > 0) idx.push(k, k + 6, k + 1, k + 1, k + 6, k + 7); else idx.push(k, k + 1, k + 6, k + 1, k + 7, k + 6);
      }
    }
    // a ordem dos indices depende do eixo; corrige a orientacao pelo normal
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    for (let t = 0; t < idx.length; t += 3) {
      const ia = idx[t], ib = idx[t + 1], ic = idx[t + 2];
      const ax = pos[ib * 3] - pos[ia * 3], ay = pos[ib * 3 + 1] - pos[ia * 3 + 1], az = pos[ib * 3 + 2] - pos[ia * 3 + 2];
      const bx = pos[ic * 3] - pos[ia * 3], by = pos[ic * 3 + 1] - pos[ia * 3 + 1], bz = pos[ic * 3 + 2] - pos[ia * 3 + 2];
      const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx;
      const dot = cx * (nor[ia * 3] + nor[ib * 3] + nor[ic * 3]) + cy * (nor[ia * 3 + 1] + nor[ib * 3 + 1] + nor[ic * 3 + 1]) + cz * (nor[ia * 3 + 2] + nor[ib * 3 + 2] + nor[ic * 3 + 2]);
      if (dot < 0) { idx[t + 1] = ic; idx[t + 2] = ib; }
    }
    g.setIndex(idx);
    return g;
  },
  // cone/farrapo: base em y=0, ponta em y=h; flat achata (tecido/carne rasgada)
  cone(r0, r1, h, flat) { const g = new THREE.CylinderGeometry(r1, r0, h, 5, 1); g.translate(0, h / 2, 0); g.scale(1, 1, flat === undefined ? 1 : flat); return g; },
  // casca parcial de elipsoide (camisa com rasgo): usa phi/theta do SphereGeometry
  shell(rx, ry, rz, phiS, phiL, thS, thL) { const g = new THREE.SphereGeometry(1, 28, 16, phiS, phiL, thS, thL); g.scale(rx, ry, rz); return g; },
};

// ---------------------------------------------------------------- texturas procedurais (canvas)
function rng32(seed) { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
function canvasTex(size, draw) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding;
  return t;
}
function blot(x, r, w, h, col, a, n, R) {
  for (let i = 0; i < n; i++) {
    x.fillStyle = col.replace('A', (a * (0.4 + R())).toFixed(3));
    x.beginPath(); x.ellipse(R() * w, R() * h, r * (0.3 + R()), r * (0.3 + R()), R() * 6.28, 0, 6.28); x.fill();
  }
}
function skinTexture(base, seed) {
  return canvasTex(256, (x, S) => {
    const R = rng32(seed);
    x.fillStyle = base; x.fillRect(0, 0, S, S);
    blot(x, 14, S, S, 'rgba(40,60,30,A)', 0.25, 60, R);       // manchas escuras
    blot(x, 10, S, S, 'rgba(150,170,110,A)', 0.18, 40, R);    // palidez
    blot(x, 7, S, S, 'rgba(90,50,90,A)', 0.22, 26, R);        // hematomas
    x.lineWidth = 1.2;
    for (let i = 0; i < 26; i++) {                              // veias
      x.strokeStyle = 'rgba(70,40,80,0.35)'; x.beginPath();
      let px = R() * S, py = R() * S; x.moveTo(px, py);
      for (let k = 0; k < 5; k++) { px += (R() - 0.5) * 40; py += (R() - 0.2) * 30; x.lineTo(px, py); }
      x.stroke();
    }
  });
}
function clothTexture(base, seed, dirt, stain) {
  return canvasTex(256, (x, S) => {
    const R = rng32(seed);
    x.fillStyle = base; x.fillRect(0, 0, S, S);
    x.globalAlpha = 0.07; x.fillStyle = '#000';
    for (let i = 0; i < S; i += 3) x.fillRect(i, 0, 1, S);   // trama
    x.globalAlpha = 1;
    blot(x, 20, S, S, 'rgba(20,14,10,A)', 0.35, 40, R);       // sujeira
    const g = x.createLinearGradient(0, S * 0.55, 0, S); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,6,4,0.45)');
    x.fillStyle = g; x.fillRect(0, 0, S, S);
    blot(x, 16, S, S, stain, 0.55, 14, R);                    // sangue seco
    blot(x, 6, S, S, stain, 0.7, 30, R);
  });
}

// ---------------------------------------------------------------- materiais (compartilhados entre zumbis)
const matCache = {};
function getMaterials(skinHex, seed) {
  const key = skinHex + '|' + seed;
  if (matCache[key]) return matCache[key];
  const std = (color, rough, o) => new THREE.MeshStandardMaterial(Object.assign({ color: new THREE.Color(color), roughness: rough, metalness: 0 }, o || {}));
  const skinTex = skinTexture(skinHex, seed);
  const shirtTex = clothTexture('#5a4634', seed + 1, 0, 'rgba(70,8,8,A)');
  const pantsTex = clothTexture('#2b303b', seed + 2, 0, 'rgba(60,8,8,A)');
  const M = {
    skin: std(skinTex ? '#ffffff' : skinHex, 0.78, { map: skinTex }),
    skinDark: std('#566f40', 0.8),
    shirt: std(shirtTex ? '#ffffff' : '#5a4634', 0.92, { map: shirtTex, side: THREE.DoubleSide }),
    shirtDark: std('#3a2c20', 0.95),
    pants: std(pantsTex ? '#ffffff' : '#2b303b', 0.95, { map: pantsTex, side: THREE.DoubleSide }),
    boot: std('#1b1a1a', 0.7), sole: std('#0e0e0e', 0.9),
    bone: std('#d8d0b4', 0.55), flesh: std('#8a2323', 0.35), cavity: std('#2a0808', 0.4),
    teeth: std('#cdbf93', 0.5), gum: std('#6b1f26', 0.4), tongue: std('#7a3036', 0.4),
    blood: std('#6e0b0b', 0.18, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    bloodDark: std('#3f0505', 0.2),
    socket: std('#1a0d0d', 0.6), eyeWhite: std('#d9d4b8', 0.3), pupil: std('#a00000', 0.3),
    hair: std('#1e1610', 0.9, { side: THREE.DoubleSide }),
    eyeGlow: new THREE.MeshBasicMaterial({ color: 0xff2a18 }),      // olhos brilham mesmo no escuro
  };
  matCache[key] = M;
  return M;
}

// ---------------------------------------------------------------- utilitarios de montagem
function mergeGeos(list) {
  const gs = list.map(g => g.index ? g.toNonIndexed() : g);
  let n = 0; gs.forEach(g => n += g.attributes.position.count);
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), UV = new Float32Array(n * 2);
  let o = 0;
  gs.forEach(g => {
    P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3);
    if (g.attributes.uv) UV.set(g.attributes.uv.array, o * 2);
    o += g.attributes.position.count;
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
  return out;
}

function createZombie(opts) {
  opts = opts || {};
  const seed = opts.seed || 1;
  const M = getMaterials(opts.skin || '#6f8f52', seed);
  const B = {};
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);

  function bone(name, parent, pos) {
    const g = new THREE.Group(); g.name = name; g.position.set(pos[0], pos[1], pos[2]);
    g.userData.pending = [];
    if (parent) parent.add(g);
    B[name] = g; return g;
  }
  // adiciona uma peca a um osso; pecas do mesmo material sao fundidas depois (poucos draw calls)
  function add(boneObj, geo, mat, pos, rot) {
    rot = rot || [0, 0, 0]; pos = pos || [0, 0, 0];
    _e.set(rot[0], rot[1], rot[2], 'XYZ'); _q.setFromEuler(_e); _v.set(pos[0], pos[1], pos[2]);
    _m.compose(_v, _q, _s); geo.applyMatrix4(_m);
    boneObj.userData.pending.push({ geo, mat });
  }
  function finalize() {
    Object.keys(B).forEach(k => {
      const b = B[k], groups = new Map();
      b.userData.pending.forEach(e => { if (!groups.has(e.mat)) groups.set(e.mat, []); groups.get(e.mat).push(e.geo); });
      groups.forEach((geos, mat) => { const m = new THREE.Mesh(mergeGeos(geos), mat); m.name = k + '_' + (mat.name || ''); b.add(m); });
      b.userData.pending = null;
    });
  }

  // ================================================================ MODELO (gerado)

  // ---- esqueleto (frente = +Z, esquerda do zumbi = +X)
  const root = bone('root', null, [0,0,0]);
  const hips = bone('hips', root, [0,0.9,0]);
  const spine = bone('spine', hips, [0,0.02,0]);
  const chest = bone('chest', spine, [0,0.24,0]);
  const neck = bone('neck', chest, [0,0.31,0]);
  const head = bone('head', neck, [0,0.06,0]);
  const jaw = bone('jaw', head, [0,0.07,0]);
  const eyeDangle = bone('eyeDangle', head, [0.043,0.122,0.094]);
  const armL = bone('armL', chest, [0.2,0.25,0]);
  const foreL = bone('foreL', armL, [0,-0.28,0]);
  const armR = bone('armR', chest, [-0.2,0.25,0]);
  const foreR = bone('foreR', armR, [0,-0.28,0]);
  const handR = bone('handR', foreR, [0,-0.27,0]);
  const legL = bone('legL', hips, [0.095,-0.02,0]);
  const shinL = bone('shinL', legL, [0,-0.43,0]);
  const footL = bone('footL', shinL, [0,-0.405,0]);
  const legR = bone('legR', hips, [-0.095,-0.02,0]);
  const shinR = bone('shinR', legR, [0,-0.43,0]);
  const footR = bone('footR', shinR, [0,-0.405,0]);

  // ---- tronco (pele por baixo da camisa rasgada)
  add(hips, G.ell(0.165,0.115,0.115), M.pants, [0,0,0]);
  add(spine, G.ell(0.15,0.15,0.105), M.skin, [0,0.1,0]);
  add(chest, G.ell(0.175,0.17,0.115), M.skin, [0,0.13,0]);
  add(chest, G.ell(0.06,0.05,0.06), M.skin, [0.17,0.25,0]);
  add(chest, G.ell(0.06,0.05,0.06), M.skin, [-0.17,0.25,0]);
  add(neck, G.ell(0.05,0.07,0.05), M.skin, [0,0.035,0]);

  // ---- camisa: casca de elipsoide com abertura rasgada no lado esquerdo
  add(chest, G.shell(0.186,0.18,0.126,3.6757,5.215,0.5341,2.0735), M.shirt, [0,0.13,0]);
  add(spine, G.shell(0.16,0.17,0.115,3.3929,5.7805,0.6912,2.0106), M.shirt, [0,0.09,0]);
  add(spine, G.cone(0.0168,0.002,0.0677,0.35), M.shirt, [0.0637,-0.0638,-0.0174], [-0.1055,0.7153,-2.861]);
  add(spine, G.cone(0.0187,0.002,0.0389,0.35), M.shirt, [0.044,-0.0638,-0.0374], [-2.6848,1.3898,-0.3828]);
  add(spine, G.cone(0.0158,0.002,0.0491,0.35), M.shirt, [0.0284,-0.0638,-0.0445], [-2.5712,0.811,-0.2504]);
  add(spine, G.cone(0.0132,0.002,0.0636,0.35), M.shirt, [-0.009,-0.0638,-0.0485], [-2.8203,-0.2595,0.0423]);
  add(spine, G.cone(0.0179,0.002,0.0871,0.35), M.shirt, [-0.03,-0.0638,-0.044], [-2.7434,-0.8885,0.1915]);
  add(spine, G.cone(0.0167,0.002,0.0388,0.35), M.shirt, [-0.0513,-0.0638,-0.0322], [-0.9516,-1.2899,1.9404]);
  add(spine, G.cone(0.0158,0.002,0.0369,0.35), M.shirt, [-0.0614,-0.0638,-0.0211], [-0.2469,-0.8494,2.6059]);
  add(spine, G.cone(0.0194,0.002,0.0877,0.35), M.shirt, [-0.068,-0.0638,0.0033], [0.0225,0.1311,2.8027]);
  add(spine, G.cone(0.0195,0.002,0.0831,0.35), M.shirt, [-0.0639,-0.0638,0.0169], [0.1115,0.6928,2.8348]);
  add(spine, G.cone(0.0137,0.002,0.0408,0.35), M.shirt, [-0.043,-0.0638,0.038], [2.6186,1.3421,0.4187]);
  add(spine, G.cone(0.0144,0.002,0.0612,0.35), M.shirt, [-0.0182,-0.0638,0.0472], [2.7954,0.5282,0.0945]);
  add(spine, G.cone(0.0167,0.002,0.0582,0.35), M.shirt, [-0.0018,-0.0638,0.0489], [2.9221,0.0535,0.0059]);
  add(spine, G.cone(0.0194,0.002,0.0893,0.35), M.shirt, [0.0254,-0.0638,0.0454], [2.7271,-0.739,-0.1625]);
  add(spine, G.cone(0.0133,0.002,0.0945,0.35), M.shirt, [0.0512,-0.0638,0.0323], [0.9368,-1.308,-1.9748]);
  add(spine, G.cone(0.0166,0.002,0.0929,0.35), M.shirt, [0.0644,-0.0638,0.016], [0.1568,-0.6358,-2.6728]);
  add(chest, G.cone(0.012,0.002,0.0586,0.35), M.shirt, [0.1021,0.2687,-0.0409], [1.1796,-0.8423,-1.1796]);
  add(chest, G.cone(0.012,0.002,0.0384,0.35), M.shirt, [0.1352,0.2264,-0.0542], [1.1796,-0.8423,-1.1796]);
  add(chest, G.cone(0.012,0.002,0.0633,0.35), M.shirt, [0.1551,0.1748,-0.0621], [1.1796,-0.8423,-1.1796]);
  add(chest, G.cone(0.012,0.002,0.0529,0.35), M.shirt, [0.1598,0.1187,-0.064], [1.1796,-0.8423,-1.1796]);
  add(chest, G.cone(0.012,0.002,0.0414,0.35), M.shirt, [0.1489,0.0637,-0.0596], [1.1796,-0.8423,-1.1796]);
  add(chest, G.cone(0.012,0.002,0.0325,0.35), M.shirt, [0.1234,0.0153,-0.0494], [1.1796,-0.8423,-1.1796]);
  add(chest, G.cone(0.012,0.002,0.0642,0.35), M.shirt, [0.1021,0.2687,0.0409], [-1.1796,0.8423,-1.1796]);
  add(chest, G.cone(0.012,0.002,0.0696,0.35), M.shirt, [0.1352,0.2264,0.0542], [-1.1796,0.8423,-1.1796]);
  add(chest, G.cone(0.012,0.002,0.0335,0.35), M.shirt, [0.1551,0.1748,0.0621], [-1.1796,0.8423,-1.1796]);
  add(chest, G.cone(0.012,0.002,0.062,0.35), M.shirt, [0.1598,0.1187,0.064], [-1.1796,0.8423,-1.1796]);
  add(chest, G.cone(0.012,0.002,0.0464,0.35), M.shirt, [0.1489,0.0637,0.0596], [-1.1796,0.8423,-1.1796]);
  add(chest, G.cone(0.012,0.002,0.036,0.35), M.shirt, [0.1234,0.0153,0.0494], [-1.1796,0.8423,-1.1796]);

  // ---- ferida grande no flanco esquerdo: costelas expostas
  add(chest, G.ell(0.0915,0.007,0.0788), M.flesh, [0.167,0.1,0.0201], [0.1002,-0.0992,-1.5608]);
  add(chest, G.ell(0.0615,0.01,0.0525), M.cavity, [0.169,0.1,0.0203], [0.1002,-0.0992,-1.5608]);
  add(chest, G.ell(0.0207,0.0065,0.0176), M.flesh, [0.1695,0.0129,0.0149], [0.1372,-0.0987,-1.5572]);
  add(chest, G.ell(0.0138,0.0065,0.014), M.flesh, [0.1639,0.0256,0.071], [0.8024,-0.0694,-1.4992]);
  add(chest, G.ell(0.0216,0.0065,0.0113), M.flesh, [0.1608,0.0762,0.1022], [1.4897,-0.0081,-1.4715]);
  add(chest, G.ell(0.0184,0.0065,0.0148), M.flesh, [0.1613,0.1161,0.0973], [1.9735,0.0392,-1.4791]);
  add(chest, G.ell(0.016,0.0065,0.0174), M.flesh, [0.163,0.1504,0.0803], [2.4644,0.0778,-1.5084]);
  add(chest, G.ell(0.0207,0.0065,0.0115), M.flesh, [0.1688,0.1776,0.0218], [-2.9613,0.0981,-1.5886]);
  add(chest, G.ell(0.0135,0.0065,0.017), M.flesh, [0.1731,0.1652,-0.0207], [-2.3759,0.072,-1.6398]);
  add(chest, G.ell(0.0223,0.0065,0.017), M.flesh, [0.1758,0.1377,-0.0483], [-1.871,0.0296,-1.666]);
  add(chest, G.ell(0.0184,0.0065,0.0156), M.flesh, [0.1779,0.0863,-0.0691], [-1.2218,-0.0342,-1.6644]);
  add(chest, G.ell(0.0197,0.0065,0.0177), M.flesh, [0.1755,0.038,-0.0453], [-0.6196,-0.0812,-1.6286]);
  add(chest, G.cone(0.0165,0.003,0.0431,0.35), M.flesh, [0.1744,0.0433,-0.0341], [-2.2594,0.5245,-0.2521]);
  add(chest, G.cone(0.0165,0.003,0.0406,0.35), M.flesh, [0.1625,0.1444,0.085], [0.9755,-0.0352,-0.0664]);
  add(chest, G.cap(0.0075,0.0055,0.12), M.bone, [0.176,0.05,0.075], [1.5708,0,0]);
  add(chest, G.cap(0.0075,0.0055,0.08), M.bone, [0.176,0.05,-0.04], [-1.5708,0,0]);
  add(chest, G.cap(0.0075,0.0055,0.12), M.bone, [0.176,0.085,0.075], [1.5708,0,0]);
  add(chest, G.cap(0.0075,0.0055,0.08), M.bone, [0.176,0.085,-0.04], [-1.5708,0,0]);
  add(chest, G.cap(0.0075,0.0055,0.12), M.bone, [0.176,0.12,0.075], [1.5708,0,0]);
  add(chest, G.cap(0.0075,0.0055,0.08), M.bone, [0.176,0.12,-0.04], [-1.5708,0,0]);
  add(chest, G.cap(0.0075,0.0055,0.12), M.bone, [0.176,0.155,0.075], [1.5708,0,0]);
  add(chest, G.cap(0.0075,0.0055,0.08), M.bone, [0.176,0.155,-0.04], [-1.5708,0,0]);
  add(chest, G.cap(0.0045,0.0029,0.09), M.blood, [0.172,0.035,0.02]);
  add(chest, G.ell(0.0056,0.0067,0.0056), M.blood, [0.172,-0.0577,0.02]);
  add(chest, G.cap(0.0035,0.0023,0.05), M.blood, [0.17,0.045,0.05]);
  add(chest, G.ell(0.0044,0.0053,0.0044), M.blood, [0.17,-0.0071,0.05]);

  // ---- cabeca
  add(head, G.ell(0.098,0.115,0.108), M.skin, [0,0.115,0.01]);
  add(head, G.ell(0.082,0.016,0.036), M.skinDark, [0,0.158,0.083]);
  add(head, G.ell(0.03,0.02,0.03), M.skin, [0.062,0.085,0.08]);
  add(head, G.ell(0.03,0.02,0.03), M.skin, [-0.062,0.085,0.08]);
  add(head, G.cone(0.018,0.007,0.036), M.skin, [0,0.095,0.098], [1.5708,0,0]);
  add(head, G.ell(0.01,0.01,0.008), M.cavity, [0.008,0.088,0.131]);
  add(head, G.ell(0.011,0.03,0.02), M.skin, [-0.097,0.115,0.004]);
  add(head, G.ell(0.0342,0.007,0.0294), M.flesh, [0.095,0.115,0.004], [0,0,-1.5708]);
  add(head, G.ell(0.023,0.01,0.0196), M.cavity, [0.097,0.115,0.004], [0,0,-1.5708]);
  add(head, G.ell(0.0055,0.0065,0.0059), M.flesh, [0.097,0.0812,0.0012], [-0.082,0,-1.5708]);
  add(head, G.ell(0.0084,0.0065,0.0045), M.flesh, [0.097,0.0891,0.0183], [0.5039,0,-1.5708]);
  add(head, G.ell(0.0066,0.0065,0.0053), M.flesh, [0.097,0.1067,0.0337], [1.2992,0,-1.5708]);
  add(head, G.ell(0.0053,0.0065,0.0046), M.flesh, [0.097,0.1223,0.0363], [1.7926,0,-1.5708]);
  add(head, G.ell(0.0064,0.0065,0.0064), M.flesh, [0.097,0.1362,0.0247], [2.3693,0,-1.5708]);
  add(head, G.ell(0.0059,0.0065,0.0067), M.flesh, [0.097,0.1437,0.005], [3.1053,0,-1.5708]);
  add(head, G.ell(0.0063,0.0065,0.0058), M.flesh, [0.097,0.143,-0.0112], [-2.6443,0,-1.5708]);
  add(head, G.ell(0.0067,0.0065,0.0057), M.flesh, [0.097,0.1264,-0.0262], [-1.9334,0,-1.5708]);
  add(head, G.ell(0.0055,0.0065,0.0041), M.flesh, [0.097,0.1017,-0.0246], [-1.1362,0,-1.5708]);
  add(head, G.ell(0.0057,0.0065,0.0066), M.flesh, [0.097,0.0877,-0.0107], [-0.4945,0,-1.5708]);
  add(head, G.cone(0.0062,0.003,0.0191,0.35), M.flesh, [0.097,0.1409,-0.01], [-0.4905,0.0374,-0.149]);
  add(head, G.cone(0.0062,0.003,0.016,0.35), M.flesh, [0.097,0.0934,-0.016], [-2.3352,0.3713,-0.1599]);

  // ---- olhos: direito brilha vermelho, esquerdo pendurado
  add(head, G.ell(0.03,0.026,0.014), M.socket, [-0.043,0.13,0.088]);
  add(head, G.ell(0.017,0.017,0.013), M.eyeGlow, [-0.043,0.13,0.097]);
  add(head, G.ell(0.03,0.026,0.014), M.socket, [0.043,0.13,0.088]);
  add(eyeDangle, G.cap(0.0035,0.0028,0.07), M.flesh, [0,0,0]);
  add(eyeDangle, G.ell(0.016,0.016,0.016), M.eyeWhite, [0,-0.075,0.004]);
  add(eyeDangle, G.ell(0.0065,0.0065,0.004), M.pupil, [0,-0.075,0.019]);

  // ---- boca aberta com dentes, lingua e gengiva
  add(head, G.ell(0.05,0.028,0.022), M.cavity, [0,0.048,0.092]);
  add(head, G.ell(0.052,0.012,0.018), M.skin, [0,0.072,0.1]);
  add(head, G.box(0.0095,0.0132,0.0065,0.0016), M.teeth, [-0.0333,0.064,0.0888], [0,0,0.08]);
  add(head, G.box(0.0095,0.0132,0.0065,0.0016), M.teeth, [-0.0238,0.064,0.0937], [0,0,-0.08]);
  add(head, G.box(0.0095,0.0132,0.0065,0.0016), M.teeth, [-0.0047,0.064,0.0993], [0,0,0.08]);
  add(head, G.box(0.0095,0.0132,0.0065,0.0016), M.teeth, [0.0047,0.064,0.1], [0,0,-0.08]);
  add(head, G.box(0.0095,0.0132,0.0065,0.0016), M.teeth, [0.0142,0.064,0.0993]);
  add(head, G.box(0.0095,0.0132,0.0065,0.0016), M.teeth, [0.0238,0.064,0.0972], [0,0,0.08]);
  add(head, G.box(0.0095,0.0077,0.0065,0.0016), M.teeth, [0.0333,0.0615,0.0937], [0,0,-0.08]);
  add(jaw, G.ell(0.064,0.04,0.07), M.skin, [0,-0.045,0.05]);
  add(jaw, G.ell(0.045,0.01,0.014), M.skin, [0,-0.01,0.112]);
  add(jaw, G.ell(0.026,0.009,0.032), M.tongue, [0,-0.012,0.068]);
  add(jaw, G.box(0.0095,0.0125,0.0065,0.0016), M.teeth, [-0.0322,0,0.0948], [0,0,-0.06]);
  add(jaw, G.box(0.0095,0.0125,0.0065,0.0016), M.teeth, [-0.023,0,0.0997], [0,0,0.06]);
  add(jaw, G.box(0.0095,0.0125,0.0065,0.0016), M.teeth, [-0.0138,0,0.1032]);
  add(jaw, G.box(0.0095,0.0125,0.0065,0.0016), M.teeth, [-0.0046,0,0.1053], [0,0,-0.06]);
  add(jaw, G.box(0.0095,0.0125,0.0065,0.0016), M.teeth, [0.0046,0,0.106], [0,0,0.06]);
  add(jaw, G.box(0.0095,0.0125,0.0065,0.0016), M.teeth, [0.023,0,0.1032], [0,0,-0.06]);
  add(jaw, G.box(0.0095,0.0125,0.0065,0.0016), M.teeth, [0.0322,0,0.0997], [0,0,0.06]);
  add(jaw, G.cap(0.0048,0.0031,0.095), M.blood, [-0.012,-0.012,0.114]);
  add(jaw, G.ell(0.006,0.0072,0.006), M.blood, [-0.012,-0.1099,0.114]);
  add(jaw, G.cap(0.004,0.0026,0.055), M.blood, [0.022,-0.01,0.112]);
  add(jaw, G.ell(0.005,0.006,0.005), M.blood, [0.022,-0.0674,0.112]);
  add(jaw, G.cap(0.0035,0.0023,0.04), M.blood, [0,-0.075,0.095]);
  add(jaw, G.ell(0.0044,0.0053,0.0044), M.blood, [0,-0.1171,0.095]);

  // ---- bochecha esquerda rasgada: ossos e dentes aparecendo
  add(head, G.ell(0.0439,0.007,0.0378), M.flesh, [0.0825,0.0594,0.0401], [0.2882,-0.4048,-1.9106]);
  add(head, G.ell(0.0295,0.01,0.0252), M.cavity, [0.0842,0.0586,0.0407], [0.2882,-0.4048,-1.9106]);
  add(head, G.ell(0.0105,0.0065,0.0067), M.flesh, [0.0721,0.0237,0.0242], [0.2736,-0.4,-1.9163]);
  add(head, G.ell(0.0073,0.0065,0.0069), M.flesh, [0.0647,0.0239,0.0489], [0.9846,-0.5222,-1.5883]);
  add(head, G.ell(0.0069,0.0065,0.0061), M.flesh, [0.0647,0.038,0.072], [1.7238,-0.4136,-1.2419]);
  add(head, G.ell(0.0095,0.0065,0.0052), M.flesh, [0.0703,0.0547,0.0805], [2.1761,-0.2278,-1.0964]);
  add(head, G.ell(0.0093,0.0065,0.0073), M.flesh, [0.0881,0.0868,0.0738], [2.9652,0.2077,-1.0879]);
  add(head, G.ell(0.0088,0.0065,0.0053), M.flesh, [0.0938,0.0888,0.0581], [-2.9572,0.3687,-1.1918]);
  add(head, G.ell(0.0066,0.0065,0.0067), M.flesh, [0.1018,0.0919,0.0365], [-2.2667,0.5179,-1.4987]);
  add(head, G.ell(0.0087,0.0065,0.0073), M.flesh, [0.1044,0.0812,0.0106], [-1.4769,0.4313,-1.8755]);
  add(head, G.ell(0.0085,0.0065,0.006), M.flesh, [0.0958,0.0578,0.0011], [-0.8548,0.1705,-2.0671]);
  add(head, G.ell(0.0101,0.0065,0.0076), M.flesh, [0.0803,0.0301,0.0075], [-0.1722,-0.2099,-2.0529]);
  add(head, G.cone(0.0079,0.003,0.0201,0.35), M.flesh, [0.0752,0.0626,0.0772], [1.5176,0.103,0.1086]);
  add(head, G.cone(0.0079,0.003,0.0186,0.35), M.flesh, [0.0726,0.057,0.0766], [1.6433,0.1935,0.18]);
  add(head, G.box(0.007,0.012,0.005,0.0012), M.teeth, [0.0856,0.0569,0.0279], [0,1.2,0.1]);
  add(head, G.box(0.007,0.012,0.005,0.0012), M.teeth, [0.0856,0.0589,0.0399], [0,1.2,0.1]);
  add(head, G.box(0.007,0.012,0.005,0.0012), M.teeth, [0.0856,0.0609,0.0519], [0,1.2,0.1]);
  add(head, G.cap(0.0045,0.004,0.05), M.bone, [0.0866,0.0719,0.0679], [1.5708,0,0]);

  // ---- couro cabeludo arrancado: cranio exposto
  add(head, G.ell(0.0415,0.007,0.0357), M.flesh, [0.0235,0.2184,0.0522], [0.4161,-0.0588,-0.2766]);
  add(head, G.ell(0.0279,0.01,0.0238), M.bone, [0.0241,0.2201,0.053], [0.4161,-0.0588,-0.2766]);
  add(head, G.ell(0.0089,0.0065,0.0076), M.flesh, [0.0617,0.2106,0.0481], [0.3962,-0.1283,-0.2785]);
  add(head, G.ell(0.0067,0.0065,0.0055), M.flesh, [0.0525,0.2044,0.0678], [0.5714,0.4537,-0.3082]);
  add(head, G.ell(0.0083,0.0065,0.0055), M.flesh, [0.0302,0.2041,0.0835], [1.1465,1.1622,-0.7564]);
  add(head, G.ell(0.0095,0.0065,0.0068), M.flesh, [0.013,0.2081,0.0864], [2.6217,1.2362,-2.1622]);
  add(head, G.ell(0.0067,0.0065,0.0077), M.flesh, [-0.0022,0.217,0.0775], [-3.0013,0.7941,-2.742]);
  add(head, G.ell(0.0095,0.0065,0.0073), M.flesh, [-0.014,0.2325,0.0519], [-2.7001,-0.0306,-2.8653]);
  add(head, G.ell(0.0072,0.0065,0.0076), M.flesh, [-0.002,0.2391,0.0295], [-2.4821,-0.6704,-2.7862]);
  add(head, G.ell(0.0084,0.0065,0.0062), M.flesh, [0.0144,0.2387,0.0193], [-2.1087,-1.1057,-2.4882]);
  add(head, G.ell(0.0074,0.0065,0.0052), M.flesh, [0.0358,0.2318,0.0197], [-0.4689,-1.2241,-0.9314]);
  add(head, G.ell(0.0101,0.0065,0.0071), M.flesh, [0.0583,0.2189,0.0324], [0.2509,-0.5682,-0.3294]);
  add(head, G.cone(0.0075,0.003,0.0234,0.35), M.flesh, [-0.0076,0.2341,0.0441], [-0.1893,-0.1032,0.9968]);
  add(head, G.cone(0.0075,0.003,0.0228,0.35), M.flesh, [0.0452,0.2029,0.076], [1.2241,-0.7342,-1.0023]);
  add(head, G.ell(0.0197,0.0018,0.0114), M.blood, [0.0556,0.1984,0.0573], [0.6928,0.3111,-0.6063]);
  add(head, G.ell(0.0201,0.0018,0.0116), M.blood, [0.0614,0.1978,0.0511], [3.1187,0.6443,-2.3958]);
  add(head, G.ell(0.0135,0.0018,0.0177), M.blood, [0.043,0.2085,0.0572], [0.41,-0.1135,-0.5776]);
  add(head, G.ell(0.0275,0.0018,0.0171), M.blood, [0.0407,0.2231,0.0334], [0.8282,0.4819,-0.6589]);
  add(head, G.ell(0.0192,0.0018,0.0077), M.blood, [0.0102,0.1568,0.1136], [-1.831,0.3021,-2.9153]);
  add(head, G.ell(0.0181,0.0018,0.0081), M.blood, [0.0255,0.1422,0.1133], [1.4225,0.1959,-0.2202]);
  add(head, G.ell(0.0185,0.0018,0.0116), M.blood, [0.0128,0.1362,0.1176], [-1.8301,0.2982,-2.9156]);
  add(head, G.ell(0.018,0.0018,0.0108), M.blood, [0.0293,0.1519,0.1112], [-1.8574,0.4072,-2.9061]);
  add(head, G.ell(0.011,0.0018,0.0124), M.blood, [-0.0455,0.0926,0.1083], [-1.8206,-0.4843,2.284]);
  add(head, G.ell(0.0123,0.0018,0.0111), M.blood, [-0.0712,0.1033,0.0875], [-0.6292,0.6196,2.1766]);
  add(head, G.ell(0.011,0.0018,0.0134), M.blood, [-0.0753,0.1043,0.0844], [0.1889,0.8368,1.6117]);
  add(head, G.ell(0.0143,0.0018,0.0077), M.blood, [-0.0577,0.0853,0.0964], [-0.6212,0.624,2.1719]);
  add(jaw, G.ell(0.022,0.0018,0.0089), M.blood, [0.0291,-0.0445,0.1182], [-1.7016,1.1454,-2.6243]);
  add(jaw, G.ell(0.0118,0.0018,0.0134), M.blood, [-0.0054,-0.0597,0.1207], [-1.9082,1.2524,-2.4315]);
  add(jaw, G.ell(0.0204,0.0018,0.0159), M.blood, [0.0235,-0.0537,0.1168], [-1.6592,1.1119,-2.6627]);
  add(jaw, G.ell(0.0189,0.0018,0.0111), M.blood, [0.0084,-0.0708,0.1143], [1.9326,0.0697,-0.206]);
  add(head, G.ell(0.034,0.007,0.0238), M.hair, [-0.0192,0.2156,0.06], [0.4993,0.0576,0.225]);
  add(head, G.cone(0.004,0.0008,0.035), M.hair, [-0.025,0.2148,0.0595], [0.332,0.0373,0.2218]);
  add(head, G.cone(0.004,0.0008,0.045), M.hair, [-0.019,0.2148,0.0635], [0.3363,0.0263,0.1544]);
  add(head, G.cone(0.004,0.0008,0.055), M.hair, [-0.013,0.2148,0.0675], [0.3391,0.0146,0.0855]);
  add(head, G.ell(0.03,0.007,0.021), M.hair, [-0.0643,0.1982,0.0375], [0.2529,0.1056,0.7883]);
  add(head, G.cone(0.004,0.0008,0.035), M.hair, [-0.0696,0.1975,0.0373], [0.1743,0.0536,0.5958]);
  add(head, G.cone(0.004,0.0008,0.045), M.hair, [-0.0636,0.1975,0.0413], [0.181,0.0498,0.5356]);
  add(head, G.cone(0.004,0.0008,0.055), M.hair, [-0.0576,0.1975,0.0453], [0.1876,0.0451,0.4709]);
  add(head, G.ell(0.036,0.007,0.0252), M.hair, [0.0512,0.1897,-0.0515], [-0.6103,0.2001,-0.6169]);
  add(head, G.cone(0.004,0.0008,0.035), M.hair, [0.0446,0.1891,-0.0509], [-0.4402,0.0819,-0.3622]);
  add(head, G.cone(0.004,0.0008,0.045), M.hair, [0.0506,0.1891,-0.0469], [-0.4274,0.0951,-0.4318]);
  add(head, G.cone(0.004,0.0008,0.055), M.hair, [0.0566,0.1891,-0.0429], [-0.4135,0.1065,-0.4975]);
  add(head, G.ell(0.034,0.007,0.0238), M.hair, [-0.0052,0.1654,-0.088], [-1.1421,-0.0377,0.0586]);
  add(head, G.cone(0.004,0.0008,0.035), M.hair, [-0.0112,0.165,-0.0871], [-0.7769,-0.0502,0.1226]);
  add(head, G.cone(0.004,0.0008,0.045), M.hair, [-0.0052,0.165,-0.0831], [-0.7823,-0.0187,0.0454]);
  add(head, G.cone(0.004,0.0008,0.055), M.hair, [0.0008,0.165,-0.0791], [-0.7827,0.0133,-0.0322]);
  add(head, G.ell(0.032,0.007,0.0224), M.hair, [-0.061,0.1805,-0.0499], [-0.587,-0.2375,0.752]);
  add(head, G.cone(0.004,0.0008,0.035), M.hair, [-0.0663,0.1799,-0.0494], [-0.4032,-0.1241,0.5905]);
  add(head, G.cone(0.004,0.0008,0.045), M.hair, [-0.0603,0.1799,-0.0454], [-0.4196,-0.1146,0.5265]);
  add(head, G.cone(0.004,0.0008,0.055), M.hair, [-0.0543,0.1799,-0.0414], [-0.4354,-0.1029,0.4577]);
  add(head, G.ell(0.026,0.007,0.0182), M.hair, [0.0507,0.2126,-0.009], [-0.1784,0.0562,-0.6093]);
  add(head, G.cone(0.004,0.0008,0.035), M.hair, [0.0441,0.2118,-0.0089], [-0.1273,0.0222,-0.3447]);
  add(head, G.cone(0.004,0.0008,0.045), M.hair, [0.0501,0.2118,-0.0049], [-0.124,0.0259,-0.4105]);
  add(head, G.cone(0.004,0.0008,0.055), M.hair, [0.0561,0.2118,-0.0009], [-0.1204,0.029,-0.4728]);

  // ---- braco direito (com manga rasgada) e mao em garra
  add(armR, G.cap(0.056,0.046,0.28), M.skin, [0,0,0]);
  add(armR, G.cap(0.063,0.058,0.2), M.shirt, [0,0,0]);
  add(armR, G.cone(0.016,0.002,0.0306,0.35), M.shirt, [0.058,-0.2,0], [0,0,-0.25]);
  add(armR, G.cone(0.016,0.002,0.0356,0.35), M.shirt, [0.029,-0.2,0.0502], [0.2165,0,-0.125]);
  add(armR, G.cone(0.016,0.002,0.0496,0.35), M.shirt, [-0.029,-0.2,0.0502], [0.2165,0,0.125]);
  add(armR, G.cone(0.016,0.002,0.0642,0.35), M.shirt, [-0.058,-0.2,0], [0,0,0.25]);
  add(armR, G.cone(0.016,0.002,0.0369,0.35), M.shirt, [-0.029,-0.2,-0.0502], [-0.2165,0,0.125]);
  add(armR, G.cone(0.016,0.002,0.0356,0.35), M.shirt, [0.029,-0.2,-0.0502], [-0.2165,0,-0.125]);
  add(foreR, G.cap(0.046,0.036,0.27), M.skin, [0,0,0]);
  add(foreR, G.ell(0.05,0.05,0.05), M.skin, [0,0,0]);
  add(foreR, G.ell(0.0236,0.0018,0.0138), M.blood, [0.0433,-0.1117,0.0205], [1.7372,0.106,-1.0088]);
  add(foreR, G.ell(0.0211,0.0018,0.0138), M.blood, [0.0433,-0.1292,0.021], [2.673,0.5202,-1.3243]);
  add(foreR, G.ell(0.0172,0.0018,0.0096), M.blood, [0.0357,-0.1444,0.0335], [3.0033,0.5664,-1.4963]);
  add(foreR, G.ell(0.0201,0.0018,0.0142), M.blood, [0.0505,-0.1304,0.011], [1.1134,-0.2763,-1.0647]);
  add(armR, G.ell(0.0158,0.0018,0.0171), M.blood, [0.009,-0.0804,0.0662], [-3.0442,1.1691,-1.6605]);
  add(armR, G.ell(0.0188,0.0018,0.0093), M.blood, [0.0493,-0.0886,0.0495], [-2.7597,1.1433,-1.9211]);
  add(armR, G.ell(0.0155,0.0018,0.0161), M.blood, [0.0341,-0.0783,0.0563], [1.6852,0.2637,-0.4152]);
  add(armR, G.ell(0.0246,0.0018,0.0091), M.blood, [0.012,-0.0987,0.0659], [2.5445,1.0982,-1.0265]);
  add(foreR, G.ell(0.0342,0.007,0.0294), M.flesh, [0,-0.15,0.043], [1.5708,0,0]);
  add(foreR, G.ell(0.023,0.01,0.0196), M.cavity, [0,-0.15,0.045], [1.5708,0,0]);
  add(foreR, G.ell(0.0075,0.0065,0.0044), M.flesh, [0.0278,-0.1539,0.045], [1.5708,0.1396,0]);
  add(foreR, G.ell(0.008,0.0065,0.0058), M.flesh, [0.0201,-0.1696,0.045], [1.5708,0.7742,0]);
  add(foreR, G.ell(0.0058,0.0065,0.0049), M.flesh, [0.007,-0.1834,0.045], [1.5708,1.3638,0]);
  add(foreR, G.ell(0.0059,0.0065,0.0046), M.flesh, [-0.0109,-0.1776,0.045], [-1.5708,1.1942,-3.1416]);
  add(foreR, G.ell(0.0077,0.0065,0.0045), M.flesh, [-0.029,-0.1666,0.045], [-1.5708,0.521,-3.1416]);
  add(foreR, G.ell(0.0058,0.0065,0.0052), M.flesh, [-0.0309,-0.146,0.045], [-1.5708,-0.1275,-3.1416]);
  add(foreR, G.ell(0.0069,0.0065,0.0049), M.flesh, [-0.0234,-0.1338,0.045], [-1.5708,-0.6043,-3.1416]);
  add(foreR, G.ell(0.0072,0.0065,0.0051), M.flesh, [-0.0098,-0.1177,0.045], [-1.5708,-1.2775,-3.1416]);
  add(foreR, G.ell(0.0067,0.0065,0.0066), M.flesh, [0.014,-0.1189,0.045], [1.5708,-1.1476,0]);
  add(foreR, G.ell(0.0056,0.0065,0.0065), M.flesh, [0.0207,-0.1299,0.045], [1.5708,-0.7727,0]);
  add(foreR, G.cone(0.0062,0.003,0.019,0.35), M.flesh, [-0.0107,-0.1226,0.045], [0.1489,0.0279,0.3698]);
  add(foreR, G.cone(0.0062,0.003,0.0175,0.35), M.flesh, [-0.0067,-0.1786,0.045], [0.3493,1.1225,2.5943]);
  add(handR, G.box(0.088,0.095,0.032,0.012), M.skin, [0,-0.055,0]);
  add(handR, G.cap(0.0099,0.0081,0.04), M.skin, [-0.032,-0.1,0], [0.35,0,0]);
  add(handR, G.cap(0.0081,0.0067,0.03), M.skin, [-0.032,-0.1376,-0.0137], [0.9,0,0]);
  add(handR, G.cap(0.0067,0.0055,0.024), M.skin, [-0.032,-0.1562,-0.0372], [1.4,0,0]);
  add(handR, G.cap(0.0103,0.0084,0.04), M.skin, [-0.011,-0.1,0], [0.35,0,0]);
  add(handR, G.cap(0.0084,0.0069,0.03), M.skin, [-0.011,-0.1376,-0.0137], [0.9,0,0]);
  add(handR, G.cap(0.0069,0.0057,0.024), M.skin, [-0.011,-0.1562,-0.0372], [1.4,0,0]);
  add(handR, G.cap(0.0103,0.0084,0.04), M.skin, [0.011,-0.1,0], [0.35,0,0]);
  add(handR, G.cap(0.0084,0.0069,0.03), M.skin, [0.011,-0.1376,-0.0137], [0.9,0,0]);
  add(handR, G.cap(0.0069,0.0057,0.024), M.skin, [0.011,-0.1562,-0.0372], [1.4,0,0]);
  add(handR, G.cap(0.0099,0.0081,0.04), M.skin, [0.032,-0.1,0], [0.35,0,0]);
  add(handR, G.cap(0.0081,0.0067,0.03), M.skin, [0.032,-0.1376,-0.0137], [0.9,0,0]);
  add(handR, G.cap(0.0067,0.0055,0.024), M.skin, [0.032,-0.1562,-0.0372], [1.4,0,0]);
  add(handR, G.cap(0.0125,0.0095,0.038), M.skin, [0.045,-0.035,0], [0.5,0,0.7]);
  add(handR, G.ell(0.0156,0.0018,0.0131), M.blood, [0.0078,-0.0408,0.0175], [1.5708,0.1211,0]);
  add(handR, G.ell(0.0102,0.0018,0.011), M.blood, [-0.0019,-0.0549,0.0178], [-1.5708,0.6505,-3.1416]);
  add(handR, G.ell(0.0191,0.0018,0.011), M.blood, [0.0141,-0.0569,0.0181], [1.5708,1.1698,0]);
  add(handR, G.ell(0.0145,0.0018,0.008), M.blood, [0.014,-0.0678,0.0184], [1.5708,0.5535,0]);

  // ---- braco esquerdo: antebraco arrancado, osso exposto
  add(armL, G.cap(0.056,0.046,0.28), M.skin, [0,0,0]);
  add(armL, G.cap(0.063,0.058,0.11), M.shirt, [0,0,0]);
  add(armL, G.cone(0.017,0.002,0.0539,0.35), M.shirt, [0.059,-0.11,0], [0,0,-0.3]);
  add(armL, G.cone(0.017,0.002,0.0855,0.35), M.shirt, [0.0295,-0.11,0.0511], [0.2598,0,-0.15]);
  add(armL, G.cone(0.017,0.002,0.0488,0.35), M.shirt, [-0.0295,-0.11,0.0511], [0.2598,0,0.15]);
  add(armL, G.cone(0.017,0.002,0.0844,0.35), M.shirt, [-0.059,-0.11,0], [0,0,0.3]);
  add(armL, G.cone(0.017,0.002,0.0797,0.35), M.shirt, [-0.0295,-0.11,-0.0511], [-0.2598,0,0.15]);
  add(armL, G.cone(0.017,0.002,0.0482,0.35), M.shirt, [0.0295,-0.11,-0.0511], [-0.2598,0,-0.15]);
  add(foreL, G.ell(0.05,0.05,0.05), M.skin, [0,0,0]);
  add(foreL, G.cap(0.046,0.04,0.1), M.skin, [0,0,0]);
  add(foreL, G.ell(0.043,0.014,0.043), M.flesh, [0,-0.153,0]);
  add(foreL, G.cap(0.0115,0.0095,0.085), M.bone, [0.006,-0.14,0.006]);
  add(foreL, G.cap(0.0075,0.006,0.06), M.bone, [-0.018,-0.14,-0.006]);
  add(foreL, G.cone(0.011,0.002,0.0437,0.35), M.flesh, [0.0392,-0.15,0.0079], [0.0695,0,-0.343]);
  add(foreL, G.cone(0.011,0.002,0.0407,0.35), M.flesh, [0.0221,-0.15,0.0333], [0.2917,0,-0.1934]);
  add(foreL, G.cone(0.011,0.002,0.0394,0.35), M.flesh, [-0.0079,-0.15,0.0392], [0.343,0,0.0695]);
  add(foreL, G.cone(0.011,0.002,0.0599,0.35), M.flesh, [-0.0333,-0.15,0.0221], [0.1934,0,0.2917]);
  add(foreL, G.cone(0.011,0.002,0.0283,0.35), M.flesh, [-0.0392,-0.15,-0.0079], [-0.0695,0,0.343]);
  add(foreL, G.cone(0.011,0.002,0.0257,0.35), M.flesh, [-0.0221,-0.15,-0.0333], [-0.2917,0,0.1934]);
  add(foreL, G.cone(0.011,0.002,0.0579,0.35), M.flesh, [0.0079,-0.15,-0.0392], [-0.343,0,-0.0695]);
  add(foreL, G.cone(0.011,0.002,0.0391,0.35), M.flesh, [0.0333,-0.15,-0.0221], [-0.1934,0,-0.2917]);
  add(foreL, G.cap(0.005,0.0033,0.12), M.blood, [0.012,-0.16,0.012]);
  add(foreL, G.ell(0.0063,0.0075,0.0063), M.blood, [0.012,-0.283,0.012]);
  add(foreL, G.cap(0.0042,0.0027,0.07), M.blood, [-0.02,-0.16,0]);
  add(foreL, G.ell(0.0052,0.0063,0.0052), M.blood, [-0.02,-0.2325,0]);
  add(foreL, G.ell(0.0151,0.0018,0.0115), M.blood, [0.026,-0.0641,0.0414], [1.931,0.3298,-0.8606]);
  add(foreL, G.ell(0.0149,0.0018,0.0147), M.blood, [0.0373,-0.0191,0.0302], [1.0195,-0.4706,-0.9354]);
  add(foreL, G.ell(0.0186,0.0018,0.0166), M.blood, [0.0422,-0.0527,0.0255], [-2.2389,0.5416,-2.1495]);
  add(foreL, G.ell(0.0218,0.0018,0.0102), M.blood, [0.0158,-0.0466,0.0532], [1.7332,0.1558,-0.8127]);
  add(armL, G.ell(0.0193,0.0018,0.0108), M.blood, [-0.0581,-0.0845,0.0328], [-0.1159,0.7674,1.6515]);
  add(armL, G.ell(0.0189,0.0018,0.0189), M.blood, [-0.0628,-0.0939,0.0284], [0.9011,0.5425,0.993]);
  add(armL, G.ell(0.0269,0.0018,0.0188), M.blood, [-0.0534,-0.0811,0.0385], [0.8231,0.5836,1.0346]);
  add(armL, G.ell(0.015,0.0018,0.0148), M.blood, [-0.0316,-0.0946,0.0613], [0.1499,0.7652,1.4666]);

  // ---- pernas: direita completa (calca + bota), esquerda rasgada e pe descalco
  add(hips, G.ell(0.172,0.12,0.12), M.pants, [0,0,0]);
  add(legR, G.cap(0.091,0.068,0.43), M.pants, [0,0,0]);
  add(shinR, G.ell(0.07,0.07,0.07), M.pants, [0,0,0]);
  add(shinR, G.cap(0.068,0.054,0.405), M.pants, [0,0,0]);
  add(footR, G.cap(0.052,0.05,0.07), M.boot, [0,0.01,0]);
  add(footR, G.box(0.095,0.075,0.255,0.028), M.boot, [0,-0.012,0.055]);
  add(footR, G.box(0.099,0.02,0.262,0.01), M.sole, [0,-0.037,0.055]);
  add(legR, G.ell(0.0347,0.0018,0.0162), M.blood, [0.0342,-0.1774,0.0863], [1.718,0.4427,-0.3332]);
  add(legR, G.ell(0.0378,0.0018,0.0239), M.blood, [0.0567,-0.202,0.0796], [2.7091,1.2424,-1.1588]);
  add(legR, G.ell(0.0251,0.0018,0.0279), M.blood, [0.034,-0.2084,0.0869], [2.672,1.2369,-1.1238]);
  add(legR, G.ell(0.0181,0.0018,0.0166), M.blood, [0.0515,-0.2336,0.0818], [1.977,0.9066,-0.5]);
  add(legR, G.ell(0.0198,0.0018,0.0194), M.blood, [-0.07,-0.3248,0.0419], [-2.4185,-0.4487,1.9364]);
  add(legR, G.ell(0.0274,0.0018,0.0135), M.blood, [-0.0705,-0.2732,0.0417], [-0.7934,0.4232,1.9661]);
  add(legR, G.ell(0.013,0.0018,0.0133), M.blood, [-0.0684,-0.31,0.0455], [-0.0054,0.5708,1.5737]);
  add(legR, G.ell(0.016,0.0018,0.012), M.blood, [-0.0831,-0.3092,0.0231], [0.6146,0.4831,1.254]);
  add(shinR, G.ell(0.0232,0.0018,0.0193), M.blood, [0.049,-0.2092,0.041], [2.7453,0.9327,-1.2466]);
  add(shinR, G.ell(0.0254,0.0018,0.0094), M.blood, [0.0375,-0.216,0.0492], [2.3315,0.7893,-0.93]);
  add(shinR, G.ell(0.0164,0.0018,0.0172), M.blood, [0.0462,-0.2242,0.0436], [1.5323,-0.0562,-0.6011]);
  add(shinR, G.ell(0.0159,0.0018,0.0105), M.blood, [0.0319,-0.1936,0.0538], [1.5322,-0.0564,-0.6011]);
  add(legL, G.cap(0.091,0.068,0.43), M.pants, [0,0,0]);
  add(shinL, G.ell(0.07,0.07,0.07), M.pants, [0,0,0]);
  add(shinL, G.cap(0.06,0.042,0.405), M.skin, [0,0,0]);
  add(shinL, G.cap(0.07,0.064,0.16), M.pants, [0,0,0]);
  add(shinL, G.cone(0.016,0.002,0.0419,0.35), M.pants, [0.066,-0.165,0], [0,0,-0.35]);
  add(shinL, G.cone(0.016,0.002,0.0498,0.35), M.pants, [0.0412,-0.165,0.0516], [0.2736,0,-0.2182]);
  add(shinL, G.cone(0.016,0.002,0.0519,0.35), M.pants, [-0.0147,-0.165,0.0643], [0.3412,0,0.0779]);
  add(shinL, G.cone(0.016,0.002,0.0873,0.35), M.pants, [-0.0595,-0.165,0.0286], [0.1519,0,0.3153]);
  add(shinL, G.cone(0.016,0.002,0.0426,0.35), M.pants, [-0.0595,-0.165,-0.0286], [-0.1519,0,0.3153]);
  add(shinL, G.cone(0.016,0.002,0.043,0.35), M.pants, [-0.0147,-0.165,-0.0643], [-0.3412,0,0.0779]);
  add(shinL, G.cone(0.016,0.002,0.0651,0.35), M.pants, [0.0412,-0.165,-0.0516], [-0.2736,0,-0.2182]);
  add(shinL, G.ell(0.0415,0.007,0.0357), M.flesh, [0,-0.25,0.051], [1.5708,0,0]);
  add(shinL, G.ell(0.0279,0.01,0.0238), M.cavity, [0,-0.25,0.053], [1.5708,0,0]);
  add(shinL, G.ell(0.01,0.0065,0.0057), M.flesh, [0.04,-0.2503,0.053], [1.5708,0.0066,0]);
  add(shinL, G.ell(0.0088,0.0065,0.0051), M.flesh, [0.0298,-0.2755,0.053], [1.5708,0.7082,0]);
  add(shinL, G.ell(0.0092,0.0065,0.0056), M.flesh, [0.0162,-0.2831,0.053], [1.5708,1.1147,0]);
  add(shinL, G.ell(0.0096,0.0065,0.008), M.flesh, [-0.0113,-0.2846,0.053], [-1.5708,1.2562,-3.1416]);
  add(shinL, G.ell(0.0064,0.0065,0.0075), M.flesh, [-0.0328,-0.2754,0.053], [-1.5708,0.6578,-3.1416]);
  add(shinL, G.ell(0.009,0.0065,0.0067), M.flesh, [-0.0349,-0.2461,0.053], [-1.5708,-0.1126,-3.1416]);
  add(shinL, G.ell(0.0083,0.0065,0.0078), M.flesh, [-0.0257,-0.2254,0.053], [-1.5708,-0.7649,-3.1416]);
  add(shinL, G.ell(0.0065,0.0065,0.008), M.flesh, [-0.0098,-0.215,0.053], [-1.5708,-1.2983,-3.1416]);
  add(shinL, G.ell(0.0067,0.0065,0.0075), M.flesh, [0.0125,-0.2105,0.053], [1.5708,-1.2644,0]);
  add(shinL, G.ell(0.0062,0.0065,0.006), M.flesh, [0.0352,-0.2292,0.053], [1.5708,-0.5343,0]);
  add(shinL, G.cone(0.0075,0.003,0.0234,0.35), M.flesh, [0.0338,-0.2614,0.053], [0.1521,-0.2045,-1.8643]);
  add(shinL, G.cone(0.0075,0.003,0.0252,0.35), M.flesh, [-0.0218,-0.2783,0.053], [0.1636,0.4254,2.4161]);
  add(shinL, G.cap(0.0095,0.008,0.07), M.bone, [0.004,-0.235,0.056], [0.2,0,0.1]);
  add(shinL, G.ell(0.0342,0.007,0.0294), M.flesh, [0,-0.22,-0.056], [-1.5708,0,0]);
  add(shinL, G.ell(0.023,0.01,0.0196), M.cavity, [0,-0.22,-0.058], [-1.5708,0,0]);
  add(shinL, G.ell(0.0062,0.0065,0.0045), M.flesh, [0.0319,-0.2231,-0.058], [-1.5708,-0.0956,0]);
  add(shinL, G.ell(0.0067,0.0065,0.0052), M.flesh, [0.0252,-0.2018,-0.058], [-1.5708,0.6252,0]);
  add(shinL, G.ell(0.0074,0.0065,0.0048), M.flesh, [0.0111,-0.1926,-0.058], [-1.5708,1.186,0]);
  add(shinL, G.ell(0.0079,0.0065,0.0066), M.flesh, [-0.0118,-0.1893,-0.058], [1.5708,1.2042,-3.1416]);
  add(shinL, G.ell(0.0075,0.0065,0.0055), M.flesh, [-0.0224,-0.2008,-0.058], [1.5708,0.708,-3.1416]);
  add(shinL, G.ell(0.008,0.0065,0.0063), M.flesh, [-0.032,-0.2171,-0.058], [1.5708,0.0894,-3.1416]);
  add(shinL, G.ell(0.0051,0.0065,0.0067), M.flesh, [-0.0255,-0.2354,-0.058], [1.5708,-0.5431,-3.1416]);
  add(shinL, G.ell(0.0068,0.0065,0.0056), M.flesh, [-0.0126,-0.2499,-0.058], [1.5708,-1.1728,-3.1416]);
  add(shinL, G.ell(0.0071,0.0065,0.0048), M.flesh, [0.0105,-0.2514,-0.058], [-1.5708,-1.2486,0]);
  add(shinL, G.ell(0.0081,0.0065,0.0043), M.flesh, [0.0228,-0.241,-0.058], [-1.5708,-0.7439,0]);
  add(shinL, G.cone(0.0062,0.003,0.0184,0.35), M.flesh, [-0.0119,-0.2469,-0.058], [-0.1907,-0.6718,2.6069]);
  add(shinL, G.cone(0.0062,0.003,0.0154,0.35), M.flesh, [0.0157,-0.1952,-0.058], [-0.149,0.0427,-0.5574]);
  add(shinL, G.cap(0.0042,0.0027,0.1), M.blood, [0,-0.28,0.052]);
  add(shinL, G.ell(0.0052,0.0063,0.0052), M.blood, [0,-0.3825,0.052]);
  add(shinL, G.ell(0.0197,0.0018,0.0195), M.blood, [0.0515,-0.2818,0.0008], [2.841,-0.0279,-1.5794]);
  add(shinL, G.ell(0.0182,0.0018,0.019), M.blood, [0.0519,-0.2972,0.0023], [1.166,0.0115,-1.5976]);
  add(shinL, G.ell(0.0273,0.0018,0.015), M.blood, [0.0514,-0.3118,-0.0234], [2.7307,-0.0268,-1.5825]);
  add(shinL, G.ell(0.0265,0.0018,0.012), M.blood, [0.0524,-0.3021,-0.0007], [1.8484,-0.008,-1.5989]);
  add(footL, G.box(0.085,0.06,0.235,0.026), M.skin, [0,-0.014,0.05]);
  add(footL, G.ell(0.0095,0.0095,0.017), M.skin, [-0.034,-0.03,0.166]);
  add(footL, G.ell(0.0095,0.0095,0.017), M.skin, [-0.017,-0.03,0.168]);
  add(footL, G.ell(0.0095,0.0095,0.017), M.skin, [0,-0.03,0.166]);
  add(footL, G.ell(0.0095,0.0095,0.017), M.skin, [0.017,-0.03,0.164]);
  add(footL, G.ell(0.0095,0.0095,0.017), M.skin, [0.034,-0.03,0.162]);
  add(footL, G.ell(0.0236,0.0018,0.0183), M.blood, [0.0277,0.012,0.0999], [0.241,0.2699,-0.1195]);
  add(footL, G.ell(0.0233,0.0018,0.0196), M.blood, [-0.0046,0.0139,0.1102], [-3.0519,0.7996,-2.976]);
  add(footL, G.ell(0.0186,0.0018,0.0169), M.blood, [0.0073,0.0125,0.1119], [-3.1405,1.06,-2.9044]);
  add(footL, G.ell(0.022,0.0018,0.0095), M.blood, [0.0068,0.0103,0.1239], [0.6556,1.3091,-0.4602]);
  add(chest, G.ell(0.0242,0.0018,0.0175), M.blood, [0.0466,0.117,0.1241], [2.2802,1.3213,-0.7612]);
  add(chest, G.ell(0.026,0.0018,0.0177), M.blood, [0.0469,0.1489,0.1232], [-1.9527,1.0991,-2.7573]);
  add(chest, G.ell(0.032,0.0018,0.0224), M.blood, [0.0508,0.1104,0.1243], [1.599,0.3559,-0.1827]);
  add(chest, G.ell(0.0328,0.0018,0.0172), M.blood, [0.0459,0.1644,0.1235], [1.7441,0.8773,-0.2697]);
  add(chest, G.ell(0.0161,0.0018,0.0141), M.blood, [-0.0974,0.1825,0.1046], [-1.9576,-0.0238,2.773]);
  add(chest, G.ell(0.0149,0.0018,0.0196), M.blood, [-0.0946,0.206,0.0968], [-1.9234,0.0648,2.7723]);
  add(chest, G.ell(0.0196,0.0018,0.0147), M.blood, [-0.1075,0.2195,0.0864], [-2.0233,-0.1916,2.7659]);
  add(chest, G.ell(0.0149,0.0018,0.0113), M.blood, [-0.0945,0.2024,0.099], [-1.7743,0.4216,2.7358]);
  add(chest, G.ell(0.0237,0.0018,0.0119), M.blood, [0.112,0.0899,0.1005], [2.1702,0.5615,-0.7351]);
  add(chest, G.ell(0.0163,0.0018,0.0191), M.blood, [0.1263,0.1319,0.0973], [-2.8329,0.9612,-1.7007]);
  add(chest, G.ell(0.0302,0.0018,0.0223), M.blood, [0.1461,0.1126,0.0809], [-2.3763,0.8698,-2.0654]);
  add(chest, G.ell(0.0325,0.0018,0.0228), M.blood, [0.1192,0.102,0.0985], [1.9171,0.2748,-0.6308]);
  add(chest, G.ell(0.0421,0.0018,0.0147), M.blood, [0.0178,0.1581,-0.1257], [-0.9268,1.5129,-0.5036]);
  add(chest, G.ell(0.0393,0.0018,0.0179), M.blood, [0.0245,0.1896,-0.1213], [1.7115,0.0147,-3.1137]);
  add(chest, G.ell(0.0407,0.0018,0.0221), M.blood, [0.0192,0.1378,-0.1291], [1.695,0.5429,-3.109]);
  add(chest, G.ell(0.0201,0.0018,0.0155), M.blood, [-0.0253,0.1812,-0.1245], [1.68,0.8509,-3.0993]);
  add(spine, G.ell(0.0268,0.0018,0.0207), M.blood, [-0.0549,0.0295,0.1035], [0.2271,1.3534,1.4882]);
  add(spine, G.ell(0.0364,0.0018,0.0137), M.blood, [-0.055,0.0441,0.1059], [-0.9697,1.1094,2.6378]);
  add(spine, G.ell(0.0306,0.0018,0.0133), M.blood, [-0.0598,0.0419,0.1048], [-1.0009,1.0826,2.6655]);
  add(spine, G.ell(0.0343,0.0018,0.0253), M.blood, [-0.0389,0.032,0.1083], [1.566,0.5883,0.2613]);
  add(spine, G.ell(0.023,0.0018,0.0142), M.blood, [0.0735,0.0605,-0.1024], [-1.3507,0.5997,-0.5001]);
  add(spine, G.ell(0.0317,0.0018,0.0173), M.blood, [0.0915,0.0849,-0.0969], [1.4935,-0.004,-2.7346]);
  add(spine, G.ell(0.0163,0.0018,0.0156), M.blood, [0.071,0.0973,-0.107], [0.6512,1.0463,-2.2301]);
  add(spine, G.ell(0.0241,0.0018,0.0178), M.blood, [0.0934,0.0651,-0.0951], [-1.1308,0.8554,-0.6478]);
  add(neck, G.ell(0.0131,0.0018,0.0136), M.blood, [0.022,0.0162,0.0466], [1.506,-0.1519,-0.4049]);
  add(neck, G.ell(0.0109,0.0018,0.0066), M.blood, [0.0185,0.0198,0.0484], [2.0687,0.8462,-0.628]);
  add(neck, G.ell(0.01,0.0018,0.007), M.blood, [0.0072,0.0433,0.0535], [1.6317,0.143,-0.4044]);
  add(neck, G.ell(0.0089,0.0018,0.0113), M.blood, [0.0127,0.0241,0.0515], [1.8145,0.5187,-0.465]);

  finalize();
  const root_ = B.root;
  root_.scale.setScalar(opts.scale || 1);

  // ================================================================ ANIMACAO
  const REST_HIPS_Y = 0.90;
  const S = Math.sin, C = Math.cos, TAU = Math.PI * 2;
  const Z = {
    group: root_, bones: B, state: 'walk', speed: 0.9, phase: Math.random() * TAU, time: 0, attackT: 0,
    setState(s) { if (s !== this.state) { this.state = s; if (s === 'attack') this.attackT = 0; } },
    // posicao do mundo da cabeca (util para tiro na cabeca)
    headWorld(v) { v = v || new THREE.Vector3(); B.head.updateWorldMatrix(true, false); return v.set(0, 0.115, 0.01).applyMatrix4(B.head.matrixWorld); },
  };
  const target = {}; let hipsY = REST_HIPS_Y;

  function poseWalk(ph, t) {
    const T = {};
    function leg(p, A, K, drag, name) {
      const kn = K * Math.max(0, C(p));
      T['leg' + name] = [-A * S(p), 0, 0];
      T['shin' + name] = [kn, 0, 0];
      T['foot' + name] = [0.7 * (A * S(p) - kn) + drag * Math.max(0, C(p)), 0, 0];
    }
    leg(ph, 0.42, 0.70, 0.0, 'R');                 // perna direita (normal)
    leg(ph + Math.PI, 0.30, 0.25, 0.45, 'L');      // perna esquerda (manca, arrasta o pe)
    T.hips = [0, 0.12 * S(ph), 0.07 * S(ph)];
    T.spine = [0.22, -0.20 * S(ph), 0];
    T.chest = [0.10, 0, -0.05 * S(ph)];
    T.head = [0.18 + 0.05 * S(2 * ph) + 0.03 * S(t * 7.1), -0.125 * S(ph), 0.16 + 0.06 * S(ph) + 0.02 * S(t * 5.3)];
    T.jaw = [0.30 + 0.18 * S(2 * ph + 0.7), 0, 0];
    T.armR = [-1.30 + 0.10 * S(ph + 0.5), 0, -0.12];
    T.foreR = [-0.55 + 0.08 * S(ph + 1.0), 0, 0];
    T.handR = [0.45, 0, 0];
    T.armL = [-0.95 + 0.12 * S(ph + 2.2), 0, 0.20];
    T.foreL = [-0.35 + 0.10 * S(ph + 0.8), 0, 0];
    T.eyeDangle = [0.25 * S(2 * ph), 0, 0.30 * S(ph + 0.5)];
    return [T, -0.02 * (0.5 + 0.5 * C(2 * ph))];
  }
  function poseIdle(t) {
    const T = {};
    T.spine = [0.10 + 0.015 * S(t * 1.8), 0.06 * S(t * 0.7), 0];
    T.chest = [0.06, 0, 0.02 * S(t * 0.9)];
    T.head = [0.28 + 0.03 * S(t * 1.3), 0.3 * S(t * 0.5), 0.2 + 0.04 * S(t * 0.8)];
    T.jaw = [0.22 + 0.10 * S(t * 2.1), 0, 0];
    T.armR = [-0.25 + 0.04 * S(t * 1.1), 0, -0.12]; T.foreR = [-0.35, 0, 0]; T.handR = [0.3, 0, 0];
    T.armL = [-0.15, 0, 0.14]; T.foreL = [-0.2, 0, 0];
    T.legL = [0.04, 0, 0]; T.shinL = [0.05, 0, 0]; T.legR = [-0.02, 0, 0];
    T.eyeDangle = [0.1 * S(t * 2.3), 0, 0.12 * S(t * 1.7)];
    return [T, -0.01 + 0.004 * S(t * 1.8)];
  }
  function poseAttack(t) {
    const k = Math.min(1, t * 3), sw = S(t * 11);
    const T = {};
    T.spine = [0.45 * k, 0.0, 0]; T.chest = [0.2 * k, 0, 0];
    T.head = [0.35 * k + 0.08 * sw, 0, 0.05];
    T.jaw = [0.55 + 0.20 * S(t * 14), 0, 0];
    T.armR = [-1.55 + 0.15 * sw, 0, -0.18]; T.foreR = [-0.20, 0, 0]; T.handR = [0.2, 0, 0];
    T.armL = [-1.45 - 0.15 * sw, 0, 0.18]; T.foreL = [-0.15, 0, 0];
    T.legR = [-0.25 * k, 0, 0]; T.legL = [0.15 * k, 0, 0]; T.shinL = [0.2 * k, 0, 0];
    T.eyeDangle = [0.3 * sw, 0, 0.3 * S(t * 9)];
    return [T, -0.05 * k];
  }

  function applyPose(T, bob, dt) {
    const k = 1 - Math.exp(-dt * 10);                       // suaviza a troca de estado
    Object.keys(B).forEach(n => {
      if (n === 'root') return;
      const r = B[n].rotation, tr = T[n] || [0, 0, 0];
      r.x += (tr[0] - r.x) * k; r.y += (tr[1] - r.y) * k; r.z += (tr[2] - r.z) * k;
    });
    hipsY += (REST_HIPS_Y + bob - hipsY) * k;
    B.hips.position.y = hipsY;
  }

  Z.update = function (dt) {
    dt = Math.min(dt, 0.05);
    this.time += dt;
    let pose;
    if (this.state === 'walk') {
      this.phase = (this.phase + dt * TAU * (this.speed / 1.25)) % (TAU * 100);
      pose = poseWalk(this.phase, this.time);
    } else if (this.state === 'attack') {
      this.attackT += dt; pose = poseAttack(this.attackT);
    } else pose = poseIdle(this.time);
    applyPose(pose[0], pose[1], dt);
  };
  Z.update(0.016);
  return Z;
}

createZombie._G = G;
export { createZombie };
