import * as THREE from 'three';
import { BLOOM_FOOTPRINT } from '@/lib/ar-rules';

export type IngidaBloom = {
  group: THREE.Group;
  update: (elapsed: number, now: number) => void;
  dispose: () => void;
};

const CARD_WIDTH = 16;
const CARD_HEIGHT = CARD_WIDTH * 1076 / 1708;
const clamp = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (value: number) => {
  const x = clamp(value);
  return x * x * (3 - 2 * x);
};
const back = (value: number) => {
  const x = clamp(value) - 1;
  return 1 + x * x * (2.4 * x + 1.4);
};

type Flower = { x: number; z: number; r: number; h: number; t: number; s: number; tx: number; tz: number };
type Particle = [number, number, number, number, number];

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('The INGIDA card artwork could not be loaded.'));
    image.src = src;
  });
}

/** The supplied INGIDA in Bloom scene, adapted to grow out of a MindAR image anchor. */
export async function createIngidaBloom(artworkUrl: string): Promise<IngidaBloom> {
  const card = await loadImage(artworkUrl);
  const group = new THREE.Group();
  group.name = 'INGIDA in Bloom';
  group.rotation.x = Math.PI / 2;
  group.scale.setScalar(BLOOM_FOOTPRINT / CARD_WIDTH);
  group.position.z = 0.002;
  group.visible = false;

  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  const meshes: THREE.InstancedMesh[] = [];
  let seed = 11;
  const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = seed * 16807 % 2147483647) / 2147483647);

  const hemisphere = new THREE.HemisphereLight(0xfffef9, 0x76552d, 1.45);
  const sun = new THREE.DirectionalLight(0xfff3de, 2.8);
  sun.position.set(-7, 11, 7);
  const fill = new THREE.DirectionalLight(0xe8edff, 0.9);
  fill.position.set(6, 5, -5);
  const rim = new THREE.DirectionalLight(0xffd77a, 1.25);
  rim.position.set(0, 7, -9);
  group.add(hemisphere, sun, fill, rim);

  const inkCanvas = document.createElement('canvas');
  inkCanvas.width = 320;
  inkCanvas.height = 206;
  const inkContext = inkCanvas.getContext('2d');
  if (!inkContext) throw new Error('The flower scene could not prepare the card artwork.');
  inkContext.drawImage(card, 0, 0, 320, 206);
  const inkPixels = inkContext.getImageData(0, 0, 320, 206).data;
  const ink = (px: number, pz: number) => {
    const i = Math.round((px * BLOOM_FOOTPRINT / CARD_WIDTH + 0.5) * 319);
    const j = Math.round((pz * BLOOM_FOOTPRINT / CARD_HEIGHT + 0.5) * 205);
    return i >= 0 && i < 320 && j >= 0 && j < 206 && (inkPixels[(j * 320 + i) * 4 + 1] ?? 255) < 225;
  };
  const free = (px: number, pz: number, r: number) => {
    if (Math.abs(px) < 3.2 + r * 0.35 && Math.abs(pz) < 0.7 + r * 0.25) return false;
    for (let k = 0; k <= r + 0.12; k += 0.1) {
      for (let a = 0; a < 6.28; a += 0.35) {
        if (ink(px + Math.cos(a) * k, pz + Math.sin(a) * k)) return false;
      }
    }
    return true;
  };

  const flowers: Flower[] = [];
  function layer(n: number, a: number, b: number, t0: number, span: number, lift: number, gap: number) {
    let placed = 0;
    for (let k = 0; k < n * 40 && placed < n; k++) {
      const px = rnd(-CARD_WIDTH / 2, CARD_WIDTH / 2);
      const pz = rnd(-CARD_HEIGHT / 2, CARD_HEIGHT / 2);
      const r = rnd(a, b);
      const edgeX = CARD_WIDTH / 2 - r * 1.5 - 0.15;
      const edgeZ = CARD_HEIGHT / 2 - r * 1.25 - 0.15;
      if (Math.abs(px) > edgeX || Math.abs(pz) > edgeZ ||
        !free(px, pz, r * 0.8) ||
        flowers.some(flower => flower.r >= a && Math.hypot(flower.x - px, flower.z - pz) < (flower.r + r) * gap)) continue;
      flowers.push({
        x: px,
        z: pz,
        r,
        h: lift + rnd(0, lift * 0.7),
        t: t0 + Math.hypot(px / CARD_WIDTH, pz / CARD_HEIGHT) * 1.6 * span + rnd(0, 0.3),
        s: rnd(0, 6.3),
        tx: rnd(-0.28, 0.28),
        tz: rnd(-0.28, 0.28),
      });
      placed++;
    }
  }
  // Tall hero blooms create real parallax above the card, like the reference model.
  layer(5, 1.75, 2.15, 1.2, 1.4, 5.4, 0.86);
  layer(18, 0.95, 1.4, 1, 1.8, 2.6, 0.8);
  layer(42, 0.55, 0.9, 0.7, 1.8, 1.25, 0.72);
  layer(60, 0.26, 0.45, 0.4, 1.8, 0.45, 0.74);

  const petalCanvas = document.createElement('canvas');
  petalCanvas.width = 256;
  petalCanvas.height = 512;
  const context = petalCanvas.getContext('2d');
  if (!context) throw new Error('The flower texture could not be created.');
  const gradient = context.createLinearGradient(0, 512, 0, 0);
  gradient.addColorStop(0, '#a87618');
  gradient.addColorStop(0.25, '#d9a82e');
  gradient.addColorStop(0.55, '#efc94c');
  gradient.addColorStop(1, '#f6da7a');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 512);
  const vein = (x0: number, x1: number, x2: number, y2: number, color: string, width: number) => {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.beginPath();
    context.moveTo(x0, 512);
    context.bezierCurveTo(x1, 340, x1, 180, x2, y2);
    context.stroke();
  };
  for (let i = 0; i < 38; i++) {
    const x = rnd(0, 256);
    const a = 128 + (x - 128) * 0.1;
    const b = 128 + (x - 128) * rnd(0.6, 0.95);
    const y = rnd(0, 110);
    const width = rnd(1, 3.5);
    vein(a, x, b, y, 'rgba(125,76,8,.3)', width);
    vein(a + width, x + width + 1, b + width, y, 'rgba(255,240,180,.34)', width * 0.8);
  }
  vein(128, 128, 128, 40, 'rgba(130,80,8,.4)', 13);
  vein(137, 137, 132, 45, 'rgba(255,240,170,.75)', 5);
  vein(128, 128, 128, 30, 'rgba(120,70,5,.55)', 2.5);
  for (let i = 0; i < 9000; i++) {
    context.fillStyle = i % 2 ? 'rgba(110,70,10,.11)' : 'rgba(255,248,215,.15)';
    context.fillRect(rnd(0, 256), rnd(0, 512), rnd(1, 2.6), rnd(1, 4));
  }
  for (let i = 0; i < 110; i++) {
    const y = rnd(150, 390);
    context.fillStyle = `rgba(92,34,12,${rnd(0.5, 0.85)})`;
    context.beginPath();
    context.ellipse(128 + rnd(-60, 60) * rnd(0.3, 1), y, rnd(1, 2.6), rnd(1.5, 4), 0, 0, 6.3);
    context.fill();
  }

  const makeTexture = (color = false) => {
    const texture = new THREE.CanvasTexture(petalCanvas);
    if (color) texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    textures.add(texture);
    return texture;
  };
  const petalGeometry = new THREE.PlaneGeometry(1, 1, 8, 18);
  const positions = petalGeometry.attributes['position'];
  if (positions) {
    for (let i = 0; i < positions.count; i++) {
      const u = positions.getX(i) * 2;
      const v = positions.getY(i) + 0.5;
      const width = 0.62 * Math.pow(Math.sin(Math.PI * (v * 0.88 + 0.06)), 0.65) * (0.32 + 0.68 * v) * (v > 0.99 ? 0.45 : 1);
      positions.setXYZ(i,
        u * width * 0.5,
        0.44 * v * v - 0.2 * Math.pow(v, 5) + 0.17 * u * u * v + 0.025 * Math.sin(v * 11 + u * 3) * u * u - 0.035 * Math.exp(-u * u * 9),
        v - 0.055 * Math.sin(Math.PI * v) * (1 - u * u),
      );
    }
    petalGeometry.computeVertexNormals();
  }
  geometries.add(petalGeometry);

  const instanced = (geometry: THREE.BufferGeometry, material: THREE.Material, count: number) => {
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.frustumCulled = false;
    group.add(mesh);
    geometries.add(geometry);
    materials.add(material);
    meshes.push(mesh);
    return mesh;
  };
  const count = flowers.length;
  // Soft contact shadows locate the stems on the printed card without an opaque card plane.
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = shadowCanvas.height = 64;
  const shadowContext = shadowCanvas.getContext('2d');
  if (shadowContext) {
    const gradient = shadowContext.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(42,31,12,0.34)');
    gradient.addColorStop(1, 'rgba(42,31,12,0)');
    shadowContext.fillStyle = gradient;
    shadowContext.fillRect(0, 0, 64, 64);
  }
  const shadowTexture = new THREE.CanvasTexture(shadowCanvas);
  textures.add(shadowTexture);
  const shadows = instanced(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false, side: THREE.DoubleSide }), count);
  const petalMaterial = new THREE.MeshStandardMaterial({
    map: makeTexture(true),
    bumpMap: makeTexture(),
    bumpScale: 0.032,
    roughness: 0.68,
    metalness: 0,
    side: THREE.DoubleSide,
    emissive: 0x140c02,
  });
  const petals = instanced(petalGeometry, petalMaterial, count * 24);
  const heart = instanced(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshStandardMaterial({ color: 0xc96a00, emissive: 0x1a0800, roughness: 0.82 }), count);
  const dots = instanced(new THREE.SphereGeometry(1, 5, 4), new THREE.MeshLambertMaterial({ color: 0xffc400, emissive: 0x3a2500 }), count * 30);
  const stemGeometry = new THREE.CylinderGeometry(0.72, 1, 1, 8);
  stemGeometry.translate(0, 0.5, 0);
  const stems = instanced(stemGeometry, new THREE.MeshLambertMaterial({ color: 0x55762a }), count);
  const leaves = instanced(petalGeometry, new THREE.MeshStandardMaterial({ color: 0x3f6b22, roughness: 0.82, side: THREE.DoubleSide }), count * 4);
  const filaments = instanced(stemGeometry, new THREE.MeshLambertMaterial({ color: 0xd98200 }), count * 6);
  const anthers = instanced(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshLambertMaterial({ color: 0x5a2400, emissive: 0x100500 }), count * 6);
  const airborne = instanced(petalGeometry, petalMaterial, 90);
  const particles: Particle[] = [];
  for (let i = 0; i < 90; i++) {
    airborne.setColorAt(i, new THREE.Color(1, 1, 1));
    particles.push([rnd(-5.8, 5.8), rnd(0, 1), rnd(-2.8, 2.8), rnd(0.16, 0.3), rnd(0, 6.3)]);
  }
  const tones = ['#ffffff', '#fff0c8', '#ffe2a0', '#fffae0', '#f7cf8a'];
  flowers.forEach((flower, i) => {
    for (let j = 0; j < 24; j++) {
      const tone = i % 11 === 5 && flower.r < 0.8 ? '#cfd96a' : tones[i % 5]!;
      const shade = ['#ffffff', '#fff0cc', '#ffdc98'][j >> 3]!;
      petals.setColorAt(i * 24 + j, new THREE.Color(tone).multiply(new THREE.Color(shade)));
    }
  });
  const falling = instanced(petalGeometry, petalMaterial, 16);
  const fallingParticles: Particle[] = [];
  for (let k = 0; fallingParticles.length < 16 && k < 3000; k++) {
    const x = rnd(-6.8, 6.8);
    const z = rnd(-4.2, 4.2);
    if (free(x, z, 0.45)) fallingParticles.push([x, z, rnd(0, 6.3), rnd(4.5, 9), rnd(0.42, 0.62)]);
  }
  for (let i = 0; i < 16; i++) falling.setColorAt(i, new THREE.Color(1, 1, 1));

  const object = new THREE.Object3D();
  const head = new THREE.Object3D();
  const matrix = new THREE.Matrix4();
  const up = new THREE.Vector3(0, 1, 0);
  const vector = new THREE.Vector3();
  object.rotation.order = 'YXZ';
  head.rotation.order = 'YXZ';
  const put = (mesh: THREE.InstancedMesh, index: number, sx: number, sy: number, sz: number) => {
    object.scale.set(Math.max(sx, 0.0001), Math.max(sy, 0.0001), Math.max(sz, 0.0001));
    object.updateMatrix();
    mesh.setMatrixAt(index, object.matrix);
  };

  const update = (t: number, now: number) => {
    flowers.forEach((flower, i) => {
      const a = t - flower.t;
      const rise = back(a / 0.9);
      const r = flower.r;
      object.position.set(flower.x, 0.015, flower.z);
      object.rotation.set(-Math.PI / 2, 0, 0);
      const shadowSize = r * smooth(a / 1.2);
      put(shadows, i, shadowSize, shadowSize, 1);
      const gust = Math.sin(flower.x * 0.55 + flower.z * 0.3 - now * 3.2);
      const pulse = Math.exp(-Math.pow(Math.hypot(flower.x, flower.z * 1.4) - (t - 7) * 5, 2) * 0.35) * (t > 7 ? 1 : 0);
      const bend = (0.035 + 0.045 * gust) * clamp(a);
      const hx = flower.x + bend * flower.h * 0.8;
      const hy = Math.max(0.05, flower.h * rise * (1 + 0.25 * pulse));
      const hz = flower.z + bend * flower.h * 0.35;
      object.position.set(flower.x, 0, flower.z);
      vector.set(hx - flower.x, hy, hz - flower.z);
      const length = vector.length();
      object.quaternion.setFromUnitVectors(up, vector.normalize());
      put(stems, i, a > 0 ? 0.025 + r * 0.025 : 0, length, a > 0 ? 0.025 + r * 0.025 : 0);
      head.position.set(hx, hy, hz);
      head.rotation.set(flower.tx + 0.14 * gust, flower.s + (1 - smooth(a / 1.6)) * 4 + pulse * 1.2, flower.tz - 0.18 * gust);
      head.updateMatrix();
      const bloom = smooth((a - 2) / 1.2);
      const phase = now * 1.7 - Math.hypot(flower.x, flower.z) * 0.75;
      for (let j = 0; j < 24; j++) {
        const ring = j >> 3;
        const k = j % 8;
        const open = back((a - 1.05 - ring * 0.3 - k * 0.03) / 1.9) * (i % 11 === 5 && r < 0.8 ? 0.1 + 0.9 * smooth((t - 7 - (i % 5) * 0.5) / 2) : 1);
        const size = ring === 2 && r < 0.6 ? 0 : r * [1, 0.72, 0.42][ring]! * back(a / 0.7) * (0.62 + 0.45 * smooth((a - 1) / 1.6));
        const end = [0.05, 0.3, 0.62][ring]! + 0.2 * Math.sin(phase - ring * 1.2) * bloom;
        object.position.set(0, ring * r * 0.05, 0);
        object.rotation.set(-(1.52 - (1.52 - end) * open) - 0.1 * pulse, k * 0.785 + ring * 0.39 + (1 - open) * 1.4, (1 - open) * 0.45);
        const jitter = Math.sin(flower.s * 7 + j * 12.9);
        const length = size * (1 + 0.11 * jitter);
        object.rotation.z += 0.14 * Math.sin(j * 5.3 + flower.s);
        object.rotation.y += 0.09 * jitter;
        put(petals, i * 24 + j, size, size * (1 + 1.2 * clamp(1 - open) + 0.25 * jitter), length);
        petals.setMatrixAt(i * 24 + j, matrix.multiplyMatrices(head.matrix, object.matrix));
      }
      const st = r < 0.8 ? 0 : 0.9 * smooth((a - 1.2) / 1) * r;
      for (let j = 0; j < 6; j++) {
        const angle = j * 1.047 + 0.5;
        const length = st * 0.46;
        const direction = 0.34 + 0.06 * Math.sin(phase);
        object.position.set(0, r * 0.1, 0);
        object.rotation.set(direction, angle, 0);
        put(filaments, i * 6 + j, st * 0.014, length, st * 0.014);
        filaments.setMatrixAt(i * 6 + j, matrix.multiplyMatrices(head.matrix, object.matrix));
        object.position.set(Math.sin(angle) * Math.sin(direction) * length, r * 0.1 + Math.cos(direction) * length, Math.cos(angle) * Math.sin(direction) * length);
        object.rotation.set(direction, angle, 0);
        put(anthers, i * 6 + j, st * 0.028, st * 0.065, st * 0.028);
        anthers.setMatrixAt(i * 6 + j, matrix.multiplyMatrices(head.matrix, object.matrix));
      }
      const center = (i % 11 === 5 && r < 0.8 ? smooth((t - 8) / 2) : smooth((a - 0.3) / 0.8)) * r;
      object.rotation.set(0, 0, 0);
      object.position.set(0, r * 0.09, 0);
      put(heart, i, center * 0.2, center * 0.12, center * 0.2);
      heart.setMatrixAt(i, matrix.multiplyMatrices(head.matrix, object.matrix));
      for (let j = 0; j < 30; j++) {
        const angle = j * 2.39996;
        const direction = r * 0.19 * Math.sqrt((j + 0.5) / 30);
        object.position.set(Math.cos(angle) * direction, r * (0.19 - direction * direction / (r * r) * 2), Math.sin(angle) * direction);
        object.rotation.set(0, 0, 0);
        put(dots, i * 30 + j, center * 0.033, center * 0.045, center * 0.033);
        dots.setMatrixAt(i * 30 + j, matrix.multiplyMatrices(head.matrix, object.matrix));
      }
      const leaf = back((a + 0.3) / 1) * r;
      for (let j = 0; j < 4; j++) {
        const k = 0.2 + j * 0.17;
        object.position.set(flower.x + (hx - flower.x) * k, hy * k * 0.8 + 0.04, flower.z + (hz - flower.z) * k);
        object.rotation.set(-0.15 + 0.1 * gust, flower.s + (j % 2) * 0.65 + (j > 1 ? 2.7 : 0), 0.12 * (j % 2 ? 1 : -1));
        put(leaves, i * 4 + j, leaf * 0.42, leaf * 0.6, leaf * 1.05);
      }
    });
    fallingParticles.forEach((particle, i) => {
      const progress = clamp((t - particle[3]) / 2.4);
      const air = (1 - progress) * (1 - progress);
      object.position.set(particle[0] + Math.sin(progress * 9 + particle[2]) * 0.6 * air, 0.04 + 6 * air, particle[1]);
      object.rotation.set(Math.sin(progress * 11 + particle[2]) * 1.4 * air, particle[2] + air * 5, Math.cos(progress * 8) * air);
      const size = progress > 0 ? particle[4] : 0;
      put(falling, i, size, size * 0.45, size);
    });
    falling.instanceMatrix.needsUpdate = true;
    particles.forEach((particle, i) => {
      const enter = clamp((t - 4) / 1.5);
      const progress = (particle[1] + now * 0.22) % 1;
      const angle = now * 0.5 + particle[4];
      object.position.set(particle[0] + Math.cos(angle) * 0.6, 0.2 + progress * 5.8, particle[2] + Math.sin(angle) * 0.6);
      object.rotation.set(now * 2 + particle[4], angle * 2, now);
      const size = particle[3] * enter * Math.sin(Math.PI * progress);
      put(airborne, i, size, size, size);
    });
    [shadows, filaments, anthers, petals, heart, dots, stems, leaves, airborne].forEach(mesh => { mesh.instanceMatrix.needsUpdate = true; });
    const lightShift = smooth((t - 6) / 3.5);
    sun.position.set(-10 + 13 * lightShift, 8.5, 7 - 2 * lightShift);
  };

  update(0, 0);
  return {
    group,
    update,
    dispose: () => {
      group.removeFromParent();
      meshes.forEach(mesh => mesh.dispose());
      geometries.forEach(geometry => geometry.dispose());
      materials.forEach(material => material.dispose());
      textures.forEach(texture => texture.dispose());
    },
  };
}
