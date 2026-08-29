---
name: town-girl-cozy-asset-gen
description: >-
  Deconstructs and regenerates Town Girl Game cozy Pastel / Low Poly narrative
  scenes, music-level prop turnaround sheets, and multi-view protagonist sheets
  for Tripo. Use when the user asks to generate scene art, prop breakdowns,
  character turnarounds, Tripo reference sheets, or to apply the project's
  reference-image style (Humblets, Dog Walk, Find Your Words, HER FIRSTS,
  Melody Miles form).
---

# Town Girl Game · 治愈 Low Poly 资产生图 Skill

## 何时使用

用户要求：**拆解参考图风格、生成新场景、关卡物体拆解图、主角多面图（给 Tripo）**。

## 强制前置（先读配对表）

**任何生图 / 建模前必须先读**：[`docs/美术与配图规范.md`](../../docs/美术与配图规范.md)

- 确认目标层：2D 背景 / 3D GLB / 2D UI 框
- 查 §B 配图配对表，确认文件名、页面、mood、框体类型
- 合并资产前走 §F 验收清单

## 风格 DNA（必须遵守）

从项目参考图（`assets/refs/narrative/`、`assets/refs/music-level/`）提炼：

### A. 共同视觉

| 维度 | 规则 |
|------|------|
| 几何 | **圆润 Low Poly**：球/胶囊/软边方块，禁止尖利硬边写实 |
| 比例 | **小角色大世界**；角色画面占比常 &lt; 15% |
| 角色 | **汤圆人**：大头、几乎无脖、短肢、豆豆眼；常背 **亮色小背包** |
| 色彩 | **Pastel + 有灰度**：薄荷 `#A8D5BA`、裸粉 `#F5D5CB`、雾蓝 `#B8D4E3`、奶茶棕 `#D4C4B0`、奶油白 `#FDF8F0`；雪地可加婴儿蓝阴影 |
| 光影 | 柔和散射；可有 **淡雾 / bloom**；雪地用 **冷蓝长影**；黄金时刻用暖侧光 |
| 禁止 | 高饱和霓虹占满过场；写实毛孔；血腥战斗 UI；密密麻麻系统图标 |

### B. 分层（勿混用）

| 层 | 参考 | 生图 / 实现 |
|----|------|------------|
| 剧情/过场场景 | Humblets 茶壶屋、Dog Walk 雪地 | **2D PNG 全幅背景** |
| 音乐关卡内部 | Melody Miles 气质 | **2D Canvas 跑道/城景** + **3D 背影角色** |
| 人物（全局） | 汤圆人 | **3D**（`character-3d.js` / Tripo GLB）；剧情页叠在 2D 背景上 |
| 对话框/面板/信纸 | — | **2D SVG 框体**（`assets/generated/ui2d/frame-*.svg`） |
| 物体拆解 | — | **仅 Tripo 参考**可白底；**进游戏禁止白底** |

## 工作流

### 0. 准备

1. 读 **`docs/美术与配图规范.md`**（配对表 + 验收清单）→ `docs/美术风格圣经.md` → `docs/剧情叙事风格.md` → `docs/音乐关卡内部规范.md`。
2. 查下方 **配图配对速查**，确认目标页面与文件名。
3. 选 1–2 张最贴题的参考图路径，生成时传入 `reference_image_paths`。
4. 输出保存到项目：
   - 场景 → `assets/generated/scenes/`（16:9 全幅 PNG）
   - 物体拆解 → `assets/generated/props/` 或 `props/tripo/`（白底仅建模用）
   - 角色多面 → `assets/generated/character/`
   - UI 框 → `assets/generated/ui2d/frame-*.svg`
5. 用 Cursor `GenerateImage`（用户明确要求生图时）。生成后若文件不在项目目录，复制进去并更新 `assets/generated/README.md` 与 `js/story-visuals.js`（若新 scene 键）。

### 1. 生成新场景图

**比例**：过场竖屏概念 `9:16` 或横屏气氛 `16:9`；等距小场景 `1:1`。

**提示词模板**：

```
Stylized cozy low-poly 3D game scene, soft rounded geometry, pastel colors,
small chibi traveler with round head and bright backpack facing away,
[SCENE CONTENT], soft diffuse lighting, gentle fog, miniature diorama feel,
healing indie game aesthetic like Dog Walk and Humblets,
no UI clutter, no readable text, no watermark
```

`[SCENE CONTENT]` 示例：
- snowy clearing, spiral path in snow, snowman, fluffy dog, pine trees with snow
- dirt path toward teapot-shaped cottage with warm window glow, tall pines, purple flowers
- lavender field, camper van, golden hour light shafts
- rooftop at dusk, soft pastel city skyline far away

### 2. 关卡内物体拆解图（给建模/Tripo）

每张图：**白底或浅灰棚拍 + 多角度 orthographic + 可带简单名称标签（英文短词）**。

**必出物体清单**（音乐关卡）：

| ID | 物体 |
|----|------|
| `path_block` | 半透明 Pastel 跑道色块 |
| `coin` | 金币/光点 |
| `note_orb` | 音符光球 |
| `rail` | 简易路缘/护栏 |
| `heart_cloud` | 心形云 |
| `city_donut` | 远景甜甜圈楼（降饱和） |
| `mic_prop` | 麦克风图标道具（可选） |

**提示词模板**：

```
Game asset turnaround sheet on pure white background, orthographic views,
front side top three-quarter, soft low-poly pastel [OBJECT],
rounded edges, clean studio lighting, labeled simply in English,
concept art for 3D modeling reference, no busy scene, no character
```

可一张拼多物体「prop kit sheet」，或一物一图。优先 **一物一图** 方便 Tripo 图生 3D。

### 3. 主角多面图（Tripo 专用）

**必须同一角色锁定**，多张或一张 sheet：

1. **Front** 站立正面  
2. **Side** 左侧  
3. **Back** 背面（背包清晰）  
4. **T-pose** 正面 T 姿（优先给 Tripo）  
5. 可选：¾ 角、表情 close-up（紧张/唱歌/笑）

**角色锁定描述（固定复制）**：

```
Same cute chibi girl traveler every time: round rice-ball head, almost no neck,
short stubby limbs, simple dot eyes, soft smile, pastel pink puffy coat or pastel pink dress,
bright yellow or brown small backpack, cream wide hat optional,
soft low-poly toy aesthetic, pastel colors, no sharp edges
```

**多面 sheet 提示词**：

```
Character turnaround reference sheet for 3D model, pure white background,
four views of the same chibi traveler girl: front, left side, back, T-pose,
even lighting, centered, full body, soft low-poly game character,
pastel pink coat, yellow backpack, round head, consistent proportions,
no text except tiny view labels Front Side Back T-pose, Tripo AI ready
```

**单张 T-pose（Tripo 文生/图生主图）**：

```
Full body T-pose, cute chibi traveler girl, round head, no neck, stubby limbs,
pastel pink dress, small brown backpack, facing camera, pure white background,
soft low-poly, pastel, game character asset, clean silhouette
```

生成后告诉用户：Tripo 用 **Image** 上传 T-pose/多面 sheet → Stylize soft low poly → Auto Rig Biped → Export GLB。

### 4. 质检清单

- [ ] 是否圆润 Pastel，而非蛋仔高饱和霓虹过场？  
- [ ] 角色是否汤圆比例且多面一致？  
- [ ] 拆解图是否白底、无复杂场景干扰？  
- [ ] 场景是否小角色大世界？  
- [ ] 有无多余 UI / 水印 / 乱码字？  
- [ ] 文件是否已落入 `assets/generated/...`？

## 配图配对速查（页面 → 资产）

> 完整表见 `docs/美术与配图规范.md` §B。生图前必须对号入座。

| 页面 | 背景资产 | 角色 | UI 框 | UI 皮肤 |
|------|----------|------|-------|---------|
| cover.html | scene-cover-title.png | char-girl-vn-cutout.svg | frame-panel | cozy-page |
| create.html | scene-childhood-home.png | char-girl-vn-cutout.svg | frame-panel | cozy-page |
| play.html | SCENES[line.scene] | char-girl-vn-cutout.svg | frame-dialog | 叙事深色 + 浅框 |
| home.html | scene-cafe-warm.png | char-girl-vn-cutout.svg | frame-panel | cozy-page |
| songs.html | scene-dorm-night.png | — | frame-panel + song-card | cozy-page |
| music-level.html | **3D only**（MelodyMilesScene） | girl_walk.glb | ml-prep 白卡 | ml-stage 亮场 |
| letter.html | letterScene(profile) | 独舞 3D | frame-paper + panel | cozy-page |

**禁止**：音乐关叠 2D 跑道 PNG · 白底 square 立绘进 UI · 3:2 场景当 16:9 舞台。

## 与现有文档的关系

- **配对权威（必读）**：`docs/美术与配图规范.md`
- 风格总纲：`docs/美术风格圣经.md`
- 剧情：`docs/剧情叙事风格.md`
- 关卡形态：`docs/音乐关卡内部规范.md`
- Tripo 文案：`docs/Tripo资产提示词清单.md`（本 Skill 负责 **出图**；该文档负责 **文生 3D 提示词**）
- 改美术入口 Skill：`.cursor/skills/town-girl-art-pairing/SKILL.md`

## 用户一句话触发示例

- 「按 skill 生成一张考试雪地场景」  
- 「给 path_block / coin 出拆解图」  
- 「出主角四面图给 Tripo」  
