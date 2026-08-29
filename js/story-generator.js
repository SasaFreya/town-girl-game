/** Harness 模板填充 · 玩家输入 → 剧情对象 */

import { getNodeTemplate } from "./life-node-parser.js";

const TEMPLATE_FILES = {
  exam: "templates/exam.json",
  interview: "templates/interview.json",
};

const EMOTION_WORD = {
  positive: "充满希望",
  negative: "忐忑不安",
  neutral: "平静",
};

export function karaokeGradeToBranch(grade) {
  if (grade === "S") return "S";
  if (grade === "A") return "A";
  if (grade === "B") return "B";
  return "C";
}

export function scoreToBranch(score) {
  if (score >= 90) return "S";
  if (score >= 75) return "A";
  if (score >= 60) return "B";
  return "C";
}

export async function loadTemplate(nodeType) {
  const path = TEMPLATE_FILES[nodeType];
  if (!path) return null;
  const res = await fetch(`${path}?v=1`);
  if (!res.ok) return null;
  return res.json();
}

function buildVariables(parseResult, profile = {}) {
  return {
    location:
      parseResult.extracted?.location ||
      profile.highSchoolPlace ||
      profile.childhoodPlace ||
      "这座城市",
    person: parseResult.extracted?.person || profile.name || "那个人",
    emotion: EMOTION_WORD[parseResult.emotion] || EMOTION_WORD.neutral,
    date: new Date().toLocaleDateString("zh-CN"),
  };
}

function replaceVars(obj, variables) {
  if (typeof obj === "string") {
    let str = obj;
    for (const [varName, value] of Object.entries(variables)) {
      str = str.replace(new RegExp(`\\{\\{${varName}\\}\\}`, "g"), value);
    }
    return str;
  }
  if (Array.isArray(obj)) return obj.map((item) => replaceVars(item, variables));
  if (obj && typeof obj === "object") {
    const out = {};
    for (const [key, val] of Object.entries(obj)) {
      out[key] = replaceVars(val, variables);
    }
    return out;
  }
  return obj;
}

export function generateStory(template, parseResult, scoreOrGrade, profile = {}) {
  const story = replaceVars(JSON.parse(JSON.stringify(template)), buildVariables(parseResult, profile));
  const branchKey =
    typeof scoreOrGrade === "string"
      ? karaokeGradeToBranch(scoreOrGrade)
      : scoreToBranch(Number(scoreOrGrade) || 0);

  story.selectedBranch = story.branches?.[branchKey] || story.branches?.C;
  story.branchKey = branchKey;
  story.epilogueLine = story.epilogue?.[parseResult.emotion] || story.epilogue?.neutral || "";
  return story;
}

export async function generateStoryFromParse(parseResult, profile = {}, scoreOrGrade = "B") {
  const nodeType = parseResult.nodeType;
  const template = await loadTemplate(nodeType);
  if (!template) return null;
  return generateStory(template, parseResult, scoreOrGrade, profile);
}

/** 转为 play.js 可渲染的脚本行 */
export function buildGeneratedPlayScript(generatedNode, phase = "prologue") {
  const story = generatedNode.story;
  const tpl = getNodeTemplate(generatedNode.nodeType);
  const scene = story?.background?.scene || tpl?.scene || "prep_desk";
  const song = tpl?.song || "exam";
  const slot = tpl?.slot || song;
  const lines = [];

  if (phase === "prologue") {
    lines.push({
      who: "旁白",
      text: story?.title || "你的人生片段",
      scene,
    });
    for (const t of story?.prologue?.lines || []) {
      lines.push({ who: "旁白", text: t, scene });
    }
    lines.push({
      who: "旁白",
      text: "唱一段只属于此刻的歌——跑调也没关系。",
      scene,
      choices: [
        {
          label: "唱一首歌（音乐关卡）",
          href: `music-level.html?song=${song}&slot=${slot}&return=generated`,
          flag: "generated_sang",
        },
        { label: "先跳过，看看后面会怎样", flag: "generated_skipped_sing" },
      ],
    });
    return lines;
  }

  const branch = story?.selectedBranch;
  if (branch?.lines) {
    for (const t of branch.lines) {
      lines.push({ who: "旁白", text: t, scene });
    }
  }
  if (story?.epilogueLine) {
    lines.push({ who: "旁白", text: story.epilogueLine, scene });
  }
  lines.push({
    who: "旁白",
    text: `这一章落在「${branch?.ending || "成长"}」——已写入你的人生季。`,
    scene,
    choices: [{ label: "继续高三主线", next: "gaokao_prep", flag: "generated_complete" }],
  });
  return lines;
}
