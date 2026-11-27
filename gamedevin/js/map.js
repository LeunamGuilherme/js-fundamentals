import * as THREE from 'three';

/**
 * Textura procedural de concreto industrial (128x128)
 */
function createConcreteTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#3a3d40';
  ctx.fillRect(0, 0, 128, 128);

  for (let i = 0; i < 450; i++) {
    const x = (i * 73) % 128;
    const y = (i * 41) % 128;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(20, 22, 24, 0.22)' : 'rgba(95, 100, 105, 0.16)';
    ctx.fillRect(x, y, 3, 3);
  }

  ctx.strokeStyle = 'rgba(18, 20, 22, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 126, 126);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Textura de madeira rústica com pregos para as tábuas das barricadas
 */
function createWoodPlankTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#6e4726';
  ctx.fillRect(0, 0, 128, 32);

  ctx.fillStyle = 'rgba(42, 24, 10, 0.35)';
  for (let y = 3; y < 32; y += 5) {
    ctx.fillRect(0, y, 128, 1.5);
  }
  ctx.fillStyle = 'rgba(150, 102, 58, 0.25)';
  for (let y = 5; y < 32; y += 7) {
    ctx.fillRect(0, y, 128, 1);
  }

  ctx.fillStyle = '#222426';
  [10, 118].forEach((nx) => {
    [8, 24].forEach((ny) => {
      ctx.beginPath();
      ctx.arc(nx, ny, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  return new THREE.CanvasTexture(canvas);
}

/**
 * Textura de listras de alerta (amarelo/preto) para portões compráveis
 */
function createHazardDoorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#c49018';
  ctx.fillRect(0, 0, 128, 64);

  ctx.fillStyle = '#18191b';
  for (let x = -64; x < 192; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 12, 0);
    ctx.lineTo(x - 16, 64);
    ctx.lineTo(x - 28, 64);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

/**
 * Placa de giz luminosa para Wall Buys
 */
function createWallBuyTexture(weaponName, cost) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, 256, 128);

  ctx.strokeStyle = 'rgba(190, 245, 255, 0.85)';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 4]);
  ctx.strokeRect(10, 14, 236, 100);
  ctx.setLineDash([]);

  ctx.fillStyle = 'rgba(220, 250, 255, 0.9)';
  ctx.fillRect(48, 46, 150, 12);
  ctx.fillRect(75, 58, 16, 24);
  ctx.fillRect(118, 58, 14, 28);

  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${weaponName} - ${cost}`, 128, 104);

  return new THREE.CanvasTexture(canvas);
}

/**
 * GERENCIADOR COMPLETO DO MAPA ZOMBIES:
 * - Portões iniciais acessíveis (500 / 750 pts) sem barreiras invisíveis
 * - Janelas com 6 tábuas de barricada destrutíveis e reconstruíveis
 * - Colisão rígida para jogador e zumbis + navegação por zonas
 */
export class ZombiesMapManager {
  constructor(scene) {
    this.scene = scene;
    this.mapGroup = new THREE.Group();
    this.mapGroup.name = 'ZombiesArena';
    this.scene.add(this.mapGroup);

    this.unitBox = new THREE.BoxGeometry(1, 1, 1);

    const concreteTex = createConcreteTexture();
    const floorTex = concreteTex.clone();
    floorTex.needsUpdate = true;
    floorTex.repeat.set(18, 18);

    this.materials = {
      floor: new THREE.MeshStandardMaterial({
        map: floorTex,
        color: 0x6b7075,
        roughness: 0.85,
      }),
      wall: new THREE.MeshStandardMaterial({
        map: concreteTex,
        color: 0x8d9399,
        roughness: 0.78,
      }),
      darkAlcove: new THREE.MeshStandardMaterial({
        color: 0x16181b,
        roughness: 0.95,
      }),
      trim: new THREE.MeshStandardMaterial({
        color: 0x222529,
        roughness: 0.5,
        metalness: 0.35,
      }),
      crate: new THREE.MeshStandardMaterial({
        color: 0x5c432c,
        roughness: 0.85,
      }),
      plank: new THREE.MeshStandardMaterial({
        map: createWoodPlankTexture(),
        roughness: 0.82,
      }),
      doorBarrier: new THREE.MeshStandardMaterial({
        map: createHazardDoorTexture(),
        roughness: 0.45,
        metalness: 0.25,
      }),
      doorBars: new THREE.MeshStandardMaterial({
        color: 0x1b1d20,
        roughness: 0.35,
        metalness: 0.45,
      }),
    };

    this.colliders = [];
    this.doors = [];
    this.windows = [];
    this.wallBuys = [];
    this.spawnPoints = [];
    this.unlockedZones = new Set(['START']);
    this.lastRepairTime = 0;

    // Pontos de passagem entre zonas para guiar os zumbis pelos portões abertos (sem bater na parede)
    this.zoneCenters = {
      START: new THREE.Vector3(0, 0, 14),
      WEST: new THREE.Vector3(-14, 0, 4),
      COURTYARD: new THREE.Vector3(8, 0, -1),
      PAP_ROOM: new THREE.Vector3(0, 0, -16),
    };

    this.zonePortals = {
      'START->WEST': { doorId: 'door_west', point: new THREE.Vector3(-8, 0, 13.25) },
      'WEST->START': { doorId: 'door_west', point: new THREE.Vector3(-8, 0, 13.25) },
      'START->COURTYARD': { doorId: 'door_courtyard', point: new THREE.Vector3(0, 0, 8) },
      'COURTYARD->START': { doorId: 'door_courtyard', point: new THREE.Vector3(0, 0, 8) },
      'WEST->PAP_ROOM': { doorId: 'door_pap_west', point: new THREE.Vector3(-13.25, 0, -10) },
      'PAP_ROOM->WEST': { doorId: 'door_pap_west', point: new THREE.Vector3(-13.25, 0, -10) },
      'COURTYARD->PAP_ROOM': { doorId: 'door_pap_east', point: new THREE.Vector3(8.25, 0, -10) },
      'PAP_ROOM->COURTYARD': { doorId: 'door_pap_east', point: new THREE.Vector3(8.25, 0, -10) },
    };

    this.anchors = {
      playerSpawn: new THREE.Vector3(0, 1.7, 15.5),
      mysteryBox: new THREE.Vector3(14, 0, -2),
      packAPunch: new THREE.Vector3(0, 0.3, -18),
    };

    this._buildArena();
  }

  /**
   * Adiciona bloco ao mapa. Só cria colisão no chão se o bloco estiver na altura do corpo (minY < 2.2)
   */
  _addBlock(x, y, z, w, h, d, material, hasCollision = true, colliderId = null) {
    const mesh = new THREE.Mesh(this.unitBox, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    this.mapGroup.add(mesh);

    const minY = y - h * 0.5;
    if (hasCollision && minY < 2.2) {
      this.colliders.push({
        id: colliderId,
        minX: x - w * 0.5,
        maxX: x + w * 0.5,
        minZ: z - d * 0.5,
        maxZ: z + d * 0.5,
      });
    }
    return mesh;
  }

  /**
   * Constrói uma janela com 6 tábuas de barricada e corredor escuro externo de spawn
   * orientation: 'NORTH' (parede sul Z+), 'SOUTH' (parede norte Z-), 'EAST' (parede oeste X-), 'WEST' (parede leste X+)
   */
  _addBarricadedWindow({ id, zone, x, z, orientation }) {
    const winGroup = new THREE.Group();
    winGroup.position.set(x, 0, z);
    this.mapGroup.add(winGroup);

    const isXWall = orientation === 'EAST' || orientation === 'WEST'; // Parede corre ao longo de Z
    const outDir = new THREE.Vector3(
      orientation === 'EAST' ? -1 : orientation === 'WEST' ? 1 : 0,
      0,
      orientation === 'NORTH' ? 1 : orientation === 'SOUTH' ? -1 : 0
    );

    const winWidth = 2.2;
    const sillHeight = 1.05;
    const topHeight = 2.65;
    const wallH = 4.2;

    // 1. Parapeito inferior sólido e verga superior (sem colisão aérea!)
    if (isXWall) {
      this._addBlock(x, sillHeight * 0.5, z, 0.9, sillHeight, winWidth, this.materials.wall, true, `${id}_sill`);
      this._addBlock(x, (wallH + topHeight) * 0.5, z, 0.9, wallH - topHeight, winWidth, this.materials.wall, false);
    } else {
      this._addBlock(x, sillHeight * 0.5, z, winWidth, sillHeight, 0.9, this.materials.wall, true, `${id}_sill`);
      this._addBlock(x, (wallH + topHeight) * 0.5, z, winWidth, wallH - topHeight, 0.9, this.materials.wall, false);
    }

    // 2. Moldura metálica da janela
    const frameL = new THREE.Mesh(this.unitBox, this.materials.trim);
    const frameR = new THREE.Mesh(this.unitBox, this.materials.trim);
    const frameSill = new THREE.Mesh(this.unitBox, this.materials.trim);
    if (isXWall) {
      frameL.scale.set(0.96, topHeight - sillHeight, 0.12);
      frameL.position.set(0, (topHeight + sillHeight) * 0.5, -winWidth * 0.5 + 0.06);
      frameR.scale.set(0.96, topHeight - sillHeight, 0.12);
      frameR.position.set(0, (topHeight + sillHeight) * 0.5, winWidth * 0.5 - 0.06);
      frameSill.scale.set(1.02, 0.10, winWidth);
      frameSill.position.set(0, sillHeight, 0);
    } else {
      frameL.scale.set(0.12, topHeight - sillHeight, 0.96);
      frameL.position.set(-winWidth * 0.5 + 0.06, (topHeight + sillHeight) * 0.5, 0);
      frameR.scale.set(0.12, topHeight - sillHeight, 0.96);
      frameR.position.set(winWidth * 0.5 - 0.06, (topHeight + sillHeight) * 0.5, 0);
      frameSill.scale.set(winWidth, 0.10, 1.02);
      frameSill.position.set(0, sillHeight, 0);
    }
    winGroup.add(frameL, frameR, frameSill);

    // 3. Câmara externa escura atrás da janela (onde o zumbi nasce e caminha até a grade)
    const alcoveDepth = 3.2;
    const cx = x + outDir.x * (0.45 + alcoveDepth * 0.5);
    const cz = z + outDir.z * (0.45 + alcoveDepth * 0.5);

    if (isXWall) {
      this._addBlock(x + outDir.x * (0.45 + alcoveDepth), wallH * 0.5, z, 0.6, wallH, winWidth + 1.2, this.materials.darkAlcove, true);
      this._addBlock(cx, wallH * 0.5, z - (winWidth * 0.5 + 0.3), alcoveDepth, wallH, 0.6, this.materials.darkAlcove, true);
      this._addBlock(cx, wallH * 0.5, z + (winWidth * 0.5 + 0.3), alcoveDepth, wallH, 0.6, this.materials.darkAlcove, true);
      this._addBlock(cx, -0.1, z, alcoveDepth, 0.2, winWidth + 1.2, this.materials.darkAlcove, false);
      this._addBlock(cx, wallH - 0.1, z, alcoveDepth, 0.2, winWidth + 1.2, this.materials.darkAlcove, false);
    } else {
      this._addBlock(x, wallH * 0.5, z + outDir.z * (0.45 + alcoveDepth), winWidth + 1.2, wallH, 0.6, this.materials.darkAlcove, true);
      this._addBlock(x - (winWidth * 0.5 + 0.3), wallH * 0.5, cz, 0.6, wallH, alcoveDepth, this.materials.darkAlcove, true);
      this._addBlock(x + (winWidth * 0.5 + 0.3), wallH * 0.5, cz, 0.6, wallH, alcoveDepth, this.materials.darkAlcove, true);
      this._addBlock(x, -0.1, cz, winWidth + 1.2, 0.2, alcoveDepth, this.materials.darkAlcove, false);
      this._addBlock(x, wallH - 0.1, cz, winWidth + 1.2, 0.2, alcoveDepth, this.materials.darkAlcove, false);
    }

    // 4. 6 Tábuas de Barricada de Madeira (estilo Nacht der Untoten / Kino)
    const planks = [];
    const plankConfigs = [
      { y: 1.22, tilt: 0.04, sideOffset: -0.12 },
      { y: 1.46, tilt: -0.06, sideOffset: 0.12 },
      { y: 1.70, tilt: 0.03, sideOffset: -0.10 },
      { y: 1.94, tilt: -0.05, sideOffset: 0.10 },
      { y: 2.18, tilt: 0.08, sideOffset: -0.14 },
      { y: 2.42, tilt: -0.04, sideOffset: 0.14 },
    ];

    plankConfigs.forEach((cfg) => {
      const plank = new THREE.Mesh(this.unitBox, this.materials.plank);
      if (isXWall) {
        plank.scale.set(0.06, 0.16, winWidth - 0.08);
        plank.position.set(cfg.sideOffset, cfg.y, 0);
        plank.rotation.x = cfg.tilt;
      } else {
        plank.scale.set(winWidth - 0.08, 0.16, 0.06);
        plank.position.set(0, cfg.y, cfg.sideOffset);
        plank.rotation.z = cfg.tilt;
      }
      winGroup.add(plank);
      planks.push(plank);
    });

    const outsidePos = new THREE.Vector3(
      x + outDir.x * 2.2,
      0,
      z + outDir.z * 2.2
    );
    const sillPos = new THREE.Vector3(
      x + outDir.x * 0.75,
      0,
      z + outDir.z * 0.75
    );
    const insidePos = new THREE.Vector3(
      x - outDir.x * 1.15,
      0,
      z - outDir.z * 1.15
    );

    const winObj = {
      id,
      zone,
      position: new THREE.Vector3(x, 1.4, z),
      outsidePos,
      sillPos,
      insidePos,
      planks,
      plankCount: 6,
      maxPlanks: 6,
      breakProgress: 0,
    };

    this.windows.push(winObj);
    this.spawnPoints.push({
      zone,
      pos: outsidePos.clone(),
      window: winObj,
    });

    return winObj;
  }

  /**
   * Adiciona portão comprável (sem viga invisível!)
   */
  _addBuyableDoor({ id, label, cost, x, z, width, depth, unlocksZone }) {
    const doorGroup = new THREE.Group();
    doorGroup.position.set(x, 0, z);
    this.mapGroup.add(doorGroup);

    const height = 3.2;

    const beamBottom = new THREE.Mesh(this.unitBox, this.materials.doorBarrier);
    beamBottom.scale.set(width, 0.42, depth);
    beamBottom.position.y = 1.1;
    doorGroup.add(beamBottom);

    const beamTop = new THREE.Mesh(this.unitBox, this.materials.doorBarrier);
    beamTop.scale.set(width, 0.42, depth);
    beamTop.position.y = 2.2;
    doorGroup.add(beamTop);

    const isHorizontal = width > depth;
    const span = isHorizontal ? width : depth;
    const barCount = Math.max(3, Math.floor(span / 0.55));

    for (let i = 0; i <= barCount; i++) {
      const offset = -span * 0.5 + (i / barCount) * span;
      const bar = new THREE.Mesh(this.unitBox, this.materials.doorBars);
      bar.scale.set(0.08, height, 0.08);
      if (isHorizontal) {
        bar.position.set(offset, height * 0.5, 0);
      } else {
        bar.position.set(0, height * 0.5, offset);
      }
      doorGroup.add(bar);
    }

    const collider = {
      id,
      minX: x - Math.max(width, 0.5) * 0.5,
      maxX: x + Math.max(width, 0.5) * 0.5,
      minZ: z - Math.max(depth, 0.5) * 0.5,
      maxZ: z + Math.max(depth, 0.5) * 0.5,
    };
    this.colliders.push(collider);

    this.doors.push({
      id,
      label,
      cost,
      unlocksZone,
      position: new THREE.Vector3(x, 1.5, z),
      mesh: doorGroup,
      collider,
      isOpen: false,
      openingProgress: 0,
    });
  }

  _addWallBuy({ weaponId, weaponName, cost, ammoCost, x, y, z, rotY }) {
    const tex = createWallBuyTexture(weaponName, cost);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.7, 0.85),
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
      })
    );
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    this.mapGroup.add(mesh);

    this.wallBuys.push({
      weaponId,
      weaponName,
      cost,
      ammoCost: ammoCost || Math.floor(cost * 0.5),
      position: new THREE.Vector3(x, y, z),
      mesh,
    });
  }

  _buildArena() {
    const H = 4.2;

    // Chão principal
    this._addBlock(0, -0.1, 0, 44, 0.2, 44, this.materials.floor, false);

    // ====================================================
    // MUROS EXTERNOS COM ABERTURAS PARA AS 6 JANELAS
    // ====================================================
    // 1. Parede Sul (Z = +22): Janela central na Sala Inicial (x = 0, z = 22)
    this._addBlock(-11.55, H / 2, 22, 20.9, H, 1, this.materials.wall);
    this._addBlock(11.55, H / 2, 22, 20.9, H, 1, this.materials.wall);
    this._addBarricadedWindow({ id: 'win_start_south', zone: 'START', x: 0, z: 22, orientation: 'NORTH' });

    // 2. Parede Leste (X = +22): Janela na Sala Inicial (z = 14) e Janela no Pátio (z = -2)
    this._addBlock(22, H / 2, 18.55, 1, H, 6.9, this.materials.wall);
    this._addBarricadedWindow({ id: 'win_start_east', zone: 'START', x: 22, z: 14, orientation: 'WEST' });
    this._addBlock(22, H / 2, 6.0, 1, H, 13.8, this.materials.wall);
    this._addBarricadedWindow({ id: 'win_court_east', zone: 'COURTYARD', x: 22, z: -2, orientation: 'WEST' });
    this._addBlock(22, H / 2, -12.55, 1, H, 18.9, this.materials.wall);

    // 3. Parede Oeste (X = -22): Janela na Ala Oeste (z = 6) e Janela na Câmara PaP (z = -16)
    this._addBlock(-22, H / 2, 14.55, 1, H, 14.9, this.materials.wall);
    this._addBarricadedWindow({ id: 'win_west_main', zone: 'WEST', x: -22, z: 6, orientation: 'EAST' });
    this._addBlock(-22, H / 2, -5.0, 1, H, 19.8, this.materials.wall);
    this._addBarricadedWindow({ id: 'win_pap_west', zone: 'PAP_ROOM', x: -22, z: -16, orientation: 'EAST' });
    this._addBlock(-22, H / 2, -19.55, 1, H, 4.9, this.materials.wall);

    // 4. Parede Norte (Z = -22): Janela na Câmara PaP (x = 10)
    this._addBlock(-6.55, H / 2, -22, 30.9, H, 1, this.materials.wall);
    this._addBarricadedWindow({ id: 'win_pap_north', zone: 'PAP_ROOM', x: 10, z: -22, orientation: 'SOUTH' });
    this._addBlock(16.55, H / 2, -22, 10.9, H, 1, this.materials.wall);

    // ====================================================
    // SETOR 1: SALA INICIAL (START)
    // ====================================================
    // Parede Norte da Sala Inicial (com vão de 6m no centro para o Portão do Pátio)
    this._addBlock(-5.5, H / 2, 8, 5, H, 0.8, this.materials.wall);
    this._addBlock(5.5, H / 2, 8, 5, H, 0.8, this.materials.wall);
    this._addBlock(0, 3.7, 8, 6, 1.0, 0.8, this.materials.trim, false); // Verga sem colisão!

    // Parede Oeste da Sala Inicial (com vão de 4.5m para o Portão da Ala Oeste)
    this._addBlock(-8, H / 2, 18.75, 0.8, H, 6.5, this.materials.wall);
    this._addBlock(-8, H / 2, 9.5, 0.8, H, 3.0, this.materials.wall);
    this._addBlock(-8, 3.7, 13.25, 0.8, 1.0, 4.5, this.materials.trim, false); // Verga sem colisão!

    // Parede Leste da Sala Inicial (com abertura livre de 4m perto da janela leste)
    this._addBlock(8, H / 2, 18.5, 0.8, H, 7.0, this.materials.wall);
    this._addBlock(8, H / 2, 9.5, 0.8, H, 3.0, this.materials.wall);

    // Wall Buy inicial: Olympia (500 pts)
    this._addWallBuy({
      weaponId: 'olympia',
      weaponName: 'OLYMPIA',
      cost: 500,
      ammoCost: 250,
      x: 7.55,
      y: 1.55,
      z: 18,
      rotY: -Math.PI / 2,
    });

    // PORTÃO 1 (BARATO): Sala Inicial -> Ala Oeste (500 pts)
    this._addBuyableDoor({
      id: 'door_west',
      label: 'Abrir Ala Oeste',
      cost: 500,
      x: -8,
      z: 13.25,
      width: 0.45,
      depth: 4.5,
      unlocksZone: 'WEST',
    });

    // PORTÃO 2 (BARATO): Sala Inicial -> Pátio Central (750 pts)
    this._addBuyableDoor({
      id: 'door_courtyard',
      label: 'Abrir Pátio Central',
      cost: 750,
      x: 0,
      z: 8,
      width: 6.0,
      depth: 0.45,
      unlocksZone: 'COURTYARD',
    });

    // ====================================================
    // SETOR 2: ALA OESTE / DEPÓSITO (WEST)
    // ====================================================
    this._addBlock(-8, H / 2, -1, 0.8, H, 18, this.materials.wall);
    this._addBlock(-18.75, H / 2, -10, 6.5, H, 0.8, this.materials.wall);
    this._addBlock(-9.5, H / 2, -10, 3.0, H, 0.8, this.materials.wall);
    this._addBlock(-13.25, 3.7, -10, 4.5, 1.0, 0.8, this.materials.trim, false); // Verga sem colisão!

    this._addBlock(-15, 0.75, 11, 2.2, 1.5, 2.2, this.materials.crate);
    this._addBlock(-13.5, 0.55, -2, 1.8, 1.1, 1.8, this.materials.crate);

    // Wall Buy: MP5 SD (1000 pts)
    this._addWallBuy({
      weaponId: 'mp5',
      weaponName: 'MP5 SD',
      cost: 1000,
      ammoCost: 500,
      x: -8.45,
      y: 1.55,
      z: 2,
      rotY: -Math.PI / 2,
    });

    // PORTÃO 3: Ala Oeste -> Câmara de Energia (1000 pts)
    this._addBuyableDoor({
      id: 'door_pap_west',
      label: 'Abrir Câmara de Energia',
      cost: 1000,
      x: -13.25,
      z: -10,
      width: 4.5,
      depth: 0.45,
      unlocksZone: 'PAP_ROOM',
    });

    // ====================================================
    // SETOR 3: PÁTIO CENTRAL (COURTYARD)
    // ====================================================
    this._addBlock(4, H / 2, -1, 1.6, H, 1.6, this.materials.trim);
    this._addBlock(14, 0.7, 3, 2.0, 1.4, 2.0, this.materials.crate);

    this._addBlock(-1.5, H / 2, -10, 13, H, 0.8, this.materials.wall);
    this._addBlock(16.5, H / 2, -10, 10, H, 0.8, this.materials.wall);
    this._addBlock(8.25, 3.7, -10, 6.5, 1.0, 0.8, this.materials.trim, false); // Verga sem colisão!

    // Wall Buy: XM4 (1500 pts)
    this._addWallBuy({
      weaponId: 'xm4',
      weaponName: 'XM4',
      cost: 1500,
      ammoCost: 750,
      x: 21.45,
      y: 1.55,
      z: -6,
      rotY: -Math.PI / 2,
    });

    // Wall Buy: AK-47 (2000 pts) — parede oeste do pátio, de frente pra área de treino
    this._addWallBuy({
      weaponId: 'ak47',
      weaponName: 'AK-47',
      cost: 2000,
      ammoCost: 1000,
      x: -7.55,
      y: 1.55,
      z: -5,
      rotY: Math.PI / 2,
    });

    // PORTÃO 4: Pátio -> Câmara Pack-a-Punch (1250 pts)
    this._addBuyableDoor({
      id: 'door_pap_east',
      label: 'Abrir Câmara Pack-a-Punch',
      cost: 1250,
      x: 8.25,
      z: -10,
      width: 6.5,
      depth: 0.45,
      unlocksZone: 'PAP_ROOM',
    });

    // ====================================================
    // SETOR 4: CÂMARA PACK-A-PUNCH (PAP_ROOM)
    // ====================================================
    this._addBlock(0, 0.15, -18, 3.4, 0.3, 2.4, this.materials.trim, false);
    this.anchors.packAPunch.set(0, 0.3, -18);

    // Wall Buy: FFAR 1 (1750 pts)
    this._addWallBuy({
      weaponId: 'ffar1',
      weaponName: 'FFAR 1',
      cost: 1750,
      ammoCost: 850,
      x: -12,
      y: 1.55,
      z: -21.45,
      rotY: 0,
    });
  }

  /**
   * Retorna os pontos de spawn das janelas pertencentes às zonas já desbloqueadas
   */
  getActiveSpawnPoints() {
    return this.spawnPoints.filter((sp) => this.unlockedZones.has(sp.zone));
  }

  /**
   * Identifica em qual setor do mapa uma posição está
   */
  getZoneAtPosition(pos) {
    if (pos.z < -10) return 'PAP_ROOM';
    if (pos.x < -8) return 'WEST';
    if (pos.z > 8) return 'START';
    return 'COURTYARD';
  }

  /**
   * NAVEGAÇÃO INTELIGENTE DE ZUMBI (Impede zumbis de atravessar ou empurrar paredes!)
   * Gerencia: 1) Caminhar até a janela -> 2) Quebrar tábuas -> 3) Pular janela -> 4) Seguir portões abertos
   * (adaptado: opera em zombie.root; flags ficam na instância Zombie)
   */
  moveZombie(zombie, playerPos, speed, dt) {
    const zp = zombie.root.position;

    // 1. Se o zumbi nasceu em uma janela barricada e ainda está do lado de fora:
    if (zombie.spawnWindow && !zombie.hasEnteredArena) {
      const win = zombie.spawnWindow;

      if (!zombie.isClimbingWindow) {
        const distToSill = zp.distanceTo(win.sillPos);

        if (distToSill > 0.35) {
          // Anda até a grade da janela
          const dir = new THREE.Vector3().subVectors(win.sillPos, zp);
          dir.y = 0;
          dir.normalize();
          zp.addScaledVector(dir, speed * dt);
          zombie.root.rotation.y = Math.atan2(dir.x, dir.z);
          return;
        }

        // Chegou na janela: arranca as tábuas uma por uma antes de entrar
        if (win.plankCount > 0) {
          win.breakProgress += dt;
          if (win.breakProgress >= 1.15) {
            win.breakProgress = 0;
            this.damageWindowPlank(win);
          }
          return;
        }

        // Todas as tábuas quebradas: inicia travessia do parapeito da janela!
        zombie.isClimbingWindow = true;
        zombie.climbProgress = 0;
      }

      // Animação suave pulando o parapeito da janela para dentro da arena
      zombie.climbProgress += dt * 1.4;
      const t = Math.min(1, zombie.climbProgress);
      zp.lerpVectors(win.sillPos, win.insidePos, t);
      zp.y = Math.sin(t * Math.PI) * 0.85; // Eleva para passar por cima do parapeito

      if (t >= 1) {
        zp.y = 0;
        zombie.hasEnteredArena = true;
        zombie.isClimbingWindow = false;
      }
      return;
    }

    // 2. Zumbi já está dentro da arena: navega por zonas através dos portões abertos
    const zombieZone = this.getZoneAtPosition(zp);
    const playerZone = this.getZoneAtPosition(playerPos);
    let targetPos = playerPos;

    if (zombieZone !== playerZone) {
      const nextWaypoint = this._getNextZoneWaypoint(zombieZone, playerZone);
      if (nextWaypoint) {
        targetPos = nextWaypoint;
      }
    }

    const moveDir = new THREE.Vector3().subVectors(targetPos, zp);
    moveDir.y = 0;
    const distT = moveDir.length();
    const inMelee = distT <= 1.7;
    if (distT > 0.03) {
      moveDir.normalize();
      if (zombie._detourT > 0 && !inMelee) {
        zombie._detourT -= dt;
        zp.x += -moveDir.z * zombie._detourSign * speed * dt;
        zp.z += moveDir.x * zombie._detourSign * speed * dt;
        zombie.root.rotation.y = Math.atan2(-moveDir.z * zombie._detourSign, moveDir.x * zombie._detourSign);
      } else {
        zp.addScaledVector(moveDir, speed * dt);
        zombie.root.rotation.y = Math.atan2(moveDir.x, moveDir.z);
      }
    }

    // 3. Aplica colisão rígida contra TODAS as paredes, caixas e portões fechados!
    this.resolveCollisions(zp, 0.42);

    // 4. Anti-travamento: janela de progresso — se em 0.6s o deslocamento líquido
    // for <18% do esperado, entra em desvio tangencial pelo lado que mais
    // aproxima do alvo (contorna a quina do obstáculo)
    if (inMelee) {
      zombie._progT = 0; zombie._refX = zp.x; zombie._refZ = zp.z;
    } else {
      zombie._progT = (zombie._progT || 0) + dt;
      zombie._detourCoolT = Math.max(0, (zombie._detourCoolT || 0) - dt);
      if (zombie._progT > 0.6) {
        const prog = Math.hypot(zp.x - (zombie._refX ?? zp.x), zp.z - (zombie._refZ ?? zp.z));
        zombie._refX = zp.x; zombie._refZ = zp.z; zombie._progT = 0;
        if (!(zombie._detourT > 0) && prog < speed * 0.18) {
          zombie._detourT = 1.6;
          const committed = zombie._detourCoolT > 0 ? zombie._detourSign : 0;
          const toPX = playerPos.x - zp.x, toPZ = playerPos.z - zp.z;
          zombie._detourSign = committed || (((-moveDir.z * toPX + moveDir.x * toPZ) >= 0) ? 1 : -1);
          zombie._detourCoolT = 5;
        }
      }
    }
  }

  _getNextZoneWaypoint(fromZone, toZone) {
    const direct = this.zonePortals[`${fromZone}->${toZone}`];
    if (direct && this._isDoorOpen(direct.doorId)) {
      return direct.point;
    }

    // Rota alternativa de 2 passos (ex: WEST -> START -> COURTYARD ou WEST -> PAP_ROOM -> COURTYARD)
    const allZones = ['START', 'WEST', 'COURTYARD', 'PAP_ROOM'];
    for (const mid of allZones) {
      if (mid === fromZone || mid === toZone) continue;
      const leg1 = this.zonePortals[`${fromZone}->${mid}`];
      const leg2 = this.zonePortals[`${mid}->${toZone}`];
      if (leg1 && leg2 && this._isDoorOpen(leg1.doorId) && this._isDoorOpen(leg2.doorId)) {
        return leg1.point;
      }
    }
    return null;
  }

  _isDoorOpen(doorId) {
    const d = this.doors.find((door) => door.id === doorId);
    return d ? d.isOpen : false;
  }

  damageWindowPlank(win) {
    if (!win || win.plankCount <= 0) return false;
    win.plankCount--;
    win.planks[win.plankCount].visible = false;
    this._playWoodSnapSound();
    return true;
  }

  repairWindowPlank(win, onEarnPoints) {
    if (!win || win.plankCount >= win.maxPlanks) return false;
    const now = performance.now();
    if (now - this.lastRepairTime < 550) return false; // Ritmo realista de martelada

    this.lastRepairTime = now;
    win.planks[win.plankCount].visible = true;
    win.plankCount++;
    if (onEarnPoints) onEarnPoints(10); // +10 pontos por tábua reconstruída
    this._playWoodHammerSound();
    return true;
  }

  /**
   * Retorna prompt de interação para Portões, Janelas danificadas e Wall Buys
   */
  getInteractablePrompt(playerPos, maxDist = 3.2) {
    for (const door of this.doors) {
      if (door.isOpen) continue;
      if (playerPos.distanceTo(door.position) <= maxDist) {
        return {
          type: 'DOOR',
          target: door,
          text: `Pressione [F] para ${door.label} [Custo: ${door.cost}]`,
        };
      }
    }

    for (const win of this.windows) {
      if (win.plankCount < win.maxPlanks && playerPos.distanceTo(win.position) <= maxDist) {
        return {
          type: 'WINDOW',
          target: win,
          text: `Pressione [F] para reconstruir barricada (${win.plankCount}/${win.maxPlanks}) [+10 pts]`,
        };
      }
    }

    for (const wb of this.wallBuys) {
      if (playerPos.distanceTo(wb.position) <= maxDist) {
        return {
          type: 'WALL_BUY',
          target: wb,
          text: `Pressione [F] para comprar ${wb.weaponName} [${wb.cost}] | Munição [${wb.ammoCost}]`,
        };
      }
    }

    return null;
  }

  tryOpenDoor(door, currentPoints, onSpendPoints) {
    if (!door || door.isOpen) return false;
    if (currentPoints < door.cost) return false;

    onSpendPoints(door.cost);
    door.isOpen = true;
    this.unlockedZones.add(door.unlocksZone);

    // Remove imediatamente o colisor físico do portão
    const idx = this.colliders.indexOf(door.collider);
    if (idx !== -1) this.colliders.splice(idx, 1);

    this._playDoorOpenSound();
    return true;
  }

  /**
   * Colisão circular multi-passagem (2 iterações evitam vazamento em quinas)
   */
  resolveCollisions(position, radius = 0.45) {
    for (let iter = 0; iter < 2; iter++) {
      for (let i = 0; i < this.colliders.length; i++) {
        const box = this.colliders[i];

        const closestX = THREE.MathUtils.clamp(position.x, box.minX, box.maxX);
        const closestZ = THREE.MathUtils.clamp(position.z, box.minZ, box.maxZ);

        const dx = position.x - closestX;
        const dz = position.z - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < radius * radius) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            const overlap = radius - dist;
            position.x += (dx / dist) * overlap;
            position.z += (dz / dist) * overlap;
          } else {
            // Caso o centro esteja exatamente dentro da borda, empurra para o lado mais próximo
            const penLeft = Math.abs(position.x - box.minX);
            const penRight = Math.abs(box.maxX - position.x);
            const penTop = Math.abs(position.z - box.minZ);
            const penBottom = Math.abs(box.maxZ - position.z);
            const minPen = Math.min(penLeft, penRight, penTop, penBottom);

            if (minPen === penLeft) position.x = box.minX - radius;
            else if (minPen === penRight) position.x = box.maxX + radius;
            else if (minPen === penTop) position.z = box.minZ - radius;
            else position.z = box.maxZ + radius;
          }
        }
      }
    }
  }

  update(dt) {
    for (const door of this.doors) {
      if (door.isOpen && door.openingProgress < 1) {
        door.openingProgress = Math.min(1, door.openingProgress + dt * 2.2);
        door.mesh.position.y = door.openingProgress * 3.4;
        if (door.openingProgress >= 1) {
          door.mesh.visible = false;
        }
      }
    }
  }

  _audio() {
    if (!this._ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this._ctx = new AudioCtx();
    }
    if (this._ctx.state === 'suspended') this._ctx.resume();
    return this._ctx;
  }

  _playDoorOpenSound() {
    const ctx = this._audio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.55);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.6);
  }

  _playWoodSnapSound() {
    const ctx = this._audio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.09);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  _playWoodHammerSound() {
    const ctx = this._audio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.08);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }
}
