// Zombies — FPS survival. Loop principal: cena, jogador, armas, zumbis, rounds, compras.
import * as THREE from 'three';
import { hud } from './js/hud.js';
import { createViewModel } from './js/viewmodel.js';
import { Zombie } from './js/zombie.js';
import { makePerkMachine, makeMysteryBox } from './js/machines.js';
import { PERKS, applyPerk } from './js/perks.js';
import { PackAPunchSystem } from './js/pap.js';
import { ZombiesMapManager } from './js/map.js';
import { playAK47Shot } from './js/ak47.js';
import { PumpShotgun } from './js/pumpShotgun.js';

// ---------- cena (crepúsculo — vibe CoD Zombies) ----------
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x3a4457);
scene.fog = new THREE.FogExp2(0x2b3342, 0.028);

const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.05, 200);
scene.add(camera);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = false;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0x8fa3c0, 0x4a4f45, 0.8));
const sun = new THREE.DirectionalLight(0xffe0b8, 1.0);
sun.position.set(30, 60, -20);
scene.add(sun);

// ---------- mapa (ZombiesMapManager: zonas, portas, wall buys, spawns, colisões) ----------
const map = new ZombiesMapManager(scene);
const obstacles = []; // AABBs extras {min:Vector3,max:Vector3} — mobília fora do manager

// ---------- compras ----------
// caixa misteriosa na âncora da calçada oeste
const mbox = makeMysteryBox(scene, {
  pos: [map.anchors.mysteryBox.x, 0.08, map.anchors.mysteryBox.z],
  price: 950,
  items: [
    { id: 'shotgun', name: 'OLYMPIA' },
    { id: 'xm4', name: 'XM4' },
    { id: 'mp5', name: 'MP5 SD' },
    { id: 'ffar', name: 'FFAR 1' },
    { id: 'pistol', name: 'GLOCK 19X' },
  ],
});
obstacles.push({
  min: new THREE.Vector3(map.anchors.mysteryBox.x - 0.5, 0, map.anchors.mysteryBox.z - 0.9),
  max: new THREE.Vector3(map.anchors.mysteryBox.x + 0.5, 0.95, map.anchors.mysteryBox.z + 0.9),
});

// Perks provisórios na calçada (serão movidos para Delegacia / Farmácia / Casas depois)
const perkMachines = [
  makePerkMachine(scene, { pos: [6.4, 1.23, 4], rotY: -Math.PI / 2, id: 'jugg', ...PERKS.jugg }),
  makePerkMachine(scene, { pos: [-6.4, 1.23, -6], rotY: Math.PI / 2, id: 'cola', ...PERKS.cola }),
  makePerkMachine(scene, { pos: [6.4, 1.23, -26], rotY: -Math.PI / 2, id: 'tap', ...PERKS.tap }),
];

// Pack-a-Punch: STANDBY — sistema carregado, máquina fora da cena (âncora 0,-50,0)
const papSys = new PackAPunchSystem();
const papMachine = papSys.createMachine();
papMachine.position.copy(map.anchors.packAPunch);

// ---------- jogador ----------
const player = {
  pos: map.anchors.playerSpawn.clone(), // 2º andar da Casa Spawn
  vel: new THREE.Vector3(),
  yaw: map.anchors.playerSpawnYaw || 0, // olhando direto p/ o armário
  pitch: -0.08,
  hp: 100, maxHp: 100,
  points: 0,
  radius: 0.45,
  crouch: false, sprinting: false, onGround: true,
  perks: new Set(),
  inventory: new Set(), // ferramentas/chaves (ex: 'crowbar')
};

// ---------- armas ----------
const weapons = {
  pistol: { name: 'GLOCK 19X', mag: 17, magSize: 17, reserve: 102, reserveMax: 102, damage: 24, fireInterval: 0.085, reloadTime: 1.45, auto: false, spread: 0.013, pellets: 1, recoil: 0.012, vm: 'pistol' },
  mp5: { name: 'MP5 SD', mag: 30, magSize: 30, reserve: Infinity, reserveMax: Infinity, damage: 26, fireInterval: 0.075, reloadTime: 2.1, auto: true, spread: 0.014, pellets: 1, recoil: 0.008, vm: 'mp5' },
  shotgun: { name: 'OLYMPIA', mag: 2, magSize: 2, reserve: 38, reserveMax: 38, damage: 26, fireInterval: 0.3, reloadTime: 1.5, auto: false, spread: 0.035, pellets: 8, recoil: 0.06, knockback: 0.14, vm: 'olympia' },
  xm4: { name: 'XM4', mag: 30, magSize: 30, reserve: 180, reserveMax: 180, damage: 34, fireInterval: 0.085, reloadTime: 1.85, auto: true, spread: 0.012, pellets: 1, recoil: 0.011, vm: 'xm4' },
  ffar: { name: 'FFAR 1', mag: 25, magSize: 25, reserve: 175, reserveMax: 175, damage: 30, fireInterval: 0.066, reloadTime: 1.95, auto: true, spread: 0.015, pellets: 1, recoil: 0.009, vm: 'ffar' },
  ak47: { name: 'AK-47', mag: 30, magSize: 30, reserve: 180, reserveMax: 180, damage: 42, fireInterval: 0.1, reloadTime: 2.25, auto: true, spread: 0.016, pellets: 1, recoil: 0.016, vm: 'ak47' },
  // M1887 pump-action: viewmodel externo (PumpShotgun) — recarga cartucho a cartucho
  pump: { name: 'M1887 TRENCH', mag: 6, magSize: 6, reserve: 30, reserveMax: 30, damage: 18, fireInterval: 0.7, reloadTime: 2.0, auto: false, spread: 0.045, pellets: 8, recoil: 0.05, knockback: 0.16, vm: 'pump' },
};

// viewmodel externo da M1887 (modelo/animações próprias; não usa js/viewmodel.js)
const pump = new PumpShotgun({ camera, magSize: 6, reserve: 30, pellets: 8 });
camera.add(pump.group);
pump.group.visible = false;
pump.events.fire = () => sfx(Math.random() < 0.5 ? 'b12_shot.wav' : 'b12_shot2.wav', 0.95);
pump.events.pumpBack = () => sfx('b12_open.wav', 0.55);
pump.events.pumpForward = () => sfx('b12_close.wav', 0.6);
pump.events.shellInsert = () => sfx('b12_shell.wav', 0.8);
pump.events.empty = () => { beep(320, 0.06, 0.05); tryReload(); };
pump.events.ammo = (m, r) => {
  weapons.pump.mag = m; weapons.pump.reserve = r;
  if (current === 'pump') hud.ammo(m, r);
};
// ids dos wall buys do mapa -> armas internas
const buyToWeapon = { olympia: 'shotgun', mp5: 'mp5', xm4: 'xm4', ffar1: 'ffar', ak47: 'ak47' };
const weaponSlots = { Digit1: 'pistol', Digit2: 'mp5', Digit3: 'shotgun', Digit4: 'ffar', Digit5: 'xm4', Digit6: 'ak47', Digit7: 'pump' };
// M1887 é a arma principal do teste atual — Glock segue no armário como secundária
let current = 'pump';
let owned = new Set(['pump']);
let fireTimer = 0, mouseDown = false, ads = false, triggerFree = true;
let recoilPitch = 0, regenWait = 0, regenTick = 0;

// ---------- zumbis / rounds ----------
const zombies = [];
let round = 0, toSpawn = 0, spawnTimer = 0, betweenT = 3;

function startRound(n) {
  round = n;
  toSpawn = 4 + n * 3;
  hud.round(n);
  hud.announce(`ROUND ${n}`);
}
function spawnZombie() {
  // nasce numa janela barricada aleatória das zonas destravadas
  const pts = map.getActiveSpawnPoints();
  const sp = pts[Math.floor(Math.random() * pts.length)];
  const z = new Zombie(scene, sp.pos, round);
  z.spawnWindow = sp.window;
  z.hasEnteredArena = false;
  z.isClimbingWindow = false;
  z.climbProgress = 0;
  z.root.traverse(o => { o.userData.zombie = z; });
  zombies.push(z);
}

// ---------- sangue (pool de voxels vermelhos) ----------
const bloodPool = [];
const bloodGeo = new THREE.BoxGeometry(0.055, 0.055, 0.055);
const bloodMat = new THREE.MeshBasicMaterial({ color: 0xa11212 });
function blood(point) {
  for (let i = 0; i < 4; i++) {
    let b = null;
    for (const c of bloodPool) if (!c.visible) { b = c; break; }
    if (!b) {
      if (bloodPool.length >= 48) return;
      b = new THREE.Mesh(bloodGeo, bloodMat);
      b.visible = false;
      b.userData.v = new THREE.Vector3();
      scene.add(b);
      bloodPool.push(b);
    }
    b.visible = true;
    b.position.copy(point);
    b.userData.v.set((Math.random() - 0.5) * 1.8, 1.2 + Math.random() * 1.4, (Math.random() - 0.5) * 1.8);
    b.userData.t = 0;
  }
}

// ---------- áudio sintetizado leve ----------
let actx = null;
function beep(freq, dur = 0.04, vol = 0.05, type = 'square') {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, actx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + dur);
    o.connect(g).connect(actx.destination);
    o.start(); o.stop(actx.currentTime + dur);
  } catch (e) { /* áudio indisponível */ }
}

// sfx de arquivo real (X16) — pool de Audio pra permitir tiros sobrepostos
const sfxPools = {};
function sfx(name, vol = 1) {
  try {
    const pool = sfxPools[name] || (sfxPools[name] = []);
    let el = pool.find(e => e.paused || e.ended);
    if (!el) {
      if (pool.length >= 4) return;
      el = new Audio('assets/sfx/' + name);
      pool.push(el);
    }
    el.volume = vol; el.currentTime = 0;
    el.play().catch(() => {});
  } catch (e) { /* áudio indisponível */ }
}

// ---------- power-ups (drop de zumbi) ----------
const powerups = [];
const puGeo = { ammo: new THREE.BoxGeometry(0.32, 0.2, 0.18), insta: new THREE.OctahedronGeometry(0.19) };
const puMat = new THREE.MeshBasicMaterial({ color: 0x2bff5a, fog: false });
const puGlowMat = new THREE.MeshBasicMaterial({ color: 0x2bff5a, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
let instaT = -1;
function spawnPowerup(pos) {
  const kind = Math.random() < 0.5 ? 'ammo' : 'insta';
  const core = new THREE.Mesh(puGeo[kind], puMat);
  const glow = new THREE.Mesh(puGeo[kind], puGlowMat);
  glow.scale.setScalar(1.6);
  const g = new THREE.Group();
  g.add(core, glow);
  g.position.copy(pos);
  g.position.y = 0.95;
  g.userData = { kind, t: 0 };
  scene.add(g);
  powerups.push(g);
}
function collectPowerup(kind) {
  if (kind === 'ammo') {
    for (const w of Object.values(weapons)) { w.mag = w.magSize; w.reserve = w.reserveMax; }
    pump.mag = weapons.pump.mag; pump.reserve = weapons.pump.reserve; // sincroniza munição interna do modelo
    if (current) hud.ammo(weapons[current].mag, weapons[current].reserve);
    hud.announce('MUNIÇÃO MÁXIMA', 1200);
  } else if (kind === 'insta') {
    instaT = 20;
    hud.announce('INSTA-KILL', 1200);
  }
  beep(660, 0.1, 0.06, 'triangle');
}

// ---------- controles ----------
const keys = {};
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'KeyR') tryReload();
  if (e.code === 'KeyX' && current !== 'pump') vm && vm.inspect();
  const slot = weaponSlots[e.code];
  if (slot && owned.has(slot)) switchWeapon(slot);
});

function switchWeapon(id) {
  if (id === current || !weapons[id] || !vm || vm.busy) return;
  if (current === 'pump' && pump.busy) return;
  current = id;
  const w = weapons[id];
  const isPump = w.vm === 'pump';
  vm.setWeapon(isPump ? null : w.vm);
  vm.setSlideLocked(false);
  pump.group.visible = isPump;
  hud.ammo(w.mag, w.reserve, w.name);
}
const slotOrder = ['pistol', 'ffar', 'mp5', 'shotgun', 'pump', 'xm4', 'ak47'];
addEventListener('wheel', e => {
  if (!document.pointerLockElement || !vm || vm.busy) return;
  const list = slotOrder.filter(id => owned.has(id));
  if (!list.length) return;
  const i = list.indexOf(current);
  switchWeapon(list[(i + (e.deltaY > 0 ? 1 : -1) + list.length) % list.length]);
}, { passive: true });
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('mousedown', e => {
  if (!document.pointerLockElement) return;
  if (e.button === 0) {
    mouseDown = true;
    // semi-auto (Glock / Olympia): um tiro por clique, gatilho trava até soltar
    const w = weapons[current];
    if (w && !w.auto && triggerFree) {
      triggerFree = false;
      if (fireTimer <= 0 && vm && !vm.busy && !(current === 'pump' && pump.busy)) { shoot(); fireTimer = w.fireInterval; }
    }
  }
  if (e.button === 2) { ads = true; hud.ads(true); }
});
addEventListener('mouseup', e => {
  if (e.button === 0) { mouseDown = false; triggerFree = true; }
  if (e.button === 2) { ads = false; hud.ads(false); }
});
addEventListener('contextmenu', e => e.preventDefault());
let mouseDX = 0, mouseDY = 0;
addEventListener('mousemove', e => {
  if (!document.pointerLockElement) return;
  mouseDX += e.movementX; mouseDY += e.movementY;
  if (current === 'pump') pump.addLookDelta(e.movementX, e.movementY);
  player.yaw -= e.movementX * 0.0021 * (ads ? 0.6 : 1);
  player.pitch = Math.max(-1.45, Math.min(1.45, player.pitch - e.movementY * 0.0021 * (ads ? 0.6 : 1)));
});
const startEl = document.getElementById('start');
if (location.search.includes('vm')) startEl.style.display = 'none';
// debug: ?papnear teleporta pra frente da máquina; ?papup=N aplica N tiers na arma atual
if (location.search.includes('papnear')) { player.pos.set(0, 0, -13.5); player.yaw = 0; player.points = 50000; }
window.__dbg = () => ({ pos: player.pos.toArray(), cam: camera.position.toArray(), hp: player.hp });
window.__hurt = (n = 20) => { player.hp -= n; regenWait = 4; regenTick = 0; hud.hp(player.hp, player.maxHp); };
let pendingPap = parseInt((location.search.match(/papup=(\d)/) || [])[1] || '0', 10);
startEl.addEventListener('click', () => {
  if (player.hp <= 0) { location.reload(); return; }
  document.body.requestPointerLock();
});
document.addEventListener('pointerlockchange', () => {
  if (!document.pointerLockElement && player.hp > 0) startEl.style.display = 'flex';
  else startEl.style.display = 'none';
});

// compra com F (tap = arma/perk, segurar = munição)
let fHoldT = -1, fUsed = false;
addEventListener('keydown', e => { if (e.code === 'KeyF' && fHoldT < 0) { fHoldT = 0; fUsed = false; } });
addEventListener('keyup', e => { if (e.code === 'KeyF') { if (!fUsed && fHoldT >= 0 && fHoldT < 0.55) tryBuy(false); fHoldT = -1; } });

function tryReload() {
  if (current === 'pump') { pump.reload(); return; } // recarga cartucho a cartucho é do próprio modelo
  const w = weapons[current];
  if (!vm || !w || w.mag >= w.magSize || w.reserve <= 0 || vm.busy) return;
  vm.reload(w.reloadTime);
  if (current === 'shotgun') {
    // recarga break-action: abre → shell → shell → tranca
    const rt = w.reloadTime * 1000;
    sfx('b12_open.wav', 0.9);
    setTimeout(() => sfx('b12_shell.wav', 0.9), rt * 0.32);
    setTimeout(() => sfx('b12_shell.wav', 0.9), rt * 0.52);
    setTimeout(() => sfx('b12_close.wav', 0.9), rt * 0.78);
  } else if (current === 'pistol' || current === 'xm4' || current === 'ffar') {
    // recarga: mag sai → mag entra → ferrolho/charging handle
    const rt = w.reloadTime * 1000;
    sfx('x16_magout.wav', 0.9);
    setTimeout(() => sfx('x16_magin.wav', 0.9), rt * 0.45);
    setTimeout(() => sfx('x16_rack.wav', 0.85), rt * 0.7);
  }
  setTimeout(() => {
    const need = w.magSize - w.mag, take = Math.min(need, w.reserve);
    w.mag += take; w.reserve -= take;
    if (current === 'pistol') vm.setSlideLocked(false);
    hud.ammo(w.mag, w.reserve);
  }, w.reloadTime * 1000);
}

function tryBuy(ammoOnly) {
  // itens de loot físico do mapa (armas, ferramentas, medkits, munição)
  for (const item of map.lootItems) {
    if (item.collected) continue;
    if (camera.position.distanceTo(item.position) < 2.4) {
      if (item.type === 'ammo' && !owned.has('pistol')) {
        hud.announce('REQUER GLOCK 19X (9MM)', 900);
        return;
      }
      item.collected = true;
      if (item.mesh) item.mesh.visible = false;

      if (item.type === 'weapon') {
        owned.add(item.weaponId);
        current = item.weaponId;
        const w = weapons[current];
        vm.setWeapon(w.vm === 'pump' ? null : w.vm);
        pump.group.visible = w.vm === 'pump';
        hud.ammo(w.mag, w.reserve, w.name);
        hud.announce(w.name, 900);
        sfx('x16_rack.wav', 0.85);
      } else if (item.type === 'tool') {
        player.inventory.add(item.toolId);
        hud.announce('PÉ DE CABRA COLETADO', 1000);
        beep(480, 0.08, 0.06, 'triangle');
      } else if (item.type === 'medkit') {
        player.hp = Math.min(player.maxHp, player.hp + item.heal);
        hud.hp(player.hp, player.maxHp);
        hud.announce('VIDA RECUPERADA', 900);
      } else if (item.type === 'ammo' && owned.has('pistol')) {
        weapons.pistol.reserve = Math.min(weapons.pistol.reserveMax, weapons.pistol.reserve + item.amount);
        if (current === 'pistol') hud.ammo(weapons.pistol.mag, weapons.pistol.reserve);
        hud.announce(`+${item.amount} MUNIÇÃO 9MM`, 900);
      }
      return;
    }
  }

  for (const d of map.doors) {
    if (d.isOpen || player.pos.distanceTo(d.position) >= 2.8) continue;
    if (map.tryOpenDoor(d, player.inventory, () => {
      hud.announce('PORTA ARROMBADA', 1000);
      beep(260, 0.14, 0.07, 'sawtooth');
    })) {
      return;
    }
  }

  // caixa misteriosa: abre (950) ou pega a arma sorteada
  if (mbox.group.position.distanceTo(player.pos) < 3.2) {
    if (mbox.state === 'offer') {
      const item = mbox.claim();
      if (item) {
        owned.add(item.id);
        current = item.id;
        const w = weapons[item.id];
        w.mag = w.magSize; w.reserve = w.reserveMax;
        vm.setWeapon(w.vm === 'pump' ? null : w.vm);
        pump.group.visible = w.vm === 'pump';
        vm.setSlideLocked(false);
        hud.ammo(w.mag, w.reserve, w.name);
        hud.announce(w.name, 900);
        beep(520, 0.09, 0.06, 'triangle');
      }
    } else if (!ammoOnly && mbox.state === 'idle' && player.points >= mbox.price) {
      player.points -= mbox.price;
      hud.points(player.points);
      mbox.tryOpen();
      beep(300, 0.12, 0.06, 'triangle');
    }
    return;
  }
  // pack-a-punch: aplica o próximo tier na arma atual (STANDBY: máquina fora da cena)
  if (current && papMachine.position.distanceTo(player.pos) < 3.0) {
    const w = weapons[current];
    const next = papSys.tiers[(w.papLevel || 0) + 1];
    if (next && player.points >= next.cost && vm) {
      player.points -= next.cost;
      papSys.upgradeWeapon(w);
      papSys.applyCamoToWeapon(vm.group, w.papLevel);
      papSys.playUpgradeSound(actx);
      hud.points(player.points);
      hud.ammo(w.mag, w.reserve, w.name);
      hud.announce(next.name, 1200);
    }
    return;
  }
  // janelas com tábuas faltando: reconstrói uma tábua por clique (+10 pts)
  for (const win of map.windows) {
    if (win.plankCount >= win.maxPlanks || player.pos.distanceTo(win.position) >= 3.2) continue;
    if (!ammoOnly) {
      map.repairWindowPlank(win, pts => {
        player.points += pts;
        hud.points(player.points);
      });
    }
    return;
  }
  for (const wb of map.wallBuys) {
    if (player.pos.distanceTo(wb.position) >= 3.2) continue;
    const wid = buyToWeapon[wb.weaponId];
    if (!wid) return;
    if (ammoOnly || owned.has(wid)) {
      const w = weapons[wid];
      if (owned.has(wid) && player.points >= wb.ammoCost && w.reserve < w.reserveMax) {
        player.points -= wb.ammoCost;
        w.reserve = w.reserveMax;
        if (wid === current) hud.ammo(w.mag, w.reserve);
        hud.points(player.points);
        hud.announce('MUNIÇÃO CHEIA', 900);
      }
    } else if (player.points >= wb.cost) {
      player.points -= wb.cost;
      owned.add(wid);
      current = wid;
      const w = weapons[wid];
      w.mag = w.magSize; w.reserve = w.reserveMax;
      vm.setWeapon(w.vm === 'pump' ? null : w.vm);
      pump.group.visible = w.vm === 'pump';
      vm.setSlideLocked(false);
      hud.points(player.points);
      hud.ammo(w.mag, w.reserve, w.name);
      hud.announce(w.name, 900);
    }
    return;
  }
  for (const pm of perkMachines) {
    if (pm.group.position.distanceTo(player.pos) >= 2.6) continue;
    if (!player.perks.has(pm.id) && player.points >= pm.price) {
      player.points -= pm.price;
      player.perks.add(pm.id);
      applyPerk(pm.id, player, weapons);
      hud.points(player.points);
      hud.perk(pm.icon, pm.color);
      if (current) hud.ammo(weapons[current].mag, weapons[current].reserve);
      hud.announce(pm.name.toUpperCase(), 900);
    }
    return;
  }
}

// ---------- tiro ----------
const raycaster = new THREE.Raycaster();
const _dir = new THREE.Vector3();
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3();
function shoot() {
  const w = weapons[current];
  if (current === 'pump') {
    if (vm && vm.busy) return;
    const dirs = pump.fire(); // null se ocupado/seco (events.empty cuida do reload)
    if (!dirs) return;
    recoilPitch += w.recoil;
    const origin = camera.getWorldPosition(new THREE.Vector3());
    for (const dir of dirs) {
      raycaster.set(origin, dir);
      raycaster.far = 60;
      const hits = raycaster.intersectObjects(zombies.filter(z => !z.dead).map(z => z.root), true);
      if (!hits.length) continue;
      const h = hits[0];
      const z = h.object.userData.zombie;
      if (!z) continue;
      const isHead = h.point.y > z.root.position.y + 1.5;
      if (w.knockback) z.root.position.addScaledVector(dir, w.knockback);
      const res = z.hit(instaT > 0 ? 9999 : w.damage, isHead);
      if (res === 'kill') {
        player.points += isHead ? 100 : 60;
        hud.hitmarker(true);
        beep(950, 0.04, 0.05);
        blood(h.point);
        if (Math.random() < 0.1) spawnPowerup(z.root.position);
      } else if (res === 'hit') {
        player.points += 10;
        hud.hitmarker(isHead);
        beep(isHead ? 1400 : 1900, 0.03, 0.035);
        blood(h.point);
      }
      hud.points(player.points);
    }
    hud.ammo(pump.mag, pump.reserve);
    return;
  }
  if (!w || w.mag <= 0 || (vm && vm.busy)) { if (w && w.mag <= 0) tryReload(); return; }
  w.mag--;
  if (current === 'pistol' || current === 'xm4' || current === 'ffar') sfx(Math.random() < 0.5 ? 'x16_shot.wav' : 'x16_shot2.wav', 0.75);
  else if (current === 'shotgun') sfx(Math.random() < 0.5 ? 'b12_shot.wav' : 'b12_shot2.wav', 0.9);
  else if (current === 'ak47') playAK47Shot();
  if (w.mag === 0 && current === 'pistol') vm.setSlideLocked(true);
  hud.ammo(w.mag, w.reserve);
  vm.shoot(w.recoil * 83);
  recoilPitch += w.recoil;

  const spread = w.spread * (ads ? 0.35 : 1);
  for (let i = 0; i < w.pellets; i++) {
    camera.getWorldDirection(_dir);
    _dir.x += (Math.random() - 0.5) * spread * 2;
    _dir.y += (Math.random() - 0.5) * spread * 2;
    _dir.z += (Math.random() - 0.5) * spread * 2;
    _dir.normalize();
    raycaster.set(camera.getWorldPosition(new THREE.Vector3()), _dir);
    raycaster.far = 120;
    const hits = raycaster.intersectObjects(zombies.filter(z => !z.dead).map(z => z.root), true);
    if (hits.length) {
      const h = hits[0];
      const z = h.object.userData.zombie;
      if (z) {
        const isHead = h.point.y > z.root.position.y + 1.5;
        if (w.knockback) z.root.position.addScaledVector(_dir, w.knockback);
        const res = z.hit(instaT > 0 ? 9999 : w.damage, isHead);
        if (res === 'kill') {
          player.points += isHead ? 100 : 60;
          hud.hitmarker(true);
          beep(950, 0.04, 0.05);
          blood(h.point);
          if (Math.random() < 0.1) spawnPowerup(z.root.position);
        } else if (res === 'hit') {
          player.points += 10;
          hud.hitmarker(isHead);
          beep(isHead ? 1400 : 1900, 0.03, 0.035);
          blood(h.point);
        }
        hud.points(player.points);
      }
    }
  }
}

// ---------- viewmodel ----------
let vm = null;

// ---------- loop ----------
const clock = new THREE.Clock();
const EYE = { stand: 1.68, crouch: 1.12 };
let eyeH = EYE.stand;
const fpsEl = document.getElementById('fps');
let fpsAcc = 0, fpsN = 0, fpsT = 0;

function collide() {
  const r = player.radius;
  player.pos.x = Math.max(-24, Math.min(24, player.pos.x));
  player.pos.z = Math.max(-42, Math.min(32, player.pos.z));
  map.resolveCollisions(player.pos, r);
  for (const o of obstacles) {
    const nx = Math.max(o.min.x, Math.min(o.max.x, player.pos.x));
    const nz = Math.max(o.min.z, Math.min(o.max.z, player.pos.z));
    const dx = player.pos.x - nx, dz = player.pos.z - nz;
    const d2 = dx * dx + dz * dz;
    if (d2 < r * r && player.pos.y < o.max.y - 0.2) {
      const d = Math.sqrt(d2) || 0.001;
      const push = (r - d) / d;
      player.pos.x += dx * push;
      player.pos.z += dz * push;
    }
  }
}

function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05);
  // contador de FPS (média a cada 0.5s)
  fpsAcc += dt; fpsN++; fpsT += dt;
  if (fpsT >= 0.5) {
    fpsEl.textContent = Math.round(fpsN / fpsAcc) + ' fps';
    fpsAcc = 0; fpsN = 0; fpsT = 0;
  }

  if ((document.pointerLockElement || location.search.includes('vm')) && player.hp > 0) {
    // movimento
    player.crouch = keys['KeyC'] || keys['ControlLeft'];
    player.sprinting = keys['ShiftLeft'] && !player.crouch && !ads;
    const spd = player.crouch ? 3.4 : player.sprinting ? 9.5 : 5.6;
    const f = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    const r = new THREE.Vector3(-f.z, 0, f.x);
    const mv = new THREE.Vector3();
    if (keys['KeyW']) mv.add(f);
    if (keys['KeyS']) mv.sub(f);
    if (keys['KeyD']) mv.add(r);
    if (keys['KeyA']) mv.sub(r);
    if (mv.lengthSq() > 0) mv.normalize().multiplyScalar(spd);
    player.pos.addScaledVector(mv, dt);

    // pulo + gravidade (chão varia: térreo 0, escada rampa, 2º andar 3.40)
    const groundY = map.getFloorHeight(player.pos);
    if (keys['Space'] && player.onGround) { player.vel.y = 4.6; player.onGround = false; }
    player.vel.y -= 12 * dt;
    player.pos.y += player.vel.y * dt;
    if (player.pos.y <= groundY) {
      player.pos.y = groundY;
      player.vel.y = 0;
      player.onGround = true;
    }

    collide();

    // tiro: segurar só dispara em armas automáticas (semi sai no mousedown)
    fireTimer -= dt;
    const w = weapons[current];
    if (mouseDown && w && w.auto && fireTimer <= 0 && vm && !vm.busy) {
      shoot();
      fireTimer = w.fireInterval;
    }

    // F segurar = munição
    if (fHoldT >= 0) {
      fHoldT += dt;
      if (fHoldT >= 0.55 && !fUsed) { fUsed = true; tryBuy(true); }
    }

    // prompts
    let promptText = null;
    for (const item of map.lootItems) {
      if (!item.collected && camera.position.distanceTo(item.position) < 2.4) {
        promptText = item.prompt;
        break;
      }
    }
    if (!promptText) {
      for (const d of map.doors) {
        if (!d.isOpen && player.pos.distanceTo(d.position) < 2.8) {
          promptText = player.inventory.has(d.requiresItem)
            ? `[F] ${d.label}`
            : 'Porta trancada — Procure o Pé de Cabra na cozinha';
          break;
        }
      }
    }
    // caixa misteriosa: só quando o jogador olha pra ela de perto
    _v1.subVectors(mbox.group.position, camera.position);
    const mboxDist = _v1.length();
    if (mboxDist < 3.4) {
      _v1.normalize();
      camera.getWorldDirection(_v2);
      if (_v1.dot(_v2) > 0.8) {
        promptText = mbox.state === 'offer' ? `[F] Pegar ${mbox.offer.name}`
          : mbox.state === 'cycle' ? 'Caixa girando...'
          : mbox.state === 'cool' ? null
          : `[F] Caixa Misteriosa — ${mbox.price} pts`;
      }
    }
    if (!promptText) for (const win of map.windows) {
      if (win.plankCount < win.maxPlanks && player.pos.distanceTo(win.position) < 3.2) {
        promptText = `[F] Reconstruir barricada ${win.plankCount}/${win.maxPlanks} — +10 pts`;
        break;
      }
    }
    if (!promptText) for (const wb of map.wallBuys) {
      if (player.pos.distanceTo(wb.position) < 3.2) {
        const wid = buyToWeapon[wb.weaponId];
        promptText = owned.has(wid)
          ? `[F] MUNIÇÃO ${wb.weaponName} — ${wb.ammoCost} pts (segurar)`
          : `[F] COMPRAR ${wb.weaponName} — ${wb.cost} pts`;
        break;
      }
    }
    if (!promptText) for (const pm of perkMachines)
      promptText = promptText || pm.prompt(player.pos, player.perks.has(pm.id));
    // Pack-a-Punch: STANDBY — sem prompt até a máquina entrar na cena
    hud.prompt(promptText);

    // câmera
    eyeH += ((player.crouch ? EYE.crouch : EYE.stand) - eyeH) * Math.min(1, dt * 10);
    recoilPitch *= Math.exp(-dt * 8);
    camera.position.set(player.pos.x, player.pos.y + eyeH, player.pos.z);
    camera.rotation.set(player.pitch + recoilPitch, player.yaw, 0, 'YXZ');
    camera.fov += ((ads ? 56 : 75) - camera.fov) * Math.min(1, dt * 11);
    camera.updateProjectionMatrix();

    // zumbis: mapa guia a navegação (janela → tábuas → zonas); Zombie cuida do ataque/animação
    for (let i = zombies.length - 1; i >= 0; i--) {
      const z = zombies[i];
      if (!z.dead) map.moveZombie(z, player.pos, z.speed, dt);
      const alive = z.update(dt, player.pos, dmg => {
        player.hp -= dmg;
        regenWait = 4; regenTick = 0;
        hud.hp(player.hp, player.maxHp);
        hud.damage();
        if (player.hp <= 0) {
          document.exitPointerLock();
          hud.gameOver(round);
        }
      });
      if (!alive) zombies.splice(i, 1);
    }

    // regen de vida: após 4s sem dano, recupera +10 a cada 0.9s
    if (player.hp < player.maxHp) {
      regenWait -= dt;
      if (regenWait <= 0) {
        regenTick += dt;
        if (regenTick >= 0.9) {
          regenTick = 0;
          player.hp = Math.min(player.maxHp, player.hp + 10);
          hud.hp(player.hp, player.maxHp);
        }
      }
    } else regenTick = 0;

    // rounds
    if (toSpawn > 0) {
      spawnTimer -= dt;
      if (spawnTimer <= 0) { spawnZombie(); toSpawn--; spawnTimer = Math.max(1.6 - round * 0.12, 0.4); }
    } else if (zombies.every(z => z.dead)) {
      betweenT -= dt;
      if (betweenT <= 0) { betweenT = 5; startRound(round + 1); }
    }

    // power-ups: gira/bóia, coleta por proximidade, expira em 20s
    for (let i = powerups.length - 1; i >= 0; i--) {
      const p = powerups[i];
      p.userData.t += dt;
      p.rotation.y += dt * 2.2;
      p.position.y = 0.95 + Math.sin(p.userData.t * 3) * 0.12;
      if (p.position.distanceTo(player.pos) < 1.5) {
        collectPowerup(p.userData.kind);
        scene.remove(p); powerups.splice(i, 1); continue;
      }
      if (p.userData.t > 20) { scene.remove(p); powerups.splice(i, 1); }
    }

    // insta-kill: timer + ícone 2D no HUD
    if (instaT > 0) {
      instaT -= dt;
      hud.powerup(instaT > 0 ? Math.ceil(instaT) : 0);
    }

    // sangue: gravidade + reciclagem do pool
    for (const b of bloodPool) {
      if (!b.visible) continue;
      b.userData.t += dt;
      b.userData.v.y -= 9 * dt;
      b.position.addScaledVector(b.userData.v, dt);
      if (b.userData.t > 0.5 || b.position.y <= 0) b.visible = false;
    }
  }

  mbox.update(dt);
  map.update(dt);
  papSys.update(dt);
  for (const r of papMachine.userData.rollers) r.rotation.x += dt * 5;
  if (vm) {
    const moving = keys['KeyW'] || keys['KeyA'] || keys['KeyS'] || keys['KeyD'];
    vm.update(dt, {
      ads, sprint: player.sprinting,
      moving,
      speed: moving ? (player.sprinting ? 6.2 : 3.4) : 0,
      grounded: player.onGround,
      velY: player.vel.y,
      mdx: mouseDX, mdy: mouseDY,
    });
    mouseDX = mouseDY = 0;
  }
  pump.setAiming(ads && current === 'pump');
  pump.setMoveAmount(
    (keys['KeyW'] || keys['KeyA'] || keys['KeyS'] || keys['KeyD']) ? (player.sprinting ? 1 : 0.55) : 0
  );
  pump.update(dt);
  renderer.render(scene, camera);
}

createViewModel(camera).then(v => {
  vm = v;
  const startIsPump = current === 'pump';
  vm.setWeapon(current && !startIsPump ? weapons[current].vm : null);
  pump.group.visible = startIsPump;
  if (location.search.includes('ak')) {
    owned.add('ak47'); current = 'ak47';
    vm.setWeapon('ak47');
    pump.group.visible = false;
    hud.ammo(weapons.ak47.mag, weapons.ak47.reserve, weapons.ak47.name);
  }
  while (pendingPap-- > 0 && current) {
    const w = weapons[current];
    papSys.upgradeWeapon(w);
    papSys.applyCamoToWeapon(vm.group, w.papLevel);
    hud.ammo(w.mag, w.reserve, w.name);
  }
  hud.points(player.points);
  hud.hp(player.hp, player.maxHp);
  if (current) hud.ammo(weapons[current].mag, weapons[current].reserve, weapons[current].name);
  startRound(1);
});

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

loop();
