import { lazy, Suspense, useEffect, useRef, useState, type PointerEvent } from 'react';
import * as THREE from 'three';
import { Box, Camera, Download, Instagram, Linkedin, Music2, RotateCcw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { createFlowerBloom, type FlowerBloom } from '@/components/flower-bloom';
import { flowerNames, type FlowerKind } from '@/lib/flower-selection';
const OrbitInspect = lazy(() => import('@/components/orbit-inspect'));
import { bloomElapsed, spinFromDrag, TRACKING_OPTIONS, trackingOpacity } from '@/lib/ar-rules';
import { createWelcomeExperience } from '@/components/welcome-experience';
import { loadCombinedARTargets } from '@/lib/ar-targets';
import posterTarget from '@/assets/welcome-targets.mind.asset.json';
import logo from '@/assets/ingida-logo.svg';

type MindAnchor = { group: THREE.Group; onTargetFound?: () => void; onTargetLost?: () => void; onTargetUpdate?: () => void };
type MindViewer = {
  renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.Camera;
  start: () => Promise<void>; stop: () => void; addAnchor: (index: number) => MindAnchor; resize: () => void;
};

const flowerCaptions: Record<FlowerKind, { name: string; amharic: string; botanical: string }> = {
  adey: { name: 'Adey Abeba', amharic: 'አደይ አበባ', botanical: 'Bidens macroptera' },
  lily: { name: 'Abyssinian Lily', amharic: 'የአቢሲኒያ ሊሊ', botanical: 'Crinum abyssinicum' },
  crinum: { name: 'Highland Crinum', amharic: 'የደጋ ሊሊ', botanical: 'Crinum bambusetum' },
  poker: { name: 'Red Hot Poker', amharic: 'ሹሹቤ', botanical: 'Kniphofia foliosa' },
  thistle: { name: 'Milk Thistle', amharic: 'አሜከላ', botanical: 'Silybum marianum' },
  sedum: { name: 'Sedum', amharic: 'ሴደም', botanical: 'Sedum epidendrum' },
};

export default function ARCamera({ target, artwork, flower = 'adey', onClose }: { target: string; artwork: string; flower?: FlowerKind; onClose: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const replay = useRef<() => void>(() => {});
  const viewerRef = useRef<MindViewer | null>(null);
  const [status, setStatus] = useState('Preparing your 3D flowers…');
  const [ready, setReady] = useState(false);
  const [activeFlower, setActiveFlower] = useState<FlowerKind>(flower);
  const activeFlowerRef = useRef(activeFlower);
  const setBloomFlowerRef = useRef<((newFlower: FlowerKind) => void) | null>(null);
  const [mode, setMode] = useState<'ar' | 'orbit'>('ar');
  const [orbitReplay, setOrbitReplay] = useState(0);
  const [flowerTracked, setFlowerTracked] = useState(false);
  const flowerSceneRef = useRef<FlowerBloom | null>(null);
  const spin = useRef(0);
  const tilt = useRef(0);
  const zoom = useRef(1);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ distance: number; zoom: number } | null>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);

  useEffect(() => {
    let alive = true;
    let viewer: MindViewer | undefined;
    let bloom: FlowerBloom | undefined;
    let observer: ResizeObserver | undefined;
    let poster: Awaited<ReturnType<typeof createWelcomeExperience>> | undefined;
    let combinedUrl: string | undefined;
    let hasCombinedTargets = false;
    let flowerAnchorIndices = [0];
    const abort = new AbortController();
    const container = host.current;
    async function start() {
      try {
        const url = 'https://esm.sh/mind-ar@1.2.5/dist/mindar-image-three.prod.js?deps=three@0.160.0';
        const module = await (import(/* @vite-ignore */ url) as Promise<{ MindARThree: new (options: { container: HTMLElement; imageTargetSrc: string } & typeof TRACKING_OPTIONS) => MindViewer }>);
        try {
          const combined = await loadCombinedARTargets(target, posterTarget.url, abort.signal, ['/Front.mind', '/Back.mind']);
          combinedUrl = combined.url;
          flowerAnchorIndices = combined.targetCount === 4 ? [0, 2, 3] : [0];
          hasCombinedTargets = true;
        } catch (targetError) {
          if (!alive) return;
          console.warn('Welcome-sign tracking unavailable; using the card target only.', targetError);
          combinedUrl = target;
        }
        if (!alive) {
          if (combinedUrl && combinedUrl !== target) URL.revokeObjectURL(combinedUrl);
          return;
        }
        if (hasCombinedTargets) {
          try {
            poster = await createWelcomeExperience();
          } catch (posterError) {
            console.warn('Welcome-sign scene unavailable; continuing with the card bloom.', posterError);
          }
        }
        if (!alive) { poster?.dispose(); return; }
        // Fit the complete supplied flower footprint independently of stem height.
        const initialFlower = activeFlowerRef.current;
        const flowerScene = createFlowerBloom(initialFlower, { upright: true });
        flowerScene.group.visible = false;
        bloom = flowerScene;
        flowerSceneRef.current = flowerScene;
        zoom.current = 1;
        flowerScene.setZoom(zoom.current);
        if (!alive || !container || !combinedUrl) { flowerScene.dispose(); return; }
        viewer = new module.MindARThree({ container, imageTargetSrc: combinedUrl, ...TRACKING_OPTIONS });
        viewerRef.current = viewer;
        viewer.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        viewer.renderer.outputColorSpace = THREE.SRGBColorSpace;
        viewer.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        viewer.renderer.toneMappingExposure = 0.95;
        viewer.renderer.shadowMap.enabled = true;
        viewer.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        const activeViewer = viewer;
        const flowerAnchors = flowerAnchorIndices.map(index => ({ index, anchor: activeViewer.addAnchor(index) }));
        const welcome = poster;
        let signTracked = false;
        if (hasCombinedTargets && welcome) {
          const signAnchor = viewer.addAnchor(1);
          signAnchor.group.add(welcome.root);
          signAnchor.onTargetFound = () => {
            signTracked = true; welcome.show();
            setStatus('INGIDA welcome sign · explore the app');
          };
          signAnchor.onTargetLost = () => {
            signTracked = false; welcome.hide();
            setStatus('Point at your card or the INGIDA welcome sign. Keep the artwork in view.');
          };
        }
        const trackingPrompt = hasCombinedTargets && welcome
          ? 'Point at your card or the INGIDA welcome sign. Keep the artwork in view.'
          : 'Point at your card artwork. Keep the artwork in view.';
        // MindAR clears its anchor matrix on loss. A separate pose permits a short, honest fade.
        const pose = new THREE.Group();
        pose.matrixAutoUpdate = false;
        pose.add(flowerScene.group);
        viewer.scene.add(pose);
        const clock = new THREE.Clock();
        let bloomStartedAt: number | null = null;
        let hasSeenTarget = false;
        let lostAt: number | null = null;
        let tracked = false;
        const fadeMaterials = new Map<THREE.Material, number>();
        flowerScene.group.traverse(object => {
          if (object instanceof THREE.Mesh) {
            const materials = Array.isArray(object.material) ? object.material : [object.material];
            materials.forEach(material => { fadeMaterials.set(material, material.opacity); material.transparent = true; });
          }
        });
        let activeAnchorIndex: number | null = null;
        flowerAnchors.forEach(({ index, anchor }) => {
          anchor.onTargetFound = () => {
            if (activeAnchorIndex !== index) hasPose = false;
            activeAnchorIndex = index;
            tracked = true;
            lostAt = null;
            setFlowerTracked(true);
            hasSeenTarget = true;
            if (bloomStartedAt === null) bloomStartedAt = clock.getElapsedTime();
            if (!signTracked) setStatus(`${flowerNames[activeFlowerRef.current]} · drag to spin`);
          };
          anchor.onTargetLost = () => {
            // A late loss callback from the previous design must not hide the newly tracked card.
            if (activeAnchorIndex !== index) return;
            activeAnchorIndex = null;
            tracked = false;
            lostAt = clock.getElapsedTime();
            setFlowerTracked(false);
            if (!signTracked) setStatus(trackingPrompt);
          };
        });
        // Fixed-base feel: damp the raw per-frame pose so the bouquet sits still on the card.
        const goalPos = new THREE.Vector3(), goalRot = new THREE.Quaternion(), goalScale = new THREE.Vector3();
        const curPos = new THREE.Vector3(), curRot = new THREE.Quaternion(), curScale = new THREE.Vector3();
        let hasPose = false;
        flowerAnchors.forEach(({ index, anchor }) => {
          anchor.onTargetUpdate = () => {
            if (activeAnchorIndex !== index || !anchor.group.visible) return;
            anchor.group.matrix.decompose(goalPos, goalRot, goalScale);
            if (!hasPose) { curPos.copy(goalPos); curRot.copy(goalRot); curScale.copy(goalScale); hasPose = true; }
          };
        });
        let bloomFlower = initialFlower;
        const switchBloomFlower = (nextFlower: FlowerKind) => {
          if (!viewerRef.current || !bloom || bloomFlower === nextFlower) return;
          pose.remove(bloom.group);
          bloom.dispose();
          fadeMaterials.clear();
          bloomStartedAt = tracked ? clock.getElapsedTime() : null;
          const nextBloom = createFlowerBloom(nextFlower, { upright: true });
          nextBloom.setZoom(zoom.current);
          nextBloom.setSpin(spin.current, tilt.current);
          nextBloom.group.traverse(object => {
            if (object instanceof THREE.Mesh) {
              const materials = Array.isArray(object.material) ? object.material : [object.material];
              materials.forEach(material => {
                fadeMaterials.set(material, material.opacity);
                material.transparent = true;
              });
            }
          });
          const opacity = hasSeenTarget ? trackingOpacity(lostAt, clock.getElapsedTime()) : 0;
          nextBloom.group.visible = opacity > 0;
          fadeMaterials.forEach((base, material) => { material.opacity = base * opacity; });
          pose.add(nextBloom.group);
          bloom = nextBloom;
          bloomFlower = nextFlower;
          flowerSceneRef.current = nextBloom;
        };
        setBloomFlowerRef.current = switchBloomFlower;
        if (activeFlowerRef.current !== bloomFlower) switchBloomFlower(activeFlowerRef.current);
        let lastFrame = 0;
        replay.current = () => {
          if (signTracked) welcome?.show();
          else {
            bloomStartedAt = tracked ? clock.getElapsedTime() : null;
          }
        };
        setStatus('Starting camera and image tracking…');
        await viewer.start();
        if (!alive) { viewer.stop(); return; }
        setStatus(hasCombinedTargets && welcome
          ? 'Point at your INGIDA card or the welcome sign. Keep the artwork in view.'
          : 'Point at your INGIDA card. Keep the artwork in view.');
        observer = new ResizeObserver(() => viewer?.resize());
        observer.observe(container);
        const current = viewer;
        let firstFrameRendered = false;
        current.renderer.setAnimationLoop(() => {
          const now = clock.getElapsedTime();
          const dt = Math.min(0.1, now - lastFrame); lastFrame = now;
          if (hasPose && tracked) {
            // Small motions are tracker noise: hold almost still. Real camera moves catch up quickly.
            const angle = curRot.angleTo(goalRot);
            const dist = curPos.distanceTo(goalPos) / Math.max(goalScale.x, 1e-6);
            const scaleDelta = Math.abs(curScale.x - goalScale.x) / Math.max(curScale.x, 1e-6);
            if (angle > 0.012) curRot.slerp(goalRot, 1 - Math.exp(-8 * dt));
            if (dist > 0.012) curPos.lerp(goalPos, 1 - Math.exp(-9 * dt));
            if (scaleDelta > 0.012) curScale.lerp(goalScale, 1 - Math.exp(-9 * dt));
            pose.matrix.compose(curPos, curRot, curScale);
            pose.matrixWorldNeedsUpdate = true;
          }
          const opacity = hasSeenTarget ? trackingOpacity(lostAt, now) : 0;
          if (bloom) bloom.group.visible = opacity > 0;
          fadeMaterials.forEach((base, material) => { material.opacity = base * opacity; });
          bloom?.setSpin(spin.current, tilt.current);
          const elapsed = bloomElapsed(bloomStartedAt, now);
          bloom?.update(elapsed, now, current.camera);
          welcome?.update(now * 1000);
          current.renderer.render(current.scene, current.camera);
          if (alive && !firstFrameRendered) { firstFrameRendered = true; setReady(true); }
        });
      } catch (error) {
        if (!alive) return;
        console.error('AR camera initialization failed', error);
        if (alive) { setReady(false); setStatus('Camera could not open. Allow camera access, then close and try again.'); }
      }
    }
    void start();
    return () => {
      alive = false;
      abort.abort();
      if (combinedUrl && combinedUrl !== target) URL.revokeObjectURL(combinedUrl);
      observer?.disconnect();
      viewerRef.current = null;
      setBloomFlowerRef.current = null;
      flowerSceneRef.current = null;
      pointers.current.clear();
      pinch.current = null;
      drag.current = null;
      replay.current = () => {};
      viewer?.renderer.setAnimationLoop(null);
      // stop can throw when permission was denied before the controller was created.
      try { viewer?.stop(); } catch { /* Release any partial camera stream below. */ }
      const video = container?.querySelector('video');
      if (video?.srcObject instanceof MediaStream) video.srcObject.getTracks().forEach(track => track.stop());
      setFlowerTracked(false);
      bloom?.dispose();
      poster?.dispose();
      viewer?.renderer.dispose();
      container?.replaceChildren();
    };
  }, [target, artwork, flower]);

  function onDown(event: PointerEvent<HTMLDivElement>) {
    if (mode !== 'ar' || event.button > 0) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    event.currentTarget.setPointerCapture(event.pointerId);
    if (pointers.current.size >= 2) {
      const points = [...pointers.current.values()];
      const first = points[0];
      const second = points[1];
      if (!first || !second) return;
      pinch.current = {
        distance: Math.hypot(first.x - second.x, first.y - second.y),
        zoom: zoom.current,
      };
      drag.current = null;
      return;
    }
    if (pointers.current.size === 1) {
      drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    }
  }
  function onMove(event: PointerEvent<HTMLDivElement>) {
    const pointer = pointers.current.get(event.pointerId);
    if (!pointer) return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    if (pinch.current && pointers.current.size >= 2) {
      const points = [...pointers.current.values()];
      const first = points[0];
      const second = points[1];
      if (!first || !second) return;
      const distance = Math.hypot(first.x - second.x, first.y - second.y);
      const nextZoom = Math.max(0.55, Math.min(1.8, pinch.current.zoom * distance / Math.max(1, pinch.current.distance)));
      zoom.current = nextZoom;
      flowerSceneRef.current?.setZoom(nextZoom);
      return;
    }
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    spin.current = spinFromDrag(spin.current, d.x - event.clientX, event.currentTarget.clientWidth);
    tilt.current = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, spinFromDrag(tilt.current, d.y - event.clientY, event.currentTarget.clientHeight)));
    d.x = event.clientX;
    d.y = event.clientY;
  }
  function onUp(event: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId);
    drag.current = null;
    if (pointers.current.size >= 2) {
      const points = [...pointers.current.values()];
      const first = points[0];
      const second = points[1];
      if (first && second) pinch.current = {
        distance: Math.hypot(first.x - second.x, first.y - second.y),
        zoom: zoom.current,
      };
      return;
    }
    pinch.current = null;
    if (pointers.current.size === 1 && mode === 'ar') {
      const remaining = pointers.current.entries().next().value;
      if (remaining) {
        const [id, point] = remaining;
        drag.current = { id, x: point.x, y: point.y };
      }
    }
  }
  function replayBloom() { if (mode === 'orbit') setOrbitReplay(v => v + 1); else replay.current(); }
  function selectFlower(nextFlower: FlowerKind) {
    activeFlowerRef.current = nextFlower;
    setActiveFlower(nextFlower);
    setBloomFlowerRef.current?.(nextFlower);
    if (flowerTracked) setStatus(`${flowerNames[nextFlower]} · drag to spin`);
    setOrbitReplay(key => key + 1);
  }

  return (
    <div className="camera-stage camera-fullscreen" data-view-mode={mode} role="dialog" aria-modal="true" aria-label="INGIDA AR camera" data-scene-ready={ready ? 'true' : undefined}>
      <div className="camera-heading" data-camera-overlay>
        <Button variant="secondary" size="icon" aria-label="Close camera" onClick={onClose}><X /></Button>
      </div>
      <div className="camera-mode" role="group" aria-label="View mode" data-camera-overlay>
        <button type="button" aria-pressed={mode === 'ar'} onClick={() => setMode('ar')}><Camera />AR Camera</button>
        <button type="button" aria-pressed={mode === 'orbit'} onClick={() => setMode('orbit')}><Box />3D Orbit</button>
      </div>
      <div className="camera-window" data-testid="ar-camera-view" style={{ touchAction: 'none' }} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <div ref={host} className="camera-host" />
        {mode === 'orbit' && <Suspense fallback={null}><OrbitInspect replayKey={orbitReplay} flower={activeFlower} /></Suspense>}
      </div>
      <p className="sr-only" role="status">{mode === 'ar' ? status : ''}</p>
      <div className="camera-bottom-overlay absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-3 p-4 pb-8 pointer-events-auto" data-camera-overlay>
        {mode === 'ar' && !flowerTracked && <p className="camera-hint">Point Your Camera at Your Card to Bloom.</p>}
        {(flowerTracked || mode === 'orbit') && (
          <div className="camera-flower-caption" aria-live="polite">
            <img className="camera-caption-logo" src={logo} alt="INGIDA" width={64} height={24} />
            <h1>
              {flowerCaptions[activeFlower].name} · <span lang="am">{flowerCaptions[activeFlower].amharic}</span>
            </h1>
            <i>{flowerCaptions[activeFlower].botanical}</i>
          </div>
        )}

        <div className="mt-1 flex items-center justify-center gap-3">
          <a
            href="https://instagram.com/ingida.bet"
            target="_blank"
            rel="noopener noreferrer"
            title="Instagram"
            aria-label="Open INGIDA on Instagram"
            className="flex size-11 items-center justify-center rounded-full bg-white camera-action shadow-lg transition active:scale-95"
          >
            <Instagram className="size-5" />
          </a>
          <a
            href="https://www.tiktok.com/@ingida.bet"
            target="_blank"
            rel="noopener noreferrer"
            title="TikTok"
            aria-label="Open INGIDA on TikTok"
            className="flex size-11 items-center justify-center rounded-full bg-white camera-action shadow-lg transition active:scale-95"
          >
            <Music2 className="size-5" />
          </a>
          <a
            href="https://www.linkedin.com/company/ingida"
            target="_blank"
            rel="noopener noreferrer"
            title="LinkedIn"
            aria-label="Open INGIDA on LinkedIn"
            className="flex size-11 items-center justify-center rounded-full bg-white camera-action shadow-lg transition active:scale-95"
          >
            <Linkedin className="size-5" />
          </a>
          <button
            type="button"
            onClick={replayBloom}
            disabled={mode === 'ar' && !ready}
            aria-label="Bloom again"
            title="Bloom again"
            className="flex size-11 items-center justify-center rounded-full bg-white camera-action shadow-lg transition active:scale-95 disabled:opacity-50"
          >
            <RotateCcw className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex w-full justify-center px-2">
          <a
            href="/Dureti_T._Edema.vcf"
            download="Dureti_T._Edema.vcf"
            aria-label="Add Contact"
            className="camera-contact flex h-12 w-full max-w-xs items-center justify-center gap-2 rounded-full px-5 text-xs font-semibold tracking-wide shadow-lg transition active:scale-95"
          >
            <Download className="size-4 shrink-0" />
            <span>Add Contact</span>
          </a>
        </div>
        <div className="camera-flower-selector no-scrollbar flex w-full items-center gap-2 overflow-x-auto py-1 px-2" role="group" aria-label="Choose a flower">
          {(['adey', 'lily', 'crinum', 'poker', 'thistle', 'sedum'] as const).map(kind => (
            <button
              key={kind}
              type="button"
              aria-pressed={activeFlower === kind}
              onClick={() => selectFlower(kind)}
              className={`camera-flower-option shrink-0 rounded-full px-4 py-2 text-xs font-medium transition active:scale-95 ${activeFlower === kind ? 'bg-[#112542] text-white' : 'bg-white/80 text-[#112542]'}`}
            >
              {flowerNames[kind]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
