import {
  TRAITS,
  FAMILIES,
  defaultProfile,
  saveProfile,
} from "./profile.js";
import { LifeNodeParser } from "./life-node-parser.js";
import { createGeneratedNode } from "./save-system.js";

const SIBLINGS = [
  { id: "none", name: "没有弟妹 / 不强调", hint: "故事不绑定手足线" },
  { id: "younger", name: "有弟弟或妹妹", hint: "你常被提醒「先让他们…」" },
  { id: "older", name: "有哥哥或姐姐", hint: "你活在「别人已经走出的路」里" },
  { id: "both", name: "手足都有", hint: "夹心层：照顾与被比较同时在" },
];

const parser = new LifeNodeParser();
const selected = new Set();
let family = "";
let siblings = "none";
let stepIndex = 0;

let steps = [];
let errorEl = null;
let progressFill = null;
let prevBtn = null;
let nextBtn = null;
let submitBtn = null;
let parseResultEl = null;

function setError(message) {
  if (!errorEl) return;
  errorEl.textContent = message;
  if (message) errorEl.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

function refreshSteps() {
  steps = [...document.querySelectorAll(".wizard-step")];
  return steps.length > 0;
}

function syncNavButtons() {
  const last = stepIndex === steps.length - 1;
  const first = stepIndex === 0;

  if (prevBtn) {
    prevBtn.hidden = first;
    prevBtn.classList.toggle("is-hidden", first);
    prevBtn.disabled = first;
  }
  if (nextBtn) {
    nextBtn.hidden = last;
    nextBtn.classList.toggle("is-hidden", last);
    nextBtn.disabled = last;
  }
  if (submitBtn) {
    submitBtn.hidden = !last;
    submitBtn.classList.toggle("is-hidden", !last);
    submitBtn.disabled = !last;
  }
}

function showStep(i) {
  if (!refreshSteps()) return;
  stepIndex = Math.max(0, Math.min(steps.length - 1, i));
  steps.forEach((el, idx) => {
    const active = idx === stepIndex;
    el.classList.toggle("active", active);
    el.hidden = !active;
  });
  if (progressFill) {
    progressFill.style.width = `${((stepIndex + 1) / steps.length) * 100}%`;
  }
  syncNavButtons();
  setError("");
}

function validateStep(i) {
  if (i === 0) {
    const childhood = document.getElementById("childhood")?.value.trim() || "";
    const highschool = document.getElementById("highschool")?.value.trim() || "";
    if (!childhood || !highschool) {
      setError("请填写童年生活地与高考地。");
      return false;
    }
  }
  if (i === 1) {
    if (selected.size < 1) {
      setError("请至少选择 1 个性格面向。");
      return false;
    }
  }
  if (i === 2) {
    if (!family) {
      setError("请选择原生家庭氛围。");
      return false;
    }
  }
  return true;
}

function showParsePreview() {
  const text = document.getElementById("life-journal")?.value.trim() || "";
  if (!parseResultEl) return;
  if (!text) {
    parseResultEl.classList.add("hidden");
    parseResultEl.innerHTML = "";
    return;
  }
  const parsed = parser.parse(text);
  const desc = parser.describe(parsed);
  parseResultEl.classList.remove("hidden");
  if (parsed.nodeType === "unknown") {
    parseResultEl.innerHTML = `<p class="parse-warn">未能识别节点类型，请加上「面试」「高考」「旅行」等关键词。</p>`;
    return;
  }
  parseResultEl.innerHTML = `
    <p><strong>检测到：</strong>「${desc.nodeLabel}」节点</p>
    <p>地点：${desc.location} · 情感：${desc.emotionLabel}</p>
    <p class="parse-hint">确认后将生成专属剧情与关卡色调</p>
  `;
}

function buildBaseProfile() {
  const name = document.getElementById("name")?.value.trim() || "";
  const childhoodPlace = document.getElementById("childhood")?.value.trim() || "";
  const highSchoolPlace = document.getElementById("highschool")?.value.trim() || "";
  const siblingNote = document.getElementById("sibling-note")?.value.trim() || "";
  const onlyChildPressure = document.getElementById("only-child-pressure")?.checked || false;
  const profile = {
    ...defaultProfile(),
    name,
    childhoodPlace,
    highSchoolPlace,
    traits: [...selected],
    family,
    siblings,
    siblingNote,
    onlyChildPressure,
    city: null,
    flags: {},
    chapter: "gaokao_prep",
    createdAt: new Date().toISOString(),
  };
  if (siblings !== "none") profile.flags.has_siblings = true;
  return profile;
}

async function handleSubmit() {
  if (!validateStep(0) || !validateStep(1) || !validateStep(2)) {
    if (!validateStep(0)) showStep(0);
    else if (!validateStep(1)) showStep(1);
    else showStep(2);
    return;
  }

  const lifeText = document.getElementById("life-journal")?.value.trim() || "";
  const profile = buildBaseProfile();

  if (lifeText) {
    submitBtn.disabled = true;
    submitBtn.textContent = "生成中…";
    const result = await createGeneratedNode(lifeText, profile);
    submitBtn.disabled = false;
    submitBtn.textContent = "生成我的关卡";

    if (!result.ok) {
      setError(result.error);
      return;
    }
    location.href = "play.html";
    return;
  }

  saveProfile(profile);
  location.href = "play.html";
}

function init() {
  const traitsEl = document.getElementById("traits");
  const familiesEl = document.getElementById("families");
  const siblingsEl = document.getElementById("siblings");
  errorEl = document.getElementById("error");
  progressFill = document.getElementById("wizard-progress-fill");
  prevBtn = document.getElementById("wizard-prev");
  nextBtn = document.getElementById("wizard-next");
  submitBtn = document.getElementById("submit");
  parseResultEl = document.getElementById("parse-result");

  if (!traitsEl || !familiesEl || !siblingsEl || !refreshSteps()) {
    console.error("create: wizard DOM not ready");
    return;
  }

  prevBtn?.addEventListener("click", () => showStep(stepIndex - 1));
  nextBtn?.addEventListener("click", (event) => {
    event.preventDefault();
    if (!validateStep(stepIndex)) return;
    showStep(stepIndex + 1);
  });

  document.getElementById("parse-preview")?.addEventListener("click", showParsePreview);
  document.getElementById("life-journal")?.addEventListener("input", () => {
    if (parseResultEl && !parseResultEl.classList.contains("hidden")) showParsePreview();
  });

  for (const t of TRAITS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip trait-card";
    btn.dataset.id = t.id;
    btn.innerHTML = `<strong>${t.name}</strong><small>另一面：${t.shadow}</small>`;
    btn.addEventListener("click", () => {
      if (selected.has(t.id)) selected.delete(t.id);
      else {
        if (selected.size >= 3) {
          setError("性格最多选 3 个（多面，但别贪多）。");
          return;
        }
        selected.add(t.id);
      }
      setError("");
      btn.classList.toggle("on", selected.has(t.id));
      btn.classList.toggle("selected", selected.has(t.id));
    });
    traitsEl.appendChild(btn);
  }

  for (const f of FAMILIES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "fam trait-card";
    btn.dataset.id = f.id;
    btn.innerHTML = `<strong>${f.name}</strong><small>${f.hint}</small>`;
    btn.addEventListener("click", () => {
      family = f.id;
      setError("");
      familiesEl.querySelectorAll(".fam").forEach((el) => {
        el.classList.remove("on", "selected");
      });
      btn.classList.add("on", "selected");
    });
    familiesEl.appendChild(btn);
  }

  for (const s of SIBLINGS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "fam trait-card";
    btn.dataset.id = s.id;
    if (s.id === "none") btn.classList.add("on", "selected");
    btn.innerHTML = `<strong>${s.name}</strong><small>${s.hint}</small>`;
    btn.addEventListener("click", () => {
      siblings = s.id;
      siblingsEl.querySelectorAll(".fam").forEach((el) => {
        el.classList.remove("on", "selected");
      });
      btn.classList.add("on", "selected");
    });
    siblingsEl.appendChild(btn);
  }

  submitBtn?.addEventListener("click", (event) => {
    event.preventDefault();
    handleSubmit();
  });

  showStep(0);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
