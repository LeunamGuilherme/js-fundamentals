// helpers compartilhados dos labs (cena + órbita)
import * as THREE from 'three';

export function makeStage(canvas, { bg = 0x14161c, grid = true } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bg);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.001, 100);
  camera.position.set(0.35, 0.22, 0.55);
  scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x2a2418, 1.15));
  const key = new THREE.DirectionalLight(0xfff4e0, 1.9);
  key.position.set(0.7, 1.1, 0.9);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x88aaff, 0.7);
  rim.position.set(-0.8, 0.4, -0.7);
  scene.add(rim);
  if (grid) {
    const g = new THREE.GridHelper(2, 20, 0x334, 0x223);
    g.position.y = -0.16;
    g.material.opacity = 0.5; g.material.transparent = true;
    scene.add(g);
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== w || canvas.height !== h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
  }
  return { renderer, scene, camera, resize };
}

// órbita: botão esq = gira · direita = pan · scroll = zoom
export function makeOrbit(camera, canvas, target = new THREE.Vector3(0, 0.1, 0)) {
  const sph = new THREE.Spherical().setFromVector3(camera.position.clone().sub(target));
  const cur = { az: sph.theta, el: Math.PI / 2 - sph.phi, r: sph.radius };
  const want = { ...cur };
  let drag = null;
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button === 0 || e.button === 2) drag = { x: e.clientX, y: e.clientY, pan: e.button === 2 };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    if (drag.pan) {
      const s = want.r * 0.0016;
      const right = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0);
      const up = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 1);
      target.addScaledVector(right, -dx * s).addScaledVector(up, dy * s);
    } else {
      want.az -= dx * 0.008;
      want.el = Math.max(-1.45, Math.min(1.45, want.el + dy * 0.008));
    }
  });
  addEventListener('pointerup', () => (drag = null));
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    want.r = Math.max(0.06, Math.min(4, want.r * (1 + Math.sign(e.deltaY) * 0.09)));
  }, { passive: false });
  const _v = new THREE.Vector3();
  return {
    target,
    update() {
      cur.az += (want.az - cur.az) * 0.18;
      cur.el += (want.el - cur.el) * 0.18;
      cur.r += (want.r - cur.r) * 0.18;
      _v.setFromSphericalCoords(cur.r, Math.PI / 2 - cur.el, cur.az).add(target);
      camera.position.copy(_v);
      camera.lookAt(target);
    },
    snap(az, el, r) { want.az = cur.az = az; want.el = cur.el = el; want.r = cur.r = r; },
  };
}

export function navBar(active) {
  const el = document.createElement('div');
  el.id = 'nav';
  el.innerHTML =
    '<a href="index.html">LAB</a>' +
    '<a href="chars.html" class="' + (active === 'chars' ? 'on' : '') + '">PERSONAGENS</a>' +
    '<a href="weapons.html" class="' + (active === 'weapons' ? 'on' : '') + '">ARMAS</a>' +
    '<a href="anim.html" class="' + (active === 'anim' ? 'on' : '') + '">ANIMAÇÕES</a>';
  document.body.prepend(el);
}
