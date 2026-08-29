---
name: town-girl-art-pairing
description: >-
  Mandatory gate before any art, asset, UI frame, or Tripo change in Town Girl Game.
  Points to the single source of truth for page-to-asset pairing, layer rules,
  and acceptance checklist. Use when modifying scenes, characters, music-level
  visuals, ui-frames, or generated assets.
---

# Town Girl Game · 美术配图门禁 Skill

## 规则

**改任何美术相关文件前，必须先完整阅读**：

[`docs/美术与配图规范.md`](../../docs/美术与配图规范.md)

无需重复记忆全文——但该文档是 **唯一权威配对表**，优先级高于其他分散文档。

## 快速检查（30 秒）

1. 目标属于哪一层？→ **2D 背景 / 3D GLB / 2D UI 框**（禁止混层）
2. 查 §B：页面 → 背景文件名 → 角色 → 框体 → UI 皮肤
3. 音乐关？→ 只允许 Three.js canvas，禁止叠 2D 场景 PNG
4. 新资产？→ 走 §F 验收清单 + 更新 `story-visuals.js` / `README.md`

## 常触文件

| 改动类型 | 必读章节 | 常改文件 |
|----------|----------|----------|
| 新场景图 | §B + §E | `assets/generated/scenes/`, `js/story-visuals.js` |
| 立绘 | §B + §D | `assets/generated/character/` |
| UI 框 | §D.4 | `assets/generated/ui2d/`, `css/ui-frames.css` |
| 音乐关 3D | §C | `js/music-level-scene.js`, `assets/models/` |
| 页面皮肤 | §D.1 | 页面 HTML 的 `cozy-page` / CSS 引用 |

## 生图操作

具体提示词与工作流 → [town-girl-cozy-asset-gen](../town-girl-cozy-asset-gen/SKILL.md)

## 用户触发示例

- 「加一张面试场景」→ 先读规范 §B.3 待接入表，再生成
- 「音乐关换背景」→ 规范 §C：禁止 2D 背景，只能改 3D/GLB
- 「封面看起来不对」→ 查 §B.1 配对是否偏离
