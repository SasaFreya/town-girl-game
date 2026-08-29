/**
 * 城漂 · 共享 3D 角色层
 * Tripo GLB 优先，无模型时用 Pastel 占位几何
 */

import * as THREE from "three";

const COLORS = {
  skin: 0xffe8dc,
  body: 0xf5d547,
  pack: 0xc9956e,
  hat: 0xf4c96b,
  hair: 0xf4c96b,
  accent: 0xf4a698,
};

/** 音乐关跑道顶面高度（与 infinite-road-manager ROAD_SURFACE_Y 对齐） */
export const RUNNER_FOOT_Y = 0.21;

/** Tripo 可视网格常低于包围盒底边，按身高比例再抬高 */
export const RUNNER_FOOT_LIFT_RATIO = 0.36;
export const RUNNER_FOOT_LIFT_MIN = 0.12;

/** 将模型 bounding box 底边对齐到 parent 局部 y=0（脚底贴地） */
export function alignModelFeetToGround(root) {
  if (!root) return 0;
  const box = new THREE.Box3().setFromObject(root);
  if (!Number.isFinite(box.min.y)) return 0;
  const lift = -box.min.y;
  if (Math.abs(lift) > 1e-4) {
    root.position.y += lift;
  }
  return lift;
}

/**
 * 音乐关专用 · 仅统计 Mesh 包围盒，并按身高加额外抬升（Tripo 脚常低于 bbox.min）
 * @param {THREE.Object3D} root
 * @param {number} [targetHeight] 缩放后的目标身高，用于中心原点模型的保底抬升
 * @returns {{ lift: number, height: number }}
 */
export function alignRunnerFeetToGround(root, targetHeight = 0.48) {
  if (!root) return { lift: 0, height: 0 };
  root.position.y = 0;
  root.updateMatrixWorld(true);

  const box = new THREE.Box3();
  root.traverse((o) => {
    if (o.isMesh && o.geometry) {
      const meshBox = new THREE.Box3().setFromObject(o);
      if (Number.isFinite(meshBox.min.y)) box.union(meshBox);
    }
  });
  if (box.isEmpty()) {
    root.position.y = targetHeight * 0.48;
    return { lift: root.position.y, height: targetHeight };
  }

  const baseLift = -box.min.y;
  root.position.y = baseLift;

  const height = box.max.y - box.min.y;
  const ratioLift = Math.max(RUNNER_FOOT_LIFT_MIN, height * RUNNER_FOOT_LIFT_RATIO);
  /* 中心原点 Tripo：bbox 够不到脚时，至少抬到 targetHeight 的 45% */
  const centerOriginLift = targetHeight * 0.45;
  const extra = Math.max(ratioLift, centerOriginLift - baseLift);
  root.position.y += extra;

  console.info("[Character3D] runner foot align", {
    height: height.toFixed(3),
    baseLift: baseLift.toFixed(3),
    extra: extra.toFixed(3),
    finalY: root.position.y.toFixed(3),
    targetHeight,
  });
  return { lift: baseLift + extra, height };
}

/** 剧情立绘 · 音乐关 2D billboard（与 play 页一致） */
export const STORY_CHARACTER_CUTOUT = "assets/generated/character/char-girl-vn-cutout.png?v=7";
/** @deprecated use STORY_CHARACTER_CUTOUT */
export const STORY_CHARACTER_SVG = STORY_CHARACTER_CUTOUT;

/**
 * 音乐关 · 第三人称背影跑向 -Z（城）
 * Tripo GLB 默认面朝 +Z（正对相机），需 π 翻转使背对相机、面朝城市
 */
export const RUNNER_FORWARD_YAW = Math.PI;

export const MODEL_CANDIDATES = {
  "runner-back": [
    "assets/models/girl_walk.glb",
    "assets/models/girl_sing.glb",
    "assets/models/girl_base_rigged.glb",
    "assets/models/girl_base.glb",
  ],
  portrait: [
    "assets/models/girl_idle.glb",
    "assets/models/girl_base_rigged.glb",
    "assets/models/girl_base.glb",
  ],
};

function makeCozyMat(color, emissiveIntensity = 0.22) {
  const c = color instanceof THREE.Color ? color : new THREE.Color(color);
  return new THREE.MeshLambertMaterial({
    color: c,
    emissive: c.clone().multiplyScalar(0.38),
    emissiveIntensity,
  });
}

/** 去除 Tripo 灰绿偏色，映射到 Pastel 暖色 */
function remapPastelColor(src, role = "body") {
  if (role === "skin") return new THREE.Color(COLORS.skin);
  if (role === "hair") return new THREE.Color(COLORS.hair);
  if (role === "pack") return new THREE.Color(COLORS.pack);

  const c = src.clone();
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);

  const isGrayGreen =
    (hsl.h > 0.12 && hsl.h < 0.48 && hsl.s < 0.55) ||
    (c.g > c.r * 0.82 && c.g > c.b * 0.78 && c.r < 0.72);
  const isDesaturated = hsl.s < 0.28;

  if (isGrayGreen || isDesaturated) {
    hsl.h = role === "detail" ? 0.08 : 0.1;
    hsl.s = Math.max(hsl.s, 0.32);
  }
  hsl.l = Math.min(Math.max(hsl.l + 0.12, 0.52), 0.82);
  hsl.s = Math.min(Math.max(hsl.s, 0.24), 0.48);
  c.setHSL(hsl.h, hsl.s, hsl.l);

  if (role === "body") c.lerp(new THREE.Color(COLORS.body), 0.55);
  return c;
}

function guessMaterialRole(meshName = "", color) {
  const n = meshName.toLowerCase();
  if (/skin|face|head|hand|arm|leg|neck|foot|toe|finger/i.test(n)) return "skin";
  if (/hair|bang|ponytail|bun|hat|cap|straw/i.test(n)) return "hair";
  if (/bag|pack|backpack|satchel/i.test(n)) return "pack";
  if (/eye|pupil|lash|mouth|lip/i.test(n)) return "detail";
  const lum = color.r * 0.299 + color.g * 0.587 + color.b * 0.114;
  if (lum > 0.38 && lum < 0.78 && color.g > color.r * 0.85 && color.g > color.b * 0.85) {
    return "skin";
  }
  return "body";
}

function toCozyMaterial(mat, meshName = "") {
  if (!mat) return mat;
  const base = mat.color ? mat.color.clone() : new THREE.Color(COLORS.body);
  const role = guessMaterialRole(meshName, base);
  const pastel = remapPastelColor(base, role);
  const emissiveIntensity =
    role === "skin" ? 0.14 : role === "detail" ? 0.08 : role === "hair" ? 0.2 : 0.26;

  const cozy = new THREE.MeshLambertMaterial({
    color: pastel,
    map: mat.map || null,
    alphaMap: mat.alphaMap || null,
    transparent: mat.transparent || false,
    opacity: mat.opacity ?? 1,
    side: mat.side ?? THREE.FrontSide,
    emissive: pastel.clone().multiplyScalar(role === "skin" ? 0.28 : 0.42),
    emissiveIntensity,
  });
  if (cozy.map) cozy.map.colorSpace = THREE.SRGBColorSpace;
  mat.dispose?.();
  return cozy;
}

/** 音乐关背影 · Pastel chibi 占位（背包朝 +Z / 相机） */
export function makeProceduralGirl() {
  const g = new THREE.Group();
  g.userData.kind = "procedural-back";

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.28, 0.25, 4, 8),
    makeCozyMat(COLORS.body, 0.24)
  );
  body.position.y = 0.55;
  body.castShadow = true;

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 12, 12),
    makeCozyMat(COLORS.skin, 0.14)
  );
  head.position.y = 1.12;
  head.castShadow = true;

  const pack = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.36, 0.18),
    makeCozyMat(COLORS.pack, 0.18)
  );
  pack.position.set(0, 0.62, 0.22);
  pack.castShadow = true;

  const hat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 0.05, 12),
    makeCozyMat(COLORS.hat, 0.2)
  );
  hat.position.y = 1.38;

  const bunL = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 8, 8),
    makeCozyMat(COLORS.hat, 0.16)
  );
  bunL.position.set(-0.14, 1.22, 0.06);
  const bunR = bunL.clone();
  bunR.position.x = 0.14;

  g.add(body, head, pack, hat, bunL, bunR);
  alignModelFeetToGround(g);
  return { scene: g, animations: [] };
}

function applyCozyMaterialPass(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const next = mats.map((m) => toCozyMaterial(m, o.name));
    o.material = Array.isArray(o.material) ? next : next[0];
  });
}

/**
 * @param {string} url
 * @param {number} [w]
 * @param {number} [h]
 */
export async function loadSvgAsTexture(url, w = 512, h = 768) {
  const img = new Image();
  img.crossOrigin = "anonymous";
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = reject;
    img.src = url;
  });
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

/**
 * 音乐关专用 · 剧情立绘 billboard（Pastel 一致，避免 Tripo 侧视恐怖谷）
 * @param {{ height?: number }} [opts]
 */
export async function createMusicLevelBillboard(opts = {}) {
  const height = opts.height ?? 0.42;
  const aspect = 320 / 480;
  const width = height * aspect;
  const tex = await loadSvgAsTexture(STORY_CHARACTER_SVG);

  const group = new THREE.Group();
  group.userData.kind = "story-billboard";

  const rim = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 1.12, height * 1.06),
    new THREE.MeshBasicMaterial({
      color: 0xfff4ec,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  rim.position.set(0, height * 0.5, -0.025);
  rim.renderOrder = 998;

  const sprite = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      alphaTest: 0.06,
      depthWrite: true,
      side: THREE.DoubleSide,
    })
  );
  sprite.position.y = height * 0.5;
  sprite.renderOrder = 999;

  group.add(rim, sprite);
  group.userData.billboardMesh = sprite;
  group.userData.rimMesh = rim;
  group.userData.spriteHeight = height;
  return { scene: group, animations: [] };
}

async function loadGlb(url, { targetHeight = 1.6, yaw = 0, alignFeet = true } = {}) {
  const { GLTFLoader } = await import(
    "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js"
  );
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(url);
  applyCozyMaterialPass(gltf.scene);
  if (yaw) gltf.scene.rotation.y = yaw;
  const box = new THREE.Box3().setFromObject(gltf.scene);
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  const scale = targetHeight / maxDim;
  gltf.scene.scale.setScalar(scale);
  if (alignFeet) alignModelFeetToGround(gltf.scene);
  gltf.scene.traverse((o) => {
    if (o.isMesh) {
      o.renderOrder = 999;
      o.frustumCulled = false;
    }
  });
  return { scene: gltf.scene, animations: gltf.animations || [] };
}

/**
 * @param {'runner-back'|'portrait'} mode
 * @param {string} [modelUrl]
 * @param {{ targetHeight?: number }} [opts]
 */
export async function loadCharacterModel(mode = "runner-back", modelUrl = null, opts = {}) {
  const urls = modelUrl ? [modelUrl] : MODEL_CANDIDATES[mode] || MODEL_CANDIDATES["runner-back"];
  const isRunner = mode === "runner-back";
  const targetHeight = opts.targetHeight ?? (isRunner ? 0.5 : 1.35);
  for (const url of urls) {
    try {
      const loaded = await loadGlb(url, {
        targetHeight,
        yaw: isRunner ? RUNNER_FORWARD_YAW : 0,
        alignFeet: !isRunner,
      });
      console.info("[Character3D] loaded", url);
      return loaded;
    } catch {
      /* try next */
    }
  }
  console.info("[Character3D] using procedural fallback");
  const fallback = makeProceduralGirl();
  if (isRunner) {
    fallback.scene.rotation.y = RUNNER_FORWARD_YAW;
    fallback.scene.scale.setScalar(0.55);
    alignRunnerFeetToGround(fallback.scene, targetHeight * 0.55);
  }
  return fallback;
}

/**
 * @param {THREE.Group} container 角色容器（负责 bob / 摆动）
 * @param {THREE.Object3D} root 动画根节点
 * @param {THREE.AnimationClip[]} animations
 * @param {'runner-back'|'portrait'} mode
 */
export function createCharacterAnimator(container, root, animations, mode = "runner-back") {
  const mixer = animations?.length ? new THREE.AnimationMixer(root) : null;
  const actions = {};
  if (mixer) {
    for (const clip of animations) {
      actions[clip.name] = mixer.clipAction(clip);
    }
    Object.values(actions)[0]?.reset().fadeIn(0.2).play();
  }

  let clip = "auto";
  let rms = 0;
  let bob = 0;

  function playClip(name) {
    if (!mixer || !Object.keys(actions).length) return;
    const pick =
      name === "auto"
        ? Object.values(actions)[0]
        : actions[name] || Object.values(actions)[0];
    for (const a of Object.values(actions)) a.stop();
    pick.reset().fadeIn(0.2).play();
  }

  let isMoving = false;

  return {
    update({ dt = 0, rms: nextRms = rms, bob: nextBob = bob, singing, moving }) {
      rms = nextRms;
      bob = nextBob;
      if (mixer && (singing !== undefined || moving !== undefined)) {
        const hasWalk = Object.keys(actions).some((k) => /walk|run/i.test(k));
        const hasSing = Object.keys(actions).some((k) => /sing/i.test(k));
        const hasIdle = Object.keys(actions).some((k) => /idle|stand/i.test(k));
        isMoving = moving !== false && (moving === true || singing);
        let next = "auto";
        if (!isMoving && hasIdle) next = "idle";
        else if (isMoving && singing && hasSing) next = "sing";
        else if (isMoving && hasWalk) next = "walk";
        else if (!isMoving && hasIdle) next = "idle";
        if (next !== clip) {
          clip = next;
          const key = Object.keys(actions).find((k) => {
            if (next === "sing") return /sing/i.test(k);
            if (next === "walk") return /walk|run/i.test(k);
            if (next === "idle") return /idle|stand/i.test(k);
            return true;
          });
          if (key) playClip(key);
        }
      }
      if (mixer) mixer.update(!isMoving && clip === "idle" ? dt * 0.35 : dt);

      const t = performance.now() * 0.001;
      const bobAmp = mode === "runner-back" ? 0.012 : 0.02;
      const rawBob = Math.sin(t * (mode === "runner-back" ? 8 : 5)) * bobAmp;
      /* 跑步模式只向上颠，避免脚穿进路面 */
      const bobY = bob + (mode === "runner-back" ? Math.max(0, rawBob) : rawBob);
      container.position.y = bobY;

      if (mode === "runner-back" && !mixer) {
        container.rotation.z = Math.sin(t * 8) * 0.04 * (0.3 + rms);
      } else if (mode === "portrait" && !mixer) {
        container.rotation.y = Math.sin(t * 0.8) * 0.06;
      }
    },
  };
}

export class Character3D {
  /**
   * @param {object} opts
   * @param {HTMLCanvasElement} opts.canvas
   * @param {'runner-back'|'portrait'} [opts.mode]
   * @param {string} [opts.modelUrl]
   */
  constructor(opts) {
    this.canvas = opts.canvas;
    this.mode = opts.mode || "runner-back";
    this.modelUrl = opts.modelUrl || null;
    this.ready = false;
    this._rms = 0;
    this._bob = 0;
    this._swing = 0;
    this.clock = new THREE.Clock();

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.32;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    this.character = new THREE.Group();
    this.scene.add(this.character);

    const hemi = new THREE.HemisphereLight(0xfff8f0, 0xb8d4e3, 1.35);
    this.scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffe6c8, 1.2);
    key.position.set(2, 5, 4);
    key.castShadow = true;
    key.shadow.mapSize.set(512, 512);
    this.scene.add(key);
    const fill = new THREE.DirectionalLight(0xb8d4e3, 0.45);
    fill.position.set(-3, 2, -2);
    this.scene.add(fill);

    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(1.2, 24),
      new THREE.ShadowMaterial({ opacity: 0.18 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0.01;
    ground.receiveShadow = true;
    this.scene.add(ground);

    this._applyCamera();
    this.animator = null;
  }

  _applyCamera() {
    if (this.mode === "runner-back") {
      this.camera.fov = 38;
      this.camera.position.set(0.35, 0.88, 4.35);
      this.camera.lookAt(0, 0.62, -1.2);
      this.character.rotation.y = 0;
      this.character.scale.setScalar(0.42);
    } else {
      this.camera.fov = 42;
      this.camera.position.set(0, 1.05, 2.45);
      this.camera.lookAt(0, 0.85, 0);
      this.character.rotation.y = 0;
      this.character.scale.setScalar(1.35);
    }
    this.camera.updateProjectionMatrix();
  }

  async init() {
    const loaded = await loadCharacterModel(this.mode, this.modelUrl);
    this.character.add(loaded.scene);
    this.animator = createCharacterAnimator(this.character, loaded.scene, loaded.animations, this.mode);
    this.ready = true;
  }

  resize(w, h) {
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /**
   * @param {{ rms?: number, bob?: number, swing?: number, clip?: string, singing?: boolean }} params
   */
  update(params = {}) {
    this._rms = params.rms ?? this._rms;
    this._bob = params.bob ?? this._bob;
    this._swing = params.swing ?? this._swing;

    if (this.animator) {
      this.animator.update({
        dt: this.clock.getDelta(),
        rms: this._rms,
        bob: this._bob,
        singing: params.singing,
      });
    }
  }

  render() {
    if (!this.ready) return;
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.renderer.dispose();
  }
}
