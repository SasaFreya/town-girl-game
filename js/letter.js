import { cityName, familyName, traitNames } from "./profile.js";

/**
 * 根据 flag 组合选结局，并生成一封信（加厚：考研/恋爱多拍）
 */
export function resolveEnding(p) {
  const f = p.flags || {};
  let id = "letter_self_soft";

  if (f.career_home) id = "letter_parents_distance";
  else if (f.career_study || f.kaoyan_second) id = "letter_self_study";
  else if (f.kaoyan_pass && f.romance_ok) id = "letter_lover_city";
  else if (f.kaoyan_pass) id = "letter_self_brave";
  else if (f.kaoyan_fail || f.kaoyan_edge) id = "letter_self_still";
  else if (f.career_dream && f.romance_ok) id = "letter_lover_city";
  else if (f.career_dream) id = "letter_self_brave";
  else if (f.romance_pause) id = "letter_self_alone";
  else if (f.career_stable && p.family === "high_expect") id = "letter_parents_enough";
  else if (p.family === "chaotic") id = "letter_self_quiet";
  else if (f.went_team_build) id = "letter_self_overtime";
  else if (f.went_hotel) id = "letter_friends_noise";

  return { id, ...ENDING_META[id] };
}

const ENDING_META = {
  letter_self_soft: { title: "写给自己", tone: "温柔" },
  letter_self_brave: { title: "写给自己", tone: "胆气" },
  letter_self_alone: { title: "写给自己", tone: "独处" },
  letter_self_quiet: { title: "写给自己", tone: "求静" },
  letter_self_study: { title: "写给自己", tone: "书桌" },
  letter_self_still: { title: "写给自己", tone: "还在" },
  letter_parents_distance: { title: "写给家人", tone: "距离" },
  letter_parents_enough: { title: "写给家人", tone: "够不够好" },
  letter_lover_city: { title: "写给自己", tone: "同行" },
  letter_friends_noise: { title: "写给朋友们", tone: "热闹与空洞" },
  letter_self_overtime: { title: "写给自己", tone: "深夜" },
};

export function composeLetter(p) {
  const ending = resolveEnding(p);
  const city = cityName(p.city) || "这座城";
  const traits = traitNames(p.traits).join("、") || "还在认识自己";
  const family = familyName(p.family) || "说不清的家";
  const home = p.childhoodPlace || "小时候的地方";
  const hs = p.highSchoolPlace || "高考的地方";
  const name = p.name || "我";
  const f = p.flags || {};

  const closings = {
    letter_self_soft: "你已经走得很远了。不必每次都满分。",
    letter_self_brave: "你赌过一次喜欢的方向。输赢另说，你有过胆。",
    letter_self_alone: "分开不是失败。独处里也有呼吸。",
    letter_self_quiet: "你要的不是更大的声响，是一段真正的安静。",
    letter_self_study: "书桌还在。明年的你，不必比今年更狠，只要还肯坐下。",
    letter_self_still: "没过的那次也算数。你哭过，也还在路上——这就够写进信里。",
    letter_parents_distance: "我回家待一阵，不是认输，是把气补上。",
    letter_parents_enough: "我拿到了「像样」的东西。可我仍想问：我够好了吗？",
    letter_lover_city: "爱情还在，我也还在——在这座城里，慢慢把日子过成自己的样子。",
    letter_friends_noise: "酒散了。我想念你们，也想念不需要热闹的自己。",
    letter_self_overtime: "封版、复盘、口径——我交过大厂的夜。也学会了：有些数好看，人不必一直好看。",
  };

  let sibPara = "";
  if (p.siblings && p.siblings !== "none") {
    sibPara = p.siblingNote
      ? `家里还有手足。我想起：${p.siblingNote}。有些决定，从来不只关于我一个人。`
      : "家里还有手足。有些决定，从来不只关于我一个人。";
  } else if (p.onlyChildPressure) {
    sibPara = "我是独生。期待几乎都在我身上——所以这封信，也写给「可以软弱一次」的自己。";
  }

  const lifeBeats = [];
  if (f.sang_before_gaokao) {
    const g = p.music?.exam?.grade;
    lifeBeats.push(
      g === "C"
        ? "高考前我唱得很抖。跑调也好，至少把自己喊醒了——故事记得「我来了」。"
        : g === "S"
          ? "高考前那首歌很稳。后来我想：勇气有时听起来也像音准。"
          : "高考前我唱过一首歌。分数一般，气却顺了一些。"
    );
  } else lifeBeats.push("高考前我把灯熬到很晚。后来才懂，醒着不等于活着。");

  if (f.sang_before_kaoyan && p.music?.kaoyan?.grade) {
    lifeBeats.push(`考研前夜的歌，落在「${p.music.kaoyan.grade}」——它没改录取通知书，改了我记得自己的方式。`);
  }

  if (f.romance_ok) lifeBeats.push("爱情有过甜蜜，也有过裂缝。我们选择继续练习。");
  else if (f.romance_pause) lifeBeats.push("爱情来过，又安静地离开。车站的糖还化在记忆里。");
  else if (f.romance_started) lifeBeats.push("爱情开了头。故事未完，信先写到遇见。");
  else lifeBeats.push("爱情来得慢。我把位置先留给把自己安顿好的人——也就是我。");

  if (f.kaoyan_pass) lifeBeats.push("考研出分那天我在食堂转圈。激动是真的，空也是真的。");
  else if (f.kaoyan_second) lifeBeats.push("我选了二战。孤独很长，但我把椅子留给了明年的自己。");
  else if (f.kaoyan_fail || f.kaoyan_edge) lifeBeats.push("考研那页不好看。我还是把心酸写下来了——因为它真实。");
  else if (f.path_job || f.went_team_build) {
    lifeBeats.push(
      f.team_leave
        ? "大厂深夜我走过一次——先走的那一步，后来成了我给自己的边界。"
        : "我撑过封版与复盘。ROI 曲线好看的时候，我不知道自己好不好看。",
    );
  }

  if (p.danceStyle || p.flags?.chose_dance_class) {
    lifeBeats.push("我在城里选了一门舞。从笨拙到能跳完——像把四年里说不出口的东西，交给身体。");
  }

  const parts = [
    `${ending.title}：`,
    "",
    `${name} 写下这封信时，人在 ${city}。`,
    `小时候在 ${home}，高考在 ${hs}。中间那么多路，心酸、甜蜜、激动都有，像天气。`,
    "",
    `别人说我是「${traits}」的人。家里曾是「${family}」的气息。`,
    `这两件事从不互斥——我有多面，你们也是。`,
  ];
  if (sibPara) parts.push("", sibPara);
  parts.push("", ...lifeBeats, "", closings[ending.id] || "故事未完，信先写到这里。", "", "—— 风停之前");

  return { ending, body: parts.join("\n") };
}
