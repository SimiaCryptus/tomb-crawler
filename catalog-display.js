/**
 * games/tomb-crawler/catalog-display.js
 * Custom 3D catalog backdrop for Tomb Crawler:
 * Torch-lit sandstone hex pillars, spinning golden coins, and rising warm embers.
 */

export function createCatalogDisplay({ THREE, group, accentColor }) {
  // Sandstone hex pillars framing left & right
  const pillarGeo = new THREE.CylinderGeometry(0.58, 0.66, 3.8, 6);
  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x8d5b34,
    emissive: 0x3b1f0b,
    emissiveIntensity: 0.35,
    roughness: 0.82,
    transparent: true,
    opacity: 0.72,
  });

  const pillarCoords = [
    [-7.8, 0.4, -5.2],
    [-5.4, 0.9, -6.8],
    [5.4, 0.9, -6.8],
    [7.8, 0.4, -5.2],
  ];
  for (const [x, y, z] of pillarCoords) {
    const p = new THREE.Mesh(pillarGeo, pillarMat);
    p.position.set(x, y, z);
    group.add(p);
  }

  // Spinning golden treasure coins / medallions
  const coinGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.08, 18);
  const coinMat = new THREE.MeshStandardMaterial({
    color: 0xffd166,
    emissive: 0xf4a261,
    emissiveIntensity: 0.65,
    metalness: 0.8,
    roughness: 0.2,
  });
  const coins = [];
  for (let i = 0; i < 14; i++) {
    const coin = new THREE.Mesh(coinGeo, coinMat);
    coin.rotation.x = Math.PI / 2;
    const x = -8.2 + (i * 1.32);
    const y = 2.0 + ((i * 1.4) % 4.4);
    const z = -4.2 - (i % 4) * 1.2;
    coin.position.set(x, y, z);
    coin.userData = { baseY: y, phase: i * 0.75, speed: 1.6 + (i % 3) * 0.4 };
    group.add(coin);
    coins.push(coin);
  }

  // Rising warm torch embers
  const emberCount = 80;
  const pos = new Float32Array(emberCount * 3);
  const speeds = new Float32Array(emberCount);
  for (let i = 0; i < emberCount; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 18;
    pos[i * 3 + 1] = Math.random() * 8 - 1;
    pos[i * 3 + 2] = -3.2 - Math.random() * 6;
    speeds[i] = 0.5 + Math.random() * 1.1;
  }
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const emberMat = new THREE.PointsMaterial({
    color: accentColor,
    size: 0.18,
    transparent: true,
    opacity: 0.85,
  });
  const embers = new THREE.Points(emberGeo, emberMat);
  group.add(embers);

  return {
    update(dt, t) {
      for (const c of coins) {
        c.rotation.z = t * c.userData.speed + c.userData.phase;
        c.position.y = c.userData.baseY + Math.sin(t * 1.8 + c.userData.phase) * 0.28;
      }
      const arr = emberGeo.attributes.position.array;
      for (let i = 0; i < emberCount; i++) {
        arr[i * 3 + 1] += speeds[i] * dt;
        arr[i * 3] += Math.sin(t * 1.6 + i) * 0.22 * dt;
        if (arr[i * 3 + 1] > 7.4) arr[i * 3 + 1] = -1.0;
      }
      emberGeo.attributes.position.needsUpdate = true;
    },
  };
}
