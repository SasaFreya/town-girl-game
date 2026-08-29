/**
 * 封面 · 2D 立绘 + 打字机标题 + 背景视差
 */
import { hasProfile, loadProfile, isCompanionMode } from "./profile.js";

const TITLE = "Town Girl Game";
const CHAR_MS = 200;

function setupProfileButtons() {
  if (!hasProfile()) return;
  const p = loadProfile();
  if (isCompanionMode(p)) {
    document.getElementById("btn-home")?.classList.remove("hidden");
    const start = document.getElementById("btn-start");
    start?.classList.add("ghost");
    start?.classList.remove("primary");
  } else {
    document.getElementById("btn-continue")?.classList.remove("hidden");
  }
}

function typewriterTitle(el) {
  if (!el) return;
  el.textContent = "";
  el.classList.add("typewriter-cursor");
  let i = 0;
  const tick = () => {
    if (i <= TITLE.length) {
      el.textContent = TITLE.slice(0, i);
      i += 1;
      setTimeout(tick, CHAR_MS);
    } else {
      el.classList.remove("typewriter-cursor");
    }
  };
  tick();
}

function bindCoverParallax(bgEl) {
  if (!bgEl) return;
  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;

  addEventListener("mousemove", (e) => {
    const nx = (e.clientX / innerWidth - 0.5) * 2;
    const ny = (e.clientY / innerHeight - 0.5) * 2;
    targetX = nx * 12;
    targetY = ny * 8;
  });

  function frame() {
    currentX += (targetX - currentX) * 0.06;
    currentY += (targetY - currentY) * 0.06;
    bgEl.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) scale(1.06)`;
    requestAnimationFrame(frame);
  }
  frame();
}

setupProfileButtons();
typewriterTitle(document.querySelector(".cover-panel .art-title"));
bindCoverParallax(document.querySelector(".cover-bg"));
