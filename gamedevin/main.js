// Zombies — FPS survival. Loop principal: cena, jogador, armas, zumbis, rounds, compras.
import * as THREE from 'three';
import { hud } from './js/hud.js';
import { createViewModel } from './js/viewmodel.js';
import { Zombie } from './js/zombie.js';
import { makePerkMachine, makeMysteryBox } from './js/machines.js';
import { PERKS, applyPerk } from './js/perks.js';
import { PackAPunchSystem } from './js/pap.js';
import { ZombiesMapManager } from './js/map.js';
import { createPlaguehound, ToxicGasManager } from './js/plaguehound.js';
import { Bot } from './js/bot.js';
import { createBandidoMode } from './js/bandido_mode.js';
import { SKIN_CATALOG, equippedSkin, equipSkin } from './js/skins.js';
import { createRecorder } from './js/recorder.js';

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

// ---------- modo PC fraco: ?low / localStorage / F9 / __setLowSpec ----------
let lowSpec = false;
function applyLowSpec(on, silent = false) {
  lowSpec = on;
  localStorage.setItem('lowspec', on ? '1' : '0');
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, on ? 0.8 : 1.5));
  scene.traverse(o => {
    if ((o.isPointLight || o.isSpotLight) && o !== vmFlashLight) {
      if (o.userData._baseI === undefined) o.userData._baseI = o.intensity;
      o.intensity = on ? 0 : o.userData._baseI;
    }
  });
  if (!silent && typeof hud !== 'undefined') hud.announce(on ? 'MODO PC FRACO — LIGADO' : 'MODO PC FRACO — DESLIGADO', 1600);
}
let vmFlashLight = null;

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
    { id: 'rpd', name: 'RPD' },
    { id: 'krig6', name: 'KRIG 6' },
    { id: 'm1911', name: 'M1911 SD' },
    { id: 'pistol', name: 'GLOCK 19X' },
  ],
});
obstacles.push({ min: new THREE.Vector3(13.1, 0, -2.5), max: new THREE.Vector3(14.9, 0.95, -1.5) });
const perkMachines = [
  makePerkMachine(scene, { pos: [21.4, 1.15, -7], rotY: -Math.PI / 2, id: 'jugg', ...PERKS.jugg }),
  makePerkMachine(scene, { pos: [44.6, 1.15, 6.5], rotY: -Math.PI / 2, id: 'cola', ...PERKS.cola }),
  makePerkMachine(scene, { pos: [8.5, 4.35, -33.9], rotY: 0, id: 'tap', ...PERKS.tap }),
  makePerkMachine(scene, { pos: [-29.9, 1.15, 13.6], rotY: Math.PI, id: 'revive', ...PERKS.revive }),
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
  status: 'ALIVE', bleedT: 0, reviveTime: 3.5, selfReviveT: 0,
};

// ---------- armas ----------
const weapons = {
  pistol: { name: 'GLOCK 19X', mag: 17, magSize: 17, reserve: 102, reserveMax: 102, damage: 24, fireInterval: 0.085, reloadTime: 1.45, auto: false, spread: 0.013, pellets: 1, recoil: 0.012, rcUp: 0.016, rcSide: 0.0025, rcClimb: 0.04, rcBias: 0, rcRecover: 9.5, rcDelay: 0.07, vm: 'pistol', snd: [205, 2900, 0.7] },
  mp5: { name: 'MP5 SD', mag: 30, magSize: 30, reserve: Infinity, reserveMax: Infinity, damage: 26, fireInterval: 0.075, reloadTime: 2.1, auto: true, spread: 0.014, pellets: 1, recoil: 0.008, rcUp: 0.007, rcSide: 0.002, rcClimb: 0.045, rcBias: 0, rcRecover: 10, rcDelay: 0.06, vm: 'mp5', suppressed: true },
  shotgun: { name: 'OLYMPIA', mag: 2, magSize: 2, reserve: 38, reserveMax: 38, damage: 28, fireInterval: 0.32, reloadTime: 2.35, auto: false, spread: 0.068, pellets: 8, recoil: 0.06, rcUp: 0.07, rcSide: 0.008, rcClimb: 0, rcBias: 0, rcRecover: 5.5, rcDelay: 0.15, knockback: 0.14, vm: 'olympia', snd: [95, 1300, 1.1] },
  xm4: { name: 'XM4', mag: 30, magSize: 30, reserve: 180, reserveMax: 180, damage: 34, fireInterval: 0.085, reloadTime: 1.85, auto: true, spread: 0.012, pellets: 1, recoil: 0.011, rcUp: 0.011, rcSide: 0.003, rcClimb: 0.06, rcBias: 0.0004, rcRecover: 8.5, rcDelay: 0.08, vm: 'xm4', snd: [165, 2400, 0.95] },
  ffar: { name: 'FFAR 1', mag: 25, magSize: 25, reserve: 175, reserveMax: 175, damage: 30, fireInterval: 0.066, reloadTime: 1.95, auto: true, spread: 0.015, pellets: 1, recoil: 0.009, rcUp: 0.0085, rcSide: 0.0045, rcClimb: 0.10, rcBias: -0.0003, rcRecover: 8.5, rcDelay: 0.07, vm: 'ffar', snd: [175, 2550, 0.9] },
  ak47: { name: 'AK-47', mag: 30, magSize: 30, reserve: 180, reserveMax: 180, damage: 42, fireInterval: 0.1, reloadTime: 2.25, auto: true, spread: 0.016, pellets: 1, recoil: 0.016, rcUp: 0.018, rcSide: 0.0065, rcClimb: 0.075, rcBias: 0.0009, rcRecover: 6.5, rcDelay: 0.1, vm: 'ak47', snd: [135, 1900, 1.05] },
  m4a1: { name: 'M4A1', mag: 30, magSize: 30, reserve: 210, reserveMax: 210, damage: 38, fireInterval: 0.08, reloadTime: 2.08, auto: true, spread: 0.012, pellets: 1, recoil: 0.011, rcUp: 0.0115, rcSide: 0.0032, rcClimb: 0.055, rcBias: 0.0002, rcRecover: 9, rcDelay: 0.08, vm: 'm4a1', snd: [158, 2300, 0.95] },
  rpd: { name: 'RPD', mag: 100, magSize: 100, reserve: 300, reserveMax: 300, damage: 42, fireInterval: 0.092, reloadTime: 11.0, auto: true, spread: 0.016, pellets: 1, recoil: 0.012, rcUp: 0.010, rcSide: 0.005, rcClimb: 0.065, rcBias: 0, rcRecover: 7.5, rcDelay: 0.09, vm: 'rpd', snd: [148, 2050, 1.05] },
  krig6: { name: 'KRIG 6', mag: 30, magSize: 30, reserve: 210, reserveMax: 210, damage: 39, fireInterval: 0.092, reloadTime: 2.05, auto: true, spread: 0.010, pellets: 1, recoil: 0.009, rcUp: 0.0095, rcSide: 0.0024, rcClimb: 0.045, rcBias: 0.0001, rcRecover: 9.5, rcDelay: 0.08, vm: 'krig6', suppressed: true },
  m1911: { name: 'M1911 SD', mag: 8, magSize: 8, reserve: 96, reserveMax: 96, damage: 42, fireInterval: 0.085, reloadTime: 1.65, auto: false, spread: 0.011, pellets: 1, recoil: 0.014, rcUp: 0.018, rcSide: 0.0022, rcClimb: 0.035, rcBias: 0, rcRecover: 10, rcDelay: 0.08, vm: 'm1911', suppressed: true },
  knife: { name: 'FLIP KNIFE', mag: 1, magSize: 1, reserve: Infinity, reserveMax: Infinity, damage: 85, fireInterval: 0.42, reloadTime: 1.65, auto: false, spread: 0, pellets: 1, recoil: 0.005, rcUp: 0.005, rcSide: 0.001, rcClimb: 0, rcBias: 0, rcRecover: 10, rcDelay: 0.1, vm: 'knife', melee: true, range: 1.95 },
};
// ids dos wall buys do mapa -> armas internas
const buyToWeapon = { olympia: 'shotgun', mp5: 'mp5', xm4: 'xm4', ffar1: 'ffar', ak47: 'ak47', rpd: 'rpd', m4a1: 'm4a1', krig6: 'krig6', m1911: 'm1911' };
const weaponSlots = { Digit1: 'pistol', Digit2: 'mp5', Digit3: 'shotgun', Digit4: 'ffar', Digit5: 'xm4', Digit6: 'ak47', Digit7: 'knife', Digit8: 'm4a1', Digit9: 'rpd', Digit0: 'krig6', Minus: 'm1911' };
// convenção: arma nova implementada vira a arma inicial (facilita testar) — Glock fica de secundária
let current = 'm1911';
let owned = new Set(['pistol', 'ak47', 'm4a1', 'rpd', 'krig6', 'm1911', 'knife']);
const IS_REC = location.search.includes('record');
if (IS_REC) { current = 'pistol'; owned = new Set(['pistol']); }
let fireTimer = 0, mouseDown = false, ads = false, triggerFree = true, meleeHeavy = false;
let landSlowT = 0, takeoffMaxSpeed = 5.6, jumpCd = 0, sinceLastLand = 9, jumpChain = 0, jumpPressed = false;
let recoilPitch = 0, recoilYaw = 0, shotsInBurst = 0, recoilHoldT = 0, regenWait = 0, regenTick = 0;

// ---------- zumbis / rounds ----------
const zombies = [];
const extraTargets = [];
const toxicGas = new ToxicGasManager(scene);
const onBotDowned = () => hud.announce('ALIADO CAIU — segure [F] perto dele', 2800);
const bot = (location.search.includes('nobot') || location.search.includes('record')) ? null : new Bot(scene, map, new THREE.Vector3(1.6, 0, 13.8));
let gameMode = location.search.includes('bandido') ? 'bandido' : location.search.includes('teste') ? 'teste' : (location.search.includes('vm') || location.search.includes('zombies')) ? 'zombies' : null;
const isSandbox = gameMode === 'bandido' || gameMode === 'teste';
const bandido = isSandbox ? createBandidoMode({ scene, map, player, weapons, hud, bot, hurtPlayer, extraTargets, getCurrent: () => current, layout: gameMode === 'bandido' ? 'lubyanka' : 'teste' }) : null;
let modeStarted = false;
function kickoff() {
  if (modeStarted || !gameMode) return;
  modeStarted = true;
  if (isSandbox) {
    owned.clear();
    owned.add('pistol'); owned.add('knife'); owned.add(primaryWeapon);
    current = primaryWeapon;
    if (bandido) bandido.init();
    return;
  }
  startRound(parseInt((location.search.match(/round=(\d+)/) || [])[1] || '1', 10));
}
function beginMode(m) {
  if (gameMode && gameMode !== m) { location.href = m === 'zombies' ? '?vm' : '?' + m; return; }
  gameMode = m;
  kickoff();
  document.body.requestPointerLock();
}
let round = 0, toSpawn = 0, spawnTimer = 0, betweenT = 3, dogRound = false;

const recorder = location.search.includes('record')
  ? createRecorder({ player, zombies, getRound: () => round, getWeapon: () => current })
  : null;

function hurtPlayer(dmg) {
  if (player.status === 'DEAD') return;
  if (player.status === 'DOWNED') {
    player.bleedT -= 2.5;
    hud.damage();
    return;
  }
  player.hp -= dmg;
  regenWait = player.perks.has('revive') ? 2.4 : 4; regenTick = 0;
  hud.hp(player.hp, player.maxHp);
  hud.damage();
  if (player.hp <= 0) {
    player.hp = 0;
    player.status = 'DOWNED';
    player.bleedT = 28;
    player.selfReviveT = 0;
    hud.hp(0, player.maxHp);
    switchWeapon('pistol');
    hud.announce('VOCÊ CAIU — seu aliado vem te reanimar', 3000);
  }
}

function revivePlayer() {
  player.status = 'ALIVE';
  player.selfReviveT = 0;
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
        if (dogRound && toSpawn <= 0 && zombies.every(z2 => z2.dead) && !nukeSuppress) spawnPowerup(dog.root.position.clone(), 'ammo');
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
  for (let i = 0; i < (lowSpec ? 1 : 4); i++) {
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
let actx = null, noiseBuf = null;
function audioCtx() {
  actx = actx || new (window.AudioContext || window.webkitAudioContext)();
  if (actx.state === 'suspended') actx.resume();
  if (!noiseBuf) {
    const len = Math.floor(actx.sampleRate * 0.4);
    noiseBuf = actx.createBuffer(1, len, actx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }
  return actx;
}
function shotLayer({ oscType, f0, f1, dur, vol, noise, filter, fq, q }) {
  const t = actx.currentTime;
  if (oscType) {
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = oscType;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(actx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  if (noise) {
    const s = actx.createBufferSource(); s.buffer = noiseBuf;
    const fl = actx.createBiquadFilter();
    fl.type = filter; fl.frequency.value = fq; fl.Q.value = q || 0.8;
    const g = actx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(fl).connect(g).connect(actx.destination);
    s.start(t); s.stop(t + dur + 0.02);
  }
}
function gunshot(w) {
  try {
    audioCtx();
    if ((w.papLevel || 0) > 0) {
      shotLayer({ oscType: 'sawtooth', f0: 1550, f1: 230, dur: 0.17, vol: 0.17 });
      shotLayer({ oscType: 'sine', f0: 2500, f1: 480, dur: 0.12, vol: 0.09 });
      shotLayer({ noise: true, filter: 'highpass', fq: 3200, dur: 0.1, vol: 0.05 });
      shotLayer({ oscType: 'square', f0: 170, f1: 50, dur: 0.09, vol: 0.12 });
      return;
    }
    if (w.suppressed) {
      shotLayer({ noise: true, filter: 'lowpass', fq: 800, dur: 0.09, vol: 0.17 });
      shotLayer({ oscType: 'sine', f0: 150, f1: 62, dur: 0.07, vol: 0.1 });
      return;
    }
    const [boom = 160, crack = 2400, vol = 1] = w.snd || [];
    shotLayer({ oscType: 'sawtooth', f0: boom, f1: 46, dur: 0.13, vol: 0.22 * vol });
    shotLayer({ noise: true, filter: 'bandpass', fq: crack, dur: 0.09, vol: 0.26 * vol });
    shotLayer({ noise: true, filter: 'lowpass', fq: 620, dur: 0.22, vol: 0.13 * vol });
  } catch (e) { /* áudio indisponível */ }
}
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
const puCarpMat = new THREE.MeshBasicMaterial({ color: 0xffb52b, fog: false });
const puCarpGlow = new THREE.MeshBasicMaterial({ color: 0xd7ff5a, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
const puNukeMat = new THREE.MeshBasicMaterial({ color: 0xff7b1a, fog: false });
const puNukeGlow = new THREE.MeshBasicMaterial({ color: 0xaaff3b, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
const puBox = (w, h, d, mat, x = 0, y = 0, z = 0, rz = 0) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.rotation.z = rz;
  return m;
};
function puCore(kind) {
  if (kind === 'carpenter') {
    const g = new THREE.Group();
    g.add(puBox(0.34, 0.24, 0.05, puCarpMat, -0.03, 0, 0, -0.5));
    g.add(puBox(0.05, 0.3, 0.05, puCarpMat, 0.1, 0, 0.05, 0.5));
    g.add(puBox(0.17, 0.09, 0.09, puCarpMat, 0.03, 0.13, 0.05, 0.5));
    return g;
  }
  if (kind === 'nuke') {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 10), puNukeMat);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.12, 10), puNukeMat);
    nose.position.y = 0.21;
    const f1 = puBox(0.02, 0.1, 0.15, puNukeMat, 0, -0.17, 0);
    const f2 = f1.clone(); f2.rotation.y = Math.PI / 2;
    g.add(body, nose, f1, f2);
    return g;
  }
  return new THREE.Mesh(puGeo[kind], puMat);
}
const PU_GLOW = { ammo: puGlowMat, insta: puGlowMat, carpenter: puCarpGlow, nuke: puNukeGlow };
function puGlow(core, mat) {
  const g = core.clone();
  g.traverse(o => { if (o.isMesh) o.material = mat; });
  g.scale.setScalar(1.6);
  return g;
}
let instaT = -1, nukeSuppress = false;
let nukeFlashEl = null;
function nukeFlash() {
  if (!nukeFlashEl) {
    nukeFlashEl = document.createElement('div');
    nukeFlashEl.style.cssText = 'position:fixed;inset:0;background:radial-gradient(circle,#fffbe0 0%,#ffe680 60%,transparent 100%);opacity:0;pointer-events:none;z-index:2000';
    document.body.appendChild(nukeFlashEl);
  }
  nukeFlashEl.style.transition = 'none';
  nukeFlashEl.style.opacity = '0.95';
  requestAnimationFrame(() => {
    nukeFlashEl.style.transition = 'opacity .6s ease-out';
    nukeFlashEl.style.opacity = '0';
  });
}
function spawnPowerup(pos, forceKind) {
  const kind = forceKind || (() => {
    const r = Math.random();
    return r < 0.32 ? 'ammo' : r < 0.6 ? 'insta' : r < 0.82 ? 'carpenter' : 'nuke';
  })();
  const core = puCore(kind);
  const glow = puGlow(core, PU_GLOW[kind]);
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
  } else if (kind === 'insta') {
    instaT = 20;
    hud.announce('INSTA-KILL', 1200);
  } else if (kind === 'carpenter') {
    for (const win of map.windows) {
      win.plankCount = win.maxPlanks;
      for (const p of win.planks) p.visible = true;
      win.breakProgress = 0;
      win.tearTimer = 0;
    }
    player.points += 200;
    hud.points(player.points);
    hud.announce('CARPINTEIRO! +200', 1200);
    for (let i = 0; i < 3; i++) setTimeout(() => beep(170 - i * 20, 0.05, 0.09, 'square'), i * 90);
  } else if (kind === 'nuke') {
    nukeFlash();
    nukeSuppress = true;
    for (const z of zombies) if (!z.dead) z.hit(9999, false);
    nukeSuppress = false;
    player.points += 400;
    hud.points(player.points);
    hud.announce('NUCLEAR! +400', 1400);
    beep(46, 0.7, 0.18, 'sawtooth');
    beep(90, 0.35, 0.1, 'triangle');
  }
  beep(660, 0.1, 0.06, 'triangle');
}

// ---------- controles ----------
const keys = {};
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'Space' && !e.repeat && (document.pointerLockElement || gameMode)) jumpPressed = true;
  if (e.code === 'KeyR') tryReload();
  if (e.code === 'KeyX') vm && vm.inspect();
  if (e.code === 'KeyV') callBot();
  if (e.code === 'F9') applyLowSpec(!lowSpec);
  const slot = isSandbox
    ? { Digit1: primaryWeapon, Digit2: 'pistol', Digit3: 'knife' }[e.code]
    : weaponSlots[e.code];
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
const slotOrder = ['pistol', 'm1911', 'ffar', 'mp5', 'shotgun', 'xm4', 'ak47', 'm4a1', 'rpd', 'krig6', 'knife'];
const BANDIDO_ARSENAL = ['krig6', 'm4a1', 'ak47', 'xm4', 'ffar', 'mp5', 'shotgun', 'rpd', 'm1911'];
let primaryWeapon = 'm4a1', bandidoWIdx = 0;
addEventListener('wheel', e => {
  if (!document.pointerLockElement || !vm || vm.busy || player.status !== 'ALIVE') return;
  const list = slotOrder.filter(id => owned.has(id));
  const i = list.indexOf(current);
  switchWeapon(list[(i + (e.deltaY > 0 ? 1 : -1) + list.length) % list.length]);
}, { passive: true });
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('mousedown', e => {
  if (!document.pointerLockElement) {
    if (gameMode && player.hp > 0 && startEl.style.display === 'none') document.body.requestPointerLock();
    return;
  }
  if (e.button === 0) {
    mouseDown = true;
    // semi-auto (Glock / Olympia): um tiro por clique, gatilho trava até soltar
    const w = weapons[current];
    if (w && !w.auto && triggerFree) {
      triggerFree = false;
      if (fireTimer <= 0 && vm && !vm.busy) { shoot(); fireTimer = w.fireInterval; }
    }
  }
  if (e.button === 2) {
    const w = weapons[current];
    if (w && w.melee) {
      if (fireTimer <= 0 && vm && !vm.busy) { meleeHeavy = true; shoot(); meleeHeavy = false; fireTimer = w.fireInterval * 1.4; }
    } else { ads = true; hud.ads(true); }
  }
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
if (gameMode) startEl.style.display = 'none';
document.getElementById('mZombies').addEventListener('click', e => { e.stopPropagation(); beginMode('zombies'); });
document.getElementById('mBandido').addEventListener('click', e => { e.stopPropagation(); beginMode('bandido'); });
document.getElementById('mTeste').addEventListener('click', e => { e.stopPropagation(); beginMode('teste'); });

// ---------- loja de skins (menu inicial) ----------
const shopEl = document.getElementById('shop');
const shopList = document.getElementById('shopList');
function renderShop() {
  shopList.innerHTML = '';
  for (const cat of SKIN_CATALOG) {
    const cl = document.createElement('div');
    cl.className = 'catLbl'; cl.textContent = cat.catLabel;
    shopList.appendChild(cl);
    for (const wpn of cat.weapons) {
      const wd = document.createElement('div'); wd.className = 'wpn';
      const wn = document.createElement('div'); wn.className = 'wpnName'; wn.textContent = wpn.label;
      const row = document.createElement('div'); row.className = 'skinRow';
      const eq = equippedSkin(wpn.id);
      for (const sk of wpn.skins) {
        const card = document.createElement('div');
        card.className = 'skinCard' + (eq === sk.id ? ' eq' : '');
        card.innerHTML = `<div class="sw" style="background:${sk.sw}"></div><div class="nm">${sk.label}</div><div class="pr">${eq === sk.id ? 'EQUIPADA' : (sk.price > 0 ? sk.price + ' pts' : 'GRÁTIS')}</div>`;
        card.addEventListener('click', () => { equipSkin(wpn.id, sk.id); renderShop(); });
        row.appendChild(card);
      }
      wd.append(wn, row);
      shopList.appendChild(wd);
    }
  }
}
document.getElementById('mShop').addEventListener('click', e => { e.stopPropagation(); renderShop(); shopEl.style.display = 'block'; });
document.getElementById('shopBack').addEventListener('click', () => { shopEl.style.display = 'none'; });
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
window.__bandido = bandido;
window.__cam = camera;
window.__setAds = v => { ads = !!v; hud.ads(ads); };
window.__setLowSpec = v => applyLowSpec(!!v);
applyLowSpec(location.search.includes('low') || localStorage.getItem('lowspec') === '1', true);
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
// menu: cliques só contam nos botões — continuar/recomeçar é dedicado (evita
// qualquer clique no overlay devolver pro modo atual)
const resumeBtn = document.getElementById('mResume');
const goTxt = document.getElementById('goTxt');
function refreshMenu() {
  const isDead = player.hp <= 0;
  const canResume = !!gameMode && !isDead;
  resumeBtn.style.display = (isDead || canResume) ? '' : 'none';
  resumeBtn.textContent = isDead ? 'RECOMEÇAR' : 'CONTINUAR';
  goTxt.textContent = canResume ? 'ou escolha outro modo' : (isDead ? '' : 'escolha um modo');
}
resumeBtn.addEventListener('click', e => {
  e.stopPropagation();
  if (player.hp <= 0) { toxicGas.clear(); location.reload(); return; }
  document.body.requestPointerLock();
});
document.addEventListener('pointerlockchange', () => {
  if (!document.pointerLockElement && player.hp > 0) { refreshMenu(); startEl.style.display = 'flex'; }
  else startEl.style.display = 'none';
});
refreshMenu();

// compra com F (tap = arma/perk, segurar = munição)
let fHoldT = -1, fUsed = false, reviveNear = false, lastAllySec = -1, lastBotHp = -2, lastBotPerks = -1;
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
  if (!vm || !w || vm.busy || (!w.melee && (w.mag >= w.magSize || w.reserve <= 0))) return;
  vm.reload(w.reloadTime);
  if (current === 'pistol' || current === 'm1911' || current === 'xm4' || current === 'ffar' || current === 'm4a1' || current === 'krig6') {
    // recarga: mag sai → mag entra → ferrolho/charging handle
    const rt = w.reloadTime * 1000;
    sfx('x16_magout.wav', 0.9);
    setTimeout(() => sfx('x16_magin.wav', 0.9), rt * 0.45);
    setTimeout(() => sfx('x16_rack.wav', 0.85), rt * 0.7);
  }
  setTimeout(() => {
    const need = w.magSize - w.mag, take = Math.min(need, w.reserve);
    w.mag += take; w.reserve -= take;
    if (current === 'pistol' || current === 'm1911') vm.setSlideLocked(false);
    hud.ammo(w.mag, w.reserve);
  }, w.reloadTime * 1000);
}

function tryBuy(ammoOnly) {
  if (player.status !== 'ALIVE') return;
  if (isSandbox) {
    if (!bandido || player.pos.distanceTo(bandido.machinePos) >= 3.0) return;
    if (ammoOnly) {
      const w = weapons[primaryWeapon];
      w.mag = w.magSize; w.reserve = w.reserveMax;
      hud.ammo(w.mag, w.reserve, w.name);
      hud.announce('MUNIÇÃO CHEIA', 700);
      return;
    }
    bandidoWIdx = (bandidoWIdx + 1) % BANDIDO_ARSENAL.length;
    const wid = BANDIDO_ARSENAL[bandidoWIdx];
    owned.delete(primaryWeapon);
    owned.add(wid);
    primaryWeapon = wid;
    const w = weapons[wid];
    w.mag = w.magSize; w.reserve = w.reserveMax;
    current = wid;
    vm.setWeapon(w.vm);
    vm.setSlideLocked(false);
    hud.ammo(w.mag, w.reserve, w.name);
    hud.announce(`ARSENAL — ${w.name}`, 900);
    beep(520, 0.09, 0.06, 'triangle');
    return;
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
      hud.perk(pm.icon, pm.color, pm.id);
      if (vm && vm.drink) vm.drink(pm.color, pm.name);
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
  if (w.melee) {
    if (meleeHeavy && vm.group.triggerStab) vm.group.triggerStab(); else vm.group.triggerFire();
    recoilPitch += w.rcUp || w.recoil;
    recoilHoldT = w.rcDelay || 0.1;
    camera.getWorldDirection(_dir);
    raycaster.set(camera.getWorldPosition(new THREE.Vector3()), _dir);
    raycaster.far = w.range;
    const targets = zombies.filter(z => !z.dead).map(z => z.root);
    targets.push(map.mapGroup, ...extraTargets);
    const hits = raycaster.intersectObjects(targets, true);
    let h = null;
    for (const hit of hits) { if (hit.object.visible) { h = hit; break; } }
    if (h) {
      const z = h.object.userData.zombie;
      if (z) {
        const isHead = h.point.y > z.root.position.y + 1.5;
        const res = z.hit(instaT > 0 ? 9999 : w.damage * (meleeHeavy ? 1.7 : 1), isHead);
        if (res === 'kill') {
          player.points += IS_REC ? (isHead ? 100 : 60) : 50000;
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
    return;
  }
  w.mag--;
  gunshot(w);
  if (w.mag === 0 && (current === 'pistol' || current === 'm1911')) vm.setSlideLocked(true);
  hud.ammo(w.mag, w.reserve);
  const stance = (ads ? 0.6 : 1) * (player.crouch ? 0.62 : 1);
  vm.shoot(w.recoil * 83 * (player.crouch ? 0.72 : 1));
  shotsInBurst++;
  const climb = (1 + shotsInBurst * (w.rcClimb || 0)) * stance;
  recoilPitch += (w.rcUp || w.recoil) * climb;
  recoilYaw += ((Math.random() - 0.5) * 2 * (w.rcSide || 0) + (w.rcBias || 0)) * climb;
  recoilHoldT = w.rcDelay || 0.09;

  const spread = w.spread * (ads ? 0.35 : 1) * (player.crouch ? 0.6 : 1);
  for (let i = 0; i < w.pellets; i++) {
    camera.getWorldDirection(_dir);
    _dir.x += (Math.random() - 0.5) * spread * 2;
    _dir.y += (Math.random() - 0.5) * spread * 2;
    _dir.z += (Math.random() - 0.5) * spread * 2;
    _dir.normalize();
    raycaster.set(camera.getWorldPosition(new THREE.Vector3()), _dir);
    raycaster.far = 120;
    const targets = zombies.filter(z => !z.dead).map(z => z.root);
    targets.push(map.mapGroup, ...extraTargets);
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
          player.points += IS_REC ? (isHead ? 100 : 60) : 50000;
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
  const pb = map.playBounds;
  const rb = map.roamBounds;
  player.pos.x = Math.max(pb ? pb.minX + 0.55 : rb.minX + 0.55, Math.min(pb ? pb.maxX - 0.55 : rb.maxX - 0.55, player.pos.x));
  player.pos.z = Math.max(pb ? pb.minZ + 0.55 : rb.minZ + 0.55, Math.min(pb ? pb.maxZ - 0.55 : rb.maxZ - 0.55, player.pos.z));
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

  if ((document.pointerLockElement || gameMode) && player.status !== 'DEAD') {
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
    const floorY = map.getFloorY(player.pos.x, player.pos.z, player.pos.y - Math.min(0, player.vel.y) * dt);
    if (player.pos.y <= floorY) {
      const impact = player.vel.y;
      player.pos.y = floorY; player.vel.y = 0;
      if (!player.onGround) {
        player.onGround = true;
        sinceLastLand = 0;
        if (impact < -3) { player.vel.x *= 0.68; player.vel.z *= 0.68; landSlowT = 0.32; }
      }
    } else if (player.onGround && player.pos.y - floorY <= 0.6) {
      player.pos.y = floorY; player.vel.y = Math.min(player.vel.y, 0);
    } else if (player.onGround) {
      player.onGround = false;
    }

    collide();
    if (recorder) recorder.sample(dt, mouseDown, ads);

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
      if (bot.beingRevivedT >= player.reviveTime) { bot.revive(); hud.announce('ALIADO REANIMADO', 1600); }
    } else if (fHoldT >= 0) {
      fHoldT += dt;
      if (fHoldT >= 0.55 && !fUsed) { fUsed = true; tryBuy(true); }
    }
    if (!reviveNear && bot) bot.beingRevivedT = 0;

    // prompts
    let promptText = null;
    if (reviveNear) {
      promptText = bot.beingRevivedT > 0
        ? `Reanimando aliado… ${Math.floor(bot.beingRevivedT / player.reviveTime * 100)}%`
        : '[F] Reanimar Aliado (segurar)';
    } else if (downed) {
      promptText = player.selfReviveT > 0
        ? `Auto-reanimando… ${Math.floor(player.selfReviveT / 2.5 * 100)}%`
        : bot && bot.reviving
        ? `Aliado reanimando… ${Math.floor(bot.reviveT / player.reviveTime * 100)}%`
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
    if (!promptText && bandido && player.pos.distanceTo(bandido.machinePos) < 3.2) {
      const nw = weapons[BANDIDO_ARSENAL[(bandidoWIdx + 1) % BANDIDO_ARSENAL.length]];
      promptText = `[F] ARSENAL — ${nw.name} (segurar: munição)`;
    }
    hud.prompt(promptText);

    // câmera
    eyeH += ((downed ? 0.55 : player.crouch ? EYE.crouch : EYE.stand) - eyeH) * Math.min(1, dt * 10);
    if (recoilHoldT > 0) recoilHoldT -= dt;
    else {
      const _rw = weapons[current];
      const _rk = Math.exp(-dt * ((_rw && _rw.rcRecover) || 8));
      recoilPitch *= _rk; recoilYaw *= _rk;
      if (Math.abs(recoilPitch) < 0.002 && Math.abs(recoilYaw) < 0.002) shotsInBurst = 0;
    }
    camera.position.set(player.pos.x, player.pos.y + eyeH, player.pos.z);
    camera.rotation.set(player.pitch + recoilPitch, player.yaw + recoilYaw, 0, 'YXZ');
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
          if (z.hasEnteredArena) z.root.position.y = z.groundY || 0;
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
      let movedA = false;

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
          movedA = true;
          map.resolveCollisions(bp, 0.42);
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
          movedA = true;
          map.resolveCollisions(t.pos, 0.45);
        }
      }

      if (movedA) map.resolveCollisions(ap, 0.42);
    }
    toxicGas.update(dt, player.pos, hurtPlayer);
    if (gameMode === 'zombies' && bot && bot.status !== 'DEAD') {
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
          givePerk: pm => { player.perks.add(pm.id); applyPerk(pm.id, player, weapons); hud.perk(pm.icon, pm.color, pm.id); if (vm && vm.drink) vm.drink(pm.color, pm.name); },
          wallBuys: map.wallBuys,
          buyToWeapon,
          papPos: papMachine.position,
          papSys,
        },
      });
      if (bot.status === 'ALIVE') toxicGas.update(dt, bot.root.position, d => bot.takeDamage(d, onBotDowned));
    }

    // bleedout do aliado + ícone de revive com countdown (congela durante o revive)
    if (gameMode === 'zombies' && bot && bot.status === 'DOWNED') {
      if (!(reviveNear && fHoldT >= 0)) bot.bleedT -= dt;
      if (bot.bleedT <= 0) { bot.die(); hud.announce('ALIADO MORTO', 2200); }
    }
    const allySec = gameMode === 'zombies' && bot && bot.status === 'DOWNED' ? Math.max(0, Math.ceil(bot.bleedT)) : -1;
    if (allySec !== lastAllySec) { lastAllySec = allySec; hud.allyDown(allySec >= 0 ? allySec : null); }
    const bhp = bot && bot.status !== 'DEAD' ? Math.ceil(bot.hp) * 100000 + bot.points : -1;
    if (bhp !== lastBotHp) { lastBotHp = bhp; hud.botHp(bot ? bot.hp : 0, bot ? bot.maxHp : 120, bhp >= 0, bot ? bot.points : 0); }
    const bperks = bot ? bot.perks.size : -1;
    if (bperks !== lastBotPerks) { lastBotPerks = bperks; hud.botPerks(bot ? [...bot.perks.values()] : []); }

    // sangramento do DOWNED + fim de jogo (squad wipe ou bleedout)
    if (gameMode === 'zombies' && player.status === 'DOWNED') {
      if (!(bot && bot.reviving)) player.bleedT -= dt;
      if (player.bleedT <= 0 || !bot || bot.status !== 'ALIVE') {
        if (player.perks.has('revive')) {
          player.selfReviveT += dt;
          if (player.selfReviveT >= 2.5) {
            player.perks.delete('revive');
            hud.removePerk('revive');
            revivePlayer();
            hud.announce('QUICK REVIVE — AUTO-REANIMAÇÃO', 1800);
          }
        } else {
          player.status = 'DEAD';
          if (recorder) recorder.flush(round);
          document.exitPointerLock();
          hud.gameOver(round);
        }
      }
    }

    // regen de vida: após 4s sem dano, recupera +10 a cada 0.9s
    if (player.status === 'ALIVE' && player.hp < player.maxHp) {
      regenWait -= dt;
      if (regenWait <= 0) {
        regenTick += dt;
        if (regenTick >= (player.perks.has('revive') ? 0.55 : 0.9)) {
          regenTick = 0;
          player.hp = Math.min(player.maxHp, player.hp + 10);
          hud.hp(player.hp, player.maxHp);
        }
      }
    } else regenTick = 0;

    if (bot && bot.status === 'ALIVE' && bot.hp < bot.maxHp) {
      bot.regenWait -= dt;
      if (bot.regenWait <= 0) {
        bot.regenTick += dt;
        if (bot.regenTick >= 0.9) {
          bot.regenTick = 0;
          bot.hp = Math.min(bot.maxHp, bot.hp + 10);
        }
      }
    } else if (bot) bot.regenTick = 0;

    // rounds
    if (gameMode === 'zombies') {
      if (toSpawn > 0) {
        spawnTimer -= dt;
        if (spawnTimer <= 0) { spawnZombie(); toSpawn--; spawnTimer = Math.max(1.6 - round * 0.12, 0.4); }
      } else if (zombies.every(z => z.dead)) {
        betweenT -= dt;
        if (betweenT <= 0) { betweenT = 5; startRound(round + 1); }
      }
    } else if (bandido) bandido.update(dt);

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

  if (gameMode === 'zombies') {
    mbox.update(dt);
    map.update(dt);
    papSys.update(dt);
    for (const r of papMachine.userData.rollers) r.rotation.x += dt * 5;
  }
  if (vm) {
    const moving = keys['KeyW'] || keys['KeyA'] || keys['KeyS'] || keys['KeyD'];
    vm.update(dt, {
      ads, sprint: player.sprinting,
      moving,
      speed: moving ? (player.sprinting ? 6.2 : 3.4) : 0,
      grounded: player.onGround,
      velY: player.vel.y,
      mdx: mouseDX, mdy: mouseDY,
      mag: weapons[current].mag, magSize: weapons[current].magSize,
    });
    mouseDX = mouseDY = 0;
  }
  renderer.render(scene, camera);
}

createViewModel(camera).then(v => {
  vm = v;
  window.__vm = vm;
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
  kickoff();
});

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

loop();
