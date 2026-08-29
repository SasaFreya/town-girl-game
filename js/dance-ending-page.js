/**
 * 全屏舞蹈结局 · dance-ending.html
 */
import { loadProfile, hasProfile, danceStyleName } from "./profile.js?v=17";
import { mountDanceEnding, demoProfile } from "./letter-dance.js?v=22";

const profile = hasProfile() ? loadProfile() : demoProfile();
const wrap = document.getElementById("dance-stage-wrap");
const phaseEl = document.getElementById("dance-phase");
const titleEl = document.getElementById("dance-title");
const castEl = document.getElementById("dance-cast");
const kickerEl = document.getElementById("dance-kicker");

const stage = mountDanceEnding(wrap, profile, {
  duration: 32,
  onPhase: (label) => {
    phaseEl.textContent = label;
  },
});

titleEl.textContent = stage.styleLabel();
kickerEl.textContent = hasProfile()
  ? `${danceStyleName(profile.danceStyle || "jazz")} · 你的结局`
  : "Demo · 无档案预览";

if (stage.friends?.length && castEl) {
  castEl.textContent = `群舞：${stage.friends.map((f) => f.name).join(" · ")}`;
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) stage.stop();
});
