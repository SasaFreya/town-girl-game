import { analyzeAudioBuffer, MicVolumeMonitor } from "./audio-analyzer.js";
import { generateChart } from "./chart-generator.js";
import { RhythmEngine } from "./rhythm-engine.js";

const $ = (id) => document.getElementById(id);

const screens = {
  home: $("screen-home"),
  game: $("screen-game"),
  result: $("screen-result"),
};

function showScreen(name) {
  Object.values(screens).forEach((el) => el.classList.remove("active"));
  screens[name].classList.add("active");
}

/** 内置歌单：免版权 / 自研节拍曲（不能打包正版流行歌） */
const BUILTIN_SONGS = [
  {
    id: "exam",
    title: "考试壮胆曲",
    tag: "考研",
    meta: "MDN 示例曲 · 可演示 · 约 40s",
    src: "assets/songs/exam-courage.mp3",
    clipStart: 0,
    clipLength: 40,
    difficulty: "normal",
  },
  {
    id: "interview",
    title: "面试打气曲",
    tag: "面试",
    meta: "自研 128BPM 节拍 · 45s",
    src: "assets/songs/interview-boost.wav",
    clipStart: 0,
    clipLength: 45,
    difficulty: "normal",
  },
  {
    id: "crush",
    title: "暗恋等待曲",
    tag: "暗恋",
    meta: "自研 96BPM 慢板 · 45s",
    src: "assets/songs/crush-soft.wav",
    clipStart: 0,
    clipLength: 45,
    difficulty: "easy",
  },
  {
    id: "travel",
    title: "旅行上路曲",
    tag: "旅行",
    meta: "自研 112BPM · 45s",
    src: "assets/songs/travel-road.wav",
    clipStart: 0,
    clipLength: 45,
    difficulty: "normal",
  },
  {
    id: "teach",
    title: "支教合唱曲",
    tag: "支教",
    meta: "自研 104BPM · 45s",
    src: "assets/songs/teach-kids.wav",
    clipStart: 0,
    clipLength: 45,
    difficulty: "easy",
  },
  {
    id: "metronome",
    title: "节拍器校准",
    tag: "练习",
    meta: "精确 120BPM · 测判定手感",
    src: "assets/songs/metronome-120.wav",
    clipStart: 0,
    clipLength: 20,
    difficulty: "easy",
  },
];

const state = {
  fileName: "",
  buffer: null,
  analysis: null,
  chart: null,
  activeSongId: null,
};

const canvas = $("game-canvas");
const engine = new RhythmEngine(canvas);
const mic = new MicVolumeMonitor();
let lastMicHit = 0;

const FLAVOR = {
  S: "高光时刻——她唱完时，整座城市的灯好像都在替她亮着。",
  A: "努力版——声音还在抖，但她没有停。这一次，够了。",
  B: "真实人生——跑调也没关系，至少她开口了。",
  C: "成长版——唱到一半差点放弃，最后还是把副歌撑完了。",
  D: "尴尬但可爱——她笑着说：下次换一首更熟的。故事继续。",
};

function setStatus(text) {
  $("analysis-status").textContent = text || "";
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

function rebuildChart() {
  if (!state.analysis) return;
  const start = Number($("clip-start").value) || 0;
  const length = Number($("clip-length").value) || 45;
  const difficulty = $("difficulty").value;
  state.chart = generateChart(state.analysis, { start, length, difficulty });
  $("song-bpm").textContent = String(state.chart.bpm);
  $("song-notes").textContent = String(state.chart.notes.length);
  setStatus(`谱面已生成：${state.chart.notes.length} 个音符 · ${state.chart.duration}s`);
}

async function loadAudioArrayBuffer(arr, displayName, opts = {}) {
  setStatus("正在解码音频…");
  $("analysis-panel").classList.remove("hidden");
  state.fileName = displayName;
  $("song-name").textContent = displayName;

  try {
    const ctx = new AudioContext();
    const buffer = await ctx.decodeAudioData(arr.slice(0));
    await ctx.close();

    state.buffer = buffer;
    $("song-duration").textContent = formatTime(buffer.duration);
    $("clip-start").value = String(opts.clipStart ?? 0);
    $("clip-length").value = String(
      opts.clipLength ?? Math.min(45, Math.floor(buffer.duration))
    );
    if (opts.difficulty) $("difficulty").value = opts.difficulty;

    setStatus("正在分析 BPM / 节拍…");
    await new Promise((r) => setTimeout(r, 30));
    state.analysis = analyzeAudioBuffer(buffer);
    rebuildChart();
  } catch (err) {
    console.error(err);
    setStatus("音频解码失败，请换 mp3 / wav 再试。");
  }
}

async function handleFile(file) {
  if (!file) return;
  state.activeSongId = null;
  highlightPlaylist();
  const arr = await file.arrayBuffer();
  await loadAudioArrayBuffer(arr, file.name.replace(/\.[^.]+$/, ""));
}

async function loadBuiltin(song) {
  state.activeSongId = song.id;
  highlightPlaylist();
  setStatus(`正在加载「${song.title}」…`);
  $("analysis-panel").classList.remove("hidden");
  try {
    const res = await fetch(song.src);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const arr = await res.arrayBuffer();
    await loadAudioArrayBuffer(arr, song.title, song);
  } catch (err) {
    console.error(err);
    setStatus("内置曲加载失败，请检查本地服务器是否在跑。");
  }
}

function highlightPlaylist() {
  document.querySelectorAll(".song-card").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.id === state.activeSongId);
  });
}

function renderPlaylist() {
  const root = $("builtin-playlist");
  if (!root) return;
  root.innerHTML = "";
  for (const song of BUILTIN_SONGS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "song-card";
    btn.dataset.id = song.id;
    btn.innerHTML = `
      <span class="song-title">${song.title}</span>
      <span class="song-tag">${song.tag}</span>
      <span class="song-meta">${song.meta}</span>
    `;
    btn.addEventListener("click", () => loadBuiltin(song));
    root.appendChild(btn);
  }
}

function syncHud() {
  $("hud-score").textContent = String(engine.stats.score);
  $("hud-accuracy").textContent = `${engine.accuracy()}%`;
  const j = engine.lastJudgment;
  const el = $("hud-judgment");
  if (performance.now() < engine.judgmentUntil && j) {
    el.textContent = j.toUpperCase();
    el.className = `judgment ${j}`;
  } else {
    el.textContent = "";
    el.className = "judgment";
  }
  $("hud-combo").textContent = engine.stats.combo > 1 ? `COMBO ×${engine.stats.combo}` : "";
}

function hudLoop() {
  if (screens.game.classList.contains("active")) {
    syncHud();
    if (mic.enabled) {
      const rms = mic.getRms();
      const now = performance.now();
      if (rms > 0.08 && now - lastMicHit > 180) {
        const r = engine.hitByVoice();
        if (r) lastMicHit = now;
      }
    }
    requestAnimationFrame(hudLoop);
  }
}

async function startGame() {
  if (!state.buffer || !state.chart) return;
  if (!state.chart.notes.length) {
    setStatus("谱面为空，请调整节选或难度后重试。");
    return;
  }

  showScreen("game");
  engine.load(state.buffer, state.chart);
  engine.onFinish = showResult;

  mic.start().catch(() => {});

  $("btn-pause").textContent = "暂停";
  await engine.play();
  hudLoop();
}

function showResult(result) {
  mic.stop();
  showScreen("result");
  $("result-song").textContent = state.fileName;
  $("result-rank").textContent = result.rank;
  $("result-score").textContent = String(result.score);
  $("result-acc").textContent = `${result.accuracy}%`;
  $("result-combo").textContent = String(result.maxCombo);
  $("result-perfect").textContent = String(result.perfect);
  $("result-good").textContent = String(result.good);
  $("result-miss").textContent = String(result.miss);
  $("result-flavor").textContent = FLAVOR[result.rank] || FLAVOR.B;
}

function laneFromClientX(clientX) {
  const rect = canvas.getBoundingClientRect();
  const x = clientX - rect.left;
  const ratio = x / rect.width;
  if (ratio < 1 / 3) return 0;
  if (ratio < 2 / 3) return 1;
  return 2;
}

renderPlaylist();

// 支持从人生地图跳转：index.html?song=exam
const params = new URLSearchParams(location.search);
const preset = params.get("song");
if (preset) {
  const hit = BUILTIN_SONGS.find((s) => s.id === preset);
  if (hit) loadBuiltin(hit);
  else loadBuiltin(BUILTIN_SONGS[0]);
} else {
  loadBuiltin(BUILTIN_SONGS[0]);
}

$("file-input").addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  handleFile(file);
});

$("btn-regen").addEventListener("click", rebuildChart);
$("btn-play").addEventListener("click", startGame);
$("difficulty").addEventListener("change", rebuildChart);
$("clip-start").addEventListener("change", rebuildChart);
$("clip-length").addEventListener("change", rebuildChart);

$("btn-pause").addEventListener("click", async () => {
  if (engine.paused) {
    $("btn-pause").textContent = "暂停";
    await engine.resume();
    hudLoop();
  } else if (engine.playing) {
    engine.pause();
    $("btn-pause").textContent = "继续";
  }
});

$("btn-quit").addEventListener("click", () => {
  engine.stop(false);
  mic.stop();
  showScreen("home");
});

$("btn-retry").addEventListener("click", startGame);
$("btn-home").addEventListener("click", () => {
  showScreen("home");
});

window.addEventListener("keydown", (e) => {
  if (!screens.game.classList.contains("active")) return;
  const map = { d: 0, f: 1, j: 2 };
  const lane = map[e.key.toLowerCase()];
  if (lane === undefined) return;
  e.preventDefault();
  engine.hit(lane);
});

canvas.addEventListener("pointerdown", (e) => {
  if (!screens.game.classList.contains("active")) return;
  engine.hit(laneFromClientX(e.clientX));
});

canvas.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false });
