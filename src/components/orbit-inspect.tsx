import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createFlowerBloom } from '@/components/flower-bloom';
import type { FlowerKind } from '@/lib/flower-selection';

/** Full 3D inspect mode: orbit, pinch to zoom, no card needed. */
export default function OrbitInspect({ replayKey, flower = 'adey' }: { replayKey: number; flower?: FlowerKind }) {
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
    scene.add(new THREE.HemisphereLight(0xffffff, 0x43523a, 1.6));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
    keyLight.position.set(0.8, 1.2, 1.6);
    scene.add(keyLight);
    const bloom = createFlowerBloom(flower); scene.add(bloom.group);
    const cam = new THREE.PerspectiveCamera(32, 1, 0.5, 600);
    const distance = Math.max(bloom.half * 1.2 / Math.tan(0.279), bloom.distance);
    cam.position.set(0, bloom.center + distance * 0.28, distance * 0.96);
    const ctl = new OrbitControls(cam, renderer.domElement);
    ctl.target.set(0, bloom.center, 0); ctl.enableDamping = true; ctl.enablePan = false; ctl.minDistance = 10; ctl.maxDistance = 120;
    ctl.autoRotate = !matchMedia('(prefers-reduced-motion: reduce)').matches; ctl.autoRotateSpeed = 0.9;
    ctl.addEventListener('start', () => { ctl.autoRotate = false; });
    const size = () => { const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h); cam.aspect = w / Math.max(1, h); cam.updateProjectionMatrix(); };
    size(); const ro = new ResizeObserver(size); ro.observe(el);
    start.current = performance.now();
    renderer.setAnimationLoop(t => { bloom.update((t - start.current) / 1000, t / 1000); ctl.update(); renderer.render(scene, cam); });
    return () => { renderer.setAnimationLoop(null); ro.disconnect(); ctl.dispose(); bloom.dispose(); renderer.dispose(); el.replaceChildren(); };
  }, [flower]);
  return <div ref={host} className="orbit-host" data-testid="orbit-view" />;
}
