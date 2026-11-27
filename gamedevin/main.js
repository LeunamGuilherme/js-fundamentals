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
import { createPlaguehound, ToxicGasManager } from './js/plaguehound.js';
import { Bot } from './js/bot.js';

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

// postes decorativos (emissivos — sem luz real, economiza fps)
for (const [x, z, c] of [[-16, -16, 0xffd090], [16, 16, 0x90c0ff], [-16, 16, 0xff9090], [16, -16, 0x90ffb0], [0, 0, 0xffe0b0]]) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.6, 8),
    new THREE.MeshStandardMaterial({ color: 0x444444 }));
  pole.position.set(x, 2.3, z);
  scene.add(pole);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8),
    new THREE.MeshBasicMaterial({ color: c }));
  bulb.position.set(x, 4.4, z);
  scene.add(bulb);
}

// ---------- compras ----------
// caixa misteriosa na âncora do pátio central (COURTYARD)
const mbox = makeMysteryBox(scene, {
  pos: [map.anchors.mysteryBox.x, 0, map.anchors.mysteryBox.z], price: 950,
  items: [
    { id: 'shotgun', name: 'OLYMPIA' },
    { id: 'xm4', name: 'XM4' },
    { id: 'mp5', name: 'MP5 SD' },
    { id: 'ffar', name: 'FFAR 1' },
    { id: 'ak47', name: 'AK-47' },
    { id: 'pistol', name: 'GLOCK 19X' },
  ],
});
obstacles.push({ min: new THREE.Vector3(13.1, 0, -2.5), max: new THREE.Vector3(14.9, 0.95, -1.5) });
const perkMachines = [
  makePerkMachine(scene, { pos: [21.4, 1.15, -7], rotY: -Math.PI / 2, id: 'jugg', ...PERKS.jugg }),
  makePerkMachine(scene, { pos: [21.4, 1.15, 3], rotY: -Math.PI / 2, id: 'cola', ...PERKS.cola }),
  makePerkMachine(scene, { pos: [-21.4, 1.15, 0], rotY: Math.PI / 2, id: 'tap', ...PERKS.tap }),
];

// Pack-a-Punch: plataforma elevada na câmara PAP_ROOM
const papSys = new PackAPunchSystem();
const papMachine = papSys.createMachine();
papMachine.position.copy(map.anchors.packAPunch);
scene.add(papMachine);
obstacles.push({ min: new THREE.Vector3(-1.2, 0, -19.2), max: new THREE.Vector3(1.2, 2.4, -16.8) });

// ---------- jogador ----------
const player = {
  pos: new THREE.Vector3(map.anchors.playerSpawn.x, 0, map.anchors.playerSpawn.z),
  vel: new THREE.Vector3(),
  yaw: 0, pitch: 0,
  hp: 100, maxHp: 100,
  points: 500,
  radius: 0.45,
  crouch: false, sprinting: false, onGround: true,
  perks: new Set(),
  status: 'ALIVE', bleedT: 0,
};

// ---------- armas ----------
const weapons = {
  pistol: { name: 'GLOCK 19X', mag: 17, magSize: 17, reserve: 102, reserveMax: 102, damage: 24, fireInterval: 0.085, reloadTime: 1.45, auto: false, spread: 0.013, pellets: 1, recoil: 0.012, vm: 'pistol' },
  mp5: { name: 'MP5 SD', mag: 30, magSize: 30, reserve: Infinity, reserveMax: Infinity, damage: 26, fireInterval: 0.075, reloadTime: 2.1, auto: true, spread: 0.014, pellets: 1, recoil: 0.008, vm: 'mp5' },
  shotgun: { name: 'OLYMPIA', mag: 2, magSize: 2, reserve: 38, reserveMax: 38, damage: 28, fireInterval: 0.32, reloadTime: 2.35, auto: false, spread: 0.068, pellets: 8, recoil: 0.06, knockback: 0.14, vm: 'olympia' },
  xm4: { name: 'XM4', mag: 30, magSize: 30, reserve: 180, reserveMax: 180, damage: 34, fireInterval: 0.085, reloadTime: 1.85, auto: true, spread: 0.012, pellets: 1, recoil: 0.011, vm: 'xm4' },
  ffar: { name: 'FFAR 1', mag: 25, magSize: 25, reserve: 175, reserveMax: 175, damage: 30, fireInterval: 0.066, reloadTime: 1.95, auto: true, spread: 0.015, pellets: 1, recoil: 0.009, vm: 'ffar' },
  ak47: { name: 'AK-47', mag: 30, magSize: 30, reserve: 180, reserveMax: 180, damage: 42, fireInterval: 0.1, reloadTime: 2.25, auto: true, spread: 0.016, pellets: 1, recoil: 0.016, vm: 'ak47' },
};
// ids dos wall buys do mapa -> armas internas
const buyToWeapon = { olympia: 'shotgun', mp5: 'mp5', xm4: 'xm4', ffar1: 'ffar', ak47: 'ak47' };
const weaponSlots = { Digit1: 'pistol', Digit2: 'mp5', Digit3: 'shotgun', Digit4: 'ffar', Digit5: 'xm4', Digit6: 'ak47' };
// convenção: arma nova implementada vira a arma inicial (facilita testar) — Glock fica de secundária
let current = 'ak47';
let owned = new Set(['pistol', 'ak47']);
let fireTimer = 0, mouseDown = false, ads = false, triggerFree = true;
let landSlowT = 0, takeoffMaxSpeed = 5.6, jumpCd = 0, sinceLastLand = 9, jumpChain = 0, jumpPressed = false;
let recoilPitch = 0, regenWait = 0, regenTick = 0;

// ---------- zumbis / rounds ----------
const zombies = [];
const toxicGas = new ToxicGasManager(scene);
const onBotDowned = () => hud.announce('ALIADO CAIU — segure [F] perto dele', 2800);
const bot = location.search.includes('nobot') ? null : new Bot(scene, map, new THREE.Vector3(1.6, 0, 13.8));
let round = 0, toSpawn = 0, spawnTimer = 0, betweenT = 3, dogRound = false;

function hurtPlayer(dmg) {
  if (player.status === 'DEAD') return;
  if (player.status === 'DOWNED') {
    player.bleedT -= 2.5;
    hud.damage();
    return;
  }
  player.hp -= dmg;
  regenWait = 4; regenTick = 0;
  hud.hp(player.hp, player.maxHp);
  hud.damage();
  if (player.hp <= 0) {
    player.hp = 0;
    player.status = 'DOWNED';
    player.bleedT = 28;
    hud.hp(0, player.maxHp);
    switchWeapon('pistol');
    hud.announce('VOCÊ CAIU — seu aliado vem te reanimar', 3000);
  }
}

function revivePlayer() {
  player.status = 'ALIVE';
  player.hp = Math.floor(player.maxHp * 0.55);
  hud.hp(player.hp, player.maxHp);
  hud.announce('REANIMADO', 1400);
}

function startRound(n) {
  round = n;
  dogRound = n >= 5 && n % 5 === 0;
  toSpawn = dogRound ? 4 + Math.floor(n * 0.8) : 4 + n * 3;
  hud.round(n);
  hud.announce(dogRound ? 'Horda de Cães Tóxicos!' : `ROUND ${n}`, dogRound ? 2200 : 1200);
}
function spawnZombie() {
  // nasce numa janela barricada aleatória das zonas destravadas
  const pts = map.getActiveSpawnPoints();
  const sp = pts[Math.floor(Math.random() * pts.length)];
  const dogsAlive = zombies.filter(z => z.isDog && !z.dead).length;
  if (dogRound || (round >= 6 && Math.random() < 0.18 && dogsAlive < 2)) {
    const zombieHp = 60 + (round - 1) * 22;
    const zombieSpeed = Math.min(2.0 + round * 0.28, 5.2);
    const dog = createPlaguehound({
      hp: Math.round(zombieHp * 0.55),
      speed: zombieSpeed * 1.35,
      damage: 20,
      spawnWindow: sp.window,
    });
    dog.root.position.copy(sp.pos);
    scene.add(dog.root);
    dog.isClimbingWindow = false;
    dog.climbProgress = 0;
    dog.dead = false;
    dog.attackCooldown = Math.random() * 0.6;
    dog.hit = (dmg, isHead) => {
      if (dog.dead) return null;
      dog.hp -= isHead ? dmg * 2 : dmg;
      if (dog.hp <= 0) {
        dog.dead = true;
        toxicGas.spawnCloud(dog.root.position, 2.4, 4.5);
        scene.remove(dog.root);
        if (dogRound && toSpawn <= 0 && zombies.every(z2 => z2.dead)) spawnPowerup(dog.root.position.clone(), 'ammo');
        return 'kill';
      }
      return 'hit';
    };
    zombies.push(dog);
    return;
  }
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
function spawnPowerup(pos, forceKind) {
  const kind = forceKind || (Math.random() < 0.5 ? 'ammo' : 'insta');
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
    hud.ammo(weapons[current].mag, weapons[current].reserve);
    hud.announce('MUNIÇÃO MÁXIMA', 1200);
  } else {
    instaT = 20;
    hud.announce('INSTA-KILL', 1200);
  }
  beep(660, 0.1, 0.06, 'triangle');
}

// ---------- controles ----------
const keys = {};
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'Space' && !e.repeat && (document.pointerLockElement || location.search.includes('vm'))) jumpPressed = true;
  if (e.code === 'KeyR') tryReload();
  if (e.code === 'KeyX') vm && vm.inspect();
  if (e.code === 'KeyV') callBot();
  const slot = weaponSlots[e.code];
  if (slot && owned.has(slot) && player.status === 'ALIVE') switchWeapon(slot);
});

function switchWeapon(id) {
  if (id === current || !vm || vm.busy) return;
  current = id;
  const w = weapons[id];
  vm.setWeapon(w.vm);
  vm.setSlideLocked(false);
  hud.ammo(w.mag, w.reserve, w.name);
}
const slotOrder = ['pistol', 'ffar', 'mp5', 'shotgun', 'xm4', 'ak47'];
addEventListener('wheel', e => {
  if (!document.pointerLockElement || !vm || vm.busy || player.status !== 'ALIVE') return;
  const list = slotOrder.filter(id => owned.has(id));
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
      if (fireTimer <= 0 && vm && !vm.busy) { shoot(); fireTimer = w.fireInterval; }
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
  player.yaw -= e.movementX * 0.0021 * (ads ? 0.6 : 1);
  player.pitch = Math.max(-1.45, Math.min(1.45, player.pitch - e.movementY * 0.0021 * (ads ? 0.6 : 1)));
});
const startEl = document.getElementById('start');
if (location.search.includes('vm')) startEl.style.display = 'none';
// debug: ?papnear teleporta pra frente da máquina; ?papup=N aplica N tiers na arma atual
if (location.search.includes('papnear')) { map.unlockedZones.add('PAP_ROOM'); player.pos.set(0, 0, -15.2); player.yaw = 0; player.points = 50000; }
window.__dbg = () => ({ pos: player.pos.toArray(), cam: camera.position.toArray(), hp: player.hp, hspd: Math.hypot(player.vel.x, player.vel.z), vely: player.vel.y, air: !player.onGround, takeoffMax: takeoffMaxSpeed, chain: jumpChain });
window.__info = () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geoms: renderer.info.memory.geometries, tex: renderer.info.memory.textures, progs: renderer.info.programs?.length, zombies: zombies.length, dogs: zombies.filter(z => z.isDog && !z.dead).length, gas: toxicGas.clouds.length });
window.__hurt = (n = 20) => hurtPlayer(n);
window.__killDogs = () => zombies.filter(z => z.isDog && !z.dead).forEach(z => z.hit(9999, false));
window.__scene = scene;
window.__bot = bot;
window.__shoot = shoot;
window.__player = player;
window.__z = zombies;
window.__pu = spawnPowerup;
window.__spawn = spawnZombie;
window.__map = map;
window.__cam = camera;
window.__setAds = v => { ads = !!v; hud.ads(ads); };
window.__rayTest = () => {
  camera.getWorldDirection(_dir);
  raycaster.set(camera.getWorldPosition(new THREE.Vector3()), _dir);
  raycaster.far = 120;
  const targets = zombies.filter(z => !z.dead).map(z => z.root);
  targets.push(map.mapGroup);
  return raycaster.intersectObjects(targets, true).slice(0, 6).map(h => ({
    d: +h.distance.toFixed(2), n: h.object.name || h.object.type, z: !!h.object.userData.zombie, vis: h.object.visible,
  }));
};
let pendingPap = parseInt((location.search.match(/papup=(\d)/) || [])[1] || '0', 10);
startEl.addEventListener('click', () => {
  if (player.hp <= 0) { toxicGas.clear(); location.reload(); return; }
  document.body.requestPointerLock();
});
document.addEventListener('pointerlockchange', () => {
  if (!document.pointerLockElement && player.hp > 0) startEl.style.display = 'flex';
  else startEl.style.display = 'none';
});

// compra com F (tap = arma/perk, segurar = munição)
let fHoldT = -1, fUsed = false, reviveNear = false, lastAllySec = -1, lastBotHp = -2;
addEventListener('keydown', e => { if (e.code === 'KeyF' && fHoldT < 0) { fHoldT = 0; fUsed = false; } });
addEventListener('keyup', e => { if (e.code === 'KeyF') { if (!fUsed && fHoldT >= 0 && fHoldT < 0.55 && !reviveNear) tryBuy(false); fHoldT = -1; } });

const _callDir = new THREE.Vector3(), _callTo = new THREE.Vector3(), _callOrg = new THREE.Vector3();
function callBot() {
  if (!bot || bot.status !== 'ALIVE' || player.status !== 'ALIVE') return;
  const cp = Math.cos(player.pitch);
  _callDir.set(-Math.sin(player.yaw) * cp, Math.sin(player.pitch), -Math.cos(player.yaw) * cp);
  _callOrg.set(player.pos.x, player.pos.y + 1.55, player.pos.z);
  let best = null, bestAng = 0.16;
  const consider = (pos, label, kind, obj) => {
    _callTo.copy(pos).sub(_callOrg);
    const dist = _callTo.length();
    if (dist < 1.5 || dist > 32) return;
    _callTo.normalize();
    const ang = _callDir.angleTo(_callTo);
    if (ang < bestAng) { bestAng = ang; best = { pos, label, kind, obj }; }
  };
  for (const d of map.doors) if (!d.isOpen) consider(d.position, d.label, 'door', d);
  for (const wb of map.wallBuys) consider(wb.position, wb.weaponName, 'wallbuy', wb);
  for (const pm of perkMachines) consider(pm.group.position, pm.name, 'perk', pm);
  consider(papMachine.position, 'PACK-A-PUNCH', 'pap', papMachine);
  if (best) {
    bot.callTo(best.pos, { kind: best.kind, obj: best.obj });
    hud.announce(`ALIADO: A CAMINHO — ${String(best.label).toUpperCase()}`, 1500);
    return;
  }
  raycaster.set(_callOrg, _callDir);
  let spot = null;
  for (const h of raycaster.intersectObjects([map.mapGroup], true)) {
    if (h.object.visible) { spot = h.point.clone(); break; }
  }
  if (spot) {
    spot.y = 0;
    bot.callTo(spot);
    hud.announce('ALIADO: A CAMINHO', 1400);
  }
}

function tryReload() {
  const w = weapons[current];
  if (!vm || !w || w.mag >= w.magSize || w.reserve <= 0 || vm.busy) return;
  vm.reload(w.reloadTime);
  if (current === 'pistol' || current === 'xm4' || current === 'ffar') {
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
  if (player.status !== 'ALIVE') return;
  // caixa misteriosa: abre (950) ou pega a arma sorteada
  if (mbox.group.position.distanceTo(player.pos) < 3.2) {
    if (mbox.state === 'offer') {
      const item = mbox.claim();
      if (item) {
        owned.add(item.id);
        current = item.id;
        const w = weapons[item.id];
        w.mag = w.magSize; w.reserve = w.reserveMax;
        vm.setWeapon(w.vm);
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
  // pack-a-punch: aplica o próximo tier na arma atual
  if (papMachine.position.distanceTo(player.pos) < 3.0) {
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
  // portas compráveis do mapa (destravam zonas + novos spawns)
  for (const d of map.doors) {
    if (d.isOpen || player.pos.distanceTo(d.position) >= 3.2) continue;
    if (map.tryOpenDoor(d, player.points, cost => {
      player.points -= cost;
      hud.points(player.points);
    })) {
      hud.announce(d.label.toUpperCase(), 1200);
      beep(300, 0.1, 0.05, 'triangle');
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
      vm.setWeapon(w.vm);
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
      hud.ammo(weapons[current].mag, weapons[current].reserve);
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
    const targets = zombies.filter(z => !z.dead).map(z => z.root);
    targets.push(map.mapGroup);
    const hits = raycaster.intersectObjects(targets, true);
    let h = null;
    for (const hit of hits) { if (hit.object.visible) { h = hit; break; } }
    if (h) {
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
  player.pos.x = Math.max(-21.4, Math.min(21.4, player.pos.x));
  player.pos.z = Math.max(-21.4, Math.min(21.4, player.pos.z));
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

  if ((document.pointerLockElement || location.search.includes('vm')) && player.status !== 'DEAD') {
    // movimento
    const downed = player.status === 'DOWNED';
    player.crouch = (keys['KeyC'] || keys['ControlLeft']) && !downed;
    player.sprinting = keys['ShiftLeft'] && !player.crouch && !ads && landSlowT <= 0 && !downed;
    landSlowT = Math.max(0, landSlowT - dt);
    const spd = downed ? 1.8 : player.crouch ? 3.4 : player.sprinting ? 9.5 : 5.6;
    const f = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    const r = new THREE.Vector3(-f.z, 0, f.x);
    const wishDir = new THREE.Vector3();
    if (keys['KeyW']) wishDir.add(f);
    if (keys['KeyS']) wishDir.sub(f);
    if (keys['KeyD']) wishDir.add(r);
    if (keys['KeyA']) wishDir.sub(r);
    if (wishDir.lengthSq() > 0) wishDir.normalize();
    const rate = player.onGround ? 40 : 10;
    player.vel.x += (wishDir.x * spd - player.vel.x) * Math.min(1, rate * dt);
    player.vel.z += (wishDir.z * spd - player.vel.z) * Math.min(1, rate * dt);
    if (!player.onGround) {
      const h = Math.hypot(player.vel.x, player.vel.z);
      if (h > takeoffMaxSpeed) { const k = takeoffMaxSpeed / h; player.vel.x *= k; player.vel.z *= k; }
    }
    player.pos.x += player.vel.x * dt;
    player.pos.z += player.vel.z * dt;

    jumpCd = Math.max(0, jumpCd - dt);
    sinceLastLand += dt;
    if (jumpPressed && player.onGround && jumpCd <= 0 && landSlowT <= 0 && !downed) {
      jumpChain = sinceLastLand < 0.85 ? Math.min(jumpChain + 1, 2) : 0;
      player.vel.y = 4.6 * [1, 0.68, 0.48][jumpChain];
      player.onGround = false;
      jumpCd = 0.25;
      takeoffMaxSpeed = jumpChain > 0 ? 5.6 : Math.min(Math.max(5.6, Math.hypot(player.vel.x, player.vel.z)), 9.5);
    }
    jumpPressed = false;
    player.vel.y -= 12 * dt;
    player.pos.y += player.vel.y * dt;
    if (player.pos.y <= 0) {
      const impact = player.vel.y;
      player.pos.y = 0; player.vel.y = 0;
      if (!player.onGround) {
        player.onGround = true;
        sinceLastLand = 0;
        if (impact < -3) { player.vel.x *= 0.68; player.vel.z *= 0.68; landSlowT = 0.32; }
      }
    }

    collide();

    // tiro: segurar só dispara em armas automáticas (semi sai no mousedown)
    fireTimer -= dt;
    const w = weapons[current];
    if (mouseDown && w && w.auto && fireTimer <= 0 && vm && !vm.busy) {
      shoot();
      fireTimer = w.fireInterval;
    }

    // F segurar = munição / revive do aliado caído
    reviveNear = !!(bot && bot.status === 'DOWNED' && player.status === 'ALIVE' && bot.root.position.distanceTo(player.pos) < 2.2);
    if (reviveNear && fHoldT >= 0) {
      bot.beingRevivedT += dt;
      if (bot.beingRevivedT >= 3.5) { bot.revive(); hud.announce('ALIADO REANIMADO', 1600); }
    } else if (fHoldT >= 0) {
      fHoldT += dt;
      if (fHoldT >= 0.55 && !fUsed) { fUsed = true; tryBuy(true); }
    }
    if (!reviveNear && bot) bot.beingRevivedT = 0;

    // prompts
    let promptText = null;
    if (reviveNear) {
      promptText = bot.beingRevivedT > 0
        ? `Reanimando aliado… ${Math.floor(bot.beingRevivedT / 3.5 * 100)}%`
        : '[F] Reanimar Aliado (segurar)';
    } else if (downed) {
      promptText = bot && bot.reviving
        ? `Aliado reanimando… ${Math.floor(bot.reviveT / 3.5 * 100)}%`
        : `Aguardando aliado… ${Math.ceil(player.bleedT)}s`;
    }
    // caixa misteriosa: só quando o jogador olha pra ela de perto
    _v1.subVectors(mbox.group.position, camera.position);
    const mboxDist = _v1.length();
    if (!promptText && mboxDist < 3.4) {
      _v1.normalize();
      camera.getWorldDirection(_v2);
      if (_v1.dot(_v2) > 0.8) {
        promptText = mbox.state === 'offer' ? `[F] Pegar ${mbox.offer.name}`
          : mbox.state === 'cycle' ? 'Caixa girando...'
          : mbox.state === 'cool' ? null
          : `[F] Caixa Misteriosa — ${mbox.price} pts`;
      }
    }
    if (!promptText) for (const d of map.doors) {
      if (!d.isOpen && player.pos.distanceTo(d.position) < 3.2) {
        promptText = `[F] ${d.label} — ${d.cost} pts`;
        break;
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
    if (!promptText && papMachine.position.distanceTo(player.pos) < 3.0) {
      const w = weapons[current];
      const t = papSys.tiers[(w.papLevel || 0) + 1];
      promptText = t ? `[F] ${t.name} — ${t.cost} pts` : 'PACK-A-PUNCH — NÍVEL MÁX';
    }
    hud.prompt(promptText);

    // câmera
    eyeH += ((downed ? 0.55 : player.crouch ? EYE.crouch : EYE.stand) - eyeH) * Math.min(1, dt * 10);
    recoilPitch *= Math.exp(-dt * 8);
    camera.position.set(player.pos.x, player.pos.y + eyeH, player.pos.z);
    camera.rotation.set(player.pitch + recoilPitch, player.yaw, 0, 'YXZ');
    camera.fov += ((ads ? 56 : 75) - camera.fov) * Math.min(1, dt * 11);
    camera.updateProjectionMatrix();

    // zumbis/cães: miram no membro ALIVE mais próximo do squad
    const squadT = [];
    if (player.status === 'ALIVE') squadT.push({ pos: player.pos, hurt: hurtPlayer });
    if (bot && bot.status === 'ALIVE') squadT.push({ pos: bot.root.position, hurt: d => bot.takeDamage(d, onBotDowned) });
    for (let i = zombies.length - 1; i >= 0; i--) {
      const z = zombies[i];
      let tgt = squadT[0];
      if (squadT.length > 1) {
        const zp = z.root.position;
        const dP = (zp.x - player.pos.x) ** 2 + (zp.z - player.pos.z) ** 2;
        const dB = (zp.x - bot.root.position.x) ** 2 + (zp.z - bot.root.position.z) ** 2;
        if (dB < dP) tgt = squadT[1];
      }
      if (!z.dead && tgt) map.moveZombie(z, tgt.pos, z.speed, dt);
      let alive;
      if (z.isDog) {
        alive = !z.dead;
        if (alive) {
          z.updateAnimation(dt, true);
          z.attackCooldown -= dt;
          if (tgt) {
            const dxd = tgt.pos.x - z.root.position.x, dzd = tgt.pos.z - z.root.position.z;
            const dd = Math.hypot(dxd, dzd), ddy = Math.abs(tgt.pos.y - z.root.position.y);
            if (z.hasEnteredArena && dd < 1.45 && ddy < 1.35 && z.attackCooldown <= 0) {
              z.attackCooldown = 1.0;
              z.triggerAttack();
              tgt.hurt(z.damage);
            }
          }
        }
      } else {
        alive = z.update(dt, tgt ? tgt.pos : player.pos, tgt ? tgt.hurt : () => {});
      }
      if (!alive) zombies.splice(i, 1);
    }

    // separação corpo-a-corpo: zumbis não se empilham e corpos são sólidos pro squad
    const SEP_ZZ = 0.78, SEP_ZP = 0.85;
    for (let i = 0; i < zombies.length; i++) {
      const a = zombies[i];
      if (a.dead || !a.hasEnteredArena) continue;
      const ap = a.root.position;
      for (let j = i + 1; j < zombies.length; j++) {
        const b = zombies[j];
        if (b.dead || !b.hasEnteredArena) continue;
        const bp = b.root.position;
        const dx = ap.x - bp.x, dz = ap.z - bp.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < SEP_ZZ * SEP_ZZ && d2 > 1e-6) {
          const d = Math.sqrt(d2);
          const push = (SEP_ZZ - d) * 0.5 / d;
          ap.x += dx * push; ap.z += dz * push;
          bp.x -= dx * push; bp.z -= dz * push;
        }
      }
      for (const t of squadT) {
        const dx = ap.x - t.pos.x, dz = ap.z - t.pos.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < SEP_ZP * SEP_ZP && d2 > 1e-6 && t.pos.y < 1.5) {
          const d = Math.sqrt(d2);
          const push = (SEP_ZP - d) * 0.5 / d;
          ap.x += dx * push; ap.z += dz * push;
          t.pos.x -= dx * push; t.pos.z -= dz * push;
        }
      }
    }
    toxicGas.update(dt, player.pos, hurtPlayer);
    if (bot && bot.status !== 'DEAD') {
      bot.update(dt, {
        playerPos: player.pos, playerYaw: player.yaw,
        playerDowned: player.status === 'DOWNED',
        zombies, gasClouds: toxicGas.clouds,
        insta: instaT > 0,
        onRevivePlayer: revivePlayer,
        shop: {
          points: () => bot.points,
          spend: c => { bot.points -= c; },
          announce: t => hud.announce(t, 1400),
          doors: map.doors,
          tryDoor: d => map.tryOpenDoor(d, bot.points, c => { bot.points -= c; }),
          perks: perkMachines,
          playerHasPerk: id => player.perks.has(id),
          givePerk: pm => { player.perks.add(pm.id); applyPerk(pm.id, player, weapons); hud.perk(pm.icon, pm.color); },
          wallBuys: map.wallBuys,
          buyToWeapon,
          papPos: papMachine.position,
          papSys,
        },
      });
      if (bot.status === 'ALIVE') toxicGas.update(dt, bot.root.position, d => bot.takeDamage(d, onBotDowned));
    }

    // bleedout do aliado + ícone de revive com countdown (congela durante o revive)
    if (bot && bot.status === 'DOWNED') {
      if (!(reviveNear && fHoldT >= 0)) bot.bleedT -= dt;
      if (bot.bleedT <= 0) { bot.die(); hud.announce('ALIADO MORTO', 2200); }
    }
    const allySec = bot && bot.status === 'DOWNED' ? Math.max(0, Math.ceil(bot.bleedT)) : -1;
    if (allySec !== lastAllySec) { lastAllySec = allySec; hud.allyDown(allySec >= 0 ? allySec : null); }
    const bhp = bot && bot.status !== 'DEAD' ? Math.ceil(bot.hp) * 100000 + bot.points : -1;
    if (bhp !== lastBotHp) { lastBotHp = bhp; hud.botHp(bot ? bot.hp : 0, bot ? bot.maxHp : 120, bhp >= 0, bot ? bot.points : 0); }

    // sangramento do DOWNED + fim de jogo (squad wipe ou bleedout)
    if (player.status === 'DOWNED') {
      if (!(bot && bot.reviving)) player.bleedT -= dt;
      if (player.bleedT <= 0 || !bot || bot.status !== 'ALIVE') {
        player.status = 'DEAD';
        document.exitPointerLock();
        hud.gameOver(round);
      }
    }

    // regen de vida: após 4s sem dano, recupera +10 a cada 0.9s
    if (player.status === 'ALIVE' && player.hp < player.maxHp) {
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
      if (p.position.distanceTo(player.pos) < 1.5 ||
          (bot && bot.status === 'ALIVE' && p.position.distanceTo(bot.root.position) < 1.5)) {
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
  renderer.render(scene, camera);
}

createViewModel(camera).then(v => {
  vm = v;
  vm.setWeapon(weapons[current].vm);
  if (location.search.includes('ak')) {
    owned.add('ak47'); current = 'ak47';
    vm.setWeapon('ak47');
    hud.ammo(weapons.ak47.mag, weapons.ak47.reserve, weapons.ak47.name);
  }
  while (pendingPap-- > 0) {
    const w = weapons[current];
    papSys.upgradeWeapon(w);
    papSys.applyCamoToWeapon(vm.group, w.papLevel);
    hud.ammo(w.mag, w.reserve, w.name);
  }
  hud.points(player.points);
  hud.hp(player.hp, player.maxHp);
  hud.ammo(weapons[current].mag, weapons[current].reserve, weapons[current].name);
  startRound(parseInt((location.search.match(/round=(\d+)/) || [])[1] || '1', 10));
});

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

loop();
