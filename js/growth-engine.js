/**
 * 陪伴生长 · 解锁、演唱记录、季终、导入合并
 */
import { allSongDefs, isValidScene } from "./song-registry.js";
import { saveProfile } from "./profile.js";
import { evaluateRule } from "./condition-evaluator.js";
import { checkAchievements } from "./achievements.js";

function ensureSongs(profile) {
  if (!profile.songs) {
    profile.songs = { unlocked: ["free_warmup", "exam"], custom: [], history: [] };
  }
  if (!profile.songs.unlocked) profile.songs.unlocked = ["free_warmup", "exam"];
  if (!profile.songs.custom) profile.songs.custom = [];
  if (!profile.songs.history) profile.songs.history = [];
  return profile.songs;
}

function ensureLife(profile) {
  if (!profile.life) {
    profile.life = { season: 1, arcsCompleted: 0, mode: "story", totalSings: 0 };
  }
  if (profile.life.totalSings == null) profile.life.totalSings = profile.songs?.history?.length || 0;
  return profile.life;
}

function parseUnlock(rule, profile) {
  return evaluateRule(rule, profile);
}

export function evaluateUnlocks(profile) {
  const songs = ensureSongs(profile);
  const unlocked = new Set(songs.unlocked);
  for (const def of allSongDefs(profile)) {
    if (parseUnlock(def.unlock, profile)) unlocked.add(def.id);
  }
  songs.unlocked = [...unlocked];
  return songs.unlocked;
}

export function recordSongPlay(profile, { songId, title, grade, total, karaoke, transcript, detectedTitle }) {
  ensureSongs(profile);
  const life = ensureLife(profile);

  profile.songs.history.push({
    songId,
    title: title || songId,
    grade,
    total,
    karaoke: karaoke ? { ...karaoke } : null,
    transcript: transcript || null,
    detectedTitle: detectedTitle || null,
    at: new Date().toISOString(),
    season: life.season || 1,
  });

  life.totalSings = (life.totalSings || 0) + 1;
  life.lastSingAt = new Date().toISOString();

  evaluateUnlocks(profile);
  checkAchievements(profile);
  saveProfile(profile);
  return profile.songs.history[profile.songs.history.length - 1];
}

export function completeStorySeason(profile) {
  const life = ensureLife(profile);
  life.arcsCompleted = (life.arcsCompleted || 0) + 1;
  life.mode = "companion";
  life.lastArcAt = new Date().toISOString();
  profile.flags = profile.flags || {};
  profile.flags.season_1_complete = true;
  profile.chapter = "companion_home";
  evaluateUnlocks(profile);
  saveProfile(profile);
  return life;
}

export function startNewLifeSeason(profile) {
  const life = ensureLife(profile);
  life.season = (life.season || 1) + 1;
  life.mode = "story";
  profile.flags = { ...(profile.flags || {}), prior_season: life.season - 1 };
  profile.chapter = "gaokao_prep";
  profile.music = {};
  saveProfile(profile);
  return life;
}

export function mergeContentPack(profile, pack) {
  return import("./content-loader.js").then(({ ContentLoader }) =>
    ContentLoader.loadIntoProfile(profile, pack),
  );
}

/** 同步合并 · 供已有调用方 */
export function mergeContentPackSync(profile, pack) {
  // 保留轻量 songs-only 路径，ContentLoader 在 import 层统一
  ensureSongs(profile);
  if (!profile.imports) profile.imports = { packs: [], beats: [], events: [], characters: [], dances: [], beatsSeen: [] };
  if (profile.imports.packs.some((p) => p.packId === pack.packId)) {
    return { ok: false, error: "该内容包已导入过" };
  }

  for (const song of pack.songs || []) {
    if (!isValidScene(song.scene)) {
      return { ok: false, error: `未知场景: ${song.scene}` };
    }
    profile.songs.custom.push({
      id: song.id,
      title: song.title,
      scene: song.scene,
      slot: song.slot || song.id,
      unlock: song.unlock || "start",
      intro: song.intro || "",
      tags: song.tags || [],
      source: "import",
      packId: pack.packId,
    });
    if (song.unlock === "start" || !song.unlock) {
      profile.songs.unlocked.push(song.id);
    }
  }

  if (pack.storyBeats?.length) {
    if (!profile.imports.beats) profile.imports.beats = [];
    profile.imports.beats.push(...pack.storyBeats.map((b) => ({ ...b, packId: pack.packId })));
  }

  profile.imports.packs.push({
    packId: pack.packId,
    title: pack.title,
    importedAt: new Date().toISOString(),
    songCount: pack.songs?.length || 0,
  });

  evaluateUnlocks(profile);
  checkAchievements(profile);
  saveProfile(profile);
  return { ok: true, added: pack.songs?.length || 0 };
}

export function recentHistory(profile, limit = 8) {
  return (profile.songs?.history || []).slice(-limit).reverse();
}

export function isSongUnlocked(profile, songId) {
  evaluateUnlocks(profile);
  return (profile.songs?.unlocked || []).includes(songId);
}
