// Pack-a-Punch: camuflagens por tier + upgrades de status + máquina 3D
import * as THREE from 'three';

// Tier I: ondas líquidas verde-neon (seamless)
function papTier1Texture() {
  const size = 128;
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d');
  const img = x.createImageData(size, size), d = img.data;
  for (let y = 0; y < size; y++) {
    for (let px = 0; px < size; px++) {
      const nx = (px / size) * Math.PI * 2;
      const ny = (y / size) * Math.PI * 2;
      const wave = Math.sin(nx * 3 + Math.sin(ny * 2) * 1.8 + Math.cos(nx + ny) * 1.2);
      const ridge = Math.pow(Math.abs(wave), 0.65);
      const i = (y * size + px) * 4;
      d[i] = Math.floor(ridge * 70);
      d[i + 1] = Math.floor(20 + ridge * 235);
      d[i + 2] = Math.floor(15 + ridge * 130);
      d[i + 3] = 255;
    }
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  return t;
}

// Tier II: grafite pop-art magenta/roxo com ícones
function papTier2Texture() {
  const size = 128;
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d');
  const grad = x.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#8f14c9');
  grad.addColorStop(0.5, '#ff1e9c');
  grad.addColorStop(1, '#58129c');
  x.fillStyle = grad;
  x.fillRect(0, 0, size, size);
  const splashes = ['#ff47b6', '#6a0dad', '#b829ff', '#ff77cc', '#00e5ff'];
  for (let i = 0; i < 28; i++) {
    x.fillStyle = splashes[i % splashes.length];
    x.beginPath();
    x.arc((i * 37) % size, (i * 53) % size, 6 + (i % 9), 0, Math.PI * 2);
    x.fill();
  }
  const wrapped = (draw, px, py) => {
    for (let ox = -size; ox <= size; ox += size)
      for (let oy = -size; oy <= size; oy += size) {
        x.save(); x.translate(px + ox, py + oy); draw(); x.restore();
      }
  };
  const mushroom = () => {
    x.fillStyle = '#ff9900'; x.fillRect(-4, 0, 8, 10);
    x.fillStyle = '#ffee33';
    x.beginPath(); x.ellipse(0, -2, 12, 6, 0, 0, Math.PI * 2); x.fill();
  };
  wrapped(mushroom, 32, 34); wrapped(mushroom, 96, 98);
  const ghost = () => {
    x.fillStyle = '#ffffff';
    x.beginPath();
    x.arc(0, -3, 8, Math.PI, 0);
    x.lineTo(8, 9); x.lineTo(3, 5); x.lineTo(0, 9); x.lineTo(-3, 5); x.lineTo(-8, 9);
    x.closePath(); x.fill();
    x.fillStyle = '#111111';
    x.fillRect(-4, -4, 2.5, 3); x.fillRect(1.5, -4, 2.5, 3);
  };
  wrapped(ghost, 88, 30); wrapped(ghost, 28, 94);
  x.strokeStyle = '#140824'; x.lineWidth = 2.2;
  for (let i = 0; i < 12; i++) {
    const bx2 = (i * 43) % size, by2 = (i * 29) % size;
    x.beginPath();
    x.moveTo(bx2, by2); x.lineTo(bx2 + 8, by2 + 6); x.lineTo(bx2 + 2, by2 + 12);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  return t;
}

// Tier III: azul ciano elétrico com doodles brancos/verde-limão
function papTier3Texture() {
  const size = 128;
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d');
  x.fillStyle = '#0066cc';
  x.fillRect(0, 0, size, size);
  for (let i = 0; i < 24; i++) {
    x.fillStyle = i % 2 === 0 ? 'rgba(0,225,255,.35)' : 'rgba(0,45,120,.35)';
    x.beginPath();
    x.arc((i * 47) % size, (i * 31) % size, 12 + (i % 10), 0, Math.PI * 2);
    x.fill();
  }
  const wrapped = (draw, px, py) => {
    for (let ox = -size; ox <= size; ox += size)
      for (let oy = -size; oy <= size; oy += size) {
        x.save(); x.translate(px + ox, py + oy); draw(); x.restore();
      }
  };
  const monster = () => {
    x.strokeStyle = '#8cff66'; x.fillStyle = '#003b73'; x.lineWidth = 2;
    x.beginPath(); x.arc(0, 0, 12, 0, Math.PI * 2); x.fill(); x.stroke();
    x.fillStyle = '#ffffff';
    x.beginPath();
    x.arc(-4, -3, 2.5, 0, Math.PI * 2); x.arc(4, -3, 2.5, 0, Math.PI * 2);
    x.fill();
    x.strokeStyle = '#ffffff'; x.lineWidth = 1.5;
    x.beginPath(); x.arc(0, 2, 7, 0.1, Math.PI - 0.1); x.stroke();
  };
  wrapped(monster, 36, 38); wrapped(monster, 98, 96);
  const ttt = () => {
    x.strokeStyle = '#ffffff'; x.lineWidth = 1.8;
    x.beginPath();
    x.moveTo(-4, -10); x.lineTo(-4, 10);
    x.moveTo(4, -10); x.lineTo(4, 10);
    x.moveTo(-10, -4); x.lineTo(10, -4);
    x.moveTo(-10, 4); x.lineTo(10, 4);
    x.stroke();
  };
  wrapped(ttt, 92, 34); wrapped(ttt, 32, 98);
  x.lineWidth = 1.5;
  for (let i = 0; i < 16; i++) {
    x.strokeStyle = i % 3 === 0 ? '#8cff66' : '#ffffff';
    x.beginPath();
    x.arc((i * 39 + 11) % size, (i * 57 + 7) % size, 3.5, 0, Math.PI * 1.5);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  return t;
}

export class PackAPunchSystem {
  constructor() {
    this.tiers = {
      1: { tier: 1, name: 'PACK-A-PUNCH I', cost: 5000, damageMult: 2.0, magMult: 1.5, fireRateMult: 0.88, reloadMult: 0.8, tracerColor: 0x00ff66, hudColor: '#00ff66', material: null },
      2: { tier: 2, name: 'PACK-A-PUNCH II', cost: 15000, damageMult: 4.0, magMult: 2.0, fireRateMult: 0.8, reloadMult: 0.68, tracerColor: 0xff2ad4, hudColor: '#ff47e0', material: null },
      3: { tier: 3, name: 'PACK-A-PUNCH III', cost: 30000, damageMult: 8.0, magMult: 2.5, fireRateMult: 0.72, reloadMult: 0.55, tracerColor: 0x00e5ff, hudColor: '#00e5ff', material: null },
    };
    const t1 = papTier1Texture();
    this.tiers[1].material = new THREE.MeshStandardMaterial({
      map: t1, emissive: new THREE.Color(0x00ff66), emissiveMap: t1,
      emissiveIntensity: 0.85, roughness: 0.25, metalness: 0.65,
    });
    const t2 = papTier2Texture();
    this.tiers[2].material = new THREE.MeshStandardMaterial({
      map: t2, emissive: new THREE.Color(0xd938ff), emissiveMap: t2,
      emissiveIntensity: 0.72, roughness: 0.28, metalness: 0.55,
    });
    const t3 = papTier3Texture();
    this.tiers[3].material = new THREE.MeshStandardMaterial({
      map: t3, emissive: new THREE.Color(0x00d9ff), emissiveMap: t3,
      emissiveIntensity: 0.82, roughness: 0.25, metalness: 0.6,
    });
  }

  // scroll das camuflagens (custo ~0)
  update(dt) {
    this.tiers[1].material.map.offset.x += dt * 0.16;
    this.tiers[1].material.map.offset.y += dt * 0.11;
    this.tiers[2].material.map.offset.x -= dt * 0.08;
    this.tiers[2].material.map.offset.y += dt * 0.09;
    this.tiers[3].material.map.offset.x += dt * 0.07;
    this.tiers[3].material.map.offset.y -= dt * 0.07;
  }

  // pinta a arma com a camuflagem do tier — pula mãos/braços (papIgnore) e decalques
  applyCamoToWeapon(weaponGroup, level) {
    const mat = this.tiers[level] && this.tiers[level].material;
    if (!mat) return;
    weaponGroup.traverse(child => {
      if (!child.isMesh) return;
      for (let p = child.parent; p && p !== weaponGroup; p = p.parent)
        if (p.userData && p.userData.papIgnore) return;
      if (child.material && child.material.transparent) return;
      // geometria sem UV (ex.: pistola.json) ganha UV plana pro emissive aparecer
      if (!child.geometry.attributes.uv) {
        const n = child.geometry.attributes.position.count;
        child.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2).fill(0.5), 2));
      }
      if (!child.userData.origMat) child.userData.origMat = child.material;
      child.material = mat;
    });
  }

  // sobe a arma de tier — adaptado ao schema do jogo (segundos, mag/reserve)
  upgradeWeapon(w) {
    const cur = w.papLevel || 0;
    if (cur >= 3) return null;
    const next = cur + 1;
    const t = this.tiers[next];
    if (!w.papBase) {
      w.papBase = {
        name: w.name, damage: w.damage, magSize: w.magSize,
        reserveMax: w.reserveMax, fireInterval: w.fireInterval, reloadTime: w.reloadTime,
      };
    }
    const b = w.papBase;
    w.papLevel = next;
    w.name = `${b.name} [PaP ${'I'.repeat(next)}]`;
    w.damage = Math.round(b.damage * t.damageMult);
    w.magSize = Math.round(b.magSize * t.magMult);
    w.mag = w.magSize;
    w.reserveMax = b.reserveMax === Infinity ? Infinity : Math.round(b.reserveMax * t.magMult);
    w.reserve = w.reserveMax;
    w.fireInterval = Math.max(0.035, b.fireInterval * t.fireRateMult);
    w.reloadTime = b.reloadTime * t.reloadMult;
    return t;
  }

  // máquina 3D do Pack-a-Punch
  createMachine() {
    const m = new THREE.Group();
    const body = new THREE.MeshStandardMaterial({ color: 0x2b1d38, roughness: 0.45, metalness: 0.75 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xd4a437, roughness: 0.3, metalness: 0.85 });
    const neonC = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
    const neonP = new THREE.MeshBasicMaterial({ color: 0xff2ad4 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.1, 0.9), body);
    base.position.y = 1.05;
    m.add(base);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.18, 0.12), gold);
    frame.position.set(0, 1.09, 0.42);
    m.add(frame);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.36, 0.3), new THREE.MeshBasicMaterial({ color: 0x09050d }));
    slot.position.set(0, 1.15, 0.38);
    m.add(slot);
    const rollTop = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.88, 12), neonC);
    rollTop.rotation.z = Math.PI / 2;
    rollTop.position.set(0, 1.24, 0.45);
    const rollBot = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.88, 12), neonP);
    rollBot.rotation.z = Math.PI / 2;
    rollBot.position.set(0, 1.06, 0.45);
    m.add(rollTop, rollBot);

    // letreiro neon
    const sc = document.createElement('canvas'); sc.width = 256; sc.height = 64;
    const sx = sc.getContext('2d');
    sx.fillStyle = '#140820'; sx.fillRect(0, 0, 256, 64);
    sx.strokeStyle = '#ff2ad4'; sx.lineWidth = 4; sx.strokeRect(4, 4, 248, 56);
    sx.fillStyle = '#00f0ff'; sx.font = 'bold 26px sans-serif'; sx.textAlign = 'center';
    sx.fillText('PACK-A-PUNCH', 128, 42);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.25, 0.32),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc) })
    );
    sign.position.set(0, 1.82, 0.49);
    m.add(sign);

    const light = new THREE.PointLight(0xff2ad4, 2.5, 8, 2);
    light.position.set(0, 1.6, 1.2);
    m.add(light);

    m.userData.rollers = [rollTop, rollBot];
    return m;
  }

  // acorde sintetizado de upgrade — reusa o AudioContext do jogo
  playUpgradeSound(actx) {
    if (!actx) return;
    const now = actx.currentTime;
    [220, 330, 440, 660, 880].forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
      o.frequency.setValueAtTime(f, now + i * 0.08);
      o.frequency.exponentialRampToValueAtTime(f * 1.5, now + i * 0.08 + 0.35);
      g.gain.setValueAtTime(0.08, now + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.4);
      o.connect(g); g.connect(actx.destination);
      o.start(now + i * 0.08);
      o.stop(now + i * 0.08 + 0.42);
    });
  }
}
