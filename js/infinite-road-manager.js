/**
 * Melody Miles · 无限彩虹跑道
 * 按玩家前进 (-Z) 动态生成/销毁路段，含草地、边线、随机装饰
 */

import * as THREE from "three";
import { attachTreeSparkles } from "./melody-miles-dreamy.js?v=27";

export const PATH_WIDTH = 5.0;
export const ROAD_HALF_WIDTH = PATH_WIDTH * 0.5;
export const SIDE_PROP_MIN_OFFSET = 3.5;
export const ROAD_THICKNESS = 0.2;
/** 路面 Box 顶面 = ROAD_THICKNESS；角色脚底对齐顶面 */
export const ROAD_SURFACE_Y = ROAD_THICKNESS + 0.008;

/** 跑道 6 色 · 静态横向彩虹，颜色不随声音变化 */
const PATH_COLORS = [
  0xf4a698, 0xf2a65a, 0xf5d547, 0x81c995, 0x5b8fd9, 0x9b6ed4,
];

/** 跑道横向偏移 — 轻微 S 弯 */
export function pathX(z) {
  return Math.sin(z * 0.042 + 0.3) * 1.6 + Math.sin(z * 0.014) * 0.5;
}

export function pathTangent(z) {
  const dx =
    Math.cos(z * 0.042 + 0.3) * 1.6 * 0.042 + Math.cos(z * 0.014) * 0.014 * 0.5;
  return Math.atan2(dx, 1);
}

function pathColorIndex(segmentIndex) {
  return ((segmentIndex % PATH_COLORS.length) + PATH_COLORS.length) % PATH_COLORS.length;
}

function makeRoadMaterial(colorIndex) {
  const hex = PATH_COLORS[pathColorIndex(colorIndex)];
  return new THREE.MeshStandardMaterial({
    color: hex,
    emissive: hex,
    emissiveIntensity: 0.11,
    roughness: 0.52,
    metalness: 0.02,
    transparent: false,
    opacity: 1,
    flatShading: true,
  });
}

const GRASS_MAT = new THREE.MeshStandardMaterial({
  color: 0xa8e6a3,
  roughness: 0.88,
  flatShading: true,
  emissive: 0xa8e6a3,
  emissiveIntensity: 0.04,
});

const EDGE_MAT = new THREE.MeshBasicMaterial({ color: 0xffffff });

/** @param {number} [scale=1] */
export function createQuickTree(scale = 1) {
  const g = new THREE.Group();
  g.userData = { swayPhase: Math.random() * Math.PI * 2, kind: "tree" };

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06 * scale, 0.09 * scale, 0.5 * scale, 6),
    new THREE.MeshStandardMaterial({ color: 0x8d6e63, roughness: 0.9, flatShading: true })
  );
  trunk.position.y = 0.25 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  const leaf = new THREE.Mesh(
    new THREE.SphereGeometry(0.38 * scale, 8, 8),
    new THREE.MeshStandardMaterial({
      color: 0xa8e6a3,
      roughness: 0.75,
      flatShading: true,
      emissive: 0xa8e6a3,
      emissiveIntensity: 0.06,
    })
  );
  leaf.position.y = 0.62 * scale;
  leaf.castShadow = true;
  g.add(leaf);

  attachTreeSparkles(g);
  return g;
}

export function createQuickBush() {
  const g = new THREE.Group();
  g.userData = { swayPhase: Math.random() * Math.PI * 2, kind: "bush" };
  for (let i = 0; i < 3; i++) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.22 + i * 0.04, 8, 8),
      new THREE.MeshStandardMaterial({
        color: 0xa8e6a3,
        emissive: 0xa8e6a3,
        emissiveIntensity: 0.06,
        roughness: 0.72,
        flatShading: true,
      })
    );
    puff.position.set(i * 0.18 - 0.18, 0.14 + i * 0.06, 0);
    puff.castShadow = true;
    g.add(puff);
  }
  return g;
}

export function createQuickFlower() {
  const g = new THREE.Group();
  g.userData = { swayPhase: Math.random() * Math.PI * 2, kind: "flower" };
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.02, 0.18, 5),
    new THREE.MeshStandardMaterial({ color: 0x81c995, flatShading: true })
  );
  stem.position.y = 0.09;
  g.add(stem);

  const colors = [0xf4a698, 0xf5d547, 0xffd6e8, 0x9b6ed4];
  const petal = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 6, 6),
    new THREE.MeshStandardMaterial({
      color: colors[Math.floor(Math.random() * colors.length)],
      emissive: 0xfff0e0,
      emissiveIntensity: 0.15,
      flatShading: true,
    })
  );
  petal.position.y = 0.2;
  g.add(petal);
  return g;
}

const SHARED_MATS = new Set([GRASS_MAT, EDGE_MAT]);

function disposeObject3D(obj) {
  obj.traverse((child) => {
    if (child.geometry) child.geometry.dispose();
    if (child.material) {
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const m of mats) {
        if (SHARED_MATS.has(m)) continue;
        m.dispose?.();
      }
    }
  });
}

export class InfiniteRoadManager {
  /**
   * @param {THREE.Group} world
   * @param {{
   *   segmentLength?: number,
   *   generateAhead?: number,
   *   destroyBehind?: number,
   *   playerStartZ?: number,
   * }} [options]
   */
  constructor(world, options = {}) {
    this.world = world;
    this.segmentLength = options.segmentLength ?? 4;
    this.generateAhead = options.generateAhead ?? 30;
    this.destroyBehind = options.destroyBehind ?? 10;
    this.playerStartZ = options.playerStartZ ?? 0.2;
    /** 累计前进距离（正值 = 向 -Z 跑了多远） */
    this.travel = 0;
    /** @type {Map<number, THREE.Group>} */
    this.segments = new Map();
    /** @type {THREE.Object3D[]} */
    this.decorations = [];
    this.roadGroup = new THREE.Group();
    this.world.add(this.roadGroup);
  }

  get playerZ() {
    return this.playerStartZ - this.travel;
  }

  /** @param {number} deltaTravel */
  update(deltaTravel) {
    if (deltaTravel > 0) this.travel += deltaTravel;

    const playerIdx = this._playerSegmentIndex();
    const minIdx = playerIdx - this.destroyBehind;
    const maxIdx = playerIdx + this.generateAhead;

    for (let i = minIdx; i <= maxIdx; i++) {
      if (!this.segments.has(i)) this._createSegment(i);
    }

    for (const idx of [...this.segments.keys()]) {
      if (idx < minIdx || idx > maxIdx) this._destroySegment(idx);
    }
  }

  _playerSegmentIndex() {
    const pz = this.playerZ;
    return Math.floor((-pz - this.segmentLength * 0.5) / this.segmentLength);
  }

  _segmentCenterZ(index) {
    return -index * this.segmentLength - this.segmentLength * 0.5;
  }

  /** @param {number} index */
  _createSegment(index) {
    const z = this._segmentCenterZ(index);
    const group = new THREE.Group();
    group.userData = { segmentIndex: index, breathePhase: index * 0.72 };

    /* 草地 — 宽覆盖，接收阴影 */
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(42, this.segmentLength + 1.2),
      GRASS_MAT
    );
    grass.rotation.x = -Math.PI / 2;
    grass.position.y = 0.001;
    grass.receiveShadow = true;
    group.add(grass);

    /* 彩虹路面 — BoxGeometry 厚度 0.2，顶面 y=0.2 */
    const roadMat = makeRoadMaterial(index);
    const road = new THREE.Mesh(
      new THREE.BoxGeometry(PATH_WIDTH, ROAD_THICKNESS, this.segmentLength),
      roadMat
    );
    road.position.y = ROAD_THICKNESS * 0.5;
    road.castShadow = true;
    road.receiveShadow = true;
    group.userData.roadMesh = road;
    group.add(road);

    /* 白色边线 */
    const edgeH = ROAD_THICKNESS * 0.92;
    const edgeGeo = new THREE.BoxGeometry(0.04, edgeH, this.segmentLength * 0.98);
    const leftEdge = new THREE.Mesh(edgeGeo, EDGE_MAT);
    leftEdge.position.set(-PATH_WIDTH * 0.5 + 0.02, ROAD_THICKNESS * 0.5, 0);
    const rightEdge = new THREE.Mesh(edgeGeo, EDGE_MAT);
    rightEdge.position.set(PATH_WIDTH * 0.5 - 0.02, ROAD_THICKNESS * 0.5, 0);
    group.add(leftEdge, rightEdge);

    this._addDecorations(group, index, z);

    group.position.set(pathX(z), 0, z);
    group.rotation.y = pathTangent(z);
    this.roadGroup.add(group);
    this.segments.set(index, group);
  }

  /** @param {THREE.Group} group @param {number} index @param {number} z */
  _addDecorations(group, index, z) {
    if (index < 1) return;

    for (const side of [-1, 1]) {
      const roll = Math.random();
      const lateral = SIDE_PROP_MIN_OFFSET + 0.5 + Math.random() * 3.5;
      const offsetZ = (Math.random() - 0.5) * this.segmentLength * 0.6;
      const px = side * lateral;

      let deco;
      if (roll < 0.38) {
        deco = createQuickTree(0.65 + Math.random() * 0.45);
      } else if (roll < 0.72) {
        deco = createQuickBush();
      } else {
        deco = createQuickFlower();
      }

      deco.position.set(px, 0, offsetZ);
      deco.rotation.y = (Math.random() - 0.5) * 0.5 + (side > 0 ? -0.25 : 0.25);
      group.add(deco);
      this.decorations.push(deco);
    }

    /* 偶尔在更远处加第二排 */
    if (Math.random() < 0.35) {
      const side = Math.random() < 0.5 ? -1 : 1;
      const lateral = SIDE_PROP_MIN_OFFSET + 4 + Math.random() * 3;
      const deco = Math.random() < 0.5 ? createQuickTree(0.5 + Math.random() * 0.3) : createQuickBush();
      deco.position.set(side * lateral, 0, (Math.random() - 0.5) * 2);
      deco.rotation.y = (Math.random() - 0.5) * 0.4;
      group.add(deco);
      this.decorations.push(deco);
    }
  }

  /** @param {number} index */
  _destroySegment(index) {
    const group = this.segments.get(index);
    if (!group) return;

    for (let i = this.decorations.length - 1; i >= 0; i--) {
      if (group.children.includes(this.decorations[i])) {
        this.decorations.splice(i, 1);
      }
    }

    this.roadGroup.remove(group);
    disposeObject3D(group);
    this.segments.delete(index);
  }

  /** 供 update 循环做 emissive 呼吸 */
  getRoadMeshes() {
    const meshes = [];
    for (const seg of this.segments.values()) {
      if (seg.userData.roadMesh) meshes.push(seg);
    }
    return meshes;
  }

  dispose() {
    for (const idx of [...this.segments.keys()]) this._destroySegment(idx);
    this.world.remove(this.roadGroup);
    this.decorations = [];
  }
}
