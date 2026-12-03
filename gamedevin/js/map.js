import * as THREE from 'three';

// waypoints da escada do pátio: entrada sul (contorna a parede lateral) e meio da rampa (y~1.6);
// quem já está na faixa da escada mira direto no meio — troca pra perseguição direta acima de y1.5
const _STAIR_ENTRY = new THREE.Vector3(-10.3, 0, -22.6);
const _STAIR_MID = new THREE.Vector3(-10.3, 0, -26.5);
const _DECK_WEST = new THREE.Vector3(-13, 0, -27);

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
    this.zoneRects = [];
    this.floors = [];
    this.roamBounds = { minX: -30.5, maxX: 45.5, minZ: -34.5, maxZ: 22.5 };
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
        maxY: y + h * 0.5,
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
    this._addBlock(22, H / 2, 1.8, 1, H, 5.4, this.materials.wall);
    this._addBlock(22, H / 2, 10.2, 1, H, 5.4, this.materials.wall);
    this._addBlock(22, 3.7, 6, 1, 1.0, 3.0, this.materials.trim, false);
    this._buildEastExtension(22, 6, this.materials.floor, this.materials.wall, this.materials.trim, H);
    this._addBarricadedWindow({ id: 'win_court_east', zone: 'COURTYARD', x: 22, z: -2, orientation: 'WEST' });
    this._addBlock(22, H / 2, -12.55, 1, H, 18.9, this.materials.wall);

    // 3. Parede Oeste (X = -22): Janela na Ala Oeste (z = 6) e Janela na Câmara PaP (z = -16)
    this._addBlock(-22, H / 2, 14.55, 1, H, 14.9, this.materials.wall);
    this._addBarricadedWindow({ id: 'win_west_main', zone: 'WEST', x: -22, z: 6, orientation: 'EAST' });
    // vão p/ porta da Ruela (z -3.5..-0.5)
    this._addBlock(-22, H / 2, -9.2, 1, H, 11.4, this.materials.wall);
    this._addBlock(-22, H / 2, 2.2, 1, H, 5.4, this.materials.wall);
    this._addBarricadedWindow({ id: 'win_pap_west', zone: 'PAP_ROOM', x: -22, z: -16, orientation: 'EAST' });
    // vão p/ porta dos fundos da PaP (z -20.5..-17.5)
    this._addBlock(-22, H / 2, -21.25, 1, H, 1.5, this.materials.wall);
    this._addBlock(-22, H / 2, -17.3, 1, H, 0.4, this.materials.wall);

    // 4. Parede Norte (Z = -22): Janela na Câmara PaP (x = 10) + vão p/ porta do Pátio de Carga (x -7.5..-4.5)
    this._addBlock(-14.75, H / 2, -22, 14.5, H, 1, this.materials.wall);
    this._addBlock(2.2, H / 2, -22, 13.4, H, 1, this.materials.wall);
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
      z: -14,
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

    // ====================================================
    // EXTENSÕES — ruela oeste (rota alternativa p/ PaP),
    // pátio de carga norte, garagem leste
    // ====================================================
    this._buildWestAlley(H);
    this._buildNorthYard(H);
    this._buildGarage(H);
  }

  // Ruela de serviço externa ao depósito: corredor estreito x -30.5..-22, z -21.5..14.5
  // Liga WEST -> fundos da PAP_ROOM (loop alternativo que evita o pátio central)
  _buildWestAlley(H) {
    const m = this.materials;
    this._addBlock(-26.25, -0.1, -3.75, 9, 0.2, 36, m.floor, false);

    // parede externa oeste (x=-30.5) com 2 janelas (z=4 e z=-10)
    this._addBlock(-30.5, H / 2, -16.55, 1, H, 10.9, m.wall);
    this._addBlock(-30.5, H / 2, -3.0, 1, H, 11.8, m.wall);
    this._addBlock(-30.5, H / 2, 9.8, 1, H, 9.4, m.wall);
    this._addBarricadedWindow({ id: 'win_alley_south', zone: 'ALLEY_W', x: -30.5, z: 4, orientation: 'EAST' });
    this._addBarricadedWindow({ id: 'win_alley_north', zone: 'ALLEY_W', x: -30.5, z: -10, orientation: 'EAST' });

    // fechamentos norte e sul da ruela
    this._addBlock(-26.25, H / 2, -21.5, 9.5, H, 1, m.wall);
    this._addBlock(-26.25, H / 2, 14.5, 9.5, H, 1, m.wall);

    // entulho enxuto: contêiner de lixo, um palete, coluna com cano
    this._addBlock(-24, 0.75, 8, 2.6, 1.5, 2.0, m.crate);
    this._addBlock(-24, 1.55, 8, 2.64, 0.1, 2.04, m.trim, false);
    const pallet = (x, z, ry) => {
      const pg = new THREE.Group();
      pg.position.set(x, 0, z);
      pg.rotation.y = ry;
      this.mapGroup.add(pg);
      const put = (w, h, d, px, py, pz) => {
        const me = new THREE.Mesh(this.unitBox, m.plank);
        me.position.set(px, py, pz); me.scale.set(w, h, d);
        pg.add(me);
      };
      put(1.7, 0.07, 1.3, 0, 0.045, 0);
      for (const o of [-0.5, 0, 0.5]) put(1.7, 0.07, 0.22, 0, 0.13, o);
    };
    pallet(-28.2, 9, 0.3);
    this._addBlock(-28.5, 0.65, -4, 2.0, 1.3, 3.2, m.crate);

    this._addBuyableDoor({
      id: 'door_alley',
      label: 'Abrir Ruela de Serviço',
      cost: 750,
      x: -22,
      z: -2,
      width: 0.45,
      depth: 3.0,
      unlocksZone: 'ALLEY_W',
    });
    this._addBuyableDoor({
      id: 'door_alley_pap',
      label: 'Abrir Fundos da Câmara',
      cost: 1000,
      x: -22,
      z: -19,
      width: 0.45,
      depth: 3.0,
      unlocksZone: 'PAP_ROOM',
    });
    this.zonePortals['WEST->ALLEY_W'] = { doorId: 'door_alley', point: new THREE.Vector3(-22, 0, -2) };
    this.zonePortals['ALLEY_W->WEST'] = { doorId: 'door_alley', point: new THREE.Vector3(-22, 0, -2) };
    this.zonePortals['ALLEY_W->PAP_ROOM'] = { doorId: 'door_alley_pap', point: new THREE.Vector3(-22, 0, -19) };
    this.zonePortals['PAP_ROOM->ALLEY_W'] = { doorId: 'door_alley_pap', point: new THREE.Vector3(-22, 0, -19) };
    this.zoneCenters.ALLEY_W = new THREE.Vector3(-26, 0, -4);
    this.zoneRects.push({ zone: 'ALLEY_W', minX: -30.5, maxX: -21.5, minZ: -21.5, maxZ: 14.5 });
  }

  // Pátio de carga atrás da câmara de energia: área ampla x -14.5..14.5, z -34.5..-22
  // caminhão + contêineres formam circuito de kite; wall buy RPD
  _buildNorthYard(H) {
    const m = this.materials;
    this._addBlock(0, -0.1, -28, 30, 0.2, 13.5, m.floor, false);

    // parede norte (z=-34.5) com janela em x=-2
    this._addBlock(-8.8, H / 2, -34.5, 11.4, H, 1, m.wall);
    this._addBlock(6.8, H / 2, -34.5, 15.4, H, 1, m.wall);
    this._addBarricadedWindow({ id: 'win_yard_north', zone: 'NORTH_YARD', x: -2, z: -34.5, orientation: 'SOUTH' });

    // parede oeste (x=-14.5) com janela em z=-28
    this._addBlock(-14.5, H / 2, -31.8, 1, H, 5.4, m.wall);
    this._addBlock(-14.5, H / 2, -24.45, 1, H, 4.9, m.wall);
    this._addBarricadedWindow({ id: 'win_yard_west', zone: 'NORTH_YARD', x: -14.5, z: -28, orientation: 'EAST' });

    // parede leste (x=14.5) sólida
    this._addBlock(14.5, H / 2, -28.25, 1, H, 13.5, m.wall);

    // deck de carga em L: faixa norte (largura total) + balcão leste, escada a oeste
    this._addBlock(0, 3.075, -31.9, 28, 0.25, 4.8, m.wall, false);
    this._addBlock(11, 3.075, -27.85, 6, 0.25, 3.3, m.wall, false);
    this._addBlock(-5, 1.5, -30, 0.4, 3.0, 0.4, m.trim);
    this._addBlock(5, 1.5, -30, 0.4, 3.0, 0.4, m.trim);
    this._addBlock(13.2, 1.5, -28.8, 0.4, 3.0, 0.4, m.trim);
    this._addBlock(8.8, 1.5, -28.8, 0.4, 3.0, 0.4, m.trim);
    for (let i = 0; i < 10; i++) {
      const hgt = 0.32 * (i + 1);
      this._addBlock(-10.3, hgt / 2, -23.8 - 0.6 * i, 2.6, hgt, 0.62, m.wall, false);
    }
    this._addBlock(-8.85, 1.6, -26.5, 0.25, 3.2, 6.0, m.wall);
    this._addBlock(-10.3, 1.6, -29.85, 3.1, 3.2, 0.3, m.wall);
    this.addRamp(-11.6, -9.0, -23.5, -29.5, 0, 3.2);
    this.addFloor(-14, 14, -34.3, -29.5, 3.2);
    this.addFloor(8, 14, -29.5, -26.2, 3.2);

    this._addBuyableDoor({
      id: 'door_north_yard',
      label: 'Abrir Pátio de Carga',
      cost: 1750,
      x: -6,
      z: -22,
      width: 3.0,
      depth: 0.45,
      unlocksZone: 'NORTH_YARD',
    });
    this._addWallBuy({
      weaponId: 'rpd',
      weaponName: 'RPD',
      cost: 2500,
      ammoCost: 1250,
      x: 14,
      y: 1.55,
      z: -27,
      rotY: -Math.PI / 2,
    });
    this.zonePortals['PAP_ROOM->NORTH_YARD'] = { doorId: 'door_north_yard', point: new THREE.Vector3(-6, 0, -22) };
    this.zonePortals['NORTH_YARD->PAP_ROOM'] = { doorId: 'door_north_yard', point: new THREE.Vector3(-6, 0, -22) };
    this.zoneCenters.NORTH_YARD = new THREE.Vector3(0, 0, -28);
    this.zoneRects.push({ zone: 'NORTH_YARD', minX: -14.5, maxX: 14.5, minZ: -34.5, maxZ: -21.5 });
  }

  // Garagem/oficina após a ala leste: x 33..45.5, z 1.5..18.5
  // carrocerias de veículos como cover; wall buy M4A1
  _buildGarage(H) {
    const m = this.materials;
    this._addBlock(39, -0.1, 10, 13.5, 0.2, 18, m.floor, false);

    // parede norte (z=1.5) com janela em x=39
    this._addBlock(35.2, H / 2, 1.5, 5.4, H, 1, m.wall);
    this._addBlock(42.8, H / 2, 1.5, 5.4, H, 1, m.wall);
    this._addBarricadedWindow({ id: 'win_garage_north', zone: 'GARAGE', x: 39, z: 1.5, orientation: 'SOUTH' });

    // parede sul (z=18.5) sólida + parede leste (x=45.5) com janela em z=10
    this._addBlock(39, H / 2, 18.5, 13.5, H, 1, m.wall);
    this._addBlock(45.5, H / 2, 5.2, 1, H, 7.4, m.wall);
    this._addBlock(45.5, H / 2, 14.8, 1, H, 7.4, m.wall);
    this._addBarricadedWindow({ id: 'win_garage_east', zone: 'GARAGE', x: 45.5, z: 10, orientation: 'WEST' });

    // laterais x=33 fora do perímetro da ala leste (z<4 e z>15.7)
    this._addBlock(33, H / 2, 2.75, 1, H, 2.5, m.wall);
    this._addBlock(33, H / 2, 17.1, 1, H, 2.8, m.wall);

    // 2 carrocerias de veículos nas baias: chassi, cabine-vidros, rodas
    const car = (x, z, ry = 0) => {
      const cg = new THREE.Group();
      cg.position.set(x, 0, z);
      cg.rotation.y = ry;
      this.mapGroup.add(cg);
      const put = (w, h, d, mat, px, py, pz) => {
        const me = new THREE.Mesh(this.unitBox, mat);
        me.position.set(px, py, pz); me.scale.set(w, h, d);
        cg.add(me);
      };
      put(1.9, 0.5, 4.5, m.trim, 0, 0.55, 0);
      put(1.86, 0.42, 4.3, m.trim, 0, 0.99, 0);
      put(1.7, 0.6, 2.1, m.darkAlcove, 0, 1.32, 0.15);
      for (const [wx, wz] of [[-0.85, 1.45], [0.85, 1.45], [-0.85, -1.45], [0.85, -1.45]]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.26, 10), m.darkAlcove);
        w.rotation.z = Math.PI / 2;
        w.position.set(wx, 0.34, wz);
        cg.add(w);
      }
      this.colliders.push({ minX: x - 1.2, maxX: x + 1.2, minZ: z - 2.5, maxZ: z + 2.5 });
    };
    car(37, 5.2); car(41.5, 9.8, 0.12);
    // bancada de trabalho + pilha de pneus
    this._addBlock(44.6, 0.45, 15.5, 1.4, 0.9, 4.6, m.crate);
    this._addBlock(44.6, 0.97, 15.5, 1.5, 0.12, 4.6, m.plank, false);
    for (let i = 0; i < 3; i++) {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.26, 14), m.darkAlcove);
      t.position.set(35, 0.13 + i * 0.27, 17.2);
      this.mapGroup.add(t);
    }
    this.colliders.push({ minX: 33.6, maxX: 35.7, minZ: 16.6, maxZ: 18.2 });

    this._addBuyableDoor({
      id: 'door_garage',
      label: 'Abrir Garagem',
      cost: 2000,
      x: 33,
      z: 13.9,
      width: 0.45,
      depth: 3.0,
      unlocksZone: 'GARAGE',
    });
    this._addWallBuy({
      weaponId: 'm4a1',
      weaponName: 'M4A1',
      cost: 2500,
      ammoCost: 1250,
      x: 42,
      y: 1.55,
      z: 18,
      rotY: Math.PI,
    });
    this.zonePortals['EAST_WING->GARAGE'] = { doorId: 'door_garage', point: new THREE.Vector3(33, 0, 13.9) };
    this.zonePortals['GARAGE->EAST_WING'] = { doorId: 'door_garage', point: new THREE.Vector3(33, 0, 13.9) };
    this.zoneCenters.GARAGE = new THREE.Vector3(39, 0, 10);
    this.zoneRects.push({ zone: 'GARAGE', minX: 33, maxX: 45.5, minZ: 1.5, maxZ: 18.5 });
  }

  _buildEastExtension(eastWallX, doorZ, floorMat, wallMat, trimMat, wallH = 4.2) {
    const extW = 11.0;
    const cx = eastWallX + extW * 0.5, outerX = eastWallX + extW;
    const nZ = doorZ - 2.0, sZ = doorZ + 10.2, midZ = (nZ + sZ) * 0.5, span = sZ - nZ;

    this._addBlock(cx, -0.1, midZ, extW, 0.2, span, floorMat, false);
    this._addBlock(cx, wallH * 0.5, nZ, extW + 1, wallH, 1, wallMat);
    this._addBlock(cx, wallH * 0.5, sZ, extW + 1, wallH, 1, wallMat);

    const sideSeg = (span - 1 - 2.2) * 0.5;
    this._addBlock(outerX, wallH * 0.5, nZ + 0.5 + sideSeg * 0.5, 1, wallH, sideSeg, wallMat);
    // seg sul encurtado: vão z 12.4..15.4 p/ porta da GARAGEM
    this._addBlock(outerX, wallH * 0.5, 11.8, 1, wallH, 1.2, wallMat);
    this._addBlock(outerX, wallH * 0.5, 15.55, 1, wallH, 0.3, wallMat);

    this._addBarricadedWindow({ id: 'win_east_wing', zone: 'EAST_WING', x: outerX, z: midZ, orientation: 'WEST' });
    this._addBuyableDoor({
      id: 'door_east_wing',
      label: 'Abrir Ala Leste',
      cost: 1500,
      x: eastWallX,
      z: doorZ,
      width: 0.45,
      depth: 3.0,
      unlocksZone: 'EAST_WING',
    });
    this._addWallBuy({
      weaponId: 'ak47',
      weaponName: 'AK-47',
      cost: 2000,
      ammoCost: 1000,
      x: cx,
      y: 1.55,
      z: sZ - 0.56,
      rotY: Math.PI,
    });

    this.zonePortals['COURTYARD->EAST_WING'] = { doorId: 'door_east_wing', point: new THREE.Vector3(eastWallX + 1.4, 0, doorZ) };
    this.zonePortals['EAST_WING->COURTYARD'] = { doorId: 'door_east_wing', point: new THREE.Vector3(eastWallX - 1.4, 0, doorZ) };
    this.zoneCenters.EAST_WING = new THREE.Vector3(cx, 0, midZ);
    this.eastWingBounds = {
      minX: eastWallX,
      maxX: outerX,
      minZ: nZ - 0.5,
      maxZ: sZ + 0.5,
      labelPos: new THREE.Vector3(cx, 0, midZ),
    };
    this.zoneRects.push({ zone: 'EAST_WING', minX: eastWallX, maxX: outerX, minZ: nZ - 0.5, maxZ: sZ + 0.5 });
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
    for (const r of this.zoneRects) {
      if (pos.x >= r.minX && pos.x <= r.maxX && pos.z >= r.minZ && pos.z <= r.maxZ) return r.zone;
    }
    if (pos.z < -10) return 'PAP_ROOM';
    if (pos.x < -8) return 'WEST';
    if (pos.z > 8) return 'START';
    return 'COURTYARD';
  }

  // pisos elevados: retângulo plano (y) ou rampa contínua (y0@z0 -> y1@z1)
  addFloor(minX, maxX, minZ, maxZ, y) { this.floors.push({ minX, maxX, minZ, maxZ, y }); }
  addRamp(minX, maxX, z0, z1, y0, y1) { this.floors.push({ minX, maxX, minZ: Math.min(z0, z1), maxZ: Math.max(z0, z1), y0, y1, z0, z1 }); }
  getFloorY(x, z, py) {
    let f = 0;
    for (const fl of this.floors) {
      if (x < fl.minX || x > fl.maxX || z < fl.minZ || z > fl.maxZ) continue;
      const y = fl.y !== undefined ? fl.y : fl.y0 + (fl.y1 - fl.y0) * ((z - fl.z0) / (fl.z1 - fl.z0));
      if (y <= py + 0.55 && y > f) f = y;
    }
    return f;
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
      const nextWaypoint = this._getNextZoneWaypoint(zombieZone, playerZone, zp);
      if (nextWaypoint) {
        targetPos = nextWaypoint;
      }
    }

    // alvo elevado (deck do pátio): quem está embaixo vai pra escada e sobe pela rampa;
    // na faixa da escada (x < face da parede lateral) já mira o meio, senão contorna pela entrada sul;
    // quem está embaixo da laje sai pela fresta oeste primeiro (senão prensa a parede norte da escada)
    if (playerPos.y > 2 && zp.y < 1.5 && zombieZone === 'NORTH_YARD') {
      targetPos = zp.z < -29.3 ? _DECK_WEST
        : zp.x < -11.6 || zp.x >= -8.7 ? _STAIR_ENTRY
        : _STAIR_MID;
    }

    const moveDir = new THREE.Vector3().subVectors(targetPos, zp);
    moveDir.y = 0;
    const distT = moveDir.length();
    const inMelee = distT <= 1.7;

    let desiredDir = null;
    if (distT > 0.03) {
      moveDir.normalize();
      if (zombie._detourT > 0 && !inMelee) {
        zombie._detourT -= dt;
        const sign = zombie._detourSign || 1;
        const tx = -moveDir.z * sign;
        const tz = moveDir.x * sign;
        desiredDir = new THREE.Vector3(tx * 0.88 + moveDir.x * 0.25, 0, tz * 0.88 + moveDir.z * 0.25).normalize();
      } else {
        desiredDir = moveDir;
      }
      zp.addScaledVector(desiredDir, speed * dt);
    }

    // 3. Aplica colisão rígida contra TODAS as paredes, caixas e portões fechados!
    const prevX = zp.x, prevZ = zp.z;
    this.resolveCollisions(zp, 0.42);
    const hitWall = Math.hypot(zp.x - prevX, zp.z - prevZ) > 0.0005;

    // Sobe escadas/rampas: a altura do piso acompanha o chão sob o zumbi;
    // na faixa de rampa o piso é quantizado nos degraus (pisa degrau a degrau, não desliza)
    let floorY = this.getFloorY(zp.x, zp.z, zp.y);
    for (const fl of this.floors) {
      if (fl.y0 === undefined) continue;
      if (zp.x >= fl.minX && zp.x <= fl.maxX && zp.z >= fl.minZ && zp.z <= fl.maxZ) {
        const steps = Math.max(2, Math.round((fl.y1 - fl.y0) / 0.32));
        const i = Math.max(0, Math.min(steps - 1, Math.floor(((fl.z0 - zp.z) / (fl.z0 - fl.z1)) * steps)));
        floorY = fl.y0 + (i + 1) * ((fl.y1 - fl.y0) / steps);
      }
    }
    zombie.groundY += (floorY - zombie.groundY) * Math.min(1, dt * 10);

    const actualDx = zp.x - prevX;
    const actualDz = zp.z - prevZ;
    if (!inMelee && (zombie._detourT > 0 || hitWall) && Math.hypot(actualDx, actualDz) > 1e-4) {
      zombie._moveYaw = Math.atan2(actualDx, actualDz);
      zombie.root.rotation.y = zombie._moveYaw;
    } else if (desiredDir && distT > 0.03) {
      zombie._moveYaw = Math.atan2(desiredDir.x, desiredDir.z);
      zombie.root.rotation.y = zombie._moveYaw;
    }

    // 4. Anti-travamento reativo: janela de progresso 0.45s; travou → desvio
    // lateral (inverte lado se já estava comprometido ou se continuar preso)
    if (inMelee) {
      zombie._progT = 0;
      zombie._refX = zp.x;
      zombie._refZ = zp.z;
      zombie._detourT = 0;
    } else {
      zombie._progT = (zombie._progT || 0) + dt;
      zombie._detourCoolT = Math.max(0, (zombie._detourCoolT || 0) - dt);

      if (zombie._progT >= 0.45) {
        const prog = Math.hypot(zp.x - (zombie._refX ?? zp.x), zp.z - (zombie._refZ ?? zp.z));
        zombie._refX = zp.x;
        zombie._refZ = zp.z;
        zombie._progT = 0;

        if (prog < speed * 0.22) {
          const toPX = playerPos.x - zp.x;
          const toPZ = playerPos.z - zp.z;
          const crossSign = ((-moveDir.z * toPX + moveDir.x * toPZ) >= 0) ? 1 : -1;

          if (!(zombie._detourT > 0)) {
            if (zombie._detourCoolT > 0 && zombie._detourSign) {
              zombie._detourSign = -zombie._detourSign;
            } else {
              zombie._detourSign = crossSign;
            }
            zombie._detourT = 1.25;
            zombie._detourCoolT = 3.2;
          } else {
            zombie._detourSign = -zombie._detourSign;
            zombie._detourT = 1.25;
          }
        }
      }
    }
  }

  _getNextZoneWaypoint(fromZone, toZone, fromPos = null) {
    if (!fromZone || !toZone || fromZone === toZone) return null;
    const openOnly = this._bfsPortal(fromZone, toZone, true, fromPos);
    if (openOnly) return openOnly;
    return this._bfsPortal(fromZone, toZone, false, fromPos);
  }

  _bfsPortal(fromZone, toZone, requireOpen, fromPos) {
    const queue = [[fromZone, null]];
    const visited = new Set([fromZone]);
    while (queue.length > 0) {
      const [curr, firstStep] = queue.shift();
      for (const key in this.zonePortals) {
        if (!key.startsWith(`${curr}->`)) continue;
        const nextZone = key.slice(curr.length + 2);
        if (visited.has(nextZone)) continue;
        const portal = this.zonePortals[key];
        if (requireOpen && !this._isDoorOpen(portal.doorId)) continue;
        let step = firstStep;
        if (!step) {
          step = portal.point.clone();
          const through = !fromPos || Math.hypot(fromPos.x - portal.point.x, fromPos.z - portal.point.z) < 2.6;
          const c = this.zoneCenters[through ? nextZone : curr];
          if (c) {
            const ox = c.x - portal.point.x, oz = c.z - portal.point.z;
            const l = Math.hypot(ox, oz) || 1;
            step.x += (ox / l) * 1.1;
            step.z += (oz / l) * 1.1;
          }
        }
        if (nextZone === toZone) return step;
        visited.add(nextZone);
        queue.push([nextZone, step]);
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
        // parapeitos de janela bloqueiam em qualquer altura (senão dá pra sair pelo vão no deck)
        if (box.maxY !== undefined && position.y > box.maxY - 0.2 && !(box.id && box.id.endsWith('_sill'))) continue;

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
