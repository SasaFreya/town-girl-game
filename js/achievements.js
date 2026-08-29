/**
 * 生长里程碑 · 演唱 / 群舞 / 导入
 */
import { saveProfile } from "./profile.js";

export const ACHIEVEMENTS = [
  { id: "first_sing", title: "开嗓", desc: "唱过第一首歌", icon: "🎤" },
  { id: "sing_5", title: "常来常往", desc: "累计开嗓 5 次", icon: "🎵" },
  { id: "sing_10", title: "麦霸入门", desc: "累计开嗓 10 次", icon: "🌟" },
  { id: "sing_47", title: "四十七次日落", desc: "累计开嗓 47 次", icon: "🌅" },
  { id: "grade_s", title: "从容", desc: "拿到一次 S 评级", icon: "✨" },
  { id: "import_1", title: "自己长出来的", desc: "导入第一个内容包", icon: "📦" },
  { id: "season_1", title: "第一季收束", desc: "走完第一季人生", icon: "💌" },
  { id: "dance_4", title: "群舞成形", desc: "结局群舞 4 人以上", icon: "💃" },
  { id: "streak_7", title: "七日陪伴", desc: "连续 7 天回城里", icon: "🔥" },
];

function ensureGrowth(profile) {
  if (!profile.growth) profile.growth = { achievements: [], unlockedAt: {} };
  if (!profile.growth.achievements) profile.growth.achievements = [];
  if (!profile.growth.unlockedAt) profile.growth.unlockedAt = {};
  return profile.growth;
}

function checks(profile) {
  const h = profile.songs?.history || [];
  const hasS = h.some((x) => x.grade === "S");
  const packs = profile.imports?.packs?.length || 0;
  const friends = (profile.imports?.characters?.length || 0) + Object.keys(profile.flags || {}).filter((k) =>
    ["went_hotel", "romance_ok", "path_job", "went_team_build"].some((f) => k.includes(f.split("_")[0])),
  ).length;

  return {
    first_sing: (profile.life?.totalSings || 0) >= 1,
    sing_5: (profile.life?.totalSings || 0) >= 5,
    sing_10: (profile.life?.totalSings || 0) >= 10,
    sing_47: (profile.life?.totalSings || 0) >= 47,
    grade_s: hasS,
    import_1: packs >= 1,
    season_1: (profile.life?.arcsCompleted || 0) >= 1,
    dance_4: friends >= 3,
    streak_7: (profile.life?.streak || 0) >= 7,
  };
}

export function checkAchievements(profile) {
  const growth = ensureGrowth(profile);
  const c = checks(profile);
  const newly = [];

  for (const ach of ACHIEVEMENTS) {
    if (growth.achievements.includes(ach.id)) continue;
    if (c[ach.id]) {
      growth.achievements.push(ach.id);
      growth.unlockedAt[ach.id] = new Date().toISOString();
      newly.push(ach);
    }
  }

  if (newly.length) saveProfile(profile);
  return newly;
}

export function listAchievements(profile) {
  const growth = ensureGrowth(profile);
  const unlocked = new Set(growth.achievements);
  return ACHIEVEMENTS.map((a) => ({
    ...a,
    unlocked: unlocked.has(a.id),
    at: growth.unlockedAt?.[a.id],
  }));
}

export function growthStats(profile) {
  const h = profile.songs?.history || [];
  const totals = h.map((x) => x.total).filter(Boolean);
  const avg = totals.length ? Math.round(totals.reduce((a, b) => a + b, 0) / totals.length) : 0;
  const first = totals[0] || 0;
  const last = totals[totals.length - 1] || 0;
  const moodTags = {};
  for (const s of profile.songs?.custom || []) {
    if (s.tags?.[0]) moodTags[s.tags[0]] = (moodTags[s.tags[0]] || 0) + 1;
  }
  const topMood = Object.entries(moodTags).sort((a, b) => b[1] - a[1])[0]?.[0] || "日常";

  return {
    totalSings: profile.life?.totalSings || 0,
    avgScore: avg,
    pitchProgress: last - first,
    topMood,
    streak: profile.life?.streak || 0,
  };
}
