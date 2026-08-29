/** 人生季存档 · 基于 profile localStorage */

import { loadProfile, saveProfile, defaultProfile } from "./profile.js";
import { generateStoryFromParse, generateStory } from "./story-generator.js";
import { generateSceneConfig, storeSceneConfigForLevel } from "./scene-config-generator.js";
import { LifeNodeParser, getNodeTemplate } from "./life-node-parser.js";

const parser = new LifeNodeParser();

function ensureLifeSeasons(profile) {
  if (!profile.lifeSeasons) profile.lifeSeasons = [];
  if (!profile.stats) {
    profile.stats = { totalSongs: 0, totalScore: 0, favoriteNode: null, longestCombo: 0 };
  }
  return profile;
}

export function loadSave() {
  const p = loadProfile();
  if (!p) return null;
  return ensureLifeSeasons(p);
}

export function exportSave() {
  const p = loadSave();
  return p ? JSON.stringify(p, null, 2) : null;
}

export function getCurrentSeason(profile) {
  const p = ensureLifeSeasons(profile);
  let season = p.lifeSeasons.find((s) => s.seasonId === p.life?.season);
  if (!season) {
    season = {
      seasonId: p.life?.season || 1,
      title: `人生季 ${p.life?.season || 1}`,
      nodes: [],
    };
    p.lifeSeasons.push(season);
  }
  return season;
}

export async function createGeneratedNode(sourceText, profile) {
  const p = ensureLifeSeasons({ ...defaultProfile(), ...profile });
  const parsed = parser.parse(sourceText);

  if (parsed.nodeType === "unknown") {
    return { ok: false, error: "没能识别出人生节点，试试加上「面试」「高考」「旅行」等关键词。" };
  }

  const story = await generateStoryFromParse(parsed, p, "B");
  if (!story) {
    return { ok: false, error: "该节点模板尚未就绪，目前支持：考试、面试。" };
  }

  const sceneConfig = generateSceneConfig(parsed);
  const tpl = getNodeTemplate(parsed.nodeType);
  const nodeId = `${parsed.nodeType}_${Date.now()}`;

  const node = {
    nodeId,
    type: parsed.nodeType,
    sourceText,
    parsed,
    story,
    sceneConfig,
    song: tpl?.song || "exam",
    slot: tpl?.slot || "exam",
    score: null,
    grade: null,
    completedAt: null,
    createdAt: new Date().toISOString(),
  };

  p.generatedNode = {
    active: true,
    phase: "prologue",
    ...node,
  };

  const season = getCurrentSeason(p);
  season.nodes.push(node);

  if (!p.songs.unlocked.includes(node.song)) {
    p.songs.unlocked.push(node.song);
  }

  p.chapter = "generated_node";
  storeSceneConfigForLevel(sceneConfig);
  saveProfile(p);

  return { ok: true, profile: p, parsed, node, description: parser.describe(parsed) };
}

export function completeGeneratedNode(profile, grade, total = 0) {
  const p = ensureLifeSeasons({ ...profile });
  const gn = p.generatedNode;
  if (!gn?.active) return p;

  gn.grade = grade;
  gn.score = total;
  gn.phase = "aftermath";
  gn.completedAt = new Date().toISOString();

  if (gn.story?.branches) {
    gn.story = generateStory(
      {
        nodeType: gn.type,
        title: gn.story.title,
        subtitle: gn.story.subtitle,
        background: gn.story.background,
        prologue: gn.story.prologue,
        branches: gn.story.branches,
        epilogue: gn.story.epilogue,
      },
      gn.parsed,
      grade,
      p
    );
  }

  p.stats.totalSongs = (p.stats.totalSongs || 0) + 1;
  p.stats.totalScore = (p.stats.totalScore || 0) + total;
  p.flags.generated_complete = true;
  saveProfile(p);
  return p;
}

export function finishGeneratedStory(profile) {
  const p = ensureLifeSeasons({ ...profile });
  if (p.generatedNode) {
    p.generatedNode.active = false;
    p.generatedNode.phase = "done";
  }
  p.chapter = "gaokao_prep";
  p.flags.generated_story_seen = true;
  saveProfile(p);
  return p;
}
