import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createAdeyBloom } from '@/components/adey-bloom';

/** Full 3D inspect mode: orbit, pinch to zoom, no card needed. */
export default function OrbitInspect({ replayKey }: { replayKey: number }) {
  const host = useRef<HTMLDivElement>(null);
  const start = useRef(0);
  useEffect(() => { start.current = performance.now(); }, [replayKey]);
  useEffect(() => {
    const el = host.current; if (!el) return;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const bloom = createAdeyBloom(); scene.add(bloom.group);
    const cam = new THREE.PerspectiveCamera(32, 1, 0.5, 600);
    cam.position.set(0, 11.5 + 14, 46);
    const ctl = new OrbitControls(cam, renderer.domElement);
    ctl.target.set(0, 10, 0); ctl.enableDamping = true; ctl.enablePan = false; ctl.minDistance = 10; ctl.maxDistance = 120;
    ctl.autoRotate = !matchMedia('(prefers-reduced-motion: reduce)').matches; ctl.autoRotateSpeed = 0.9;
    ctl.addEventListener('start', () => { ctl.autoRotate = false; });
    const size = () => { const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h); cam.aspect = w / Math.max(1, h); cam.updateProjectionMatrix(); };
    size(); const ro = new ResizeObserver(size); ro.observe(el);
    start.current = performance.now();
    renderer.setAnimationLoop(t => { bloom.update((t - start.current) / 1000, t / 1000); ctl.update(); renderer.render(scene, cam); });
    return () => { renderer.setAnimationLoop(null); ro.disconnect(); ctl.dispose(); bloom.dispose(); renderer.dispose(); el.replaceChildren(); };
  }, []);
  return <div ref={host} className="orbit-host" data-testid="orbit-view" />;
}
