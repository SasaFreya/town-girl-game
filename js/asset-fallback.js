/**
 * 场景 / 立绘加载兜底
 * 立绘：只用透明 SVG/PNG alpha，禁止带底图贴上去
 * 场景：对齐 js/story-visuals.js SCENES · assets/generated/scenes/
 */

const SCENE_BASE = "assets/generated/scenes";

const SCENE_GRADIENTS = {
  default:
    "radial-gradient(ellipse 80% 60% at 50% 20%, rgba(196,120,90,0.15), transparent), linear-gradient(180deg, #2a2420 0%, #1a1512 55%, #141010 100%)",
  warm: "radial-gradient(ellipse 70% 50% at 40% 30%, rgba(196,120,90,0.22), transparent), linear-gradient(180deg, #3d2e28 0%, #1a1512 100%)",
  night: "radial-gradient(ellipse 60% 40% at 50% 10%, rgba(120,140,180,0.12), transparent), linear-gradient(180deg, #1a1824 0%, #0e0c10 100%)",
  cool: "radial-gradient(ellipse 65% 45% at 55% 25%, rgba(140,160,190,0.14), transparent), linear-gradient(180deg, #242830 0%, #121418 100%)",
};

function sceneFallbackGradient(mood = "default") {
  return SCENE_GRADIENTS[mood] || SCENE_GRADIENTS.default;
}

function bindArtSceneFallback(root = document) {
  root.querySelectorAll(".art-scene").forEach(wrapSceneFallback);
}

function wrapSceneFallback(sceneEl) {
  if (!sceneEl || sceneEl.dataset.fallbackBound) return;
  sceneEl.dataset.fallbackBound = "1";

  const img = sceneEl.querySelector("img");
  const mood = sceneEl.dataset.mood || "default";

  const applyFallback = () => {
    sceneEl.classList.add("scene-missing");
    sceneEl.style.background = sceneFallbackGradient(mood);
    if (img) img.style.display = "none";
  };

  if (!img) {
    applyFallback();
    return;
  }

  img.addEventListener("error", applyFallback, { once: true });
  if (img.complete && !img.naturalWidth) applyFallback();
}

function bindActorFallback(root = document) {
  const cutout = "assets/generated/character/char-girl-vn-cutout.png?v=7";
  root.querySelectorAll(".art-actor img, .play .actor img, #ml-actor img").forEach((img) => {
    if (img.dataset.fallbackBound) return;
    img.dataset.fallbackBound = "1";
    if (!img.src.includes("char-girl-vn-cutout")) {
      img.src = cutout;
    }
    img.addEventListener(
      "error",
      () => {
        img.src = cutout;
      },
      { once: true }
    );
  });
}

function bindPlaySceneFallback(root = document) {
  const bg = root.getElementById?.("bg-img") || document.getElementById("bg-img");
  if (!bg || bg.dataset.fallbackBound) return;
  bg.dataset.fallbackBound = "1";
  const stage = root.getElementById?.("stage") || document.getElementById("stage");
  const mood = stage?.dataset.mood || "default";

  const applyFallback = () => {
    bg.style.display = "none";
    if (stage) {
      stage.classList.add("scene-missing");
      stage.style.background = sceneFallbackGradient(mood);
    }
    const sceneId = bg.dataset.scene || "unknown";
    console.warn(`[asset-fallback] scene PNG missing: ${sceneId} → gradient fallback`);
  };

  bg.addEventListener("error", applyFallback, { once: true });
  if (bg.complete && !bg.naturalWidth) applyFallback();
}

/** 剧情页 bg-img 加载失败时尝试 hometown_hills 兜底图 */
function bindPlaySceneRetry(root = document) {
  const bg = root.getElementById?.("bg-img") || document.getElementById("bg-img");
  if (!bg || bg.dataset.retryBound) return;
  bg.dataset.retryBound = "1";
  bg.addEventListener("error", () => {
    if (bg.dataset.retried) return;
    bg.dataset.retried = "1";
    bg.src = `${SCENE_BASE}/scene-hometown-hills.png?v=4`;
  }, { once: true });
}

function initAssetFallbacks() {
  bindArtSceneFallback();
  bindActorFallback();
  bindPlaySceneRetry();
  bindPlaySceneFallback();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initAssetFallbacks);
} else {
  initAssetFallbacks();
}
