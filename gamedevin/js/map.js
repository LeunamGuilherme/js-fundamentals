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
 * Textura de listras de alerta (amarelo/preto) para barreiras compráveis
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
 * GERENCIADOR DE MAPA, PORTAS COMPRÁVEIS, SPAWNS POR ZONA E COLISÕES LEVES
 */
export class ZombiesMapManager {
  constructor(scene) {
    this.scene = scene;
    this.mapGroup = new THREE.Group();
    this.mapGroup.name = 'ZombiesArena';
    this.scene.add(this.mapGroup);

    // Geometria única compartilhada por todo o cenário (economia máxima de memória)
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
      trim: new THREE.MeshStandardMaterial({
        color: 0x222529,
        roughness: 0.5,
        metalness: 0.6,
      }),
      crate: new THREE.MeshStandardMaterial({
        color: 0x5c432c,
        roughness: 0.85,
      }),
      doorBarrier: new THREE.MeshStandardMaterial({
        map: createHazardDoorTexture(),
        roughness: 0.45,
        metalness: 0.4,
      }),
      doorBars: new THREE.MeshStandardMaterial({
        color: 0x1b1d20,
        roughness: 0.35,
        metalness: 0.8,
      }),
    };

    this.colliders = [];
    this.doors = [];
    this.wallBuys = [];
    this.spawnPoints = [];
    this.unlockedZones = new Set(['START']);

    // Âncoras prontas para jogador, Mystery Box e Pack-a-Punch
    this.anchors = {
      playerSpawn: new THREE.Vector3(0, 1.7, 14),
      mysteryBox: new THREE.Vector3(14, 0, -2),
      packAPunch: new THREE.Vector3(0, 0.3, -18),
    };

    this._buildArena();
  }

  _addBlock(x, y, z, w, h, d, material, hasCollision = true, colliderId = null) {
    const mesh = new THREE.Mesh(this.unitBox, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    this.mapGroup.add(mesh);

    if (hasCollision) {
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
      minX: x - Math.max(width, 0.6) * 0.5,
      maxX: x + Math.max(width, 0.6) * 0.5,
      minZ: z - Math.max(depth, 0.6) * 0.5,
      maxZ: z + Math.max(depth, 0.6) * 0.5,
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

    // Chão e muros externos (44x44)
    this._addBlock(0, -0.1, 0, 44, 0.2, 44, this.materials.floor, false);
    this._addBlock(0, H / 2, 22, 44, H, 1, this.materials.wall);
    this._addBlock(0, H / 2, -22, 44, H, 1, this.materials.wall);
    this._addBlock(-22, H / 2, 0, 1, H, 44, this.materials.wall);
    this._addBlock(22, H / 2, 0, 1, H, 44, this.materials.wall);

    // ====================================================
    // SETOR 1: SALA INICIAL (START)
    // ====================================================
    this._addBlock(-5.5, H / 2, 8, 5, H, 0.8, this.materials.wall);
    this._addBlock(5.5, H / 2, 8, 5, H, 0.8, this.materials.wall);
    this._addBlock(0, 3.7, 8, 6, 1.0, 0.8, this.materials.trim);

    this._addBlock(-8, H / 2, 18.5, 0.8, H, 6, this.materials.wall);
    this._addBlock(-8, H / 2, 9.5, 0.8, H, 3, this.materials.wall);
    this._addBlock(-8, 3.7, 13.25, 0.8, 1.0, 4.5, this.materials.trim);

    this._addBlock(8, H / 2, 15, 0.8, H, 14, this.materials.wall);

    // Wall Buy inicial: Olympia (500 pts)
    this._addWallBuy({
      weaponId: 'olympia',
      weaponName: 'OLYMPIA',
      cost: 500,
      ammoCost: 250,
      x: 7.55,
      y: 1.55,
      z: 14,
      rotY: -Math.PI / 2,
    });

    this.spawnPoints.push(
      { zone: 'START', pos: new THREE.Vector3(-5.5, 0, 19.5) },
      { zone: 'START', pos: new THREE.Vector3(5.5, 0, 19.5) },
      { zone: 'START', pos: new THREE.Vector3(5.5, 0, 10.5) }
    );

    // PORTA 1: Sala Inicial -> Ala Oeste (750 pts)
    this._addBuyableDoor({
      id: 'door_west',
      label: 'Abrir Ala Oeste',
      cost: 750,
      x: -8,
      z: 13.25,
      width: 0.45,
      depth: 4.5,
      unlocksZone: 'WEST',
    });

    // PORTA 2: Sala Inicial -> Pátio Central (1000 pts)
    this._addBuyableDoor({
      id: 'door_courtyard',
      label: 'Abrir Pátio Central',
      cost: 1000,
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
    this._addBlock(-18.5, H / 2, -10, 6, H, 0.8, this.materials.wall);
    this._addBlock(-9.5, H / 2, -10, 3, H, 0.8, this.materials.wall);
    this._addBlock(-13.25, 3.7, -10, 4.5, 1.0, 0.8, this.materials.trim);

    this._addBlock(-15, 0.75, 6, 2.2, 1.5, 2.2, this.materials.crate);
    this._addBlock(-13.5, 0.55, -2, 1.8, 1.1, 1.8, this.materials.crate);

    // Wall Buy: MP5 (1000 pts)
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

    this.spawnPoints.push(
      { zone: 'WEST', pos: new THREE.Vector3(-19, 0, 18) },
      { zone: 'WEST', pos: new THREE.Vector3(-19, 0, 2) },
      { zone: 'WEST', pos: new THREE.Vector3(-19, 0, -7) }
    );

    // PORTA 3: Ala Oeste -> Câmara Pack-a-Punch (1250 pts)
    this._addBuyableDoor({
      id: 'door_pap_west',
      label: 'Abrir Câmara de Energia',
      cost: 1250,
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
    this._addBlock(14, H / 2, 3, 2.0, 1.4, 2.0, this.materials.crate);

    this._addBlock(-1.5, H / 2, -10, 13, H, 0.8, this.materials.wall);
    this._addBlock(16.5, H / 2, -10, 10, H, 0.8, this.materials.wall);
    this._addBlock(8.25, 3.7, -10, 6.5, 1.0, 0.8, this.materials.trim);

    // Wall Buy: XM4 (1500 pts)
    this._addWallBuy({
      weaponId: 'xm4',
      weaponName: 'XM4',
      cost: 1500,
      ammoCost: 750,
      x: 21.45,
      y: 1.55,
      z: -2,
      rotY: -Math.PI / 2,
    });

    this.spawnPoints.push(
      { zone: 'COURTYARD', pos: new THREE.Vector3(19, 0, 5) },
      { zone: 'COURTYARD', pos: new THREE.Vector3(19, 0, -7) },
      { zone: 'COURTYARD', pos: new THREE.Vector3(-5, 0, -7) }
    );

    // PORTA 4: Pátio -> Câmara Pack-a-Punch (1500 pts)
    this._addBuyableDoor({
      id: 'door_pap_east',
      label: 'Abrir Câmara Pack-a-Punch',
      cost: 1500,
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

    this.spawnPoints.push(
      { zone: 'PAP_ROOM', pos: new THREE.Vector3(-18, 0, -19) },
      { zone: 'PAP_ROOM', pos: new THREE.Vector3(18, 0, -19) }
    );
  }

  getActiveSpawnPoints() {
    return this.spawnPoints
      .filter((sp) => this.unlockedZones.has(sp.zone))
      .map((sp) => sp.pos);
  }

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

    const idx = this.colliders.indexOf(door.collider);
    if (idx !== -1) this.colliders.splice(idx, 1);

    this._playDoorOpenSound();
    return true;
  }

  resolveCollisions(position, radius = 0.45) {
    for (let i = 0; i < this.colliders.length; i++) {
      const box = this.colliders[i];

      const closestX = THREE.MathUtils.clamp(position.x, box.minX, box.maxX);
      const closestZ = THREE.MathUtils.clamp(position.z, box.minZ, box.maxZ);

      const dx = position.x - closestX;
      const dz = position.z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq) || 0.0001;
        const overlap = radius - dist;
        position.x += (dx / dist) * overlap;
        position.z += (dz / dist) * overlap;
      }
    }
  }

  update(dt) {
    for (const door of this.doors) {
      if (door.isOpen && door.openingProgress < 1) {
        door.openingProgress = Math.min(1, door.openingProgress + dt * 1.8);
        door.mesh.position.y = door.openingProgress * 3.4;
        if (door.openingProgress >= 1) {
          door.mesh.visible = false;
        }
      }
    }
  }

  _playDoorOpenSound() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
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
}
