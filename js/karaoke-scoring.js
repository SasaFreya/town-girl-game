/**
 * 卡拉OK 总分 · 评级 · 叙事加成
 */
import { recordSongPlay } from "./growth-engine.js";

export const KARAOKE_WEIGHTS = {
  pitch: 0.3,
  rhythm: 0.28,
  volume: 0.18,
  stability: 0.24,
};

export function karaokeTotal(metrics) {
  const w = KARAOKE_WEIGHTS;
  return Math.round(
    metrics.pitch * w.pitch +
      metrics.rhythm * w.rhythm +
      metrics.volume * w.volume +
      metrics.stability * w.stability,
  );
}

/** S/A/B/C/D · 不卡关 */
export function gradeFromKaraokeTotal(total) {
  if (total >= 90) return "S";
  if (total >= 80) return "A";
  if (total >= 70) return "B";
  if (total >= 55) return "C";
  return "D";
}

export function gradeLabel(g) {
  return {
    S: "从容",
    A: "尽力",
    B: "真实",
    C: "仍来了",
    D: "也算唱过",
  }[g] || g;
}

/** 写入 profile 的轻量「心态/社交」加成（供旁白/信读取） */
export function narrativeBonuses(total, grade) {
  const mood = grade === "S" ? 18 : grade === "A" ? 15 : grade === "B" ? 10 : grade === "C" ? 6 : 3;
  const social = grade === "S" || grade === "A" ? 8 : grade === "B" ? 5 : 2;
  return { mood, social, total };
}

export function applyKaraokeResult(profile, { song, title, metrics, transcript, detectedTitle }) {
  const total = karaokeTotal(metrics);
  const grade = gradeFromKaraokeTotal(total);
  const bonuses = narrativeBonuses(total, grade);

  if (!profile.music) profile.music = {};
  profile.music[song] = {
    score: total,
    grade,
    total,
    karaoke: { ...metrics },
    mode: "karaoke",
    at: new Date().toISOString(),
    transcript: transcript || null,
    detectedTitle: detectedTitle || null,
  };

  profile.flags = profile.flags || {};
  profile.flags.last_music_song = song;
  profile.flags.last_music_grade = grade;
  profile.flags.last_karaoke_total = total;
  profile.flags.mood_bonus = (profile.flags.mood_bonus || 0) + bonuses.mood;
  profile.flags.social_bonus = (profile.flags.social_bonus || 0) + bonuses.social;

  if (song === "exam") profile.flags.exam_grade = grade;
  if (song === "kaoyan") profile.flags.kaoyan_music_grade = grade;

  recordSongPlay(profile, {
    songId: song,
    title: title || song,
    grade,
    total,
    karaoke: metrics,
    transcript,
    detectedTitle,
  });

  return { grade, total, bonuses };
}
