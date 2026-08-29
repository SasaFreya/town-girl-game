/**
 * 用户内容包导入 · 委托 ContentLoader
 */
import { ContentLoader } from "./content-loader.js";
import { loadProfile } from "./profile.js";

export { ContentLoader };

export function validatePack(raw) {
  return ContentLoader.validate(raw);
}

export function importPackFromJson(jsonString) {
  return ContentLoader.loadFromJson(jsonString);
}

export function importPackFromFile(file) {
  return ContentLoader.loadFromFile(file);
}

export function importSongFromForm(form) {
  const profile = loadProfile();
  if (!profile) return { ok: false, error: "请先创建角色" };
  const pack = ContentLoader.createSongPack(form);
  return ContentLoader.loadIntoProfile(profile, pack);
}

export const EXAMPLE_PACK = {
  packId: "example-late-night",
  version: 1,
  type: "mixed",
  title: "示例 · 深夜歌单",
  author: "Town Girl Game",
  songs: [
    {
      id: "song-metro-3am",
      title: "末班地铁",
      scene: "dorm_night",
      slot: "song-metro-3am",
      unlock: "start",
      intro: "加班回家，还想哼一句。",
      tags: ["示例", "深夜"],
      mood: "relaxed",
    },
    {
      id: "song-tea-break",
      title: "工位奶茶",
      scene: "office_mirror",
      slot: "song-tea-break",
      unlock: "history:1",
      intro: "唱过一次就能解锁。",
      tags: ["示例", "职场"],
    },
  ],
  storyBeats: [
    {
      id: "beat-metro",
      trigger: { afterSong: "song-metro-3am", minGrade: "C" },
      lines: [{ who: "旁白", text: "哼完这一首，末班车好像也没那么冷。", scene: "dorm_night" }],
    },
    {
      id: "beat-home-welcome",
      trigger: { onHome: true },
      lines: [{ who: "旁白", text: "城里亮着灯。你想唱什么，歌单都在。", scene: "cafe_warm" }],
    },
  ],
  characters: [
    {
      id: "roommate_azhen",
      name: "阿珍",
      palette: { ink: "#f5d5cb", accent: "#e07a5f", hair: "short" },
      joinDanceCondition: { history: 1 },
      dancePosition: "right",
    },
  ],
  events: [
    {
      eventId: "daily_cafe_cat",
      title: "咖啡馆门口的猫",
      trigger: { mode: "companion", probability: 0.35 },
      dialogues: [
        { speaker: "narrator", text: "店门口有只猫蹭了蹭你的鞋尖。" },
        { speaker: "player", text: "（蹲下来）今天也辛苦了。" },
      ],
    },
  ],
};

export const EXAMPLE_EVENT_PACK = {
  packId: "example-metro-cat",
  version: 1,
  type: "events",
  title: "示例 · 地铁猫事件",
  events: [
    {
      eventId: "event_metro_cat",
      title: "地铁上遇到猫",
      trigger: { stage: "companion", probability: 0.2, stats: { mindset: "<50" } },
      dialogues: [
        { speaker: "narrator", text: "地铁门快关的时候，一只橘猫窜了进来。" },
        { speaker: "player", text: "（惊讶）这猫…？" },
      ],
      choices: [
        { text: "抱它去下一站", effects: { mindset: 10 }, flags: { saved_cat: true } },
        { text: "假装没看见", effects: { mindset: -3 } },
      ],
    },
  ],
};

export function importExamplePack() {
  const profile = loadProfile();
  if (!profile) return { ok: false, error: "请先创建角色" };
  if (ContentLoader.isPackLoaded(profile, EXAMPLE_PACK.packId)) {
    return { ok: false, error: "示例包已导入" };
  }
  return ContentLoader.loadIntoProfile(profile, EXAMPLE_PACK);
}

export async function scanOfficialContent() {
  return ContentLoader.scanOfficialPacks();
}
