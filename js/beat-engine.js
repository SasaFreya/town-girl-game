/**
 * 叙事 beat 引擎 · 唱后 / 回城 / 每日触发
 */
import { gradeOrder } from "./condition-evaluator.js";
import { saveProfile } from "./profile.js";

function ensureSeen(profile) {
  if (!profile.imports) profile.imports = { packs: [], beats: [], beatsSeen: [] };
  if (!profile.imports.beatsSeen) profile.imports.beatsSeen = [];
  return profile.imports.beatsSeen;
}

export function isBeatSeen(profile, beatId) {
  return ensureSeen(profile).includes(beatId);
}

export function markBeatSeen(profile, beatId) {
  const seen = ensureSeen(profile);
  if (!seen.includes(beatId)) {
    seen.push(beatId);
    saveProfile(profile);
  }
}

function matchTrigger(trigger, ctx) {
  if (!trigger) return false;

  if (trigger.afterSong) {
    if (ctx.songId !== trigger.afterSong) return false;
    if (trigger.minGrade && gradeOrder(ctx.grade) < gradeOrder(trigger.minGrade)) return false;
    return true;
  }

  if (trigger.onHome && ctx.onHome) return true;
  if (trigger.daily && ctx.daily) return true;
  if (trigger.onImport && ctx.onImport) return true;

  return false;
}

export function findStoryBeat(profile, { songId, grade, onHome, daily, onImport }) {
  const beats = profile.imports?.beats || [];
  const ctx = { songId, grade, onHome, daily, onImport };

  return beats.find((b) => {
    if (isBeatSeen(profile, b.id)) return false;
    return matchTrigger(b.trigger, ctx);
  });
}

export function evaluatePendingBeats(profile, ctx = {}) {
  const beats = profile.imports?.beats || [];
  return beats.filter((b) => {
    if (isBeatSeen(profile, b.id)) return false;
    return matchTrigger(b.trigger, { ...ctx, onHome: true });
  });
}

export function beatToHtml(beat) {
  return (beat.lines || [])
    .map((l) => {
      const who = l.who && l.who !== "旁白" ? `<strong>${escapeHtml(l.who)}</strong>：` : "";
      return `<p class="beat-line">${who}${escapeHtml(l.text)}</p>`;
    })
    .join("");
}

function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function applyBeatEffects(profile, beat) {
  if (!beat.effects) return;
  profile.flags = profile.flags || {};
  for (const [k, v] of Object.entries(beat.effects)) {
    if (k === "mindset" || k === "mood_bonus") {
      profile.flags.mood_bonus = (profile.flags.mood_bonus || 0) + Number(v);
    } else if (k === "social" || k === "social_bonus") {
      profile.flags.social_bonus = (profile.flags.social_bonus || 0) + Number(v);
    } else if (typeof v === "boolean") {
      profile.flags[k] = v;
    } else {
      profile.flags[k] = (profile.flags[k] || 0) + Number(v);
    }
  }
  saveProfile(profile);
}
