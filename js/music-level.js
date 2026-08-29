/**
 * 卡拉OK 关卡 · 自备音乐 + 麦克风实时评分
 * 玩法：哼唱/唱歌 → 角色向前跑；静音 → 停住
 * 结束：仅用户点「结束演唱」（无强制时长上限）
 */

import { loadProfile, saveProfile } from "./profile.js";
import { completeGeneratedNode } from "./save-system.js";
import { KaraokeSession } from "./karaoke-analyzer.js";
import {
  applyKaraokeResult,
  gradeLabel,
} from "./karaoke-scoring.js";
import { getSong } from "./song-registry.js";
import { isSongUnlocked } from "./growth-engine.js";
import { findStoryBeat, markBeatSeen, beatToHtml, applyBeatEffects } from "./beat-engine.js";
import { SingRecognizer } from "./sing-recognizer.js";

/** 动态加载 — 避免 Three/GLB 链失败时整页 bindControls 不执行 */
let MelodyMilesScene = null;
let computeVoiceSpeed = (rms = 0, pitchActivity = 0) => {
  const normRms = Math.max(0, Math.min(1, (rms - 0.004) / 0.08));
  const voiceDrive = Math.min(1, normRms * 0.82 + pitchActivity * 0.28);
  if (voiceDrive < 0.006) return { speed: 0, voiceDrive, normRms };
  return { speed: Math.min(0.011, 0.0012 + voiceDrive * 0.009), voiceDrive, normRms };
};

const canvas = document.getElementById("c");
const stage = document.getElementById("stage");
const params = new URLSearchParams(location.search);
const SONG = params.get("song") || "exam";
const RETURN_TO = params.get("return") || "";
const RETURN_PLAY = RETURN_TO === "play";
const RETURN_GENERATED = RETURN_TO === "generated";
const profile = loadProfile() || {};
const songDef = getSong(SONG, profile);
const SLOT = songDef?.slot || params.get("slot") || SONG;

if (songDef && !isSongUnlocked(profile, SONG)) {
  location.href = RETURN_TO === "songs" ? "songs.html" : "home.html";
}

const MIN_SING_SEC = 12;
/** 无强制结束上限 — 仅用户主动停止 */
const MAX_SING_SEC = Infinity;

const SLOT_COPY = {
  exam: {
    kicker: "高三 · 考前",
    title: "压力太大了，唱首歌释放一下吧",
    text: "哼一段只属于今晚的歌——跑调也没关系，唱出来就会向前跑。",
  },
  kaoyan: {
    kicker: "考研 · 备考夜",
    title: "图书馆闭馆后，还想唱一句",
    text: "单词背完了，心还没静。哼唱几句，把气唱顺。",
  },
  crush: {
    kicker: "恋爱 · 心事",
    title: "想唱一首不敢点的歌",
    text: "有些喜欢，只能先唱给空气听。",
  },
  interview: {
    kicker: "实习 · 面试前",
    title: "进门前，先开嗓",
    text: "紧张卡在喉咙里。哼两句，把它顶出去。",
  },
};

const copy = songDef
  ? {
      kicker: songDef.tags?.[0] || "歌单",
      title: songDef.title,
      text: songDef.intro || "自备音乐，打开麦就唱。",
    }
  : SLOT_COPY[SLOT] || SLOT_COPY.exam;

const el = {
  prep: document.getElementById("karaoke-prep"),
  prepKicker: document.getElementById("prep-kicker"),
  prepTitle: document.getElementById("prep-title"),
  prepText: document.getElementById("prep-text"),
  prepError: document.getElementById("prep-error"),
  start: document.getElementById("start-sing"),
  demo: document.getElementById("demo-sing"),
  stop: document.getElementById("stop-sing"),
  singingUi: [...document.querySelectorAll(".singing-only")],
  voiceHint: document.getElementById("voice-hint"),
  voiceFill: document.getElementById("voice-fill"),
  liveMetrics: document.getElementById("live-metrics"),
  liveTranscript: document.getElementById("live-transcript"),
  result: document.getElementById("result-panel"),
};

/** 按住空格时合成的 RMS，对应 voiceDrive ≈ 0.5 */
const KEYBOARD_SYNTH_RMS = 0.055;
const KEYBOARD_PITCH_ACTIVITY = 0.35;

const session = new KaraokeSession();
const recognizer = new SingRecognizer();
let scene = null;

const state = {
  phase: "prep",
  w: 1,
  h: 1,
  pitch01: 0.5,
  pitchActivity: 0,
  finished: false,
  sceneReady: false,
  starting: false,
  /** @type {"mic"|"keyboard"} */
  inputMode: "mic",
  keyboardHeld: false,
  keyboardStartedAt: 0,
  micDeniedOnce: false,
};

function ensurePointerStack() {
  if (canvas) {
    canvas.style.setProperty("pointer-events", "none", "important");
    canvas.style.setProperty("touch-action", "none", "important");
  }
  if (el.prep) el.prep.style.setProperty("pointer-events", "auto", "important");
  if (el.start) el.start.style.setProperty("pointer-events", "auto", "important");
  if (el.demo) el.demo.style.setProperty("pointer-events", "auto", "important");
}

function micErrorMessage(err) {
  const name = err?.name || "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return "请在浏览器允许麦克风权限";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "未找到麦克风，可用键盘模式";
  }
  if (name === "NotReadableError") {
    return "麦克风被其他应用占用";
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    return "当前环境不支持麦克风，可用键盘模式";
  }
  return err?.message ? `无法开麦：${err.message}` : "无法访问麦克风";
}

function getEffectiveInput() {
  if (state.phase !== "singing") {
    return { rms: 0, pitchActivity: 0, fromKeyboard: false };
  }
  const micRms = session.active ? session.lastRms || 0 : 0;
  const micPitch = session.active ? state.pitchActivity : 0;
  const kbRms = state.keyboardHeld ? KEYBOARD_SYNTH_RMS : 0;
  const kbPitch = state.keyboardHeld ? KEYBOARD_PITCH_ACTIVITY : 0;
  const rms = Math.max(micRms, kbRms);
  const fromKeyboard = kbRms > micRms;
  const pitchActivity = fromKeyboard ? kbPitch : micPitch;
  return { rms, pitchActivity, fromKeyboard };
}

function updateVoiceHintLabel(fromKeyboard) {
  if (!el.voiceHint) return;
  const label = el.voiceHint.querySelector(".voice-label");
  if (!label) return;
  const micLive = session.active && !fromKeyboard;
  if (micLive) {
    label.textContent = "哼唱就跑";
    el.voiceHint.dataset.mode = "mic";
  } else if (state.inputMode === "keyboard") {
    label.textContent = fromKeyboard ? "键盘模式 · 空格跑" : "键盘模式 · 按住空格";
    el.voiceHint.dataset.mode = "keyboard";
  } else {
    label.textContent = "哼唱就跑";
    el.voiceHint.dataset.mode = "mic";
  }
}

function showPrepError(message) {
  if (el.prepError) {
    el.prepError.textContent = message;
    el.prepError.hidden = false;
  } else if (el.prepText) {
    el.prepText.innerHTML = `<strong>${message}</strong>`;
  }
  console.error("[music-level]", message);
}

function clearPrepError() {
  if (el.prepError) {
    el.prepError.textContent = "";
    el.prepError.hidden = true;
  }
}

function resize() {
  if (!stage) return;
  const rect = stage.getBoundingClientRect();
  state.w = Math.max(1, rect.width);
  state.h = Math.max(1, rect.height);
  scene?.resize(state.w, state.h);
}
addEventListener("resize", resize);

function setSingingUi(show) {
  for (const node of el.singingUi) node.hidden = !show;
  if (el.stop) el.stop.hidden = !show;
  if (el.liveMetrics) el.liveMetrics.hidden = !show;
}

function updateLiveMetrics(live) {
  if (!el.liveMetrics || !live) return;
  for (const row of el.liveMetrics.querySelectorAll(".live-metric")) {
    const key = row.dataset.m;
    const v = live[key] ?? 0;
    const bar = row.querySelector("i");
    const num = row.querySelector("[data-v]");
    if (bar) bar.style.width = `${v}%`;
    if (num) num.textContent = v;
  }
}

function updateMinimalHud(live, rms, pitchActivity = state.pitchActivity) {
  const { voiceDrive } = computeVoiceSpeed(rms, pitchActivity);
  if (el.voiceFill) {
    el.voiceFill.style.width = `${Math.round(voiceDrive * 100)}%`;
  }
  if (el.voiceHint) {
    el.voiceHint.dataset.active = voiceDrive > 0 ? "1" : "0";
    const { fromKeyboard } = getEffectiveInput();
    updateVoiceHintLabel(fromKeyboard);
  }
  updateLiveMetrics(live);
  if (el.liveTranscript && recognizer.active) {
    const txt = recognizer.liveText();
    el.liveTranscript.textContent = txt || "（正在听…）";
    el.liveTranscript.hidden = !txt && !recognizer.supported;
  }
}

function keyboardLivePreview() {
  const durationSec = state.keyboardStartedAt
    ? (performance.now() - state.keyboardStartedAt) / 1000
    : 0;
  if (!state.keyboardHeld) {
    return {
      durationSec,
      pitch: Math.round(32 + Math.min(durationSec * 2, 8)),
      rhythm: 28,
      volume: 18,
      stability: Math.round(Math.min(100, durationSec * 4)),
    };
  }
  return {
    durationSec,
    pitch: Math.round(55 + 20),
    rhythm: Math.round(50 + 25),
    volume: Math.round(45 + 30),
    stability: Math.round(Math.min(100, durationSec * 4)),
  };
}

function draw() {
  const singing = state.phase === "singing";
  const { rms, pitchActivity } = getEffectiveInput();
  const { speed } = computeVoiceSpeed(rms, singing ? pitchActivity : 0);
  const moving = singing && speed > 0;
  const voiceActive = singing && (speed > 0 || rms >= 0.006);
  const bob = Math.sin(performance.now() * (moving ? 0.009 : 0.005)) * (moving ? 3 : 1.5);
  scene?.update({
    rms,
    pitchActivity: singing ? pitchActivity : 0,
    bob: bob * 0.008,
    singing: voiceActive,
    moving,
  });
  scene?.render();
}

function recordSingLog(profile, payload) {
  if (!profile.singLog) profile.singLog = [];
  profile.singLog.push({
    song: payload.song,
    title: payload.title || payload.song,
    date: new Date().toISOString(),
    durationSec: payload.durationSec,
    transcript: payload.transcript || null,
    detectedTitle: payload.detectedTitle || null,
    grade: payload.grade,
    total: payload.total,
  });
  if (profile.singLog.length > 50) {
    profile.singLog = profile.singLog.slice(-50);
  }
}

function finishSing(metrics, recognition = {}) {
  if (state.finished) return;
  state.finished = true;
  state.phase = "done";
  setSingingUi(false);

  const songKey = songDef?.id || (SLOT === "kaoyan" ? "kaoyan" : SONG);
  const p = loadProfile() || {};
  const { grade, total, bonuses } = applyKaraokeResult(p, {
    song: songKey,
    title: songDef?.title,
    metrics,
    transcript: recognition.transcript,
    detectedTitle: recognition.detectedTitle,
  });

  recordSingLog(p, {
    song: songKey,
    title: songDef?.title || recognition.detectedTitle,
    durationSec: metrics.durationSec,
    transcript: recognition.transcript,
    detectedTitle: recognition.detectedTitle,
    grade,
    total,
  });

  saveProfile(p);

  if (RETURN_GENERATED && p.generatedNode?.active) {
    completeGeneratedNode(p, grade, total);
  }

  const beat = findStoryBeat(p, { songId: songKey, grade });
  if (beat) {
    showBeat(beat);
    markBeatSeen(p, beat.id);
    applyBeatEffects(p, beat);
    saveProfile(p);
  }

  el.result.hidden = false;
  el.result.querySelector("[data-grade]").textContent = `${grade} · ${gradeLabel(grade)}`;
  el.result.querySelector("[data-score]").textContent = String(total);
  el.result.querySelector("[data-bonus]").textContent =
    `心态 +${bonuses.mood} · 社交 +${bonuses.social}`;

  for (const row of el.result.querySelectorAll(".result-metrics .metric")) {
    const key = row.dataset.m;
    const v = metrics[key] ?? 0;
    row.querySelector("i").style.width = `${v}%`;
    row.querySelector("[data-v]").textContent = v;
  }

  const blurbEl = el.result.querySelector("[data-blurb]");
  let blurb =
    grade === "D" || grade === "C"
      ? "低分也会把你送回剧情——不完美也被写进故事。"
      : grade === "S"
        ? "这一夜的稳，会轻轻改变后面的旁白。"
        : "评分已写入旅程。选项与歌声，一起决定走向。";
  if (recognition.detectedTitle) {
    blurb += ` 识别到：「${recognition.detectedTitle}」`;
  } else if (recognition.transcript) {
    blurb += " 歌词片段已记入档案。";
  }
  blurbEl.textContent = blurb;

  const back = el.result.querySelector("#result-back");
  if (RETURN_TO === "home") back.href = "home.html";
  else if (RETURN_TO === "songs") back.href = "songs.html";
  else if (RETURN_GENERATED || RETURN_PLAY) back.href = "play.html";
  else if (p.life?.mode === "companion") back.href = "home.html";
  else back.href = "play.html";
  back.textContent =
    RETURN_TO === "home" || RETURN_TO === "songs" || p.life?.mode === "companion"
      ? "回城里（带着评分）"
      : "回到旅程（带着评分）";
}

function showBeat(beat) {
  const panel = document.getElementById("result-panel");
  if (!panel) return;
  const node = document.createElement("div");
  node.className = "result-beat";
  node.innerHTML = beatToHtml(beat);
  panel.appendChild(node);
}

function enterSingingUi() {
  state.phase = "singing";
  state.finished = false;
  if (el.prep) el.prep.hidden = true;
  clearPrepError();
  setSingingUi(true);
  updateVoiceHintLabel(false);
}

function finishKeyboardMetrics() {
  const durationSec = state.keyboardStartedAt
    ? (performance.now() - state.keyboardStartedAt) / 1000
    : 0;
  return {
    pitch: 62,
    rhythm: 58,
    volume: 55,
    stability: Math.round(Math.min(100, durationSec * 3.5)),
    durationSec: Math.round(durationSec * 10) / 10,
    activeRatio: state.keyboardHeld ? 0.45 : 0.3,
  };
}

function startKeyboardSession(notice) {
  state.inputMode = "keyboard";
  state.keyboardHeld = false;
  state.keyboardStartedAt = performance.now();
  enterSingingUi();
  if (notice && el.voiceHint) {
    const label = el.voiceHint.querySelector(".voice-label");
    if (label) label.textContent = notice;
  }
  updateVoiceHintLabel(false);
}

async function startSing({ demoMode = false } = {}) {
  if (!el.start || state.phase === "singing" || state.starting) return;
  state.starting = true;
  clearPrepError();
  el.start.disabled = true;
  if (el.demo) el.demo.disabled = true;
  el.start.textContent = demoMode ? "准备体验…" : "正在开麦…";

  if (demoMode) {
    state.starting = false;
    el.start.disabled = false;
    if (el.demo) el.demo.disabled = false;
    el.start.textContent = "开始演唱";
    startKeyboardSession("键盘模式 · 按住空格");
    return;
  }

  try {
    /* 用户手势内 resume，Safari/Chrome 音频策略 */
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) {
      const probe = new Ctx();
      if (probe.state === "suspended") await probe.resume();
      await probe.close().catch(() => {});
    }
    await session.start();
    state.inputMode = "mic";
    state.micDeniedOnce = false;
  } catch (err) {
    const name = err?.name || "";
    const msg = micErrorMessage(err);

    if (name === "NotAllowedError" || name === "PermissionDeniedError") {
      if (state.micDeniedOnce) {
        /* 第二次仍被拒 — 提供键盘模式，让用户直接玩 */
        state.starting = false;
        el.start.disabled = false;
        if (el.demo) el.demo.disabled = false;
        el.start.textContent = "开始演唱";
        startKeyboardSession("键盘模式 · 按住空格");
        return;
      }
      state.micDeniedOnce = true;
      showPrepError(`${msg}。再次点击「开始演唱」可重试，或点「先体验一下」。`);
      el.start.disabled = false;
      if (el.demo) el.demo.disabled = false;
      el.start.textContent = "开始演唱";
      state.starting = false;
      return;
    }

    if (
      name === "NotFoundError" ||
      name === "DevicesNotFoundError" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      state.starting = false;
      el.start.disabled = false;
      if (el.demo) el.demo.disabled = false;
      el.start.textContent = "开始演唱";
      startKeyboardSession("键盘模式 · 按住空格");
      return;
    }

    if (name === "NotReadableError") {
      showPrepError(msg);
      el.start.disabled = false;
      if (el.demo) el.demo.disabled = false;
      el.start.textContent = "开始演唱";
      state.starting = false;
      return;
    }

    showPrepError(msg);
    el.start.disabled = false;
    if (el.demo) el.demo.disabled = false;
    el.start.textContent = "开始演唱";
    state.starting = false;
    return;
  }

  recognizer.start();
  enterSingingUi();
  state.starting = false;
  el.start.disabled = false;
  if (el.demo) el.demo.disabled = false;
  el.start.textContent = "开始演唱";
}

async function stopSing() {
  const live =
    state.inputMode === "keyboard" && !session.active
      ? keyboardLivePreview()
      : session.livePreview();
  if (live.durationSec < MIN_SING_SEC) {
    if (el.stop) {
      el.stop.textContent = `至少 ${MIN_SING_SEC}s`;
      setTimeout(() => { el.stop.textContent = "结束演唱"; }, 1200);
    }
    return;
  }
  const recognition =
    state.inputMode === "keyboard" && !session.active
      ? { transcript: null, detectedTitle: null }
      : recognizer.stop();
  const metrics =
    state.inputMode === "keyboard" && !session.active
      ? finishKeyboardMetrics()
      : session.finish();
  finishSing(metrics, recognition);
}

function bindKeyboardControls() {
  const isTypingTarget = (target) => {
    const tag = target?.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || target?.isContentEditable;
  };

  const onKeyDown = (e) => {
    if (e.code !== "Space" && e.key !== " ") return;
    if (state.phase !== "singing" || isTypingTarget(e.target)) return;
    e.preventDefault();
    if (!state.keyboardHeld) {
      state.keyboardHeld = true;
      updateVoiceHintLabel(true);
    }
  };

  const onKeyUp = (e) => {
    if (e.code !== "Space" && e.key !== " ") return;
    if (state.phase !== "singing") return;
    state.keyboardHeld = false;
    updateVoiceHintLabel(false);
  };

  addEventListener("keydown", onKeyDown);
  addEventListener("keyup", onKeyUp);
  addEventListener("blur", () => {
    state.keyboardHeld = false;
    updateVoiceHintLabel(false);
  });
}

function bindControls() {
  const onStart = (e) => {
    if (state.phase !== "prep" || state.starting) return;
    e.preventDefault();
    e.stopPropagation();
    startSing();
  };

  const onDemo = (e) => {
    if (state.phase !== "prep" || state.starting) return;
    e.preventDefault();
    e.stopPropagation();
    startSing({ demoMode: true });
  };

  el.start?.addEventListener("click", onStart);
  el.demo?.addEventListener("click", onDemo);
  el.stop?.addEventListener("click", stopSing);
  bindKeyboardControls();

  if (!el.start) {
    showPrepError("页面初始化异常：找不到「开始演唱」按钮，请刷新页面。");
    console.error("[music-level] #start-sing not found — prep button missing from DOM");
  }
}

function frame() {
  if (state.phase === "singing") {
    if (session.active) {
      const { pitch01, live, rms, hz } = session.sample();
      state.pitch01 = pitch01;
      state.pitchActivity = hz
        ? Math.min(1, Math.abs(pitch01 - 0.5) * 2.2 + rms * 2.4)
        : rms * 2.0;
      updateMinimalHud(live, rms, state.pitchActivity);
      if (Number.isFinite(MAX_SING_SEC) && live.durationSec >= MAX_SING_SEC) {
        const recognition = recognizer.stop();
        const metrics = session.finish();
        finishSing(metrics, recognition);
      }
    } else if (state.inputMode === "keyboard") {
      const { rms, pitchActivity } = getEffectiveInput();
      updateMinimalHud(keyboardLivePreview(), rms, pitchActivity);
    }
  }
  draw();
  requestAnimationFrame(frame);
}

function initCopy() {
  if (el.prepKicker) el.prepKicker.textContent = copy.kicker;
  if (el.prepTitle) el.prepTitle.textContent = copy.title;
  if (el.prepText) {
    el.prepText.innerHTML = `${copy.text}<br /><br />对着麦克风<strong>哼唱或唱歌</strong>，角色就会向前跑；静音则停住。<br />想停就点「结束演唱」——没有倒计时。<br />可另开播放器放歌跟唱，本关<strong>不放伴奏、不录音、不上传</strong>。<br /><strong>无麦克风？按住空格也能跑</strong>，或点「先体验一下」。`;
  }
}

function initNav() {
  const returnBtn = document.getElementById("return-play");
  const backLink = document.querySelector("#hud .back:not(.return-play)");
  if (RETURN_TO === "home" && backLink) backLink.href = "home.html";
  else if (RETURN_TO === "songs" && backLink) backLink.href = "songs.html";
  if ((RETURN_PLAY || RETURN_GENERATED) && returnBtn) {
    returnBtn.hidden = false;
    returnBtn.style.pointerEvents = "auto";
    const rb = document.getElementById("result-back");
    if (rb) rb.href = "play.html";
  }
}

async function loadSceneModule() {
  try {
    const mod = await import("./music-level-scene.js?v=27");
    MelodyMilesScene = mod.MelodyMilesScene;
    computeVoiceSpeed = mod.computeVoiceSpeed;
    return true;
  } catch (err) {
    console.warn("[music-level] 3D scene module failed (singing still works):", err);
    return false;
  }
}

async function initScene() {
  if (!canvas) {
    console.warn("[music-level] canvas #c missing");
    return;
  }
  const ok = await loadSceneModule();
  if (!ok || !MelodyMilesScene) {
    showPrepError("3D 场景模块加载失败，仍可正常演唱。");
    return;
  }

  try {
    scene = new MelodyMilesScene(canvas);
  } catch (err) {
    console.warn("[music-level] scene constructor failed:", err);
    showPrepError("WebGL 不可用，3D 背景已关闭，仍可正常演唱。");
    stage?.classList.add("no-webgl");
    canvas.hidden = true;
    return;
  }

  if (scene.webglError) {
    showPrepError("WebGL 不可用，3D 背景已关闭，仍可正常演唱。");
    stage?.classList.add("no-webgl");
    canvas.hidden = true;
    return;
  }

  resize();
  scene.render();

  try {
    await scene.init();
    state.sceneReady = true;
  } catch (err) {
    console.warn("[music-level] scene init partial/fallback:", err);
    state.sceneReady = true;
  }
  scene.render();
}

function boot() {
  ensurePointerStack();
  bindControls();
  initCopy();
  initNav();
  if (el.prep) el.prep.hidden = false;
  resize();
  draw();
  requestAnimationFrame(frame);
  initScene();
}

boot();
