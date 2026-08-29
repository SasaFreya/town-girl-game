/**
 * 结局独舞 → 群舞 · 精灵图序列动画（Ansimuz CC0 + jazz AI 序列）
 * letter.html / dance-ending.html 使用；非线稿小人
 */
import { danceStyleName } from "./profile.js?v=17";
import { resolveDanceFriends } from "./dance-renderer.js?v=20";
import { loadDanceAssets } from "./dance-sprite-player.js?v=17";
import {
  resolveSegment,
  danceQuality,
  beatFrameIndex,
} from "./dance-choreography.js?v=17";
import {
  costumeFor,
  sequenceFrameIndex,
} from "./dance-costume-renderer.js?v=17";

export { resolveDanceFriends };

export function getDanceParticipants(profile) {
  return ["player", ...resolveDanceFriends(profile).map((f) => f.id)];
}

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawBgImage(ctx, w, h, bgImg, warmth, lightStage, embedSolo) {
  if (!bgImg?.complete || !bgImg.naturalWidth) return;

  const ir = bgImg.naturalWidth / bgImg.naturalHeight;
  const cr = w / h;
  let dw, dh, dx, dy;
  if (ir > cr) {
    dh = h;
    dw = h * ir;
    dx = (w - dw) / 2;
    dy = embedSolo ? -h * 0.1 : 0;
  } else {
    dw = w;
    dh = w / ir;
    dx = 0;
    const focal = embedSolo ? 0.34 : lightStage ? 0.5 : 0.18;
    dy = (h - dh) * focal;
  }

  ctx.save();
  if (lightStage) {
    ctx.globalAlpha = embedSolo ? 0.88 + warmth * 0.04 : 0.55 + warmth * 0.08;
    ctx.filter = embedSolo ? "brightness(1.08) saturate(1.1)" : "brightness(1.05) saturate(1.08)";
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

function drawStage(ctx, w, h, groupWarmth, lightStage, bgImg, embedSolo) {
  const floor = h * (embedSolo ? 0.8 : w > h * 1.2 ? 0.82 : 0.78);

  ctx.fillStyle = lightStage ? "#f5efe6" : "#1a1512";
  ctx.fillRect(0, 0, w, h);

  drawBgImage(ctx, w, h, bgImg, groupWarmth, lightStage, embedSolo);

  if (embedSolo) {
    const fade = ctx.createLinearGradient(0, h * 0.62, 0, h);
    fade.addColorStop(0, "rgba(245, 239, 230, 0)");
    fade.addColorStop(1, "rgba(245, 239, 230, 0.35)");
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, w, h);
  } else {
    ctx.fillStyle = lightStage ? "rgba(253, 248, 240, 0.28)" : "rgba(26, 21, 18, 0.42)";
    ctx.fillRect(0, 0, w, h);
  }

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

function phaseLabel(progress, friends, visibleCount) {
  if (progress < 0.22) return "只有你 · 第一次踮脚";
  if (visibleCount === 0) return "练了半个学期 · 节拍终于对齐";
  if (visibleCount === 1) return `${friends[0]?.name} 出现在旁边 · 一起跟拍`;
  if (visibleCount < friends.length) return "又有人加入 · 群舞成形";
  return "毕业前夜 · 跳给这座城看";
}

function soloPhaseLabel(progress) {
  if (progress < 0.22) return "只有你 · 第一次踮脚";
  if (progress < 0.55) return "练了半个学期 · 节拍终于对齐";
  if (progress < 0.82) return "收束 · 跳给这座城看";
  return "毕业前夜 · 独舞";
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

function clipForStyle(manifest, styleId, quality, segmentClip) {
  const styleCfg = manifest.styles?.[styleId] || manifest.styles?.jazz;
  if (styleCfg?.sequence) return null;
  if (quality.tier === "awkward") return styleCfg?.awkward || segmentClip;
  if (quality.tier === "shine") return styleCfg?.graceful || segmentClip;
  return segmentClip || styleCfg?.graceful || "balancing";
}

function heroScale(w, h, lightStage, isSequence, embedSolo) {
  if (isSequence) {
    const cap = embedSolo ? 0.48 : lightStage ? 0.52 : 0.62;
    return Math.min((h * 0.68) / 1024, (w * 0.38) / 192, cap);
  }
  if (embedSolo) {
    return Math.min((h * 0.44) / 53, (w * 0.2) / 39, 3.1);
  }
  return Math.min((h * 0.36) / 53, (w * 0.14) / 39, lightStage ? 2.8 : 3.2);
}

function drawSequenceFrame(ctx, sheet, spec, frameIdx, footX, footY, scale, opts = {}) {
  if (!sheet?.complete || !sheet.naturalWidth) return;

  const { frameWidth, frameHeight } = spec;
  const sx = frameIdx * frameWidth;
  const dw = frameWidth * scale;
  const dh = frameHeight * scale;
  const dx = footX - dw / 2;
  const dy = footY - dh;

  ctx.save();
  ctx.globalAlpha = opts.alpha ?? 1;
  ctx.imageSmoothingEnabled = scale < 1.2;

  if (opts.glow) {
    ctx.shadowColor = "rgba(158,197,232,0.45)";
    ctx.shadowBlur = 18;
  }

  ctx.drawImage(sheet, sx, 0, frameWidth, frameHeight, dx, dy, dw, dh);
  ctx.restore();
}

function drawClipDancer(ctx, player, footX, footY, scale, frameIdx, opts = {}) {
  if (!player?.ready) return;
  player.draw(ctx, footX, footY, scale, {
    frameOverride: frameIdx,
    alpha: opts.alpha ?? 1,
    tint: opts.tint ?? null,
    glow: opts.glow ?? false,
    flip: opts.flip ?? false,
  });
}

export function mountDanceStage(canvas, profile, opts = {}) {
  const ctx = canvas.getContext("2d");
  const styleId = profile?.danceStyle || "jazz";
  const costume = costumeFor(styleId);
  const duration = opts.duration ?? 32;
  const lightStage = opts.lightStage ?? false;
  const soloOnly = opts.soloOnly ?? false;
  const embedSolo = soloOnly && lightStage;
  const friends = soloOnly ? [] : resolveDanceFriends(profile);
  let bgImg = opts.bgImage || null;
  let t0 = performance.now();
  let raf = 0;
  let particles = [];
  let assets = null;
  let assetsReady = false;

  if (opts.bgSrc && !bgImg) {
    loadImage(opts.bgSrc).then((img) => {
      if (img) bgImg = img;
    });
  }

  loadDanceAssets().then((loaded) => {
    assets = loaded;
    assetsReady = true;
  });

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

  function drawHero(elapsed, progress, floor, heroCx, scale, quality, beatPulse) {
    if (!assetsReady || !assets) return;

    const { segment, beatInSeg } = resolveSegment(elapsed, styleId);
    const styleCfg = assets.manifest.styles?.[styleId] || assets.manifest.styles?.jazz;
    const glow = quality.tier === "shine";

    if (styleCfg?.sequence) {
      const seqId = styleCfg.sequence;
      const seq = assets.sequences.get(seqId);
      if (!seq?.ready) return;
      const frameIdx = sequenceFrameIndex(
        segment.id,
        beatInSeg,
        segment.beats,
        seq.spec.segmentFrames || {},
        quality.wobble
      );
      drawSequenceFrame(ctx, seq.sheet, seq.spec, frameIdx, heroCx, floor, scale, {
        alpha: 1,
        glow,
      });
      return;
    }

    const clipId = clipForStyle(assets.manifest, styleId, quality, segment.clip);
    const player = assets.clips.get(clipId);
    if (!player) return;

    const frameIdx = beatFrameIndex(
      beatInSeg,
      segment.beats,
      assets.manifest.frameCount || 8,
      quality.hitRate,
      quality.wobble
    );
    drawClipDancer(ctx, player, heroCx, floor, scale, frameIdx, {
      tint: costume.tint,
      glow,
    });
  }

  function drawFriend(fr, elapsed, progress, floor, heroCx, heroScaleVal, quality) {
    if (!assetsReady || !assets) return;

    const alpha = friendAlpha(progress, fr.enterAt);
    if (alpha <= 0) return;

    const cx = friendX(getStageSize().w, heroCx, fr);
    const scale = heroScaleVal * (0.72 + alpha * 0.06 - Math.min(friends.length, 6) * 0.012);
    const clipId = assets.manifest.friendClips?.[fr.id] || "slide";
    const player = assets.clips.get(clipId);
    if (!player) return;

    const { segment, beatInSeg } = resolveSegment(elapsed + fr.id.length * 0.4, styleId);
    const frameIdx = beatFrameIndex(
      beatInSeg,
      segment.beats,
      assets.manifest.frameCount || 8,
      quality.hitRate,
      quality.wobble * 0.6
    );

    drawGroundSpotlight(ctx, cx, floor, heroScaleVal * 0.34 * 39, alpha * 0.4);
    drawClipDancer(ctx, player, cx, floor, scale, frameIdx, {
      alpha,
      tint: `${fr.accent || "#7eb8c4"}44`,
      flip: fr.side < 0,
    });
  }

  function frame(now) {
    const elapsed = ((now - t0) / 1000) % duration;
    const progress = elapsed / duration;
    const quality = danceQuality(progress);
    const info = assets?.manifest ? resolveSegment(elapsed, styleId) : null;
    const beatPulse = info
      ? Math.max(0, 1 - ((elapsed / (60 / info.bpm)) % 1) * 4)
      : 0;

    const { w, h } = getStageSize();
    const visibleFriends = friends.filter((fr) => progress >= fr.enterAt);
    const groupWarmth = visibleFriends.length / Math.max(1, friends.length);

    const floor = drawStage(ctx, w, h, soloOnly ? 0 : groupWarmth, lightStage, bgImg, embedSolo);
    opts.onPhase?.(
      soloOnly ? soloPhaseLabel(progress) : phaseLabel(progress, friends, visibleFriends.length)
    );

    const isSequence = !!(assets?.manifest?.styles?.[styleId]?.sequence);
    const scale = heroScale(w, h, lightStage, isSequence, embedSolo);
    const heroCx = w * 0.5;
    const spotR = isSequence ? scale * 192 * 0.34 : scale * 39 * 0.34;

    drawGroundSpotlight(ctx, heroCx, floor, spotR, embedSolo ? 0.55 : lightStage ? 0.85 : 0.75);
    drawBeatRing(ctx, heroCx, floor, spotR * 0.92, beatPulse);

    if (!soloOnly) {
      for (const fr of friends) {
        drawFriend(fr, elapsed, progress, floor, heroCx, scale, quality);
      }
    }

    drawHero(elapsed, progress, floor, heroCx, scale, quality, beatPulse);

    if (!assetsReady) {
      ctx.save();
      ctx.fillStyle = lightStage ? "rgba(61,74,66,0.55)" : "rgba(253,248,240,0.45)";
      ctx.font = "12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("加载舞蹈精灵…", heroCx, floor - scale * 60);
      ctx.restore();
    }

    if (quality.tier === "shine" && Math.random() < 0.05 + groupWarmth * 0.04) {
      particles.push({
        x: heroCx + (Math.random() - 0.5) * (80 + groupWarmth * 120),
        y: floor - scale * (isSequence ? 400 : 80),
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
      soloOnly || !friendNames
        ? `${danceStyleName(styleId)} · 独舞`
        : `${danceStyleName(styleId)} · 独舞 → 群舞`,
    friends,
  };
}
