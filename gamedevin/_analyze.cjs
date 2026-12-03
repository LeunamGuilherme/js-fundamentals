const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, 'runs');
const files = fs.readdirSync(dir).filter(f => f.startsWith('moves_'));
const all = [];
for (const f of files) for (const s of JSON.parse(fs.readFileSync(path.join(dir, f)))) { s._f = f; all.push(s); }
all.sort((a, b) => a.run - b.run || a.r - b.r || a.t - b.t);

const pct = (arr, p) => { if (!arr.length) return 0; const s = [...arr].sort((a, b) => a - b); return +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(2); };
const spd = s => Math.hypot(s.vx, s.vz);

// zonas (espelho de map.js zoneRects)
const rects = [
  ['ALLEY_W', -30.5, -22, -21.5, 14.5], ['NORTH_YARD', -15, 15, -35, -21.5],
  ['GARAGE', 33, 45.5, 1.5, 18.5], ['EAST_WING', 22, 33, -3.5, 15],
  ['PAP_ROOM', -14, 14, -22.5, -13], ['WEST', -22, -8, 8.5, 15.5],
  ['START', -22, 22, 15, 22], ['COURTYARD', -22, 22, -15, 15],
];
const zone = s => { for (const [n, a, b, c, d] of rects) if (s.x >= a && s.x <= b && s.z >= c && s.z <= d) return n; return 'COURTYARD'; };

// 1. distância de engajamento (atirando)
const fireD = all.filter(s => s.f && s.zd > 0).map(s => s.zd);
// 2. velocidade com zumbi perto vs longe
const near = all.filter(s => s.zd > 0 && s.zd < 8).map(spd);
const far = all.filter(s => s.zd < 0 || s.zd > 12).map(spd);
// 3. strafe: fração lateral da velocidade quando atirando com zumbi <10
let strafe = [];
for (const s of all) {
  if (!s.f || s.zd <= 0 || s.zd > 10) continue;
  const v = spd(s); if (v < 0.5) continue;
  const rad = -s.yaw * Math.PI / 180;
  const fwd = Math.abs(s.vx * Math.sin(rad) + s.vz * Math.cos(rad));
  strafe.push(1 - fwd / v);
}
// 4. fuga: quando zd cruza pra <4, velocidade e giro (za = ângulo zumbi vs yaw; perto de ±180 = correndo na direção contrária)
const flee = all.filter(s => s.zd > 0 && s.zd < 4).map(s => ({ v: spd(s), za: Math.abs(s.za) }));
// 5. deck por round
const rounds = {};
for (const s of all) { const k = s.run + '_' + s.r; (rounds[k] = rounds[k] || { n: 0, deck: 0 }).n++; if (s.y > 2) rounds[k].deck++; }
const deckRounds = Object.entries(rounds).map(([k, v]) => ({ k, pct: +(100 * v.deck / v.n).toFixed(0) })).filter(r => r.pct > 20);
// 6. rotas de kite: segmentos contíguos speed>5 com zn>=3, dur>3s → amostragem a cada 2.5m
const segs = []; let cur = [];
for (const s of all) {
  if (spd(s) > 5 && s.zn >= 3) cur.push(s); else { if (cur.length > 30) segs.push(cur); cur = []; }
}
if (cur.length > 30) segs.push(cur);
const routes = segs.map(seg => {
  const pts = [seg[0]]; for (const s of seg) { const l = pts[pts.length - 1]; if (Math.hypot(s.x - l.x, s.z - l.z) > 2.5) pts.push(s); }
  return { r: seg[0].r, n: seg.length, z: zone(seg[Math.floor(seg.length / 2)]), pts: pts.map(p => [+p.x.toFixed(1), +p.z.toFixed(1)]) };
});
// 7. heatmap de kite por célula 4m (quantas runs distintas visitaram)
const cells = {};
for (const s of all) { if (spd(s) < 5 || s.zn < 3) continue; const k = Math.round(s.x / 4) * 4 + ',' + Math.round(s.z / 4) * 4; (cells[k] = cells[k] || new Set()).add(s.run); }
const hot = Object.entries(cells).map(([k, v]) => ({ c: k, runs: v.size })).filter(h => h.runs >= 3).sort((a, b) => b.runs - a.runs);

console.log('=== engajamento (zd ao atirar) ===');
console.log('p25', pct(fireD, .25), 'p50', pct(fireD, .5), 'p75', pct(fireD, .75), 'p90', pct(fireD, .9), 'n', fireD.length);
console.log('=== velocidade ===');
console.log('zumbi<8m: p50', pct(near, .5), 'p75', pct(near, .75), 'p90', pct(near, .9));
console.log('livre   : p50', pct(far, .5), 'p75', pct(far, .75), 'p90', pct(far, .9));
console.log('=== strafe ao atirar (fração lateral) === p50', pct(strafe, .5), 'p75', pct(strafe, .75));
console.log('=== fuga zd<4 === v p50', pct(flee.map(f => f.v), .5), '|za| p50', pct(flee.map(f => f.za), .5), '(~180 = corre na direção oposta ao zumbi)');
console.log('=== deck (>20% do round em y>2) ===', deckRounds.length, 'rounds');
deckRounds.slice(0, 15).forEach(r => console.log(' ', r.k, r.pct + '%'));
console.log('=== segmentos de kite (>3s, speed>5, zn>=3):', segs.length, '===');
console.log('=== células quentes (>=3 runs distintas) ===');
hot.forEach(h => console.log(' ', h.c, '->', h.runs, 'runs'));
fs.writeFileSync(path.join(__dirname, 'runs', '_routes.json'), JSON.stringify(routes, null, 1));
console.log('rotas -> runs/_routes.json');
