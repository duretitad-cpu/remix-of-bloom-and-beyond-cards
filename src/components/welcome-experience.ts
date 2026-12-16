// @ts-nocheck
// Supplied procedural Three.js scene, preserved from ingida-ar-main/index.html.
import * as THREE from 'three';
import screenAsset from '@/assets/welcome-screen.jpg.asset.json';
import fontAsset from '@/assets/welcome-DMSans.ttf.asset.json';
import dineAsset from '@/assets/welcome-dine.png.asset.json';
import stayAsset from '@/assets/welcome-stay.png.asset.json';
import shopAsset from '@/assets/welcome-shop.png.asset.json';
import exploreAsset from '@/assets/welcome-explore.png.asset.json';
import eventsAsset from '@/assets/welcome-events.png.asset.json';
const ICONS = [dineAsset, stayAsset, shopAsset, exploreAsset, eventsAsset].map(asset => asset.url);
const NAVY = '#112542', CREAM = '#B3A578', IVORY = '#F6F4F0';
const PHONE_Y = 0.05;

/* ---------- helpers ---------- */
function loadImage(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }

function pillTexture(text, { bg = NAVY, fg = IVORY, border = null, size = 44 } = {}) {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  const pad = size * 0.9, track = size * 0.16;
  x.font = `600 ${size}px "DM Sans"`;
  let w = 0; for (const ch of text) w += x.measureText(ch).width + track; w -= track;
  c.width = Math.ceil(w + pad * 2); c.height = Math.ceil(size * 2.1);
  x.font = `600 ${size}px "DM Sans"`;
  const r = c.height / 2;
  x.beginPath(); x.roundRect(3, 3, c.width - 6, c.height - 6, r - 3);
  x.fillStyle = bg; x.fill();
  if (border) { x.lineWidth = 4; x.strokeStyle = border; x.stroke(); }
  x.fillStyle = fg; x.textBaseline = 'middle';
  let px = pad; for (const ch of text) { x.fillText(ch, px, c.height / 2 + size * 0.04); px += x.measureText(ch).width + track; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return { tex: t, aspect: c.width / c.height };
}

function makePill(text, height, opts) {
  const { tex, aspect } = pillTexture(text, opts);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(height * aspect, height),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.userData.width = height * aspect;
  return m;
}

async function screenTexture() {
  const img = await loadImage(screenAsset.url);
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d');
  x.beginPath(); x.roundRect(0, 0, c.width, c.height, c.width * 0.09); x.clip();
  x.drawImage(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d'); const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(179,165,120,0.75)'); g.addColorStop(1, 'rgba(179,165,120,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

/* ---------- build the experience (shared by AR and preview) ---------- */
function roundedRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

async function phoneScreenTexture() {
  const img = await loadImage(screenAsset.url);
  const W = img.width, SB = Math.round(W * 0.166), H = img.height + SB;   // add an iOS-style status bar
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.beginPath(); x.roundRect(0, 0, W, H, W * 0.12); x.clip();
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H);
  x.drawImage(img, 0, SB);
  x.fillStyle = '#112542'; x.font = `600 ${W * 0.045}px "DM Sans"`; x.textBaseline = 'middle';
  x.fillText('9:41', W * 0.11, SB * 0.55);
  const by = SB * 0.55;                                   // signal bars + battery
  for (let i = 0; i < 4; i++) { const h = W * (0.012 + i * 0.006); x.fillRect(W * 0.70 + i * W * 0.016, by + W * 0.016 - h, W * 0.011, h); }
  x.lineWidth = W * 0.004; x.strokeStyle = '#112542';
  x.beginPath(); x.roundRect(W * 0.80, by - W * 0.016, W * 0.07, W * 0.032, W * 0.009); x.stroke();
  x.beginPath(); x.roundRect(W * 0.806, by - W * 0.010, W * 0.05, W * 0.020, W * 0.005); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return { tex: t, aspect: W / H };
}

function shadowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d'); const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(5,12,25,0.85)'); g.addColorStop(0.55, 'rgba(5,12,25,0.35)'); g.addColorStop(1, 'rgba(5,12,25,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

async function buildPhone() {
  const PW = 0.34, PH = 0.70, R = 0.055;           // overall size (iPhone proportions)
  const phone = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x2c3b55, metalness: 1.0, roughness: 0.28, envMapIntensity: 1.2 });
  const bevel = 0.010, depth = 0.028;
  const bodyGeo = new THREE.ExtrudeGeometry(roundedRect(PW - 2 * bevel, PH - 2 * bevel, R - bevel),
    { depth, bevelEnabled: true, bevelThickness: 0.011, bevelSize: bevel, bevelSegments: 8, curveSegments: 32 });
  bodyGeo.translate(0, 0, -depth / 2);
  phone.add(new THREE.Mesh(bodyGeo, frameMat));
  const FZ = depth / 2 + 0.011;                    // front / back face z

  // front glass (black bezel) + screen + dynamic island
  const glass = new THREE.Mesh(new THREE.ShapeGeometry(roundedRect(PW - 0.008, PH - 0.008, R - 0.004), 24),
    new THREE.MeshPhysicalMaterial({ color: 0x05080f, roughness: 0.05, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05 }));
  glass.position.z = FZ + 0.0004; phone.add(glass);
  const { tex, aspect } = await phoneScreenTexture();
  const SH = PH - 0.034, SW = SH * aspect;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
  screen.position.z = FZ + 0.0008; phone.add(screen);
  const island = new THREE.Mesh(new THREE.ShapeGeometry(roundedRect(0.085, 0.024, 0.012), 16), new THREE.MeshBasicMaterial({ color: 0x020305 }));
  island.position.set(0, SH / 2 - 0.026, FZ + 0.0012); phone.add(island);
  // glossy reflection sweep over the glass
  const sheen = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshPhysicalMaterial({
    color: 0xffffff, transparent: true, opacity: 0.08, roughness: 0.0, metalness: 0, depthWrite: false }));
  sheen.position.z = FZ + 0.0016; phone.add(sheen);

  // back glass + camera bump
  const back = new THREE.Mesh(new THREE.ShapeGeometry(roundedRect(PW - 0.008, PH - 0.008, R - 0.004), 24),
    new THREE.MeshPhysicalMaterial({ color: 0x1a2c4d, roughness: 0.35, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.2 }));
  back.position.z = -FZ - 0.0004; back.rotation.y = Math.PI; phone.add(back);
  const bumpGeo = new THREE.ExtrudeGeometry(roundedRect(0.14, 0.14, 0.035), { depth: 0.006, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 4, curveSegments: 16 });
  const bump = new THREE.Mesh(bumpGeo, new THREE.MeshPhysicalMaterial({ color: 0x22355a, roughness: 0.15, metalness: 0.3, clearcoat: 1 }));
  bump.rotation.y = Math.PI; bump.position.set(PW / 2 - 0.09, PH / 2 - 0.09, -FZ - 0.001); phone.add(bump);
  const lensMat = new THREE.MeshPhysicalMaterial({ color: 0x03050a, roughness: 0.02, metalness: 0.2, clearcoat: 1 });
  const ringMat = new THREE.MeshStandardMaterial({ color: 0x9aa4b5, metalness: 1, roughness: 0.25 });
  for (const [dx, dy] of [[-0.032, 0.032], [-0.032, -0.032], [0.034, 0]]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.027, 0.012, 32), ringMat);
    ring.rotation.x = Math.PI / 2; ring.position.set(PW / 2 - 0.09 - dx, PH / 2 - 0.09 + dy, -FZ - 0.014); phone.add(ring);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.019, 32), lensMat);
    lens.rotation.y = Math.PI; lens.position.set(ring.position.x, ring.position.y, -FZ - 0.0205); phone.add(lens);
  }

  // side buttons
  const btnMat = frameMat;
  const btn = (h, x, y) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.008, h, 0.014), btnMat); b.position.set(x, y, 0); phone.add(b); };
  btn(0.075, -PW / 2 - 0.002, 0.15); btn(0.075, -PW / 2 - 0.002, 0.06); btn(0.035, -PW / 2 - 0.002, 0.23); btn(0.11, PW / 2 + 0.002, 0.11);

  phone.userData = { SW, SH, FZ };
  return phone;
}

export async function createWelcomeExperience() {
  await new FontFace("DM Sans", `url(${fontAsset.url})`, { weight: "100 1000" }).load().then(font => document.fonts.add(font));
  const root = new THREE.Group(); root.visible = false;
  const lift = new THREE.Group(); lift.position.y = PHONE_Y; root.add(lift);

  // contact shadow on the card
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6),
    new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
  shadow.position.set(0, PHONE_Y - 0.02, 0.003); root.add(shadow);

  const phone = await buildPhone();
  const { SW, SH, FZ } = phone.userData;
  const pivot = new THREE.Group(); pivot.add(phone); lift.add(pivot);

  const BASE_Z = 0.80, PS = 1.55;   // how far it floats toward the viewer, and phone size
  // orbit of brand icons floating above the phone
  const orbit = new THREE.Group();
  const ORX = 0.46, ORZ = 0.20;
  orbit.position.set(0, 0.70 * PS / 2 + 0.13, BASE_Z);
  orbit.rotation.x = 0.28;
  const ringPts = new THREE.EllipseCurve(0, 0, ORX, ORZ).getPoints(120).map(p => new THREE.Vector3(p.x, 0, p.y));
  const ringMat = new THREE.LineBasicMaterial({ color: CREAM, transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
  const ring = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(ringPts), ringMat);
  orbit.add(ring);
  const loader = new THREE.TextureLoader();
  const icons = await Promise.all(ICONS.map(async (src, i) => {
    const tex = await loader.loadAsync(src); tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));
    sp.scale.setScalar(0.10); sp.userData.a0 = i / ICONS.length * Math.PI * 2; orbit.add(sp); return sp;
  }));
  lift.add(orbit);

  // callouts: [text, side, labelY, labelZ, screen point (u,v from top-left of the app screenshot)]
  const callouts = [
    ['EXCLUSIVE DEALS',          -1,  0.17, 0.86, [0.50, 0.30]],
    ['SCAN · PAY · EARN',        -1, -0.08, 0.84, [0.19, 0.66]],
    ['EARN EVERYDAY',             1,  0.28, 0.84, [0.81, 0.66]],
    ['REDEEM ANYWHERE',           1, -0.16, 0.88, [0.70, 0.86]],
  ];
  const labels = [];
  const lineMat = new THREE.LineBasicMaterial({ color: IVORY, transparent: true, opacity: 0.95, depthTest: false, toneMapped: false });
  const tmp = new THREE.Vector3();
  for (let [text, side, ly, lz, [u, v]] of callouts) {
    ly = ly * PS / 1.65; lz = BASE_Z + 0.06 + (lz - 0.84) * PS / 1.65;
    const pill = makePill(text, 0.046, { border: CREAM });
    pill.material.depthTest = false; pill.renderOrder = 21;
    const px = side * (SW * PS / 2 - 0.07 + pill.userData.width / 2);   // overlaps the phone edge, floats in front
    pill.position.set(px, ly, lz);
    // point on the screen, in phone space (screenshot sits below the added status bar)
    const imgTop = SH / 2 - SH * (0.166 * 900 / (1770 + 0.166 * 900));
    const imgH = SH - (SH / 2 - imgTop);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.0075, 20), new THREE.MeshBasicMaterial({ color: IVORY, toneMapped: false, depthTest: false }));
    dot.renderOrder = 20;
    dot.position.set((u - 0.5) * SW, imgTop - v * imgH, FZ + 0.002); phone.add(dot);
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const line = new THREE.Line(geo, lineMat.clone()); line.renderOrder = 19; line.frustumCulled = false;
    const g = new THREE.Group(); g.add(pill, line); lift.add(g);
    labels.push({ g, pill, line, dot, side, edge: new THREE.Vector3(px - side * pill.userData.width / 2, ly, lz) });
  }

  // lights
  root.add(new THREE.HemisphereLight(0xffffff, 0x223355, 0.9));
  const dl = new THREE.DirectionalLight(0xffffff, 2.4); dl.position.set(0.8, 1.2, 1.6); root.add(dl);
  const rim = new THREE.DirectionalLight(0xB3A578, 1.6); rim.position.set(-1, 0.4, 0.6); root.add(rim);

  const state = { t0: null, visible: false };
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  function update(time) {
    if (!state.visible) return;
    if (state.t0 === null) state.t0 = time;
    const t = (time - state.t0) / 1000;
    const k = easeOut(Math.min(1, t / 1.1));
    // rise out of the card with one full turn, then float and sway so the sides show
    pivot.position.z = 0.02 + (BASE_Z - 0.02) * k + Math.sin(t * 1.5) * 0.02 * k;
    pivot.scale.setScalar(Math.max(0.001, (0.3 + 0.7 * k) * PS));
    const spin = (1 - k) * Math.PI * 2;
    pivot.rotation.set(-0.12 * k + 0.03 * Math.sin(t * 0.8), spin + Math.sin(t * 0.6) * 0.28 * k, Math.sin(t * 0.5) * 0.02);
    shadow.material.opacity = k * 0.9;
    shadow.scale.setScalar(0.8 + 0.2 * k + Math.sin(t * 1.5) * 0.03);
    const ok = Math.min(1, Math.max(0, (t - 0.9) / 0.8));
    ringMat.opacity = 0.55 * ok;
    orbit.position.y = 0.70 * PS / 2 + 0.13 + Math.sin(t * 1.5) * 0.02;
    icons.forEach(sp => {
      const a = sp.userData.a0 + t * 0.35;
      sp.position.set(Math.cos(a) * ORX, 0, Math.sin(a) * ORZ);
      const front = 0.55 + 0.45 * Math.sin(a);           // brighter and bigger at the front of the ring
      sp.material.opacity = ok * (0.45 + 0.55 * front);
      sp.scale.setScalar(0.08 + 0.04 * front);
    });
    root.updateMatrixWorld(true);
    labels.forEach((L, i) => {
      const a = Math.min(1, Math.max(0, (t - 1.1 - i * 0.12) / 0.4));
      const front = Math.cos(pivot.rotation.y) > 0.2;     // hide the leader line while the screen faces away
      L.g.visible = a > 0;
      L.pill.material.opacity = a;
      L.line.material.opacity = front ? a : 0;
      L.dot.visible = a > 0 && front;
      L.g.position.x = L.side * (1 - a) * 0.06;
      L.dot.getWorldPosition(tmp); L.g.worldToLocal(tmp);
      const pos = L.line.geometry.attributes.position;
      pos.setXYZ(0, L.edge.x, L.edge.y, L.edge.z); pos.setXYZ(1, tmp.x, tmp.y, tmp.z); pos.needsUpdate = true;
    });
  }
  function show() { root.visible = true; state.visible = true; state.t0 = null; }
  function hide() { root.visible = false; state.visible = false; }
  pivot.scale.setScalar(0.001); labels.forEach(L => { L.g.visible = false; L.dot.visible = false; }); shadow.material.opacity = 0;
  function dispose() {
    const geometries = new Set(), materials = new Set(), textures = new Set();
    root.traverse(object => {
      if (object.geometry) geometries.add(object.geometry);
      if (object.material) (Array.isArray(object.material) ? object.material : [object.material]).forEach(material => {
        materials.add(material);
        Object.values(material).forEach(value => { if (value instanceof THREE.Texture) textures.add(value); });
      });
    });
    geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); textures.forEach(t => t.dispose());
    root.removeFromParent();
  }
  return { root, update, show, hide, dispose };
}

