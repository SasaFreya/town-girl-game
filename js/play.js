import { loadProfile, saveProfile, hasProfile } from "./profile.js";
import { scriptForChapter, CHAPTER_TITLE } from "./story-data.js";
import { applyVisuals } from "./story-visuals.js";
import { buildGeneratedPlayScript, generateStory } from "./story-generator.js";
import { finishGeneratedStory } from "./save-system.js";

if (!hasProfile()) {
  location.href = "create.html";
}

const profile = loadProfile();
const whoEl = document.getElementById("who");
const lineEl = document.getElementById("line");
const nextEl = document.getElementById("next");
const choicesEl = document.getElementById("choices");
const titleEl = document.getElementById("chapter-title");
const whoamiEl = document.getElementById("whoami");
const stageEl = document.getElementById("stage");
const bgImgEl = document.getElementById("bg-img");
const actorWrapEl = document.getElementById("actor");
const actorImgEl = document.getElementById("actor-img");

const visualEls = {
  stage: stageEl,
  bgImg: bgImgEl,
  actorWrap: actorWrapEl,
  actorImg: actorImgEl,
  whoTag: whoEl,
};

let step = 0;
let script = [];

function refreshMeta() {
  if (profile.chapter === "generated_node" && profile.generatedNode?.story?.title) {
    titleEl.textContent = profile.generatedNode.story.title;
  } else {
    titleEl.textContent = CHAPTER_TITLE[profile.chapter] || profile.chapter;
  }
  if (whoamiEl) whoamiEl.hidden = true;
  applyVisuals(visualEls, profile.chapter, script[step]?.who || "旁白", profile, script[step]);
}

function loadChapter() {
  if (profile.chapter === "ending") {
    location.href = "letter.html";
    return;
  }
  if (profile.chapter === "generated_node" && profile.generatedNode?.active) {
    const phase = profile.generatedNode.phase || "prologue";
    script = buildGeneratedPlayScript(profile.generatedNode, phase);
    step = 0;
    refreshMeta();
    render();
    return;
  }
  script = scriptForChapter(profile.chapter, profile);
  step = 0;
  refreshMeta();
  render();
}

function applyChoice(choice) {
  if (choice.danceStyle) {
    profile.danceStyle = choice.danceStyle;
    profile.flags.chose_dance_class = true;
  }
  if (choice.flag) {
    profile.flags[choice.flag] = true;
    if (choice.flag === "generated_skipped_sing" && profile.generatedNode?.active) {
      profile.generatedNode.phase = "aftermath";
      profile.generatedNode.grade = "C";
      if (profile.generatedNode.story?.branches) {
        profile.generatedNode.story = generateStory(
          {
            nodeType: profile.generatedNode.type,
            title: profile.generatedNode.story.title,
            prologue: profile.generatedNode.story.prologue,
            branches: profile.generatedNode.story.branches,
            epilogue: profile.generatedNode.story.epilogue,
            background: profile.generatedNode.story.background,
          },
          profile.generatedNode.parsed,
          "C",
          profile
        );
      }
      saveProfile(profile);
      loadChapter();
      return;
    }
  }
  if (Array.isArray(choice.flags)) {
    for (const f of choice.flags) profile.flags[f] = true;
  }
  if (choice.flag === "went_hotel") profile.flags.wen_bond = true;
  if (choice.city) profile.city = choice.city;
  if (choice.href) {
    saveProfile(profile);
    location.href = choice.href;
    return;
  }
  if (choice.next) {
    if (choice.next === "gaokao_prep" && profile.chapter === "generated_node") {
      finishGeneratedStory(profile);
    } else {
      profile.chapter = choice.next;
    }
    saveProfile(profile);
    loadChapter();
    return;
  }
  step += 1;
  saveProfile(profile);
  render();
}

function render() {
  const line = script[step];
  if (!line) {
    // 章节自然结束：按默认推进
    const fallback = {
      gaokao_prep: "city_arrive",
      city_arrive: "uni_club",
      uni_fresh_quiet: "uni_club",
      uni_club: "romance_meet",
      uni_sania: "romance_meet",
      social_hotel: "fork_path",
      romance_meet: "romance_sweet",
      romance_sweet: "romance_crack",
      romance_crack: "fork_path",
      romance_peak: "fork_path",
      romance_pause: "fork_path",
      fork_path: "uni_intern",
      kaoyan_prep: "kaoyan_result",
      kaoyan_result: "uni_thesis",
      kaoyan_pass: "uni_thesis",
      kaoyan_edge: "uni_thesis",
      kaoyan_fail: "uni_intern",
      gap_work: "fork_path",
      uni_intern: "uni_recruit",
      social_team: "uni_recruit",
      uni_thesis: "uni_recruit",
      uni_recruit: "ending",
    }[profile.chapter];
    if (fallback) {
      profile.chapter = fallback;
      saveProfile(profile);
      loadChapter();
    }
    return;
  }

  whoEl.textContent = line.who || "旁白";
  lineEl.textContent = line.text;
  applyVisuals(visualEls, profile.chapter, line.who, profile, line);
  const hasChoices = Array.isArray(line.choices) && line.choices.length;
  nextEl.style.visibility = hasChoices ? "hidden" : "visible";

  if (hasChoices) {
    choicesEl.classList.remove("hidden");
    choicesEl.innerHTML = "";
    for (const c of line.choices) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = c.label;
      btn.addEventListener("click", () => applyChoice(c));
      choicesEl.appendChild(btn);
    }
  } else {
    choicesEl.classList.add("hidden");
    choicesEl.innerHTML = "";
  }
}

nextEl.addEventListener("click", () => {
  step += 1;
  render();
});

saveProfile(profile);
loadChapter();
