/**
 * 结局独舞 · 精灵图序列动画
 * letter.html 嵌入（亮场 · 仅独舞）· dance-ending.html 全屏（暗场 · 可群舞）
 */
import { danceStyleName } from "./profile.js?v=17";
import { mountDanceStage, resolveDanceFriends } from "./dance-sprite-renderer.js?v=3";
import { letterScene } from "./story-visuals.js?v=17";
import { DANCE_STYLE_INFO } from "./dance-choreography.js?v=17";

export function mountLetterDance(container, profile, opts = {}) {
  return mountDance(container, profile, { ...opts, lightStage: true, soloOnly: true });
}

export function mountDanceEnding(container, profile, opts = {}) {
  return mountDance(container, profile, { ...opts, fullscreen: true, lightStage: false, soloOnly: false });
}

function mountDance(container, profile, opts = {}) {
  if (!container) throw new Error("dance container missing");

  container.replaceChildren();
  const canvas = document.createElement("canvas");
  canvas.className = "letter-dance-canvas";
  canvas.setAttribute("aria-label", "结局独舞动画");
  container.appendChild(canvas);

  const styleId = profile?.danceStyle || "jazz";
  const styleInfo = DANCE_STYLE_INFO[styleId] || DANCE_STYLE_INFO.jazz;
  const duration = opts.duration ?? 32;
  const lightStage = opts.lightStage ?? !opts.fullscreen;
  const soloOnly = opts.soloOnly ?? false;
  const friends = soloOnly ? [] : resolveDanceFriends(profile || {});

  const stage = mountDanceStage(canvas, profile, {
    duration,
    lightStage,
    soloOnly,
    bgSrc: opts.bgSrc || letterScene(profile),
    onPhase: (label) => {
      opts.onPhase?.(label);
    },
  });

  return {
    stop: () => stage.stop(),
    styleLabel: () => `${danceStyleName(styleId)} · 独舞`,
    friends,
    styleInfo,
  };
}

export function demoProfile() {
  return {
    danceStyle: "jazz",
    city: "guangzhou",
    flags: { chose_dance_class: true, romance_started: true, went_team_build: true },
    imports: { characters: [] },
  };
}
