import { hasProfile } from "./profile.js";
import { importSongFromForm } from "./content-import.js";

if (!hasProfile()) location.href = "cover.html";

const form = document.getElementById("song-form");
const msg = document.getElementById("form-msg");

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const fd = new FormData(form);
  const title = fd.get("title")?.trim();
  let id = fd.get("id")?.trim().toLowerCase().replace(/\s+/g, "_");
  if (!id) id = `song_${Date.now()}`;

  const res = importSongFromForm({
    title: `我的歌单 · ${title}`,
    author: "玩家",
    song: {
      id,
      title,
      scene: fd.get("scene"),
      slot: id,
      intro: fd.get("intro") || `关于「${title}」的一首歌。`,
      mood: fd.get("mood"),
      tags: ["我的歌单", fd.get("mood")],
    },
  });

  if (res.ok) {
    msg.textContent = "已加入歌单 · 跳转中…";
    msg.dataset.ok = "1";
    setTimeout(() => {
      location.href = `music-level.html?song=${encodeURIComponent(id)}&return=home`;
    }, 600);
  } else {
    msg.textContent = res.error || "导入失败";
    msg.dataset.ok = "0";
  }
});
