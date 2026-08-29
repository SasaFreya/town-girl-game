/**
 * 封面 · 用户定稿全幅图（标题/CTA 已烘焙）+ 热区点击 + 老玩家续玩
 */
import { hasProfile, loadProfile, isCompanionMode } from "./profile.js";

function setupProfileButtons() {
  if (!hasProfile()) return;
  const resume = document.getElementById("cover-resume");
  resume?.classList.remove("hidden");

  const p = loadProfile();
  if (isCompanionMode(p)) {
    document.getElementById("btn-home")?.classList.remove("hidden");
    document.getElementById("btn-continue")?.classList.add("hidden");
  } else {
    document.getElementById("btn-continue")?.classList.remove("hidden");
    document.getElementById("btn-home")?.classList.add("hidden");
  }
}

setupProfileButtons();
