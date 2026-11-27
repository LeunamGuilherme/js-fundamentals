import * as THREE from 'three';

// AudioContext compartilhado (criar um por som trava a aba — mesmo bug do map.js)
let _akCtx = null;
function akAudio() {
  if (!_akCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    _akCtx = new AudioCtx();
  }
  if (_akCtx.state === 'suspended') _akCtx.resume();
  return _akCtx;
}

/**
 * Textura procedural do receptor e tampa nervurada em aço oxidado gasto
 * (Mantém brilho metálico nas quinas sem ficar preto chapado)
 */
function createAKSteelTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  // Base aço parkerizado/azulado gasto
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#6a727c');
  grad.addColorStop(0.3, '#4c535c');
  grad.addColorStop(0.75, '#3b4149');
  grad.addColorStop(1, '#2b3036');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // Micro-desgaste metálico escovado
  for (let i = 0; i < 650; i++) {
    const x = (i * 71) % 256;
    const y = (i * 37) % 128;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(20, 24, 28, 0.18)' : 'rgba(175, 188, 204, 0.14)';
    ctx.fillRect(x, y, 4, 1.5);
  }

  // Vincos estampados do receptor da AKM + rebites de aço
  ctx.fillStyle = '#25292e';
  ctx.fillRect(18, 76, 86, 12);
  ctx.strokeStyle = 'rgba(185, 198, 212, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(18, 76, 86, 12);

  // Rebites icônicos na lateral do receptor
  const rivets = [
    [28, 36], [52, 36], [28, 102], [116, 42], [116, 98], [218, 42], [218, 98],
  ];
  rivets.forEach(([rx, ry]) => {
    ctx.fillStyle = '#22262b';
    ctx.beginPath();
    ctx.arc(rx, ry, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8e99a6';
    ctx.beginPath();
    ctx.arc(rx - 1, ry - 1, 2.2, 0, Math.PI * 2);
    ctx.fill();
  });

  // Marcações do seletor de tiro russo (АВ / ОД)
  ctx.fillStyle = 'rgba(210, 220, 230, 0.45)';
  ctx.font = 'bold 10px monospace';
  ctx.fillText('АВ', 156, 62);
  ctx.fillText('ОД', 156, 88);

  return new THREE.CanvasTexture(canvas);
}

/**
 * Textura de madeira laminada envernizada (guarda-mão e coronha)
 */
function createAKWoodTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#6e3f22';
  ctx.fillRect(0, 0, 256, 128);

  // Camadas horizontais da madeira laminada soviética
  for (let y = 0; y < 128; y += 4) {
    const shade = Math.sin(y * 0.25) * 18;
    ctx.fillStyle = shade > 0 ? 'rgba(155, 92, 48, 0.32)' : 'rgba(46, 22, 10, 0.32)';
    ctx.fillRect(0, y, 256, 2.5);
  }

  // Veios orgânicos ondulados
  ctx.strokeStyle = 'rgba(38, 18, 8, 0.28)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 14; i++) {
    const y0 = 6 + i * 9;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(85, y0 + 5, 170, y0 - 5, 256, y0 + 2);
    ctx.stroke();
  }

  return new THREE.CanvasTexture(canvas);
}

/**
 * Textura do carregador curvo estampado em aço com nervuras verticais
 */
function createAKMagTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#363b42';
  ctx.fillRect(0, 0, 128, 128);

  // Nervuras horizontais de reforço do carregador de 30 balas
  for (let y = 12; y < 118; y += 16) {
    ctx.fillStyle = '#202328';
    ctx.fillRect(10, y, 108, 5);
    ctx.fillStyle = '#636c78';
    ctx.fillRect(10, y + 5, 108, 2);
  }

  // Nervura vertical central
  ctx.fillStyle = '#4f5761';
  ctx.fillRect(58, 6, 12, 116);

  return new THREE.CanvasTexture(canvas);
}

/**
 * Textura das balas 7.62x39mm douradas no topo do carregador (visível na recarga)
 */
function createBrassAmmoTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1b1d20';
  ctx.fillRect(0, 0, 64, 64);

  // Duas munições 7.62mm em latão e ponta de cobre
  [18, 42].forEach((y) => {
    const grad = ctx.createLinearGradient(0, y - 6, 0, y + 6);
    grad.addColorStop(0, '#9e7a28');
    grad.addColorStop(0.5, '#f2cd68');
    grad.addColorStop(1, '#7a5c18');
    ctx.fillStyle = grad;
    ctx.fillRect(6, y - 5, 36, 10);

    // Ogiva de cobre na ponta
    ctx.fillStyle = '#b86235';
    ctx.fillRect(42, y - 4, 16, 8);
  });

  return new THREE.CanvasTexture(canvas);
}

/**
 * Textura da escala graduada da alça de mira tangente
 */
function createRearSightScaleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#2d3238';
  ctx.fillRect(0, 0, 64, 128);

  ctx.fillStyle = '#c8d2dc';
  for (let y = 12; y < 116; y += 12) {
    ctx.fillRect(10, y, 14, 2);
    ctx.fillRect(40, y, 14, 2);
  }
  ctx.fillRect(30, 8, 4, 112);

  return new THREE.CanvasTexture(canvas);
}

/**
 * Constrói a AK-47 / AKM detalhada com animações completas de Saque, Recarga, Tiro e ADS
 */
export function createAK47Viewmodel() {
  const gun = new THREE.Group();
  gun.name = 'AK47_MasterViewmodel';

  // Grupo interno animado para tilts de saque e recarga sem conflitar com o recuo físico
  const animRoot = new THREE.Group();
  gun.add(animRoot);

  // Materiais otimizados e legíveis
  const steelMat = new THREE.MeshStandardMaterial({
    map: createAKSteelTexture(),
    color: 0xc8d0da,
    roughness: 0.40,
    metalness: 0.36,
  });

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x2b3036,
    roughness: 0.44,
    metalness: 0.38,
  });

  const chromeBoltMat = new THREE.MeshStandardMaterial({
    color: 0xb8c2ce,
    roughness: 0.25,
    metalness: 0.55,
  });

  const woodMat = new THREE.MeshStandardMaterial({
    map: createAKWoodTexture(),
    roughness: 0.58,
    metalness: 0.06,
  });

  const bakeliteGripMat = new THREE.MeshStandardMaterial({
    color: 0x592b18,
    roughness: 0.62,
    metalness: 0.08,
  });

  const magMat = new THREE.MeshStandardMaterial({
    map: createAKMagTexture(),
    color: 0xb0b8c2,
    roughness: 0.44,
    metalness: 0.35,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    map: createBrassAmmoTexture(),
    roughness: 0.28,
    metalness: 0.65,
  });

  // ==========================================
  // 1. RECEPTOR ESTAMPADO & TAMPA NERVURADA (DUST COVER)
  // ==========================================
  // Corpo principal do receptor (z = -0.045 até +0.165)
  const receiver = new THREE.Mesh(
    new THREE.BoxGeometry(0.032, 0.034, 0.212),
    steelMat
  );
  receiver.position.set(0, 0.014, 0.060);
  animRoot.add(receiver);

  // Tampa superior arredondada (Dust Cover)
  const dustCover = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0158, 0.0165, 0.205, 16, 1, false, -Math.PI * 0.5, Math.PI),
    steelMat
  );
  dustCover.rotation.x = Math.PI / 2;
  dustCover.position.set(0, 0.030, 0.062);
  animRoot.add(dustCover);

  // Nervura longitudinal central no topo do dust cover (detalhe visto no ADS)
  const topSpine = new THREE.Mesh(
    new THREE.BoxGeometry(0.0055, 0.0024, 0.185),
    steelMat
  );
  topSpine.position.set(0, 0.0458, 0.062);
  animRoot.add(topSpine);

  // 3 nervuras transversais em relevo no dust cover (idênticas ao print 1 e 4)
  [0.015, 0.062, 0.110].forEach((rz) => {
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(0.0162, 0.0016, 6, 16, Math.PI),
      steelMat
    );
    rib.position.set(0, 0.030, rz);
    animRoot.add(rib);
  });

  // Botão traseiro da mola recuperadora (retângulo estriado na ponta traseira)
  const rearRecoilButton = new THREE.Mesh(
    new THREE.BoxGeometry(0.009, 0.009, 0.014),
    darkSteelMat
  );
  rearRecoilButton.position.set(0, 0.030, 0.168);
  animRoot.add(rearRecoilButton);

  // Alavanca seletora de tiro lateral direita (Safety/Fire Selector)
  const selectorLever = new THREE.Mesh(
    new THREE.BoxGeometry(0.0025, 0.007, 0.065),
    darkSteelMat
  );
  selectorLever.position.set(0.0172, 0.016, 0.088);
  selectorLever.rotation.x = 0.18;
  animRoot.add(selectorLever);

  // ==========================================
  // 2. FERROLHO MÓVEL & ALAVANCA DE MANEJO (CHARGING HANDLE)
  // ==========================================
  // Recorte da janela de ejeção no lado direito
  const ejectionSlot = new THREE.Mesh(
    new THREE.BoxGeometry(0.004, 0.013, 0.078),
    new THREE.MeshBasicMaterial({ color: 0x101215 })
  );
  ejectionSlot.position.set(0.0155, 0.027, 0.012);
  animRoot.add(ejectionSlot);

  // Grupo móvel do ferrolho (recua no tiro, no saque e na recarga)
  const boltGroup = new THREE.Group();
  boltGroup.position.set(0, 0.027, 0.008);
  animRoot.add(boltGroup);

  const boltCarrier = new THREE.Mesh(
    new THREE.BoxGeometry(0.004, 0.011, 0.068),
    chromeBoltMat
  );
  boltCarrier.position.set(0.0158, 0, 0);
  boltGroup.add(boltCarrier);

  // Alavanca curva do ferrolho saindo para a direita (+X, visível no ADS)
  const handleStem = new THREE.Mesh(
    new THREE.BoxGeometry(0.022, 0.0055, 0.008),
    darkSteelMat
  );
  handleStem.position.set(0.024, 0.001, -0.018);
  handleStem.rotation.y = -0.22;
  boltGroup.add(handleStem);

  const handleKnob = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0045, 0.004, 0.012, 10),
    darkSteelMat
  );
  handleKnob.rotation.z = Math.PI / 2;
  handleKnob.position.set(0.034, 0.002, -0.020);
  boltGroup.add(handleKnob);

  // ==========================================
  // 3. ALÇA DE MIRA TANGENTE (Centro de visada em Y = 0.056)
  // ==========================================
  const rearSightBlock = new THREE.Mesh(
    new THREE.BoxGeometry(0.028, 0.018, 0.044),
    darkSteelMat
  );
  rearSightBlock.position.set(0, 0.038, -0.058);
  animRoot.add(rearSightBlock);

  // Régua graduada inclinada da alça de mira
  const rearSightLeaf = new THREE.Mesh(
    new THREE.BoxGeometry(0.016, 0.004, 0.042),
    new THREE.MeshStandardMaterial({
      map: createRearSightScaleTexture(),
      roughness: 0.4,
      metalness: 0.4,
    })
  );
  rearSightLeaf.position.set(0, 0.050, -0.056);
  rearSightLeaf.rotation.x = 0.14;
  animRoot.add(rearSightLeaf);

  // Entalhe em U da alça de mira (alinhado exatamente em Y = 0.056)
  [-1, 1].forEach((side) => {
    const notchWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.0065, 0.0055, 0.006),
      darkSteelMat
    );
    notchWall.position.set(side * 0.0052, 0.0555, -0.036);
    animRoot.add(notchWall);
  });

  // ==========================================
  // 4. GUARDA-MÃO DE MADEIRA LAMINADA & TUBO DE GASES
  // ==========================================
  // Guarda-mão inferior de madeira
  const lowerHandguard = new THREE.Mesh(
    new THREE.BoxGeometry(0.033, 0.026, 0.148),
    woodMat
  );
  lowerHandguard.position.set(0, 0.011, -0.152);
  animRoot.add(lowerHandguard);

  // Guarda-mão superior de madeira sobre o tubo de gases
  const upperHandguard = new THREE.Mesh(
    new THREE.CylinderGeometry(0.013, 0.0135, 0.135, 14),
    woodMat
  );
  upperHandguard.rotation.x = Math.PI / 2;
  upperHandguard.position.set(0, 0.031, -0.148);
  animRoot.add(upperHandguard);

  // Abraçadeiras metálicas (Retainers) prendendo a madeira
  [-0.082, -0.222].forEach((fz) => {
    const ferrule = new THREE.Mesh(
      new THREE.BoxGeometry(0.035, 0.034, 0.010),
      darkSteelMat
    );
    ferrule.position.set(0, 0.018, fz);
    animRoot.add(ferrule);
  });

  // Tubo de gases frontal + Bloco de tomada de gases inclinado a 45°
  const gasTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0085, 0.0085, 0.075, 12),
    darkSteelMat
  );
  gasTube.rotation.x = Math.PI / 2;
  gasTube.position.set(0, 0.031, -0.255);
  animRoot.add(gasTube);

  const gasBlock = new THREE.Mesh(
    new THREE.BoxGeometry(0.016, 0.024, 0.020),
    darkSteelMat
  );
  gasBlock.position.set(0, 0.024, -0.288);
  gasBlock.rotation.x = -0.35;
  animRoot.add(gasBlock);

  // ==========================================
  // 5. CANO, VARETA DE LIMPEZA, QUEBRA-CHAMAS & MASSA DE MIRA ( | )
  // ==========================================
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0072, 0.0082, 0.225, 12),
    darkSteelMat
  );
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.016, -0.335);
  animRoot.add(barrel);

  // Vareta de limpeza sob o cano (detalhe clássico da AK-47)
  const cleaningRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0022, 0.0022, 0.195, 8),
    chromeBoltMat
  );
  cleaningRod.rotation.x = Math.PI / 2;
  cleaningRod.position.set(0, 0.005, -0.320);
  animRoot.add(cleaningRod);

  // Quebra-chamas chanfrado na ponta do cano (Slant Muzzle Brake)
  const muzzleBrake = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0085, 0.0085, 0.028, 12),
    darkSteelMat
  );
  muzzleBrake.rotation.x = Math.PI / 2;
  muzzleBrake.position.set(0, 0.016, -0.455);
  animRoot.add(muzzleBrake);

  // --- MASSA DE MIRA FRONTAL CIRCULAR ABERTA ( | ) ALINHADA EM Y = 0.056 ---
  const frontSightZ = -0.422;
  const frontSightTower = new THREE.Mesh(
    new THREE.BoxGeometry(0.013, 0.032, 0.016),
    darkSteelMat
  );
  frontSightTower.position.set(0, 0.031, frontSightZ);
  animRoot.add(frontSightTower);

  // Pino central da mira frontal (ponta exata em y = 0.056)
  const frontSightPin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0011, 0.0014, 0.014, 8),
    chromeBoltMat
  );
  frontSightPin.position.set(0, 0.051, frontSightZ);
  animRoot.add(frontSightPin);

  // Abas protetoras curvas abertas no topo (Torus aberto para cima)
  const frontSightHood = new THREE.Mesh(
    new THREE.TorusGeometry(0.0072, 0.0016, 8, 18, Math.PI * 1.45),
    darkSteelMat
  );
  frontSightHood.rotation.z = Math.PI * 0.775;
  frontSightHood.position.set(0, 0.053, frontSightZ);
  animRoot.add(frontSightHood);

  // ==========================================
  // 6. CORONHA DE MADEIRA & EMPUNHADURA (PISTOL GRIP)
  // ==========================================
  const stockNeck = new THREE.Mesh(
    new THREE.BoxGeometry(0.028, 0.036, 0.145),
    woodMat
  );
  stockNeck.position.set(0, 0.002, 0.232);
  stockNeck.rotation.x = -0.14;
  animRoot.add(stockNeck);

  const pistolGrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.028, 0.088, 0.042),
    bakeliteGripMat
  );
  pistolGrip.position.set(0, -0.044, 0.118);
  pistolGrip.rotation.x = -0.32;
  animRoot.add(pistolGrip);

  const triggerGuard = new THREE.Mesh(
    new THREE.BoxGeometry(0.014, 0.022, 0.048),
    darkSteelMat
  );
  triggerGuard.position.set(0, -0.012, 0.072);
  animRoot.add(triggerGuard);

  // ==========================================
  // 7. CARREGADOR CURVO DESTACÁVEL (30 BALAS + MUNIÇÃO 7.62MM DOURADA)
  // ==========================================
  const magGroup = new THREE.Group();
  magGroup.name = 'AK47_Magazine';
  // Pivô no encaixe frontal do receptáculo para simular o "rock-and-lock" real da AK!
  magGroup.position.set(0, -0.004, -0.012);
  animRoot.add(magGroup);

  // Parte superior do carregador (com munições douradas visíveis quando desencaixado!)
  const magTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.023, 0.068, 0.056),
    magMat
  );
  magTop.position.set(0, -0.034, 0);
  magTop.rotation.x = -0.16;
  magGroup.add(magTop);

  // Topo com cartuchos 7.62x39mm em latão (detalhe fiel ao 2º print de recarga)
  const brassTop = new THREE.Mesh(
    new THREE.PlaneGeometry(0.021, 0.052),
    brassMat
  );
  brassTop.rotation.x = -Math.PI / 2 - 0.16;
  brassTop.position.set(0, 0.001, 0);
  magGroup.add(brassTop);

  // Segmento médio curvo ("Banana Mag")
  const magMid = new THREE.Mesh(
    new THREE.BoxGeometry(0.023, 0.072, 0.056),
    magMat
  );
  magMid.position.set(0, -0.098, -0.018);
  magMid.rotation.x = -0.36;
  magGroup.add(magMid);

  // Segmento inferior curvo + soleira
  const magBottom = new THREE.Mesh(
    new THREE.BoxGeometry(0.023, 0.068, 0.056),
    magMat
  );
  magBottom.position.set(0, -0.156, -0.048);
  magBottom.rotation.x = -0.54;
  magGroup.add(magBottom);

  const magFloorplate = new THREE.Mesh(
    new THREE.BoxGeometry(0.026, 0.007, 0.060),
    darkSteelMat
  );
  magFloorplate.position.set(0, -0.186, -0.066);
  magFloorplate.rotation.x = -0.54;
  magGroup.add(magFloorplate);

  // ==========================================
  // 8. CLARÃO DE DISPARO (MUZZLE FLASH INTEGRADO)
  // ==========================================
  const muzzleFlashGroup = new THREE.Group();
  muzzleFlashGroup.position.set(0, 0.016, -0.478);
  muzzleFlashGroup.visible = false;
  animRoot.add(muzzleFlashGroup);

  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xffc857,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  for (let i = 0; i < 3; i++) {
    const fin = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.026), flashMat);
    fin.rotation.y = Math.PI / 2;
    fin.rotation.x = (i * Math.PI) / 3;
    fin.position.z = -0.035;
    muzzleFlashGroup.add(fin);
  }

  // ==========================================
  // 9. SISTEMA COMPLETO DE ANIMAÇÕES (SAQUE, RECARGA, TIRO E MIRA)
  // ==========================================
  const state = {
    boltOffset: 0,
    flashTimer: 0,
    // Saque (Equip)
    isEquipping: false,
    equipTime: 0,
    equipDuration: 0.78,
    // Recarga (Reload)
    isReloading: false,
    reloadTime: 0,
    reloadDuration: 2.15,
    onReloadComplete: null,
    reloadAmmoApplied: false,
    // Poses calculadas
    animPos: new THREE.Vector3(),
    animRot: new THREE.Vector3(),
    leftHandAnchor: new THREE.Vector3(-0.022, -0.004, -0.165),
  };

  /**
   * Inicia animação completa de saque (levanta a AK e puxa o ferrolho)
   */
  gun.triggerEquip = function () {
    state.isReloading = false;
    state.isEquipping = true;
    state.equipTime = 0;
    playAK47EquipSound();
  };

  /**
   * Inicia animação completa de recarga (tira carregador, encaixa novo com balas douradas e puxa ferrolho)
   */
  gun.triggerReload = function (onCompleteCallback) {
    if (state.isReloading) return;
    state.isEquipping = false;
    state.isReloading = true;
    state.reloadTime = 0;
    state.reloadAmmoApplied = false;
    state.onReloadComplete = onCompleteCallback || null;
    playAK47ReloadSound();
  };

  /**
   * Dispara recuo mecânico do ferrolho e clarão na ponta do cano
   */
  gun.triggerFire = function () {
    state.boltOffset = 0.054;
    state.flashTimer = 0.045;
    muzzleFlashGroup.visible = true;
    muzzleFlashGroup.rotation.z = Math.random() * Math.PI * 2;
  };

  /**
   * Retorna a âncora atual da mão esquerda (segue o guarda-mão, o carregador na recarga ou o ferrolho)
   */
  gun.getLeftHandOffset = function () {
    return state.leftHandAnchor;
  };

  /**
   * Atualiza todas as animações quadro a quadro
   */
  gun.updateAnimation = function (dt, isAiming = false) {
    const clampedDt = Math.min(dt, 0.05);

    // 1. Clarão de disparo
    if (state.flashTimer > 0) {
      state.flashTimer -= clampedDt;
      if (state.flashTimer <= 0) muzzleFlashGroup.visible = false;
    }

    // Valores padrão (repouso / mira)
    let targetPosX = 0;
    let targetPosY = 0;
    let targetPosZ = 0;
    let targetRotX = 0;
    let targetRotY = 0;
    let targetRotZ = 0;
    let targetBolt = 0;

    // Pega padrão da mão esquerda no guarda-mão de madeira
    state.leftHandAnchor.set(-0.022, -0.004, -0.165);

    // 2. ANIMAÇÃO DE SAQUE / PUXAR A ARMA (0.0s -> 0.78s)
    if (state.isEquipping) {
      state.equipTime += clampedDt;
      const t = Math.min(1, state.equipTime / state.equipDuration);

      if (t < 0.32) {
        // Sobe de baixo para a pose diagonal (estilo print 3)
        const k = t / 0.32;
        const ease = 1 - Math.pow(1 - k, 3);
        targetPosY = THREE.MathUtils.lerp(-0.15, 0.015, ease);
        targetPosX = THREE.MathUtils.lerp(0.05, -0.02, ease);
        targetRotX = THREE.MathUtils.lerp(-0.55, 0.28, ease);
        targetRotY = THREE.MathUtils.lerp(-0.35, 0.22, ease);
        targetRotZ = THREE.MathUtils.lerp(-0.45, -0.35, ease);
      } else if (t < 0.72) {
        // Mão esquerda puxa o ferrolho e solta
        const k = (t - 0.32) / 0.40;
        const pull = Math.sin(k * Math.PI);
        targetPosY = 0.015;
        targetPosX = -0.02;
        targetRotX = 0.28;
        targetRotY = 0.22;
        targetRotZ = -0.35;
        targetBolt = pull * 0.054;
        state.leftHandAnchor.set(0.026, 0.024, -0.012 + targetBolt);
      } else {
        // Assenta suavemente na posição de tiro
        const k = (t - 0.72) / 0.28;
        const ease = k * k * (3 - 2 * k);
        targetPosY = THREE.MathUtils.lerp(0.015, 0, ease);
        targetPosX = THREE.MathUtils.lerp(-0.02, 0, ease);
        targetRotX = THREE.MathUtils.lerp(0.28, 0, ease);
        targetRotY = THREE.MathUtils.lerp(0.22, 0, ease);
        targetRotZ = THREE.MathUtils.lerp(-0.35, 0, ease);
      }

      if (t >= 1) {
        state.isEquipping = false;
      }
    }

    // 3. ANIMAÇÃO DE RECARGA COMPLETA (0.0s -> 2.15s)
    if (state.isReloading) {
      state.reloadTime += clampedDt;
      const t = Math.min(1, state.reloadTime / state.reloadDuration);

      // Inclina a AK para a direita/cima exibindo o carregador (estilo print 2)
      const tiltBlend =
        t < 0.16 ? t / 0.16 : t > 0.86 ? (1 - t) / 0.14 : 1.0;
      const smoothTilt = tiltBlend * tiltBlend * (3 - 2 * tiltBlend);

      targetPosX = 0.045 * smoothTilt;
      targetPosY = 0.025 * smoothTilt;
      targetPosZ = -0.025 * smoothTilt;
      targetRotX = 0.48 * smoothTilt;
      targetRotY = -0.34 * smoothTilt;
      targetRotZ = -0.46 * smoothTilt;

      // Etapas do carregador + mão esquerda
      if (t >= 0.15 && t < 0.42) {
        // Desencaixa e baixa o carregador vazio (rock-and-lock)
        const k = (t - 0.15) / 0.27;
        magGroup.rotation.x = -0.45 * k;
        magGroup.position.y = -0.004 - 0.24 * (k * k);
        magGroup.position.z = -0.012 - 0.05 * k;
        state.leftHandAnchor.set(-0.022, magGroup.position.y - 0.08, magGroup.position.z - 0.02);
      } else if (t >= 0.42 && t < 0.68) {
        // Traz o carregador novo com as balas 7.62mm douradas à mostra e encaixa!
        const k = (t - 0.42) / 0.26;
        const ease = 1 - Math.pow(1 - k, 2.5);
        magGroup.rotation.x = -0.45 * (1 - ease);
        magGroup.position.y = THREE.MathUtils.lerp(-0.244, -0.004, ease);
        magGroup.position.z = THREE.MathUtils.lerp(-0.062, -0.012, ease);
        state.leftHandAnchor.set(-0.022, magGroup.position.y - 0.08, magGroup.position.z - 0.02);
      } else if (t >= 0.68 && t < 0.88) {
        // Carregador travado; mão esquerda puxa o ferrolho para carregar a câmara
        magGroup.rotation.x = 0;
        magGroup.position.set(0, -0.004, -0.012);

        if (!state.reloadAmmoApplied) {
          state.reloadAmmoApplied = true;
          if (state.onReloadComplete) state.onReloadComplete();
        }

        const k = (t - 0.68) / 0.20;
        const rack = Math.sin(k * Math.PI);
        targetBolt = rack * 0.054;
        state.leftHandAnchor.set(0.026, 0.024, -0.012 + targetBolt);
      } else {
        magGroup.rotation.x = 0;
        magGroup.position.set(0, -0.004, -0.012);
      }

      if (t >= 1) {
        state.isReloading = false;
        magGroup.rotation.x = 0;
        magGroup.position.set(0, -0.004, -0.012);
      }
    }

    // Se estiver mirando (ADS) fora da recarga, reduz oscilações extras
    if (isAiming && !state.isReloading && !state.isEquipping) {
      targetPosX = 0;
      targetPosY = 0;
      targetPosZ = 0;
      targetRotX = 0;
      targetRotY = 0;
      targetRotZ = 0;
    }

    // Suavização da pose animada
    const lerpSpeed = state.isReloading || state.isEquipping ? 18 : 14;
    animRoot.position.x = THREE.MathUtils.lerp(animRoot.position.x, targetPosX, clampedDt * lerpSpeed);
    animRoot.position.y = THREE.MathUtils.lerp(animRoot.position.y, targetPosY, clampedDt * lerpSpeed);
    animRoot.position.z = THREE.MathUtils.lerp(animRoot.position.z, targetPosZ, clampedDt * lerpSpeed);

    animRoot.rotation.x = THREE.MathUtils.lerp(animRoot.rotation.x, targetRotX, clampedDt * lerpSpeed);
    animRoot.rotation.y = THREE.MathUtils.lerp(animRoot.rotation.y, targetRotY, clampedDt * lerpSpeed);
    animRoot.rotation.z = THREE.MathUtils.lerp(animRoot.rotation.z, targetRotZ, clampedDt * lerpSpeed);

    // 4. Retorno rápido do ferrolho (Blowback do tiro + saque/recarga)
    state.boltOffset = THREE.MathUtils.lerp(state.boltOffset, targetBolt, Math.min(1, clampedDt * 34));
    boltGroup.position.z = 0.008 + state.boltOffset;
  };

  return gun;
}

/**
 * Configuração de combate e câmeras da AK-47 (Hip-Fire e ADS idênticos aos prints)
 */
export const AK47_CONFIG = {
  name: 'AK-47',
  category: 'ASSAULT_RIFLE',
  fireMode: 'AUTO',
  automatic: true,
  damage: 42,
  headshotMultiplier: 2.3,
  fireRateMs: 100, // 600 RPM clássico da AK-47
  magSize: 30,
  reserveAmmo: 180,
  reloadTimeMs: 2150,

  // 1. Perspectiva Hip-Fire (exibe dust cover nervurado, alça de mira e guarda-mão de madeira)
  hipPosition: new THREE.Vector3(0.112, -0.092, -0.215),
  hipRotation: new THREE.Euler(0.025, 0.055, 0.14),

  // 2. Perspectiva ADS (idêntica ao print 5: alinha entalhe traseiro e massa frontal ( | ) em y = 0.056)
  adsPosition: new THREE.Vector3(0.0, -0.0562, -0.172),
  adsRotation: new THREE.Euler(0.0, 0.0, 0.0),

  // 3. Inspeção (exibe lateral rebitada e madeira laminada)
  inspectPosition: new THREE.Vector3(0.04, -0.04, -0.24),
  inspectRotation: new THREE.Euler(0.32, 0.56, 0.72),

  // Âncoras padrão das mãos
  leftHandOffset: new THREE.Vector3(-0.022, -0.004, -0.165),
  rightHandOffset: new THREE.Vector3(0.012, -0.044, 0.118),
};

/**
 * Áudio sintetizado pesado de disparo 7.62x39mm + golpe metálico do ferrolho
 */
export function playAK47Shot() {
  const ctx = akAudio();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Impacto grave 7.62mm
  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(155, now);
  osc.frequency.exponentialRampToValueAtTime(34, now + 0.11);

  oscGain.gain.setValueAtTime(0.30, now);
  oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

  osc.connect(oscGain);
  oscGain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.12);

  // Estalo seco da pólvora
  const bufSize = Math.floor(ctx.sampleRate * 0.12);
  const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.24));
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1450, now);
  filter.Q.value = 0.9;

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.32, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(ctx.destination);
  noise.start(now);
}

/**
 * Áudio sincronizado do saque (puxada metálica do ferrolho da AK)
 */
export function playAK47EquipSound() {
  const ctx = akAudio();
  if (!ctx) return;
  const now = ctx.currentTime;

  [0.28, 0.44].forEach((delay, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(idx === 0 ? 780 : 1050, now + delay);
    osc.frequency.exponentialRampToValueAtTime(240, now + delay + 0.055);
    gain.gain.setValueAtTime(0.08, now + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + delay);
    osc.stop(now + delay + 0.065);
  });
}

/**
 * Áudio sincronizado da recarga (tira pente -> encaixa pente -> puxa ferrolho)
 */
export function playAK47ReloadSound() {
  const ctx = akAudio();
  if (!ctx) return;
  const now = ctx.currentTime;

  const cues = [
    { t: 0.35, f1: 620, f2: 190 },  // Destrava carregador vazio
    { t: 1.38, f1: 920, f2: 280 },  // Encaixa carregador novo (click metálico)
    { t: 1.62, f1: 820, f2: 250 },  // Puxa ferrolho para trás
    { t: 1.78, f1: 1120, f2: 310 }, // Solta ferrolho para frente
  ];

  cues.forEach((c) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(c.f1, now + c.t);
    osc.frequency.exponentialRampToValueAtTime(c.f2, now + c.t + 0.06);
    gain.gain.setValueAtTime(0.11, now + c.t);
    gain.gain.exponentialRampToValueAtTime(0.001, now + c.t + 0.065);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + c.t);
    osc.stop(now + c.t + 0.07);
  });
}
