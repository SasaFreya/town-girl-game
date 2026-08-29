/**
 * 每日陪伴循环 · 签到 / 今日推荐 / 周末总结
 */
import { allSongDefs } from "./song-registry.js";
import { evaluateRule } from "./condition-evaluator.js";
import { saveProfile } from "./profile.js";
import { checkAchievements } from "./achievements.js";
import { allEvents } from "./weekend-events.js";

const GREETINGS = [
  "今天不用证明什么，哼一句就好。",
  "城里还在，歌单也在。",
  "回来就好，麦克风不会评判你。",
  "今日运势：适合把心事唱轻一点。",
];

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function yesterdayKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

function hashPick(arr, seed) {
  if (!arr.length) return null;
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return arr[h % arr.length];
}

export function pickDailySong(profile) {
  const defs = allSongDefs(profile);
  const unlocked = new Set(profile.songs?.unlocked || []);
  const pool = defs.filter((s) => unlocked.has(s.id));
  if (!pool.length) return defs[0]?.id || "free_warmup";
  return hashPick(pool, `${todayKey()}-${profile.name || "u"}`).id;
}

export function pickDailyEvent(profile) {
  const events = allEvents(profile);
  const isWeekend = [0, 6].includes(new Date().getDay());
  const eligible = events.filter((ev) => {
    const cond = ev.trigger || ev.condition;
    if (!cond) return !isWeekend || ev.tags?.includes("weekend");
    const ctx = { ...profile, flags: { ...profile.flags, _daily: todayKey() } };
    if (!evaluateRule(cond, ctx)) return false;
    if (isWeekend && ev.priority == null && !cond.weekend && !ev.tags?.includes("weekend")) {
      return false;
    }
    return true;
  });

  if (!eligible.length && isWeekend) {
    const fallback = events.filter((e) => e.tags?.includes("weekend") || e.trigger?.weekend);
    if (fallback.length) return (hashPick(fallback, todayKey())?.eventId || hashPick(fallback, todayKey())?.id);
  }

  eligible.sort((a, b) => (b.priority || 0) - (a.priority || 0));
  const pool = eligible.filter((e) => (e.priority || 0) === (eligible[0]?.priority || 0));
  const ev = hashPick(pool.length ? pool : eligible, todayKey());
  return ev ? ev.eventId || ev.id : null;
}

export function isWeekend() {
  return [0, 6].includes(new Date().getDay());
}

export function getDailyGreeting(profile) {
  return hashPick(GREETINGS, `${todayKey()}-g-${profile.city || "x"}`);
}

export function runDailyTick(profile) {
  const life = profile.life || {};
  const today = todayKey();

  if (life.lastDailyAt === today) {
    if (!life.dailyEventId) {
      life.dailyEventId = pickDailyEvent(profile);
      profile.life = life;
      saveProfile(profile);
    }
    return {
      alreadyDone: true,
      greeting: life.dailyGreeting || getDailyGreeting(profile),
      dailySongId: life.dailySongId,
      dailyEventId: life.dailyEventId,
      streak: life.streak || 0,
    };
  }

  if (life.lastDailyAt === yesterdayKey()) {
    life.streak = (life.streak || 0) + 1;
  } else if (life.lastDailyAt) {
    life.streak = 1;
  } else {
    life.streak = 1;
  }

  life.lastDailyAt = today;
  life.dailyGreeting = getDailyGreeting(profile);
  life.dailySongId = pickDailySong(profile);
  life.dailyEventId = pickDailyEvent(profile);
  profile.life = life;

  const achievements = checkAchievements(profile);
  saveProfile(profile);

  return {
    alreadyDone: false,
    greeting: life.dailyGreeting,
    dailySongId: life.dailySongId,
    dailyEventId: life.dailyEventId,
    streak: life.streak,
    achievements,
  };
}

export function getWeeklySummary(profile) {
  const weekAgo = Date.now() - 7 * 86400000;
  const recent = (profile.songs?.history || []).filter((h) => new Date(h.at).getTime() >= weekAgo);
  const newUnlocks = (profile.songs?.unlocked || []).length;
  const packs = profile.imports?.packs?.filter((p) => new Date(p.importedAt).getTime() >= weekAgo) || [];

  return {
    singCount: recent.length,
    avgScore: recent.length
      ? Math.round(recent.reduce((a, b) => a + (b.total || 0), 0) / recent.length)
      : 0,
    newUnlocks,
    newPacks: packs.length,
    isWeekend: [0, 6].includes(new Date().getDay()),
  };
}

export function getDailyEventLines(profile) {
  const id = profile.life?.dailyEventId;
  if (!id) return null;
  const ev = allEvents(profile).find((e) => (e.eventId || e.id) === id);
  if (!ev) return null;
  return ev.dialogues || ev.lines || [];
}

export function getDailyEvent(profile) {
  const id = profile.life?.dailyEventId;
  if (!id) return null;
  return allEvents(profile).find((e) => (e.eventId || e.id) === id) || null;
}
