/**
 * 统一条件解析 · 解锁 / 群舞入场 / 事件触发
 * 支持：start | flag:xxx | history:N | grade:S@song | stats.key>=N | 对象形式
 */

const GRADE_ORDER = { S: 5, A: 4, B: 3, C: 2, D: 1 };

export function gradeOrder(g) {
  return GRADE_ORDER[g] || 0;
}

function getStat(profile, key) {
  const flags = profile.flags || {};
  if (key === "mindset") return flags.mood_bonus || 0;
  if (key === "social") return flags.social_bonus || 0;
  if (key === "totalSings") return profile.life?.totalSings || 0;
  if (key === "season") return profile.life?.season || 1;
  return flags[key] ?? profile[key] ?? 0;
}

function parseCompare(expr) {
  const m = String(expr).match(/^(>=|<=|>|<|==)?\s*(-?\d+(?:\.\d+)?)$/);
  if (!m) return null;
  return { op: m[1] || ">=", value: parseFloat(m[2]) };
}

function compare(actual, op, expected) {
  switch (op) {
    case ">": return actual > expected;
    case "<": return actual < expected;
    case "<=": return actual <= expected;
    case "==": return actual == expected;
    default: return actual >= expected;
  }
}

/** 字符串规则（与 growth-engine 兼容） */
export function evaluateRule(rule, profile) {
  if (!rule || rule === "start") return true;
  if (typeof rule === "boolean") return rule;

  if (typeof rule === "string") {
    if (rule.startsWith("flag:")) return !!profile.flags?.[rule.slice(5)];
    if (rule.startsWith("history:")) {
      const n = parseInt(rule.slice(8), 10);
      return (profile.life?.totalSings || 0) >= n;
    }
    if (rule.startsWith("grade:")) {
      const [g, songId] = rule.slice(6).split("@");
      const rec = profile.songs?.history?.find((h) => h.songId === songId);
      if (!rec) return false;
      return gradeOrder(rec.grade) >= gradeOrder(g);
    }
    if (rule.startsWith("stats.")) {
      const rest = rule.slice(6);
      const idx = rest.search(/[><=]/);
      if (idx === -1) return getStat(profile, rest) > 0;
      const key = rest.slice(0, idx).replace(/\.$/, "");
      const cmp = parseCompare(rest.slice(idx));
      if (!cmp) return false;
      return compare(getStat(profile, key), cmp.op, cmp.value);
    }
    return false;
  }

  return evaluateCondition(rule, profile);
}

/** 对象形式条件（UGC 包常用） */
export function evaluateCondition(cond, profile) {
  if (!cond || cond === true) return true;
  if (typeof cond === "string") return evaluateRule(cond, profile);

  const flags = profile.flags || {};
  if (cond.flags) {
    for (const [k, v] of Object.entries(cond.flags)) {
      if (typeof v === "boolean") {
        if (!!flags[k] !== v) return false;
      } else {
        const cmp = parseCompare(v);
        if (cmp && !compare(Number(flags[k] || 0), cmp.op, cmp.value)) return false;
      }
    }
  }

  if (cond.stats) {
    for (const [k, v] of Object.entries(cond.stats)) {
      const cmp = parseCompare(v);
      if (cmp && !compare(getStat(profile, k), cmp.op, cmp.value)) return false;
    }
  }

  if (cond.history != null) {
    if ((profile.life?.totalSings || 0) < cond.history) return false;
  }

  if (cond.season != null) {
    const cmp = parseCompare(String(cond.season));
    if (cmp && !compare(profile.life?.season || 1, cmp.op, cmp.value)) return false;
  }

  if (cond.mode) {
    if (profile.life?.mode !== cond.mode) return false;
  }

  if (cond.city && profile.city !== cond.city) return false;

  if (cond.stage) {
    const inStory = profile.life?.mode === "story";
    if (cond.stage === "career" && inStory && !flags.path_job && !flags.intern_track_ads) return false;
    if (cond.stage === "companion" && profile.life?.mode !== "companion") return false;
  }

  if (cond.probability != null) {
    const seed = `${profile.createdAt || "p"}-${cond._eventId || "ev"}-${new Date().toISOString().slice(0, 10)}`;
    let h = 0;
    for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    const roll = (h % 1000) / 1000;
    if (roll > cond.probability) return false;
  }

  if (cond.weekend === true && ![0, 6].includes(new Date().getDay())) return false;
  if (cond.weekday === true && [0, 6].includes(new Date().getDay())) return false;

  return true;
}
