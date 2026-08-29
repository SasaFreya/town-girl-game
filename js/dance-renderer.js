/**
 * 结局独舞 → 群舞 · 线稿统一女主 + 朋友按剧情 flag / 导入角色包入场
 */
import { danceStyleName } from "./profile.js?v=16";
import { evaluateCondition } from "./condition-evaluator.js";

const STYLE = {
  ballet: { tempo: 0.85, arm: 1.35, hip: 0.2, bounce: 0.3, kick: 0.5, spin: 0.4, reach: 1.25, tutu: true },
  belly: { tempo: 0.95, arm: 0.85, hip: 1.55, bounce: 0.45, kick: 0.12, spin: 0.2, reach: 0.9, tutu: false },
  zumba: { tempo: 1.12, arm: 1.05, hip: 1.25, bounce: 0.65, kick: 0.38, spin: 0.15, reach: 1.0, tutu: false },
  street: { tempo: 1.08, arm: 1.15, hip: 0.7, bounce: 0.55, kick: 0.7, spin: 0.1, reach: 0.88, tutu: false },
  jazz: { tempo: 1.0, arm: 1.28, hip: 0.8, bounce: 0.52, kick: 0.48, spin: 0.42, reach: 1.18, tutu: false },
  hiphop: { tempo: 1.1, arm: 0.92, hip: 0.9, bounce: 0.62, kick: 0.58, spin: 0.08, reach: 0.92, tutu: false },
};

/** 朋友线稿配色 · 与 WHO_STYLE 一致 */
const FRIEND_PALETTE = {
  xiaowen: { ink: "#b8dce4", accent: "#7eb8c4", hair: "short" },
  ajie: { ink: "#ddd0e8", accent: "#c5a8d5", hair: "cap" },
  wangjie: { ink: "#a8b0ac", accent: "#6d7a72", hair: "bun" },
  ake: { ink: "#e8cdb0", accent: "#d4a574", hair: "short" },
};

function skillCurve(p) {
  const ease = p * p * (3 - 2 * p);
  return {
    wobble: 1 - ease * 0.9,
    amp: 0.32 + ease * 0.68,
    sync: 0.38 + ease * 0.62,
    shine: Math.max(0, (p - 0.7) / 0.3),
  };
}

/** 群舞站位 · 1–8 人 */
const GROUP_LAYOUT = {
  1: [{ side: 0, slot: 0 }],
  2: [
    { side: -1, slot: 1 },
    { side: 1, slot: 1 },
  ],
  3: [
    { side: -1, slot: 1 },
    { side: 0, slot: 0 },
    { side: 1, slot: 1 },
  ],
  4: [
    { side: -1, slot: 1 },
    { side: -1, slot: 2 },
    { side: 1, slot: 1 },
    { side: 1, slot: 2 },
  ],
  5: [
    { side: -1, slot: 2 },
    { side: -1, slot: 1 },
    { side: 1, slot: 1 },
    { side: 1, slot: 2 },
    { side: 0, slot: 0 },
  ],
  6: [
    { side: -1, slot: 3 },
    { side: -1, slot: 2 },
    { side: -1, slot: 1 },
    { side: 1, slot: 1 },
    { side: 1, slot: 2 },
    { side: 1, slot: 3 },
  ],
  7: [
    { side: -1, slot: 3 },
    { side: -1, slot: 2 },
    { side: -1, slot: 1 },
    { side: 1, slot: 1 },
    { side: 1, slot: 2 },
    { side: 1, slot: 3 },
    { side: 0, slot: 0 },
  ],
  8: [
    { side: -1, slot: 4 },
    { side: -1, slot: 3 },
    { side: -1, slot: 2 },
    { side: -1, slot: 1 },
    { side: 1, slot: 1 },
    { side: 1, slot: 2 },
    { side: 1, slot: 3 },
    { side: 1, slot: 4 },
  ],
};

/** 根据 profile 决定谁会来跳 · 内置 flag + 导入角色包 */
export function resolveDanceFriends(profile) {
  const f = profile?.flags || {};
  const friends = [];
  const seen = new Set();

  function add(fr) {
    if (seen.has(fr.id)) return;
    seen.add(fr.id);
    friends.push(fr);
  }

  if (f.went_hotel || f.chose_dance_class) {
    add({ id: "xiaowen", name: "小雯", ...FRIEND_PALETTE.xiaowen, enterAt: 0.28 });
  }
  if (f.romance_ok || f.romance_started || f.romance_hug || f.open_romance) {
    add({ id: "ajie", name: "阿杰", ...FRIEND_PALETTE.ajie, enterAt: 0.38 });
  }
  if (f.path_job || f.went_team_build || f.intern_track_ads || f.intern_track_pm) {
    add({ id: "wangjie", name: "王姐", ...FRIEND_PALETTE.wangjie, enterAt: 0.48 });
  }
  if (f.went_team_build) {
    add({ id: "ake", name: "阿凯", ...FRIEND_PALETTE.ake, enterAt: 0.58 });
  }

  for (const ch of profile?.imports?.characters || []) {
    if (evaluateCondition(ch.joinDanceCondition, profile)) {
      add({
        id: ch.id,
        name: ch.name,
        ink: ch.palette?.ink || "#b8dce4",
        accent: ch.palette?.accent || "#7eb8c4",
        hair: ch.palette?.hair || "short",
        enterAt: 0.35 + friends.length * 0.08,
        imported: true,
      });
    }
  }

  if (friends.length === 0) {
    add({ id: "classmate", name: "同学", ...FRIEND_PALETTE.xiaowen, enterAt: 0.55 });
  }

  const max = 7;
  const trimmed = friends.slice(0, max);
  const layout = GROUP_LAYOUT[Math.min(8, trimmed.length + 1)] || GROUP_LAYOUT[8];

  return trimmed.map((fr, i) => {
    const pos = layout[i + 1] || { side: i % 2 === 0 ? -1 : 1, slot: Math.floor(i / 2) + 1 };
    return {
      ...fr,
      side: fr.dancePosition === "left" ? -1 : fr.dancePosition === "right" ? 1 : pos.side,
      slot: pos.slot,
      enterAt: fr.enterAt ?? 0.28 + i * 0.1,
    };
  });
}

export function getDanceParticipants(profile) {
  return ["player", ...resolveDanceFriends(profile).map((f) => f.id)];
}

function phaseLabel(progress, friends, visibleCount) {
  if (progress < 0.22) return "只有你 · 第一次踮脚";
  if (visibleCount === 0) return "练了半个学期 · 节拍终于对齐";
  if (visibleCount === 1) return `${friends[0]?.name} 出现在旁边 · 一起跟拍`;
  if (visibleCount < friends.length) return "又有人加入 · 群舞成形";
  return "毕业前夜 · 跳给这座城看";
}

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawBgImage(ctx, w, h, bgImg, warmth, lightStage) {
  if (!bgImg?.complete || !bgImg.naturalWidth) return;

  const ir = bgImg.naturalWidth / bgImg.naturalHeight;
  const cr = w / h;
  let dw, dh, dx, dy;
  if (ir > cr) {
    dh = h;
    dw = h * ir;
    dx = (w - dw) / 2;
    dy = 0;
  } else {
    dw = w;
    dh = w / ir;
    dx = 0;
    dy = (h - dh) * (lightStage ? 0.12 : 0.18);
  }

  ctx.save();
  if (lightStage) {
    ctx.globalAlpha = 0.55 + warmth * 0.08;
    ctx.filter = "brightness(1.05) saturate(1.08)";
  } else {
    ctx.globalAlpha = 0.32 + warmth * 0.06;
    ctx.filter = "brightness(0.45) saturate(0.85)";
  }
  ctx.drawImage(bgImg, dx, dy, dw, dh);
  ctx.filter = "none";
  ctx.restore();
}

function drawGroundSpotlight(ctx, cx, floor, spread, alpha) {
  ctx.save();
  const g = ctx.createRadialGradient(cx, floor, 0, cx, floor, spread);
  g.addColorStop(0, `rgba(253,248,240,${0.22 * alpha})`);
  g.addColorStop(0.55, `rgba(253,248,240,${0.06 * alpha})`);
  g.addColorStop(1, "rgba(253,248,240,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(cx, floor + 4, spread, spread * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBeatRing(ctx, cx, floor, spread, beatPulse) {
  if (beatPulse < 0.15) return;
  ctx.save();
  ctx.strokeStyle = `rgba(253,248,240,${beatPulse * 0.35})`;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(cx, floor + 2, spread * (1 + beatPulse * 0.08), spread * 0.25, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawStage(ctx, w, h, groupWarmth, lightStage, bgImg) {
  const floor = h * (w > h * 1.2 ? 0.82 : 0.78);

  ctx.fillStyle = lightStage ? "#f5efe6" : "#1a1512";
  ctx.fillRect(0, 0, w, h);

  drawBgImage(ctx, w, h, bgImg, groupWarmth, lightStage);

  ctx.fillStyle = lightStage ? "rgba(253, 248, 240, 0.28)" : "rgba(26, 21, 18, 0.42)";
  ctx.fillRect(0, 0, w, h);

  if (!lightStage) {
    const cx = w * 0.5;
    const vignette = ctx.createRadialGradient(cx, h * 0.48, 0, cx, h * 0.48, w * 0.62);
    vignette.addColorStop(0, "rgba(26, 21, 18, 0)");
    vignette.addColorStop(1, "rgba(26, 21, 18, 0.45)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.fillStyle = lightStage
    ? `rgba(244, 166, 152, ${0.06 + groupWarmth * 0.04})`
    : `rgba(196, 120, 90, ${0.04 + groupWarmth * 0.06})`;
  ctx.fillRect(0, floor, w, h - floor);

  ctx.strokeStyle = lightStage
    ? `rgba(168, 213, 186, ${0.35 + groupWarmth * 0.08})`
    : `rgba(245, 240, 235, ${0.1 + groupWarmth * 0.06})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(w * 0.08, floor);
  ctx.lineTo(w * 0.92, floor);
  ctx.stroke();

  return floor;
}

/**
 * 统一线稿舞者 · hero 与朋友都走同一套骨骼
 */
function drawLineDancer(ctx, cx, floor, scale, beat, sk, st, opts = {}) {
  const {
    ink = "#fdf8f0",
    accent = "#f5d5cb",
    phase = 0,
    alpha = 1,
    isHero = false,
    hair = "bun",
  } = opts;

  if (alpha <= 0.02) return;

  const wob = isHero ? sk.wobble : sk.wobble * 0.55;
  const amp = isHero ? sk.amp : Math.min(0.92, sk.amp * 0.88);
  const mis = Math.sin(beat * 0.7 + 1.4 + phase) * wob * 0.85;
  const bob = Math.sin(beat + phase) * scale * 0.07 * st.bounce * amp;
  const lean = Math.sin(beat * 0.45 + wob + phase) * 0.1 * wob;
  const hipS = Math.sin(beat * 1.25 + phase) * st.hip * amp * 0.28;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx + hipS * scale * 0.22, floor - scale * 2.05 + bob);
  ctx.rotate(lean + st.spin * amp * Math.sin(beat * 0.35 + phase) * 0.1);

  const lw = Math.max(1.8, scale * 0.042);
  const headY = -scale * 1.38;
  const shoulderY = -scale * 0.86;
  const hipY = -scale * 0.06;

  if (isHero && st.tutu) {
    ctx.save();
    ctx.globalAlpha = alpha * (0.32 + amp * 0.22);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-scale * 0.4, hipY);
    ctx.lineTo(0, hipY + scale * 0.32);
    ctx.lineTo(scale * 0.4, hipY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineWidth = Math.max(lw, isHero ? 2.4 : 2);
  ctx.lineCap = "round";
  ctx.shadowColor = isHero ? "rgba(253,248,240,0.35)" : "transparent";
  ctx.shadowBlur = isHero ? 6 : 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;

  ctx.beginPath();
  ctx.arc(0, headY, scale * 0.32, 0, Math.PI * 2);
  ctx.stroke();

  if (hair === "bun") {
    ctx.beginPath();
    ctx.arc(scale * 0.07, headY - scale * 0.36, scale * 0.09, 0, Math.PI * 2);
    ctx.fill();
  } else if (hair === "cap") {
    ctx.beginPath();
    ctx.arc(0, headY - scale * 0.08, scale * 0.34, Math.PI, 0);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-scale * 0.28, headY);
    ctx.lineTo(-scale * 0.32, headY + scale * 0.15);
    ctx.stroke();
  }

  ctx.fillStyle = "#2a3532";
  ctx.beginPath();
  ctx.arc(-scale * 0.09, headY - scale * 0.01, scale * 0.03, 0, Math.PI * 2);
  ctx.arc(scale * 0.09, headY - scale * 0.01, scale * 0.03, 0, Math.PI * 2);
  ctx.fill();

  const armL =
    -Math.PI * 0.5 +
    Math.sin(beat + mis + phase) * st.arm * amp * 0.5 +
    Math.sin(beat * 2 + wob + phase) * wob * 0.32;
  const armR =
    -Math.PI * 0.14 +
    Math.sin(beat + Math.PI + mis * 0.5 + phase) * st.arm * amp * 0.5;
  const legL = Math.PI * 0.5 + Math.sin(beat + mis * 0.7 + phase) * st.kick * amp * 0.3 + wob * 0.18;
  const legR = Math.PI * 0.44 + Math.sin(beat + Math.PI * 0.4 + phase) * st.kick * amp * 0.3;

  function limb(x, y, len, ang) {
    ctx.strokeStyle = ink;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  ctx.strokeStyle = ink;
  ctx.beginPath();
  ctx.moveTo(0, shoulderY);
  ctx.lineTo(0, hipY);
  ctx.stroke();

  limb(-scale * 0.16, shoulderY, scale * 0.68 * st.reach, armL);
  limb(scale * 0.16, shoulderY, scale * 0.68 * st.reach, armR);
  limb(-scale * 0.09, hipY, scale * 0.78, legL);
  limb(scale * 0.09, hipY, scale * 0.78, legR);

  if (isHero && sk.shine > 0.15) {
    ctx.strokeStyle = `rgba(253,248,240,${0.12 * sk.shine * alpha})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(-scale * 0.5, shoulderY - scale * 0.15, scale * 0.12, beat, beat + 0.8);
    ctx.stroke();
  }

  ctx.restore();
}

function friendAlpha(progress, enterAt) {
  if (progress < enterAt) return 0;
  const t = Math.min(1, (progress - enterAt) / 0.12);
  return t * t * (3 - 2 * t);
}

function friendX(w, heroCx, fr) {
  const side = fr.side || 1;
  const slot = fr.slot || 1;
  if (side === 0) return heroCx;
  const offset = (0.85 + slot * 0.12) * w * 0.19 * side;
  return heroCx + offset;
}

export function mountDanceStage(canvas, profile, opts = {}) {
  const ctx = canvas.getContext("2d");
  const styleId = profile?.danceStyle || "jazz";
  const st = STYLE[styleId] || STYLE.jazz;
  const duration = opts.duration ?? 32;
  const lightStage = opts.lightStage ?? false;
  const friends = resolveDanceFriends(profile);
  let bgImg = opts.bgImage || null;
  let t0 = performance.now();
  let raf = 0;
  let particles = [];

  if (opts.bgSrc && !bgImg) {
    loadImage(opts.bgSrc).then((img) => {
      if (img) bgImg = img;
    });
  }

  function getStageSize() {
    const parent = canvas.parentElement;
    return {
      w: Math.max(parent?.clientWidth || 320, 200),
      h: Math.max(parent?.clientHeight || 220, 180),
    };
  }

  function resize() {
    const { w, h } = getStageSize();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function frame(now) {
    const elapsed = ((now - t0) / 1000) % duration;
    const progress = elapsed / duration;
    const sk = skillCurve(progress);
    const beat = now * 0.001 * (2.15 * st.tempo) * sk.sync;
    const beatPulse = Math.max(0, 1 - (beat % 1) * 4);

    const { w, h } = getStageSize();

    const visibleFriends = friends.filter((fr) => progress >= fr.enterAt);
    const groupWarmth = visibleFriends.length / Math.max(1, friends.length);

    const floor = drawStage(ctx, w, h, groupWarmth, lightStage, bgImg);
    opts.onPhase?.(phaseLabel(progress, friends, visibleFriends.length));

    const heroScale = lightStage
      ? Math.min(w * 0.11, h * 0.17, 58)
      : Math.min(w * 0.13, h * 0.2, 82);
    const heroCx = w * 0.5;
    const spotR = heroScale * 0.34;

    drawGroundSpotlight(ctx, heroCx, floor, spotR, lightStage ? 0.85 : 0.75);
    drawBeatRing(ctx, heroCx, floor, spotR * 0.92, beatPulse);

    // 先画朋友（在后面）
    for (const fr of friends) {
      const alpha = friendAlpha(progress, fr.enterAt);
      if (alpha <= 0) continue;
      const scale = heroScale * (0.68 + alpha * 0.08 - Math.min(friends.length, 6) * 0.015);
      const cx = friendX(w, heroCx, fr);
      drawGroundSpotlight(ctx, cx, floor, spotR * 0.55, alpha * 0.4);
      drawLineDancer(ctx, cx, floor, scale, beat, sk, st, {
        ink: fr.ink,
        accent: fr.accent,
        phase: fr.id.length * 0.7,
        alpha,
        hair: fr.hair,
        isHero: false,
      });
    }

    // 女主居中
    drawLineDancer(ctx, heroCx, floor, heroScale, beat, sk, st, {
      ink: "#fdf8f0",
      accent: "#f5d5cb",
      isHero: true,
      hair: "bun",
      alpha: 1,
    });

    if (sk.shine > 0 && Math.random() < 0.05 + groupWarmth * 0.04) {
      particles.push({
        x: heroCx + (Math.random() - 0.5) * (80 + groupWarmth * 120),
        y: floor - heroScale * 2,
        life: 1,
      });
    }
    particles = particles.filter((p) => p.life > 0.04);
    for (const p of particles) {
      p.life -= 0.018;
      ctx.fillStyle = `rgba(253,248,240,${p.life * 0.45})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y - (1 - p.life) * 16, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    raf = requestAnimationFrame(frame);
  }

  resize();
  let started = false;
  function startLoop() {
    if (started) return;
    const { w, h } = getStageSize();
    if (w < 50 || h < 50) {
      requestAnimationFrame(startLoop);
      return;
    }
    started = true;
    resize();
    raf = requestAnimationFrame(frame);
  }
  startLoop();

  let ro;
  if (typeof ResizeObserver !== "undefined" && canvas.parentElement) {
    ro = new ResizeObserver(() => resize());
    ro.observe(canvas.parentElement);
  }

  const friendNames = friends.map((f) => f.name).join("、");

  return {
    stop() {
      cancelAnimationFrame(raf);
      ro?.disconnect();
    },
    resize,
    setBgImage(img) {
      bgImg = img;
    },
    styleLabel: () =>
      friendNames
        ? `${danceStyleName(styleId)} · 独舞 → 群舞`
        : `${danceStyleName(styleId)} · 独舞`,
    friends,
  };
}

export { skillCurve };
