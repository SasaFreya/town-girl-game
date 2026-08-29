/**
 * Melody Miles · 梦境视觉层
 * Bloom / 粒子 / 角色光晕 / 路边道具程序化占位
 */

import * as THREE from "three";

const POSTFX_CDN = "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/";

/** @returns {Promise<{ composer: import('three/examples/jsm/postprocessing/EffectComposer.js').EffectComposer, bloomEnabled: boolean } | null>} */
export async function createBloomComposer(renderer, scene, camera, size) {
  try {
    const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }] = await Promise.all([
      import(`${POSTFX_CDN}postprocessing/EffectComposer.js`),
      import(`${POSTFX_CDN}postprocessing/RenderPass.js`),
      import(`${POSTFX_CDN}postprocessing/UnrealBloomPass.js`),
    ]);

    const clearColor = size?.clearColor ?? 0xb8e6ff;
    const composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    renderPass.clearColor = new THREE.Color(clearColor);
    renderPass.clearAlpha = 1;
    composer.addPass(renderPass);

    const bloom = new UnrealBloomPass(
      new THREE.Vector2(size.width, size.height),
      0.4,
      0.35,
      0.82
    );
    composer.addPass(bloom);

    return { composer, bloomEnabled: true };
  } catch (err) {
    console.warn("[MelodyMiles] Bloom postprocessing unavailable:", err);
    return null;
  }
}

/** @param {THREE.Group} world */
export function createDustParticles(world, count = 200) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 22;
    pos[i * 3 + 1] = 0.15 + Math.random() * 5.5;
    pos[i * 3 + 2] = -2 - Math.random() * 50;
    phases[i] = Math.random() * Math.PI * 2;
    speeds[i] = 0.15 + Math.random() * 0.35;
  }

  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.userData = { phases, speeds, basePos: pos.slice() };

  const mat = new THREE.PointsMaterial({
    color: 0xfff8e7,
    size: 0.045,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geo, mat);
  world.add(points);
  return { points, mat };
}

/** @param {THREE.Group} parent */
export function createCharacterHalo(parent) {
  const g = new THREE.Group();
  g.visible = false;

  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 16, 12),
    new THREE.MeshBasicMaterial({
      color: 0xffe8c8,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  glow.position.y = 0.42;
  g.add(glow);

  const disk = new THREE.Mesh(
    new THREE.CircleGeometry(0.32, 24),
    new THREE.MeshBasicMaterial({
      color: 0xffe0b0,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  disk.rotation.x = -Math.PI / 2;
  disk.position.y = 0.02;
  g.add(disk);

  g.userData = { glow, disk };
  parent.add(g);
  return g;
}

/** @param {THREE.Object3D} tree */
export function attachTreeSparkles(tree) {
  const count = 3 + Math.floor(Math.random() * 3);
  const sparkles = [];
  for (let i = 0; i < count; i++) {
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.035, 6, 6),
      new THREE.MeshStandardMaterial({
        color: 0xfff4c8,
        emissive: 0xffe080,
        emissiveIntensity: 0.85,
        roughness: 0.4,
        transparent: true,
        opacity: 0.9,
      })
    );
    dot.position.set(
      (Math.random() - 0.5) * 0.5,
      0.55 + Math.random() * 0.55,
      (Math.random() - 0.5) * 0.4
    );
    dot.userData = { phase: Math.random() * Math.PI * 2, baseScale: 0.8 + Math.random() * 0.5 };
    tree.add(dot);
    sparkles.push(dot);
  }
  tree.userData.sparkles = sparkles;
  return sparkles;
}

/** @param {ReturnType<typeof createDustParticles>} dust */
export function updateDustParticles(dust, t, travel = 0) {
  if (!dust?.points) return;
  const arr = dust.points.geometry.attributes.position.array;
  const base = dust.points.geometry.userData.basePos;
  const phases = dust.points.geometry.userData.phases;
  const speeds = dust.points.geometry.userData.speeds;
  if (!base || !phases) return;

  for (let i = 0; i < phases.length; i++) {
    arr[i * 3] = base[i * 3] + Math.sin(t * speeds[i] + phases[i]) * 0.12;
    arr[i * 3 + 1] =
      base[i * 3 + 1] + Math.sin(t * 0.35 + phases[i]) * 0.08 + Math.cos(t * 0.22 + i) * 0.04;
    arr[i * 3 + 2] = base[i * 3 + 2] + travel * 0.55;
  }
  dust.points.geometry.attributes.position.needsUpdate = true;
}

/** @param {THREE.Group} halo */
export function updateCharacterHalo(halo, moving, t) {
  if (!halo) return;
  halo.visible = moving;
  if (!moving) return;
  const breathe = 1 + Math.sin(t * 3.2) * 0.12;
  const { glow, disk } = halo.userData;
  if (glow) {
    glow.scale.setScalar(breathe);
    glow.material.opacity = 0.16 + Math.sin(t * 4) * 0.06;
  }
  if (disk) {
    disk.scale.set(breathe * 1.1, breathe * 1.1, 1);
    disk.material.opacity = 0.12 + Math.sin(t * 3.5) * 0.05;
  }
}

/** @param {THREE.Object3D} tree @param {number} t */
export function updateTreeSparkles(tree, t) {
  const sparkles = tree.userData?.sparkles;
  if (!sparkles) return;
  for (const dot of sparkles) {
    const phase = dot.userData.phase ?? 0;
    const base = dot.userData.baseScale ?? 1;
    const twinkle = 0.55 + Math.abs(Math.sin(t * 2.8 + phase)) * 0.45;
    dot.scale.setScalar(base * twinkle);
    if (dot.material?.emissiveIntensity != null) {
      dot.material.emissiveIntensity = 0.5 + twinkle * 0.6;
    }
  }
}

/** 路边道具程序化占位 */
export function createProceduralProp(type) {
  const g = new THREE.Group();
  const pastel = (hex, emissive = 0.08) =>
    new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: emissive,
      roughness: 0.72,
      flatShading: true,
    });

  switch (type) {
    case "bush": {
      for (let i = 0; i < 3; i++) {
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(0.22 + i * 0.04, 8, 8),
          pastel(0xa8e6a3, 0.06)
        );
        puff.position.set(i * 0.18 - 0.18, 0.14 + i * 0.06, 0);
        g.add(puff);
      }
      break;
    }
    case "bench": {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.28), pastel(0xf4a698));
      seat.position.y = 0.28;
      g.add(seat);
      for (const sx of [-0.28, 0.28]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.06), pastel(0x8d6e63, 0));
        leg.position.set(sx, 0.14, 0);
        g.add(leg);
      }
      break;
    }
    case "dome": {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
        pastel(0xb8dcf0, 0.12)
      );
      dome.position.y = 0.05;
      g.add(dome);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.5, 0.1, 12), pastel(0xeae4f4, 0.04));
      g.add(base);
      break;
    }
    case "lamp": {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.9, 6), pastel(0xfdf8f0, 0));
      pole.position.y = 0.45;
      g.add(pole);
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 8, 8),
        new THREE.MeshStandardMaterial({
          color: 0xfff0e0,
          emissive: 0xffe4a0,
          emissiveIntensity: 0.65,
          roughness: 0.3,
        })
      );
      bulb.position.y = 0.92;
      g.add(bulb);
      break;
    }
    case "donut_house": {
      const torus = new THREE.Mesh(
        new THREE.TorusGeometry(0.35, 0.14, 8, 16),
        pastel(0xf4a698, 0.14)
      );
      torus.rotation.x = Math.PI / 2;
      torus.position.y = 0.55;
      g.add(torus);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.4), pastel(0xffd6e8, 0.08));
      body.position.y = 0.2;
      g.add(body);
      break;
    }
    case "tower": {
      for (let i = 0; i < 4; i++) {
        const tier = new THREE.Mesh(
          new THREE.BoxGeometry(0.55 - i * 0.08, 0.22, 0.55 - i * 0.08),
          pastel([0xa8d5ff, 0xf4a698, 0xa8e6a3, 0xf5d547][i], 0.1)
        );
        tier.position.y = 0.11 + i * 0.22;
        g.add(tier);
      }
      break;
    }
    case "donut_sculpt": {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.28, 0.1, 8, 20),
        pastel(0xf2a65a, 0.16)
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.45;
      g.add(ring);
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.35, 8), pastel(0xfdf8f0, 0));
      stand.position.y = 0.175;
      g.add(stand);
      break;
    }
    case "fence": {
      for (let i = 0; i < 4; i++) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.35, 0.06), pastel(0xfdf8f0, 0));
        post.position.set(i * 0.22 - 0.33, 0.175, 0);
        g.add(post);
      }
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.04, 0.04), pastel(0xffd6e8, 0.06));
      rail.position.y = 0.28;
      g.add(rail);
      break;
    }
    default:
      break;
  }

  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
}

/** 远景天际线弧 · 30 粉彩盒子 */
export function buildSkylineArc(baseZ = -52) {
  const group = new THREE.Group();
  group.position.z = baseZ;

  const palette = [0xf4a698, 0xa8d5ff, 0xa8e6a3, 0xf5d547, 0xffd6e8, 0x9b6ed4, 0x81c995];
  const count = 30;
  const span = 28;

  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const angle = (t - 0.5) * Math.PI * 0.72;
    const radius = 18 + Math.sin(t * Math.PI) * 4;
    const x = Math.sin(angle) * radius;
    const z = Math.cos(angle) * radius * 0.15 - 2;
    const h = 1.2 + Math.sin(i * 0.7) * 0.8 + Math.random() * 1.4;
    const w = 0.5 + Math.random() * 0.6;

    const hex = palette[i % palette.length];
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, w * 0.8),
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 0.1,
        roughness: 0.78,
        flatShading: true,
      })
    );
    box.position.set(x, h * 0.5, z);
    box.castShadow = true;
    box.userData = { swayPhase: Math.random() * Math.PI * 2, baseX: x };
    group.add(box);
  }

  return group;
}

/** 分段草地 · 顶点微波 */
export function createWaveGrass(side, length = 120) {
  const segs = 32;
  const geo = new THREE.PlaneGeometry(14, length, 8, segs);
  geo.rotateX(-Math.PI / 2);

  const mat = new THREE.MeshStandardMaterial({
    color: 0xa8e6a3,
    roughness: 0.88,
    flatShading: true,
    emissive: 0xa8e6a3,
    emissiveIntensity: 0.04,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(side * 9.5, 0.002, -40);
  mesh.receiveShadow = true;
  mesh.userData = { side, baseZ: -40, basePositions: geo.attributes.position.array.slice() };
  return mesh;
}

/** @param {THREE.Mesh} grass @param {number} t */
export function animateGrassWave(grass, t) {
  const base = grass.userData?.basePositions;
  if (!base) return;
  const pos = grass.geometry.attributes.position;
  const arr = pos.array;
  for (let i = 0; i < pos.count; i++) {
    const bx = base[i * 3];
    const bz = base[i * 3 + 2];
    arr[i * 3 + 1] = Math.sin(bx * 0.35 + bz * 0.08 + t * 0.6) * 0.025;
  }
  pos.needsUpdate = true;
}
