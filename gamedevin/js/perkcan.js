import * as THREE from 'three';
import { createRealisticSkinTexture, createTacticalSleeveTexture, createCurvedFingerTube, createSleevedForearm } from './viewmodel.js';

// Lata de perk + punho de luva segurando (bebida estilo Cold War)
export function createPerkCan(colorHex = '#4dd0e1', name = 'PERK') {
  const group = new THREE.Group();
  group.scale.setScalar(1.18);

  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = colorHex; x.fillRect(0, 0, 128, 64);
  x.fillStyle = 'rgba(255,255,255,0.16)'; x.fillRect(0, 0, 128, 10);
  x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(0, 22, 128, 22);
  x.font = 'bold 12px Arial';
  x.textAlign = 'center';
  x.fillStyle = '#fff';
  x.shadowColor = '#000'; x.shadowBlur = 4;
  x.fillText(String(name).toUpperCase(), 64, 37);
  const tex = new THREE.CanvasTexture(c);

  const bodyMat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.42, metalness: 0.5 });
  const alumMat = new THREE.MeshStandardMaterial({ color: 0xd4d8de, emissive: 0x9aa0a8, emissiveIntensity: 0.25, roughness: 0.3, metalness: 0.85 });
  const darkAlum = new THREE.MeshStandardMaterial({ color: 0x777d84, roughness: 0.4, metalness: 0.8 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.062, 20, 1, true), bodyMat);
  group.add(body);

  const topCone = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.0235, 0.008, 20), alumMat);
  topCone.position.y = 0.035;
  group.add(topCone);

  const topDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.002, 20), darkAlum);
  topDisc.position.y = 0.039;
  group.add(topDisc);

  const tab = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.002, 0.012), alumMat);
  tab.position.set(0, 0.0405, -0.004);
  group.add(tab);

  const bottom = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.02, 0.006, 20), darkAlum);
  bottom.position.y = -0.034;
  group.add(bottom);

  const skinMat = new THREE.MeshStandardMaterial({ map: createRealisticSkinTexture(), roughness: 0.68, metalness: 0.03 });
  const fist = new THREE.Group();

  const palm = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.04, 6, 10), skinMat);
  palm.rotation.set(Math.PI / 2 - 0.15, 0, -0.35);
  palm.scale.set(1.4, 1, 0.75);
  palm.position.set(0.024, -0.016, 0.012);
  fist.add(palm);

  const thenar = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.018, 6, 10), skinMat);
  thenar.rotation.set(Math.PI / 2 - 0.4, 0, -0.5);
  thenar.scale.set(1.25, 1, 0.8);
  thenar.position.set(0.016, -0.028, 0.018);
  fist.add(thenar);

  for (let i = 0; i < 4; i++) {
    const y = 0.022 - i * 0.0122;
    const reach = 1 - i * 0.14;
    fist.add(createCurvedFingerTube([
      new THREE.Vector3(0.027, y, 0.009),
      new THREE.Vector3(0.013, y - 0.001, 0.026),
      new THREE.Vector3(-0.006 * reach, y - 0.002, 0.028),
      new THREE.Vector3(-0.019 * reach - 0.004, y - 0.003, 0.019 * reach + 0.002),
      new THREE.Vector3(-0.025 * reach, y - 0.004, 0.004),
    ], 0.0053 - i * 0.0003, skinMat));
  }

  fist.add(createCurvedFingerTube([
    new THREE.Vector3(0.014, -0.038, 0.014),
    new THREE.Vector3(0.024, -0.027, 0.02),
    new THREE.Vector3(0.02, -0.014, 0.026),
    new THREE.Vector3(0.007, -0.007, 0.027),
  ], 0.0066, skinMat));

  const sleeveMat = new THREE.MeshStandardMaterial({ map: createTacticalSleeveTexture(), roughness: 0.85 });
  const forearm = createSleevedForearm(skinMat, sleeveMat);
  forearm.position.set(0.028, -0.06, 0.0);
  forearm.rotation.set(0.55, 0, -0.6);
  fist.add(forearm);

  group.add(fist);
  return group;
}
