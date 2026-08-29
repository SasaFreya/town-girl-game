/**
 * 双因子叙事：剧情选项 flag × 音乐关评分 grade
 * 评分不卡关，只改文案/信/可选微奖励感
 */

/** 按命中率或绝对分估评级（MVP 用绝对分阈值） */
export function gradeFromScore(score, song = "exam") {
  const thresholds = {
    exam: { S: 1800, A: 1200, B: 700 },
    interview: { S: 1600, A: 1100, B: 600 },
    crush: { S: 1600, A: 1100, B: 600 },
    travel: { S: 1400, A: 900, B: 500 },
    teach: { S: 1200, A: 800, B: 450 },
  }[song] || { S: 1800, A: 1200, B: 700 };

  if (score >= thresholds.S) return "S";
  if (score >= thresholds.A) return "A";
  if (score >= thresholds.B) return "B";
  return "C";
}

export function gradeLabel(g) {
  return { S: "从容", A: "尽力", B: "真实", C: "仍来了", D: "也算唱过" }[g] || g;
}

/** 高考/考试关唱完后的分支旁白 */
export function examAftermathByGrade(p) {
  const g = p.music?.exam?.grade || p.flags?.exam_grade;
  const map = {
    S: {
      who: "旁白",
      text: "歌很稳。你走出考场时背脊是直的——原来我比想象中更勇敢。",
    },
    A: {
      who: "旁白",
      text: "会做的都唱了，不会的也蒙过去了。你看着天，笑了一下：就这样吧。",
    },
    B: {
      who: "旁白",
      text: "中途破过音。你在门口顿了顿，低头又抬头：考砸了又怎样，又不是第一次。",
    },
    C: {
      who: "旁白",
      text: "……还是好紧张啊。你蹲了一下，又站起来，对空气笑：但至少我来了。",
    },
  };
  return map[g] || {
    who: "旁白",
    text: "歌停了。你记得的不是音准，是考场外那口气——终于要上路了。",
  };
}

/** 考研唱完后 */
export function kaoyanAftermathByGrade(p) {
  const g = p.music?.kaoyan?.grade || p.flags?.kaoyan_music_grade;
  const map = {
    S: "考前那首歌把气提稳了。你走进考场时，手不太抖。",
    A: "歌一般，人还在。准考证装进袋子的声音，比心跳清楚。",
    B: "唱到一半走神。你把走神也写进了「真实的备考夜」。",
    C: "跑调得很诚实。你反而轻松一点：最坏的声音已经先响过了。",
  };
  return map[g] || "考场在明天。你把准考证放进透明文件袋。";
}

/**
 * 写入一次关卡成绩到 profile
 * @returns {{ grade: string, score: number }}
 */
export function applyMusicResult(profile, { song, score, perfect = 0, miss = 0 }) {
  const grade = gradeFromScore(score, song);
  if (!profile.music) profile.music = {};
  profile.music[song] = {
    score: Math.floor(score),
    grade,
    perfect,
    miss,
    at: new Date().toISOString(),
  };
  profile.flags = profile.flags || {};
  profile.flags.last_music_song = song;
  profile.flags.last_music_grade = grade;
  if (song === "exam") profile.flags.exam_grade = grade;
  if (song === "kaoyan" || song === "exam") {
    // 考研关目前复用 exam 曲；用 chapter 区分由调用方写 kaoyan key
  }
  return { grade, score: Math.floor(score) };
}
