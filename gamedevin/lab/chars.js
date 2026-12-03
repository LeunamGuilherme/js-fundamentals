import * as THREE from 'three';
import { makeStage, makeOrbit, navBar } from './_common.js?v=1';
import { BOT_MODELS, applyPartEdits, applyCustomParts } from '../js/bandido_mode.js?v=3';
import { CHAR_MODS } from '../js/charmods.js';
import { createColdWarOperatorMesh } from '../js/bot_operator.js?v=3';
import {
  buildPistol, buildMp5, buildOlympia, buildXm4, buildFfar, buildM4a1, buildRpd,
} from '../js/viewmodel.js?v=1';
import { createAK47Viewmodel, AK47_CONFIG } from '../js/ak47.js?v=1';
import { M4A1_CONFIG } from '../js/m4a1.js?v=1';
import { OLYMPIA_CONFIG } from '../js/olympia.js?v=1';
import { RPD_CONFIG } from '../js/rpd.js?v=1';
import { createFlipKnifeViewmodel, FLIP_KNIFE_CONFIG } from '../js/flipknife.js?v=1';

navBar('chars');

const canvas = document.getElementById('cv');
const { renderer, scene, camera, resize } = makeStage(canvas);
const orbit = makeOrbit(camera, canvas, new THREE.Vector3(0, 0.9, 0));
orbit.snap(0.4, 0.10, 3.0);

const CHARS = Object.entries(BOT_MODELS).map(([id, def]) => ({ id, lb: id.toUpperCase(), def }));

// ---- PROTÓTIPOS: personagens experimentais que ainda não são bots do jogo ----
const labOptLocal = (k) => { try { return JSON.parse(localStorage.getItem(k) || '{}'); } catch { return {}; } };
const protoDef = (id, opts, gun) => ({
  opts,
  gun,
  make: (extra) => {
    const merged = { ...opts, ...(CHAR_MODS['proto_' + id] || {}), ...labOptLocal('labopts_proto_' + id), ...(extra || {}) };
    const op = createColdWarOperatorMesh(merged);
    if (merged._parts) applyPartEdits(op.root, merged._parts);
    if (merged._custom) applyCustomParts(op.root, merged._custom);
    return op;
  },
});
const PROTOS = [
  {
    id: 'proto_mw19', lb: 'OP MW19',
    def: protoDef('mw19', {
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
    }, 'xm4'),
  },
  {
    id: 'proto_sov', lb: 'OP SOV',
    def: protoDef('sov', {
      name: 'Op_SOV',
      palette: {
        jacket: ['#5c4633', '#6d5540', '#453527'],
        pants: ['#7a6f52', '#8a7f60', '#5c5340'],
        vest: ['#8a7c58', '#9a8c66', '#6b6046'],
        strap: 0x4a4234,
        holster: 0x3a3328,
        legStrap: 0x453d30,
        glove: 0x2c2823,
        balaclava: '#1a1c1e',
        boot: 0x1f1c18,
      },
      ushanka: true,
      halfMask: true,
      chestRigMW19: true,
      sovFlag: true,
      stance: 'tactical',
    }, 'ak47'),
  },
];

const panel = document.getElementById('panel');
panel.innerHTML =
  '<h2>LAB · PERSONAGENS</h2><div id="wlist"></div>' +
  '<h3>PROTÓTIPOS</h3><div id="protos"></div>' +
  '<h3>AÇÕES</h3><div id="acts"></div>' +
  '<h3>ARMA · 3ª PESSOA</h3><div id="guns"></div>' +
  '<h3>ADICIONAR PEÇA</h3><div id="add"></div>' +
  '<h3>PARTES</h3><div id="parts"></div><div id="parted"></div><div id="info"></div>' +
  '<h3>EDITOR</h3><div id="edit"></div>';

const wlist = document.getElementById('wlist');
const protosEl = document.getElementById('protos');
const acts = document.getElementById('acts');
const partsEl = document.getElementById('parts');
const info = document.getElementById('info');
const editEl = document.getElementById('edit');
const gunsEl = document.getElementById('guns');
const parted = document.getElementById('parted');
const addEl = document.getElementById('add');

// montagem de arma na mão do boneco (mesma lógica do mountGun do jogo)
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const stripVmArms = (g) => {
  const a = g.getObjectByName('TacticalArms_MW2019'); if (a) g.remove(a);
  ['FlipKnife_RightHandRig', 'FlipKnife_LeftHandRig'].forEach((n) => { const r = g.getObjectByName(n); if (r) r.parent.remove(r); });
  const k = g.getObjectByName('KnifeAnimRoot'); if (k) { k.rotation.set(0, 0, 0); k.position.set(0, 0, 0); }
  return g;
};
const bA = (b) => ({ g: stripVmArms(b.group), grip: b.anchors.rightHandTarget.pos, guard: b.anchors.leftHandTarget.pos, muzzle: b.muzzleZ });
const GUNS = [
  { id: 'ak47', lb: 'AK-47', build: () => ({ g: createAK47Viewmodel(), grip: AK47_CONFIG.rightHandOffset, guard: V(-0.030, -0.034, -0.20), muzzle: -0.478, mount: [-0.01, 0.345, 0.35] }) },
  { id: 'm4a1', lb: 'M4A1', build: () => ({ ...bA(buildM4a1()), mount: [0, 0.345, 0.22] }) },
  { id: 'ffar', lb: 'FFAR', build: () => ({ ...bA(buildFfar()), mount: [0, 0.34, 0.30] }) },
  { id: 'xm4', lb: 'XM4', build: () => ({ ...bA(buildXm4()), mount: [0, 0.345, 0.34] }) },
  { id: 'olympia', lb: 'OLYMPIA', build: () => ({ ...bA(buildOlympia()), mount: [0, 0.34, 0.30] }) },
  { id: 'rpd', lb: 'RPD', build: () => ({ ...bA(buildRpd()), mount: [0, 0.345, 0.28] }) },
  { id: 'mp5', lb: 'MP5', build: () => ({ ...bA(buildMp5()), mount: [0, 0.34, 0.30] }) },
  { id: 'pistol', lb: 'PISTOL', build: async () => { const b = await buildPistol(); return { g: stripVmArms(b.group), grip: b.anchors?.rightHandTarget?.pos || V(0.01, -0.05, 0.02), guard: b.anchors?.leftHandTarget?.pos, muzzle: b.muzzleZ || -0.18, mount: [0, 0.30, 0.26] }; } },
  { id: 'knife', lb: 'FACA', build: () => ({ g: stripVmArms(createFlipKnifeViewmodel()), grip: V(0, -0.075, 0), muzzle: -0.16, mount: [0, 0.32, 0.26] }) },
  { id: 'off', lb: 'SEM ARMA' },
];
let curGun = null;

async function mountGunFor(op, id) {
  curGun = id;
  document.querySelectorAll('.gbtn').forEach((b) => b.classList.toggle('on', b.dataset.id === id));
  if (id === 'off') { op.setWeaponMesh(null); return; }
  const r = await GUNS.find((g) => g.id === id).build();
  if (curGun !== id) return;
  op.setWeaponMesh(r.g, { grip: r.grip, guard: r.guard, muzzle: r.muzzle, mountPos: V(r.mount[0], r.mount[1], r.mount[2]) });
}

const maskLink = document.createElement('a');
maskLink.href = 'mask.html';
maskLink.textContent = '◈ editor da máscara de gás (TAK)';
maskLink.style.cssText = 'display:block;color:#ffb020;font-size:12px;margin:2px;text-decoration:none';

// overrides por personagem — swat já abre com o kit v2 em preview
const charOptsMap = { swat: { swatKitV2: true } };
const charOptsFor = (id) => (charOptsMap[id] ||= {});

const OPT_LABELS = {
  helmet: 'capacete', goggles: 'óculos', gogglesOnHelmet: 'óculos no capacete',
  shemagh: 'shemagh', rolledSleeves: 'mangas dobradas', groinPad: 'prot. virilha',
  chestRigMW19: 'chest rig MW19', chestMolle: 'peito MOLLE', cap: 'boné',
  shades: 'escuros', shellHolder: 'porta-cartuchos', epaulettes: 'ombreiras',
  yStraps: 'correias Y', gasMask: 'máscara de gás', swatKitV2: 'kit colete v2 (bolsa + escopeta + alicate)',
  usFlag: 'patch bandeira US', wristWatch: 'relógio no pulso',
  halfMask: 'máscara tática', helmetLight: 'lanterna no capacete',
  ushanka: 'ushanka soviética', sovFlag: 'patch bandeira URSS',
};

function editorFor(w) {
  editEl.innerHTML = '';
  const opts = w.def.opts || {};
  const co = charOptsFor(w.id);
  const keys = Object.keys(opts).filter((k) => typeof opts[k] === 'boolean');
  if (w.id === 'swat' && !keys.includes('swatKitV2')) keys.push('swatKitV2');
  for (const k of keys) {
    const row = document.createElement('div');
    row.style.cssText = 'margin:2px;font-size:12px';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.id = 'co_' + k;
    cb.checked = co[k] !== undefined ? !!co[k] : (k === 'swatKitV2' ? co[k] !== false : !!opts[k]);
    const lb = document.createElement('label');
    lb.htmlFor = 'co_' + k;
    lb.textContent = ' ' + (OPT_LABELS[k] || k);
    lb.style.color = '#c7cdd8';
    cb.onchange = () => { co[k] = cb.checked; loadChar(w); };
    row.append(cb, lb);
    editEl.appendChild(row);
  }
  const apply = document.createElement('button');
  apply.className = 'btn';
  apply.textContent = '⬆ APLICAR NO JOGO';
  apply.onclick = () => {
    localStorage.setItem('labopts_' + w.id, JSON.stringify(co));
    apply.textContent = '✔ aplicado — recarrega o jogo';
    setTimeout(() => (apply.textContent = '⬆ APLICAR NO JOGO'), 2500);
  };
  editEl.appendChild(apply);
  const save = document.createElement('button');
  save.className = 'btn';
  save.textContent = '💾 SALVAR NO JOGO';
  save.onclick = async () => {
    try {
      const r = await fetch('http://localhost:8322/save-char', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: w.id, data: co }),
      });
      if (!r.ok) throw new Error(await r.text());
      save.textContent = '✔ salvo em js/charmods.js';
    } catch (e) {
      save.textContent = '⚠ falhou — roda: node _save_server.cjs';
    }
    setTimeout(() => (save.textContent = '💾 SALVAR NO JOGO'), 3000);
  };
  editEl.appendChild(save);
  editEl.appendChild(maskLink);
}

let cur = null;          // { def, op, root }
let selNode = null;
let selHelper = null;
let spinning = true;
const ray = new THREE.Raycaster();
const ptr = new THREE.Vector2();

for (const w of CHARS) {
  const b = document.createElement('button');
  b.className = 'wbtn'; b.textContent = w.lb; b.dataset.id = w.id;
  b.onclick = () => loadChar(w);
  wlist.appendChild(b);
}
for (const w of PROTOS) {
  const b = document.createElement('button');
  b.className = 'wbtn pbtn'; b.textContent = w.lb; b.dataset.id = w.id;
  b.style.borderColor = '#ffb020';
  b.onclick = () => loadChar(w);
  protosEl.appendChild(b);
}
const actDefs = [
  ['⟳ girar', (b) => { spinning = !spinning; b.classList.toggle('on', spinning); }],
  ['◎ isolar peça', () => isolateSel()],
  ['✕ limpar sel', () => select(null)],
  ['📷 print', () => saveShot()],
  ['⧉ lista partes', () => copyParts()],
];
for (const [lb, fn] of actDefs) {
  const b = document.createElement('button');
  b.className = 'btn'; b.textContent = lb;
  b.onclick = () => fn(b);
  acts.appendChild(b);
}
acts.children[0].classList.add('on');

for (const g of GUNS) {
  const b = document.createElement('button');
  b.className = 'btn gbtn'; b.textContent = g.lb; b.dataset.id = g.id;
  b.onclick = () => cur && mountGunFor(cur.op, g.id);
  gunsEl.appendChild(b);
}

// ---- peças custom: adicionar caixa/esfera/etc na superfície do boneco ----
const CUSTOM_TYPES = [
  ['box', '▦ caixa'], ['sphere', '● esfera'], ['cyl', '⬤ cilindro'],
  ['cone', '▲ cone'], ['capsule', '⬭ cápsula'], ['torus', '◯ toro'],
];
const CUSTOM_SCL = {
  box: [0.05, 0.05, 0.05], sphere: [0.06, 0.06, 0.06], cyl: [0.04, 0.08, 0.04],
  cone: [0.05, 0.06, 0.05], capsule: [0.04, 0.06, 0.04], torus: [0.08, 0.08, 0.08],
};
const CUSTOM_GEOS = {
  box: () => new THREE.BoxGeometry(1, 1, 1),
  sphere: () => new THREE.SphereGeometry(0.5, 16, 12),
  cyl: () => new THREE.CylinderGeometry(0.5, 0.5, 1, 14),
  cone: () => new THREE.ConeGeometry(0.5, 1, 14),
  capsule: () => new THREE.CapsuleGeometry(0.5, 0.6, 4, 12),
  torus: () => new THREE.TorusGeometry(0.5, 0.12, 10, 20),
};
let addType = null;
let customSeq = 1;

for (const [t, lb] of CUSTOM_TYPES) {
  const b = document.createElement('button');
  b.className = 'btn cbtn'; b.textContent = lb; b.dataset.type = t;
  b.onclick = () => { addType = addType === t ? null : t; syncAddBtns(); };
  addEl.appendChild(b);
}
function syncAddBtns() {
  document.querySelectorAll('.cbtn').forEach((b) => b.classList.toggle('on', b.dataset.type === addType));
  if (cur && addType) info.textContent = 'clique no boneco pra colocar a peça (' + addType + ')';
}

function namedAnc(o) {
  let n = o;
  while (n && (!n.name || n === cur.root)) n = n.parent;
  return n && n.name ? n : null;
}
function surfPose(hit, parent) {
  const nrm = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize();
  const pos = parent.worldToLocal(hit.point.clone().addScaledVector(nrm, 0.006));
  const qAlign = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), nrm);
  const qP = parent.getWorldQuaternion(new THREE.Quaternion()).invert();
  const rot = new THREE.Euler().setFromQuaternion(qP.multiply(qAlign));
  return { pos, rot };
}
function customRecs() { const co = charOptsFor(cur.def.id); return (co._custom = co._custom || []); }
function buildCustomMesh(rec) {
  const m = new THREE.Mesh(
    (CUSTOM_GEOS[rec.type] || CUSTOM_GEOS.box)(),
    new THREE.MeshStandardMaterial({ color: rec.color !== undefined ? rec.color : 0xcc2222, roughness: 0.75 })
  );
  m.name = 'CX_' + rec.id;
  m.position.fromArray(rec.pos);
  if (rec.rot) m.rotation.set(rec.rot[0], rec.rot[1], rec.rot[2]);
  m.scale.fromArray(rec.scl);
  m.userData.custom = rec;
  return m;
}
function linkCustom() {
  const recs = charOptsFor(cur.def.id)._custom || [];
  cur.root.traverse((o) => {
    if (o.name && o.name.startsWith('CX_') && !o.userData.custom)
      o.userData.custom = recs.find((r) => 'CX_' + r.id === o.name) || null;
  });
}
function placePiece(type, hit) {
  const parent = namedAnc(hit.object) || cur.op.root;
  const { pos, rot } = surfPose(hit, parent);
  const rec = {
    id: 'c' + (customSeq++) + '_' + Date.now().toString(36), type,
    parent: parent.name || null,
    pos: pos.toArray().map((v) => +v.toFixed(4)),
    rot: [rot.x, rot.y, rot.z].map((v) => +v.toFixed(4)),
    scl: CUSTOM_SCL[type].slice(), color: 0xcc2222,
  };
  customRecs().push(rec);
  const m = buildCustomMesh(rec);
  parent.add(m);
  buildParts();
  select(m);
}
function deleteCustom(mesh) {
  const recs = customRecs();
  const i = recs.indexOf(mesh.userData.custom);
  if (i >= 0) recs.splice(i, 1);
  mesh.parent.remove(mesh);
  select(null);
  buildParts();
}

function loadChar(w) {
  if (cur) scene.remove(cur.root);
  select(null);
  document.querySelectorAll('.wbtn').forEach((b) => b.classList.toggle('on', b.dataset.id === w.id));
  const op = w.def.make(charOptsFor(w.id));
  const g = op.root;
  const root = new THREE.Group();
  root.add(g);
  scene.add(root);
  cur = { def: w, op, root };
  linkCustom();
  editorFor(w);
  mountGunFor(op, w.def.gun);
  buildParts();
  info.textContent = w.lb + ' · arma ' + w.def.gun + ' — ' + countNodes(g) + ' nós';
}

function countNodes(o) { let n = 0; o.traverse(() => n++); return n; }

function namedParts() {
  const out = [];
  if (!cur) return out;
  cur.root.traverse((o) => { if (o.name && o !== cur.root) out.push(o); });
  return out;
}

function buildParts() {
  partsEl.innerHTML = '';
  for (const o of namedParts()) {
    const it = document.createElement('div');
    it.className = 'pitem' + (o.visible ? '' : ' off');
    it.innerHTML = '<span>' + o.name + '</span><span class="eye">👁</span>';
    it.onclick = (e) => {
      if (e.target.classList.contains('eye')) {
        o.visible = !o.visible;
        it.classList.toggle('off', !o.visible);
        return;
      }
      select(o);
    };
    it._node = o;
    partsEl.appendChild(it);
  }
  if (!partsEl.children.length) partsEl.innerHTML = '<div style="color:#5a6272;font-size:11px">sem partes nomeadas</div>';
}

function select(node) {
  if (selHelper) { scene.remove(selHelper); selHelper = null; }
  selNode = node;
  document.querySelectorAll('.pitem').forEach((it) => it.classList.toggle('sel', it._node === node));
  buildPartEditor(node && node.name ? node : null);
  if (node) {
    selHelper = new THREE.BoxHelper(node, 0xffb020);
    scene.add(selHelper);
    info.textContent = node.name + '\n' + node.type + ' · visível: ' + node.visible +
      '\npos local: ' + node.position.toArray().map((v) => v.toFixed(3)).join(', ');
  }
}

// editor da peça selecionada — pos/escala/cor/oculta salvos em _parts e vão pro jogo
function buildPartEditor(node) {
  parted.innerHTML = '';
  if (!node || !cur) return;
  const co = charOptsFor(cur.def.id);
  const rec = node.userData.custom;
  const pe = (co._parts = co._parts || {});
  const e = rec || (pe[node.name] = pe[node.name] || {});

  const head = document.createElement('div');
  head.innerHTML = '<b style="color:#ffb020;font-size:12px">' + node.name + '</b>';
  parted.appendChild(head);

  const mkNum = (val, fn) => {
    const i = document.createElement('input');
    i.type = 'number'; i.step = '0.005'; i.value = (+val).toFixed(3);
    i.style.cssText = 'width:52px;background:#232936;color:#dfe3ea;border:1px solid #2b3140;border-radius:4px;padding:2px 3px;font-size:11px;margin-right:2px';
    i.onchange = () => fn(parseFloat(i.value) || 0);
    return i;
  };
  const vecRow = (label, v, apply) => {
    const row = document.createElement('div');
    row.style.cssText = 'margin:3px 0;font-size:11px;color:#8a93a3';
    row.appendChild(document.createTextNode(label + ' '));
    const comps = ['x', 'y', 'z'];
    comps.forEach((c, i) => row.appendChild(mkNum(v[c], (nv) => { v[c] = nv; apply(); })));
    parted.appendChild(row);
  };
  vecRow('pos', node.position, () => { e.pos = node.position.toArray(); });
  vecRow('esc', node.scale, () => { e.scl = node.scale.toArray(); });

  if (node.material && node.material.color) {
    const row = document.createElement('div');
    row.style.cssText = 'margin:3px 0;font-size:11px;color:#8a93a3';
    row.appendChild(document.createTextNode('cor '));
    const ci = document.createElement('input');
    ci.type = 'color';
    ci.value = '#' + node.material.color.getHexString();
    ci.oninput = () => {
      if (!node.userData._ownMat) { node.material = node.material.clone(); node.userData._ownMat = true; }
      node.material.color.set(ci.value);
      e.color = parseInt(ci.value.slice(1), 16);
    };
    row.appendChild(ci);
    parted.appendChild(row);
  }

  const hrow = document.createElement('div');
  hrow.style.cssText = 'margin:3px 0;font-size:11px;color:#8a93a3';
  if (rec) {
    const del = document.createElement('button');
    del.className = 'btn'; del.textContent = '🗑 apagar peça';
    del.onclick = () => deleteCustom(node);
    hrow.appendChild(del);
  } else {
    const hcb = document.createElement('input');
    hcb.type = 'checkbox'; hcb.checked = !node.visible; hcb.id = 'pehid';
    const hlb = document.createElement('label');
    hlb.htmlFor = 'pehid'; hlb.textContent = ' oculta'; hlb.style.color = '#c7cdd8';
    hcb.onchange = () => { node.visible = !hcb.checked; e.hidden = hcb.checked; buildParts(); };
    hrow.append(hcb, hlb);
    const rst = document.createElement('button');
    rst.className = 'btn'; rst.textContent = '↺ reset peça';
    rst.style.marginLeft = '8px';
    rst.onclick = () => { delete pe[node.name]; loadChar(cur.def); };
    hrow.appendChild(rst);
  }
  parted.appendChild(hrow);
}

function isolateSel() {
  if (!cur) return;
  if (!selNode) {
    cur.root.traverse((o) => { if (o.userData._iso !== undefined) { o.visible = o.userData._iso; delete o.userData._iso; } });
    buildParts();
    return;
  }
  cur.root.traverse((o) => { if (o.isMesh || o.isGroup) { o.userData._iso = o.visible; o.visible = false; } });
  cur.root.visible = true;
  selNode.visible = true;
  let p = selNode.parent;
  while (p) { p.visible = true; p = p.parent; }
  buildParts();
}

function saveShot() {
  renderer.render(scene, camera);
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = (cur ? cur.def.id : 'char') + '.png';
  a.click();
}

function copyParts() {
  const t = namedParts().map((o) => o.name).join('\n');
  navigator.clipboard.writeText(t).catch(() => {});
}

function rayHitChar(pt) {
  ptr.set((pt.clientX / canvas.clientWidth) * 2 - 1, -(pt.clientY / canvas.clientHeight) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  return ray.intersectObject(cur.root, true);
}

canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || !cur) return;
  const down = { x: e.clientX, y: e.clientY };
  let dragM = null;
  const move = (ev) => {
    if (!dragM) {
      if (Math.hypot(ev.clientX - down.x, ev.clientY - down.y) <= 5) return;
      const h = rayHitChar(down);
      let o = h.length ? h[0].object : null;
      while (o && !(o.userData && o.userData.custom)) o = o.parent;
      if (!o) return;
      dragM = o;
      orbit.enabled = false;
    }
    for (const h of rayHitChar(ev)) {
      if (h.object === dragM) continue;
      const rec = dragM.userData.custom;
      const { pos, rot } = surfPose(h, dragM.parent);
      dragM.position.copy(pos);
      dragM.rotation.copy(rot);
      rec.pos = pos.toArray();
      rec.rot = [rot.x, rot.y, rot.z];
      break;
    }
  };
  const up = (ev) => {
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', up);
    orbit.enabled = true;
    if (Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 5) {
      if (dragM) buildPartEditor(dragM);
      return;
    }
    const hits = rayHitChar(ev);
    if (!hits.length) return;
    if (addType) { placePiece(addType, hits[0]); addType = null; syncAddBtns(); return; }
    select(namedAnc(hits[0].object) || hits[0].object);
  };
  addEventListener('pointermove', move);
  addEventListener('pointerup', up);
});

addEventListener('keydown', (e) => {
  if ((e.key === 'Delete' || e.key === 'Backspace') && selNode && selNode.userData.custom) deleteCustom(selNode);
});

const q = new URLSearchParams(location.search).get('c');
loadChar([...CHARS, ...PROTOS].find((w) => w.id === q) || CHARS[0]);

let lastT = performance.now();
renderer.setAnimationLoop(() => {
  resize();
  const now = performance.now();
  const rawDt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  if (cur && cur.op.updateAnimation) cur.op.updateAnimation(rawDt, 0);
  if (spinning && cur) cur.root.rotation.y += 0.004;
  orbit.update();
  if (selHelper) selHelper.update();
  renderer.render(scene, camera);
});
