# Town Girl Game

![Town Girl Game — 茶壶小屋封面](assets/generated/scenes/scene-cover-github.png)

> **Her town, her game, her way.**
>
> *从故乡到一线，用一首歌壮胆，用一封信收束。*

浏览器 叙事 + **哼唱跑酷** 游戏。核心不是「点选项看剧情」，而是：**你的生活输入会生长出新关卡**，**你的声音会驱动角色在彩虹跑道上前进**。

**为谁而作：** 首要服务**喜欢从唱歌中恢复能量**、且希望**迅速得到回应而非被讲道理**的人；也面向**有向往未来的现实主义小朋友**（橙光游戏爱好者）和**正在考研**的同学。

---

## 两大核心玩法

### 1. 生长性 · 输入即关卡（产品灵魂）

玩家粘贴一段真实生活记录（日记、面试、备考、恋爱…），前端本地解析：

```
生活文本 → LifeNodeParser（关键词 + 情感）
         → Harness 模板填充（exam / interview …）
         → 专属前情 + S/A/B/C 分支剧情 + 场景色调配置
         → 写入「人生季」localStorage
```

- **零后端**：规则引擎 + JSON 模板，30 秒内看到「属于自己的关卡」
- **创角第 4 步**：`create.html` 写生活记录 → 解析预览 → 生成关卡
- 代码：`js/life-node-parser.js` · `js/story-generator.js` · `templates/*.json`

### 2. 音乐玩法 · Melody Miles（核心交互）

**哼唱就跑，静音就停** — 这是最主要的可玩循环：

| 机制 | 说明 |
|------|------|
| 驱动 | 对着麦克风哼唱 / 外放音乐跟唱；无麦时 **按住空格** 亦可跑 |
| 场景 | Three.js 粉彩城 + 无限彩虹跑道 + 哼唱驱动第三人称跑酷 |
| 评分 | Web Audio 本地分析 → S/A/B/C/D，写入档案 |
| 叙事联动 | **双因子**：剧情选项 × 哼唱评级 → 不同旁白与分支 |

入口：`music-level.html?song=exam`（主线备考关）或生长性管线生成的对应歌曲。

剧情（`play.html` 选项、2D 场景、结局信 + 精灵独舞）是**叙事容器**，承载音乐评分与人生输入的结果 — 不是游戏的全部。

---

## 快速体验

```bash
cd ~/Projects/town-girl-game
python3 -m http.server 5180
```

打开 **http://127.0.0.1:5180/cover.html**

**推荐演示路径（评委 5 分钟）：**

1. `create.html` — 创角 + **写一段生活**（如「昨天去广州面试，紧张死了」）→ 生成关卡  
2. `play.html` — 看生成的前情 → 选「唱一首歌」  
3. `music-level.html` — **哼唱或空格** → 角色在彩虹跑道前进 → 看评级  
4. 回到剧情 → 分支旁白 → `letter.html` 结局信 + 独舞  

## SheNicest 2026 黑客松

| 项 | 说明 |
|----|------|
| 仓库 | https://github.com/jingwenliu123456-coder/town-girl-game |
| Topic | **`shenicest-fission`**（已设置） |
| 项目文档 | [docs/PROJECT_DOC.md](docs/PROJECT_DOC.md) |
| 玩法说明 | [docs/GAMEPLAY.md](docs/GAMEPLAY.md) |
| 提交要点 | [docs/SUBMISSION.md](docs/SUBMISSION.md) |

## 技术栈

Vanilla JS · Three.js（Melody Miles）· Web Audio 麦克风 · Tripo GLB · Cursor 生图 · localStorage · 静态 `http.server` 即可运行

## 更多文档

- `docs/人生流程与角色系统.md` · `docs/音乐关卡内部规范.md` · `docs/美术风格圣经.md`
- 开发枢纽：`hub.html`
