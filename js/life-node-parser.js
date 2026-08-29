/** 人生节点解析 · 纯前端关键词 + 正则，零后端 */

export const NODE_TEMPLATES = {
  exam: {
    keywords: ["考", "试", "复习", "备考", "高考", "考研", "期末", "挂科", "分数", "成绩", "一模", "二模"],
    scene: "prep_desk",
    song: "exam",
    slot: "exam",
    colors: { primary: "#B8E6FF", secondary: "#E6F3FF" },
    props: ["desk", "clock", "paper"],
    label: "考试",
  },
  interview: {
    keywords: ["面试", "offer", "简历", "HR", "找工作", "辞职", "加班", "老板", "同事", "职场", "实习", "入职"],
    scene: "office_mirror",
    song: "exam",
    slot: "interview",
    colors: { primary: "#C5B9CD", secondary: "#E8E0F0" },
    props: ["mirror", "coffee", "suitcase"],
    label: "面试",
  },
  date: {
    keywords: ["约会", "喜欢", "表白", "分手", "恋爱", "心动", "暗恋", "crush", "他", "她"],
    scene: "cafe_warm",
    song: "heart",
    slot: "heart",
    colors: { primary: "#F4A698", secondary: "#FFD6E8" },
    props: ["flower", "gift", "coffee"],
    label: "恋爱",
  },
  travel: {
    keywords: ["旅行", "出发", "路上", "火车", "飞机", "酒店", "一个人", "背包", "远方", "高铁"],
    scene: "hometown_hills",
    song: "rain",
    slot: "rain",
    colors: { primary: "#A8D5BA", secondary: "#E8F5E9" },
    props: ["suitcase", "ticket", "camera"],
    label: "旅行",
  },
  teach: {
    keywords: ["支教", "孩子", "老师", "学校", "山区", "乡村", "讲课", "黑板", "课堂"],
    scene: "campus_path",
    song: "campus",
    slot: "campus",
    colors: { primary: "#FFD54F", secondary: "#FFF8E1" },
    props: ["blackboard", "book", "hat"],
    label: "支教",
  },
};

const EMOTION_MAP = {
  positive: ["开心", "快乐", "成功", "通过", "喜欢", "爱", "棒", "好", "顺利", "亮", "温柔"],
  negative: ["难过", "失败", "被拒", "紧张", "害怕", "焦虑", "哭", "糟", "差", "凶", "死"],
  neutral: ["平常", "一般", "还行", "普通", "平淡"],
};

const PROP_KEYWORDS = {
  咖啡: "coffee",
  简历: "document",
  火车: "train-ticket",
  花: "flower-bouquet",
};

export class LifeNodeParser {
  parse(text) {
    const input = (text || "").trim();
    const result = {
      nodeType: "unknown",
      emotion: "neutral",
      extracted: {
        location: this.extractLocation(input),
        person: this.extractPerson(input),
        objects: this.extractObjects(input),
        keywords: [],
      },
      confidence: 0,
      sourceText: input,
    };

    if (!input) return result;

    let maxScore = 0;
    let bestType = "unknown";
    for (const [type, template] of Object.entries(NODE_TEMPLATES)) {
      let score = 0;
      for (const kw of template.keywords) {
        if (input.includes(kw)) {
          score += 1;
          if (!result.extracted.keywords.includes(kw)) {
            result.extracted.keywords.push(kw);
          }
        }
      }
      if (score > maxScore) {
        maxScore = score;
        bestType = type;
        result.confidence = score / template.keywords.length;
      }
    }

    result.nodeType = maxScore > 0 ? bestType : "unknown";

    let posCount = 0;
    let negCount = 0;
    for (const word of EMOTION_MAP.positive) if (input.includes(word)) posCount++;
    for (const word of EMOTION_MAP.negative) if (input.includes(word)) negCount++;

    if (posCount > negCount) result.emotion = "positive";
    else if (negCount > posCount) result.emotion = "negative";

    return result;
  }

  extractLocation(text) {
    const match = text.match(/在([^\s,.。，！？]{2,8})|去([^\s,.。，！？]{2,8})/);
    let loc = match ? match[1] || match[2] : null;
    if (loc) loc = loc.replace(/(面试|考试|工作|玩|看|吃|旅游|出差)$/, "");
    return loc || null;
  }

  extractPerson(text) {
    const match = text.match(/和([^\s,.。，！？]{1,6})一起|([^\s,.。，！？]{1,6})说/);
    return match ? match[1] || match[2] : null;
  }

  extractObjects(text) {
    const found = [];
    for (const [kw, prop] of Object.entries(PROP_KEYWORDS)) {
      if (text.includes(kw)) found.push(prop);
    }
    return found;
  }

  describe(parseResult) {
    const tpl = NODE_TEMPLATES[parseResult.nodeType];
    const nodeLabel = tpl?.label || "未知节点";
    const emotionLabel =
      parseResult.emotion === "positive"
        ? "积极"
        : parseResult.emotion === "negative"
          ? "消极"
          : "中性";
    const loc = parseResult.extracted.location || "（未识别地点）";
    return { nodeLabel, emotionLabel, location: loc };
  }
}

export function getNodeTemplate(nodeType) {
  return NODE_TEMPLATES[nodeType] || null;
}
