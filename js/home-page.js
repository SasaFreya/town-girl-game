/**
 * 城里主页 · 陪伴枢纽 + 每日循环 + beat 弹窗 + 成就
 */
import { loadProfile, hasProfile, isCompanionMode, cityName, traitNames, saveProfile } from "./profile.js";
import { evaluateUnlocks, recentHistory } from "./growth-engine.js";
import {
  importPackFromFile,
  importExamplePack,
  scanOfficialContent,
} from "./content-import.js";
import { SCENES } from "./story-visuals.js";
import { runDailyTick, getWeeklySummary, pickDailySong, isWeekend } from "./daily-loop.js";
import { listAchievements, growthStats, checkAchievements } from "./achievements.js";
import { getEventById, mountEventPlayer } from "./event-engine.js";
import {
  evaluatePendingBeats,
  markBeatSeen,
  beatToHtml,
  applyBeatEffects,
} from "./beat-engine.js";
import { allSongDefs, getSong } from "./song-registry.js";

if (!hasProfile()) location.href = "cover.html";

let profile = loadProfile();
await scanOfficialContent();
profile = loadProfile();
evaluateUnlocks(profile);

const sceneKey =
  profile.city === "beijing" ? "campus_path" : profile.city === "shenzhen" ? "office_mirror" : "cafe_warm";
document.getElementById("home-scene").src = SCENES[sceneKey] || SCENES.cafe_warm;

document.getElementById("home-name").textContent = profile.name || "你";
document.getElementById("home-city").textContent = cityName(profile.city) || "城里";
document.getElementById("home-traits").textContent = traitNames(profile.traits).join(" · ") || "多面成长";

const daily = runDailyTick(profile);
profile = loadProfile();

document.getElementById("daily-greeting").textContent = daily.greeting;
document.getElementById("daily-streak").textContent = `连续 ${daily.streak || 1} 天`;

const dailySong = getSong(daily.dailySongId || pickDailySong(profile), profile);
const dailyLink = document.getElementById("daily-song-link");
if (dailySong && dailyLink) {
  dailyLink.href = `music-level.html?song=${encodeURIComponent(dailySong.id)}&return=home`;
  dailyLink.textContent = `今日推荐 · ${dailySong.title}`;
}

renderStats();
renderHistory();
renderImportStatus();
renderAchievements();
renderGrowth();
showWeeklyIfNeeded();
mountDailyEvent();
await showPendingBeats();

if (daily.achievements?.length) {
  showToast(`解锁成就：${daily.achievements.map((a) => a.title).join("、")}`);
}

const life = profile.life || {};
const continueBtn = document.getElementById("btn-continue-story");
if (life.mode === "story" && profile.chapter !== "companion_home") {
  continueBtn.href = "play.html";
  continueBtn.textContent = "继续这一季故事";
} else {
  continueBtn.href = "play.html?replay=1";
  continueBtn.textContent = "重看关键章节";
}

if (!isCompanionMode(profile)) {
  document.getElementById("home-kicker").textContent = "故事进行中";
}

document.getElementById("btn-import-file").addEventListener("change", onImportFile);
document.getElementById("btn-import-example").addEventListener("click", onImportExample);

document.getElementById("beat-modal-close")?.addEventListener("click", () => {
  document.getElementById("beat-modal").hidden = true;
});

function renderStats() {
  profile = loadProfile();
  const life = profile.life || {};
  document.getElementById("stat-season").textContent = String(life.season || 1);
  document.getElementById("stat-sings").textContent = String(life.totalSings || 0);
  document.getElementById("stat-arcs").textContent = String(life.arcsCompleted || 0);
  document.getElementById("stat-unlocked").textContent = String(profile.songs?.unlocked?.length || 0);
}

async function onImportFile(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  const msg = document.getElementById("import-msg");
  const res = await importPackFromFile(file);
  handleImportResult(res, msg);
  e.target.value = "";
}

function onImportExample() {
  const msg = document.getElementById("import-msg");
  const res = importExamplePack();
  handleImportResult(res, msg);
}

function handleImportResult(res, msg) {
  if (res.ok) {
    const a = res.added;
    const parts = [];
    if (a?.songs) parts.push(`${a.songs} 首`);
    if (a?.events) parts.push(`${a.events} 事件`);
    if (a?.characters) parts.push(`${a.characters} 角色`);
    if (typeof res.added === "number") parts.push(`${res.added} 首`);
    msg.textContent = `已导入 ${parts.join(" · ") || "内容"}`;
    msg.dataset.ok = "1";
    profile = loadProfile();
    evaluateUnlocks(profile);
    checkAchievements(profile);
    renderStats();
    renderImportStatus();
    renderAchievements();
    showPendingBeats();
  } else {
    msg.textContent = res.error || "导入失败";
    msg.dataset.ok = "0";
  }
}

function renderHistory() {
  const list = document.getElementById("history-list");
  const items = recentHistory(loadProfile(), 6);
  if (!items.length) {
    list.innerHTML = '<li class="empty">还没有演唱记录 · 去歌单开第一嗓</li>';
    return;
  }
  list.innerHTML = items
    .map(
      (h) =>
        `<li><span class="h-title">${escapeHtml(h.title)}</span><span class="h-grade">${h.grade}</span><span class="h-at">${formatDate(h.at)}</span></li>`,
    )
    .join("");
}

function renderImportStatus() {
  const el = document.getElementById("import-status");
  const packs = loadProfile().imports?.packs || [];
  if (!packs.length) {
    el.textContent = "尚未导入内容包 · 可导入 JSON 或使用示例包";
    return;
  }
  el.textContent = `已导入 ${packs.length} 个包 · ${packs.map((p) => p.title).join("、")}`;
}

function renderAchievements() {
  const el = document.getElementById("achievement-list");
  const items = listAchievements(loadProfile());
  el.innerHTML = items
    .map(
      (a) =>
        `<li class="${a.unlocked ? "unlocked" : "locked"}" title="${escapeHtml(a.desc)}">${a.icon} ${escapeHtml(a.title)}</li>`,
    )
    .join("");
}

function renderGrowth() {
  const g = growthStats(loadProfile());
  const el = document.getElementById("growth-summary");
  el.innerHTML = `
    <p>一共唱了 <strong>${g.totalSings}</strong> 首 · 均分 <strong>${g.avgScore}</strong></p>
    <p>音准趋势 <strong>${g.pitchProgress >= 0 ? "+" : ""}${g.pitchProgress}</strong> · 常唱 <strong>${escapeHtml(g.topMood)}</strong> 系</p>
  `;
}

function showWeeklyIfNeeded() {
  const w = getWeeklySummary(loadProfile());
  const el = document.getElementById("weekly-panel");
  if (!w.isWeekend && w.singCount === 0) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  document.getElementById("weekly-text").textContent = w.isWeekend
    ? `本周唱了 ${w.singCount} 首 · 均分 ${w.avgScore} · 解锁 ${w.newUnlocks} 首歌`
    : `近 7 日 ${w.singCount} 次开嗓`;
}

function mountDailyEvent() {
  profile = loadProfile();
  const eventId = profile.life?.dailyEventId;
  const el = document.getElementById("daily-event");
  const wrap = document.getElementById("daily-event-wrap");
  const titleEl = document.getElementById("daily-event-title");
  if (!eventId || !el) {
    if (wrap) wrap.hidden = true;
    return;
  }

  if (wrap) wrap.hidden = false;
  if (titleEl) {
    titleEl.textContent = isWeekend() ? "这个周末" : "今日小事件";
  }

  mountEventPlayer(el, profile, eventId, {
    onComplete: () => {
      profile = loadProfile();
      renderGrowth();
    },
  });
}

async function showPendingBeats() {
  profile = loadProfile();
  const pending = evaluatePendingBeats(profile, { onHome: true });
  if (!pending.length) return;
  const beat = pending[0];
  const modal = document.getElementById("beat-modal");
  document.getElementById("beat-modal-body").innerHTML = beatToHtml(beat);
  modal.hidden = false;
  markBeatSeen(profile, beat.id);
  applyBeatEffects(profile, beat);
}

function showToast(text) {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = text;
  t.hidden = false;
  setTimeout(() => {
    t.hidden = true;
  }, 4000);
}

function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
