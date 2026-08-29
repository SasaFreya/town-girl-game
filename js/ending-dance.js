/**
 * 结局独舞 MVP · Canvas 程序动画
 * 成长弧：笨拙 → 进步 → 熟练（同舞种参数渐变）
 * 正式版：替换 drawDancer 为 Spine/Rive/Pixi AnimatedSprite
 */
import {
  loadProfile,
  saveProfile,
  hasProfile,
  cityName,
  danceStyleName,
  DANCE_STYLES,
} from "./profile.js";
import { musicLevelBg } from "./story-visuals.js";

if (!hasProfile()) {
  location.href = "create.html";
}

const profile = loadProfile();
const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d");
const titleEl = document.getElementById("title");
const cityEl = document.getElementById("city-label");
const phaseEl = document.getElementById("phase");
const pickPanel = document.getElementById("pick-panel");
const pickGrid = document.getElementById("pick-grid");
const skipBtn = document.getElementById("skip");

const DURATION = 32; // 秒

/** 各舞种动作气质（乘子在 phase 上缩放） */
const STYLE = {
  ballet: { tempo: 0.85, arm: 1.3, hip: 0.25, bounce: 0.35, kick: 0.55, spin: 0.35, reach: 1.2 },
  belly: { tempo: 0.95, arm: 0.9, hip: 1.6, bounce: 0.45, kick: 0.15, spin: 0.25, reach: 0.9 },
  zumba: { tempo: 1.15, arm: 1.0, hip: 1.2, bounce: 0.7, kick: 0.4, spin: 0.2, reach: 1.0 },
  street: { tempo: 1.05, arm: 1.1, hip: 0.6, bounce: 0.5, kick: 0.65, spin: 0.15, reach: 0.85 },
  jazz: { tempo: 1.0, arm: 1.25, hip: 0.75, bounce: 0.55, kick: 0.5, spin: 0.45, reach: 1.15 },
  hiphop: { tempo: 1.1, arm: 0.95, hip: 0.85, bounce: 0.65, kick: 0.55, spin: 0.1, reach: 0.9 },
};

const PHASES = [
  { until: 0.33, label: "第一次上课 · 手脚各走各的" },
  { until: 0.66, label: "练了半个学期 · 节拍终于对齐" },
  { until: 1.01, label: "毕业前夜 · 你跳给这座城看" },
];

let styleId = profile.danceStyle || "jazz";
let bgImg = null;
let started = false;
let t0 = 0;
let particles = [];

function goLetter() {
  location.href = "letter.html";
}

skipBtn.addEventListener("click", goLetter);

function setupPick() {
  const actor = document.getElementById("dance-actor");
  if (actor) actor.hidden = false;
  if (profile.danceStyle) return;
  pickPanel.classList.remove("hidden");
  for (const d of DANCE_STYLES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = d.name;
    btn.addEventListener("click", () => {
      profile.danceStyle = d.id;
      profile.flags = { ...profile.flags, chose_dance_class: true };
      saveProfile(profile);
      styleId = d.id;
      pickPanel.classList.add("hidden");
      beginShow();
    });
    pickGrid.appendChild(btn);
  }
}

function beginShow() {
  if (started) return;
  started = true;
  const actor = document.getElementById("dance-actor");
  if (actor) actor.hidden = true;
  titleEl.textContent = `${danceStyleName(styleId)} · 独舞`;
  cityEl.textContent = profile.city ? `${cityName(profile.city)} · 练舞室` : "城里 · 练舞室";
  t0 = performance.now();
  requestAnimationFrame(frame);
}

function loadBg() {
  const src = musicLevelBg(profile, "ending");
  bgImg = new Image();
  bgImg.src = src;
  const danceScene = document.getElementById("dance-scene");
  if (danceScene) danceScene.src = src;
}

function resize() {
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(rect.width * dpr);
  canvas.height = Math.floor(rect.height * dpr);
  canvas.style.width = `${rect.width}px`;
  canvas.style.height = `${rect.height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function phaseMeta(p) {
  for (const ph of PHASES) {
    if (p < ph.until) return ph;
  }
  return PHASES[PHASES.length - 1];
}

/** progress 0→1：笨拙度下降，幅度上升 */
function skillCurve(p) {
  const ease = p * p * (3 - 2 * p);
  return {
    wobble: 1 - ease * 0.88,
    amp: 0.35 + ease * 0.65,
    sync: 0.4 + ease * 0.6,
    shine: Math.max(0, (p - 0.72) / 0.28),
  };
}

function drawBg(w, h) {
  ctx.fillStyle = "#2a3532";
  ctx.fillRect(0, 0, w, h);
  if (bgImg?.complete && bgImg.naturalWidth) {
    const iw = bgImg.naturalWidth;
    const ih = bgImg.naturalHeight;
    const scale = Math.max(w / iw, h / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.drawImage(bgImg, (w - dw) / 2, (h - dh) / 2, dw, dh);
    ctx.restore();
  }
  const g = ctx.createLinearGradient(0, h * 0.55, 0, h);
  g.addColorStop(0, "rgba(26,34,32,0)");
  g.addColorStop(1, "rgba(26,34,32,0.75)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = "rgba(253,248,240,0.08)";
  ctx.fillRect(0, h * 0.78, w, h * 0.22);
  ctx.strokeStyle = "rgba(245,213,203,0.25)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.78);
  ctx.lineTo(w, h * 0.78);
  ctx.stroke();
}

function limb(x, y, len, ang, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
  ctx.stroke();
  return {
    x: x + Math.cos(ang) * len,
    y: y + Math.sin(ang) * len,
  };
}

function drawDancer(w, h, time, progress) {
  const st = STYLE[styleId] || STYLE.jazz;
  const sk = skillCurve(progress);
  const beat = time * 0.001 * (2.2 * st.tempo) * sk.sync;
  const wob = sk.wobble;

  const cx = w * 0.5;
  const floor = h * 0.78;
  const scale = Math.min(w * 0.11, 72);

  const bob = Math.sin(beat) * scale * 0.08 * st.bounce * sk.amp;
  const lean = Math.sin(beat * 0.5 + wob * 2) * 0.12 * wob;
  const hipS = Math.sin(beat * 1.3) * st.hip * sk.amp * 0.35;
  const misphase = Math.sin(beat * 0.7 + 1.7) * wob * 0.9;

  ctx.save();
  ctx.translate(cx + hipS * scale * 0.3, floor - scale * 2.2 + bob);
  ctx.rotate(lean);

  const skin = "#FFE8DC";
  const cloth = "#F5D5CB";
  const accent = "#E07A5F";

  const headY = -scale * 1.55;
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(0, headY, scale * 0.42, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = cloth;
  ctx.beginPath();
  ctx.ellipse(0, -scale * 0.55, scale * 0.38, scale * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();

  const shoulderY = -scale * 0.95;
  const hipY = -scale * 0.15;

  const armL =
    -Math.PI * 0.55 +
    Math.sin(beat + misphase) * st.arm * sk.amp * 0.55 +
    Math.sin(beat * 2 + wob) * wob * 0.4;
  const armR =
    -Math.PI * 0.15 +
    Math.sin(beat + Math.PI + misphase * 0.6) * st.arm * sk.amp * 0.55 +
    Math.cos(beat * 2) * wob * 0.35;

  const legL =
    Math.PI * 0.55 +
    Math.sin(beat + misphase * 0.8) * st.kick * sk.amp * 0.35 +
    wob * 0.25;
  const legR =
    Math.PI * 0.45 +
    Math.sin(beat + Math.PI * 0.5) * st.kick * sk.amp * 0.35;

  const spin = st.spin * sk.amp * Math.sin(beat * 0.4) * 0.15;
  ctx.rotate(spin);

  limb(-scale * 0.22, shoulderY, scale * 0.75 * st.reach, armL, scale * 0.09, accent);
  limb(scale * 0.22, shoulderY, scale * 0.75 * st.reach, armR, scale * 0.09, accent);
  limb(-scale * 0.12, hipY, scale * 0.85, legL, scale * 0.1, "#8a9e8a");
  limb(scale * 0.12, hipY, scale * 0.85, legR, scale * 0.1, "#8a9e8a");

  ctx.restore();

  if (sk.shine > 0) {
    spawnSparkle(cx, floor - scale * 2.5, sk.shine);
  }
}

function spawnSparkle(x, y, intensity) {
  if (Math.random() > 0.08 + intensity * 0.12) return;
  particles.push({
    x: x + (Math.random() - 0.5) * 80,
    y: y + (Math.random() - 0.5) * 40,
    vy: -0.4 - Math.random() * 0.8,
    life: 1,
    hue: 20 + Math.random() * 30,
  });
}

function drawParticles(w, h) {
  particles = particles.filter((p) => p.life > 0.02);
  for (const p of particles) {
    p.y += p.vy;
    p.life -= 0.016;
    ctx.fillStyle = `hsla(${p.hue}, 70%, 78%, ${p.life * 0.7})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2 + (1 - p.life) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function frame(now) {
  if (!started) return;
  const elapsed = (now - t0) / 1000;
  const progress = Math.min(1, elapsed / DURATION);
  const ph = phaseMeta(progress);
  phaseEl.textContent = ph.label;

  const rect = canvas.parentElement.getBoundingClientRect();
  const w = rect.width;
  const h = rect.height;

  drawBg(w, h);
  drawDancer(w, h, now, progress);
  drawParticles(w, h);

  if (progress >= 1) {
    setTimeout(goLetter, 1200);
    phaseEl.textContent = "跳完了。该写那封信了。";
    return;
  }
  requestAnimationFrame(frame);
}

window.addEventListener("resize", resize);
resize();
loadBg();
setupPick();
titleEl.textContent = profile.danceStyle
  ? `${danceStyleName(profile.danceStyle)} · 独舞`
  : "结局 · 独舞";
cityEl.textContent = profile.city ? `${cityName(profile.city)}` : "城里";

if (profile.danceStyle) {
  beginShow();
}
