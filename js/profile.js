/** 玩家档案 · localStorage */
const STORAGE_KEY = "townGirlProfile_v1";

export const TRAITS = [
  { id: "sensitive", name: "敏感细腻", shadow: "内耗，也最会共情" },
  { id: "ambitious", name: "要强上进", shadow: "焦虑、比较、难休息" },
  { id: "cheerful", name: "开朗会来事", shadow: "用热闹盖住孤独" },
  { id: "reserved", name: "慢热安静", shadow: "关键时刻爆发式表达" },
  { id: "rebellious", name: "不服管", shadow: "其实很怕让家里失望" },
  { id: "people_pleaser", name: "懂事体贴", shadow: "不会拒绝，积怨后崩" },
];

export const FAMILIES = [
  { id: "warm_support", name: "温暖支持", hint: "失败也可以回家" },
  { id: "high_expect", name: "高期待 / 看成绩", hint: "爱用「别人家」衡量你" },
  { id: "distant", name: "疏离少言", hint: "家里安静，心事难开口" },
  { id: "chaotic", name: "吵闹不稳定", hint: "你很早就想有自己的节奏" },
  { id: "single_heavy", name: "担子很重", hint: "经济或照料压在肩上" },
];

export const CITIES = [
  { id: "guangzhou", name: "广州", vibe: "烟火、包容、慢半拍" },
  { id: "shenzhen", name: "深圳", vibe: "快、拼、房租烫手" },
  { id: "beijing", name: "北京", vibe: "资源多，人也疏" },
];

/** 结局独舞 · 大学线选择 */
export const DANCE_STYLES = [
  { id: "ballet", name: "芭蕾" },
  { id: "belly", name: "肚皮舞" },
  { id: "zumba", name: "尊巴" },
  { id: "street", name: "街舞" },
  { id: "jazz", name: "爵士" },
  { id: "hiphop", name: "Hip-hop" },
];

export function defaultProfile() {
  return {
    name: "",
    childhoodPlace: "",
    highSchoolPlace: "",
    traits: [],
    family: "",
    siblings: "none", // none | younger | older | both
    siblingNote: "",
    onlyChildPressure: false,
    city: null,
    danceStyle: null, // ballet | belly | zumba | street | jazz | hiphop
    flags: {},
    music: {}, // { exam: { score, grade, perfect, miss, at }, ... }
    singLog: [], // { song, title, date, durationSec, transcript?, detectedTitle?, grade, total }
    songs: {
      unlocked: ["free_warmup", "exam"],
      custom: [],
      history: [],
    },
    life: {
      season: 1,
      arcsCompleted: 0,
      mode: "story", // story | companion
      totalSings: 0,
      streak: 0,
      lastDailyAt: null,
      dailySongId: null,
      dailyEventId: null,
      dailyGreeting: null,
    },
    imports: {
      packs: [],
      beats: [],
      beatsSeen: [],
      events: [],
      characters: [],
      dances: [],
    },
    growth: {
      achievements: [],
      unlockedAt: {},
    },
    lifeSeasons: [],
    stats: { totalSongs: 0, totalScore: 0, favoriteNode: null, longestCombo: 0 },
    chapter: "gaokao_prep",
    createdAt: null,
  };
}

function migrateProfile(p) {
  const base = defaultProfile();
  if (!p.songs) p.songs = { ...base.songs };
  if (!p.songs.unlocked) p.songs.unlocked = base.songs.unlocked;
  if (!p.songs.custom) p.songs.custom = [];
  if (!p.songs.history) p.songs.history = [];
  if (!p.life) p.life = { ...base.life };
  if (p.life.totalSings == null) p.life.totalSings = p.songs.history.length;
  if (!p.imports) p.imports = { packs: [], beats: [], beatsSeen: [], events: [], characters: [], dances: [] };
  if (!p.imports.packs) p.imports.packs = [];
  if (!p.imports.beats) p.imports.beats = [];
  if (!p.imports.beatsSeen) p.imports.beatsSeen = [];
  if (!p.imports.events) p.imports.events = [];
  if (!p.imports.characters) p.imports.characters = [];
  if (!p.imports.dances) p.imports.dances = [];
  if (!p.growth) p.growth = { achievements: [], unlockedAt: {} };
  if (p.life.streak == null) p.life.streak = 0;
  if (!p.singLog) p.singLog = [];
  if (!p.lifeSeasons) p.lifeSeasons = [];
  if (!p.stats) p.stats = { totalSongs: 0, totalScore: 0, favoriteNode: null, longestCombo: 0 };
  return p;
}

export function loadProfile() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return migrateProfile({ ...defaultProfile(), ...JSON.parse(raw) });
  } catch {
    return null;
  }
}

export function saveProfile(p) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
}

export function clearProfile() {
  localStorage.removeItem(STORAGE_KEY);
}

export function hasProfile() {
  const p = loadProfile();
  return !!(p && p.childhoodPlace && p.highSchoolPlace && p.family && p.traits?.length);
}

export function isCompanionMode(profile) {
  const p = profile || loadProfile();
  if (!p) return false;
  return p.life?.mode === "companion" || p.chapter === "companion_home" || !!p.flags?.season_1_complete;
}

export function traitNames(ids) {
  return (ids || [])
    .map((id) => TRAITS.find((t) => t.id === id)?.name)
    .filter(Boolean);
}

export function familyName(id) {
  return FAMILIES.find((f) => f.id === id)?.name || "";
}

export function cityName(id) {
  return CITIES.find((c) => c.id === id)?.name || "";
}

export function danceStyleName(id) {
  return DANCE_STYLES.find((d) => d.id === id)?.name || "";
}

/** 根据性格+家庭挑一句「开口方式」旁白 */
export function voiceFlavor(profile) {
  const t = profile.traits?.[0];
  const f = profile.family;
  const map = {
    sensitive: "你把心事咽下去，声音却轻轻的。",
    ambitious: "你下意识挺直背，像在对谁证明。",
    cheerful: "你先笑了一下，才敢说正经的。",
    reserved: "你沉默很久，才挤出一句完整的话。",
    rebellious: "你说得很快，像怕被打断。",
    people_pleaser: "你先顾着别人的脸色，才想起自己。",
  };
  const fam = {
    high_expect: "脑海里闪过家里问成绩的口气。",
    distant: "你甚至不知道该给谁打电话。",
    chaotic: "你突然很想要一段真正安静的日子。",
    single_heavy: "你算了算这个月还能不能再花。",
    warm_support: "你想起有人说过：回来也没关系。",
  };
  let sib = "";
  if (profile.siblings && profile.siblings !== "none") {
    sib = "你还想起家里的弟弟妹妹——有些决定，从来不只关于你一个人。";
  } else if (profile.onlyChildPressure) {
    sib = "作为家里唯一的孩子，失败好像无处可以躲。";
  }
  return [map[t] || "", fam[f] || "", sib].filter(Boolean).join(" ");
}
