const fs = require('fs');
const S = 14, O = 27;
const X = x => (x + O) * S, Z = z => (z + O) * S;
const D = {
colliders:[{x1:-22,x2:-1.1,z1:21.5,z2:22.5},{x1:1.1,x2:22,z1:21.5,z2:22.5},{x1:-1.1,x2:1.1,z1:21.55,z2:22.45,id:'w'},{x1:-1.7,x2:1.7,z1:25.35,z2:25.95},{x1:-1.7,x2:-1.1,z1:22.45,z2:25.65},{x1:1.1,x2:1.7,z1:22.45,z2:25.65},{x1:21.5,x2:22.5,z1:15.1,z2:22},{x1:21.55,x2:22.45,z1:12.9,z2:15.1,id:'w'},{x1:25.35,x2:25.95,z1:12.3,z2:15.7},{x1:22.45,x2:25.65,z1:12.3,z2:12.9},{x1:22.45,x2:25.65,z1:15.1,z2:15.7},{x1:21.5,x2:22.5,z1:-0.9,z2:4.5},{x1:21.78,x2:22.22,z1:4.5,z2:7.5,id:'door'},{x1:21.5,x2:22.5,z1:7.5,z2:12.9},{x1:21.55,x2:22.45,z1:-3.1,z2:-0.9,id:'w'},{x1:25.35,x2:25.95,z1:-3.7,z2:-0.3},{x1:22.45,x2:25.65,z1:-3.7,z2:-3.1},{x1:22.45,x2:25.65,z1:-0.9,z2:-0.3},{x1:21.5,x2:22.5,z1:-22,z2:-3.1},{x1:-22.5,x2:-21.5,z1:7.1,z2:22},{x1:-22.45,x2:-21.55,z1:4.9,z2:7.1,id:'w'},{x1:-25.95,x2:-25.35,z1:4.3,z2:7.7},{x1:-25.65,x2:-22.45,z1:4.3,z2:4.9},{x1:-25.65,x2:-22.45,z1:7.1,z2:7.7},{x1:-22.5,x2:-21.5,z1:-14.9,z2:4.9},{x1:-22.45,x2:-21.55,z1:-17.1,z2:-14.9,id:'w'},{x1:-25.95,x2:-25.35,z1:-17.7,z2:-14.3},{x1:-25.65,x2:-22.45,z1:-17.7,z2:-17.1},{x1:-25.65,x2:-22.45,z1:-14.9,z2:-14.3},{x1:-22.5,x2:-21.5,z1:-22,z2:-17.1},{x1:-22,x2:8.9,z1:-22.5,z2:-21.5},{x1:8.9,x2:11.1,z1:-22.45,z2:-21.55,id:'w'},{x1:8.3,x2:11.7,z1:-25.95,z2:-25.35},{x1:8.3,x2:8.9,z1:-25.65,z2:-22.45},{x1:11.1,x2:11.7,z1:-25.65,z2:-22.45},{x1:11.1,x2:22,z1:-22.5,z2:-21.5},{x1:-8,x2:-3,z1:7.6,z2:8.4},{x1:3,x2:8,z1:7.6,z2:8.4},{x1:-8.4,x2:-7.6,z1:15.5,z2:22},{x1:-8.4,x2:-7.6,z1:8,z2:11},{x1:7.6,x2:8.4,z1:15,z2:22},{x1:7.6,x2:8.4,z1:8,z2:11},{x1:-8.25,x2:-7.75,z1:11,z2:15.5,id:'door'},{x1:-3,x2:3,z1:7.75,z2:8.25,id:'door'},{x1:-8.4,x2:-7.6,z1:-10,z2:8},{x1:-22,x2:-15.5,z1:-10.4,z2:-9.6},{x1:-11,x2:-8,z1:-10.4,z2:-9.6},{x1:-16.1,x2:-13.9,z1:9.9,z2:12.1},{x1:-14.4,x2:-12.6,z1:-2.9,z2:-1.1},{x1:-15.5,x2:-11,z1:-10.25,z2:-9.75,id:'door'},{x1:3.2,x2:4.8,z1:-1.8,z2:-0.2},{x1:13,x2:15,z1:2,z2:4},{x1:-8,x2:5,z1:-10.4,z2:-9.6},{x1:11.5,x2:21.5,z1:-10.4,z2:-9.6},{x1:5,x2:11.5,z1:-10.25,z2:-9.75,id:'door'},{x1:21.5,x2:33.5,z1:3.5,z2:4.5},{x1:21.5,x2:33.5,z1:15.7,z2:16.7},{x1:32.5,x2:33.5,z1:4.5,z2:9},{x1:32.55,x2:33.45,z1:9,z2:11.2,id:'w'},{x1:32.5,x2:33.5,z1:11.2,z2:15.7},{x1:33.45,x2:36.65,z1:8.6,z2:9.2},{x1:33.45,x2:36.65,z1:11,z2:11.6},{x1:36.55,x2:37.15,z1:8.9,z2:11.3},{x1:27,x2:28.8,z1:9.2,z2:11}],
doors:[{id:'door_west',label:'Ala Oeste [500]',pos:{x:-8,z:13.25}},{id:'door_courtyard',label:'Pátio Central [750]',pos:{x:0,z:8}},{id:'door_pap_west',label:'Câm. Energia [1000]',pos:{x:-13.25,z:-10}},{id:'door_pap_east',label:'Câm. PaP [1250]',pos:{x:8.25,z:-10}},{id:'door_east_wing',label:'Ala Leste [1500]',pos:{x:22,z:6}}],
windows:[{x:0,z:22.75},{x:22.75,z:14},{x:22.75,z:-2},{x:-22.75,z:6},{x:-22.75,z:-16},{x:10,z:-22.75},{x:33.75,z:10.1}],
wallBuys:[{n:'OLYMPIA 500',x:7.55,z:18},{n:'MP5 SD 1000',x:-8.45,z:2},{n:'XM4 1500',x:21.45,z:-14},{n:'AK-47 2000',x:-7.55,z:-5},{n:'FFAR 1 1750',x:-12,z:-21.45},{n:'AK-47 2000',x:27.5,z:15.64}],
zones:{START:{x:0,z:14},WEST:{x:-14,z:4},COURTYARD:{x:8,z:-1},PAP_ROOM:{x:0,z:-16},EAST_WING:{x:27.5,z:12.5}},
perks:[{n:'JUGG',x:21.4,z:-7},{n:'COLA',x:21.4,z:3},{n:'TAP',x:-21.4,z:0}],
pap:{x:0,z:-18},box:{x:14,z:-2},
player:{x:0,z:15.5},bot:{x:-7.2,z:20.3}};

let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${65*S}" height="${58*S}" viewBox="0 0 ${65*S} ${58*S}" style="background:#14161c;font-family:monospace">`;
s += `<text x="10" y="24" fill="#e8e8e8" font-size="18" font-weight="bold">MAPA — vista de cima (+Z ↓ / -X ←)</text>`;
// chão das zonas
s += `<rect x="${X(-22)}" y="${Z(8)}" width="${44*S}" height="${14*S}" fill="#1e2430"/>`;
s += `<rect x="${X(-22)}" y="${Z(-10)}" width="${44*S}" height="${18*S}" fill="#1a2029"/>`;
s += `<rect x="${X(-22)}" y="${Z(-22)}" width="${44*S}" height="${12*S}" fill="#181d26"/>`;
s += `<rect x="${X(22)}" y="${Z(3.5)}" width="${11.5*S}" height="${13.2*S}" fill="#1a2029"/>`;
// colliders
for (const c of D.colliders) {
  const fill = c.id === 'w' ? '#d4a017' : c.id === 'door' ? '#2f8f4e' : '#4a5364';
  s += `<rect x="${X(c.x1)}" y="${Z(c.z1)}" width="${(c.x2-c.x1)*S}" height="${(c.z2-c.z1)*S}" fill="${fill}" stroke="#0b0d12" stroke-width="0.6"/>`;
}
// zone labels
for (const [n,z] of Object.entries(D.zones)) s += `<text x="${X(z.x)}" y="${Z(z.z)}" fill="#7f93b8" font-size="13" text-anchor="middle" font-weight="bold" opacity="0.85">${n}</text>`;
// janelas
for (const w of D.windows) {
  s += `<circle cx="${X(w.x)}" cy="${Z(w.z)}" r="7" fill="none" stroke="#d4a017" stroke-width="2.5"/>`;
  s += `<text x="${X(w.x)}" y="${Z(w.z)+3}" fill="#d4a017" font-size="8" text-anchor="middle">Z</text>`;
}
// portas + labels
for (const d of D.doors) {
  s += `<text x="${X(d.pos.x)}" y="${Z(d.pos.z)-8}" fill="#7dff9e" font-size="10" text-anchor="middle">${d.label}</text>`;
}
// wall buys
for (const w of D.wallBuys) {
  s += `<rect x="${X(w.x)-5}" y="${Z(w.z)-5}" width="10" height="10" fill="#b060ff"/>`;
  s += `<text x="${X(w.x)}" y="${Z(w.z)-8}" fill="#cf9fff" font-size="9" text-anchor="middle">${w.n}</text>`;
}
// perks
for (const p of D.perks) {
  s += `<circle cx="${X(p.x)}" cy="${Z(p.z)}" r="5.5" fill="#ff5252"/>`;
  s += `<text x="${X(p.x)}" y="${Z(p.z)+18}" fill="#ff8a80" font-size="9" text-anchor="middle">${p.n}</text>`;
}
// pap + box
s += `<rect x="${X(D.pap.x)-14}" y="${Z(D.pap.z)-7}" width="28" height="14" fill="none" stroke="#ff2ad4" stroke-width="2"/>`;
s += `<text x="${X(D.pap.x)}" y="${Z(D.pap.z)-12}" fill="#ff7ae4" font-size="10" text-anchor="middle" font-weight="bold">PACK-A-PUNCH</text>`;
s += `<rect x="${X(D.box.x)-8}" y="${Z(D.box.z)-8}" width="16" height="16" fill="#3d5a99" stroke="#8fb4ff"/>`;
s += `<text x="${X(D.box.x)}" y="${Z(D.box.z)-12}" fill="#8fb4ff" font-size="9" text-anchor="middle">BOX</text>`;
// player + bot
s += `<circle cx="${X(D.player.x)}" cy="${Z(D.player.z)}" r="6" fill="#3ddcff" stroke="#fff" stroke-width="1.5"/>`;
s += `<text x="${X(D.player.x)+10}" y="${Z(D.player.z)+4}" fill="#3ddcff" font-size="10" font-weight="bold">VOCÊ</text>`;
s += `<circle cx="${X(D.bot.x)}" cy="${Z(D.bot.z)}" r="6" fill="#5dff7a" stroke="#fff" stroke-width="1.5"/>`;
s += `<text x="${X(D.bot.x)+10}" y="${Z(D.bot.z)+4}" fill="#5dff7a" font-size="10" font-weight="bold">BELL</text>`;
// legenda
const ly = 58*S-14*S;
s += `<g font-size="10">`;
s += `<rect x="10" y="${ly}" width="12" height="12" fill="#4a5364"/><text x="26" y="${ly+10}" fill="#aab">parede</text>`;
s += `<rect x="80" y="${ly}" width="12" height="12" fill="#d4a017"/><text x="96" y="${ly+10}" fill="#aab">janela (spawn)</text>`;
s += `<rect x="180" y="${ly}" width="12" height="12" fill="#2f8f4e"/><text x="196" y="${ly+10}" fill="#aab">porta</text>`;
s += `<rect x="250" y="${ly}" width="10" height="10" fill="#b060ff"/><text x="264" y="${ly+10}" fill="#aab">wall-buy</text>`;
s += `<circle cx="340" cy="${ly+6}" r="5.5" fill="#ff5252"/><text x="350" y="${ly+10}" fill="#aab">perk</text>`;
s += `<circle cx="400" cy="${ly+6}" r="6" fill="#3ddcff"/><text x="410" y="${ly+10}" fill="#aab">você</text>`;
s += `<circle cx="455" cy="${ly+6}" r="6" fill="#5dff7a"/><text x="465" y="${ly+10}" fill="#aab">Bell</text>`;
s += `</g></svg>`;
fs.writeFileSync('mapa.svg', s);
console.log('ok mapa.svg', s.length);
