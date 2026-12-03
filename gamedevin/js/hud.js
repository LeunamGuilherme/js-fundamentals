// HUD: pontos, vida, munição, round, perks, prompts, hitmarker, dano
const $ = id => document.getElementById(id);

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X',
  'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];

export const hud = {
  points(v) { $('points').textContent = v; },
  hp(v, max = 100) {
    $('hp').textContent = Math.max(0, Math.ceil(v));
    $('hpbar').firstElementChild.style.width = Math.max(0, v / max * 100) + '%';
  },
  ammo(mag, res, name) {
    $('ammo').innerHTML = `${mag} <small>/ ${isFinite(res) ? res : '∞'}</small>`;
    if (name) $('gunname').textContent = name;
  },
  round(n) { $('round').textContent = ROMAN[n] || n; },
  ads(on) { $('crosshair').classList.toggle('ads', on); },
  prompt(text) {
    const p = $('prompt');
    if (text) { p.textContent = text; p.style.display = 'block'; }
    else p.style.display = 'none';
  },
  botHp(hp, max, visible = true, pts = null) {
    const w = $('botwrap');
    if (!w) return;
    if (!visible) { w.style.display = 'none'; return; }
    w.style.display = 'flex';
    $('botbar').firstElementChild.style.width = `${Math.max(0, (hp / max) * 100)}%`;
    $('bothp').textContent = Math.ceil(hp);
    if (pts != null) $('botpts').textContent = pts;
  },
  botPerks(perks) {
    const el = $('botperks');
    if (!el) return;
    el.innerHTML = perks.map(p => `<span class="botperk" style="color:${p.color}" title="${p.name}">${p.icon}</span>`).join('');
  },
  allyDown(secs) {
    const d = $('allydown');
    if (!d) return;
    if (secs == null) { d.style.display = 'none'; return; }
    d.style.display = 'block';
    d.textContent = `✚ ALIADO CAÍDO — ${secs}s`;
  },
  hitmarker(kill) {
    const h = $('hitmarker');
    h.classList.toggle('kill', !!kill);
    h.style.opacity = 1;
    clearTimeout(h._t);
    h._t = setTimeout(() => h.style.opacity = 0, 120);
  },
  powerup(secs) {
    const p = $('powerup');
    if (secs > 0) { p.style.display = 'flex'; $('putime').textContent = secs; }
    else p.style.display = 'none';
  },
  announce(text, ms = 1600) {
    const a = $('announce');
    a.textContent = text;
    a.style.opacity = 1;
    clearTimeout(a._t);
    a._t = setTimeout(() => a.style.opacity = 0, ms);
  },
  damage() {
    const d = $('dmg');
    d.style.opacity = 1;
    clearTimeout(d._t);
    d._t = setTimeout(() => d.style.opacity = 0, 300);
  },
  perk(icon, color, id) {
    const d = document.createElement('div');
    d.className = 'perk';
    d.textContent = icon;
    d.style.borderColor = color;
    d.style.color = color;
    if (id) d.dataset.pid = id;
    $('perks').appendChild(d);
  },
  removePerk(id) {
    const el = $('perks').querySelector(`[data-pid="${id}"]`);
    if (el) el.remove();
  },
  gameOver(round) {
    const s = $('start');
    s.querySelector('h1').textContent = 'FIM DE JOGO';
    s.querySelector('p').innerHTML = `Você sobreviveu até o round <b style="color:#ffd24d">${round}</b>`;
    s.querySelector('.go').textContent = 'CLIQUE PARA REINICIAR';
    s.style.display = 'flex';
  },
};
