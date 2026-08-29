const CHAPTERS = [
  {
    id: "first_home",
    title: "HER FIRST HOME",
    blurb: "钥匙、纸箱、第一盏自己打开的灯。",
    state: "done",
    doorBg: "linear-gradient(160deg,#c4a484,#8d6e63)",
    script: [
      { who: "旁白", text: "纸箱还没拆完。窗外是陌生的地铁声。" },
      { who: "你", text: "……这就是我的家了吗。" },
      { who: "旁白", text: "灯亮起来的一瞬间，房间小了一点，心却大了一点。" },
    ],
  },
  {
    id: "first_exam",
    title: "HER FIRST EXAM",
    blurb: "耳机摘下，深呼吸。唱一首给自己壮胆。",
    state: "current",
    doorBg: "linear-gradient(160deg,#b8d4e3,#7a9eb8)",
    script: [
      { who: "旁白", text: "考场门外，手心全是汗。" },
      { who: "你", text: "再唱一句就进去……就一句。" },
      {
        who: "你",
        text: "这首歌结束后，无论唱得怎样——",
        choices: [
          { label: "冲进去（进入音乐关卡）", href: "music-level.html?song=exam" },
          { label: "再走一走（过场场景）", href: "scene.html" },
        ],
      },
    ],
  },
  {
    id: "first_office",
    title: "HER FIRST OFFICE",
    blurb: "镜子前的自我介绍，声音可以抖。",
    state: "locked",
    doorBg: "linear-gradient(160deg,#dfe8df,#8fa68e)",
    script: [
      { who: "旁白", text: "洗手间的灯太白。她对着镜子练第三遍。" },
      { who: "你", text: "你好，我是……我是……" },
      { who: "旁白", text: "跑调也没关系。至少她开口了。" },
    ],
  },
  {
    id: "first_journey",
    title: "HER FIRST JOURNEY",
    blurb: "露营车、薰衣草、风铃。路是弯的。",
    state: "locked",
    doorBg: "linear-gradient(160deg,#c5b9cd,#81b29a)",
    script: [
      { who: "旁白", text: "行李箱滚过月台的声音，像鼓点。" },
      { who: "你", text: "一个人也可以把风景唱完。" },
    ],
  },
];

const doorsEl = document.getElementById("doors");
const whoEl = document.getElementById("who");
const lineEl = document.getElementById("line");
const nextEl = document.getElementById("next");
const choicesEl = document.getElementById("choices");
const stageBg = document.getElementById("stage-bg");

let activeId = CHAPTERS.find((c) => c.state === "current")?.id || CHAPTERS[0].id;
let step = 0;

function renderDoors() {
  doorsEl.innerHTML = "";
  for (const c of CHAPTERS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `door ${c.state}${c.id === activeId ? " active" : ""}`;
    btn.disabled = c.state === "locked";
    btn.innerHTML = `
      <span class="thumb" style="--door-bg:${c.doorBg}"></span>
      <span class="meta"><strong>${c.title}</strong><span>${c.blurb}</span></span>
      <span class="check">${c.state === "done" ? "✓" : ""}</span>
    `;
    btn.addEventListener("click", () => {
      if (c.state === "locked") return;
      activeId = c.id;
      step = 0;
      renderDoors();
      playStep();
    });
    doorsEl.appendChild(btn);
  }
}

function playStep() {
  const ch = CHAPTERS.find((c) => c.id === activeId);
  const line = ch.script[step];
  if (!line) {
    lineEl.innerHTML = "（本章对话结束）可从枢纽进入地图或音乐关卡。";
    whoEl.textContent = "系统";
    choicesEl.classList.add("hidden");
    nextEl.style.visibility = "hidden";
    return;
  }
  nextEl.style.visibility = line.choices ? "hidden" : "visible";
  whoEl.textContent = line.who;
  lineEl.innerHTML = line.text.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  stageBg.style.filter = `hue-rotate(${CHAPTERS.indexOf(ch) * 18}deg)`;

  if (line.choices) {
    choicesEl.classList.remove("hidden");
    choicesEl.innerHTML = "";
    for (const opt of line.choices) {
      const a = document.createElement("button");
      a.type = "button";
      a.textContent = opt.label;
      a.addEventListener("click", () => {
        location.href = opt.href;
      });
      choicesEl.appendChild(a);
    }
  } else {
    choicesEl.classList.add("hidden");
    choicesEl.innerHTML = "";
  }
}

nextEl.addEventListener("click", () => {
  step += 1;
  playStep();
});

renderDoors();
playStep();
