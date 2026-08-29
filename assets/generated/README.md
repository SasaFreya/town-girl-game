# 已生成资产索引

> **配对权威**：[`docs/美术与配图规范.md`](../docs/美术与配图规范.md) §B — 改资产前先查该表。  
> **用户反馈参考图**：[`../refs/user-feedback/`](../refs/user-feedback/) — 会话截图与期望对齐材料（2026-08-30）

由 Skill `town-girl-cozy-asset-gen` 产出。给 Tripo：优先用 **T-pose / 多面 sheet / 单物体白底图**。

**品牌色**：coral `#F4A698` · mint `#A8D5BA` · cream `#FDF8F0` · 叙事文字 `#2D2D2D`

**剧情场景统一后缀**（2026-08-30 · GenerateImage · 空镜无人物）：
```
Pastel cozy healing visual novel background, clear dreamy aesthetic, soft painterly 2D,
coral #F4A698 mint #A8D5BA cream #FDF8F0 palette, no characters in scene,
no text no watermark, 16:9 widescreen full bleed
```
画幅：**1920×1080**（自 1536×1024 居中裁切 16:9 后放大）

## UI 框体 `ui2d/`

| 文件 | 用途 |
|------|------|
| `frame-dialog.svg` | **VN 对话框** · 奶油纸 + 珊瑚描边 + 气泡尾巴 |
| `frame-panel.svg` | **面板/卡片** · home / songs / 陪伴页 |
| `frame-paper.svg` | **信纸** · letter 页正文 |
| `frame-button-primary.svg` | 主按钮装饰参考 |
| `frame-tag.svg` | 标签装饰参考 |
| `bg-music-road-pastel.png` | 音乐关 Melody Miles 2D 背景参考 |
| `path-block-pink.png` | 跑道色块 · 粉 |
| `path-block-green.png` | 跑道色块 · 绿 |
| `path-block-blue.png` | 跑道色块 · 蓝 |

样式接入：`css/ui-frames.css?v=3`（优先于 `visual-system.css` 深色卡片）

## 角色 `character/`

| 文件 | 用途 |
|------|------|
| `char-girl-vn-cutout.svg` | **剧情立绘（游戏内显示）· 透明底矢量** |
| `girl-tpose-front.png` | **Tripo 文生 3D 参考**（白底可接受，不进游戏 UI） |
| `girl-turnaround-sheet.png` | Tripo 多面参考（待生成） |

## 场景 `scenes/`（`?v=8` 缓存 · 2026-08-30 统一 2D 治愈风重生成）

| 文件 | 场景 ID | 用途 |
|------|---------|------|
| `scene-cover-title.png` | cover_title | **游戏内封面** · AI 粉彩城景 · 叠加标题面板 + 立绘 · 1920×1080 · 2026-08-30 |
| `scene-cover-github.png` | — | **仓库 / 社交封面** · 用户定稿茶壶小屋 · 标题与 CTA 已烘焙 · 1024×682 |
| `scene-childhood-home.png` | childhood_home | **创角** · 童年院落 |
| `scene-hometown-hills.png` | hometown_hills | 乡镇山树 |
| `scene-prep-desk.png` | prep_desk / hometown_night | 高三夜读 |
| `scene-campus-path.png` | campus_path | 大学校园 |
| `scene-library-quiet.png` | library_quiet | 图书馆 |
| `scene-dorm-night.png` | dorm_night | 宿舍夜 |
| `scene-cafe-warm.png` | cafe_warm | 咖啡馆 · home 默认 |
| `scene-hotel-lounge.png` | hotel_lounge | 酒店/团建 |
| `scene-office-mirror.png` | office_mirror | 实习/面试办公室 |
| `scene-guangzhou-evening.png` | guangzhou | 广州 |
| `scene-shenzhen-twilight.png` | shenzhen | 深圳 |
| `scene-beijing-winter.png` | beijing_winter | 北京冬 |
| `scene-interview-mirror.png` | interview_mirror | 实习/秋招面试 |

## 3D 模型 `models/`（Tripo · 可选）

| 文件 | 用途 |
|------|------|
| `girl_base.glb` / `girl_base_rigged.glb` | 主角（待下载） |
| `prop_path_block.glb` 等 | 音乐关道具（待下载） |

无 GLB 时：`character-3d.js` 程序化 Pastel 汤圆人 · `music-level-scene.js` 程序化彩虹跑道

## 剧情绑定

- `js/story-visuals.js` → 场景库 + `?v=8`（14/14 剧情场景 PNG · 16:9 1920×1080 · 无人物空镜）
- `js/story-data.js` → 每句 `scene` 键

## 页面 → 场景 / 框体

| 页面 | 默认场景 | UI 框体 |
|------|----------|---------|
| cover.html | cover_title | panel + 立绘 + 打字机标题 |
| create.html | childhood_home | panel |
| play.html | 按台词/章节 | dialog |
| home.html | cafe_warm | panel |
| songs.html | — | panel + song-card |
| letter.html | 所选城市 | paper + panel |
| music-level | 3D Melody Miles | ml-prep 明亮 HUD |

## 再生成

对话里说：「按 town-girl-cozy-asset-gen skill 生成 …」
