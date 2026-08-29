const NODES = [
  {
    id: "childhood",
    title: "First Home",
    tag: "HER FIRST HOME",
    icon: "🏠",
    desc: "钥匙、纸箱、第一盏自己打开的灯。背包还很轻。",
    x: 22,
    y: 78,
    state: "done",
    song: "metronome",
  },
  {
    id: "exam",
    title: "First Exam",
    tag: "HER FIRST EXAM",
    icon: "📝",
    desc: "每一次第一次都值得被温柔对待。唱砸也继续进场。",
    x: 48,
    y: 66,
    state: "current",
    song: "exam",
  },
  {
    id: "interview",
    title: "First Office",
    tag: "HER FIRST OFFICE",
    icon: "💼",
    desc: "镜子前的自我介绍。声音可以抖，故事不会停。",
    x: 74,
    y: 54,
    state: "locked",
    song: "interview",
  },
  {
    id: "crush",
    title: "First Crush",
    tag: "HER FIRST CRUSH",
    icon: "💕",
    desc: "跑调也可以是可爱的开场白。",
    x: 28,
    y: 44,
    state: "locked",
    song: "crush",
  },
  {
    id: "travel",
    title: "First Journey",
    tag: "HER FIRST JOURNEY",
    icon: "✈️",
    desc: "露营车与薰衣草。路是弯的，像人生。",
    x: 58,
    y: 32,
    state: "locked",
    song: "travel",
  },
  {
    id: "teach",
    title: "First Teach",
    tag: "HER FIRST TEACH",
    icon: "🏔️",
    desc: "教一首歌，比唱准更重要。",
    x: 78,
    y: 22,
    state: "locked",
    song: "teach",
  },
  {
    id: "city",
    title: "First City",
    tag: "HER FIRST CITY",
    icon: "🏙️",
    desc: "天台黄昏。城市只在远景——你已经走了很远。",
    x: 42,
    y: 12,
    state: "locked",
    song: "exam",
  },
];

const nodesEl = document.getElementById("nodes");
const svg = document.getElementById("path-svg");
const walker = document.getElementById("walker");
const detail = {
  tag: document.getElementById("d-tag"),
  title: document.getElementById("d-title"),
  desc: document.getElementById("d-desc"),
  scene: document.getElementById("d-scene"),
  play: document.getElementById("d-play"),
  story: document.getElementById("d-story"),
};

let selectedId = NODES.find((n) => n.state === "current")?.id || NODES[0].id;

function drawPath() {
  const w = svg.clientWidth || 1;
  const h = svg.clientHeight || 1;
  const pts = NODES.map((n) => `${(n.x / 100) * w},${(n.y / 100) * h}`);
  svg.innerHTML = `
    <polyline
      points="${pts.join(" ")}"
      fill="none"
      stroke="#d4c4b0"
      stroke-width="4"
      stroke-linecap="round"
      stroke-linejoin="round"
      stroke-dasharray="10 8"
      opacity="0.9"
    />
  `;
}

function placeWalker(node) {
  walker.style.left = `${node.x}%`;
  walker.style.top = `${node.y}%`;
}

function renderNodes() {
  nodesEl.innerHTML = "";
  for (const n of NODES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `node ${n.state}${n.id === selectedId ? " selected" : ""}`;
    btn.style.left = `${n.x}%`;
    btn.style.top = `${n.y}%`;
    btn.innerHTML = `<span class="card"><span class="icon">${n.icon}</span><span class="label">${n.title}</span></span>`;
    btn.addEventListener("click", () => selectNode(n.id));
    nodesEl.appendChild(btn);
  }
}

function selectNode(id) {
  selectedId = id;
  const n = NODES.find((x) => x.id === id);
  detail.tag.textContent = n.tag;
  detail.title.textContent = n.title;
  detail.desc.textContent = n.desc;
  placeWalker(n);
  renderNodes();

  const locked = n.state === "locked";
  detail.play.classList.toggle("disabled", locked);
  detail.scene.classList.toggle("disabled", false);
  detail.story?.classList.toggle("disabled", false);
  detail.play.href = locked ? "#" : `music-level.html?song=${encodeURIComponent(n.song)}`;
  detail.scene.href = `scene.html?node=${encodeURIComponent(n.id)}`;
  if (detail.story) detail.story.href = "story.html";
  detail.play.textContent = locked ? "未解锁" : "进入音乐关卡";
}

window.addEventListener("resize", drawPath);
drawPath();
selectNode(selectedId);
