import * as THREE from 'three';

// =========================================================
// GAS MASK PARAMETRIZADA — buildGasMask(params)
// Defaults = visual atual do bot_operator.js (bloco GM_*)
// Editar no laboratório: lab/mask.html (gera JSON de params)
// =========================================================

export const GM_DEFAULTS = {
  hood:  { visible: true, color: '#3f472c', sx: 0.94, sy: 1.16, sz: 1.02 },
  face:  { r: 0.116, sx: 0.98, sy: 1.06, sz: 1.08, y: 0.152, z: 0.015 },
  jaw:   { y: 0.085, z: 0.042, rotX: 0.15 },
  eye:   { spacing: 0.048, y: 0.176, z: 0.134, tilt: 0.12, rimR: 0.042, lensR: 0.034, eyeballR: 0.023, irisR: 0.010, squashX: 1.0, squashY: 1.0 },
  snout: { y: 0.118, z: 0.136, rotX: 0.04, scale: 1.0 },
  filter:{ x: 0.010, y: 0.052, z: 0.150, rotX: 0.38, rotZ: 0.32, r: 0.045, h: 0.066 },
  valveL:{ x: -0.048, y: 0.096, z: 0.126, rotY: -0.42 },
  valveR:{ x: 0.042, y: 0.09, z: 0.126, rotY: 0.42 },
  straps:{ visible: true },
  colors:{
    mask:   0x25292b,
    trim:   0x3d413e,
    filter: 0x3b4231,
    glass:  0x1a3a30,
    glassOpacity: 0.42,
    glassGlow: 0.3,
    strap:  0x343a29,
    rivet:  0x6e766c,
    eyeWhite: 0xcfc8b8,
    iris: 0x2b2016,
  },
  // peças adicionadas no laboratório: { type, pos:[x,y,z], rot:[x,y,z], size, color }
  custom: [],
  // nomes GM_* apagados com a borracha
  hidden: [],
  // posições sobrescritas pelo editor: { 'GM_EyeL': [x,y,z] }
  moves: {},
  // escalas sobrescritas pelo editor (dimensões): { 'GM_EyeL': [x,y,z] }
  scales: {},
};

function knitTexture(base = '#3f472c') {
  if (typeof base === 'number') base = '#' + base.toString(16).padStart(6, '0');
  const canvas = document.createElement('canvas');
  canvas.width = 128; canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const hi = 'rgba(84,95,58,0.34)', lo = 'rgba(24,28,16,0.36)', mid = 'rgba(62,70,44,0.22)';
  ctx.fillStyle = base; ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 2) {
    const rowShift = (y / 2) % 2 === 0 ? 0 : 1;
    for (let x = 0; x < 128; x += 2) {
      const v = (x + y + rowShift) % 4;
      if (v === 0) ctx.fillStyle = hi;
      else if (v === 1) ctx.fillStyle = lo;
      else if (v === 2) ctx.fillStyle = mid;
      else continue;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(95,108,68,0.14)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(14,16,10,0.34)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function mergeParams(over = {}) {
  const out = {};
  for (const k of Object.keys(GM_DEFAULTS)) {
    if (Array.isArray(GM_DEFAULTS[k])) {
      out[k] = over[k] ? JSON.parse(JSON.stringify(over[k])) : [];
    } else {
      out[k] = { ...GM_DEFAULTS[k], ...(over[k] || {}) };
    }
  }
  return out;
}

// peças do laboratório — retornam Group/Mesh já posicionados
function buildCustomPart(cp) {
  const mat = (c = 0x25292b, r = 0.7, m = 0.15) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const s = cp.size || 0.02;
  let g;
  switch (cp.type) {
    case 'sphere':
    case 'blob':
      g = new THREE.Mesh(new THREE.SphereGeometry(s, 12, 10), mat(cp.color));
      break;
    case 'torus': {
      g = new THREE.Mesh(new THREE.TorusGeometry(s, Math.max(0.002, s * 0.16), 8, 20), mat(cp.color, 0.5, 0.5));
      break;
    }
    case 'cylinder':
      g = new THREE.Mesh(new THREE.CylinderGeometry(s, s * 0.96, s * 1.7, 14), mat(cp.color));
      break;
    case 'box':
      g = new THREE.Mesh(new THREE.BoxGeometry(s * 1.6, s, s * 1.2), mat(cp.color));
      break;
    case 'goggles': {
      g = new THREE.Group();
      const k = cp.size || 1;
      [-1, 1].forEach((side) => {
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.042 * k, 0.042 * k, 0.013, 14), mat(0x3d413e, 0.45, 0.65));
        rim.rotation.x = Math.PI / 2;
        rim.position.x = side * 0.048 * k;
        g.add(rim);
        const lens = new THREE.Mesh(
          new THREE.CylinderGeometry(0.034 * k, 0.034 * k, 0.005, 14),
          new THREE.MeshStandardMaterial({ color: 0x1a3a30, roughness: 0.12, metalness: 0.85, transparent: true, opacity: 0.42, emissive: 0x14332a, emissiveIntensity: 0.3 })
        );
        lens.rotation.x = Math.PI / 2;
        lens.position.set(side * 0.048 * k, 0, 0.008);
        g.add(lens);
      });
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.03 * k, 0.008 * k, 0.01 * k), mat(0x3d413e, 0.5, 0.5));
      bridge.position.z = 0.002;
      g.add(bridge);
      break;
    }
    case 'filter': {
      g = new THREE.Group();
      const k = cp.size || 1;
      const conn = new THREE.Mesh(new THREE.CylinderGeometry(0.016 * k, 0.016 * k, 0.026 * k, 10), mat(0x3d413e, 0.45, 0.65));
      conn.position.y = 0.014 * k;
      g.add(conn);
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.045 * k, 0.044 * k, 0.066 * k, 14), mat(cp.color ?? 0x3b4231, 0.55, 0.42));
      can.position.y = -0.026 * k;
      g.add(can);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.0455 * k, 0.0032 * k, 6, 14), mat(0x3d413e, 0.45, 0.65));
      band.rotation.x = Math.PI / 2;
      band.position.y = -0.02 * k;
      g.add(band);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.041 * k, 0.041 * k, 0.006 * k, 12), mat(cp.color ?? 0x25292b));
      cap.position.y = -0.059 * k;
      g.add(cap);
      break;
    }
    case 'group': {
      g = new THREE.Group();
      (cp.children || []).forEach((ch) => {
        const c = buildCustomPart(ch);
        if (c) g.add(c);
      });
      break;
    }
    default:
      return null;
  }
  g.position.fromArray(cp.pos);
  if (cp.rot) g.rotation.set(cp.rot[0], cp.rot[1], cp.rot[2]);
  if (cp.scl) g.scale.set(cp.scl[0], cp.scl[1], cp.scl[2]);
  return g;
}

export function buildGasMask(over = {}) {
  const P = mergeParams(over);
  const C = P.colors;

  const headGroup = new THREE.Group();
  headGroup.name = 'GM_Head';

  const balaclavaMat = new THREE.MeshStandardMaterial({ map: knitTexture(P.hood.color), roughness: 0.88 });
  const gasMaskMat = new THREE.MeshStandardMaterial({ color: C.mask, roughness: 0.8, metalness: 0.08 });
  const lensTrimMat = new THREE.MeshStandardMaterial({ color: C.trim, roughness: 0.45, metalness: 0.65 });
  const filterMat = new THREE.MeshStandardMaterial({ color: C.filter, roughness: 0.55, metalness: 0.42 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: C.glass, roughness: 0.12, metalness: 0.85,
    transparent: true, opacity: C.glassOpacity,
    emissive: C.glass, emissiveIntensity: C.glassGlow,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: C.eyeWhite, roughness: 0.45 });
  const irisMat = new THREE.MeshStandardMaterial({ color: C.iris, roughness: 0.5 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0a0a08 });
  const strapMat = new THREE.MeshStandardMaterial({ color: C.strap, roughness: 0.82 });
  const rivetMat = new THREE.MeshStandardMaterial({ color: C.rivet, roughness: 0.28, metalness: 0.8 });

  // capuz / pescoço / queixo (balaclava)
  const neckCover = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.104, 0.095, 16), balaclavaMat);
  neckCover.name = 'GM_NeckCover';
  neckCover.position.set(0, 0.032, -0.002);
  headGroup.add(neckCover);

  const headCore = new THREE.Mesh(new THREE.SphereGeometry(0.124, 16, 14), balaclavaMat);
  headCore.name = 'GM_Hood';
  headCore.scale.set(P.hood.sx, P.hood.sy, P.hood.sz);
  headCore.position.set(0, 0.158, 0.002);
  headGroup.add(headCore);

  const chinRound = new THREE.Mesh(new THREE.SphereGeometry(0.096, 14, 12), balaclavaMat);
  chinRound.name = 'GM_Chin';
  chinRound.scale.set(0.94, 0.88, 1.02);
  chinRound.position.set(0, 0.072, 0.012);
  headGroup.add(chinRound);

  if (!P.hood.visible) { neckCover.visible = headCore.visible = chinRound.visible = false; }

  // corpo da máscara
  const maskFace = new THREE.Mesh(new THREE.SphereGeometry(P.face.r, 14, 12), gasMaskMat);
  maskFace.name = 'GM_Face';
  maskFace.scale.set(P.face.sx, P.face.sy, P.face.sz);
  maskFace.position.set(0, P.face.y, P.face.z);
  headGroup.add(maskFace);

  const maskJaw = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.064, 0.092, 12), gasMaskMat);
  maskJaw.name = 'GM_Jaw';
  maskJaw.position.set(0, P.jaw.y, P.jaw.z);
  maskJaw.rotation.x = P.jaw.rotX;
  headGroup.add(maskJaw);

  // olhos
  [-1, 1].forEach((side) => {
    const eyePivot = new THREE.Group();
    eyePivot.name = side < 0 ? 'GM_EyeL' : 'GM_EyeR';
    eyePivot.position.set(side * P.eye.spacing, P.eye.y, P.eye.z);
    eyePivot.rotation.y = side * P.eye.tilt;
    eyePivot.scale.set(P.eye.squashX || 1, P.eye.squashY || 1, 1);
    headGroup.add(eyePivot);

    const eyeName = side < 0 ? 'GM_EyeL' : 'GM_EyeR';

    const outerRim = new THREE.Mesh(new THREE.CylinderGeometry(P.eye.rimR, P.eye.rimR, 0.013, 22), lensTrimMat);
    outerRim.name = eyeName + '_Rim';
    outerRim.rotation.x = Math.PI / 2;
    eyePivot.add(outerRim);

    const innerRim = new THREE.Mesh(new THREE.CylinderGeometry(P.eye.rimR * 0.88, P.eye.rimR * 0.88, 0.015, 22), gasMaskMat);
    innerRim.name = eyeName + '_RimIn';
    innerRim.rotation.x = Math.PI / 2;
    eyePivot.add(innerRim);

    const eyeball = new THREE.Mesh(new THREE.SphereGeometry(P.eye.eyeballR, 14, 12), eyeWhiteMat);
    eyeball.name = eyeName + '_Eyeball';
    eyeball.position.z = 0.004;
    eyePivot.add(eyeball);

    const iris = new THREE.Mesh(new THREE.CylinderGeometry(P.eye.irisR, P.eye.irisR, 0.003, 12), irisMat);
    iris.name = eyeName + '_Iris';
    iris.rotation.x = Math.PI / 2;
    iris.position.z = 0.024;
    eyePivot.add(iris);

    const pupil = new THREE.Mesh(new THREE.CylinderGeometry(P.eye.irisR * 0.48, P.eye.irisR * 0.48, 0.003, 10), pupilMat);
    pupil.name = eyeName + '_Pupil';
    pupil.rotation.x = Math.PI / 2;
    pupil.position.z = 0.026;
    eyePivot.add(pupil);

    const lens = new THREE.Mesh(new THREE.CylinderGeometry(P.eye.lensR, P.eye.lensR, 0.005, 22), glassMat);
    lens.name = eyeName + '_Lens';
    lens.rotation.x = Math.PI / 2;
    lens.position.z = 0.030;
    eyePivot.add(lens);

    const lensGlint = new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 8), new THREE.MeshBasicMaterial({ color: 0xdff0e6 }));
    lensGlint.name = eyeName + '_Glint';
    lensGlint.position.set(side * -0.012, 0.012, 0.034);
    eyePivot.add(lensGlint);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.005, 5), rivetMat);
      rivet.name = eyeName + '_Rivet' + i;
      rivet.rotation.x = Math.PI / 2;
      rivet.position.set(Math.cos(a) * P.eye.rimR * 0.86, Math.sin(a) * P.eye.rimR * 0.86, 0.006);
      eyePivot.add(rivet);
    }
  });

  // focinho / entrada de ar
  const intakeGroup = new THREE.Group();
  intakeGroup.name = 'GM_Snout';
  intakeGroup.position.set(0, P.snout.y, P.snout.z);
  intakeGroup.rotation.x = P.snout.rotX;
  intakeGroup.scale.setScalar(P.snout.scale);
  headGroup.add(intakeGroup);

  const snoutBase = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.033, 0.018, 12), gasMaskMat);
  snoutBase.rotation.x = Math.PI / 2;
  intakeGroup.add(snoutBase);

  const snoutHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.024, 12), lensTrimMat);
  snoutHousing.rotation.x = Math.PI / 2;
  snoutHousing.position.z = 0.008;
  intakeGroup.add(snoutHousing);

  const snoutGrille = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.004, 12), gasMaskMat);
  snoutGrille.rotation.x = Math.PI / 2;
  snoutGrille.position.z = 0.019;
  intakeGroup.add(snoutGrille);

  const snoutStrap = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.011, 0.026), rivetMat);
  snoutStrap.position.set(0, 0, 0.008);
  intakeGroup.add(snoutStrap);

  // filtro lateral
  const filterGroup = new THREE.Group();
  filterGroup.name = 'GM_Filter';
  filterGroup.position.set(P.filter.x, P.filter.y, P.filter.z);
  filterGroup.rotation.x = P.filter.rotX;
  filterGroup.rotation.z = P.filter.rotZ;
  headGroup.add(filterGroup);

  const filterConnector = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.026, 10), lensTrimMat);
  filterConnector.position.y = 0.014;
  filterGroup.add(filterConnector);

  const filterCanister = new THREE.Mesh(new THREE.CylinderGeometry(P.filter.r, P.filter.r * 0.978, P.filter.h, 14), filterMat);
  filterCanister.position.y = -0.026;
  filterGroup.add(filterCanister);

  const filterBands = new THREE.Mesh(new THREE.TorusGeometry(P.filter.r + 0.0005, 0.0032, 6, 14), lensTrimMat);
  filterBands.rotation.x = Math.PI / 2;
  filterBands.position.y = -0.020;
  filterGroup.add(filterBands);

  const filterCap = new THREE.Mesh(new THREE.CylinderGeometry(P.filter.r * 0.91, P.filter.r * 0.91, 0.006, 12), gasMaskMat);
  filterCap.position.y = -0.059;
  filterGroup.add(filterCap);

  // válvulas laterais
  const leftValve = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 10), gasMaskMat);
  leftValve.name = 'GM_ValveL';
  leftValve.position.set(P.valveL.x, P.valveL.y, P.valveL.z);
  leftValve.rotation.set(0.18, P.valveL.rotY, 0);
  headGroup.add(leftValve);

  const rightValve = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.015, 10), lensTrimMat);
  rightValve.name = 'GM_ValveR';
  rightValve.position.set(P.valveR.x, P.valveR.y, P.valveR.z);
  rightValve.rotation.set(0.18, P.valveR.rotY, 0);
  headGroup.add(rightValve);

  // correias
  if (P.straps.visible) {
    const strapTop = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.075, 0.056), strapMat);
    strapTop.name = 'GM_StrapTop';
    strapTop.position.set(0, 0.23, -0.01);
    strapTop.rotation.x = -0.36;
    headGroup.add(strapTop);

    [-1, 1].forEach((side) => {
      const sideStrap = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.016, 0.054), strapMat);
      sideStrap.name = side < 0 ? 'GM_StrapSideL' : 'GM_StrapSideR';
      sideStrap.position.set(side * 0.10, 0.18, -0.04);
      sideStrap.rotation.y = side * 1.15;
      headGroup.add(sideStrap);

      const jawStrap = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.012, 0.044), strapMat);
      jawStrap.name = side < 0 ? 'GM_StrapJawL' : 'GM_StrapJawR';
      jawStrap.position.set(side * 0.09, 0.10, -0.04);
      jawStrap.rotation.y = side * 1.05;
      headGroup.add(jawStrap);

      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.018, 0.014), rivetMat);
      buckle.name = side < 0 ? 'GM_BuckleL' : 'GM_BuckleR';
      buckle.position.set(side * 0.106, 0.178, -0.014);
      buckle.rotation.y = side * 0.28;
      headGroup.add(buckle);
    });
  }

  // posições sobrescritas pelo laboratório
  for (const [nm, pos] of Object.entries(P.moves || {})) {
    const o = headGroup.getObjectByName(nm);
    if (o) o.position.fromArray(pos);
  }

  // escalas sobrescritas pelo editor de dimensões
  for (const [nm, sc] of Object.entries(P.scales || {})) {
    const o = headGroup.getObjectByName(nm);
    if (o) o.scale.set(sc[0], sc[1], sc[2]);
  }

  // peças apagadas pela borracha
  if (P.hidden && P.hidden.length) {
    headGroup.traverse((o) => { if (o.name && P.hidden.includes(o.name)) o.visible = false; });
  }

  // peças custom do laboratório
  (P.custom || []).forEach((cp, i) => {
    const part = buildCustomPart(cp);
    if (!part) return;
    part.name = 'GM_CX_' + i;
    part.userData.customIndex = i;
    headGroup.add(part);
  });

  return headGroup;
}
