/**
 * 城漂 · 关卡道具 GLB 加载（Tripo 生成，缺失时用程序化占位）
 */

import * as THREE from "three";

const GLTF_CDN =
  "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js";

/** @type {import('three/examples/jsm/loaders/GLTFLoader.js').GLTFLoader | null} */
let _loader = null;

async function getLoader() {
  if (!_loader) {
    const { GLTFLoader } = await import(GLTF_CDN);
    _loader = new GLTFLoader();
  }
  return _loader;
}

/**
 * @param {string} url
 * @returns {Promise<{ scene: THREE.Object3D, animations: THREE.AnimationClip[] } | null>}
 */
export async function tryLoadGlb(url) {
  try {
    const loader = await getLoader();
    const gltf = await loader.loadAsync(url);
    gltf.scene.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    return { scene: gltf.scene, animations: gltf.animations || [] };
  } catch {
    return null;
  }
}

/**
 * @param {THREE.Object3D} root
 * @param {number} targetMaxDim
 */
export function normalizeToSize(root, targetMaxDim) {
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  const scale = targetMaxDim / maxDim;
  root.scale.setScalar(scale);
  box.setFromObject(root);
  root.position.y = -box.min.y;
  return scale;
}

/**
 * @param {THREE.Object3D} root
 * @param {number} targetHeight
 */
export function normalizeToHeight(root, targetHeight) {
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const scale = targetHeight / (size.y || 1);
  root.scale.setScalar(scale);
  box.setFromObject(root);
  root.position.y = -box.min.y;
  return scale;
}

/**
 * @param {THREE.BufferGeometry} geo
 * @param {THREE.Material | THREE.Material[]} mat
 * @param {number} count
 */
export function makeInstancedFromMesh(source, count) {
  /** @type {THREE.Mesh | null} */
  let mesh = null;
  source.traverse((o) => {
    if (o.isMesh && !mesh) mesh = o;
  });
  if (!mesh) return null;

  const inst = new THREE.InstancedMesh(mesh.geometry, mesh.material, count);
  inst.castShadow = true;
  inst.receiveShadow = true;
  return inst;
}
