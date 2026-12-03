// Grava amostras de movimento do jogador pra treinar o comportamento do bot.
// Ativa com ?record na URL. Flush por round no localStorage (mvrec_*).
// window.__dumpMoves() baixa tudo como moves_<ts>.json e limpa o storage.

const LS_PREFIX = 'mvrec_';
const SAMPLE_DT = 0.1;
const FLUSH_AT = 600;

export function createRecorder({ player, zombies, getRound, getWeapon }) {
  const RUN_ID = Date.now();
  let frames = [];
  let acc = 0, t = 0;
  let curRound = -1;

  const el = document.createElement('div');
  el.textContent = '● REC';
  el.style.cssText = 'position:fixed;top:26px;right:10px;color:#ff4040;font:bold 13px monospace;z-index:9999;pointer-events:none;text-shadow:0 0 4px #000';
  document.body.appendChild(el);
  setInterval(() => { el.style.opacity = el.style.opacity === '0.25' ? '1' : '0.25'; }, 800);

  const _zp = { x: 0, z: 0 };
  function sample(dt, firing, ads) {
    t += dt; acc += dt;
    if (acc < SAMPLE_DT) return;
    acc = 0;
    let zn = 0, zd = 99, zx = 0, zz = 0;
    for (const z of zombies) {
      if (z.dead) continue;
      const p = z.root.position;
      const d = Math.hypot(p.x - player.pos.x, p.z - player.pos.z);
      if (d < 15) zn++;
      if (d < zd) { zd = d; zx = p.x; zz = p.z; }
    }
    const za = zd < 99
      ? Math.atan2(zx - player.pos.x, -(zz - player.pos.z)) - player.yaw
      : 0;
    const norm = (a) => ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    const r = getRound();
    frames.push({
      t: +t.toFixed(2), x: +player.pos.x.toFixed(2), y: +player.pos.y.toFixed(2), z: +player.pos.z.toFixed(2),
      yaw: +player.yaw.toFixed(2), vx: +player.vel.x.toFixed(2), vz: +player.vel.z.toFixed(2),
      hp: player.hp, w: getWeapon(), f: firing ? 1 : 0, ads: ads ? 1 : 0,
      zn, zd: +(zd === 99 ? -1 : zd).toFixed(2), za: +norm(za).toFixed(2), r, run: RUN_ID,
    });
    if (frames.length >= FLUSH_AT || (curRound !== -1 && r !== curRound)) flush(r);
    curRound = r;
  }

  function flush(round) {
    if (!frames.length) return;
    try {
      const key = LS_PREFIX + 'r' + (round ?? curRound) + '_' + Date.now();
      localStorage.setItem(key, JSON.stringify(frames));
    } catch (e) { console.warn('[recorder] storage cheio, parando flush'); }
    fetch('http://localhost:8322/moves', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ run: RUN_ID, round: round ?? curRound, frames }),
    }).catch(() => {});
    frames = [];
  }

  window.__clearMoves = () => {
    const drop = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(LS_PREFIX)) drop.push(k);
    }
    drop.forEach(k => localStorage.removeItem(k));
    return drop.length + ' blocos apagados';
  };

  window.__dumpMoves = () => {
    flush(curRound);
    const all = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(LS_PREFIX)) all.push(...JSON.parse(localStorage.getItem(k)));
    }
    all.sort((a, b) => a.run - b.run || a.r - b.r || a.t - b.t);
    const blob = new Blob([JSON.stringify(all)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'moves_' + Date.now() + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    const drop = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(LS_PREFIX)) drop.push(k);
    }
    drop.forEach(k => localStorage.removeItem(k));
    return all.length + ' amostras exportadas';
  };

  return { sample, flush };
}
