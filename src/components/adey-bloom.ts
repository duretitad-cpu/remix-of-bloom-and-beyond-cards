import * as THREE from 'three';
import { bloomProgress } from '@/lib/ar-rules';

export type AdeyBloom = {
  /** Outer group: place it on the card anchor or in an orbit scene. */
  group: THREE.Group;
  /** Model-space height of the bouquet, for framing an orbit camera. */
  height: number;
  /** elapsed = seconds since the bloom started. */
  update: (elapsed: number, now: number) => void;
  setBloom: (value: number) => void;
  setSpin: (radians: number) => void;
  dispose: () => void;
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };

/**
 * Procedural Adey Abeba (Bidens macroptera), ported from the "Adey Abeba in bloom" artifact.
 * Model units: stems start at y=0 and grow up to ~17; `scale` converts them to the host scene.
 */
export function createAdeyBloom({ scale = 1, upright = false }: { scale?: number; upright?: boolean } = {}): AdeyBloom {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  let seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  const group = new THREE.Group();
  group.name = 'Adey Abeba';
  group.scale.setScalar(scale);
  // On the card anchor the card plane is XY with Z toward the viewer: stand the stems along +Z.
  if (upright) group.rotation.x = Math.PI / 2;
  const spin = new THREE.Group();
  group.add(spin);
  const root = new THREE.Group();
  spin.add(root);

  function normals(c: HTMLCanvasElement) {
    const w = c.width, h = c.height;
    const src = c.getContext('2d')!.getImageData(0, 0, w, h).data;
    const o = document.createElement('canvas'); o.width = w; o.height = h;
    const g = o.getContext('2d')!; const im = g.createImageData(w, h);
    const H = (x: number, y: number) => (src[(((y + h) % h) * w + (x + w) % w) * 4 + 1] ?? 0) / 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const nx = (H(x - 1, y) - H(x + 1, y)) * 3, ny = (H(x, y + 1) - H(x, y - 1)) * 3, l = Math.hypot(nx, ny, 1), i = (y * w + x) * 4;
      im.data.set([128 + 127 * nx / l, 128 + 127 * ny / l, 128 + 127 / l, 255], i);
    }
    g.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(o); textures.add(t); return t;
  }
  function tex(base: string[], tip: string, vein: string, speck: string, n = 26) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 512;
    const g = c.getContext('2d')!;
    const l = g.createLinearGradient(0, 512, 0, 0); base.forEach((k, i) => l.addColorStop(i * 0.22, k)); l.addColorStop(1, tip);
    g.fillStyle = l; g.fillRect(0, 0, 256, 512);
    g.strokeStyle = vein;
    for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * 256; g.globalAlpha = 0.1 + rnd() * 0.3; g.lineWidth = 0.6 + rnd() * 1.6; g.beginPath(); g.moveTo(128 + (x - 128) * 0.25, 512); g.bezierCurveTo(x + rnd() * 8 - 4, 380, x + rnd() * 8 - 4, 160, 128 + (x - 128) * 0.35, 0); g.stroke(); }
    for (let i = 0; i < 5000; i++) { g.globalAlpha = rnd() * 0.13; g.fillStyle = rnd() < 0.5 ? speck : '#ffffff'; g.fillRect(rnd() * 256, rnd() * 512, 2, 2 + rnd() * 3); }
    for (let i = 0; i < 260; i++) { g.globalAlpha = 0.05 + rnd() * 0.07; g.fillStyle = rnd() < 0.5 ? speck : '#fff8e8'; g.beginPath(); g.ellipse(rnd() * 256, rnd() * 512, 3 + rnd() * 9, 8 + rnd() * 26, 0, 0, 7); g.fill(); }
    g.strokeStyle = vein; g.lineWidth = 0.7;
    for (let i = 0; i < 140; i++) { const x = rnd() * 256, y = rnd() * 512; g.globalAlpha = 0.22; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (x < 128 ? -6 : 6), y - 14, x + (x < 128 ? -16 : 16) * rnd(), y - 30); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; textures.add(t);
    return { map: t, normal: normals(c) };
  }
  function mat(t: { map: THREE.Texture; normal: THREE.Texture }, o: Partial<THREE.MeshStandardMaterialParameters> = {}) {
    const m = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normal, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.55, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: t.map, emissiveIntensity: 0.03, ...o });
    materials.add(m); return m;
  }
  const flat = (hex: string, r = 0.6) => { const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(hex), roughness: r, side: THREE.DoubleSide }); materials.add(m); return m; };
  function mesh(g: THREE.BufferGeometry, m: THREE.Material, p: THREE.Object3D = root) { geometries.add(g); const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; p.add(x); return x; }
  function grp(x: number, y: number, z: number, p: THREE.Object3D = root) { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; }

  type Petal = THREE.PlaneGeometry & { shape: (a: number, k: number) => void };
  function petal(len: number, w: number, cup: number, ruf: number, point = 0.8): Petal {
    const U = 16, V = 36; const g = new THREE.PlaneGeometry(1, 1, U, V) as Petal;
    g.shape = (a, k) => {
      const P = g.attributes['position']!; let y = 0, z = 0;
      for (let j = 0; j <= V; j++) {
        const s = j / V, th = a + k * s * s;
        const h = w / 2 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(s * 0.96 + 0.025, point))), 0.75);
        for (let i = 0; i <= U; i++) {
          const u = i / U * 2 - 1;
          const off = -cup * h * u * u + 0.09 * h * Math.exp(-u * u * 40) + ruf * h * Math.sin(s * 23 + u * 3) * u * u * u * u - 0.025 * h * Math.cos(u * 16);
          P.setXYZ((V - j) * (U + 1) + i, u * h, y - Math.sin(th) * off, z + Math.cos(th) * off);
        }
        y += Math.cos(th) * len / V; z += Math.sin(th) * len / V;
      }
      P.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
    };
    g.shape(0.3, 0); geometries.add(g); return g;
  }
  function ring(p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, n: number, off = 0, r = 0) {
    for (let i = 0; i < n; i++) {
      const h = grp(0, 0, 0, p); h.rotation.y = off + i * 6.283 / n + (rnd() - 0.5) * 0.2;
      const x = mesh(g, m, h); x.position.z = r; x.rotation.set((rnd() - 0.5) * 0.16, 0, (rnd() - 0.5) * 0.18); x.scale.set(0.9 + rnd() * 0.18, 1, 0.9 + rnd() * 0.16);
    }
  }
  const curve = (a: number[][]) => new THREE.CatmullRomCurve3(a.map(p => new THREE.Vector3(p[0], p[1], p[2])));
  const tube = (pts: number[][], r: number, m: THREE.Material, p: THREE.Object3D = root) => mesh(new THREE.TubeGeometry(curve(pts), r < 0.06 ? 6 : 24, r, r < 0.06 ? 4 : 9), m, p);
  const ball = (r: number, m: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number) => { const b = mesh(new THREE.SphereGeometry(r, 10, 8), m, p); b.position.set(x, y, z); return b; };

  const stemM = mat(tex(['#4d6b2a', '#628236'], '#7d9444', '#2e4417', '#33451b', 40), { roughness: 0.75 });
  const leafM = mat(tex(['#35531f', '#567a2c'], '#7f9a42', '#c6d58a', '#2c3d14', 18), { roughness: 0.55 });
  function leaf(len: number, w: number, y: number, az: number, a: number, k: number, cup = 0.5) { const g = petal(len, w, cup, 0.05, 0.7); g.shape(a, k); const h = grp(0, y, 0); h.rotation.y = az; mesh(g, leafM, h); }

  // builders.bidens()
  const heads: THREE.Group[] = [];
  const pg = petal(3.5, 1.45, 0.3, 0.04, 0.85);
  const pm = mat(tex(['#c86a00', '#f5a800', '#ffcc08'], '#ffdd33', '#a85800', '#9a5000', 11));
  const dm = flat('#a85f08', 0.8), ym = flat('#f2b512'), br = petal(1.8, 0.6, 0.6, 0);
  ([[0, 17, 0, 0.55, 0], [-5, 14, 1, 0.4, 0.55], [5, 14.5, -1, 0.3, -0.55], [-2, 11, 4, 1, 0.2], [2.5, 10, -4, -0.8, -0.25]] as const).forEach(([x, y, z, rx, rz], n) => {
    tube([[0, 0, 0], [x * 0.15, 5, z * 0.15], [x * 0.6, y - 4, z * 0.6], [x, y, z]], 0.2, stemM);
    const h = grp(x, y, z); h.rotation.set(rx, n, rz); ring(h, pg, pm, 8, n, 0.55);
    const c = grp(0, -0.3, 0, h); br.shape(1, -0.3); ring(c, br, leafM, 8, n + 0.4, 0.35);
    const d = mesh(new THREE.SphereGeometry(0.85, 24, 12), dm, h); d.scale.y = 0.45; d.position.y = 0.15;
    for (let i = 0; i < 110; i++) {
      const a = i * 2.39996, r = 0.82 * Math.sqrt(i / 110), yy = 0.15 + 0.4 * Math.sqrt(Math.max(0, 1 - r * r / 0.75));
      tube([[Math.cos(a) * r, yy, Math.sin(a) * r], [Math.cos(a) * r * 1.06, yy + 0.2 + rnd() * 0.15, Math.sin(a) * r * 1.06]], 0.035, ym, h);
      if (i > 55) ball(0.065, ym, h, Math.cos(a) * r * 1.06, yy + 0.28, Math.sin(a) * r * 1.06);
    }
    heads.push(h);
  });
  for (const y of [3, 6, 9]) for (const s of [0, 1]) leaf(6, 1.5, y, s * 3.14 + y * 0.7, 0.95, 0.8, 0.4);
  let shown = -1;
  const setBloom = (b: number) => {
    if (b === shown) return; shown = b;
    pg.shape(lerp(0.03, 1.62, ease(b)), lerp(-0.4, 0.55, ease(b)));
    heads.forEach(h => h.scale.setScalar(lerp(0.75, 1, ease(b))));
  };

  // Grounded contact shadow under the stem base, on the card plane.
  const sc = document.createElement('canvas'); sc.width = sc.height = 128;
  const sg = sc.getContext('2d')!; const rg = sg.createRadialGradient(64, 64, 0, 64, 64, 64);
  rg.addColorStop(0, 'rgba(20,16,6,0.55)'); rg.addColorStop(0.35, 'rgba(20,16,6,0.25)'); rg.addColorStop(1, 'rgba(20,16,6,0)');
  sg.fillStyle = rg; sg.fillRect(0, 0, 128, 128);
  const st = new THREE.CanvasTexture(sc); textures.add(st);
  const sm = new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false }); materials.add(sm);
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(11, 7), sm); geometries.add(contact.geometry);
  contact.rotation.x = -Math.PI / 2; contact.position.y = 0.05; contact.renderOrder = -1;
  group.add(contact);

  // Warm sun, cool fill, golden rim; lights ride with the card.
  group.add(new THREE.HemisphereLight(0xfff6ea, 0x39402a, 1.3));
  const target = new THREE.Object3D(); target.position.set(0, 11.5, 0); group.add(target);
  const light = (c: number, i: number, x: number, y: number, z: number, sh: boolean) => {
    const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); l.target = target; group.add(l);
    if (sh) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); Object.assign(l.shadow.camera, { left: -30 * scale, right: 30 * scale, top: 35 * scale, bottom: -35 * scale, near: 0.5 * scale, far: 160 * scale }); l.shadow.bias = -0.0005; l.shadow.normalBias = 0.06 * scale; }
  };
  light(0xfff0dc, 3, 20, 45, 28, true); light(0xc8d8ff, 1.4, -30, 20, 10, false); light(0xffe2c0, 1.6, -8, 30, -30, false);

  setBloom(0);
  return {
    group, height: 17, setBloom,
    update: (elapsed, now) => { setBloom(bloomProgress(elapsed)); root.rotation.z = 0.015 * Math.sin(now * 1.3); },
    setSpin: r => { spin.rotation.y = r; },
    dispose: () => { group.removeFromParent(); geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); textures.forEach(t => t.dispose()); },
  };
}
