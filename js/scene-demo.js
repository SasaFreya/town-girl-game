import * as THREE from "three";

const canvas = document.getElementById("c");
const bubble = document.getElementById("bubble");
const bubbleText = document.getElementById("bubble-text");
const cineSub = document.getElementById("cine-sub");

const LINES = [
  "路还很长，但风已经来了。",
  "他们总是行色匆匆地奔走，游离——",
  "却偶尔会停下来，听一听风的怀抱。",
  "（按空格可暂停滚动；再点「下一句」）",
];
const CINE = [
  "",
  "但他们总是行色匆匆地奔走，游离，",
  "忘记了风的怀抱。",
  "",
];

let lineIndex = 0;
let scrolling = true;
let yaw = 0.35;
let pitch = 0.42;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb8d4e3);
scene.fog = new THREE.Fog(0xc5d9e8, 12, 48);

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
camera.position.set(0, 4.2, 10);

const hemi = new THREE.HemisphereLight(0xb8d4e3, 0xd4c4b0, 1.05);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe6c8, 1.15);
sun.position.set(6, 14, 4);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 40;
sun.shadow.camera.left = -12;
sun.shadow.camera.right = 12;
sun.shadow.camera.top = 12;
sun.shadow.camera.bottom = -12;
scene.add(sun);

const world = new THREE.Group();
scene.add(world);

const COLORS = {
  grass: 0xa8d5ba,
  path: 0xd4c4b0,
  pine: 0x7a9e7e,
  trunk: 0xb08968,
  roof: 0xc4785a,
  wall: 0xf5d5cb,
  girl: 0xf5d5cb,
  pack: 0x8d6e63,
};

function roundBox(w, h, d, color) {
  const g = new THREE.BoxGeometry(w, h, d);
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.02 });
  const mesh = new THREE.Mesh(g, m);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeTree(x, z, scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12 * scale, 0.16 * scale, 0.7 * scale, 6),
    new THREE.MeshStandardMaterial({ color: COLORS.trunk, roughness: 0.9 })
  );
  trunk.position.y = 0.35 * scale;
  trunk.castShadow = true;
  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(0.55 * scale, 10, 10),
    new THREE.MeshStandardMaterial({ color: COLORS.pine, roughness: 0.8 })
  );
  crown.position.y = 1.0 * scale;
  crown.castShadow = true;
  g.add(trunk, crown);
  g.position.set(x, 0, z);
  return g;
}

function makeGirl() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.28, 0.25, 4, 8),
    new THREE.MeshStandardMaterial({ color: COLORS.girl, roughness: 0.7 })
  );
  body.position.y = 0.55;
  body.castShadow = true;
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xffe8dc, roughness: 0.65 })
  );
  head.position.y = 1.15;
  head.castShadow = true;
  const pack = roundBox(0.28, 0.32, 0.16, COLORS.pack);
  pack.position.set(0, 0.65, 0.28);
  const hat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.38, 0.06, 16),
    new THREE.MeshStandardMaterial({ color: 0xfdf8f0, roughness: 0.8 })
  );
  hat.position.y = 1.42;
  g.add(body, head, pack, hat);
  g.position.set(0, 0, 6.5);
  return g;
}

function makeCottage(z) {
  const g = new THREE.Group();
  const base = roundBox(2.2, 1.4, 1.8, COLORS.wall);
  base.position.y = 0.7;
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(1.7, 1.0, 4),
    new THREE.MeshStandardMaterial({ color: COLORS.roof, roughness: 0.85 })
  );
  roof.position.y = 1.9;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  const pumpkin = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xe07a5f, roughness: 0.7 })
  );
  pumpkin.position.set(0.3, 2.35, 0.2);
  g.add(base, roof, pumpkin);
  g.position.set(3.2, 0, z);
  return g;
}

// Ground + path ribbon
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(40, 120),
  new THREE.MeshStandardMaterial({ color: COLORS.grass, roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
world.add(ground);

const path = new THREE.Mesh(
  new THREE.PlaneGeometry(2.2, 120),
  new THREE.MeshStandardMaterial({ color: COLORS.path, roughness: 0.95 })
);
path.rotation.x = -Math.PI / 2;
path.position.y = 0.02;
path.receiveShadow = true;
world.add(path);

for (let i = -8; i <= 40; i++) {
  const z = i * 3.2;
  world.add(makeTree(-2.6 - Math.random() * 1.2, z, 0.85 + Math.random() * 0.4));
  world.add(makeTree(2.6 + Math.random() * 1.2, z + 1.1, 0.85 + Math.random() * 0.4));
  if (i % 5 === 0) {
    const bush = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0x9ccc9a, roughness: 0.85 })
    );
    bush.position.set((i % 2 === 0 ? -1.5 : 1.5), 0.25, z + 0.5);
    bush.castShadow = true;
    world.add(bush);
  }
}

world.add(makeCottage(-18));
const girl = makeGirl();
scene.add(girl);

// Soft wind particles
const windGeo = new THREE.BufferGeometry();
const windCount = 80;
const windPos = new Float32Array(windCount * 3);
for (let i = 0; i < windCount; i++) {
  windPos[i * 3] = (Math.random() - 0.5) * 6;
  windPos[i * 3 + 1] = 0.5 + Math.random() * 3;
  windPos[i * 3 + 2] = Math.random() * 20;
}
windGeo.setAttribute("position", new THREE.BufferAttribute(windPos, 3));
const wind = new THREE.Points(
  windGeo,
  new THREE.PointsMaterial({ color: 0xffffff, size: 0.08, transparent: true, opacity: 0.55 })
);
scene.add(wind);

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);
resize();

let dragging = false;
let lastX = 0;
let lastY = 0;
canvas.addEventListener("pointerdown", (e) => {
  dragging = true;
  lastX = e.clientX;
  lastY = e.clientY;
});
window.addEventListener("pointerup", () => { dragging = false; });
window.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  yaw -= (e.clientX - lastX) * 0.003;
  pitch = Math.max(0.2, Math.min(0.7, pitch + (e.clientY - lastY) * 0.002));
  lastX = e.clientX;
  lastY = e.clientY;
});
canvas.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    pitch = Math.max(0.2, Math.min(0.7, pitch + e.deltaY * 0.0004));
  },
  { passive: false }
);

window.addEventListener("keydown", (e) => {
  if (e.code === "Space") {
    e.preventDefault();
    scrolling = !scrolling;
  }
});

document.getElementById("bubble-next").addEventListener("click", () => {
  lineIndex = (lineIndex + 1) % LINES.length;
  bubbleText.textContent = LINES[lineIndex];
  cineSub.textContent = CINE[lineIndex] || "";
  if (lineIndex === LINES.length - 1) {
    // 模拟「进入唱歌段」：收起气泡感
    bubble.classList.add("hidden");
    setTimeout(() => bubble.classList.remove("hidden"), 2200);
  }
});

const clock = new THREE.Clock();
let distance = 0;

function animate() {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (scrolling) distance += dt * 2.2;

  world.position.z = distance % 3.2;

  girl.position.y = Math.sin(performance.now() * 0.006) * 0.04;
  girl.rotation.y = Math.sin(performance.now() * 0.002) * 0.08;

  const pos = wind.geometry.attributes.position;
  for (let i = 0; i < windCount; i++) {
    pos.array[i * 3] += Math.sin(performance.now() * 0.001 + i) * 0.01;
    pos.array[i * 3 + 2] -= dt * 1.5;
    if (pos.array[i * 3 + 2] < -2) pos.array[i * 3 + 2] = 20;
  }
  pos.needsUpdate = true;

  const camDist = 9.5;
  camera.position.set(
    Math.sin(yaw) * camDist * 0.35,
    2.8 + pitch * 4,
    girl.position.z + camDist
  );
  camera.lookAt(0, 1.1, girl.position.z - 4);

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

cineSub.textContent = "";
animate();
