# Town Girl Game · SheNicest 2026 游戏赛道项目文档

> 作品名：**Town Girl Game**  
> Slogan：**Her town, her game, her way.**  
> 中文副标：从故乡到一线，用一首歌壮胆，用一封信收束。  
> 相关文档：[SUBMISSION.md](./SUBMISSION.md)（提交要点）· [GAMEPLAY.md](./GAMEPLAY.md)（玩法规则）· [README.md](../README.md)（快速上手）

---

## 1. 项目背景

「城漂」指从小镇、县城来到广深京等一线城市的年轻人——他们往往在高考、秋招、恋爱、离家等节点里，把情绪压进刷题、加班和「懂事」里，却缺少低门槛的情绪出口。

《Town Girl Game》源于三个观察：**城漂**（童年地→高考地→一线城的迁移链写入旁白）、**唱歌壮胆**（备考/面试前哼两句 → Melody Miles 本地麦克风分析）、**人生切片**（截取高三、城市选择、实习秋招等可复盘节点，而非 100 小时开放世界）。传统音游重分数与版权，视觉小说与真实生活输入脱节；本作尝试把「你从哪里来、你唱没唱稳」绑在同一存档里，让虚构安全承接真实压力。

---

## 2. 作品概述

| 项 | 说明 |
|----|------|
| 作品名 | **Town Girl Game** |
| Slogan | **Her town, her game, her way.** |
| 游戏赛道 | SheNicest 2026 · 游戏赛道（GitHub Topic：`shenicest-fission`） |
| 类型 | **叙事人生模拟 + 可选卡拉 OK 哼唱跑酷**（Melody Miles） |
| 平台 | 静态 Web（HTML + ES Module），浏览器即开，无安装 |
| 单局时长 | 约 15–40 分钟（可分段「继续旅程」） |
| 美术气质 | Pastel 低多边形 · 16:9 横版统一舞台 · 汤圆人主角 |

核心体验一句话：**用人生选择写剧情，用哼唱表现改旁白，最后用一封信和一段独舞收束这一季。**

---

## 3. 目标用户

### 核心人群 · 喜欢从唱歌中恢复能量的人

**这是本作最想服务的人。** 他们不一定专业，但会在备考前、加班后、情绪顶不住时，打开音乐哼两句——唱歌是**充电**，不是表演。他们也希望**迅速得到世界的回应**，却**不需要被讲道理**：哼一声角色就跑、评级立刻改写旁白，世界有反应，但不 preach、不评判。

Melody Miles 把「哼唱 → 跑 → 评级 → 旁白变化」做成低延迟闭环：不卡关、不判胜负，让声音**被看见**，而不是**被说教**——与全作「被看见而非被评判」的设计一致。

典型场景：外放网易云跟唱、对着麦克风哼两句回血、唱完立刻看旁白变化，最后在结局信里写给自己。

### Persona A · 小歌，19 岁，有向往未来的现实主义小朋友 · 橙光游戏爱好者

从小镇或县城来，对未来有具体想象（考哪、去哪个城），也懂现实里的压力。玩过橙光，熟悉选项分支、多结局、写信收束——想要**像自己**的故事，而不是架空爽文或说教励志。创角填童年地/高考地有代入感；剧情厚度接近视觉小说；音乐关可选、低分也能继续。

### Persona B · 小研，23 岁，正在考研的同学

刷题间隙需要短、轻、能断点续玩的浏览器体验。高三备考线 + `exam` 生长性模板直接对口；「唱歌壮胆」节点把哼唱和考后旁白绑在一起——哼唱立刻有回应，同一选择唱稳了和唱砸了文本会不一样，像复盘而非评判或讲道理。

### Persona C · 阿宁，26 岁，河南小镇 → 深圳打工（延伸）

大专后就业，性格「开朗 + 务实」。午休 15–40 分钟玩一程；面试节点可选哼唱壮胆；结局信按性格、家庭、城市与关键选择生成，可写给自己收束这一季。

---

## 4. 核心玩法

### 主流程

```
封面 cover.html
  → 创角 create.html（童年地 / 高考地 / 性格多选 / 原生家庭）
  → 主线 play.html（高三 → 广/深/京 → 大学与社交支线）
  → [可选] 音乐关 music-level.html（Melody Miles 哼唱跑酷）
  → 结局 letter.html（四段式书信 + 嵌入独舞；可跳转 dance-ending.html 全屏）
```

1. **创角**：自由文本填地名，性格多选至多 3 项（区分主/次），原生家庭单选；写入 `localStorage`（`profile.js` / `save-system.js`）。
2. **剧情**：加厚脚本 + 模板填充（`story-data.js` / `story-generator.js`）；选项写入 `flags`，NPC 回应读「主性格 + 家庭 + 城市」。
3. **Melody Miles**：16:9 俯视第三人称，角色沿彩虹跑道向粉彩城延伸（`music-level-scene.js` + Three.js）；麦克风 Web Audio 自相关音高 + 响度 onset（`karaoke-analyzer.js` / `karaoke-scoring.js`），合成 S/A/B/C/D 等级。
4. **评分分支**：任意等级均可继续主线；等级写入 `profile.music`，经 `score-story.js` 改写考后/关键节点旁白与部分 flag 微加成。
5. **结局信 + 独舞**：`letter.js` 按性格、家庭、城市、关键选择与音乐表现生成书信；`letter-dance.js` 用 CC0 精灵图序列播放与舞种绑定的独舞（笨拙 → 熟练三阶段）。

### 创新点

| 创新 | 实现 |
|------|------|
| **生长性输入生成关卡** | `life-node-parser.js` 解析玩家生活文本关键词（考试/面试/恋爱/旅行/支教等），映射场景色板、道具与歌曲 slot；`scene-config-generator.js` 产出关卡配置，为后续 LLM / 用户 UGC 预留 Harness |
| **哼唱驱动跑酷** | 音量驱动前进速度，静音则停；自备音乐跟唱，零版权风险 |
| **双因子剧情** | 因子 A：剧情选项 → `flags`；因子 B：音乐评级 → `profile.music`；在脚本层合并，使「同一选择 + 不同唱感」产生不同文本 |

无 Game Over，无必须达成的分数门槛——设计意图是**被看见**，而非**被评判**。

---

## 5. 技术栈

| 层 | 选型 | 关键文件 |
|----|------|----------|
| 运行时 | Vanilla JS · ES Module · 无强制构建链 | `js/*.js` · 各 `*.html` |
| 3D 音乐关 | Three.js（CDN） | `music-level-scene.js` · `character-3d.js` |
| 角色/道具 | Tripo 生成 GLB + 程序化 chibi fallback | `prop-loader.js` · `assets/models/` |
| 音频 | Web Audio API · 本地麦克风分析 | `karaoke-analyzer.js` · `karaoke-scoring.js` |
| 2D 美术 | Cursor GenerateImage + SVG 框体 | `assets/generated/` · `.cursor/skills/town-girl-cozy-asset-gen/` |
| 结局动画 | Ansimuz CC0 精灵图 + Canvas 裁帧 | `dance-sprite-renderer.js` · `assets/dance/` |
| 存档 | `localStorage` | `profile.js` · `save-system.js` |
| 叙事引擎 | 脚本章节 + flag 条件 + 双因子合并 | `story-data.js` · `score-story.js` · `condition-evaluator.js` |
| 本地演示 | `python3 -m http.server 5180` | 模块加载需 http/https，勿用 `file://` |

**设计约束**：静态托管友好；音频不上传；Tripo / 生图资产有 fallback，演示环境缺 GLB 或 PNG 仍可跑通流程。

---

## 6. 团队

**单人开发**（独立创作者）。

当前仓库 Git 尚无提交记录；项目由 workspace 持有者独立完成策划、叙事脚本、前端实现与美术管线（Tripo + Cursor 生图 + CC0 舞蹈精灵）。协作接口以文档与 `templates/*.json` 模板形式预留，便于后续接入剧情或关卡合作者。

---

## 7. 后续发展

1. **LLM 剧情生长**：在 `life-node-parser.js` 上接入大模型，把玩家生活输入扩展为可玩章节。
2. **Harness 模板**：完善 `templates/` 与 `user-content/` 导入，支持社区贡献节点。
3. **移动端**：Capacitor 打包 + 麦克风适配。
4. **itch.io 发布**：静态页 + 演示 GIF，强调自备音乐、本地分析、无账号。

---

## 8. 玩法说明（评审 / 玩家向）

### 流程

| 步骤 | 页面 | 操作 |
|------|------|------|
| 1 | `cover.html` | 开始新游戏 / 继续旅程 |
| 2 | `create.html` | 填昵称、童年地、高考地；选性格（≤3）与原生家庭 |
| 3 | `play.html` | 点击对话与选项推进；遇「唱歌壮胆」可进音乐关 |
| 4 | `music-level.html` | 允许麦克风 → 外放音乐跟唱 → 点「结束演唱」看评级 |
| 5 | `letter.html` | 阅读结局信，观看独舞；可「回城里继续」或「开新人生季」 |

### 音乐关要点

- **麦克风**：对着麦克风哼唱或唱歌，角色向前跑；静音则停住。
- **空格 fallback**：无麦克风或权限被拒时，**按住空格**也能驱动前进（`music-level.js` 键盘模式）；也可点「先体验一下」跳过实唱。
- **自备音乐**：游戏内不播放版权伴奏；另开 QQ 音乐 / 网易云跟唱即可。
- **隐私**：分析在本地完成，不上传原始录音。

开发枢纽（非玩家入口）：`http://127.0.0.1:5180/hub.html`

---

## 9. 二次开发指南

### 可复用资源

- **Ansimuz CC0 舞蹈精灵**（`assets/dance/official/`）— 结局独舞
- **Three.js CDN** — Melody Miles 3D 场景
- **Tripo GLB** — 跑酷角色与道具
- 剧情模板：`templates/exam.json` · `templates/interview.json`

扩展入口：`story-data.js` 增章节；`life-node-parser.js` 增 `NODE_TEMPLATES`；`score-story.js` 增 grade 旁白。美术规范见 `.cursor/skills/town-girl-cozy-asset-gen/`。

---

## 10. 检查清单

- [ ] GitHub 仓库 Topic：**`shenicest-fission`**
- [ ] 全流程：cover → create → play → music-level → letter 可跑通
- [ ] 音乐关：麦克风可用；**空格 fallback** 可演示
- [ ] 结局信与创角输入可对应验证
- [ ] localhost 访问，非 `file://`；录屏见 [SUBMISSION.md](./SUBMISSION.md)
- [ ] 无内购、不上传麦克风原始数据；外置音乐玩家自备

---

*文档版本：SheNicest 2026 提交 · Town Girl Game demo*
