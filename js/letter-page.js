import { loadProfile, hasProfile, isCompanionMode, cityName } from "./profile.js?v=17";
import { composeLetter } from "./letter.js?v=1";
import { letterScene } from "./story-visuals.js";
import { mountLetterDance } from "./letter-dance.js?v=23";
import { completeStorySeason, startNewLifeSeason } from "./growth-engine.js";

if (!hasProfile()) location.href = "cover.html";

const profile = loadProfile();
if (!isCompanionMode(profile)) {
  completeStorySeason(profile);
}

document.getElementById("letter-scene").src = letterScene(profile);

const { ending, body } = composeLetter(profile);
document.getElementById("ending-title").textContent = `${ending.title} · ${ending.tone}`;
document.getElementById("paper-title").textContent = ending.title;
document.getElementById("body").textContent = body;

const danceWrap = document.getElementById("dance-canvas-wrap");
const phaseEl = document.getElementById("dance-phase");
const styleEl = document.getElementById("dance-style");

const stage = mountLetterDance(danceWrap, profile, {
  onPhase: (label) => {
    if (phaseEl) phaseEl.textContent = label;
  },
});

styleEl.textContent = stage.styleLabel();

document.getElementById("btn-home").addEventListener("click", () => {
  stage.stop();
  location.href = "home.html";
});

document.getElementById("btn-new-season").addEventListener("click", () => {
  if (!confirm("开新人生季会保留歌单与演唱记录，但主线进度从高三重新开始。继续？")) return;
  stage.stop();
  startNewLifeSeason(profile);
  location.href = "play.html";
});

document.getElementById("btn-reset").addEventListener("click", () => {
  if (!confirm("这会清空全部档案（含歌单与记录）。确定？")) return;
  stage.stop();
  import("./profile.js").then(({ clearProfile }) => {
    clearProfile();
    location.href = "create.html";
  });
});

const sub = document.getElementById("letter-sub");
if (sub && profile.city) {
  sub.textContent = `${cityName(profile.city)}还在等你 · 歌单与记录都会留下`;
}
