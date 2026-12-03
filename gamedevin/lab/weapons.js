import * as THREE from 'three';
import { makeStage, makeOrbit, navBar } from './_common.js?v=1';
import {
  buildPistol, buildMp5, buildOlympia, buildXm4, buildFfar, buildAk47, buildM4a1, buildRpd, buildKrig6, buildM1911,
} from '../js/viewmodel.js?v=1';
import { KRIG6_CONFIG } from '../js/krig6.js?v=1';
import { M1911_CONFIG } from '../js/m1911.js?v=1';
import { createFlipKnifeViewmodel, FLIP_KNIFE_CONFIG } from '../js/flipknife.js?v=1';
import { OLYMPIA_CONFIG } from '../js/olympia.js?v=1';
import { AK47_CONFIG } from '../js/ak47.js?v=1';
import { M4A1_CONFIG } from '../js/m4a1.js?v=1';
import { RPD_CONFIG } from '../js/rpd.js?v=1';
import { SKIN_CATALOG, equippedSkin } from '../js/skins.js?v=1';

navBar('weapons');

const canvas = document.getElementById('cv');
const { renderer, scene, camera, resize } = makeStage(canvas);
const orbit = makeOrbit(camera, canvas, new THREE.Vector3(0, -0.02, -0.12));
orbit.snap(0.6, 0.12, 0.62);

const hp = (p, r) => ({ p: p.toArray(), r: [r.x, r.y, r.z] });
const WEAPONS = [
  { id: 'pistol',  lb: 'PISTOL',   build: () => buildPistol(), hip: { p: [0.035, -0.115, -0.4], r: [-0.02, 0.09, 0.15] } },
  { id: 'mp5',     lb: 'MP5',      build: () => buildMp5(), hip: { p: [0.115, -0.215, -0.58], r: [0.05, 0.11, 0.26] } },
  { id: 'olympia', lb: 'OLYMPIA',  build: (s) => buildOlympia(s || new URLSearchParams(location.search).get('skin') || undefined), hip: hp(OLYMPIA_CONFIG.hipPosition, OLYMPIA_CONFIG.hipRotation) },
  { id: 'xm4',     lb: 'XM4',      build: (s) => buildXm4(s || new URLSearchParams(location.search).get('skin') || undefined), hip: { p: [0.135, -0.155, -0.42], r: [0.03, 0.045, 0.21] } },
  { id: 'ffar',    lb: 'FFAR',     build: () => buildFfar(), hip: { p: [0.13, -0.16, -0.4], r: [0.025, 0.04, 0.22] } },
  { id: 'ak47',    lb: 'AK-47',    build: (s) => buildAk47(s || new URLSearchParams(location.search).get('skin') || undefined), hip: hp(AK47_CONFIG.hipPosition, AK47_CONFIG.hipRotation) },
  { id: 'm4a1',    lb: 'M4A1',     build: () => buildM4a1(), hip: hp(M4A1_CONFIG.hipPosition, M4A1_CONFIG.hipRotation) },
  { id: 'krig6',   lb: 'KRIG 6',   build: () => buildKrig6(), hip: hp(KRIG6_CONFIG.hipPosition, KRIG6_CONFIG.hipRotation) },
  { id: 'm1911',   lb: 'M1911',    build: () => buildM1911(), hip: hp(M1911_CONFIG.hipPosition, M1911_CONFIG.hipRotation) },
  { id: 'rpd',     lb: 'RPD',      build: () => buildRpd(), hip: hp(RPD_CONFIG.hipPosition, RPD_CONFIG.hipRotation) },
  { id: 'knife',   lb: 'FACA',     build: () => ({ group: createFlipKnifeViewmodel() }), hip: hp(FLIP_KNIFE_CONFIG.hipPosition, FLIP_KNIFE_CONFIG.hipRotation) },
];

const panel = document.getElementById('panel');
let cur = null;          // { def, model, root }
let selNode = null;
let selHelper = null;
let spinning = true;
let fp = false;
const ray = new THREE.Raycaster();
const ptr = new THREE.Vector2();

panel.innerHTML =
  '<h2>LAB · ARMAS</h2><div id="wlist"></div>' +
  '<h3>AÇÕES</h3><div id="acts"></div>' +
  '<h3 id="skh" style="display:none">SKINS</h3><div id="skins"></div>' +
  '<h3>PARTES</h3><div id="parts"></div><div id="info"></div>';

const wlist = document.getElementById('wlist');
const acts = document.getElementById('acts');
const partsEl = document.getElementById('parts');
const info = document.getElementById('info');
const skh = document.getElementById('skh');
const skinsEl = document.getElementById('skins');

for (const w of WEAPONS) {
  const b = document.createElement('button');
  b.className = 'wbtn'; b.textContent = w.lb; b.dataset.id = w.id;
  b.onclick = () => loadWeapon(w);
  wlist.appendChild(b);
}
const actDefs = [
  ['⟳ girar', (b) => { spinning = !spinning; b.classList.toggle('on', spinning); }],
  ['👁 1ª pessoa', (b) => { setFP(!fp); b.classList.toggle('on', fp); }],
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

let curSkin = null;

function skinsFor(wid) {
  for (const cat of SKIN_CATALOG)
    for (const w of cat.weapons)
      if (w.id === wid) return w.skins;
  return null;
}

function renderSkins() {
  const list = cur && skinsFor(cur.def.id);
  skh.style.display = list ? '' : 'none';
  skinsEl.innerHTML = '';
  if (!list) return;
  for (const sk of list) {
    const b = document.createElement('button');
    b.className = 'btn' + (curSkin === sk.id || (!curSkin && sk.id === 'default') ? ' on' : '');
    b.textContent = sk.label;
    b.onclick = () => { curSkin = sk.id; loadWeapon(cur.def, sk.id === 'default' ? undefined : sk.id); };
    skinsEl.appendChild(b);
  }
}

async function loadWeapon(w, skin) {
  if (!cur || cur.def !== w)
    curSkin = skin || new URLSearchParams(location.search).get('skin') || 'default';
  else if (skin !== undefined) curSkin = skin;
  if (cur) scene.remove(cur.root);
  select(null);
  document.querySelectorAll('.wbtn').forEach((b) => b.classList.toggle('on', b.dataset.id === w.id));
  const model = await w.build(skin);
  const g = model.group || model;
  const root = new THREE.Group();
  root.position.copy(orbit.target);
  // braços poluem a inspeção do modelo — esconde
  if (model.arms) model.arms.visible = false;
  // centro do modelo vai pro pivô (giro em torno do próprio centro)
  const bb = new THREE.Box3().setFromObject(g);
  const c = bb.getCenter(new THREE.Vector3());
  g.position.sub(c);
  cur = { def: w, model, root, homePos: g.position.clone() };
  root.add(g);
  const radius = bb.getSize(new THREE.Vector3()).length() * 0.5;
  orbit.snap(0.6, 0.12, Math.max(0.25, radius * 2.1));
  scene.add(root);
  if (fp) applyFP();
  buildParts();
  renderSkins();
  info.textContent = w.lb + (curSkin && curSkin !== 'default' ? ' [' + curSkin + ']' : '') + ' — ' + countNodes(g) + ' nós' + (model.ownAnims ? ' · anims próprias' : '');
}

function countNodes(o) { let n = 0; o.traverse(() => n++); return n; }

// primeira pessoa: arma no hip pose do jogo, câmera na origem olhando -Z (fov 75 como in-game)
function setFP(on) {
  fp = on;
  if (!cur) return;
  if (on) applyFP();
  else clearFP();
}
function applyFP() {
  const { model, root } = cur;
  const g = model.group || model;
  root.position.set(0, 0, 0); root.rotation.set(0, 0, 0);
  if (model.arms) model.arms.visible = true;
  const hip = cur.def.hip;
  g.position.set(hip.p[0], hip.p[1], hip.p[2]);
  g.rotation.set(hip.r[0], hip.r[1], hip.r[2]);
  camera.fov = 75; camera.updateProjectionMatrix();
}
function clearFP() {
  const { model, root } = cur;
  const g = model.group || model;
  if (model.arms) model.arms.visible = false;
  root.position.copy(orbit.target);
  g.position.copy(cur.homePos);
  g.rotation.set(0, 0, 0);
  camera.fov = 40; camera.updateProjectionMatrix();
}

function namedParts() {
  const out = [];
  if (!cur) return out;
  cur.root.traverse((o) => { if (o.name && o.name !== cur.root.name) out.push(o); });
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
  if (node) {
    selHelper = new THREE.BoxHelper(node, 0xffb020);
    scene.add(selHelper);
    info.textContent = node.name + '\n' + node.type + ' · visível: ' + node.visible;
  }
}

function isolateSel() {
  if (!cur) return;
  if (!selNode) { // restaura
    cur.root.traverse((o) => { if (o.userData._iso !== undefined) { o.visible = o.userData._iso; delete o.userData._iso; } });
    buildParts();
    return;
  }
  cur.root.traverse((o) => { if (o.isMesh || o.isGroup) { o.userData._iso = o.visible; o.visible = false; } });
  cur.model.group.visible = true;
  selNode.visible = true;
  let p = selNode.parent;
  while (p && p !== cur.root.parent) { p.visible = true; p = p.parent; }
  buildParts();
}

function saveShot() {
  renderer.render(scene, camera);
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = (cur ? cur.def.id : 'weapon') + '.png';
  a.click();
}

function copyParts() {
  const t = namedParts().map((o) => o.name).join('\n');
  navigator.clipboard.writeText(t).catch(() => {});
}

// clique seleciona a parte nomeada mais próxima
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || !cur) return;
  const down = { x: e.clientX, y: e.clientY };
  const up = (ev) => {
    removeEventListener('pointerup', up);
    if (Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 5) return;
    ptr.set((ev.clientX / canvas.clientWidth) * 2 - 1, -(ev.clientY / canvas.clientHeight) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hits = ray.intersectObject(cur.root, true);
    if (!hits.length) return;
    let n = hits[0].object;
    while (n && (!n.name || n === cur.root)) n = n.parent;
    select(n && n.name ? n : hits[0].object);
  };
  addEventListener('pointerup', up);
});

const q = new URLSearchParams(location.search).get('w');
loadWeapon(WEAPONS.find((w) => w.id === q) || WEAPONS[7]);

renderer.setAnimationLoop(() => {
  resize();
  if (spinning && cur && !fp) cur.root.rotation.y += 0.004;
  if (fp) {
    camera.position.set(0, 0, 0);
    camera.lookAt(0, 0, -1);
  } else {
    orbit.update();
  }
  if (selHelper) selHelper.update();
  renderer.render(scene, camera);
});
