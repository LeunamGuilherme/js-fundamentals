import * as THREE from 'three';
import { buildGasMask, GM_DEFAULTS } from '../js/gasmask.js?v=7';

// ---------- cena ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.getElementById('view').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x14171c);

const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.01, 50);
const TARGET = new THREE.Vector3(0, 0.16, 0);
let camR = 0.62, camTheta = 0.35, camPhi = 1.32;

function updateCam() {
  camera.position.set(
    TARGET.x + camR * Math.sin(camPhi) * Math.sin(camTheta),
    TARGET.y + camR * Math.cos(camPhi),
    TARGET.z + camR * Math.sin(camPhi) * Math.cos(camTheta)
  );
  camera.lookAt(TARGET);
}
updateCam();

scene.add(new THREE.HemisphereLight(0xbcc6d4, 0x2a2620, 1.15));
const key = new THREE.DirectionalLight(0xfff2dd, 2.0);
key.position.set(0.7, 1.1, 1.0);
scene.add(key);
const rim = new THREE.DirectionalLight(0x88aaff, 0.9);
rim.position.set(-0.9, 0.4, -0.8);
scene.add(rim);

const grid = new THREE.GridHelper(1, 20, 0x2a2e36, 0x1c1f26);
grid.position.y = -0.02;
scene.add(grid);

// marcador da seleção
const selBox = new THREE.BoxHelper(new THREE.Object3D(), 0xffd24d);
selBox.visible = false;
scene.add(selBox);

// ---------- params + rebuild + undo ----------
const params = JSON.parse(JSON.stringify(GM_DEFAULTS));

// preset via URL: mask.html?p=ref carrega lab/params_ref.json
const PRESET = new URLSearchParams(location.search).get('p') || '';

// abas do lab — cada preset é uma versão editável separada (autosave próprio)
const PRESETS = [
  { id: '',    lb: 'MINHA' },
  { id: 'ref', lb: 'DEVIN · REF' },
];
{
  const tabsEl = document.getElementById('tabs');
  for (const p of PRESETS) {
    const b = document.createElement('button');
    b.textContent = p.lb;
    b.classList.toggle('active', p.id === PRESET);
    b.onclick = () => {
      const v = new URLSearchParams(location.search).get('v');
      location.href = 'mask.html' + (v ? '?v=' + v + (p.id ? '&p=' + p.id : '') : (p.id ? '?p=' + p.id : ''));
    };
    tabsEl.appendChild(b);
  }
}

// restaura o trabalho salvo (autosave separado por aba/preset)
const LS_KEY = 'gmlab_params_v1' + (PRESET ? '_' + PRESET : '');
let presetRev = 0;
let presetLoaded = Promise.resolve();
if (PRESET) {
  presetLoaded = fetch('./params_' + PRESET + '.json')
    .then((r) => r.json())
    .then((d) => {
      presetRev = d._rev || 0;
      for (const k of Object.keys(GM_DEFAULTS)) {
        if (d[k] !== undefined) params[k] = d[k];
      }
    })
    .catch(() => {});
}
// autosave do usuário tem prioridade — exceto quando o preset traz _rev maior (atualização do autor)
const initDone = presetLoaded.then(() => {
  try {
    const saved = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
    const savedRev = (saved && saved.__rev) || 0;
    if (saved && savedRev >= presetRev) {
      for (const k of Object.keys(GM_DEFAULTS)) {
        if (saved[k] !== undefined) params[k] = saved[k];
      }
    } else {
      localStorage.setItem(LS_KEY, JSON.stringify({ __rev: presetRev }));
    }
  } catch {}
  history[0] = JSON.stringify(params);
});

function saveLocal() {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify({ ...params, __rev: presetRev }));
    const el = document.getElementById('savedTag');
    if (el) el.textContent = 'salvo ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  } catch {}
}

let gmGroup = null;
// seleção: { kind:'cx', i } | { kind:'gm', name } | null
let sel = null;
// multi-seleção (shift+click) — usada pelo Ctrl+J
let selSet = [];

function selKey(s) { return s.kind === 'cx' ? 'cx:' + s.i : 'gm:' + s.name; }
function inSelSet(s) { return selSet.some((x) => selKey(x) === selKey(s)); }

const history = [JSON.stringify(params)];
let histIndex = 0;

function pushHistory() {
  history.length = histIndex + 1;
  history.push(JSON.stringify(params));
  if (history.length > 120) history.shift();
  histIndex = history.length - 1;
  saveLocal();
}

function syncBoundInputs() {
  for (const b of bound) {
    const v = get(b.path);
    if (b.type === 'check') b.inp.checked = v;
    else if (b.type === 'color') b.inp.value = '#' + v.toString(16).padStart(6, '0');
    else { b.inp.value = v; b.val.textContent = (+v).toFixed(3); }
  }
}

function restore(idx) {
  const snap = JSON.parse(history[idx]);
  for (const k of Object.keys(params)) delete params[k];
  Object.assign(params, snap);
  sel = null;
  rebuild();
  buildSelEditor();
  syncBoundInputs();
}

addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (!(e.ctrlKey || e.metaKey)) {
    // delete / backspace apaga a seleção (mesmo da borracha)
    if ((k === 'delete' || k === 'backspace') && sel) {
      e.preventDefault();
      deleteSel();
    }
    return;
  }
  if (k === 'z' && !e.shiftKey) {
    e.preventDefault();
    if (histIndex > 0) { histIndex--; restore(histIndex); }
  } else if (k === 'y' || (k === 'z' && e.shiftKey)) {
    e.preventDefault();
    if (histIndex < history.length - 1) { histIndex++; restore(histIndex); }
  } else if (k === 'c') {
    copySel();
  } else if (k === 'v') {
    pasteClone();
  } else if (k === 'i') {
    e.preventDefault();
    joinSel();
  }
});

// Ctrl+I: junta as peças custom selecionadas num grupo só
function joinSel() {
  const items = selSet.filter((s) => s.kind === 'cx');
  if (items.length < 2) return;
  const idxs = items.map((s) => s.i).sort((a, b) => b - a);
  const parts = idxs.map((i) => params.custom[i]).reverse();
  for (const i of idxs) params.custom.splice(i, 1);
  // origem = centro médio das posições
  const c = [0, 0, 0];
  parts.forEach((p) => { c[0] += p.pos[0]; c[1] += p.pos[1]; c[2] += p.pos[2]; });
  c[0] /= parts.length; c[1] /= parts.length; c[2] /= parts.length;
  const children = parts.map((p) => ({ ...p, pos: p.pos.map((v, k) => v - c[k]) }));
  params.custom.push({ type: 'group', pos: c, rot: [0, 0, 0], size: 1, scl: [1, 1, 1], children });
  sel = { kind: 'cx', i: params.custom.length - 1 };
  selSet = [sel];
  rebuild();
  buildSelEditor();
  pushHistory();
}

// apaga a seleção atual (peça custom = remove; nativa = esconde)
function deleteSel() {
  if (!sel) return;
  if (sel.kind === 'cx') {
    params.custom.splice(sel.i, 1);
  } else if (!params.hidden.includes(sel.name)) {
    params.hidden.push(sel.name);
  }
  sel = null;
  rebuild();
  buildSelEditor();
  pushHistory();
}

// ---------- copiar / colar ----------
let clipboard = null;
const hoverNdc = new THREE.Vector2(0, 0);
// peças nativas → tipo custom equivalente ao colar
const NATIVE_CLONE_MAP = { GM_Filter: 'filter', GM_EyeL: 'goggles', GM_EyeR: 'goggles' };

function copySel() {
  if (!sel) return;
  if (sel.kind === 'cx') {
    clipboard = JSON.parse(JSON.stringify(params.custom[sel.i]));
    delete clipboard.pos;
  } else if (NATIVE_CLONE_MAP[sel.name]) {
    clipboard = { type: NATIVE_CLONE_MAP[sel.name], size: DEFAULT_SIZE[NATIVE_CLONE_MAP[sel.name]], color: params.colors.mask, rot: [0, 0, 0] };
  } else return;
  navigator.clipboard.writeText(JSON.stringify(clipboard)).catch(() => {});
}

function pasteClone() {
  if (!clipboard) return;
  // cola na superfície sob o cursor; sem hit → offset do original
  ray.setFromCamera(hoverNdc, camera);
  const hits = ray.intersectObjects(gmGroup.children, true).filter((h) => visibleDeep(h.object));
  let pos;
  if (hits[0]) {
    pos = hitLocal(hits[0], 0.004).toArray();
  } else {
    const p = selPos() || [0, 0.15, 0.15];
    pos = [p[0] + 0.015, p[1] + 0.015, p[2]];
  }
  const clone = JSON.parse(JSON.stringify(clipboard));
  clone.pos = pos;
  params.custom.push(clone);
  sel = { kind: 'cx', i: params.custom.length - 1 };
  rebuild();
  buildSelEditor();
  pushHistory();
}

function rebuild() {
  if (gmGroup) {
    gmGroup.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    scene.remove(gmGroup);
  }
  gmGroup = buildGasMask(params);
  scene.add(gmGroup);
  refreshSelBox();
  renderPartsList();
}

function get(path) {
  return path.split('.').reduce((o, k) => o[k], params);
}
function set(path, v) {
  const ks = path.split('.');
  const last = ks.pop();
  ks.reduce((o, k) => o[k], params)[last] = v;
}

function selObject() {
  if (!sel || !gmGroup) return null;
  const nm = sel.kind === 'cx' ? 'GM_CX_' + sel.i : sel.name;
  return gmGroup.getObjectByName(nm) || null;
}

function refreshSelBox() {
  const o = selObject();
  if (o) { selBox.setFromObject(o); selBox.visible = true; }
  else selBox.visible = false;
}

// peças cuja posição é dirigida por params do painel — arrastar escreve neles
const POS_WRITE_MAP = { GM_Filter: 'filter', GM_ValveL: 'valveL', GM_ValveR: 'valveR' };
// mudança de painel nesses grupos limpa moves conflitantes
const PARAM_MOVE_KEYS = {
  filter: ['GM_Filter'], snout: ['GM_Snout'], valveL: ['GM_ValveL'], valveR: ['GM_ValveR'],
  eye: ['GM_EyeL', 'GM_EyeR'], face: ['GM_Face'], jaw: ['GM_Jaw'],
  hood: ['GM_Hood', 'GM_NeckCover', 'GM_Chin'],
};

// posição atual da seleção (no espaço do headGroup)
function selPos() {
  if (!sel) return null;
  if (sel.kind === 'cx') return params.custom[sel.i].pos;
  const g = POS_WRITE_MAP[sel.name];
  if (g) return [params[g].x, params[g].y, params[g].z];
  const mv = params.moves[sel.name];
  if (mv) return mv;
  const o = selObject();
  return o ? o.position.toArray() : null;
}

function setSelPos(v) {
  if (!sel) return;
  if (sel.kind === 'cx') { params.custom[sel.i].pos = [...v]; return; }
  const g = POS_WRITE_MAP[sel.name];
  if (g) {
    params[g].x = v[0]; params[g].y = v[1]; params[g].z = v[2];
    delete params.moves[sel.name];
  } else {
    params.moves[sel.name] = [...v];
  }
}

// ---------- ferramentas ----------
const TOOLS = [
  { id: 'orbit',    ic: '⟳',  lb: 'órbita' },
  { id: 'select',   ic: '⇖',  lb: 'mover' },
  { id: 'brush',    ic: '✦',  lb: 'pincel' },
  { id: 'eraser',   ic: '⌫',  lb: 'borracha' },
  'sep',
  { id: 'sphere',   ic: '●',  lb: 'bola' },
  { id: 'torus',    ic: '◎',  lb: 'aro' },
  { id: 'cylinder', ic: '▮',  lb: 'cilindro' },
  { id: 'box',      ic: '■',  lb: 'caixa' },
  'sep',
  { id: 'goggles',  ic: '∞',  lb: 'óculos' },
  { id: 'filter',   ic: '◍',  lb: 'filtro' },
];
const PLACE_TOOLS = new Set(['sphere', 'torus', 'cylinder', 'box', 'goggles', 'filter']);
const DEFAULT_SIZE = { sphere: 0.012, torus: 0.03, cylinder: 0.014, box: 0.02, goggles: 1.0, filter: 1.0 };
let tool = 'orbit';
let brushSize = 0.008;

const toolsEl = document.getElementById('tools');
const toolBtns = {};
for (const t of TOOLS) {
  if (t === 'sep') {
    const s = document.createElement('div');
    s.className = 'sep';
    toolsEl.appendChild(s);
    continue;
  }
  const b = document.createElement('button');
  b.className = 'tbtn';
  b.innerHTML = `<span class="ic">${t.ic}</span>${t.lb}`;
  b.onclick = () => setTool(t.id);
  toolsEl.appendChild(b);
  toolBtns[t.id] = b;
}
const brushCtl = document.createElement('div');
brushCtl.id = 'brushctl';
brushCtl.innerHTML = `<input type="range" min="0.003" max="0.025" step="0.001" value="${brushSize}">`;
brushCtl.querySelector('input').oninput = (e) => (brushSize = +e.target.value);
toolsEl.appendChild(brushCtl);

function setTool(id) {
  tool = id;
  for (const k in toolBtns) toolBtns[k].classList.toggle('active', k === id);
  brushCtl.style.display = id === 'brush' ? 'block' : 'none';
  renderer.domElement.style.cursor = id === 'orbit' ? 'grab' : 'crosshair';
}
setTool('orbit');

// ---------- picking ----------
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const dragPlane = new THREE.Plane();
const _v3 = new THREE.Vector3();
let drag = null, painting = false, lastBlob = null;

function visibleDeep(o) {
  while (o) { if (o.visible === false) return false; o = o.parent; }
  return true;
}

function pick(e) {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObjects(gmGroup.children, true).filter((h) => visibleDeep(h.object));
  return hits[0] || null;
}

function hitLocal(hit, offset = 0) {
  const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
  const p = hit.point.clone().addScaledVector(n, offset);
  return gmGroup.worldToLocal(p);
}

// sobe a hierarquia até um nó nomeado GM_*
function gmNodeOf(obj) {
  let o = obj;
  while (o) {
    if (o.name && o.name.startsWith('GM_')) return o;
    o = o.parent;
  }
  return null;
}

// ---------- ações das ferramentas ----------
function placePart(e) {
  const hit = pick(e);
  if (!hit) return;
  const pos = hitLocal(hit, 0.004).toArray();
  params.custom.push({ type: tool, pos, rot: [0, 0, 0], size: DEFAULT_SIZE[tool], color: 0x25292b });
  sel = { kind: 'cx', i: params.custom.length - 1 };
  rebuild();
  buildSelEditor();
  pushHistory();
}

function paintAt(e) {
  const hit = pick(e);
  if (!hit) return;
  const p = hitLocal(hit, brushSize * 0.4);
  if (lastBlob && p.distanceTo(lastBlob) < brushSize * 0.9) return;
  lastBlob = p.clone();
  params.custom.push({ type: 'blob', pos: p.toArray(), rot: [0, 0, 0], size: brushSize, color: params.colors.mask });
  sel = { kind: 'cx', i: params.custom.length - 1 };
  rebuild();
}

function eraseAt(e) {
  const hit = pick(e);
  if (!hit) return;
  const node = gmNodeOf(hit.object);
  if (!node) return;
  if (node.name.startsWith('GM_CX_')) {
    const i = node.userData.customIndex;
    params.custom.splice(i, 1);
    if (sel && sel.kind === 'cx') {
      if (sel.i === i) sel = null;
      else if (sel.i > i) sel.i--;
    }
  } else if (!params.hidden.includes(node.name)) {
    params.hidden.push(node.name);
    if (sel && sel.kind === 'gm' && sel.name === node.name) sel = null;
  }
  rebuild();
  buildSelEditor();
}

// ---------- pointer ----------
renderer.domElement.addEventListener('pointerdown', (e) => {
  if (e.button === 2) { drag = { x: e.clientX, y: e.clientY, pan: true }; return; }
  if (e.button !== 0) return;
  if (tool === 'orbit') { drag = { x: e.clientX, y: e.clientY }; return; }
  if (tool === 'select') {
    const hit = pick(e);
    const node = hit ? gmNodeOf(hit.object) : null;
    if (node) {
      sel = node.name.startsWith('GM_CX_')
        ? { kind: 'cx', i: node.userData.customIndex }
        : { kind: 'gm', name: node.name };
      // ctrl+click alterna na multi-seleção
      if (e.ctrlKey) {
        if (inSelSet(sel)) selSet = selSet.filter((x) => selKey(x) !== selKey(sel));
        else selSet.push(sel);
      } else {
        selSet = [sel];
      }
      refreshSelBox();
      renderPartsList();
      buildSelEditor();
      drag = { x: e.clientX, y: e.clientY, move: true };
      node.getWorldPosition(_v3);
      dragPlane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()).negate(), _v3);
    } else {
      sel = null;
      if (!e.ctrlKey) selSet = [];
      refreshSelBox();
      renderPartsList();
      buildSelEditor();
      drag = { x: e.clientX, y: e.clientY };
    }
    return;
  }
  if (tool === 'brush') { painting = true; lastBlob = null; paintAt(e); return; }
  if (tool === 'eraser') { painting = true; eraseAt(e); return; }
  if (PLACE_TOOLS.has(tool)) placePart(e);
});

addEventListener('pointermove', (e) => {
  hoverNdc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  if (painting) {
    if (tool === 'brush') paintAt(e);
    else if (tool === 'eraser') eraseAt(e);
    return;
  }
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (drag.move && sel) {
    ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const p = new THREE.Vector3();
    if (ray.ray.intersectPlane(dragPlane, p)) {
      setSelPos(gmGroup.worldToLocal(p).toArray());
      rebuild();
      refreshSelEditor();
    }
    return;
  }
  drag.x = e.clientX; drag.y = e.clientY;
  if (drag.pan) {
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0);
    const up = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 1);
    TARGET.addScaledVector(right, -dx * 0.0012).addScaledVector(up, dy * 0.0012);
  } else {
    camTheta -= dx * 0.006;
    camPhi = Math.max(0.15, Math.min(Math.PI - 0.15, camPhi - dy * 0.006));
  }
  updateCam();
});

addEventListener('pointerup', () => {
  if (painting || (drag && drag.move)) pushHistory();
  drag = null;
  painting = false;
});
renderer.domElement.addEventListener('wheel', (e) => {
  camR = Math.max(0.2, Math.min(2.5, camR + e.deltaY * 0.0005));
  updateCam();
});
renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// ---------- UI painel direito ----------
const UI = [
  ['CAPUZ (BALACLAVA)', [
    ['check', 'visível', 'hood.visible'],
    ['color', 'cor', 'hood.color'],
    ['num', 'largura', 'hood.sx', 0.7, 1.3],
    ['num', 'altura', 'hood.sy', 0.8, 1.5],
  ]],
  ['FACE', [
    ['num', 'raio', 'face.r', 0.08, 0.16, 0.001],
    ['num', 'largura', 'face.sx', 0.7, 1.4],
    ['num', 'altura', 'face.sy', 0.7, 1.4],
    ['num', 'profund.', 'face.sz', 0.7, 1.5],
    ['num', 'pos Y', 'face.y', 0.10, 0.20],
    ['num', 'pos Z', 'face.z', -0.03, 0.06],
  ]],
  ['QUEIXO', [
    ['num', 'pos Y', 'jaw.y', 0.05, 0.13],
    ['num', 'pos Z', 'jaw.z', 0.0, 0.08],
    ['num', 'rotação', 'jaw.rotX', -0.3, 0.6],
  ]],
  ['OLHOS', [
    ['num', 'espaço', 'eye.spacing', 0.03, 0.07],
    ['num', 'pos Y', 'eye.y', 0.14, 0.21],
    ['num', 'pos Z', 'eye.z', 0.10, 0.17],
    ['num', 'ângulo', 'eye.tilt', 0, 0.4],
    ['num', 'aro', 'eye.rimR', 0.03, 0.06, 0.001],
    ['num', 'lente', 'eye.lensR', 0.024, 0.05, 0.001],
    ['num', 'globo', 'eye.eyeballR', 0.015, 0.035, 0.001],
    ['num', 'largura', 'eye.squashX', 0.6, 1.8],
    ['num', 'altura', 'eye.squashY', 0.6, 1.5],
  ]],
  ['FOCINHO', [
    ['num', 'pos Y', 'snout.y', 0.09, 0.15],
    ['num', 'pos Z', 'snout.z', 0.10, 0.18],
    ['num', 'rotação', 'snout.rotX', -0.3, 0.4],
    ['num', 'escala', 'snout.scale', 0.6, 1.6],
  ]],
  ['FILTRO', [
    ['num', 'pos X', 'filter.x', -0.06, 0.08],
    ['num', 'pos Y', 'filter.y', 0.0, 0.10],
    ['num', 'pos Z', 'filter.z', 0.11, 0.19],
    ['num', 'rot X', 'filter.rotX', -0.4, 1.2],
    ['num', 'rot Z', 'filter.rotZ', -0.6, 0.8],
    ['num', 'raio', 'filter.r', 0.03, 0.07, 0.001],
    ['num', 'altura', 'filter.h', 0.04, 0.11, 0.001],
  ]],
  ['VÁLVULAS', [
    ['num', 'esq. X', 'valveL.x', -0.09, -0.02],
    ['num', 'dir. X', 'valveR.x', 0.02, 0.09],
    ['num', 'pos Y', 'valveL.y', 0.06, 0.13],
  ]],
  ['CORES', [
    ['check', 'correias', 'straps.visible'],
    ['color', 'máscara', 'colors.mask'],
    ['color', 'aros', 'colors.trim'],
    ['color', 'filtro', 'colors.filter'],
    ['color', 'lentes', 'colors.glass'],
    ['num', 'opacidade', 'colors.glassOpacity', 0, 1],
    ['num', 'brilho', 'colors.glassGlow', 0, 1],
    ['color', 'correias', 'colors.strap'],
    ['color', 'rebites', 'colors.rivet'],
    ['color', 'olho', 'colors.eyeWhite'],
    ['color', 'íris', 'colors.iris'],
  ]],
];

const controlsEl = document.getElementById('controls');
const bound = [];

for (const [title, rows] of UI) {
  const h = document.createElement('h2');
  h.textContent = title;
  controlsEl.appendChild(h);
  for (const [type, label, path, min, max, step] of rows) {
    const row = document.createElement('div');
    row.className = 'row';
    const lb = document.createElement('label');
    lb.textContent = label;
    row.appendChild(lb);
    if (type === 'check') {
      const inp = document.createElement('input');
      inp.type = 'checkbox';
      inp.checked = get(path);
      inp.oninput = () => { set(path, inp.checked); rebuild(); };
      inp.onchange = () => pushHistory();
      row.appendChild(inp);
      bound.push({ inp, path, type });
    } else if (type === 'color') {
      const inp = document.createElement('input');
      inp.type = 'color';
      inp.value = '#' + get(path).toString(16).padStart(6, '0');
      inp.oninput = () => { set(path, parseInt(inp.value.slice(1), 16)); rebuild(); };
      inp.onchange = () => pushHistory();
      row.appendChild(inp);
      bound.push({ inp, path, type });
    } else {
      const inp = document.createElement('input');
      inp.type = 'range';
      inp.min = min; inp.max = max; inp.step = step || 0.002;
      inp.value = get(path);
      const val = document.createElement('span');
      val.className = 'val';
      val.textContent = (+get(path)).toFixed(3);
      inp.oninput = () => {
        const v = +inp.value; set(path, v); val.textContent = v.toFixed(3);
        (PARAM_MOVE_KEYS[path.split('.')[0]] || []).forEach((nm) => delete params.moves[nm]);
        rebuild();
      };
      inp.onchange = () => pushHistory();
      row.appendChild(inp);
      row.appendChild(val);
      bound.push({ inp, val, path, type });
    }
    controlsEl.appendChild(row);
  }
}

// ---------- lista de peças + editor da selecionada ----------
const partsTitle = document.createElement('h2');
partsTitle.textContent = 'PEÇAS';
const partsList = document.createElement('div');
const selEditor = document.createElement('div');
controlsEl.appendChild(partsTitle);
controlsEl.appendChild(partsList);
controlsEl.appendChild(selEditor);

const TYPE_LB = { sphere: 'bola', torus: 'aro', cylinder: 'cilindro', box: 'caixa', goggles: 'óculos', filter: 'filtro', blob: 'traço', group: 'grupo' };

function renderPartsList() {
  partsList.innerHTML = '';
  let any = false;
  params.custom.forEach((cp, i) => {
    any = true;
    const row = document.createElement('div');
    row.className = 'row';
    row.style.cursor = 'pointer';
    const inSet = selSet.some((x) => x.kind === 'cx' && x.i === i);
    row.style.color = sel && sel.kind === 'cx' && sel.i === i ? '#ffd24d' : (inSet ? '#7dff9b' : '#9aa2ae');
    row.textContent = `${TYPE_LB[cp.type] || cp.type} ${i}`;
    row.onclick = () => { sel = { kind: 'cx', i }; refreshSelBox(); renderPartsList(); buildSelEditor(); };
    const del = document.createElement('span');
    del.textContent = ' ✕';
    del.style.color = '#ff6b6b';
    del.onclick = (e) => {
      e.stopPropagation();
      params.custom.splice(i, 1);
      if (sel && sel.kind === 'cx') {
        if (sel.i === i) sel = null;
        else if (sel.i > i) sel.i--;
      }
      rebuild();
      buildSelEditor();
      pushHistory();
    };
    row.appendChild(del);
    partsList.appendChild(row);
  });
  // peças nativas apagadas — restaurar
  params.hidden.forEach((nm) => {
    any = true;
    const row = document.createElement('div');
    row.className = 'row';
    row.style.cursor = 'pointer';
    row.style.color = '#5d6b7d';
    row.textContent = nm + ' (apagada)';
    const res = document.createElement('span');
    res.textContent = ' ↺';
    res.style.color = '#7dff9b';
    res.title = 'restaurar';
    res.onclick = (e) => {
      e.stopPropagation();
      params.hidden.splice(params.hidden.indexOf(nm), 1);
      rebuild();
      pushHistory();
    };
    row.appendChild(res);
    partsList.appendChild(row);
  });
  partsTitle.style.display = any ? 'block' : 'none';
}

const selFields = [];
function buildSelEditor() {
  selEditor.innerHTML = '';
  selFields.length = 0;
  if (!sel) return;
  const h = document.createElement('h2');
  h.textContent = 'SELECIONADA';
  selEditor.appendChild(h);
  const mk = (label, val, apply, min, max, step = 0.001) => {
    const row = document.createElement('div');
    row.className = 'row';
    const lb = document.createElement('label');
    lb.textContent = label;
    row.appendChild(lb);
    const inp = document.createElement('input');
    inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; inp.value = val;
    const vEl = document.createElement('span');
    vEl.className = 'val'; vEl.textContent = (+val).toFixed(3);
    inp.oninput = () => { apply(+inp.value); vEl.textContent = (+inp.value).toFixed(3); rebuild(); };
    inp.onchange = () => pushHistory();
    row.appendChild(inp); row.appendChild(vEl);
    selEditor.appendChild(row);
    selFields.push({ inp, vEl, key: label });
  };
  const pos = selPos() || [0, 0, 0];
  mk('x', pos[0], (v) => { const p = selPos() || [0,0,0]; p[0] = v; setSelPos(p); }, -0.15, 0.3);
  mk('y', pos[1], (v) => { const p = selPos() || [0,0,0]; p[1] = v; setSelPos(p); }, -0.15, 0.3);
  mk('z', pos[2], (v) => { const p = selPos() || [0,0,0]; p[2] = v; setSelPos(p); }, -0.15, 0.3);

  // dimensões reais (AABB) — editar escala a peça por eixo
  const selObj = selObject();
  if (selObj) {
    const h2 = document.createElement('h2');
    h2.textContent = 'DIMENSÕES';
    selEditor.appendChild(h2);
    const size = new THREE.Box3().setFromObject(selObj).getSize(new THREE.Vector3());
    ['x', 'y', 'z'].forEach((ax, ai) => {
      const row = document.createElement('div');
      row.className = 'row';
      const lb = document.createElement('label');
      lb.textContent = 'dim ' + ax;
      row.appendChild(lb);
      const inp = document.createElement('input');
      inp.type = 'number';
      inp.step = '0.001';
      inp.value = size.getComponent(ai).toFixed(3);
      inp.style.cssText = 'width:78px;background:#0a0c0f;color:#ffd24d;border:1px solid #2a2e36;font:11px monospace;padding:2px 4px';
      inp.onchange = () => {
        const target = Math.max(0.0005, +inp.value || size.getComponent(ai));
        const factor = target / size.getComponent(ai);
        if (sel.kind === 'cx') {
          const cp = params.custom[sel.i];
          cp.scl = cp.scl || [1, 1, 1];
          cp.scl[ai] *= factor;
        } else {
          params.scales[sel.name] = params.scales[sel.name] || selObj.scale.toArray();
          params.scales[sel.name][ai] *= factor;
        }
        rebuild();
        buildSelEditor();
        pushHistory();
      };
      row.appendChild(inp);
      selEditor.appendChild(row);
    });
  }

  if (sel.kind === 'cx') {
    const cp = params.custom[sel.i];
    mk('tamanho', cp.size, (v) => (cp.size = v), 0.002, cp.type === 'goggles' || cp.type === 'filter' ? 2.5 : 0.08);
    mk('rot Y', cp.rot[1], (v) => (cp.rot[1] = v), -3.2, 3.2, 0.02);
    const crow = document.createElement('div');
    crow.className = 'row';
    const clb = document.createElement('label');
    clb.textContent = 'cor';
    crow.appendChild(clb);
    const cinp = document.createElement('input');
    cinp.type = 'color';
    cinp.value = '#' + (cp.color ?? 0x25292b).toString(16).padStart(6, '0');
    cinp.oninput = () => { cp.color = parseInt(cinp.value.slice(1), 16); rebuild(); };
    cinp.onchange = () => pushHistory();
    crow.appendChild(cinp);
    selEditor.appendChild(crow);
  } else {
    const info = document.createElement('div');
    info.className = 'row';
    info.style.color = '#59616e';
    info.textContent = sel.name;
    selEditor.appendChild(info);
  }
}

function refreshSelEditor() {
  if (!sel) return;
  syncBoundInputs();
  const pos = selPos() || [0, 0, 0];
  selFields.forEach((f) => {
    if (f.key === 'x') f.inp.value = f.vEl.textContent = pos[0].toFixed(3);
    else if (f.key === 'y') f.inp.value = f.vEl.textContent = pos[1].toFixed(3);
    else if (f.key === 'z') f.inp.value = f.vEl.textContent = pos[2].toFixed(3);
  });
}

// ---------- botões ----------
const outEl = document.getElementById('out');

function diffParams() {
  const d = {};
  for (const k of Object.keys(GM_DEFAULTS)) {
    if (Array.isArray(GM_DEFAULTS[k])) {
      if (params[k].length) d[k] = params[k];
      continue;
    }
    const sub = {};
    for (const sk of Object.keys(params[k])) {
      if (params[k][sk] !== GM_DEFAULTS[k][sk]) sub[sk] = params[k][sk];
    }
    if (Object.keys(sub).length) d[k] = sub;
  }
  return d;
}

document.getElementById('btnReset').onclick = () => {
  const fresh = JSON.parse(JSON.stringify(GM_DEFAULTS));
  for (const k of Object.keys(fresh)) params[k] = fresh[k];
  params.custom = [];
  params.hidden = [];
  params.moves = {};
  sel = null;
  syncBoundInputs();
  rebuild();
  buildSelEditor();
  pushHistory();
};

document.getElementById('btnCode').onclick = () => {
  const d = diffParams();
  outEl.value =
    '// Integração: em bot_operator.js substituir o bloco if (options.gasMask) por:\n' +
    '//   const gm = buildGasMask(options.gasMaskParams || GM_PARAMS);\n' +
    '//   gm.position.set(0, 0.52, 0); torsoGroup.add(gm);\n' +
    '//   (importar { buildGasMask } de ./gasmask.js)\n\n' +
    'const GM_PARAMS = ' + JSON.stringify(d, null, 2) + ';';
  outEl.select();
};

document.getElementById('btnCopy').onclick = () => {
  const d = diffParams();
  outEl.value = JSON.stringify(d, null, 2);
  navigator.clipboard.writeText(outEl.value).catch(() => {});
  outEl.select();
};

document.getElementById('btnSave').onclick = () => {
  const blob = new Blob([JSON.stringify(params, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'gasmask_params.json';
  a.click();
  URL.revokeObjectURL(a.href);
};

document.getElementById('btnLoad').onclick = () => document.getElementById('loadFile').click();
document.getElementById('loadFile').onchange = (e) => {
  const f = e.target.files[0];
  if (!f) return;
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const saved = JSON.parse(rd.result);
      for (const k of Object.keys(GM_DEFAULTS)) {
        if (saved[k] !== undefined) params[k] = saved[k];
      }
      sel = null;
      syncBoundInputs();
      rebuild();
      buildSelEditor();
      pushHistory();
    } catch (err) { outEl.value = 'ERRO ao ler arquivo: ' + err.message; }
    e.target.value = '';
  };
  rd.readAsText(f);
};

// ---------- loop ----------
initDone.then(() => rebuild());
renderer.setAnimationLoop(() => renderer.render(scene, camera));

// debug/teste
window.__gm = { params, scene, get gm() { return gmGroup; }, rebuild };
