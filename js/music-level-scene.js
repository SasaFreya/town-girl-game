/**
 * 音乐关卡 · Melody Miles
 * 半透明 Pastel 横向彩虹条带路 · 粉彩城 · 哼唱驱动向前跑
 * 氛围参考 Farewell Beach（梦境、纵深、极简）— 美术身份严格 §C
 */

import * as THREE from "three";
import {
  loadCharacterModel,
  createCharacterAnimator,
  alignRunnerFeetToGround,
} from "./character-3d.js?v=27";
import { tryLoadGlb, normalizeToSize } from "./prop-loader.js?v=4";
import {
  createBloomComposer,
  createDustParticles,
  createCharacterHalo,
  updateDustParticles,
  updateCharacterHalo,
  updateTreeSparkles,
  buildSkylineArc,
} from "./melody-miles-dreamy.js?v=27";
import {
  InfiniteRoadManager,
  pathX,
  pathTangent,
  ROAD_SURFACE_Y,
  ROAD_HALF_WIDTH,
} from "./infinite-road-manager.js?v=27";

/** 轻微俯视追尾镜头 — 比纯身后更低压迫感 */
const CAM_HEIGHT = 2.85;
const CAM_BACK = 6.2;
const CAM_LOOK_AHEAD = 12;

const RMS_FLOOR = 0.004;
const RMS_RANGE = 0.08;
const DRIVE_THRESHOLD = 0.006;
const SPEED_MIN = 0.0012;
const SPEED_GAIN = 0.009;
const SPEED_CAP = 0.011;

/** @returns {{ speed: number, voiceDrive: number, normRms: number }} */
export function computeVoiceSpeed(rms = 0, pitchActivity = 0) {
  const normRms = Math.max(0, Math.min(1, (rms - RMS_FLOOR) / RMS_RANGE));
  const voiceDrive = Math.min(1, normRms * 0.82 + pitchActivity * 0.28);
  if (voiceDrive < DRIVE_THRESHOLD) {
    return { speed: 0, voiceDrive, normRms };
  }
  const speed = Math.min(SPEED_CAP, SPEED_MIN + voiceDrive * SPEED_GAIN);
  return { speed, voiceDrive, normRms };
}

/* ── Melody Miles 品牌色 ── */
const BRAND = {
  coral: 0xf4a698,
  mint: 0xa8e6a3,
  cream: 0xfdf8f0,
  skyTop: 0xa8d5ff,
  skyHorizon: 0xffd6e8,
  fog: 0xb8e6ff,
  cloudPink: 0xffe4f0,
};

const ROAD_EDGE_MARGIN = 0.35;
const FOG_COLOR = 0xb8e6ff;

/** @returns {boolean} */
export function isWebGLAvailable() {
  try {
    const probe = document.createElement("canvas");
    return !!(
      probe.getContext("webgl2") ||
      probe.getContext("webgl") ||
      probe.getContext("experimental-webgl")
    );
  } catch {
    return false;
  }
}

export class MelodyMilesScene {
  /** @param {HTMLCanvasElement} canvas */
  constructor(canvas) {
    this.canvas = canvas;
    this.ready = false;
    this.assetsLoaded = false;
    this.webglError = null;
    this.scroll = 0;
    this._speed = 0;
    this._rms = 0;
    this._bob = 0;
    this._singing = false;
    this._moving = false;
    this._pitchActivity = 0;
    this.clock = new THREE.Clock();

    if (!isWebGLAvailable()) {
      this.webglError = new Error("WebGL unavailable");
      console.warn("[MelodyMiles] WebGL unavailable");
      return;
    }

    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
      this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.15;
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.setClearColor(FOG_COLOR, 1);

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(FOG_COLOR);
      this.scene.fog = new THREE.Fog(FOG_COLOR, 20, 150);

      this.camera = new THREE.PerspectiveCamera(48, 1, 0.1, 1000);
      /* 第三人称 · 略俯视：相机偏高偏后，看向前方路面 */
      this.camera.position.set(0.35, CAM_HEIGHT, CAM_BACK);
      this.camera.lookAt(0.15, ROAD_SURFACE_Y + 0.08, -CAM_LOOK_AHEAD);

      this.world = new THREE.Group();
      this.scene.add(this.world);

      this.clouds = [];
      this.cityGroup = null;
      this.cityBaseZ = -52;
      this.cityBuildings = [];
      this.petals = null;
      this.dust = null;
      this.singSparks = null;
      this.characterHalo = null;
      this.composer = null;
      this.pathSurfaceY = ROAD_SURFACE_Y;
      this.rimLight = null;
      this.infiniteRoad = null;
      this.travel = 0;

      this.characterRoot = new THREE.Group();
      this.characterRoot.renderOrder = 999;
      this.world.add(this.characterRoot);
      this.character = new THREE.Group();
      this.characterRoot.add(this.character);
      this.animator = null;

      this._buildSky();
      this._buildLights();
      this.infiniteRoad = new InfiniteRoadManager(this.world, {
        segmentLength: 4,
        generateAhead: 30,
        destroyBehind: 10,
        playerStartZ: 0.2,
      });
      this.infiniteRoad.update(0);
      console.info("[MelodyMiles] InfiniteRoadManager initialized");
      this._buildClouds();
      this._buildPetals();
      this.dust = createDustParticles(this.world, 200);
      this._buildSingSparks();
      this.characterHalo = createCharacterHalo(this.characterRoot);

      /* 天空/彩虹跑道立即可渲染，不等待 GLB */
      this.ready = true;
      this._initBloom();
    } catch (err) {
      this.webglError = err;
      console.warn("[MelodyMiles] WebGL init failed:", err);
    }
  }

  _buildSky() {
    const geo = new THREE.SphereGeometry(80, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      fog: false,
      uniforms: {
        topColor: { value: new THREE.Color(BRAND.skyTop) },
        horizonColor: { value: new THREE.Color(FOG_COLOR) },
      },
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vPos = (modelMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        varying vec3 vPos;
        void main() {
          float h = normalize(vPos).y;
          float t = clamp(pow(max(h + 0.06, 0.0), 0.65), 0.0, 1.0);
          gl_FragColor = vec4(mix(horizonColor, topColor, t), 1.0);
        }
      `,
    });
    const sky = new THREE.Mesh(geo, mat);
    sky.position.y = -3;
    sky.renderOrder = -1000;
    this.world.add(sky);
  }

  async _initBloom() {
    try {
      const w = this.canvas.clientWidth || 800;
      const h = this.canvas.clientHeight || 450;
      const result = await createBloomComposer(this.renderer, this.scene, this.camera, {
        width: w,
        height: h,
        clearColor: FOG_COLOR,
      });
      if (result?.composer) {
        this.composer = result.composer;
        console.info("[MelodyMiles] UnrealBloomPass enabled (strength 0.4)");
      }
    } catch (err) {
      console.warn("[MelodyMiles] Bloom init failed, fallback to direct render:", err);
    }
  }

  _buildLights() {
    const ambient = new THREE.AmbientLight(0xfff0e8, 0.68);
    this.scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0x87ceeb, 0xa8e6a3, 0.45);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff0e0, 1.0);
    sun.position.set(20, 50, 20);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0005;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 200;
    sun.shadow.camera.left = -30;
    sun.shadow.camera.right = 30;
    sun.shadow.camera.top = 50;
    sun.shadow.camera.bottom = -10;
    sun.shadow.camera.updateProjectionMatrix();
    this.sunLight = sun;
    this.scene.add(sun);
    this.scene.add(sun.target);

    const fill = new THREE.DirectionalLight(0xa8d5ff, 0.32);
    fill.position.set(-6, 5, 8);
    this.scene.add(fill);

    this.rimLight = new THREE.DirectionalLight(0xffe6c8, 0.65);
    this.rimLight.position.set(-1.5, 2.2, 6.5);
    this.scene.add(this.rimLight);
    this.scene.add(this.rimLight.target);
  }

  async _buildCity() {
    this.cityGroup = new THREE.Group();
    this.cityGroup.position.set(0, 0, this.cityBaseZ);
    this.world.add(this.cityGroup);

    const arc = buildSkylineArc(0);
    arc.children.forEach((b) => {
      this.cityBuildings.push(b);
    });
    this.cityGroup.add(arc);

    const boostPastel = (root, emissiveBoost = 0.12) => {
      root.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          if (m.color) {
            const hsl = { h: 0, s: 0, l: 0 };
            m.color.getHSL(hsl);
            hsl.s = Math.min(hsl.s + 0.08, 0.72);
            hsl.l = Math.min(hsl.l + 0.06, 0.78);
            m.color.setHSL(hsl.h, hsl.s, hsl.l);
          }
          if (m.emissive) {
            m.emissiveIntensity = Math.max(m.emissiveIntensity ?? 0, emissiveBoost);
          } else if (m.color) {
            m.emissive = m.color.clone();
            m.emissiveIntensity = emissiveBoost;
          }
          m.metalness = 0;
          m.roughness = Math.max(m.roughness ?? 0.8, 0.75);
        }
        o.castShadow = true;
      });
    };

    const skyline = [
      { url: "assets/models/props/prop_candy_tower.glb", x: -8, z: 0.4, h: 3.4 },
      { url: "assets/models/props/prop_cloud_building.glb", x: -4.5, z: -0.2, h: 2.6 },
      { url: "assets/models/props/prop_donut_building.glb", x: 0, z: -1.2, h: 2.8, landmark: true },
      { url: "assets/models/props/prop_tower.glb", x: 2, z: 0.1, h: 4.2 },
      { url: "assets/models/props/prop_donut_house.glb", x: 5.5, z: 0.3, h: 3.2 },
      { url: "assets/models/props/prop_candy_tower.glb", x: 9, z: -0.1, h: 2.4 },
    ];

    for (const spec of skyline) {
      const glb = await tryLoadGlb(spec.url);
      if (!glb) continue;
      const node = glb.scene.clone(true);
      normalizeToSize(node, spec.h);
      node.position.set(spec.x, 0, spec.z);
      boostPastel(node, spec.landmark ? 0.18 : 0.12);
      node.userData = { swayPhase: Math.random() * Math.PI * 2, baseX: spec.x };
      this.cityBuildings.push(node);
      this.cityGroup.add(node);
      console.info("[MelodyMiles] skyline GLB", spec.url.split("/").pop());
    }
  }

  _buildClouds() {
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: BRAND.cloudPink,
      emissiveIntensity: 0.35,
      roughness: 0.92,
      flatShading: true,
      transparent: true,
      opacity: 0.9,
    });

    const positions = [
      [-12, 6.5, -28],
      [10, 7.2, -35],
      [-6, 5.8, -42],
      [14, 6, -18],
      [0, 7.5, -50],
      [-8, 6.8, -12],
    ];

    for (const [x, y, z] of positions) {
      const g = new THREE.Group();
      const puffCount = 3 + Math.floor(Math.random() * 3);
      g.userData = {
        baseY: y,
        baseX: x,
        baseZ: z,
        phase: Math.random() * Math.PI * 2,
        rotSpeed: 0.0002 + Math.random() * 0.0003,
      };
      for (let i = 0; i < puffCount; i++) {
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(0.5 + i * 0.12 + Math.random() * 0.08, 8, 8),
          cloudMat
        );
        puff.position.set(i * 0.65 - puffCount * 0.25, i * 0.1, i * 0.18 - 0.1);
        g.add(puff);
      }
      g.position.set(x, y, z);
      this.clouds.push(g);
      this.world.add(g);
    }
  }

  _buildPetals() {
    const count = 80;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 18;
      pos[i * 3 + 1] = 0.5 + Math.random() * 4.5;
      pos[i * 3 + 2] = -3 - Math.random() * 45;
      phases[i] = Math.random() * Math.PI * 2;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.userData.phases = phases;
    geo.userData.basePos = pos.slice();

    this.petalMat = new THREE.PointsMaterial({
      color: BRAND.coral,
      size: 0.08,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.petals = new THREE.Points(geo, this.petalMat);
    this.world.add(this.petals);
  }

  _buildSingSparks() {
    const count = 48;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 1.2;
      pos[i * 3 + 1] = 0.4 + Math.random() * 0.8;
      pos[i * 3 + 2] = -0.2 - Math.random() * 0.6;
      phases[i] = Math.random() * Math.PI * 2;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.userData.phases = phases;
    geo.userData.basePos = pos.slice();

    this.sparkMat = new THREE.PointsMaterial({
      color: BRAND.coral,
      size: 0.06,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.singSparks = new THREE.Points(geo, this.sparkMat);
    this.singSparks.visible = false;
    this.characterRoot.add(this.singSparks);
  }

  async _buildCharacter() {
    const targetHeight = 0.48;
    const loaded = await loadCharacterModel("runner-back", null, { targetHeight });
    this.character.clear();
    this.character.add(loaded.scene);
    /* 脚底 local y≈0，characterRoot.y = 路面顶面 */
    alignRunnerFeetToGround(loaded.scene, targetHeight);
    this.pathSurfaceY = ROAD_SURFACE_Y;
    /* 确保无 billboard lookAt — 固定背对相机 */
    this.character.rotation.set(0, 0, 0);
    this.animator = createCharacterAnimator(
      this.character,
      loaded.scene,
      loaded.animations,
      "runner-back"
    );
    this.character.traverse((o) => {
      if (o.isMesh) {
        o.renderOrder = 999;
        o.frustumCulled = false;
      }
    });
  }

  async init() {
    const ASSET_TIMEOUT_MS = 15000;
    const withTimeout = (promise, label) =>
      Promise.race([
        promise,
        new Promise((_, reject) => {
          setTimeout(() => reject(new Error(`${label} timeout`)), ASSET_TIMEOUT_MS);
        }),
      ]);

    try {
      await withTimeout(
        Promise.all([this._buildCity()]).then(() => this._buildCharacter()),
        "MelodyMiles assets"
      );
      this.assetsLoaded = true;
    } catch (err) {
      console.warn("[MelodyMiles] asset load partial/fallback:", err);
      try {
        await this._buildCharacter();
      } catch (charErr) {
        console.warn("[MelodyMiles] character fallback failed:", charErr);
      }
    }
  }

  /** @deprecated kept for import compat */
  async loadAssets() {
    await this.init();
  }

  resize(w, h) {
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.composer?.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  tick(speed = 0) {
    const dz = speed > 0 ? speed * 16 : 0;
    if (speed > 0) {
      this.scroll += speed;
      this.travel = this.scroll * 16;
      this.infiniteRoad?.update(dz);
    }

    const travel = this.travel;

    /* 阴影相机跟随玩家 */
    if (this.sunLight && this.characterRoot) {
      const pz = this.infiniteRoad?.playerZ ?? 0.2;
      this.sunLight.target.position.set(0, 0, pz - 20);
      this.sunLight.target.updateMatrixWorld();
    }

    for (const cloud of this.clouds) {
      const baseZ = cloud.userData.baseZ ?? cloud.position.z;
      cloud.position.z = baseZ + travel * 0.15;
    }

    if (this.petals) {
      const arr = this.petals.geometry.attributes.position.array;
      const base = this.petals.geometry.userData.basePos;
      if (base) {
        for (let i = 0; i < base.length / 3; i++) {
          arr[i * 3 + 2] = base[i * 3 + 2] + travel * 0.65;
        }
        this.petals.geometry.attributes.position.needsUpdate = true;
      }
    }
  }

  /**
   * @param {{ rms?: number, bob?: number, singing?: boolean, moving?: boolean, pitchActivity?: number }} opts
   */
  update(opts = {}) {
    this._rms = opts.rms ?? this._rms;
    this._bob = opts.bob ?? this._bob;
    this._singing = opts.singing ?? this._singing;
    this._pitchActivity = opts.pitchActivity ?? this._pitchActivity ?? 0;

    const { speed, voiceDrive } = computeVoiceSpeed(this._rms, this._pitchActivity);
    this._speed = speed;
    this._moving = opts.moving ?? speed > 0;
    this.tick(speed);

    const dt = this.clock.getDelta();
    const t = performance.now() * 0.001;

    if (this.character) {
      const idleBob = Math.max(0, Math.sin(t * 2.0)) * 0.008 + this._bob;
      let idleSway = Math.sin(t * 1.6) * 0.018 * (this._moving ? 0.6 : 1);
      const walkBob = this._moving
        ? Math.max(0, Math.sin(t * 8.5)) * 0.014 * (0.35 + this._rms)
        : 0;
      const breathe = 1 + Math.sin(t * 2.8) * 0.012 + this._rms * 0.018;
      const cz = this.infiniteRoad?.playerZ ?? 0.2;
      const pathCenterX = pathX(cz);
      const maxSway = ROAD_HALF_WIDTH - ROAD_EDGE_MARGIN;
      idleSway = Math.max(-maxSway, Math.min(maxSway, idleSway));
      const cy = this.pathSurfaceY + idleBob + walkBob;
      this.characterRoot.position.set(pathCenterX + idleSway, cy, cz);
      this.characterRoot.rotation.y = pathTangent(cz) + idleSway * 0.35;

      this.character.scale.set(breathe, breathe, breathe);
      updateCharacterHalo(this.characterHalo, this._moving, t);

      if (this.animator) {
        this.animator.update({
          dt,
          rms: this._rms,
          bob: 0,
          singing: this._singing,
          moving: this._moving,
        });
      }
    }

    if (this.rimLight && this.characterRoot) {
      const p = this.characterRoot.position;
      this.rimLight.position.set(p.x - 1.2, p.y + 1.8, p.z + 5.5);
      this.rimLight.target.position.set(p.x, p.y + 0.55, p.z - 0.5);
    }

    const camBob = this._moving ? Math.sin(t * 6.5) * 0.008 : Math.sin(t * 1.8) * 0.004;
    const p = this.characterRoot.position;
    this.camera.position.set(
      p.x * 0.22 + 0.12,
      CAM_HEIGHT + camBob + this._bob * 0.12,
      p.z + CAM_BACK
    );
    this.camera.lookAt(
      p.x * 0.85,
      this.pathSurfaceY + 0.12 + camBob * 0.15,
      p.z - CAM_LOOK_AHEAD
    );

    for (const deco of this.infiniteRoad?.decorations ?? []) {
      const phase = deco.userData.swayPhase ?? 0;
      deco.rotation.z = Math.sin(t * 1.0 + phase) * 0.028 * (1 + this._rms * 0.45);
      deco.rotation.x = Math.sin(t * 0.7 + phase) * 0.012;
      if (deco.userData.kind === "tree") updateTreeSparkles(deco, t);
    }

    for (const seg of this.infiniteRoad?.getRoadMeshes() ?? []) {
      const mesh = seg.userData.roadMesh;
      const phase = seg.userData.breathePhase ?? 0;
      if (mesh?.material) {
        mesh.material.emissiveIntensity = 0.18 + Math.sin(t * 1.3 + phase) * 0.07;
      }
    }

    updateDustParticles(this.dust, t, this.travel);

    for (const cloud of this.clouds) {
      const phase = cloud.userData.phase ?? 0;
      const baseX = cloud.userData.baseX ?? cloud.position.x;
      cloud.position.y = cloud.userData.baseY + Math.sin(t * 0.4 + phase) * 0.18;
      cloud.position.x = baseX + Math.sin(t * 0.15 + phase) * 0.35;
      cloud.rotation.y += cloud.userData.rotSpeed ?? 0.00025;
    }

    if (this.cityGroup) {
      this.cityGroup.position.y = Math.sin(t * 0.55) * 0.008;
      for (const b of this.cityBuildings) {
        const phase = b.userData.swayPhase ?? 0;
        const baseX = b.userData.baseX ?? b.position.x;
        b.position.x = baseX + Math.sin(t * 0.35 + phase) * 0.04 * (1 + this._rms * 0.2);
      }
    }

    if (this.petals) {
      const voiceBoost = Math.min(1, this._rms * 8 + (this._singing ? 0.25 : 0));
      this.petalMat.opacity = 0.28 + Math.sin(t * 1.4) * 0.08 + voiceBoost * 0.35;
      this.petalMat.size = 0.06 + voiceBoost * 0.06;
      const arr = this.petals.geometry.attributes.position.array;
      const phases = this.petals.geometry.userData.phases;
      for (let i = 0; i < phases.length; i++) {
        arr[i * 3 + 1] += (Math.sin(t * 0.7 + phases[i]) * 0.0006 + voiceBoost * 0.0004);
      }
      this.petals.geometry.attributes.position.needsUpdate = true;
    }

    if (this.singSparks && this.sparkMat) {
      const active = this._moving && (this._singing || voiceDrive > 0.05);
      this.singSparks.visible = active;
      this.sparkMat.opacity = active ? Math.min(0.9, 0.3 + voiceDrive * 0.55 + this._rms * 3) : 0;
      if (active) {
        const arr = this.singSparks.geometry.attributes.position.array;
        const base = this.singSparks.geometry.userData.basePos;
        const phases = this.singSparks.geometry.userData.phases;
        for (let i = 0; i < phases.length; i++) {
          arr[i * 3] = base[i * 3] + Math.sin(t * 5 + phases[i]) * 0.15;
          arr[i * 3 + 1] = base[i * 3 + 1] + Math.abs(Math.sin(t * 4 + phases[i])) * 0.12;
          arr[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 3 + phases[i]) * 0.08;
        }
        this.singSparks.geometry.attributes.position.needsUpdate = true;
      }
    }

    this._voiceDrive = voiceDrive;
  }

  /** @returns {number} 0..1 当前开嗓驱动强度 */
  get voiceDrive() {
    return this._voiceDrive ?? 0;
  }

  render() {
    if (!this.ready || !this.renderer || !this.scene || !this.camera) return;
    try {
      this.renderer.setClearColor(FOG_COLOR, 1);
      this.renderer.clear();
      if (this.composer) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }
    } catch (err) {
      console.warn("[MelodyMiles] composer.render failed, fallback:", err);
      this.composer = null;
      this.renderer.clear();
      this.renderer.render(this.scene, this.camera);
    }
  }

  dispose() {
    this.infiniteRoad?.dispose();
    this.renderer?.dispose();
  }
}

/** @deprecated alias */
export const PastelRunnerScene = MelodyMilesScene;
