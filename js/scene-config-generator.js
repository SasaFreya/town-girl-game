/** 解析结果 → Melody Miles / 关卡场景配置 */

import { NODE_TEMPLATES } from "./life-node-parser.js";

function hexToInt(hex) {
  return parseInt(hex.replace("#", ""), 16);
}

export function adjustColor(hex, amount) {
  const num = hexToInt(hex);
  const r = Math.min(255, Math.max(0, (num >> 16) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amount));
  const b = Math.min(255, Math.max(0, (num & 0xff) + amount));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

const PROP_MAP = {
  咖啡: "coffee-cup",
  简历: "document",
  火车: "train-ticket",
  花: "flower-bouquet",
};

export function generateSceneConfig(parseResult) {
  const tpl = NODE_TEMPLATES[parseResult.nodeType] || NODE_TEMPLATES.exam;
  const emotion = parseResult.emotion || "neutral";

  const skyColor =
    emotion === "positive" ? "#FFF8E7" : emotion === "negative" ? "#B8C5D6" : "#B8E6FF";

  const extraProps = (parseResult.extracted?.keywords || [])
    .map((kw) => PROP_MAP[kw])
    .filter(Boolean);

  return {
    nodeType: parseResult.nodeType,
    sceneId: tpl.scene,
    song: tpl.song,
    slot: tpl.slot,
    skyColor,
    skyHorizon: tpl.colors.secondary,
    fogColor: tpl.colors.primary,
    fogNear: 30,
    fogFar: 150,
    roadColors: [
      tpl.colors.primary,
      tpl.colors.secondary,
      adjustColor(tpl.colors.primary, 20),
      adjustColor(tpl.colors.secondary, -20),
    ],
    extraProps,
    buildingDensity: emotion === "positive" ? "high" : "low",
    emotion,
  };
}

export function storeSceneConfigForLevel(config) {
  try {
    sessionStorage.setItem("melodyMilesSceneConfig", JSON.stringify(config));
  } catch {
    /* ignore */
  }
}

export function loadSceneConfigForLevel() {
  try {
    const raw = sessionStorage.getItem("melodyMilesSceneConfig");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
