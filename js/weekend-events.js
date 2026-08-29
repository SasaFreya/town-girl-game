/**
 * 内置 + 官方周末事件池
 * 与 official-content/events/weekend-events.json 同步
 */
export const BUILTIN_WEEKEND_EVENTS = [
  {
    eventId: "weekend_baking",
    title: "周末烘焙",
    tags: ["weekend"],
    priority: 12,
    trigger: { weekend: true },
    dialogues: [
      { nodeId: "start", speaker: "narrator", text: "你想做点什么甜的。厨房、烘焙教室，还是——直接点外卖？", nextNode: "choice_scene" },
      {
        nodeId: "choice_scene",
        type: "choice",
        choices: [
          { text: "去烘焙教室（有人教）", effects: { mindset: 10, social: 5, money: -40 }, nextNode: "class" },
          { text: "在家自己捣鼓", effects: { mindset: 8, energy: -10 }, flags: { weekend_baked: true }, nextNode: "home" },
          { text: "算了，点块蛋糕", effects: { mindset: 5, money: -30 }, nextNode: "delivery" },
        ],
      },
      { nodeId: "class", speaker: "narrator", text: "师傅帮你纠正手势。蛋糕出炉时，你觉得自己也能慢慢学会。", nextNode: "choice_action" },
      { nodeId: "home", speaker: "narrator", text: "蛋白霜有点塌，但 smell 很好。你拍照发群里。", nextNode: "choice_action" },
      { nodeId: "delivery", speaker: "player", text: "（拆包装）今天不想和面粉较劲。", nextNode: "choice_action" },
      {
        nodeId: "choice_action",
        type: "choice",
        choices: [
          { text: "请教别人一个小技巧", effects: { social: 8, mindset: 5 }, nextNode: "end" },
          { text: "自己再练一次", effects: { mindset: 10, energy: -8 }, nextNode: "end" },
          { text: "发朋友圈记录", effects: { social: 5, mindset: 4 }, nextNode: "end" },
        ],
      },
      { nodeId: "end", type: "ending", speaker: "narrator", text: "周末的甜，不一定完美，但属于你自己。" },
    ],
  },
  {
    eventId: "weekend_city_roam",
    title: "城市漫游",
    tags: ["weekend"],
    priority: 12,
    trigger: { weekend: true },
    dialogues: [
      { nodeId: "start", speaker: "narrator", text: "今天不想赶 deadline。你想怎么过这条街？", nextNode: "choice_scene" },
      {
        nodeId: "choice_scene",
        type: "choice",
        choices: [
          { text: "老城区乱走", effects: { mindset: 12, social: 3 }, nextNode: "old" },
          { text: "书店坐一下午", effects: { mindset: 14, energy: 5 }, nextNode: "book" },
          { text: "窝在家，给自己做饭", effects: { mindset: 8, energy: -5 }, nextNode: "cook" },
        ],
      },
      { nodeId: "old", speaker: "narrator", text: "修鞋匠在敲锤子。你停了一分钟，听那个节奏。", nextNode: "choice_detail" },
      { nodeId: "book", speaker: "narrator", text: "诗集区人很少。你翻到一页，正好对应当下。", nextNode: "choice_detail" },
      { nodeId: "cook", speaker: "player", text: "（切番茄）至少这一顿，是我定的菜单。", nextNode: "choice_detail" },
      {
        nodeId: "choice_detail",
        type: "choice",
        choices: [
          { text: "看修鞋匠 / 多坐十分钟", effects: { mindset: 6 }, nextNode: "end" },
          { text: "买一本小册子带走", effects: { mindset: 8, money: -25 }, nextNode: "end" },
          { text: "给自己做顿像样的饭", effects: { mindset: 10, energy: 5 }, nextNode: "end" },
        ],
      },
      { nodeId: "end", type: "ending", speaker: "narrator", text: "城市很大，但今天你只走了一小段——够了。" },
    ],
  },
  {
    eventId: "weekend_stay_in",
    title: "宅家周末",
    tags: ["weekend"],
    priority: 12,
    trigger: { weekend: true },
    dialogues: [
      { nodeId: "start", speaker: "narrator", text: "窗帘半拉。今天可以合法浪费时间。", nextNode: "choice_scene" },
      {
        nodeId: "choice_scene",
        type: "choice",
        choices: [
          { text: "大扫除", effects: { mindset: 8, energy: -18 }, flags: { cleaned_room: true }, nextNode: "clean" },
          { text: "追剧到天昏地暗", effects: { mindset: 10, energy: 10 }, nextNode: "binge" },
          { text: "睡两天", effects: { mindset: 6, energy: 20 }, nextNode: "sleep" },
        ],
      },
      { nodeId: "clean", speaker: "narrator", text: "抽屉里翻出来一张旧电影票根。", nextNode: "choice_mem" },
      { nodeId: "binge", speaker: "player", text: "（裹毯子）下一集…就下一集。", nextNode: "choice_mem" },
      { nodeId: "sleep", speaker: "narrator", text: "你醒来时，分不清是周六还是周日。", nextNode: "choice_mem" },
      {
        nodeId: "choice_mem",
        type: "choice",
        choices: [
          { text: "保留电影票根", effects: { mindset: 5 }, flags: { kept_ticket: true }, nextNode: "end" },
          { text: "扔掉，给抽屉腾地方", effects: { mindset: 3 }, nextNode: "end" },
          { text: "继续躺，明天再说", effects: { mindset: 8, energy: 5 }, nextNode: "end" },
        ],
      },
      { nodeId: "end", type: "ending", speaker: "narrator", text: "宅不是逃避，是给下周留一口气。" },
    ],
  },
];

export function allEvents(profile) {
  const imported = profile?.imports?.events || [];
  const ids = new Set(imported.map((e) => e.eventId || e.id));
  const merged = [...imported];
  for (const ev of BUILTIN_WEEKEND_EVENTS) {
    if (!ids.has(ev.eventId)) merged.push(ev);
  }
  return merged;
}
