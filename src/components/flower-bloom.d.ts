import type * as THREE from 'three';
import type { FlowerKind } from '@/lib/flower-selection';
export type FlowerBloom = { group: THREE.Group; height: number; center: number; half: number; distance: number; update: (elapsed: number, now?: number, camera?: THREE.Camera) => void; setSpin: (value: number, pitch?: number) => void; setZoom: (value: number) => void; dispose: () => void };
export function createFlowerBloom(flower: FlowerKind, options?: { upright?: boolean }): FlowerBloom;
