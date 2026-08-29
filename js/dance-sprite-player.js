/**
 * 精灵图 + 序列图加载
 */

const MANIFEST_URL = "assets/dance/official/manifest.json?v=16";
const ASSET_V = "v=16";

let manifestCache = null;

export async function loadDanceManifest() {
  if (manifestCache) return manifestCache;
  const res = await fetch(MANIFEST_URL);
  if (!res.ok) throw new Error("dance manifest missing");
  manifestCache = await res.json();
  return manifestCache;
}

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export class DanceSpritePlayer {
  constructor(sheet, spec, frameOffset = 0) {
    this.sheet = sheet;
    this.frameWidth = spec.frameWidth;
    this.frameHeight = spec.frameHeight;
    this.frameCount = spec.frameCount;
    this.frame = frameOffset % (spec.frameCount || 8);
    this.ready = !!(sheet?.complete && sheet.naturalWidth);
  }

  draw(ctx, footX, footY, scale, opts = {}) {
    const { alpha = 1, tint = null, flip = false, glow = false, frameOverride = null } = opts;
    if (!this.ready || !this.sheet) return;

    const frame = frameOverride ?? this.frame;
    const dw = this.frameWidth * scale;
    const dh = this.frameHeight * scale;
    const sx = frame * this.frameWidth;
    const dx = footX - dw / 2;
    const dy = footY - dh;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = scale >= 2;

    if (glow) {
      ctx.shadowColor = "rgba(253,248,240,0.35)";
      ctx.shadowBlur = 12;
    }

    if (flip) {
      ctx.translate(footX, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(this.sheet, sx, 0, this.frameWidth, this.frameHeight, -footX - dw / 2, dy, dw, dh);
    } else {
      ctx.drawImage(this.sheet, sx, 0, this.frameWidth, this.frameHeight, dx, dy, dw, dh);
    }

    if (tint) {
      ctx.shadowBlur = 0;
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = tint;
      ctx.fillRect(flip ? -footX - dw / 2 : dx, dy, dw, dh);
      ctx.globalCompositeOperation = "source-over";
    }

    ctx.restore();
  }
}

async function loadClipPlayers(manifest, basePath) {
  const clips = new Map();
  const spec = {
    frameWidth: manifest.frameWidth,
    frameHeight: manifest.frameHeight,
    frameCount: manifest.frameCount,
  };

  await Promise.all(
    Object.entries(manifest.clips || {}).map(async ([clipId, file]) => {
      const img = await loadImage(`${basePath}${file}?${ASSET_V}`);
      if (img) clips.set(clipId, new DanceSpritePlayer(img, spec));
    })
  );

  return clips;
}

async function loadSequenceSheets(manifest, basePath) {
  const sequences = new Map();

  await Promise.all(
    Object.entries(manifest.sequences || {}).map(async ([id, cfg]) => {
      const img = await loadImage(`${basePath}${cfg.sheet}?${ASSET_V}`);
      if (img) {
        sequences.set(id, {
          sheet: img,
          spec: cfg,
          ready: true,
        });
      }
    })
  );

  return sequences;
}

export async function loadDanceAssets(basePath = "assets/dance/official/") {
  const manifest = await loadDanceManifest();
  const [clips, sequences] = await Promise.all([
    loadClipPlayers(manifest, basePath),
    loadSequenceSheets(manifest, basePath),
  ]);
  return { clips, sequences, manifest };
}
