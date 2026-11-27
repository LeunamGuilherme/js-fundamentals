// Paredes de compra (contorno de giz + brilho) e máquinas de perks
import * as THREE from 'three';

function chalkCanvas(draw, w = 512, h = 256) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.clearRect(0, 0, w, h);
  draw(x, w, h);
  // pó de giz
  for (let i = 0; i < 400; i++) {
    x.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`;
    x.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
  }
  const t = new THREE.CanvasTexture(c);
  return t;
}

function chalkGun(x, w, h, kind) {
  x.strokeStyle = 'rgba(255,255,255,.95)';
  x.lineWidth = 5;
  x.lineJoin = 'round';
  x.lineCap = 'round';
  x.shadowColor = 'rgba(255,255,255,.7)';
  x.shadowBlur = 10;
  x.translate(w / 2, h * 0.52);
  const s = w / 560;
  x.scale(s, s);
  x.beginPath();
  if (kind === 'smg') {            // MP5: handguard, mag curvo, coronha, cano curto
    x.moveTo(-230, 10); x.lineTo(-160, 10); x.lineTo(-155, 30); // coronha
    x.lineTo(-155, -25); x.lineTo(-60, -32); x.lineTo(40, -32); // receiver topo
    x.lineTo(150, -28); x.lineTo(195, -18); x.lineTo(195, 8);   // handguard
    x.lineTo(150, 15); x.lineTo(40, 15);                        // handguard baixo
    x.lineTo(-30, 15); x.lineTo(-30, 30);                       // descida p/ grip
    x.lineTo(-10, 30); x.lineTo(-25, 85); x.lineTo(-55, 85);    // grip
    x.lineTo(-70, 30); x.lineTo(-60, 15);
    x.moveTo(195, -12); x.lineTo(235, -12); x.lineTo(235, 2); x.lineTo(195, 2); // cano
    x.moveTo(205, -12); x.lineTo(205, -22);                     // massa de mira
    x.moveTo(30, 15); x.lineTo(55, 90); x.lineTo(95, 90); x.lineTo(70, 15); // mag curvo
    x.moveTo(-150, -32); x.lineTo(-150, -45);                   // alça traseira
  } else if (kind === 'shotgun') { // escopeta: coronha, cano longo, pump
    x.moveTo(-240, 60); x.lineTo(-195, 15); x.lineTo(-120, 10);
    x.lineTo(-120, -18); x.lineTo(220, -18); x.lineTo(220, 0); x.lineTo(-60, 0);
    x.moveTo(-60, 0); x.lineTo(-75, 45); x.lineTo(-45, 60);
    x.moveTo(40, 0); x.lineTo(140, 0); x.lineTo(140, 22); x.lineTo(60, 22); x.closePath(); // pump
    x.moveTo(-105, -18); x.lineTo(-105, -30);
  } else {                          // rifle: AR style
    x.moveTo(-235, 15); x.lineTo(-175, 15); x.lineTo(-170, 40);
    x.lineTo(-160, -30); x.lineTo(-40, -38); x.lineTo(60, -38);
    x.lineTo(60, -15); x.lineTo(-30, -15); x.lineTo(-30, 10); x.lineTo(-60, 10);
    x.moveTo(60, -28); x.lineTo(230, -28); x.lineTo(230, -14); x.lineTo(60, -14); // cano+guard
    x.moveTo(100, -28); x.lineTo(100, 0); x.lineTo(180, 0); x.lineTo(180, -28);   // handguard
    x.moveTo(-15, 10); x.lineTo(10, 70); x.lineTo(45, 70); x.lineTo(25, 10);      // mag
    x.moveTo(-20, -38); x.lineTo(-20, -60); x.lineTo(30, -60); x.lineTo(30, -38); // mira
    x.moveTo(215, -28); x.lineTo(215, -48);
  }
  x.stroke();
}

function chalkText(x, w, h, line1, line2, color) {
  x.fillStyle = 'rgba(255,255,255,.95)';
  x.shadowColor = color; x.shadowBlur = 14;
  x.textAlign = 'center';
  x.font = 'bold 44px "Comic Sans MS", cursive';
  x.fillText(line1, w / 2, h * 0.82);
  x.font = 'bold 34px "Comic Sans MS", cursive';
  x.fillText(line2, w / 2, h * 0.96);
}

// parede de compra: quad na parede com giz + brilho
export function makeWallBuy(scene, { pos, rotY = 0, kind, name, price, ammoPrice, glow }) {
  const group = new THREE.Group();
  group.position.set(...pos);
  group.rotation.y = rotY;

  // parede atrás
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 2.8, 0.25),
    new THREE.MeshStandardMaterial({ color: 0x2e2a26, roughness: 0.95 })
  );
  wall.position.z = -0.15;
  group.add(wall);

  const tex = chalkCanvas((x, w, h) => {
    chalkGun(x, w, h * 0.68, kind);
    x.save(); x.translate(0, 0);
    chalkText(x, w, h, name, `${price} pts`, glow);
    x.restore();
  });
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 2.1),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true })
  );
  board.position.set(0, 0.35, 0.02);
  group.add(board);

  const light = new THREE.PointLight(glow, 1.6, 6, 2);
  light.position.set(0, 0.5, 0.8);
  group.add(light);

  scene.add(group);
  return {
    group, kind, name, price, ammoPrice,
    // chamado quando jogador perto — retorna texto do prompt ou null
    prompt(playerPos) {
      const d = group.position.distanceTo(playerPos);
      return d < 2.6 ? `[F] Comprar ${name} — ${price} pts\n[F segurar] munição — ${ammoPrice} pts` : null;
    },
  };
}

// máquina de perk (estilo vending)
export function makePerkMachine(scene, { pos, rotY = 0, id, name, price, color, icon }) {
  const group = new THREE.Group();
  group.position.set(...pos);
  group.rotation.y = rotY;

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 2.3, 0.8),
    new THREE.MeshStandardMaterial({ color: 0x27201e, roughness: 0.7 })
  );
  group.add(body);

  const tex = chalkCanvas((x, w, h) => {
    x.fillStyle = color;
    x.font = 'bold 120px serif';
    x.textAlign = 'center';
    x.shadowColor = color; x.shadowBlur = 26;
    x.fillText(icon, w / 2, h * 0.48);
    x.font = 'bold 52px "Comic Sans MS", cursive';
    x.fillStyle = '#fff';
    x.fillText(name, w / 2, h * 0.72);
    x.font = 'bold 40px "Comic Sans MS", cursive';
    x.fillText(`${price} pts`, w / 2, h * 0.88);
  }, 256, 512);
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(1.05, 2.15),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true })
  );
  face.position.z = 0.41;
  group.add(face);

  const light = new THREE.PointLight(color, 2.2, 7, 2);
  light.position.set(0, 0.4, 1.2);
  group.add(light);

  scene.add(group);
  return {
    group, id, name, price, color, icon,
    prompt(playerPos, owned) {
      const d = group.position.distanceTo(playerPos);
      if (d >= 2.6) return null;
      return owned ? `${name} — já possui` : `[F] ${name} — ${price} pts`;
    },
  };
}

// caixa misteriosa: caixa de madeira + feixe ciano no céu + arma flutuante sorteada
export function makeMysteryBox(scene, { pos, rotY = 0, price = 950, items = [] }) {
  const group = new THREE.Group();
  group.position.set(...pos);
  group.rotation.y = rotY;

  // caixa de madeira + tampa + molduras
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 0.85 });
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x46301a, roughness: 0.9 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.75, 0.9), woodMat);
  base.position.y = 0.38;
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.18, 0.96), woodDark);
  lid.position.y = 0.82;
  group.add(base, lid);
  for (const sx of [-0.6, 0, 0.6]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.78, 0.94), woodDark);
    strap.position.set(sx, 0.39, 0);
    group.add(strap);
  }

  // '?' ciano brilhante na tampa
  const qTex = chalkCanvas((x, w, h) => {
    x.font = 'bold 190px "Comic Sans MS", cursive';
    x.textAlign = 'center';
    x.fillStyle = '#aef3ff';
    x.shadowColor = '#55e0ff'; x.shadowBlur = 30;
    x.fillText('?', w / 2, h * 0.82);
  }, 256, 256);
  const mark = new THREE.Mesh(
    new THREE.PlaneGeometry(0.55, 0.55),
    new THREE.MeshBasicMaterial({ map: qTex, transparent: true })
  );
  mark.rotation.x = -Math.PI / 2;
  mark.position.y = 0.915;
  group.add(mark);

  // feixe vertical ciano (sempre visível — atravessa a névoa)
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.34, 60, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x55e0ff, transparent: true, opacity: 0.15, fog: false,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    })
  );
  beam.position.y = 30;
  group.add(beam);

  // display flutuante: silhueta de arma + placa de nome (atualiza durante o giro)
  const disp = new THREE.Group();
  disp.position.y = 1.5;
  const gunMat = new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: 0.5, metalness: 0.5 });
  const gb = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.09, 0.1), gunMat);
  const gm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.2, 0.08), gunMat); gm.position.set(0.05, -0.12, 0);
  const gg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.08), gunMat); gg.position.set(-0.16, -0.08, 0);
  disp.add(gb, gm, gg);
  const plateC = document.createElement('canvas'); plateC.width = 256; plateC.height = 64;
  const pctx = plateC.getContext('2d');
  const plateT = new THREE.CanvasTexture(plateC);
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.24),
    new THREE.MeshBasicMaterial({ map: plateT, transparent: true, side: THREE.DoubleSide })
  );
  plate.position.y = 0.42;
  disp.add(plate);
  disp.visible = false;
  group.add(disp);

  scene.add(group);

  function setPlate(text) {
    pctx.clearRect(0, 0, 256, 64);
    pctx.font = 'bold 38px "Segoe UI", Arial';
    pctx.textAlign = 'center';
    pctx.fillStyle = '#aef3ff';
    pctx.shadowColor = '#55e0ff'; pctx.shadowBlur = 14;
    pctx.fillText(text, 128, 45);
    plateT.needsUpdate = true;
  }

  const api = {
    group, price, items,
    state: 'idle', // 'idle' | 'cycle' | 'offer' | 'cool'
    t: 0, swap: 0, offer: null, _last: -1,
    tryOpen() {
      if (api.state !== 'idle' || !items.length) return false;
      api.state = 'cycle'; api.t = 0; api.swap = 1; // swap=1 força primeira troca imediata
      disp.visible = true;
      return true;
    },
    claim() {
      if (api.state !== 'offer') return null;
      const item = api.offer;
      api.state = 'cool'; api.t = 0;
      disp.visible = false;
      return item;
    },
    update(dt) {
      beam.rotation.y += dt * 0.5;
      if (api.state === 'cycle') {
        api.t += dt; api.swap += dt;
        disp.rotation.y += dt * 4;
        if (api.swap >= 0.13 && api.t < 2.8) {
          api.swap = 0;
          let i;
          do { i = (Math.random() * items.length) | 0; } while (i === api._last && items.length > 1);
          api._last = i;
          api.offer = items[i];
          setPlate(api.offer.name);
        }
        if (api.t >= 3) { api.state = 'offer'; api.t = 0; }
      } else if (api.state === 'offer') {
        api.t += dt;
        disp.rotation.y += dt * 1.2;
        if (api.t >= 7) { api.state = 'cool'; api.t = 0; disp.visible = false; }
      } else if (api.state === 'cool') {
        api.t += dt;
        if (api.t >= 2.5) api.state = 'idle';
      }
    },
  };
  return api;
}
