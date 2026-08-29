/**
 * 交互式事件引擎 · 对话节点 + choices 分支
 */
import { evaluateCondition } from "./condition-evaluator.js";
import { saveProfile } from "./profile.js";

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function getEventById(profile, eventId) {
  return allEvents(profile).find((e) => (e.eventId || e.id) === eventId) || null;
}

/** 是否图结构（nodeId / nextNode） */
function isGraphEvent(event) {
  const nodes = event.dialogues || [];
  return nodes.some((n) => n.nodeId || n.nextNode || n.type === "choice");
}

/** 把旧格式（平铺 dialogues + 顶层 choices）转成可播放节点列表 */
export function buildEventFlow(event) {
  if (!event) return [];

  if (isGraphEvent(event)) {
    return normalizeGraph(event);
  }

  const flow = [];
  for (const d of event.dialogues || []) {
    flow.push({
      kind: "line",
      nodeId: d.nodeId || `line_${flow.length}`,
      speaker: d.speaker || d.who || "narrator",
      text: d.text || d.line || "",
    });
  }

  const choices = event.choices || [];
  if (choices.length) {
    flow.push({
      kind: "choice",
      nodeId: "legacy_choice",
      choices: choices.map((c, i) => ({
        text: c.text,
        effects: c.effects,
        flags: c.flags,
        nextNode: c.nextNode || `choice_result_${i}`,
        condition: c.condition,
      })),
    });
    choices.forEach((c, i) => {
      if (c.resultText || c.after) {
        flow.push({
          kind: "line",
          nodeId: c.nextNode || `choice_result_${i}`,
          speaker: "narrator",
          text: c.resultText || c.after || "",
        });
      }
    });
  }

  flow.push({ kind: "end", nodeId: "end", text: event.endText || "" });
  return flow;
}

function normalizeGraph(event) {
  const raw = event.dialogues || [];
  const byId = new Map();
  for (const n of raw) {
    byId.set(n.nodeId || `n_${byId.size}`, n);
  }

  const flow = [];
  let start = raw.find((n) => n.nodeId === "start") || raw[0];
  if (!start) return flow;

  const visited = new Set();
  let current = start;

  while (current && !visited.has(current.nodeId)) {
    visited.add(current.nodeId);

    if (current.type === "choice" || current.choices?.length) {
      flow.push({
        kind: "choice",
        nodeId: current.nodeId,
        choices: (current.choices || []).map((c) => ({
          text: c.text,
          effects: c.effects,
          flags: c.flags,
          nextNode: c.nextNode,
          condition: c.condition,
        })),
      });
      break;
    }

    if (current.type === "ending" || current.type === "end") {
      flow.push({ kind: "end", nodeId: current.nodeId, text: current.text || "" });
      break;
    }

    flow.push({
      kind: "line",
      nodeId: current.nodeId,
      speaker: current.speaker || current.who || "narrator",
      text: current.text || "",
      nextNode: current.nextNode,
    });

    if (!current.nextNode || current.nextNode === "end") {
      const endNode = byId.get("end");
      flow.push({
        kind: "end",
        nodeId: "end",
        text: endNode?.text || "",
      });
      break;
    }
    current = byId.get(current.nextNode);
  }

  return flow;
}

/** 图结构：从 choice 选完后继续走分支 */
export function getGraphContinuation(event, nextNodeId) {
  const raw = event.dialogues || [];
  const byId = new Map(raw.map((n) => [n.nodeId, n]));
  const lines = [];
  let current = byId.get(nextNodeId);
  const visited = new Set();

  while (current && !visited.has(current.nodeId)) {
    visited.add(current.nodeId);
    if (current.type === "choice" || current.choices?.length) {
      return { lines, choiceNode: current };
    }
    if (current.type === "ending" || current.type === "end" || current.nodeId === "end") {
      lines.push({ kind: "end", text: current.text || "" });
      break;
    }
    lines.push({
      kind: "line",
      speaker: current.speaker || current.who || "narrator",
      text: current.text || "",
    });
    if (!current.nextNode || current.nextNode === "end") {
      const end = byId.get("end");
      if (end?.text) lines.push({ kind: "end", text: end.text });
      break;
    }
    current = byId.get(current.nextNode);
  }
  return { lines, choiceNode: null };
}

export function choiceAvailable(profile, choice) {
  if (!choice.condition) return true;
  return evaluateCondition(choice.condition, profile);
}

export function applyEventEffects(profile, effects = {}, flags = {}) {
  profile.flags = profile.flags || {};
  for (const [k, v] of Object.entries(effects)) {
    if (k === "mindset" || k === "mood" || k === "mood_bonus") {
      profile.flags.mood_bonus = (profile.flags.mood_bonus || 0) + Number(v);
    } else if (k === "social" || k === "social_bonus") {
      profile.flags.social_bonus = (profile.flags.social_bonus || 0) + Number(v);
    } else if (k === "energy") {
      profile.flags.energy = (profile.flags.energy || 50) + Number(v);
    } else if (k === "money") {
      profile.flags.money = (profile.flags.money || 100) + Number(v);
    } else if (k === "karma") {
      profile.flags.karma = (profile.flags.karma || 0) + Number(v);
    } else {
      profile.flags[k] = (profile.flags[k] || 0) + Number(v);
    }
  }
  for (const [k, v] of Object.entries(flags)) {
    profile.flags[k] = typeof v === "boolean" ? v : (profile.flags[k] || 0) + Number(v);
  }
  saveProfile(profile);
}

export function isEventDoneToday(profile, eventId) {
  const played = profile.life?.eventsPlayedToday || {};
  return played[todayKey()] === eventId || (played[todayKey()] || []).includes?.(eventId);
}

export function markEventDoneToday(profile, eventId, choiceSummary) {
  if (!profile.life) profile.life = {};
  if (!profile.life.eventLog) profile.life.eventLog = [];
  profile.life.eventsPlayedToday = { [todayKey()]: eventId };
  profile.life.eventLog.push({
    eventId,
    choice: choiceSummary,
    at: new Date().toISOString(),
  });
  saveProfile(profile);
}

export function speakerLabel(speaker) {
  const map = {
    narrator: "旁白",
    player: "你",
    stranger: "路人",
  };
  return map[speaker] || speaker || "旁白";
}

/**
 * 挂载交互式事件 UI 到 container
 * @returns {{ destroy: () => void }}
 */
export function mountEventPlayer(container, profile, eventId, { onComplete } = {}) {
  const event = getEventById(profile, eventId);
  if (!event) return { destroy() {} };

  if (isEventDoneToday(profile, eventId)) {
    container.innerHTML = `<p class="event-done">今日事件已完成 · ${escapeHtml(event.title || "")}</p>`;
    return { destroy() {} };
  }

  const isGraph = isGraphEvent(event);
  let flow = buildEventFlow(event);
  let step = 0;
  let graphTail = [];
  let graphTailStep = 0;
  let inGraphTail = false;

  container.innerHTML = `
    <div class="event-player">
      <p class="event-title">${escapeHtml(event.title || "今日小事件")}</p>
      <div class="event-dialogue" id="ev-dialogue"></div>
      <div class="event-choices" id="ev-choices" hidden></div>
      <button type="button" class="btn-game ghost event-next" id="ev-next" hidden>继续</button>
    </div>
  `;

  const dialogueEl = container.querySelector("#ev-dialogue");
  const choicesEl = container.querySelector("#ev-choices");
  const nextBtn = container.querySelector("#ev-next");

  function currentNode() {
    if (inGraphTail) return graphTail[graphTailStep];
    return flow[step];
  }

  function renderLine(node) {
    choicesEl.hidden = true;
    nextBtn.hidden = false;
    const who = speakerLabel(node.speaker);
    dialogueEl.innerHTML = `<p><em>${escapeHtml(who)}</em> ${escapeHtml(node.text)}</p>`;
  }

  function renderChoice(node) {
    nextBtn.hidden = true;
    choicesEl.hidden = false;
    dialogueEl.innerHTML = `<p class="event-prompt">你怎么选？</p>`;
    choicesEl.innerHTML = node.choices
      .filter((c) => choiceAvailable(profile, c))
      .map(
        (c, i) =>
          `<button type="button" class="btn-game ghost event-choice-btn" data-i="${i}">${escapeHtml(c.text)}</button>`,
      )
      .join("");

    choicesEl.querySelectorAll(".event-choice-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const choice = node.choices[Number(btn.dataset.i)];
        applyEventEffects(profile, choice.effects, choice.flags);

        if (isGraph && choice.nextNode) {
          const cont = getGraphContinuation(event, choice.nextNode);
          graphTail = cont.lines;
          if (cont.choiceNode) {
            graphTail.push({
              kind: "choice",
              nodeId: cont.choiceNode.nodeId,
              choices: cont.choiceNode.choices,
            });
          }
          graphTailStep = 0;
          inGraphTail = true;
          if (graphTail.length) showStep();
          else finish();
          return;
        }

        if (choice.resultText || choice.after) {
          dialogueEl.innerHTML = `<p>${escapeHtml(choice.resultText || choice.after)}</p>`;
          choicesEl.hidden = true;
          nextBtn.hidden = false;
          nextBtn.onclick = finish;
          return;
        }
        finish();
      });
    });
  }

  function renderEnd(node) {
    choicesEl.hidden = true;
    nextBtn.hidden = false;
    nextBtn.textContent = "好的";
    if (node.text) {
      dialogueEl.innerHTML = `<p><em>旁白</em> ${escapeHtml(node.text)}</p>`;
    }
    nextBtn.onclick = finish;
  }

  function finish() {
    if (!isEventDoneToday(profile, eventId)) {
      markEventDoneToday(profile, eventId, "完成");
    }
    onComplete?.();
    container.querySelector(".event-player")?.classList.add("event-player--done");
  }

  function showStep() {
    const node = currentNode();
    if (!node) {
      finish();
      return;
    }
    if (node.kind === "line") renderLine(node);
    else if (node.kind === "choice") renderChoice(node);
    else if (node.kind === "end") renderEnd(node);
  }

  nextBtn.addEventListener("click", () => {
    if (inGraphTail) {
      graphTailStep++;
      if (graphTailStep >= graphTail.length) finish();
      else showStep();
      return;
    }
    step++;
    if (step >= flow.length) finish();
    else showStep();
  });

  showStep();
  return {
    destroy() {
      container.innerHTML = "";
    },
  };
}

function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
