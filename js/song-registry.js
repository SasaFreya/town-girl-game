/**
 * 歌曲关卡注册表 · 内置 + 用户 custom 合并
 */
import { SCENES } from "./story-visuals.js";

/** @typedef {{ id:string, title:string, scene:string, slot:string, unlock:string, intro?:string, source?:string, packId?:string, tags?:string[] }} SongDef */

export const BUILTIN_SONGS = [
  {
    id: "free_warmup",
    title: "随便哼一段",
    scene: "dorm_night",
    slot: "free_warmup",
    unlock: "start",
    intro: "不绑剧情，打开麦就唱。",
    tags: ["解压", "日常"],
  },
  {
    id: "exam",
    title: "考前 · 壮胆",
    scene: "prep_desk",
    slot: "exam",
    unlock: "start",
    intro: "高三备考夜，唱给自己听。",
    tags: ["主线", "备考"],
  },
  {
    id: "kaoyan",
    title: "备考夜 · 考研",
    scene: "library_quiet",
    slot: "kaoyan",
    unlock: "flag:path_kaoyan",
    intro: "图书馆闭馆后，还需要一口气。",
    tags: ["主线", "考研"],
  },
  {
    id: "overtime",
    title: "加班夜 · 封版前",
    scene: "office_mirror",
    slot: "overtime",
    unlock: "flag:went_team_build",
    intro: "大厂深夜，用歌把呼吸找回来。",
    tags: ["职场", "大厂"],
  },
  {
    id: "heart",
    title: "心事 · 想唱不敢点的歌",
    scene: "cafe_warm",
    slot: "heart",
    unlock: "flag:romance_started",
    intro: "喜欢说不出口，先唱给空气。",
    tags: ["恋爱"],
  },
  {
    id: "rain",
    title: "雨天 · 宿舍",
    scene: "dorm_night",
    slot: "rain",
    unlock: "history:3",
    intro: "唱够 3 次，解锁这首。",
    tags: ["日常"],
  },
  {
    id: "campus",
    title: "校园 · 社团散场",
    scene: "campus_path",
    slot: "campus",
    unlock: "flag:chose_dance_class",
    intro: "练完舞，还想哼一句。",
    tags: ["大学"],
  },
];

const SCENE_IDS = new Set(Object.keys(SCENES));

export function allSongDefs(profile) {
  const custom = (profile?.songs?.custom || []).map((s) => ({
    ...s,
    source: s.source || "import",
  }));
  const byId = new Map();
  for (const s of BUILTIN_SONGS) byId.set(s.id, { ...s, source: "builtin" });
  for (const s of custom) byId.set(s.id, s);
  return [...byId.values()];
}

export function getSong(id, profile) {
  return allSongDefs(profile).find((s) => s.id === id) || null;
}

export function songSceneUrl(sceneId) {
  return SCENES[sceneId] || SCENES.dorm_night;
}

export function isValidScene(sceneId) {
  return SCENE_IDS.has(sceneId);
}
