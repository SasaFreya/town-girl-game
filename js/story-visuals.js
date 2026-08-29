/**
 * 剧情美术 · 统一 Pastel 场景库 + 台词 scene 键 + 乡镇/城市分层
 * 规则：全幅场景图；立绘用 char-girl-vn-cutout；禁用白底贴图当背景
 */

const BASE = "assets/generated";
const V = "?v=8";

/** 场景 ID → 全幅图（原创，非白底） · 对齐 docs/美术与配图规范.md §B */
export const SCENES = {
  // 入口 / 创角
  cover_title: `${BASE}/scenes/scene-cover-title.png${V}`,
  childhood_home: `${BASE}/scenes/scene-childhood-home.png${V}`,
  // 乡镇 / 成长地
  hometown_hills: `${BASE}/scenes/scene-hometown-hills.png${V}`,
  hometown_night: `${BASE}/scenes/scene-prep-desk.png${V}`,
  prep_desk: `${BASE}/scenes/scene-prep-desk.png${V}`,
  // 城市抵达
  guangzhou: `${BASE}/scenes/scene-guangzhou-evening.png${V}`,
  shenzhen: `${BASE}/scenes/scene-shenzhen-twilight.png${V}`,
  beijing: `${BASE}/scenes/scene-beijing-winter.png${V}`,
  beijing_winter: `${BASE}/scenes/scene-beijing-winter.png${V}`,
  // 大学 / 社交 / 实习
  campus_path: `${BASE}/scenes/scene-campus-path.png${V}`,
  library_quiet: `${BASE}/scenes/scene-library-quiet.png${V}`,
  dorm_night: `${BASE}/scenes/scene-dorm-night.png${V}`,
  cafe_warm: `${BASE}/scenes/scene-cafe-warm.png${V}`,
  hotel_lounge: `${BASE}/scenes/scene-hotel-lounge.png${V}`,
  office_mirror: `${BASE}/scenes/scene-office-mirror.png${V}`,
  interview_mirror: `${BASE}/scenes/scene-interview-mirror.png${V}`,
};

/** 规范 §B 绑定表 · 用于验收与 fallback 文件名解析 */
export const SCENE_FILES = {
  cover_title: "scene-cover-title.png",
  childhood_home: "scene-childhood-home.png",
  hometown_hills: "scene-hometown-hills.png",
  hometown_night: "scene-prep-desk.png",
  prep_desk: "scene-prep-desk.png",
  guangzhou: "scene-guangzhou-evening.png",
  shenzhen: "scene-shenzhen-twilight.png",
  beijing: "scene-beijing-winter.png",
  beijing_winter: "scene-beijing-winter.png",
  campus_path: "scene-campus-path.png",
  library_quiet: "scene-library-quiet.png",
  dorm_night: "scene-dorm-night.png",
  cafe_warm: "scene-cafe-warm.png",
  hotel_lounge: "scene-hotel-lounge.png",
  office_mirror: "scene-office-mirror.png",
  interview_mirror: "scene-interview-mirror.png",
};

export const CITY_SCENE = {
  guangzhou: SCENES.guangzhou,
  shenzhen: SCENES.shenzhen,
  beijing: SCENES.beijing,
};

/** 章节默认（无 line.scene 时） */
export const CHAPTER_DEFAULT_SCENE = {
  gaokao_prep: "prep_desk",
  city_arrive: null,
  uni_fresh_quiet: "library_quiet",
  uni_club: "campus_path",
  uni_sania: "hometown_hills",
  social_hotel: "hotel_lounge",
  romance_meet: "campus_path",
  romance_sweet: "childhood_home",
  romance_crack: "cafe_warm",
  romance_peak: "campus_path",
  romance_pause: "dorm_night",
  fork_path: "cafe_warm",
  kaoyan_prep: "beijing_winter",
  kaoyan_result: "beijing_winter",
  kaoyan_pass: "beijing_winter",
  kaoyan_edge: "beijing_winter",
  kaoyan_fail: "beijing_winter",
  gap_work: "office_mirror",
  uni_intern: "interview_mirror",
  social_team: "hotel_lounge",
  uni_thesis: "library_quiet",
  uni_recruit: "interview_mirror",
};

export const WHO_STYLE = {
  旁白: { showActor: false, tag: "#8a9e8a" },
  你: { showActor: true, tag: "#e07a5f" },
  小雯: { showActor: false, tag: "#7eb8c4" },
  阿杰: { showActor: false, tag: "#c5a8d5" },
  阿凯: { showActor: false, tag: "#d4a574" },
  王姐: { showActor: false, tag: "#6d7a72" },
};

const CHAR_DEFAULT = `${BASE}/character/char-girl-vn-cutout.png${V}`;

export const PROTAGONIST = CHAR_DEFAULT;
export const COVER_SCENE = SCENES.cover_title;
export const CREATE_SCENE = SCENES.childhood_home;

export function letterScene(profile) {
  if (profile?.city && CITY_SCENE[profile.city]) return CITY_SCENE[profile.city];
  return SCENES.hometown_hills;
}

function moodFor(sceneId, chapter) {
  if (sceneId === "hometown_night" || sceneId === "prep_desk" || sceneId === "dorm_night") {
    return "night";
  }
  if (sceneId === "beijing_winter") return "cool";
  if (chapter.includes("romance")) return "warm";
  if (sceneId === "hotel_lounge" || sceneId === "cafe_warm") return "warm";
  return "neutral";
}

function resolveSceneId(chapter, line, profile) {
  if (line?.scene && SCENES[line.scene]) return line.scene;
  if (chapter === "city_arrive" && profile?.city) return profile.city;
  const def = CHAPTER_DEFAULT_SCENE[chapter];
  if (def) return def;
  if (profile?.city && CITY_SCENE[profile.city]) return profile.city;
  return "hometown_hills";
}

function resolveBgUrl(sceneId, profile) {
  if (CITY_SCENE[sceneId]) return CITY_SCENE[sceneId];
  return SCENES[sceneId] || SCENES.hometown_hills;
}

function protagonistSrc(_chapter) {
  return CHAR_DEFAULT;
}

/** @param {{ chapter: string, who?: string, line?: object }} ctx */
export function resolveVisuals(ctx, profile) {
  const { chapter, who = "旁白", line = null } = ctx;
  const sceneId = resolveSceneId(chapter, line, profile);
  const bg = resolveBgUrl(sceneId, profile);
  const style = WHO_STYLE[who] || WHO_STYLE.旁白;
  return {
    sceneId,
    bg,
    actor: style.showActor ? protagonistSrc(chapter) : null,
    actorAlt: profile?.name || "你",
    tagColor: style.tag,
    mood: moodFor(sceneId, chapter),
  };
}

export function applyVisuals(els, chapter, who, profile, line = null) {
  const v = resolveVisuals({ chapter, who, line }, profile);
  if (els.bgImg) {
    if (els.bgImg.dataset.scene !== v.sceneId) {
      els.bgImg.style.opacity = "0";
      els.bgImg.onload = () => {
        els.bgImg.style.opacity = "1";
      };
      els.bgImg.src = v.bg;
      els.bgImg.dataset.scene = v.sceneId;
    }
  }
  if (els.stage) els.stage.dataset.mood = v.mood;
  if (els.actorWrap && els.actorImg) {
    if (v.actor) {
      els.actorWrap.hidden = false;
      els.actorImg.src = v.actor;
      els.actorImg.alt = v.actorAlt;
    } else {
      els.actorWrap.hidden = true;
    }
  }
  if (els.whoTag) els.whoTag.style.background = v.tagColor;
}

/** 音乐关背景：乡镇备考 vs 已选城市 */
export function musicLevelBg(profile, slot) {
  if (slot === "exam") return SCENES.prep_desk;
  if (slot === "kaoyan" || profile?.city === "beijing") {
    return SCENES.beijing_winter;
  }
  if (profile?.city && CITY_SCENE[profile.city]) {
    return CITY_SCENE[profile.city];
  }
  return SCENES.hometown_hills;
}
