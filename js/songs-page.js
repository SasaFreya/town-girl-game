/**
 * 歌单 · 已解锁关卡 + 演唱历史
 */
import { loadProfile, hasProfile } from "./profile.js";
import { allSongDefs, getSong } from "./song-registry.js";
import { evaluateUnlocks, isSongUnlocked } from "./growth-engine.js";
import { gradeLabel } from "./karaoke-scoring.js";
import { pickDailySong } from "./daily-loop.js";

if (!hasProfile()) location.href = "cover.html";

const profile = loadProfile();
evaluateUnlocks(profile);

const LEVEL_COLORS = {
  exam: "#f4a698",
  kaoyan: "#a8d5ba",
  crush: "#f8c4bb",
  interview: "#b8d4e3",
  free_warmup: "#a8d5ba",
};

function levelColor(s) {
  return LEVEL_COLORS[s.slot] || LEVEL_COLORS[s.id] || "#f4a698";
}

const sungIds = new Set(
  (profile.songs?.history || []).map((h) => h.songId || h.song).filter(Boolean),
);

const dailyId = profile.life?.dailySongId || pickDailySong(profile);
const daily = getSong(dailyId, profile);
const dailyEl = document.getElementById("daily-banner");
if (daily && dailyEl) {
  const dailyDone = sungIds.has(daily.id) ? " completed" : "";
  dailyEl.innerHTML = `<a class="song-card unlocked daily-pick${dailyDone}" style="--level-color:${levelColor(daily)}" href="music-level.html?song=${encodeURIComponent(daily.id)}&return=songs">
    <span class="song-tag">今日推荐</span>
    <strong>${escapeHtml(daily.title)}</strong>
    <span class="song-intro">${escapeHtml(daily.intro || "")}</span>
  </a>`;
}

const defs = allSongDefs(profile);
const unlocked = new Set(profile.songs?.unlocked || []);

const grid = document.getElementById("song-grid");
grid.innerHTML = defs
  .map((s) => {
    const open = unlocked.has(s.id) || isSongUnlocked(profile, s.id);
    const completed = open && sungIds.has(s.id);
    const tag = s.source === "import" ? "导入" : s.tags?.[0] || "内置";
    const color = levelColor(s);
    const cls = ["song-card", open ? "unlocked" : "locked", completed ? "completed" : ""]
      .filter(Boolean)
      .join(" ");
    if (open) {
      return `<a class="${cls}" style="--level-color:${color}" href="music-level.html?song=${encodeURIComponent(s.id)}&return=songs">
        <span class="song-tag">${escapeHtml(tag)}</span>
        <strong>${escapeHtml(s.title)}</strong>
        <span class="song-intro">${escapeHtml(s.intro || "")}</span>
      </a>`;
    }
    return `<div class="${cls}" style="--level-color:${color}">
      <span class="song-tag">未解锁</span>
      <strong>${escapeHtml(s.title)}</strong>
      <span class="song-intro">${unlockHint(s.unlock)}</span>
    </div>`;
  })
  .join("");

const hist = document.getElementById("history-full");
const all = [...(profile.songs?.history || [])].reverse();
if (!all.length) {
  hist.innerHTML = "<p class=\"empty\">唱过的每一首都会留在这里。</p>";
} else {
  hist.innerHTML = `<ul>${all
    .map(
      (h) =>
        `<li><span>${escapeHtml(h.title)}</span><em>${h.grade} · ${gradeLabel(h.grade)}</em><span>${h.total} 分</span><time>${formatDate(h.at)}</time></li>`,
    )
    .join("")}</ul>`;
}

function unlockHint(rule) {
  if (!rule || rule === "start") return "即将开放";
  if (rule.startsWith("flag:")) return "推进故事后解锁";
  if (rule.startsWith("history:")) return `累计演唱 ${rule.slice(8)} 次`;
  if (rule.startsWith("grade:")) {
    const [g, id] = rule.slice(6).split("@");
    return `在「${id}」达到 ${g} 级`;
  }
  return "继续陪伴解锁";
}

function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
