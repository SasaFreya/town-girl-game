/** 主线剧本：加厚版 — 考研分叉 · 恋爱多拍 · 心酸/甜蜜/激动交错
 *  双因子：剧情选项 flag × 音乐关评分 grade（见 js/score-story.js）
 */
import { voiceFlavor, cityName, DANCE_STYLES, danceStyleName } from "./profile.js";
import { examAftermathByGrade, kaoyanAftermathByGrade, gradeLabel } from "./score-story.js";

/** 为无 scene 的台词行补上场景 ID（已有 scene 的不覆盖） */
function tagScenes(lines, sceneId) {
  return lines.map((line) => (line.scene ? line : { ...line, scene: sceneId }));
}

function citySceneId(p) {
  return p.city || "guangzhou";
}


function familyGaokaoLine(p, home) {
  return {
    high_expect: `妈妈在电话里只问：「一模排第几？」`,
    distant: `家里群里半天没有人说话。你把手机扣过去。`,
    chaotic: `客厅又在吵。你把房门关上，只留台灯。`,
    single_heavy: `你把模拟分算进「以后能不能减轻负担」。`,
    warm_support: `爸爸发来语音：「累了就早睡，粥在锅里。」`,
  }[p.family] || `你想起 ${home} 夜晚的风。`;
}

function siblingLine(p) {
  return {
    younger: p.siblingNote
      ? `电话那头有人喊：${p.siblingNote}。你愣了一下，又把卷子翻过去。`
      : "电话里先问了弟弟妹妹的期末。你的名字排在后面。",
    older: "家里总拿哥哥姐姐走过的路比你。你把志愿表折了又折。",
    both: "夹在中间的你：既被催着「懂事」，又被说「还小」。",
    none: p.onlyChildPressure ? "作为家里唯一的孩子，失败好像无处可以躲。" : "",
  }[p.siblings || "none"] || "";
}

export function buildGaokaoScript(p) {
  const home = p.childhoodPlace || "那个小镇";
  const hs = p.highSchoolPlace || "高考地";
  const sib = siblingLine(p);
  const afterNight = !!(p.flags?.sang_before_gaokao || p.flags?.grind_all_night);

  const head = [
    { who: "旁白", text: `高三。你在 ${hs}。梧桐叶掉进窗沿，像一张张发黄的答题卡。`, scene: "prep_desk" },
    { who: "旁白", text: `小时候在 ${home}。你分不清：想考走，还是想逃。`, scene: "hometown_hills" },
    { who: "旁白", text: familyGaokaoLine(p, home), scene: "hometown_night" },
    ...(sib ? [{ who: "旁白", text: sib, scene: "hometown_night" }] : []),
    { who: "旁白", text: voiceFlavor(p), scene: "prep_desk" },
    { who: "你", text: "再撑一下。高考前，总该对自己诚实一点。", scene: "prep_desk" },
    {
      who: "旁白",
      text: "备考的夜里，你习惯用一首歌把自己拼回去。",
      scene: "hometown_night",
      choices: [
        {
          label: "唱一首壮胆（音乐关卡）",
          href: "music-level.html?song=exam&return=play&slot=exam",
          flag: "sang_before_gaokao",
        },
        { label: "继续刷题到天亮", flag: "grind_all_night" },
      ],
    },
  ];

  const sung = !!p.flags?.sang_before_gaokao;
  const gradeLine = sung
    ? { ...examAftermathByGrade(p), scene: "prep_desk" }
    : {
        who: "旁白",
        text: "后来你记得的不是分数单，是天亮时那口气——终于要上路了。",
        scene: "hometown_hills",
      };

  const gradeExtra =
    sung && p.music?.exam?.grade
      ? [
          {
            who: "旁白",
            text: `这一夜的歌声，落在「${gradeLabel(p.music.exam.grade)}」那一格——它不决定录取，只决定你怎么记得自己。`,
            scene: "hometown_night",
          },
        ]
      : [];

  const tail = [
    gradeLine,
    ...gradeExtra,
    { who: "旁白", text: "出分那天手抖。有人哭，有人笑，有人假装刷短视频。", scene: "campus_path" },
    {
      who: "旁白",
      text: "志愿表摊开。现阶段，城市只能圈在这三个名字里：",
      scene: "hometown_hills",
      choices: [
        { label: "去广州", city: "guangzhou", next: "city_arrive" },
        { label: "去深圳", city: "shenzhen", next: "city_arrive" },
        { label: "去北京", city: "beijing", next: "city_arrive" },
      ],
    },
  ];

  return afterNight ? tail : [...head, ...tail];
}

export function buildCityArriveScript(p) {
  const c = cityName(p.city);
  const vibe = {
    guangzhou: "落地的第一口空气里有湿热和糖水香。你把行李箱拖得咔咔响，忽然很想家，又怕被看出来。",
    shenzhen: "地铁里每个人都走得很快。你跟丢了出口，站在闸机前装作看手机。",
    beijing: "风干而硬。你把围巾勒紧，听不清自己的口音——像把自己的来处藏进领口。",
  }[p.city] || "";
  const cityScene = p.city || "guangzhou";
  return [
    { who: "旁白", text: `你来到了 ${c}。`, scene: cityScene },
    { who: "旁白", text: vibe, scene: cityScene },
    { who: "旁白", text: "宿舍床铺窄。你把被子叠成小时候的样子，又拆开，觉得太幼稚。", scene: cityScene },
    { who: "旁白", text: voiceFlavor(p), scene: cityScene },
    { who: "你", text: "大学……热闹、寂寞、爱人、考研、实习——我会一件一件碰上的。", scene: cityScene },
    {
      who: "旁白",
      text: "大一的门先开向哪边？",
      scene: cityScene,
      choices: [
        { label: "社团招新（热闹）", next: "uni_club" },
        { label: "三下乡报名（柔软）", next: "uni_sania" },
        { label: "先泡图书馆（安静）", next: "uni_fresh_quiet", flag: "fresh_quiet" },
      ],
    },
  ];
}

export function buildFreshQuietScript(p) {
  return tagScenes(
    [
      { who: "旁白", text: "图书馆闭馆广播响了三遍。你还在同一页。" },
      { who: "旁白", text: "邻座男生起身时，把一杯还热的豆浆推到你这边：「多的。」然后走了。" },
      { who: "你", text: p.traits?.includes("reserved") ? "……谢谢。" : "诶？你人呢——" },
      { who: "旁白", text: "心口轻轻跳了一下。不是轰烈的爱情，是这座城给你的第一颗糖。" },
      { who: "旁白", text: "后来你知道他叫阿杰。再后来，故事才真正开始。", choices: [{ label: "去社团看看人间烟火", next: "uni_club" }] },
    ],
    "library_quiet",
  );
}

export function buildUniClubScript(p) {
  return tagScenes(
    [
    { who: "旁白", text: "操场边 Tent 猎猎响。有人喊：迎新晚会缺一个敢唱歌的。" },
    {
      who: "你",
      text: p.traits?.includes("reserved")
        ? "我……可以试试吗？"
        : p.traits?.includes("cheerful")
          ? "我来！别期待我太稳，但场子我撑得住。"
          : "我可以唱。跑调也算一种诚实。",
    },
    { who: "小雯", text: "行啊。唱砸了也没关系，我们缺的是敢站上去的人。" },
    { who: "旁白", text: "你唱完，耳根发热。台下有人起哄，也有人认真鼓掌——阿杰在第二排。" },
    { who: "旁白", text: "散场后，体育馆传来鼓点和口令——舞蹈社在招零基础体验。" },
    ...(p.danceStyle
      ? [
          {
            who: "你",
            text: `你后来一直在练${danceStyleName(p.danceStyle)}。第一次动作丑得想笑，却没人笑你。`,
          },
        ]
      : [
          {
            who: "旁白",
            text: "你想：在城里，总得有一件只为自己选的事。你报了哪一门？",
            choices: DANCE_STYLES.map((d) => ({
              label: d.name,
              danceStyle: d.id,
              flag: "chose_dance_class",
            })),
          },
        ]),
    { who: "旁白", text: "散场后小雯勾你胳膊：「周末酒店接风，去不去？」" },
    {
      who: "旁白",
      text: "去吗？",
      choices: [
        { label: "去（朋友线 · 热闹里藏心酸）", next: "social_hotel", flag: "went_hotel" },
        { label: "回宿舍（留给自己的安静）", next: "romance_meet", flag: "skipped_hotel" },
      ],
    },
  ],
    "campus_path",
  );
}

export function buildUniSaniaScript(p) {
  return tagScenes(
    [
    { who: "旁白", text: `三下乡的大巴离开城区。你想起 ${p.childhoodPlace || "故乡"}——又不完全是那里。` },
    { who: "旁白", text: "孩子们围上来要你教歌。你忽然不会用「城市的标准」量自己了。" },
    { who: "旁白", text: "夜里山风很凉。你给家里报平安，手指停在发送键上很久。" },
    {
      who: "旁白",
      text: "怎么报？",
      choices: [
        { label: "报喜不报忧", flag: "call_family_soft" },
        { label: "说实话：好累，但值得", flag: "call_family_honest" },
      ],
    },
    { who: "旁白", text: "回城后简历多了一行，心里多了一点说不清的柔软。" },
    { who: "旁白", text: "有人在校门口等你——阿杰说「欢迎回来」。", choices: [{ label: "恋爱线打开", next: "romance_meet" }] },
    ],
    "hometown_hills",
  );
}

export function buildSocialHotelScript(p) {
  return tagScenes(
    [
    { who: "旁白", text: "酒店包厢的嘈杂里，有人劝酒，有人哭家乡，有人笑着说「再也不回家」。" },
    {
      who: "你",
      text: p.traits?.includes("people_pleaser")
        ? "行……我再喝一点。"
        : p.traits?.includes("rebellious")
          ? "别灌。我想听歌，不想拼酒。"
          : "我慢慢来。",
    },
    { who: "小雯", text: "（凑近，酒气里很轻）其实我也怕。简历一投就石沉大海那种怕。" },
    { who: "旁白", text: "你看见每个人酒后的另一面。热闹是真的，空洞也是真的。" },
    { who: "旁白", text: "散场时阿杰站在路边，像等了很久。" },
    {
      who: "旁白",
      text: "要不要认真开始一段？",
      choices: [
        { label: "想见见他（恋爱 · 多拍开始）", next: "romance_meet", flag: "open_romance" },
        { label: "先把自己安顿好", next: "fork_path", flag: "delay_romance" },
      ],
    },
    ],
    "hotel_lounge",
  );
}

/** —— 恋爱多拍 —— */
export function buildRomanceMeetScript(p) {
  return tagScenes(
    [
    { who: "旁白", text: "阿杰约你在江边走。风把话吹乱，你们都装作在看对岸灯。" },
    { who: "阿杰", text: "我怕冲突。所以总是先道歉——家教坏习惯，你别学。" },
    { who: "旁白", text: "他笑起来时眼睛弯，像把重组家庭里学会的「和事」藏进温柔。" },
    { who: "你", text: "那就……从一起吃一顿不赶时间的饭开始？" },
    { who: "旁白", text: "第一颗糖：分享耳机听同一首歌，听筒漏音，你们对视，又同时低头。" },
    { who: "旁白", text: "甜蜜来得很轻，轻到你怕一用力就碎。", choices: [{ label: "日子往前走", next: "romance_sweet", flag: "romance_started" }] },
    ],
    citySceneId(p),
  );
}

export function buildRomanceSweetScript(p) {
  return tagScenes(
    [
    { who: "旁白", text: "雨天他多拿一把伞。图书馆占座用你的水杯当记号。" },
    { who: "旁白", text: "期末周你们互相抄提纲，吵谁写得更丑，笑出声又被管理员瞪。" },
    {
      who: "阿杰",
      text: p.family === "high_expect"
        ? "你家一打电话你就紧。要不要……我在旁边坐着就好。"
        : "你累的时候不用装没事。我学不会读心，但学得会陪。",
    },
    { who: "旁白", text: "有一晚你靠着他肩睡过去。醒来时发现他手臂发麻，却没喊你。" },
    { who: "旁白", text: "甜蜜是真的。裂缝也在同一张日历上等着。", choices: [{ label: "周末来了", next: "romance_crack" }] },
    ],
    "childhood_home",
  );
}

export function buildRomanceCrackScript(p) {
  const fam = {
    high_expect: "电话里妈妈说：「周末别净玩，考研/找工哪样定了？」",
    distant: "家里没人问你周末去哪。你反而想被问一句。",
    single_heavy: "你算着车票钱：回家一趟，实习工资就薄一层。",
    warm_support: "爸说：「带朋友回来吃饭。」你忽然不知道「朋友」能不能说成「他」。",
    chaotic: "家又在吵。阿杰说「那我陪你在这边过周末」。你心里一暖，又一阵愧疚。",
  }[p.family] || "家里来电。屏幕亮着，像一道选择题。";

  const sib =
    p.siblings && p.siblings !== "none"
      ? "电话那头还有弟妹的声音。你听见自己说：「我尽量回家。」阿杰的表情淡了一秒。"
      : "";

  return tagScenes(
    [
    { who: "旁白", text: fam },
    ...(sib ? [{ who: "旁白", text: sib }] : []),
    { who: "阿杰", text: "你家……会干涉你留在这座城吗？" },
    {
      who: "你",
      text: p.family === "high_expect"
        ? "会。他们要的是「像样」。"
        : p.family === "warm_support"
          ? "他们更怕我不开心——可「开心」很难证明。"
          : "我不确定他们想不想听实话。",
    },
    { who: "旁白", text: "你们为「周末陪谁」吵起来。不是谁对谁错，是两个人的来处撞在一起。" },
    { who: "阿杰", text: "我不是不爱。我是……怕一吵，就像小时候那样，家就散了。" },
    {
      who: "旁白",
      text: "这一拍，你怎么落？",
      choices: [
        { label: "心酸里靠近：抱抱，再慢慢说", next: "romance_peak", flag: "romance_hug" },
        { label: "激动里摊牌：未来城市必须谈清楚", next: "romance_peak", flag: "romance_future_talk" },
        { label: "先冷静分开一阵", next: "romance_pause", flag: "romance_pause" },
      ],
    },
    ],
    "cafe_warm",
  );
}

export function buildRomancePeakScript(p) {
  const hug = !!p.flags?.romance_hug;
  return tagScenes(
    [
    {
      who: "旁白",
      text: hug
        ? "雨还在下。你把额头抵在他肩上。谁也没赢，只是都不想先松手。"
        : "江风很大。你把「我想留在哪座城」说出来，声音发颤，却清楚。",
    },
    { who: "阿杰", text: "那我试着不怕冲突一点。你也试着……不怕被留下。" },
    { who: "旁白", text: "这不是童话结局，是你们决定继续练习爱。" },
    { who: "旁白", text: "远处教学楼的灯一层层亮。大三的选择题，也在亮。", choices: [{ label: "面对人生分叉", next: "fork_path", flag: "romance_ok" }] },
    ],
    "campus_path",
  );
}

export function buildRomancePauseScript() {
  return tagScenes(
    [
    { who: "旁白", text: "车站人声鼎沸。他说「短信我都会回」，你点头，喉咙发紧。" },
    { who: "旁白", text: "分开不是爆炸，是两个人把音量拧小。心酸得干净。" },
    { who: "你", text: "……我先把自己安顿好。" },
    { who: "旁白", text: "列车开动。你发现手里还攥着他上次买的糖，已经化了一点。", choices: [{ label: "面对人生分叉", next: "fork_path" }] },
    ],
    "dorm_night",
  );
}

/** —— 大三岔路：考研 / 就业 / 先打工 —— */
export function buildForkPathScript(p) {
  const pressure = {
    high_expect: "家里说：考研才像样；又说：找不到好单位就白读。两头都是刀。",
    single_heavy: "你算着：二战一年，家里再扛一年。数字冰冷。",
    warm_support: "爸说：「你选，我们撑。」你反而更怕选错。",
    distant: "没人替你定。自由大得像空房间。",
    chaotic: "你只想要一条能自己做主的路，随便哪条。",
  }[p.family] || "大三的风里，人人都在问你「以后」。";

  return tagScenes(
    [
    { who: "旁白", text: "咖啡馆里，同学把考研资料和秋招海报叠在一起，像两座山。" },
    { who: "旁白", text: pressure },
    { who: "小雯", text: "我报了三个岗位。你呢？别装还早。" },
    ...(p.flags?.romance_ok
      ? [{ who: "阿杰", text: "你要是考研，我等。等不了的话……我会说实话，不消失。" }]
      : [{ who: "旁白", text: "手机安静。有些决定，只能自己听见心跳。" }]),
    {
      who: "旁白",
      text: "你选哪一座山？",
      choices: [
        { label: "考研（孤独、激动、心酸）", next: "kaoyan_prep", flag: "path_kaoyan" },
        { label: "就业秋招（大厂实习与同龄压力）", next: "uni_intern", flag: "path_job" },
        { label: "先打工攒一年再定", next: "gap_work", flag: "path_gap" },
      ],
    },
    ],
    "cafe_warm",
  );
}

export function buildKaoyanPrepScript(p) {
  if (p.flags?.sang_before_kaoyan || p.flags?.kaoyan_sleep) {
    return tagScenes(
      [
      {
        who: "旁白",
        text: p.flags?.sang_before_kaoyan
          ? kaoyanAftermathByGrade(p)
          : "你强迫自己早睡。梦里全是选择题，醒来枕头是干的。",
        choices: [{ label: "走进考场 · 等待出分", next: "kaoyan_result" }],
      },
      ],
      "beijing_winter",
    );
  }

  return tagScenes(
    [
    { who: "旁白", text: "图书馆闭馆灯一盏盏灭。你把英语单词读到嘴唇发木。" },
    { who: "旁白", text: "有人恋爱，有人实习晒工牌。你晒打卡时长，像晒一种隐秘的信仰。" },
    {
      who: "旁白",
      text: p.flags?.romance_ok
        ? "阿杰把热豆浆放到你桌角，走前只说：「别睡在桌子上。」甜蜜短得像作弊。"
        : "你给自己买了一杯糖少的奶茶。甜是自己给的，也成立。",
    },
    { who: "旁白", text: "模考分数跳水的那天，你在厕所隔间哭了两分钟，出来继续刷题。" },
    {
      who: "旁白",
      text: "考前夜，你怎么给自己打气？",
      choices: [
        {
          label: "唱一首（音乐关卡）",
          href: "music-level.html?song=exam&return=play&slot=kaoyan",
          flag: "sang_before_kaoyan",
        },
        { label: "早睡，把命交给明天", flag: "kaoyan_sleep", next: "kaoyan_result" },
      ],
    },
    ],
    "library_quiet",
  );
}

export function buildKaoyanResultScript() {
  return tagScenes(
    [
    { who: "旁白", text: "考场钟声。笔尖沙沙。你听见自己的心跳比英语听力更响。" },
    { who: "旁白", text: "出分日。刷新，刷新，再刷新。" },
    {
      who: "旁白",
      text: "屏幕上的数字，把故事推向哪一格？（都真实，都不是终章）",
      choices: [
        { label: "过了！激动得手抖", next: "kaoyan_pass", flag: "kaoyan_pass" },
        { label: "差一线 · 调剂或二战", next: "kaoyan_edge", flag: "kaoyan_edge" },
        { label: "没过 · 心酸但还活着", next: "kaoyan_fail", flag: "kaoyan_fail" },
      ],
    },
    ],
    "beijing_winter",
  );
}

export function buildKaoyanPassScript(p) {
  return tagScenes(
    [
    { who: "旁白", text: "你在食堂原地转了一圈，被人当成疯子。你就是要当这一次疯子。" },
    { who: "旁白", text: p.family === "high_expect" ? "电话里妈妈先问学校排名，再问「有没有奖励」。你笑着答，眼里有光也有一点空。" : "你把喜报发到家族群。有人回了表情包，有人已读。" },
    ...(p.flags?.romance_ok
      ? [{ who: "阿杰", text: "我就说你可以。今晚……允许你骄傲一点点。" }]
      : [{ who: "旁白", text: "你给自己买了花。花店小姐姐说「送给谁」，你说「送我」。" }]),
    { who: "旁白", text: "激动过后是论文与入学前的空窗。生活继续催租。", choices: [{ label: "写毕业论文", next: "uni_thesis" }] },
    ],
    "campus_path",
  );
}

export function buildKaoyanEdgeScript(p) {
  return tagScenes(
    [
    { who: "旁白", text: "差几分。调剂系统像另一场高考，更冷，更短。" },
    { who: "旁白", text: "你通宵填志愿，也通宵删掉「我不甘心」的朋友圈草稿。" },
    {
      who: "旁白",
      text: "你怎么走？",
      choices: [
        { label: "接受调剂，先上岸", flag: "kaoyan_adjust", next: "uni_thesis" },
        { label: "二战一年（更孤独）", flag: "kaoyan_second", next: "uni_thesis" },
        { label: "转去找工作", flag: "kaoyan_to_job", next: "uni_intern" },
      ],
    },
    ],
    "dorm_night",
  );
}

export function buildKaoyanFailScript(p) {
  return tagScenes(
    [
    { who: "旁白", text: "分数出来时，图书馆窗外在下雨。你把屏幕扣上，像扣住一声哭。" },
    { who: "旁白", text: "心酸不是世界末日。是你要在所有「你怎么搞的」里，给自己留一把椅子。" },
    {
      who: "旁白",
      text: p.flags?.romance_ok
        ? "阿杰没说「没事」。他说：「我在。你要骂命运也可以先骂我两句。」"
        : "小雯发来语音，哭腔比你还重：「那就一起找工作啊笨蛋。」",
    },
    {
      who: "旁白",
      text: "下一步：",
      choices: [
        { label: "二战", flag: "kaoyan_second", next: "uni_thesis" },
        { label: "立刻转向秋招", flag: "kaoyan_to_job", next: "uni_intern" },
      ],
    },
    ],
    "library_quiet",
  );
}

export function buildGapWorkScript(p) {
  return tagScenes(
    [
    { who: "旁白", text: "你接了一份发传单兼收银的工。腰酸，钱少，却第一次感觉「一天的力气能换成饭」。" },
    { who: "旁白", text: "同学晒大厂 offer、转正、凌晨三点的工位照。你晒闭店灯。心酸里有一点踏实。" },
    { who: "旁白", text: "年底你把决定重新摊开：考研或正式找工。", choices: [{ label: "重新选择分叉", next: "fork_path" }] },
    ],
    "office_mirror",
  );
}

export function buildUniInternScript(p) {
  const cityBit = {
    shenzhen: "深圳组里讲「ROI 口径」。你第一次听懂：同一个数，汇报时可以不一样。",
    beijing: "北京大厂会议室里，PPT 翻页声像雨。你把自己的口音藏进普通话，把紧张藏进「收到」。",
    guangzhou: "广州办公室空调很足，人心也热。下午茶准时出现，但投放复盘常常不准时结束。",
  }[p.city] || "实习第一周，你学会了在飞书里回「收到」，却还没学会怎么下班。";

  return tagScenes(
    [
      { who: "旁白", text: "大厂实习 onboarding。工牌、飞书、工位——你像被塞进一台巨大机器的小零件。" },
      {
        who: "旁白",
        text: "组里做增长、产品、运营与投放。看板上是 CTR、ROI、DAU；群聊里有人 @ 你「帮忙拉一下数」。",
      },
      { who: "旁白", text: cityBit },
      {
        who: "王姐",
        text: "今晚投放复盘别走。口径对不齐，明天老板问是谁的锅。实习生也要扛——不是欺负你，是这行就这样。",
      },
      {
        who: "旁白",
        text: "同龄人群里有人晒「已转正」，有人晒「又通宵」。你盯着屏幕，不知道先回哪一个表情。",
      },
      {
        who: "阿凯",
        text: "产品改需求、运营改文案、投放改预算——最后都是我们在表格里找那一行能看的数。",
      },
      {
        who: "旁白",
        text: "你更贴近哪条工位？",
        choices: [
          { label: "投放 / 增长（数据与复盘）", flag: "intern_track_ads" },
          { label: "产品（需求与排期）", flag: "intern_track_pm" },
          { label: "运营（活动与转化）", flag: "intern_track_ops" },
        ],
      },
      {
        who: "旁白",
        text: "大促前夜，群里说「封版前别走」。论文光标还在另一个窗口闪。",
        choices: [
          { label: "留下跟深夜复盘（大厂线）", next: "social_team", flag: "went_team_build" },
          { label: "先回去写论文 / 改简历", next: "uni_thesis", flag: "skipped_team" },
        ],
      },
    ],
    "office_mirror",
  );
}

export function buildSocialTeamScript(p) {
  const trackLine = p.flags?.intern_track_pm
    ? "产品在改需求文档，你在会议纪要里找「最终版」三个字——它永远不来。"
    : p.flags?.intern_track_ops
      ? "运营在改活动页文案，你在后台对转化漏斗，越对越心虚。"
      : "投放看板上的曲线像心电图。你在 Excel 里找让 ROI 「好看」的那一行。";

  return tagScenes(
    [
      { who: "旁白", text: "凌晨一点，办公室还有一半的灯。外卖盒堆在工位旁，像这座城的临时墓碑。" },
      { who: "旁白", text: trackLine },
      {
        who: "阿凯",
        text: "封版前别走。你现在走，明天群聊里就是「谁掉链子」。转正看态度——态度就是今晚在不在。",
      },
      { who: "王姐", text: "（没抬头）把昨天那版数据拉齐。peer 都在，别让你那格空着。" },
      { who: "旁白", text: voiceFlavor(p) },
      {
        who: "旁白",
        text: "同龄人压力、大厂压力、自己给自己的压力——叠在同一张工牌上。你怎么选？",
        choices: [
          { label: "硬撑到封版", flag: "team_smile" },
          { label: "先走，把命留给明天", flag: "team_leave" },
        ],
      },
      {
        who: "旁白",
        text: p.flags?.team_leave
          ? "你走出写字楼，冷风清醒。阿凯后来私聊：「我也怕，但不敢先动。」人也是多面的。"
          : "你撑到最后一行数对齐。回宿舍时天快亮了。你忽然不知道这算不算「成长」。",
      },
      { who: "旁白", text: "秋招邮件在地铁上亮起来。", choices: [{ label: "进入秋招", next: "uni_recruit" }] },
    ],
    "office_mirror",
  );
}

export function buildThesisScript(p) {
  const thanks = p.flags?.romance_ok
    ? "致谢里写不写阿杰的名字，你删了又打，打了又删。"
    : p.flags?.kaoyan_second
      ? "致谢里你写「谢谢还愿意相信明年的自己」。"
      : "致谢写到一半，你才发现有些人没法被体面地放进格式里。";

  return tagScenes(
    [
    { who: "旁白", text: "毕业论文光标闪着。参考文献比心情整齐。" },
    { who: "旁白", text: thanks },
    { who: "旁白", text: "交稿那天外面放晴。你把四年折叠进一个 PDF。" },
    {
      who: "旁白",
      text: p.flags?.path_kaoyan && (p.flags?.kaoyan_pass || p.flags?.kaoyan_adjust)
        ? "研究生报到还早。你仍要面对一份工作或一段空窗。"
        : "纸质证书还没到手，生活已经在催你选去向。",
      choices: [{ label: "去向", next: "uni_recruit" }],
    },
    ],
    "library_quiet",
  );
}

export function buildRecruitScript(p) {
  const kaoyanHint = p.flags?.kaoyan_pass
    ? "你有学上，仍有人问：要不要找个实习垫着。"
    : p.flags?.kaoyan_second
      ? "二战的日子里，秋招像平行宇宙的光。你偶尔点进去看，又退出。"
      : p.flags?.kaoyan_fail || p.flags?.kaoyan_to_job
        ? "考研那页翻过去了。简历上的空白，要用别的经历填。"
        : "秋招。简历改到第三版，每版都像在改「我是谁」。";

  return tagScenes(
    [
    { who: "旁白", text: kaoyanHint },
    { who: "旁白", text: "有的公司要你立刻定城；有的 offer 漂亮，却要走你所有周末。" },
    ...(p.flags?.romance_ok
      ? [{ who: "阿杰", text: "你定哪，我一起想办法。定不了也没关系——我们把话说清楚就行。" }]
      : p.flags?.romance_pause
        ? [{ who: "旁白", text: "阿杰的朋友圈很安静。你没有点进去。" }]
        : []),
    {
      who: "旁白",
      text: "你更想靠近哪一种生活？",
      choices: [
        { label: "稳住 offer，先活下来", flag: "career_stable", next: "ending" },
        { label: "赌一个更喜欢的方向", flag: "career_dream", next: "ending" },
        { label: "先回家待一阵再定", flag: "career_home", next: "ending" },
        ...(p.flags?.kaoyan_second || p.flags?.kaoyan_edge
          ? [{ label: "继续为读研/二战把路走完", flag: "career_study", next: "ending" }]
          : []),
      ],
    },
    ],
    "office_mirror",
  );
}

export function scriptForChapter(chapter, p) {
  const map = {
    gaokao_prep: buildGaokaoScript,
    city_arrive: buildCityArriveScript,
    uni_fresh_quiet: buildFreshQuietScript,
    uni_club: buildUniClubScript,
    uni_sania: buildUniSaniaScript,
    social_hotel: buildSocialHotelScript,
    romance: buildRomanceMeetScript, // 旧存档兼容
    romance_meet: buildRomanceMeetScript,
    romance_sweet: buildRomanceSweetScript,
    romance_crack: buildRomanceCrackScript,
    romance_peak: buildRomancePeakScript,
    romance_pause: buildRomancePauseScript,
    fork_path: buildForkPathScript,
    kaoyan_prep: buildKaoyanPrepScript,
    kaoyan_result: buildKaoyanResultScript,
    kaoyan_pass: buildKaoyanPassScript,
    kaoyan_edge: buildKaoyanEdgeScript,
    kaoyan_fail: buildKaoyanFailScript,
    gap_work: buildGapWorkScript,
    uni_intern: buildUniInternScript,
    social_team: buildSocialTeamScript,
    uni_thesis: buildThesisScript,
    uni_recruit: buildRecruitScript,
  };
  return (map[chapter] || buildGaokaoScript)(p);
}

export const CHAPTER_TITLE = {
  gaokao_prep: "高三 · 备考与高考前",
  city_arrive: "抵达城市",
  uni_fresh_quiet: "大一 · 图书馆的糖",
  uni_club: "大学 · 社团",
  uni_sania: "大学 · 三下乡",
  social_hotel: "朋友 · 酒店喝酒",
  romance_meet: "恋爱 · 遇见",
  romance_sweet: "恋爱 · 甜蜜",
  romance_crack: "恋爱 · 裂缝",
  romance_peak: "恋爱 · 靠近",
  romance_pause: "恋爱 · 冷静",
  fork_path: "大三 · 人生分叉",
  kaoyan_prep: "考研 · 备考",
  kaoyan_result: "考研 · 出分",
  kaoyan_pass: "考研 · 过了",
  kaoyan_edge: "考研 · 压线",
  kaoyan_fail: "考研 · 没过",
  gap_work: "间隔 · 先打工",
  uni_intern: "实习 · 大厂工位",
  social_team: "实习 · 深夜封版",
  uni_thesis: "毕业论文",
  uni_recruit: "去向",
  ending: "结局 · 信与独舞",
  generated_node: "你的人生片段",
};
