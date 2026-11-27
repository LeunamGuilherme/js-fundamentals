import * as THREE from 'three';

/**
 * Textura procedural leve de concreto industrial (128x128)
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
 * MAPA EXPANDIDO ESTILO KINO DER TOTEN (72x72m, 6 Setores, 10 Janelas, 9 Portões, Energia e Palco)
 * Ultra-leve: reutiliza 1 única geometria compartilhada + BFS para navegação perfeita dos zumbis
 */
export class ZombiesMapManager {
  constructor(scene) {
    this.scene = scene;
    this.mapGroup = new THREE.Group();
    this.mapGroup.name = 'ZombiesTheatreFacility';
    this.scene.add(this.mapGroup);

    // Geometria única compartilhada por todo o mapa (desempenho máximo)
    this.unitBox = new THREE.BoxGeometry(1, 1, 1);

    const concreteTex = createConcreteTexture();
    const floorTex = concreteTex.clone();
    floorTex.needsUpdate = true;
    floorTex.repeat.set(28, 28);

    this.materials = {
      floor: new THREE.MeshStandardMaterial({
        map: floorTex,
        color: 0x62676d,
        roughness: 0.86,
      }),
      stageWood: new THREE.MeshStandardMaterial({
        map: createWoodPlankTexture(),
        color: 0x9c7248,
        roughness: 0.72,
      }),
      curtain: new THREE.MeshStandardMaterial({
        color: 0x6e181e,
        roughness: 0.85,
      }),
      wall: new THREE.MeshStandardMaterial({
        map: concreteTex,
        color: 0x8b9198,
        roughness: 0.78,
      }),
      darkAlcove: new THREE.MeshStandardMaterial({
        color: 0x141619,
        roughness: 0.95,
      }),
      trim: new THREE.MeshStandardMaterial({
        color: 0x23262b,
        roughness: 0.48,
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
    this.unlockedZones = new Set(['LOBBY']);
    this.lastRepairTime = 0;

    // Estado da Energia Principal (Power Switch)
    this.powerOn = false;
    this.powerSwitchLever = null;
    this.powerIndicatorMat = null;
    this.stageLight = null;

    // Grafo de navegação entre os 6 setores (garante rota sem atravessar paredes)
    this.zoneGraph = {
      LOBBY: [
        { to: 'WEST_WING', doorId: 'door_lobby_west', point: new THREE.Vector3(-14, 0, 25) },
        { to: 'ALLEY', doorId: 'door_lobby_east', point: new THREE.Vector3(14, 0, 25) },
        { to: 'FOYER', doorId: 'door_lobby_foyer', point: new THREE.Vector3(0, 0, 16) },
      ],
      WEST_WING: [
        { to: 'LOBBY', doorId: 'door_lobby_west', point: new THREE.Vector3(-14, 0, 25) },
        { to: 'FOYER', doorId: 'door_foyer_west', point: new THREE.Vector3(-14, 0, 11) },
        { to: 'POWER_ROOM', doorId: 'door_west_power', point: new THREE.Vector3(-25, 0, 6) },
      ],
      ALLEY: [
        { to: 'LOBBY', doorId: 'door_lobby_east', point: new THREE.Vector3(14, 0, 25) },
        { to: 'FOYER', doorId: 'door_foyer_east', point: new THREE.Vector3(14, 0, 11) },
        { to: 'THEATRE', doorId: 'door_alley_theatre', point: new THREE.Vector3(25, 0, 6) },
      ],
      FOYER: [
        { to: 'LOBBY', doorId: 'door_lobby_foyer', point: new THREE.Vector3(0, 0, 16) },
        { to: 'WEST_WING', doorId: 'door_foyer_west', point: new THREE.Vector3(-14, 0, 11) },
        { to: 'ALLEY', doorId: 'door_foyer_east', point: new THREE.Vector3(14, 0, 11) },
        { to: 'THEATRE', doorId: 'door_foyer_theatre', point: new THREE.Vector3(0, 0, 2) },
      ],
      POWER_ROOM: [
        { to: 'WEST_WING', doorId: 'door_west_power', point: new THREE.Vector3(-25, 0, 6) },
        { to: 'THEATRE', doorId: 'door_power_theatre', point: new THREE.Vector3(-16, 0, -14) },
      ],
      THEATRE: [
        { to: 'FOYER', doorId: 'door_foyer_theatre', point: new THREE.Vector3(0, 0, 2) },
        { to: 'ALLEY', doorId: 'door_alley_theatre', point: new THREE.Vector3(25, 0, 6) },
        { to: 'POWER_ROOM', doorId: 'door_power_theatre', point: new THREE.Vector3(-16, 0, -14) },
      ],
    };

    // Âncoras prontas para Spawn, Mystery Box, Pack-a-Punch e Interruptor de Energia
    this.anchors = {
      playerSpawn: new THREE.Vector3(0, 1.7, 30),
      mysteryBox: new THREE.Vector3(31, 0, 20),
      packAPunch: new THREE.Vector3(0, 0.35, -30),
      powerSwitch: new THREE.Vector3(-34.8, 1.4, -14),
    };

    this._buildArena();
  }

  /**
   * Adiciona bloco ao mapa. Só registra colisão no piso se minY < 2.2 (evita barreiras invisíveis em vergas)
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
   * Constrói janela com 6 tábuas de barricada e corredor escuro externo de spawn
   */
  _addBarricadedWindow({ id, zone, x, z, orientation }) {
    const winGroup = new THREE.Group();
    winGroup.position.set(x, 0, z);
    this.mapGroup.add(winGroup);

    const isXWall = orientation === 'EAST' || orientation === 'WEST';
    const outDir = new THREE.Vector3(
      orientation === 'EAST' ? -1 : orientation === 'WEST' ? 1 : 0,
      0,
      orientation === 'NORTH' ? 1 : orientation === 'SOUTH' ? -1 : 0
    );

    const winWidth = 2.2;
    const sillHeight = 1.05;
    const topHeight = 2.65;
    const wallH = 4.4;

    if (isXWall) {
      this._addBlock(x, sillHeight * 0.5, z, 0.9, sillHeight, winWidth, this.materials.wall, true, `${id}_sill`);
      this._addBlock(x, (wallH + topHeight) * 0.5, z, 0.9, wallH - topHeight, winWidth, this.materials.wall, false);
    } else {
      this._addBlock(x, sillHeight * 0.5, z, winWidth, sillHeight, 0.9, this.materials.wall, true, `${id}_sill`);
      this._addBlock(x, (wallH + topHeight) * 0.5, z, winWidth, wallH - topHeight, 0.9, this.materials.wall, false);
    }

    // Moldura metálica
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

    // Câmara externa escura onde os zumbis nascem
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

    // 6 Tábuas de Madeira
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

    const outsidePos = new THREE.Vector3(x + outDir.x * 2.2, 0, z + outDir.z * 2.2);
    const sillPos = new THREE.Vector3(x + outDir.x * 0.75, 0, z + outDir.z * 0.75);
    const insidePos = new THREE.Vector3(x - outDir.x * 1.15, 0, z - outDir.z * 1.15);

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
   * Adiciona portão comprável
   */
  _addBuyableDoor({ id, label, cost, x, z, width, depth, unlocksZones }) {
    const doorGroup = new THREE.Group();
    doorGroup.position.set(x, 0, z);
    this.mapGroup.add(doorGroup);

    const height = 3.3;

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
      unlocksZones,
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

  /**
   * Constrói o painel elétrico com alavanca interativa na Sala de Energia
   */
  _buildPowerSwitch(x, y, z) {
    const panelGroup = new THREE.Group();
    panelGroup.position.set(x, y, z);
    this.mapGroup.add(panelGroup);

    const box = new THREE.Mesh(this.unitBox, this.materials.trim);
    box.scale.set(0.35, 1.1, 0.75);
    panelGroup.add(box);

    this.powerIndicatorMat = new THREE.MeshBasicMaterial({ color: 0xdd2222 });
    const indicator = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.14), this.powerIndicatorMat);
    indicator.position.set(0.02, 0.35, 0);
    panelGroup.add(indicator);

    this.powerSwitchLever = new THREE.Group();
    this.powerSwitchLever.position.set(0.18, 0, 0);
    this.powerSwitchLever.rotation.z = -0.55; // Desligado (para baixo)

    const arm = new THREE.Mesh(this.unitBox, this.materials.doorBarrier);
    arm.scale.set(0.08, 0.55, 0.08);
    arm.position.y = 0.25;
    this.powerSwitchLever.add(arm);

    panelGroup.add(this.powerSwitchLever);

    // Holofote do palco que acende quando a energia é ligada
    this.stageLight = new THREE.PointLight(0x66ccff, 0, 28);
    this.stageLight.position.set(0, 3.8, -28);
    this.mapGroup.add(this.stageLight);
  }

  _buildArena() {
    const H = 4.4;

    // Piso geral da instalação (72x72m)
    this._addBlock(0, -0.1, 0, 72, 0.2, 72, this.materials.floor, false);

    // ====================================================
    // MUROS EXTERNOS (72x72m) COM 10 JANELAS BARRICADAS
    // ====================================================
    // 1. Parede Sul (Z = +36): 2 janelas no Saguão Inicial (x = -7 e x = +7)
    this._addBlock(-22.05, H / 2, 36, 27.9, H, 1, this.materials.wall);
    this._addBarricadedWindow({ id: 'win_lobby_sw', zone: 'LOBBY', x: -7, z: 36, orientation: 'NORTH' });
    this._addBlock(0, H / 2, 36, 11.8, H, 1, this.materials.wall);
    this._addBarricadedWindow({ id: 'win_lobby_se', zone: 'LOBBY', x: 7, z: 36, orientation: 'NORTH' });
    this._addBlock(22.05, H / 2, 36, 27.9, H, 1, this.materials.wall);

    // 2. Parede Oeste (X = -36): 2 janelas na Ala Oeste (z = 26, 14) + 2 na Sala de Energia (z = -6, -20)
    this._addBlock(-36, H / 2, 31.55, 1, H, 8.9, this.materials.wall);
    this._addBarricadedWindow({ id: 'win_west_1', zone: 'WEST_WING', x: -36, z: 26, orientation: 'EAST' });
    this._addBlock(-36, H / 2, 20.0, 1, H, 9.8, this.materials.wall);
    this._addBarricadedWindow({ id: 'win_west_2', zone: 'WEST_WING', x: -36, z: 14, orientation: 'EAST' });
    this._addBlock(-36, H / 2, 4.0, 1, H, 17.8, this.materials.wall);
    this._addBarricadedWindow({ id: 'win_power_1', zone: 'POWER_ROOM', x: -36, z: -6, orientation: 'EAST' });
    this._addBlock(-36, H / 2, -13.0, 1, H, 11.8, this.materials.wall);
    this._addBarricadedWindow({ id: 'win_power_2', zone: 'POWER_ROOM', x: -36, z: -20, orientation: 'EAST' });
    this._addBlock(-36, H / 2, -28.55, 1, H, 14.9, this.materials.wall);

    // 3. Parede Leste (X = +36): 2 janelas no Beco (z = 26, 14) + 1 no Teatro Leste (z = -12)
    this._addBlock(36, H / 2, 31.55, 1, H, 8.9, this.materials.wall);
    this._addBarricadedWindow({ id: 'win_alley_1', zone: 'ALLEY', x: 36, z: 26, orientation: 'WEST' });
    this._addBlock(36, H / 2, 20.0, 1, H, 9.8, this.materials.wall);
    this._addBarricadedWindow({ id: 'win_alley_2', zone: 'ALLEY', x: 36, z: 14, orientation: 'WEST' });
    this._addBlock(36, H / 2, 1.0, 1, H, 23.8, this.materials.wall);
    this._addBarricadedWindow({ id: 'win_theatre_e', zone: 'THEATRE', x: 36, z: -12, orientation: 'WEST' });
    this._addBlock(36, H / 2, -24.55, 1, H, 22.9, this.materials.wall);

    // 4. Parede Norte (Z = -36): 2 janelas nos bastidores do Palco (x = -10 e x = +10)
    this._addBlock(-23.55, H / 2, -36, 24.9, H, 1, this.materials.wall);
    this._addBarricadedWindow({ id: 'win_stage_w', zone: 'THEATRE', x: -10, z: -36, orientation: 'SOUTH' });
    this._addBlock(0, H / 2, -36, 17.8, H, 1, this.materials.wall);
    this._addBarricadedWindow({ id: 'win_stage_e', zone: 'THEATRE', x: 10, z: -36, orientation: 'SOUTH' });
    this._addBlock(23.55, H / 2, -36, 24.9, H, 1, this.materials.wall);

    // ====================================================
    // SETOR 1: SAGUÃO INICIAL (LOBBY)
    // ====================================================
    // Pilares centrais decorativos com corredores largos nas laterais
    this._addBlock(-6.5, H / 2, 24, 1.4, H, 1.4, this.materials.trim);
    this._addBlock(6.5, H / 2, 24, 1.4, H, 1.4, this.materials.trim);

    // Divisória Oeste (x = -14) com Portão 1 (z = 25) e Portão 3 (z = 11)
    this._addBlock(-14, H / 2, 31.625, 0.8, H, 8.75, this.materials.wall);
    this._addBlock(-14, 3.85, 25, 0.8, 1.1, 4.5, this.materials.trim, false);
    this._addBlock(-14, H / 2, 18.0, 0.8, H, 9.5, this.materials.wall);
    this._addBlock(-14, 3.85, 11, 0.8, 1.1, 4.5, this.materials.trim, false);
    this._addBlock(-14, H / 2, 7.175, 0.8, H, 3.15, this.materials.wall);

    // Divisória Leste (x = +14) com Portão 2 (z = 25) e Portão 4 (z = 11)
    this._addBlock(14, H / 2, 31.625, 0.8, H, 8.75, this.materials.wall);
    this._addBlock(14, 3.85, 25, 0.8, 1.1, 4.5, this.materials.trim, false);
    this._addBlock(14, H / 2, 18.0, 0.8, H, 9.5, this.materials.wall);
    this._addBlock(14, 3.85, 11, 0.8, 1.1, 4.5, this.materials.trim, false);
    this._addBlock(14, H / 2, 7.175, 0.8, H, 3.15, this.materials.wall);

    // Divisória Norte do Saguão (z = 16) com Portão Central para o Hall Superior
    this._addBlock(-8.5, H / 2, 16, 11.0, H, 0.8, this.materials.wall);
    this._addBlock(8.5, H / 2, 16, 11.0, H, 0.8, this.materials.wall);
    this._addBlock(0, 3.85, 16, 6.0, 1.1, 0.8, this.materials.trim, false);

    // Wall Buy inicial: Olympia (500 pts)
    this._addWallBuy({
      weaponId: 'olympia',
      weaponName: 'OLYMPIA',
      cost: 500,
      ammoCost: 250,
      x: 13.55,
      y: 1.55,
      z: 31,
      rotY: -Math.PI / 2,
    });

    // PORTÕES DO SAGUÃO INICIAL (Baratos: 500 / 750 pts)
    this._addBuyableDoor({
      id: 'door_lobby_west',
      label: 'Abrir Ala Oeste',
      cost: 500,
      x: -14,
      z: 25,
      width: 0.45,
      depth: 4.5,
      unlocksZones: ['WEST_WING'],
    });

    this._addBuyableDoor({
      id: 'door_lobby_east',
      label: 'Abrir Beco Lateral',
      cost: 500,
      x: 14,
      z: 25,
      width: 0.45,
      depth: 4.5,
      unlocksZones: ['ALLEY'],
    });

    this._addBuyableDoor({
      id: 'door_lobby_foyer',
      label: 'Abrir Hall Superior',
      cost: 750,
      x: 0,
      z: 16,
      width: 6.0,
      depth: 0.45,
      unlocksZones: ['FOYER'],
    });

    // ====================================================
    // SETOR 2: ALA OESTE / CAMARINS (WEST_WING)
    // ====================================================
    this._addBlock(-25, 0.75, 22, 2.4, 1.5, 2.4, this.materials.crate);
    this._addBlock(-21, 0.60, 12, 2.0, 1.2, 2.0, this.materials.crate);

    // Parede Norte da Ala Oeste (z = 6) para a Sala de Energia
    this._addBlock(-31.75, H / 2, 6, 8.5, H, 0.8, this.materials.wall);
    this._addBlock(-18.25, H / 2, 6, 8.5, H, 0.8, this.materials.wall);
    this._addBlock(-25, 3.85, 6, 5.0, 1.1, 0.8, this.materials.trim, false);

    // Wall Buy: MP5 SD (1000 pts)
    this._addWallBuy({
      weaponId: 'mp5',
      weaponName: 'MP5 SD',
      cost: 1000,
      ammoCost: 500,
      x: -14.45,
      y: 1.55,
      z: 19,
      rotY: -Math.PI / 2,
    });

    this._addBuyableDoor({
      id: 'door_foyer_west',
      label: 'Abrir Hall Superior',
      cost: 750,
      x: -14,
      z: 11,
      width: 0.45,
      depth: 4.5,
      unlocksZones: ['FOYER'],
    });

    this._addBuyableDoor({
      id: 'door_west_power',
      label: 'Abrir Sala de Energia',
      cost: 750,
      x: -25,
      z: 6,
      width: 5.0,
      depth: 0.45,
      unlocksZones: ['POWER_ROOM'],
    });

    // ====================================================
    // SETOR 3: BECO LATERAL (ALLEY)
    // ====================================================
    this._addBlock(23, 0.75, 28, 2.4, 1.5, 2.2, this.materials.crate);
    this._addBlock(27, 0.65, 14, 2.2, 1.3, 2.2, this.materials.crate);

    // Parede Norte do Beco (z = 6) para o Teatro
    this._addBlock(18.25, H / 2, 6, 8.5, H, 0.8, this.materials.wall);
    this._addBlock(31.75, H / 2, 6, 8.5, H, 0.8, this.materials.wall);
    this._addBlock(25, 3.85, 6, 5.0, 1.1, 0.8, this.materials.trim, false);

    // Wall Buy: XM4 (1500 pts)
    this._addWallBuy({
      weaponId: 'xm4',
      weaponName: 'XM4',
      cost: 1500,
      ammoCost: 750,
      x: 14.45,
      y: 1.55,
      z: 19,
      rotY: Math.PI / 2,
    });

    this._addBuyableDoor({
      id: 'door_foyer_east',
      label: 'Abrir Hall Superior',
      cost: 750,
      x: 14,
      z: 11,
      width: 0.45,
      depth: 4.5,
      unlocksZones: ['FOYER'],
    });

    this._addBuyableDoor({
      id: 'door_alley_theatre',
      label: 'Abrir Entrada Lateral do Teatro',
      cost: 750,
      x: 25,
      z: 6,
      width: 5.0,
      depth: 0.45,
      unlocksZones: ['THEATRE'],
    });

    // ====================================================
    // SETOR 4: HALL SUPERIOR (FOYER -> Portas Duplas do Teatro)
    // ====================================================
    this._addBlock(-9.8, H / 2, 2, 13.2, H, 0.8, this.materials.wall);
    this._addBlock(8.8, H / 2, 2, 11.2, H, 0.8, this.materials.wall);
    this._addBlock(0, 3.85, 2, 6.4, 1.1, 0.8, this.materials.trim, false);

    this._addBuyableDoor({
      id: 'door_foyer_theatre',
      label: 'Abrir Portas do Teatro',
      cost: 1000,
      x: 0,
      z: 2,
      width: 6.4,
      depth: 0.45,
      unlocksZones: ['THEATRE'],
    });

    // ====================================================
    // SETOR 5: SALA DE ENERGIA (POWER_ROOM)
    // ====================================================
    // Geradores industriais
    this._addBlock(-28, 1.1, -24, 4.0, 2.2, 2.4, this.materials.trim);
    this._addBlock(-28, 1.1, -8, 3.2, 2.2, 2.2, this.materials.trim);

    // Alavanca de Energia na parede oeste
    this._buildPowerSwitch(-35.3, 1.45, -14);

    // Parede Leste da Sala de Energia (x = -16) conectando ao Teatro
    this._addBlock(-16, H / 2, -26.25, 0.8, H, 19.5, this.materials.wall);
    this._addBlock(-16, 3.85, -14, 0.8, 1.1, 5.0, this.materials.trim, false);
    this._addBlock(-16, H / 2, -4.55, 0.8, H, 13.9, this.materials.wall);

    // Wall Buy: FFAR 1 (1750 pts)
    this._addWallBuy({
      weaponId: 'ffar1',
      weaponName: 'FFAR 1',
      cost: 1750,
      ammoCost: 850,
      x: -16.45,
      y: 1.55,
      z: -24,
      rotY: -Math.PI / 2,
    });

    this._addBuyableDoor({
      id: 'door_power_theatre',
      label: 'Abrir Acesso ao Palco',
      cost: 1000,
      x: -16,
      z: -14,
      width: 0.45,
      depth: 5.0,
      unlocksZones: ['THEATRE'],
    });

    // ====================================================
    // SETOR 6: TEATRO PRINCIPAL & PALCO PACK-A-PUNCH (THEATRE)
    // ====================================================
    // Colunas estruturais da plateia com corredores amplos de 6m+ para treinar hordas
    this._addBlock(-8, H / 2, -10, 1.4, H, 1.4, this.materials.trim);
    this._addBlock(12, H / 2, -10, 1.4, H, 1.4, this.materials.trim);
    this._addBlock(24, H / 2, -16, 1.6, H, 1.6, this.materials.trim);

    // Palco elevado de madeira ao fundo do Teatro (z = -25 a -35)
    this._addBlock(2, 0.18, -30, 26, 0.36, 9.5, this.materials.stageWood, false);

    // Cortinas vermelhas clássicas nas laterais do palco
    this._addBlock(-11.2, H / 2, -26, 1.2, H, 2.2, this.materials.curtain);
    this._addBlock(15.2, H / 2, -26, 1.2, H, 2.2, this.materials.curtain);

    // Base do Pack-a-Punch no centro do Palco
    this._addBlock(0, 0.45, -30, 3.2, 0.25, 2.2, this.materials.trim, false);
    this.anchors.packAPunch.set(0, 0.58, -30);
  }

  getActiveSpawnPoints() {
    return this.spawnPoints.filter((sp) => this.unlockedZones.has(sp.zone));
  }

  /**
   * Identifica em qual dos 6 setores do mapa uma posição está
   */
  getZoneAtPosition(pos) {
    if (pos.x < -16 && pos.z < 6) return 'POWER_ROOM';
    if (pos.z < 2) return 'THEATRE';
    if (pos.x < -14) return 'WEST_WING';
    if (pos.x > 14) return 'ALLEY';
    if (pos.z < 16) return 'FOYER';
    return 'LOBBY';
  }

  /**
   * NAVEGAÇÃO INTELIGENTE DE ZUMBI (Janelas + Busca em Largura BFS pelos portões abertos)
   */
  moveZombie(zombie, playerPos, speed, dt) {
    const zp = zombie.root.position;

    // 1. Zumbi nasceu atrás de uma janela barricada:
    if (zombie.spawnWindow && !zombie.hasEnteredArena) {
      const win = zombie.spawnWindow;

      if (!zombie.isClimbingWindow) {
        const distToSill = zp.distanceTo(win.sillPos);

        if (distToSill > 0.35) {
          const dir = new THREE.Vector3().subVectors(win.sillPos, zp);
          dir.y = 0;
          dir.normalize();
          zp.addScaledVector(dir, speed * dt);
          zombie.root.rotation.y = Math.atan2(dir.x, dir.z);
          return;
        }

        if (win.plankCount > 0) {
          win.breakProgress += dt;
          if (win.breakProgress >= 1.15) {
            win.breakProgress = 0;
            this.damageWindowPlank(win);
          }
          return;
        }

        zombie.isClimbingWindow = true;
        zombie.climbProgress = 0;
      }

      zombie.climbProgress += dt * 1.4;
      const t = Math.min(1, zombie.climbProgress);
      zp.lerpVectors(win.sillPos, win.insidePos, t);
      zp.y = Math.sin(t * Math.PI) * 0.85;

      if (t >= 1) {
        zp.y = 0;
        zombie.hasEnteredArena = true;
        zombie.isClimbingWindow = false;
      }
      return;
    }

    // 2. Zumbi dentro da arena: encontra o portão aberto mais próximo rumo ao jogador via BFS
    const zombieZone = this.getZoneAtPosition(zp);
    const playerZone = this.getZoneAtPosition(playerPos);
    let targetPos = playerPos;

    if (zombieZone !== playerZone) {
      const waypoint = this._findNextOpenPortal(zombieZone, playerZone);
      if (waypoint) {
        targetPos = waypoint;
      }
    }

    const moveDir = new THREE.Vector3().subVectors(targetPos, zp);
    moveDir.y = 0;
    if (moveDir.lengthSq() > 0.001) {
      moveDir.normalize();
      zp.addScaledVector(moveDir, speed * dt);
      zombie.root.rotation.y = Math.atan2(moveDir.x, moveDir.z);
    }

    // 3. Colisão rígida multi-passagem contra paredes, caixas e portões fechados
    this.resolveCollisions(zp, 0.42);
  }

  /**
   * Busca em largura (BFS) para guiar zumbis por múltiplos setores abertos
   */
  _findNextOpenPortal(startZone, goalZone) {
    if (startZone === goalZone) return null;

    const queue = [{ zone: startZone, firstPoint: null }];
    const visited = new Set([startZone]);

    while (queue.length > 0) {
      const current = queue.shift();
      const neighbors = this.zoneGraph[current.zone] || [];

      for (const edge of neighbors) {
        if (visited.has(edge.to)) continue;
        if (!this._isDoorOpen(edge.doorId)) continue;

        const nextFirstPoint = current.firstPoint || edge.point;
        if (edge.to === goalZone) {
          return nextFirstPoint;
        }

        visited.add(edge.to);
        queue.push({ zone: edge.to, firstPoint: nextFirstPoint });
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
    if (now - this.lastRepairTime < 550) return false;

    this.lastRepairTime = now;
    win.planks[win.plankCount].visible = true;
    win.plankCount++;
    if (onEarnPoints) onEarnPoints(10);
    this._playWoodHammerSound();
    return true;
  }

  activatePower() {
    if (this.powerOn) return false;
    this.powerOn = true;
    if (this.powerSwitchLever) this.powerSwitchLever.rotation.z = 0.55;
    if (this.powerIndicatorMat) this.powerIndicatorMat.color.setHex(0x22ee55);
    if (this.stageLight) this.stageLight.intensity = 2.8;
    this._playDoorOpenSound();
    return true;
  }

  /**
   * Retorna prompt de interação para Portões, Energia, Janelas e Wall Buys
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

    if (!this.powerOn && playerPos.distanceTo(this.anchors.powerSwitch) <= maxDist) {
      return {
        type: 'POWER',
        target: null,
        text: 'Pressione [F] para Ligar a Energia Principal',
      };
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
    for (const z of door.unlocksZones) {
      this.unlockedZones.add(z);
    }

    const idx = this.colliders.indexOf(door.collider);
    if (idx !== -1) this.colliders.splice(idx, 1);

    this._playDoorOpenSound();
    return true;
  }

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
        door.mesh.position.y = door.openingProgress * 3.5;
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
