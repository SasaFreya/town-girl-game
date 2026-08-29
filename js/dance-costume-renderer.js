/**
 * 舞种服装 · sequence 精灵图序列（非单图晃动）
 */

export const DANCE_COSTUMES = {
  ballet: {
    renderer: "sprite",
    tint: "#f5d5cb88",
    costumeShort: "tutu · 发髻",
  },
  belly: {
    renderer: "sprite",
    tint: "#d4a57455",
    costumeShort: "bedlah · 腰链",
  },
  zumba: {
    renderer: "sprite",
    tint: "#e07a5f44",
    costumeShort: "运动背心 · legging",
  },
  street: {
    renderer: "sprite",
    tint: "#6d7a7255",
    costumeShort: "卫衣 · 工装裤",
  },
  jazz: {
    renderer: "sprite",
    tint: "#9ec5e855",
    costumeShort: "CAP 帽 · 宽松 T · 格纹腰系",
  },
  hiphop: {
    renderer: "sprite",
    tint: "#3d4a4255",
    costumeShort: "oversize · 球帽",
  },
};

export function costumeFor(styleId) {
  return DANCE_COSTUMES[styleId] || DANCE_COSTUMES.jazz;
}

/** 舞段内帧索引 · 在 segmentFrames 范围内平滑推进 */
export function sequenceFrameIndex(segmentId, beatInSeg, segBeats, segmentFrames, wobble) {
  const range = segmentFrames[segmentId] || segmentFrames.warmup || [0, 0];
  const lag = wobble * 0.3;
  const t = Math.max(0, Math.min(1, (beatInSeg - lag) / Math.max(0.001, segBeats)));
  const span = range[1] - range[0];
  if (span <= 0) return range[0];
  return range[0] + Math.round(t * span);
}

export function drawSequenceFrame(ctx, sheet, spec, frameIdx, footX, footY, scale, opts = {}) {
  const { alpha = 1, glow = false } = opts;
  if (!sheet?.complete || !sheet.naturalWidth) return;

  const { frameWidth, frameHeight } = spec;
  const sx = frameIdx * frameWidth;
  const dw = frameWidth * scale;
  const dh = frameHeight * scale;
  const dx = footX - dw / 2;
  const dy = footY - dh;

  ctx.save();
  ctx.globalAlpha = alpha;

  if (glow) {
    ctx.shadowColor = "rgba(158,197,232,0.4)";
    ctx.shadowBlur = 16;
  }

  ctx.globalCompositeOperation = "multiply";
  ctx.drawImage(sheet, sx, 0, frameWidth, frameHeight, dx, dy, dw, dh);
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = alpha * 0.38;
  ctx.drawImage(sheet, sx, 0, frameWidth, frameHeight, dx, dy, dw, dh);
  ctx.globalCompositeOperation = "source-over";

  ctx.restore();
}
