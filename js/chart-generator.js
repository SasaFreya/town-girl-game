/**
 * 根据 BPM / onset 生成 3 轨谱面
 * difficulty: easy | normal | hard
 */

const LANE_COUNT = 3;

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function hashLane(t) {
  // 稳定伪随机，同一首歌同一时间点落在同一轨
  const x = Math.sin(t * 12.9898) * 43758.5453;
  return Math.floor((x - Math.floor(x)) * LANE_COUNT);
}

/**
 * @param {{ bpm: number, onsets: number[], duration: number }} analysis
 * @param {{ start: number, length: number, difficulty: string }} opts
 * @returns {{ bpm: number, duration: number, notes: Array<{time:number,lane:number,type:string}> }}
 */
export function generateChart(analysis, opts) {
  const start = Math.max(0, opts.start || 0);
  const length = clamp(opts.length || 45, 15, 120);
  const end = Math.min(analysis.duration, start + length);
  const bpm = analysis.bpm || 120;
  const beat = 60 / bpm;
  const difficulty = opts.difficulty || "normal";

  const notes = [];
  const pushNote = (time, lane) => {
    if (time < start + 0.8 || time > end - 0.4) return;
    notes.push({
      time: Number((time - start).toFixed(3)), // 相对节选起点
      lane,
      type: "tap",
    });
  };

  if (difficulty === "easy") {
    // 每拍一个音，轮换轨道
    let lane = 0;
    for (let t = start; t < end; t += beat) {
      pushNote(t, lane % LANE_COUNT);
      lane++;
    }
  } else if (difficulty === "hard") {
    // 用 onset，过密则抽稀；额外补半拍
    const filtered = analysis.onsets.filter((t) => t >= start && t <= end);
    let last = -Infinity;
    for (const t of filtered) {
      if (t - last < beat * 0.35) continue;
      pushNote(t, hashLane(t));
      last = t;
    }
    for (let t = start; t < end; t += beat / 2) {
      if (notes.some((n) => Math.abs(n.time - (t - start)) < 0.08)) continue;
      if (Math.sin(t * 7.1) > 0.2) pushNote(t, hashLane(t + 1.7));
    }
  } else {
    // normal：优先 onset，否则按强弱拍
    const filtered = analysis.onsets.filter((t) => t >= start && t <= end);
    if (filtered.length >= 8) {
      let last = -Infinity;
      let i = 0;
      for (const t of filtered) {
        if (t - last < beat * 0.45) continue;
        pushNote(t, i % LANE_COUNT);
        last = t;
        i++;
      }
    } else {
      let i = 0;
      for (let t = start; t < end; t += beat) {
        // 强拍必出，弱拍隔一个
        if (i % 2 === 0 || Math.sin(t * 3.3) > 0) {
          pushNote(t, i % LANE_COUNT);
        }
        i++;
      }
    }
  }

  notes.sort((a, b) => a.time - b.time || a.lane - b.lane);

  // 去重：同轨过近合并
  const cleaned = [];
  for (const note of notes) {
    const prev = cleaned[cleaned.length - 1];
    if (prev && prev.lane === note.lane && note.time - prev.time < 0.12) continue;
    cleaned.push(note);
  }

  return {
    bpm,
    duration: Number((end - start).toFixed(3)),
    offset: start,
    notes: cleaned,
  };
}
