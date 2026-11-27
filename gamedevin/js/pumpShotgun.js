/**
 * pumpShotgun.js — Pump-action procedural (Winchester 1897 style) para Three.js (r155+)
 *
 * Tudo é gerado por código (geometria low-poly + texturas em canvas), sem assets externos.
 *
 * USO RÁPIDO
 *   import { PumpShotgun, createCrosshair } from './pumpShotgun.js';
 *   const shotgun = new PumpShotgun({ camera });      // camera precisa estar na scene
 *   camera.add(shotgun.group); scene.add(camera);
 *   const xh = createCrosshair();
 *   // loop:  shotgun.update(dt); xh.update(shotgun);
 *   // input: mousedown -> const pellets = shotgun.fire();  (array de Vector3 em coords de mundo)
 *   //        botão direito -> shotgun.setAiming(true/false)   |   R -> shotgun.reload()
 *   //        mousemove -> shotgun.addLookDelta(e.movementX, e.movementY)
 *   //        andando -> shotgun.setMoveAmount(0..1)
 */
import * as THREE from 'three';

/* ───────────────────────── utilidades ───────────────────────── */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a));           // progresso 0..1 dentro de [a,b]
const easeOut = t => 1 - (1 - t) ** 3;
const easeIn = t => t * t * t;
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const rng = seed => () => {                                   // PRNG determinístico (texturas iguais sempre)
  seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/* ───────────────────────── texturas procedurais ───────────────────────── */
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

function metalTexture() {
  return canvasTex(256, 256, (g, w, h) => {
    const r = rng(7);
    g.fillStyle = '#2a2c2e'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2200; i++) {                          // grão / desgaste
      const v = (30 + r() * 38) | 0;
      g.fillStyle = `rgba(${v},${v + 2},${v + 4},${0.25 + r() * 0.4})`;
      g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
    }
    for (let i = 0; i < 70; i++) {                            // riscos
      g.strokeStyle = `rgba(150,150,150,${0.05 + r() * 0.12})`;
      const x = r() * w, y = r() * h;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 70, y + (r() - 0.5) * 10); g.stroke();
    }
    for (let i = 0; i < 26; i++) {                            // ferrugem
      const x = r() * w, y = r() * h, rad = 6 + r() * 22;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, `rgba(140,70,25,${0.35 + r() * 0.3})`); gr.addColorStop(1, 'rgba(140,70,25,0)');
      g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  });
}

function woodTexture(vertical) {
  return canvasTex(256, 256, (g, w, h) => {
    const r = rng(vertical ? 3 : 11);
    g.fillStyle = '#5e3419'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 110; i++) {                           // veios
      const p = r() * (vertical ? w : h), a = 0.08 + r() * 0.22;
      g.fillStyle = r() > 0.5 ? `rgba(35,16,6,${a})` : `rgba(150,90,45,${a})`;
      if (vertical) g.fillRect(p, 0, 1 + r() * 3, h); else g.fillRect(0, p, w, 1 + r() * 3);
    }
    for (let i = 0; i < 14; i++) {                            // nós / manchas
      const x = r() * w, y = r() * h, rad = 4 + r() * 14;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, 'rgba(20,10,4,.45)'); gr.addColorStop(1, 'rgba(20,10,4,0)');
      g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 40; i++) {                            // arranhões
      g.strokeStyle = `rgba(200,160,110,${0.05 + r() * 0.12})`;
      const x = r() * w, y = r() * h;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 40, y + (r() - 0.5) * 40); g.stroke();
    }
  });
}

function flashTexture() {
  return canvasTex(128, 128, (g, w) => {
    const c = w / 2;
    const gr = g.createRadialGradient(c, c, 0, c, c, c);
    gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(0.18, 'rgba(255,210,110,.95)');
    gr.addColorStop(0.5, 'rgba(255,120,30,.35)'); gr.addColorStop(1, 'rgba(255,80,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
    g.translate(c, c); g.fillStyle = 'rgba(255,220,140,.8)';
    for (let i = 0; i < 8; i++) {                             // raios da chama
      g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(0, -4); g.lineTo(c * 0.98, 0); g.lineTo(0, 4); g.fill();
    }
  });
}

/* ───────────────────────── helpers de geometria ───────────────────────── */
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

function add(parent, geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m;
}
const box = (p, w, h, l, mat, x, y, z) => add(p, new THREE.BoxGeometry(w, h, l), mat, x, y, z);
function cylZ(p, rTop, rBot, len, segs, mat, x, y, z, flat = false) {   // cilindro ao longo de Z
  const g = new THREE.CylinderGeometry(rTop, rBot, len, segs); g.rotateX(Math.PI / 2);
  if (flat) g.rotateZ(Math.PI / segs);
  return add(p, g, mat, x, y, z);
}
function limb(p, a, b, r, mat, segs = 8) {                      // braço/segmento entre dois pontos
  const d = new THREE.Vector3().subVectors(b, a), len = d.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.8, len, segs), mat);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  p.add(m); return m;
}

/** Mão de luva "abraçando" um cilindro de raio r (usada na pump e na coronha). */
function buildHand(r, mat, { mirror = false, skipFirstFinger = false } = {}) {
  const h = new THREE.Group();
  box(h, r * 2.1, 0.02, 0.07, mat, -r * 0.5, -(r + 0.0135), 0);                 // palma
  const zs = [-0.027, -0.009, 0.009, 0.027];
  zs.forEach((z, i) => {
    if (skipFirstFinger && i === 0) return;
    box(h, r * 1.3, 0.014, 0.0135, mat, r * 1.2, -(r + 0.0135), z);              // falange 1
    box(h, 0.012, 2 * r + 0.004, 0.0135, mat, r + 0.0105, 0, z);                 // falange 2
    box(h, r * 1.3, 0.011, 0.0135, mat, r * 0.85, r + 0.004, z);                 // falange 3 (ponta)
  });
  box(h, 0.014, 0.013, 0.05, mat, -r * 0.43, r + 0.0065, -0.04);                  // polegar
  box(h, 0.014, r * 1.7, 0.016, mat, -r * 1.3, 0, -0.03);                         // base do polegar
  if (mirror) h.scale.x = -1;
  return h;
}

/* ───────────────────────── modelo da arma ───────────────────────── */
const PUMP_REST = -0.255;   // z do centro do fuste (forend) em repouso
const PUMP_TRAVEL = 0.08;   // curso do fuste ao puxar

function buildModel(cfg) {
  const M = {
    metal: new THREE.MeshStandardMaterial({ map: metalTexture(), roughness: 0.62, metalness: 0.45 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.7, metalness: 0.4 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x80838a, roughness: 0.38, metalness: 0.7 }),
    black: new THREE.MeshBasicMaterial({ color: 0x000000 }),
    glove: new THREE.MeshStandardMaterial({ color: cfg.glove, roughness: 0.9 }),
    sleeve: new THREE.MeshStandardMaterial({ color: cfg.sleeve, roughness: 0.95 }),
    shell: new THREE.MeshStandardMaterial({ color: 0xb3201a, roughness: 0.5 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xc9a043, roughness: 0.3, metalness: 0.8 }),
  };
  const stockMap = woodTexture(false); stockMap.repeat.set(3, 3);
  const forendMap = woodTexture(true); forendMap.repeat.set(2, 1);
  M.stock = new THREE.MeshStandardMaterial({ map: stockMap, roughness: 0.72 });
  M.forend = new THREE.MeshStandardMaterial({ map: forendMap, roughness: 0.7 });
  M.groove = new THREE.MeshStandardMaterial({ color: 0x2f180b, roughness: 0.85 });

  const gun = new THREE.Group();
  const parts = { gun, M };

  /* cano octogonal + tubo do carregador + miras */
  cylZ(gun, 0.0125, 0.0125, 0.56, 8, M.metal, 0, 0.03, -0.36, true);
  const bore = new THREE.Mesh(new THREE.CircleGeometry(0.0092, 16), M.black);
  bore.position.set(0, 0.03, -0.6406); bore.rotation.y = Math.PI; gun.add(bore);
  cylZ(gun, 0.0112, 0.0112, 0.46, 12, M.metal, 0, -0.015, -0.31);
  cylZ(gun, 0.0135, 0.0135, 0.012, 12, M.steel, 0, -0.015, -0.545);               // tampa do tubo
  box(gun, 0.028, 0.062, 0.02, M.dark, 0, 0.007, -0.50);                           // braçadeira cano/tubo
  cylZ(gun, 0.0142, 0.0142, 0.014, 8, M.dark, 0, 0.03, -0.628, true);              // anel da boca
  box(gun, 0.004, 0.009, 0.012, M.steel, 0, 0.0470, -0.615);                       // massa de mira
  box(gun, 0.004, 0.003, 0.004, new THREE.MeshBasicMaterial({ color: 0xffe08a }), 0, 0.0525, -0.615); // ponto claro
  box(gun, 0.004, 0.012, 0.012, M.dark, -0.0050, 0.0485, -0.10);                   // alça de mira (esq)
  box(gun, 0.004, 0.012, 0.012, M.dark, 0.0050, 0.0485, -0.10);                    // alça de mira (dir)
  box(gun, 0.016, 0.005, 0.016, M.dark, 0, 0.0445, -0.10);

  /* caixa da culatra */
  box(gun, 0.05, 0.085, 0.23, M.metal, 0, 0, 0.035);
  box(gun, 0.0016, 0.052, 0.12, M.steel, 0.0258, 0.002, 0.03);                     // placas laterais gastas
  box(gun, 0.0016, 0.052, 0.12, M.steel, -0.0258, 0.002, 0.03);
  box(gun, 0.0012, 0.006, 0.07, M.dark, 0.0262, -0.022, -0.05);                    // fendas das hastes do fuste
  box(gun, 0.0012, 0.006, 0.07, M.dark, -0.0262, -0.022, -0.05);
  [[0.0262, 0.02, 0.07], [-0.0262, 0.02, 0.07], [0.0262, -0.02, 0.0], [-0.0262, -0.02, 0.0]].forEach(([x, y, z]) => {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.002, 8), M.dark);
    s.rotation.z = Math.PI / 2; s.position.set(x, y, z); gun.add(s);               // parafusos
  });
  box(gun, 0.02, 0.0016, 0.07, M.black, 0, 0.0432, 0.035);                         // janela de ejeção
  box(gun, 0.02, 0.004, 0.05, M.dark, 0, -0.0436, 0.0);                            // porta de carregamento
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.0035, 6, 14, Math.PI), M.dark);
  guard.rotation.set(0, Math.PI / 2, Math.PI); guard.position.set(0, -0.0425, 0.092); gun.add(guard);

  /* coronha reta (perfil extrudado) + soleira */
  const prof = new THREE.Shape();
  [[0.12, 0.036], [0.30, 0.036], [0.47, 0.026], [0.50, -0.11], [0.40, -0.065], [0.25, -0.04], [0.12, -0.035]]
    .forEach(([z, y], i) => (i ? prof.lineTo(z, y) : prof.moveTo(z, y)));
  const sg = new THREE.ExtrudeGeometry(prof, { depth: 0.04, bevelEnabled: false });
  sg.rotateY(-Math.PI / 2); sg.translate(0.02, 0, 0);
  add(gun, sg, M.stock);
  const butt = box(gun, 0.044, 0.14, 0.008, M.dark, 0, -0.042, 0.4875); butt.rotation.x = -0.21;

  /* cão (hammer) */
  const hg = new THREE.BoxGeometry(0.012, 0.03, 0.012); hg.translate(0, 0.015, 0);
  const hammer = add(gun, hg, M.steel, 0, 0.043, 0.152);
  box(hammer, 0.012, 0.008, 0.016, M.steel, 0, 0.03, 0.004);                       // esporão do cão

  /* gatilho */
  const tg = new THREE.BoxGeometry(0.005, 0.022, 0.008); tg.translate(0, -0.011, 0);
  const trigger = add(gun, tg, M.steel, 0, -0.04, 0.095);

  /* fuste (pump) + hastes + tampa da culatra — tudo se move junto */
  const pump = new THREE.Group(); pump.position.z = PUMP_REST; gun.add(pump);
  cylZ(pump, 0.0235, 0.0235, 0.17, 14, M.forend, 0, -0.015, 0);
  for (let i = 0; i < 7; i++) cylZ(pump, 0.0240, 0.0240, 0.0035, 14, M.groove, 0, -0.015, -0.068 + i * 0.012); // sulcos
  cylZ(pump, 0.0243, 0.0243, 0.008, 14, M.steel, 0, -0.015, -0.081);
  cylZ(pump, 0.0243, 0.0243, 0.008, 14, M.steel, 0, -0.015, 0.081);
  box(pump, 0.006, 0.008, 0.185, M.dark, 0.0225, -0.015, 0.1775);
  box(pump, 0.006, 0.008, 0.185, M.dark, -0.0225, -0.015, 0.1775);
  box(pump, 0.022, 0.0028, 0.07, M.steel, 0, 0.0447, 0.29);                        // tampa que revela a janela

  /* flash de boca */
  const fTex = flashTexture();
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: fTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
  flash.position.set(0, 0.03, -0.68); flash.scale.setScalar(0.25); gun.add(flash);
  const flash2 = new THREE.Sprite(flash.material.clone());
  flash2.position.set(0, 0.03, -0.74); flash2.scale.set(0.12, 0.12, 1); gun.add(flash2);
  const flashLight = new THREE.PointLight(0xffa24a, 0, 4, 2); flashLight.position.set(0, 0.05, -0.75); gun.add(flashLight);

  /* mão esquerda (no fuste / pega cartuchos) */
  const leftHand = buildHand(0.0235, M.glove);
  limb(leftHand, V(-0.04, -0.045, 0.03), V(-0.30, -0.33, 0.50), 0.027, M.sleeve);
  const heldShell = makeShell(M); heldShell.visible = false; leftHand.add(heldShell);
  gun.add(leftHand);

  /* mão direita (coronha + dedo no gatilho) */
  const rightHand = buildHand(0.03, M.glove, { mirror: true, skipFirstFinger: true });
  rightHand.position.set(0, 0, 0.172); gun.add(rightHand);
  limb(gun, V(0.045, -0.05, 0.2), V(0.30, -0.34, 0.58), 0.027, M.sleeve);
  const indexPivot = new THREE.Group(); indexPivot.position.set(0, -0.048, 0.143); gun.add(indexPivot);
  limb(indexPivot, V(0, 0, 0), V(0, -0.008, -0.05), 0.0075, M.glove);

  gun.traverse(o => { o.frustumCulled = false; });
  Object.assign(parts, { pump, hammer, trigger, leftHand, rightHand, indexPivot, heldShell, flash, flash2, flashLight });
  return parts;
}

function makeShell(M) {
  const s = new THREE.Group();
  cylZ(s, 0.0105, 0.0105, 0.05, 10, M.shell, 0, 0, -0.005);
  cylZ(s, 0.0112, 0.0112, 0.016, 10, M.brass, 0, 0, 0.028);
  return s;
}

/* ───────────────────────── classe principal ───────────────────────── */
export class PumpShotgun {
  constructor(opts = {}) {
    this.camera = opts.camera || null;
    this.cfg = Object.assign({
      magSize: 2, reserve: 29,
      pellets: 8, spread: 0.045, adsSpreadMul: 0.45,   // spread em radianos
      shotTime: 0.14, pumpTime: 0.52,                   // tempo do tiro e da bombeada automática
      hip: V(0.17, -0.17, -0.30), ads: V(0, -0.0515, -0.40), adsFov: 0.82,
      glove: 0x8b7355, sleeve: 0x4b5a3a,                // luva coyote + manga verde-oliva
      fillLight: true,
    }, opts);
    this.mag = this.cfg.magSize; this.reserve = this.cfg.reserve;

    this.model = buildModel(this.cfg);
    this.group = new THREE.Group(); this.group.name = 'PumpShotgun';
    this.group.add(this.model.gun);
    if (this.cfg.fillLight) {
      const l = new THREE.PointLight(0xfff0dd, 0.9, 1.6, 2); l.position.set(-0.1, 0.25, 0.1); this.group.add(l);
    }

    // estado
    this.state = 'idle'; this.t = 0; this.time = 0; this.rl = null;
    this.aiming = false; this.ads = 0; this.move = 0;
    this.hammerCocked = true;
    this.rec = { z: 0, vz: 0, p: 0, vp: 0, y: 0, vy: 0 };
    this.sway = { x: 0, y: 0 }; this._look = { x: 0, y: 0 };
    this.flashT = 0; this.kick = 0; this.currentSpread = this.cfg.spread;
    this.baseFov = this.camera ? this.camera.fov : 75;
    this._pose = { pump: 0, hammer: 1, trig: 0, gp: V(), gr: V(), free: 0, hand: V(), shell: false };

    // cápsulas ejetadas (pool)
    this.casings = [];
    for (let i = 0; i < 4; i++) {
      const m = makeShell(this.model.M); m.visible = false; this.group.add(m);
      this.casings.push({ m, v: V(), spin: V(), life: 0 });
    }

    // callbacks (ligue seus sons/HUD aqui)
    this.events = { fire() {}, pumpBack() {}, pumpForward() {}, reloadStart() {}, shellInsert() {}, reloadEnd() {}, empty() {}, ammo() {} };
  }

  /* ── API pública ── */
  get ammo() { return { mag: this.mag, reserve: this.reserve }; }
  get busy() { return this.state !== 'idle'; }
  setAiming(on) { this.aiming = !!on; }
  setMoveAmount(v) { this.move = clamp(v); }
  addLookDelta(dx, dy) { this._look.x += dx; this._look.y += dy; }
  setBaseFov(f) { this.baseFov = f; }

  /** Atira. Retorna array de direções (Vector3, mundo) dos chumbinhos, ou null se não atirou. */
  fire() {
    if (this.state !== 'idle') return null;
    if (this.mag <= 0) { this.state = 'dry'; this.t = 0; this.events.empty(); return null; }
    this.mag--; this.state = 'cycle'; this.t = 0;
    this._ej = false; this._pb = false; this._pf = false; this.hammerCocked = false;
    const k = lerp(1, 0.55, this.ads), r = this.rec;
    r.vz += 1.15 * k; r.vp += 3.0 * k; r.vy += (Math.random() - 0.5) * 1.2 * k;
    this.flashT = 1; this.kick = 1;
    this.events.fire(); this.events.ammo(this.mag, this.reserve);
    return this._pellets();
  }

  reload() {
    if (this.state !== 'idle') return false;
    const need = Math.min(this.cfg.magSize - this.mag, this.reserve);
    if (need <= 0) return false;
    this.state = 'reload'; this.t = 0;
    this.rl = { n: need, A: 0.5, S: 0.68, F: 0.42, R: 0.55, rack: this.mag === 0, inserted: 0, rb: false, rf: false };
    this.events.reloadStart();
    return true;
  }

  /* ── internos ── */
  _pellets() {
    const q = new THREE.Quaternion(); if (this.camera) this.camera.getWorldQuaternion(q);
    const out = [];
    for (let i = 0; i < this.cfg.pellets; i++) {
      const a = Math.random() * Math.PI * 2, r = (i === 0 ? 0 : Math.sqrt(Math.random())) * this.currentSpread;
      out.push(V(Math.sin(r) * Math.cos(a), Math.sin(r) * Math.sin(a), -Math.cos(r)).applyQuaternion(q));
    }
    return out;
  }

  static _pumpCurve(p) { return p < 0.5 ? easeOut(seg(p, 0, 0.4)) : 1 - easeInOut(seg(p, 0.5, 1)); }

  _ejectCasing() {
    const c = this.casings.find(x => x.life <= 0); if (!c) return;
    const p = V(0.0, 0.046, 0.04);
    this.model.gun.updateWorldMatrix(true, false);
    this.model.gun.localToWorld(p); this.group.worldToLocal(p);
    c.m.position.copy(p); c.m.rotation.set(0, 0, 0); c.m.visible = true; c.life = 0.8;
    c.v.set(0.9 + Math.random() * 0.5, 1.2 + Math.random() * 0.5, 0.5 + Math.random() * 0.5);
    c.spin.set((Math.random() - 0.5) * 18, (Math.random() - 0.5) * 18, 10 + Math.random() * 10);
  }

  _tickCycle(dt, P) {
    this.t += dt;
    const S = this.cfg.shotTime, PT = this.cfg.pumpTime, t = this.t;
    P.trig = t < 0.1 ? easeOut(seg(t, 0, 0.05)) : 1 - seg(t, 0.1, 0.22);
    if (t < S) { P.hammer = 0; return; }
    const p = clamp((t - S) / PT);
    P.pump = PumpShotgun._pumpCurve(p);
    P.hammer = clamp(P.pump * 1.8);
    if (!this._pb) { this._pb = true; this.events.pumpBack(); }
    if (p > 0.28 && !this._ej) { this._ej = true; this._ejectCasing(); }
    if (p > 0.52 && !this._pf) { this._pf = true; this.events.pumpForward(); }
    P.gp.z += 0.004 * Math.sin(Math.PI * p);               // leve tranco no corpo ao bombear
    if (p >= 1) { this.state = 'idle'; this.hammerCocked = true; }
  }

  _tickDry(dt, P) {
    this.t += dt;
    P.trig = this.t < 0.08 ? seg(this.t, 0, 0.08) : 1 - seg(this.t, 0.08, 0.2);
    if (this.t >= 0.22) this.state = 'idle';
  }

  _tickReload(dt, P) {
    this.t += dt;
    const R = this.rl, t = this.t, shellsEnd = R.A + R.n * R.S, finEnd = shellsEnd + R.F;
    const pouch = V(-0.12, -0.20, 0.14), approach = V(-0.015, -0.105, 0.065), insert = V(0, -0.058, 0.04), pushEnd = V(0, -0.058, 0.012);

    // inclinação da arma (para expor a porta de carregamento)
    let tilt = t < shellsEnd ? easeInOut(seg(t, 0, R.A)) : 1 - easeInOut(seg(t, shellsEnd, finEnd));
    P.gr.set(0.32 * tilt, 0.20 * tilt, -0.62 * tilt);
    P.gp.set(-0.035 * tilt, 0.03 * tilt, 0.05 * tilt);

    // mão livre
    P.free = t < shellsEnd ? easeInOut(seg(t, 0, R.A * 0.9)) : 1 - easeInOut(seg(t, shellsEnd, finEnd));
    P.hand.copy(pouch);
    if (t >= R.A * 0.55 && t < R.A) P.shell = true;           // pega o primeiro cartucho

    if (t >= R.A && t < shellsEnd) {
      const k = Math.min(R.n - 1, Math.floor((t - R.A) / R.S)), u = (t - R.A - k * R.S) / R.S;
      if (u < 0.30) P.hand.lerpVectors(pouch, approach, easeOut(u / 0.30));
      else if (u < 0.55) P.hand.lerpVectors(approach, insert, easeInOut(seg(u, 0.30, 0.55)));
      else if (u < 0.72) P.hand.lerpVectors(insert, pushEnd, easeIn(seg(u, 0.55, 0.72)));
      else P.hand.lerpVectors(pushEnd, pouch, easeInOut(seg(u, 0.72, 1)));
      P.shell = u < 0.72;
      P.gp.y -= 0.006 * Math.sin(Math.PI * seg(u, 0.55, 0.78));         // "toque" ao encaixar o cartucho
      if (u >= 0.72 && R.inserted <= k) {                                // cartucho entrou no tubo
        R.inserted = k + 1; this.mag++; this.reserve--;
        this.events.shellInsert(k); this.events.ammo(this.mag, this.reserve);
      }
    }
    if (t >= shellsEnd && R.inserted < R.n) { R.inserted = R.n; }

    // bombeada final para chambrar (só se estava vazia)
    if (R.rack && t >= finEnd) {
      const p = clamp((t - finEnd) / R.R);
      P.pump = PumpShotgun._pumpCurve(p); P.hammer = clamp(P.pump * 1.8);
      if (!R.rb) { R.rb = true; this.events.pumpBack(); }
      if (p > 0.52 && !R.rf) { R.rf = true; this.events.pumpForward(); }
      P.gp.z += 0.004 * Math.sin(Math.PI * p);
    }
    const total = finEnd + (R.rack ? R.R : 0);
    if (t >= total) { this.state = 'idle'; this.hammerCocked = true; this.events.reloadEnd(); }
  }

  update(dt) {
    dt = Math.min(dt, 0.05); this.time += dt;
    const P = this._pose;
    P.pump = 0; P.hammer = this.hammerCocked ? 1 : 0; P.trig = 0; P.free = 0; P.shell = false;
    P.gp.set(0, 0, 0); P.gr.set(0, 0, 0);

    if (this.state === 'cycle') this._tickCycle(dt, P);
    else if (this.state === 'reload') this._tickReload(dt, P);
    else if (this.state === 'dry') this._tickDry(dt, P);

    // mirar
    const wantAds = this.aiming && this.state !== 'reload';
    this.ads += ((wantAds ? 1 : 0) - this.ads) * (1 - Math.exp(-12 * dt));
    const E = easeInOut(clamp(this.ads));

    // molas do recuo
    const r = this.rec;
    const spring = (x, v, k, c) => { v += (-k * x - c * v) * dt; return [x + v * dt, v]; };
    [r.z, r.vz] = spring(r.z, r.vz, 160, 16);
    [r.p, r.vp] = spring(r.p, r.vp, 160, 16);
    [r.y, r.vy] = spring(r.y, r.vy, 160, 16);

    // balanço por mouse + caminhada + respiração
    const lx = clamp(-this._look.x * 0.0006, -0.04, 0.04), ly = clamp(-this._look.y * 0.0006, -0.04, 0.04);
    this._look.x = this._look.y = 0;
    const sk = 1 - Math.exp(-9 * dt);
    this.sway.x += (lx - this.sway.x) * sk; this.sway.y += (ly - this.sway.y) * sk;
    const bob = this.move * (1 - E * 0.9);
    const bx = Math.sin(this.time * 7) * 0.006 * bob, by = Math.abs(Math.cos(this.time * 7)) * 0.006 * bob;
    const breathe = Math.sin(this.time * 1.4) * 0.0012 * (1 - E * 0.7);

    // posição final da arma
    const { hip, ads } = this.cfg, g = this.model.gun;
    g.position.set(lerp(hip.x, ads.x, E) + bx + P.gp.x, lerp(hip.y, ads.y, E) + by + breathe + P.gp.y, lerp(hip.z, ads.z, E) + r.z + P.gp.z);
    g.rotation.set(r.p + P.gr.x + this.sway.y, lerp(0.035, 0, E) + r.y + P.gr.y + this.sway.x, P.gr.z + bx * 2);

    // partes móveis
    const m = this.model;
    m.pump.position.z = PUMP_REST + P.pump * PUMP_TRAVEL;
    m.hammer.rotation.x = lerp(0.08, 0.85, P.hammer);
    m.trigger.rotation.x = -0.4 * P.trig;
    m.indexPivot.position.z = 0.143 + 0.006 * P.trig;
    m.leftHand.position.lerpVectors(V(0, -0.015, PUMP_REST + P.pump * PUMP_TRAVEL), P.hand, P.free);
    m.heldShell.visible = P.shell;

    // flash de boca
    if (this.flashT > 0) {
      this.flashT = Math.max(0, this.flashT - dt / 0.07);
      const f = this.flashT, s = (0.2 + Math.random() * 0.12) * (0.6 + 0.4 * f);
      m.flash.material.opacity = f; m.flash.scale.setScalar(s);
      m.flash2.material.opacity = f * 0.8; m.flash2.scale.set(s * 0.5, s * 0.5, 1);
      m.flashLight.intensity = f * 3;
    } else { m.flash.material.opacity = 0; m.flash2.material.opacity = 0; m.flashLight.intensity = 0; }

    // cápsulas
    for (const c of this.casings) {
      if (c.life <= 0) continue;
      c.life -= dt; c.v.y -= 6 * dt;
      c.m.position.addScaledVector(c.v, dt);
      c.m.rotation.x += c.spin.x * dt; c.m.rotation.y += c.spin.y * dt; c.m.rotation.z += c.spin.z * dt;
      c.m.scale.setScalar(clamp(c.life / 0.2));
      if (c.life <= 0) c.m.visible = false;
    }

    // mira / FOV
    this.kick = Math.max(0, this.kick - dt * 3);
    this.currentSpread = this.cfg.spread * lerp(1, this.cfg.adsSpreadMul, E) * (1 + 0.6 * this.move);
    if (this.camera) {
      const fov = this.baseFov * lerp(1, this.cfg.adsFov, E);
      if (Math.abs(this.camera.fov - fov) > 0.01) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); }
    }
  }

  dispose() { this.group.traverse(o => { o.geometry?.dispose?.(); }); }
}

/* ───────────────────────── mira (HUD) ───────────────────────── */
let styled = false;
function injectCss() {
  if (styled) return; styled = true;
  const s = document.createElement('style');
  s.textContent = `
  .pxh{position:fixed;left:50%;top:50%;width:0;height:0;pointer-events:none;z-index:50;--gap:10px;--ads:0;--rs:40px}
  .pxh i{position:absolute;background:#fff;border-radius:1px;box-shadow:0 0 0 1px rgba(0,0,0,.55);opacity:calc(1 - var(--ads))}
  .pxh .u,.pxh .d{width:2px;height:9px;left:-1px}
  .pxh .l,.pxh .r{width:9px;height:2px;top:-1px}
  .pxh .u{top:calc(-9px - var(--gap))} .pxh .d{top:var(--gap)}
  .pxh .l{left:calc(-9px - var(--gap))} .pxh .r{left:var(--gap)}
  .pxh .dot{position:absolute;width:3px;height:3px;left:-1.5px;top:-1.5px;border-radius:50%;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.6)}
  .pxh .ring{position:absolute;width:var(--rs);height:var(--rs);left:calc(var(--rs) / -2);top:calc(var(--rs) / -2);box-sizing:border-box;
    border:1.5px solid rgba(255,255,255,.7);border-radius:50%;box-shadow:0 0 0 1px rgba(0,0,0,.35);opacity:calc(var(--ads) * .8)}
  .pxh .hit{position:absolute;width:22px;height:22px;left:-11px;top:-11px;opacity:0}
  .pxh .hit::before,.pxh .hit::after{content:"";position:absolute;left:10px;top:-3px;width:2px;height:28px;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.5)}
  .pxh .hit::before{transform:rotate(45deg)} .pxh .hit::after{transform:rotate(-45deg)}
  .pxh .hit.go{animation:pxhHit .25s ease-out} .pxh .hit.kill{filter:drop-shadow(0 0 2px #f33)}
  .pxh .hit.kill::before,.pxh .hit.kill::after{background:#ff4b3a}
  @keyframes pxhHit{0%{opacity:1;transform:scale(1.25)}100%{opacity:0;transform:scale(.8)}}`;
  document.head.appendChild(s);
}

/** Mira dinâmica: cruz que abre com movimento/tiro (quadril) e anel de dispersão + ponto (ao mirar). */
export function createCrosshair(parent = document.body) {
  injectCss();
  const el = document.createElement('div'); el.className = 'pxh';
  el.innerHTML = '<i class="u"></i><i class="d"></i><i class="l"></i><i class="r"></i><div class="ring"></div><div class="dot"></div><div class="hit"></div>';
  parent.appendChild(el);
  const hit = el.querySelector('.hit');
  return {
    el,
    update(sg) {
      const fov = sg.camera ? sg.camera.fov : 75;
      const pxPerRad = (innerHeight / 2) / Math.tan(THREE.MathUtils.degToRad(fov) / 2);
      const radius = Math.tan(sg.currentSpread * (1 + sg.kick * 0.8)) * pxPerRad;      // raio de dispersão em px
      el.style.setProperty('--gap', Math.max(6, radius * 0.75).toFixed(1) + 'px');
      el.style.setProperty('--rs', Math.max(18, radius * 2).toFixed(1) + 'px');
      el.style.setProperty('--ads', clamp(sg.ads).toFixed(3));
    },
    hit(kill = false) { hit.classList.remove('go', 'kill'); void hit.offsetWidth; hit.classList.add('go'); if (kill) hit.classList.add('kill'); },
    destroy() { el.remove(); },
  };
}
