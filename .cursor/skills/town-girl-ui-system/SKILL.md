---
name: town-girl-ui-system
description: >-
  Enforces Town Girl Game interaction and visual rules when fixing UI alignment,
  button feedback, 3D room click/E-key interact, music-level HUD, karaoke flow,
  or brand colors (coral/mint/cream). Use with docs/交互与视觉参考.md and css/design-tokens.css.
---

# Town Girl Game · UI / 交互系统 Skill

## 何时用

用户要：**对齐 UI、修按钮手感、3D 房间交互、音乐关 HUD、卡拉OK 流程、去 AI 模板感**。

## 必读（按顺序）

1. `docs/交互与视觉参考.md` — 行动清单 + 开源对照
2. `css/design-tokens.css` — 色板 / 8pt / 字号
3. `css/ui-frames.css` — 2D SVG 框体
4. 页面专用：`css/music-level.css`（HUD Grid）· `css/visual-system.css`（按钮）

## 硬规则

### 视觉

- 色：只用 `--color-coral` / `--color-mint` / `--color-bg-cream` / `--color-text-*`
- 间距：只用 `--space-1`…`--space-6`（8pt 网格）
- 对话框 / 面板：优先 SVG 框体（`ui-frames.css`），禁止裸 `box-shadow` 白卡叠满屏
- 玩家页：奶油底 `.cozy-page`；开发 hub 可深色
- 2D 背景 + 3D/抠图角色 + 2D 框 UI — 三层勿混

### 交互

- 按钮：`hover` 边框/位移 + `active scale(0.97)` + `:focus-visible` outline
- 3D：`Raycaster` 只扫 `interactables[]`；hover emissive + cursor；click / `KeyE` 共用 handler
- 音乐关 HUD：CSS Grid 三区（nav / 左音高 / bottom metrics）；prep 时藏 top+metrics
- 卡拉OK：prep → live ≥12s → result；低分不卡关
- 唱段：缩小或隐藏对话气泡

## 改完必查

```
□ 无硬编码 #333 / 13px 等野值
□ 可点元素三态齐全
□ SVG 框体页面未叠 glass-dark 卡片
□ music-level 未回退 absolute 乱飘
□ scene 3D 层 pointer-events 正确
```

## 输出

- CSS 改动限 `design-tokens` / `visual-system` / 页专用 CSS
- JS 交互改动注明文件（如 `scene-demo.js` / `music-level.js`）
- 若新增 3D 交互，附 interactables 列表与 onInteract 映射表
