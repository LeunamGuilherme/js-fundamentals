import * as THREE from 'three';
import { makeStage, makeOrbit, navBar } from './_common.js?v=1';
import { buildOlympia, buildAk47, buildM4a1, buildRpd, buildFfar, FFAR_CONFIG, buildKrig6, buildM1911 } from '../js/viewmodel.js?v=1';
import { KRIG6_CONFIG } from '../js/krig6.js?v=1';
import { M1911_CONFIG } from '../js/m1911.js?v=1';
import { createFlipKnifeViewmodel, FLIP_KNIFE_CONFIG } from '../js/flipknife.js?v=1';
import { OLYMPIA_CONFIG } from '../js/olympia.js?v=1';
import { AK47_CONFIG } from '../js/ak47.js?v=1';
import { M4A1_CONFIG } from '../js/m4a1.js?v=1';
import { RPD_CONFIG } from '../js/rpd.js?v=1';

navBar('anim');

const canvas = document.getElementById('cv');
const { renderer, scene, camera, resize } = makeStage(canvas);
const orbit = makeOrbit(camera, canvas, new THREE.Vector3(0, -0.05, -0.14));
orbit.snap(0.55, 0.08, 0.72);

const WEAPONS = [
  { id: 'rpd',     lb: 'RPD',     cfg: RPD_CONFIG,       build: () => buildRpd() },
  { id: 'ak47',    lb: 'AK-47',   cfg: AK47_CONFIG,      build: () => buildAk47() },
  { id: 'm4a1',    lb: 'M4A1',    cfg: M4A1_CONFIG,      build: () => buildM4a1() },
  { id: 'olympia', lb: 'OLYMPIA', cfg: OLYMPIA_CONFIG,   build: () => buildOlympia() },
  { id: 'ffar',    lb: 'FFAR',    cfg: FFAR_CONFIG,      build: () => buildFfar() },
  { id: 'krig6',   lb: 'KRIG 6',  cfg: KRIG6_CONFIG,     build: () => buildKrig6() },
  { id: 'm1911',   lb: 'M1911',   cfg: M1911_CONFIG,     build: () => buildM1911() },
  { id: 'knife',   lb: 'FACA',    cfg: FLIP_KNIFE_CONFIG, build: () => ({ group: createFlipKnifeViewmodel() }) },
];

const DT = 1 / 60;
const panel = document.getElementById('panel');
panel.innerHTML =
  '<h2>LAB · ANIMAÇÕES</h2><div id="wlist"></div>' +
  '<h3>AÇÃO</h3><div id="acts" class="row"></div>' +
  '<h3>REPRODUÇÃO</h3><div id="ctrl" class="row"></div>' +
  '<input type="range" id="timeline" min="0" max="1000" value="0">' +
  '<div id="tline">—</div><div id="status"></div>';

const wlist = document.getElementById('wlist');
const acts = document.getElementById('acts');
const ctrl = document.getElementById('ctrl');
const timeline = document.getElementById('timeline');
const tline = document.getElementById('tline');
const status = document.getElementById('status');

let W = null;            // { def, model, g }
let reloading = false;
let simT = 0;
let simDur = 2;
let replayFn = null;
let playing = false;
let speed = 1;
let loop = false;
let fp = false;
let pendingSeek = -1;

for (const w of WEAPONS) {
  const b = document.createElement('button');
  b.className = 'wbtn'; b.textContent = w.lb; b.dataset.id = w.id;
  b.onclick = () => loadWeapon(w);
  wlist.appendChild(b);
}

const actDefs = [
  ['R ⟳ recarregar', () => triggerReload()],
  ['E ⤴ equipar', () => { if (W?.g.triggerEquip) { reloading = false; W.g.triggerEquip(); } }],
  ['F ✦ tiro', () => fire('fire')],
  ['T 🗡 estocada', (b) => { if (W?.g.triggerStab) fire('stab'); }],
  ['👁 1ª pessoa', (b) => { setFP(!fp); b.classList.toggle('on', fp); }],
];
for (const [lb, fn] of actDefs) {
  const b = document.createElement('button');
  b.className = 'btn'; b.textContent = lb;
  b.onclick = fn;
  acts.appendChild(b);
}

const playBtn = mkBtn('⏵ play', () => { if (reloading) playing = !playing; updatePlayBtn(); });
const backBtn = mkBtn('‹', () => stepFrame(-1));
const fwdBtn = mkBtn('›', () => stepFrame(1));
const loopBtn = mkBtn('∞ loop', () => { loop = !loop; loopBtn.classList.toggle('on', loop); });
const shotBtn = mkBtn('📷 frame', () => {
  renderer.render(scene, camera);
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = (W ? W.def.id : 'anim') + '_f' + Math.round(simT * 60) + '.png';
  a.click();
});
const spd = document.createElement('select');
for (const s of [0.1, 0.25, 0.5, 1, 2]) {
  const o = document.createElement('option');
  o.value = s; o.textContent = s + 'x';
  if (s === 1) o.selected = true;
  spd.appendChild(o);
}
spd.onchange = () => (speed = parseFloat(spd.value));
ctrl.append(playBtn, backBtn, fwdBtn, spd, loopBtn, shotBtn);

function mkBtn(lb, fn) {
  const b = document.createElement('button');
  b.className = 'btn'; b.textContent = lb;
  b.onclick = fn;
  return b;
}
function updatePlayBtn() { playBtn.textContent = playing ? '⏸ pausa' : '⏵ play'; }

function dur() { return (W?.def.cfg.reloadTimeMs || 2000) / 1000; }

// primeira pessoa: arma no hip pose do jogo, câmera na origem (fov 75 como in-game)
function setFP(on) {
  fp = on;
  if (!W) return;
  const cfg = W.def.cfg;
  if (on) {
    W.g.position.copy(cfg.hipPosition);
    W.g.rotation.copy(cfg.hipRotation);
    camera.fov = 75;
  } else {
    W.g.position.set(0, 0, 0);
    W.g.rotation.set(0, 0, 0);
    camera.fov = 40;
  }
  camera.updateProjectionMatrix();
}

function syncHands() {
  const { model, g } = W;
  if (model.followHandL && g.getLeftHandOffset) model.moveHandL(g.getLeftHandOffset());
  if (model.handL && g.getLeftHandRot) model.handL.rotation.copy(g.getLeftHandRot());
  if (model.moveHandR && g.getRightHandOffset) model.moveHandR(g.getRightHandOffset());
}

function step(dt) {
  W.g.updateAnimation(dt, false);
  syncHands();
  simT += dt;
}

function loadWeapon(w) {
  if (W) scene.remove(W.root);
  const model = w.build();
  const g = model.group;
  const root = new THREE.Group();
  root.add(g);
  scene.add(root);
  W = { def: w, model, g, root };
  reloading = false; simT = 0; playing = false; pendingSeek = -1;
  if (fp) { W.g.position.copy(w.cfg.hipPosition); W.g.rotation.copy(w.cfg.hipRotation); }
  updatePlayBtn();
  document.querySelectorAll('.wbtn').forEach((b) => b.classList.toggle('on', b.dataset.id === w.id));
  status.textContent = w.lb + ' · recarga ' + dur().toFixed(2) + 's';
  timeline.value = 0;
  updateTline();
}

function triggerReload() {
  if (!W?.g.triggerReload) return;
  W.g.triggerReload();
  reloading = true; simT = 0; playing = true;
  simDur = dur(); replayFn = () => W.g.triggerReload();
  updatePlayBtn();
}

function fire(kind) {
  const fn = kind === 'stab' ? W?.g.triggerStab : W?.g.triggerFire;
  if (!fn) return;
  fn.call(W.g);
  reloading = true; simT = 0; playing = true;
  simDur = kind === 'stab' ? 0.55 : 0.4;
  replayFn = () => fn.call(W.g);
  updatePlayBtn();
}

function stepFrame(dir) {
  if (!reloading) triggerReload(), (playing = false), updatePlayBtn();
  if (dir > 0 && simT < simDur) step(DT);
  if (dir < 0 && simT > 0) seekTo(simT - DT);
  updateTline();
}

// seek determinístico: pra trás = reconstrói e avança até o alvo
function seekTo(target) {
  const d = simDur;
  target = Math.max(0, Math.min(d, target));
  if (!reloading || target < simT) {
    const wasPlaying = playing;
    const kind = replayFn;
    loadWeapon(W.def);
    if (kind) { kind(); replayFn = kind; } else W.g.triggerReload();
    reloading = true;
    playing = wasPlaying;
  }
  let guard = 0;
  while (simT < target - 1e-9 && guard++ < 5000) step(Math.min(DT, target - simT));
  updateTline();
}

timeline.addEventListener('input', () => {
  pendingSeek = (timeline.value / 1000) * simDur;
  const target = pendingSeek;
  if (target >= simT) { seekTo(target); pendingSeek = -1; }
});
timeline.addEventListener('change', () => {
  if (pendingSeek >= 0) { seekTo(pendingSeek); pendingSeek = -1; }
});

function updateTline() {
  const d = simDur;
  const t = reloading ? Math.min(1, simT / d) : 0;
  if (reloading) timeline.value = t * 1000;
  tline.textContent = reloading
    ? simT.toFixed(2) + 's / ' + d.toFixed(2) + 's · t ' + t.toFixed(3) + ' · f ' + Math.round(simT * 60)
    : 'em espera — aperte R ou ⏵';
}

addEventListener('keydown', (e) => {
  const k = e.key;
  if (k === ' ') { e.preventDefault(); if (reloading) { playing = !playing; updatePlayBtn(); } else triggerReload(); }
  else if (k === 'ArrowRight') stepFrame(1);
  else if (k === 'ArrowLeft') stepFrame(-1);
  else if (k === 'r' || k === 'R') triggerReload();
  else if (k === 'f' || k === 'F') fire('fire');
  else if (k === 't' || k === 'T') fire('stab');
  else if (k === 'e' || k === 'E') { if (W?.g.triggerEquip) { reloading = false; W.g.triggerEquip(); } }
});

const q = new URLSearchParams(location.search).get('w');
loadWeapon(WEAPONS.find((w) => w.id === q) || WEAPONS[0]);

let last = performance.now();
renderer.setAnimationLoop(() => {
  resize();
  const now = performance.now();
  const raw = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (playing && reloading) {
    step(raw * speed);
    if (simT >= simDur) {
      reloading = false; playing = false;
      updatePlayBtn();
      if (loop) { if (replayFn) replayFn(), (reloading = true), (simT = 0), (playing = true); else triggerReload(); }
    }
    updateTline();
  }
  if (fp) {
    camera.position.set(0, 0, 0);
    camera.lookAt(0, 0, -1);
  } else {
    orbit.update();
  }
  renderer.render(scene, camera);
});
