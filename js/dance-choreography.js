/**
 * 六舞种编舞数据 · 舞段 / BPM / 典型动作 / 服装
 * 参考：ending-dance-design.md · QCC Dance Styles · 用户立绘（Pastel VN 汤圆人）
 *
 * 占位 clip 映射 Ansimuz CC0；正式版每段应对应独立精灵图或 AI 视频帧。
 */

/** @typedef {{ id: string, clip: string, beats: number, label: string, pose?: string }} DanceSegment */

export const DANCE_STYLE_INFO = {
  ballet: {
    name: "芭蕾",
    bpm: 72,
    music: "古典钢琴 / 弦乐 · 4/4 · adagio → allegro",
    costume: "紧身衣 + 纱裙 tutu，发髻，软底鞋→足尖",
    keywords: ["plié", "tendu", "arabesque", "pirouette", "port de bras"],
    clumsy: "五位不稳、踮脚晃、手位乱、同手同脚",
    skilled: "延伸长、下巴抬、转稳、落地轻",
  },
  belly: {
    name: "肚皮舞",
    bpm: 88,
    music: "中东节奏 · darbuka / oud · 强调 downbeat 与 rolling",
    costume: "bedlah 两件套、腰链、飘带，露腰腹",
    keywords: ["hip circle", "shimmy", "figure-8", "camel", "arm wave"],
    clumsy: "腰僵、只会前后晃、节奏慢半拍",
    skilled: "波浪连贯、层叠 isolation、胸胯分离",
  },
  zumba: {
    name: "尊巴",
    bpm: 128,
    music: "Latin pop · merengue / salsa / reggaeton 混搭",
    costume: "运动背心 + legging，球鞋，鲜艳色",
    keywords: ["merengue step", "salsa basic", "hip hop squat", "cueca"],
    clumsy: "同手同脚、跟不上换段、动作缩小",
    skilled: "胯部弹、笑、跟拍准、能量外放",
  },
  street: {
    name: "街舞",
    bpm: 100,
    music: "hip-hop beat · break 鼓点 · 强调 snare 卡点",
    costume: "宽松卫衣/工装裤、球鞋、帽子",
    keywords: ["toprock", "freeze", "wave", "pop", "footwork"],
    clumsy: "定格摔、重心飘、卡点错位",
    skilled: "卡点脆、层次清晰、定格稳",
  },
  jazz: {
    name: "爵士",
    bpm: 108,
    music: "swing / funk · syncopation · 强拍 2、4",
    costume: "CAP 棒球帽 · 宽松浅蓝 T · 深色工装裤 · 格纹衬衫系腰 · 白球鞋",
    keywords: ["jazz square", "kick ball change", "pirouette", "layout", "isolations"],
    clumsy: "肩没打开、重心飘、手形僵",
    skilled: "线条长、踩点准、松弛有力",
  },
  hiphop: {
    name: "Hip-hop",
    bpm: 94,
    music: "boom bap / trap groove · 重 kick · bounce",
    costume: "oversize 卫衣、球帽、 Jordans",
    keywords: ["bounce", "groove", "rock", "hit", "freestyle"],
    clumsy: "缩肩蹭步、僵硬、怕丑",
    skilled: "松弛有力、bounce 自然、玩节奏",
  },
};

/** 每舞种 4 舞段 × 若干拍；32s 内循环 */
export const DANCE_CHOREOGRAPHY = {
  ballet: {
    segments: [
      { id: "barre", clip: "balancing", beats: 8, label: "把杆 · plié & tendu", pose: "五位脚" },
      { id: "adage", clip: "slide", beats: 8, label: "慢板 · port de bras", pose: "延伸" },
      { id: "allegro", clip: "balancing", beats: 8, label: "小跳 · échappé", pose: "离地" },
      { id: "coda", clip: "slide", beats: 8, label: "结尾 · arabesque", pose: "定式" },
    ],
  },
  belly: {
    segments: [
      { id: "shimmy", clip: "hips", beats: 8, label: "热身 · hip shimmy", pose: "胯环" },
      { id: "wave", clip: "hips", beats: 8, label: "波浪 · figure-8", pose: "八形" },
      { id: "camel", clip: "slide", beats: 8, label: ".camel · 胸廓", pose: "反弓" },
      { id: "finale", clip: "hips", beats: 8, label: "收尾 · 臂波", pose: "定式" },
    ],
  },
  zumba: {
    segments: [
      { id: "merengue", clip: "skip", beats: 8, label: "Merengue 基本步", pose: "胯弹" },
      { id: "salsa", clip: "snap", beats: 8, label: "Salsa · 1-2-3 换步", pose: "侧步" },
      { id: "reggaeton", clip: "skip", beats: 8, label: "Reggaeton 下沉", pose: "bounce" },
      { id: "finale", clip: "snap", beats: 8, label: "高潮 · 举手", pose: "定式" },
    ],
  },
  street: {
    segments: [
      { id: "toprock", clip: "snap", beats: 8, label: "Toprock · 踩点", pose: "rock" },
      { id: "groove", clip: "slide", beats: 8, label: "Groove · 摆胯", pose: "bounce" },
      { id: "freeze", clip: "snap", beats: 8, label: "Freeze · 定格", pose: "定" },
      { id: "finale", clip: "snap", beats: 8, label: "Combo · 串招", pose: "定式" },
    ],
  },
  jazz: {
    segments: [
      { id: "warmup", clip: "balancing", beats: 8, label: "Jazz square 热身", pose: "方步" },
      { id: "across", clip: "slide", beats: 8, label: "Across the floor · 踢", pose: "kick" },
      { id: "turn", clip: "skip", beats: 8, label: "转 · pirouette", pose: "转" },
      { id: "finale", clip: "slide", beats: 8, label: "结尾 · layout", pose: "定式" },
    ],
  },
  hiphop: {
    segments: [
      { id: "bounce", clip: "hips", beats: 8, label: "Bounce · 跟拍", pose: "蹲弹" },
      { id: "groove", clip: "skip", beats: 8, label: "Groove · 摆", pose: "rock" },
      { id: "hit", clip: "snap", beats: 8, label: "Hit · 卡点", pose: "定" },
      { id: "freestyle", clip: "skip", beats: 8, label: "Freestyle · 玩", pose: "定式" },
    ],
  },
};

/** 成长三阶段 · 只影响「准不准」，不加速 BPM */
export function danceQuality(globalProgress) {
  if (globalProgress < 0.28) {
    return { tier: "awkward", wobble: 0.85, hitRate: 0.55, label: "笨拙" };
  }
  if (globalProgress < 0.62) {
    return { tier: "learning", wobble: 0.4, hitRate: 0.78, label: "进步" };
  }
  return { tier: "shine", wobble: 0.08, hitRate: 0.95, label: "熟练" };
}

/**
 * @param {number} elapsedSec
 * @param {string} styleId
 * @returns {{ segment: DanceSegment, segIndex: number, beatInSeg: number, beatGlobal: number, bpm: number }}
 */
export function resolveSegment(elapsedSec, styleId) {
  const info = DANCE_STYLE_INFO[styleId] || DANCE_STYLE_INFO.jazz;
  const choreo = DANCE_CHOREOGRAPHY[styleId] || DANCE_CHOREOGRAPHY.jazz;
  const bpm = info.bpm;
  const beatDur = 60 / bpm;
  const beatGlobal = elapsedSec / beatDur;

  let acc = 0;
  const totalBeats = choreo.segments.reduce((s, seg) => s + seg.beats, 0);
  const loopBeat = beatGlobal % totalBeats;

  for (let i = 0; i < choreo.segments.length; i++) {
    const seg = choreo.segments[i];
    acc += seg.beats;
    if (loopBeat < acc) {
      return {
        segment: seg,
        segIndex: i,
        beatInSeg: loopBeat - (acc - seg.beats),
        beatGlobal,
        bpm,
        totalSegments: choreo.segments.length,
      };
    }
  }

  const last = choreo.segments[choreo.segments.length - 1];
  return {
    segment: last,
    segIndex: choreo.segments.length - 1,
    beatInSeg: last.beats - 0.01,
    beatGlobal,
    bpm,
    totalSegments: choreo.segments.length,
  };
}

/** 平滑帧进度 · 笨拙 = 节拍滞后，不随机跳帧 */
export function smoothBeatProgress(beatInSeg, segBeats, wobble) {
  const lag = wobble * 0.35;
  const adjusted = Math.max(0, beatInSeg - lag);
  const t = adjusted / Math.max(0.001, segBeats);
  return Math.min(1, t);
}

/** 节拍内帧索引 · 连贯推进 */
export function beatFrameIndex(beatInSeg, segBeats, frameCount, _hitRate, wobble) {
  const t = smoothBeatProgress(beatInSeg, segBeats, wobble);
  const idx = Math.floor(t * frameCount);
  return Math.min(frameCount - 1, Math.max(0, idx));
}

export function segmentPhaseLabel(styleId, segIndex, quality, friendsVisible) {
  const info = DANCE_STYLE_INFO[styleId] || DANCE_STYLE_INFO.jazz;
  const seg = DANCE_CHOREOGRAPHY[styleId]?.segments[segIndex];
  const segName = seg?.label || "";
  if (quality.tier === "awkward") {
    return `${segName} · ${info.clumsy.split("、")[0]}`;
  }
  if (friendsVisible > 0 && segIndex >= 2) {
    return `${segName} · 群舞跟拍`;
  }
  if (quality.tier === "shine") {
    return `${segName} · ${info.skilled.split("、")[0]}`;
  }
  return `${segName} · 对齐节拍`;
}
