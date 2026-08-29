# 结局 · 城市舞蹈（设计 + 开源方案）

> 愿景：女生在城里选了一门舞（芭蕾/肚皮/尊巴/街舞/爵士/Hip-hop），ending 是一段 **从笨拙 → 熟练** 的独舞，然后接「一封信」。

---

## 一、动效需求拆解

| 维度 | 需求 |
|------|------|
| 舞种 | 6 选 1（玩家在大学线选择或 ending 前补选） |
| 成长弧 | 同一段约 20–40s：**Phase1 笨** → **Phase2 顺** → **Phase3 亮** |
| 场景 | 已选城市夜景/练舞室（广/深/京） |
| 风格 | 与 Pastel 汤圆人统一；**不要白底贴图** |
| 平台 | Web · 16:9 横版 · 现有 `landscape.css` |

---

## 二、开源方案对比（能直接拿来用）

### A. 推荐长期方案：**Spine 2D** + CC0 动作

| 项 | 说明 |
|----|------|
| 运行时 | [spine-ts](https://github.com/EsotericSoftware/spine-runtimes)（官方 TS，MIT 友好生态） |
| 编辑器 | Spine 编辑器（个人可试用；导出 runtimes 免费） |
| 动作来源 | **KayKit Character Animations**（CC0，含 dance/emote）[itch.io/kaykit-character-animations](https://kaylousberg.itch.io/kaykit-character-animations) |
| | **Quaternius 260 动作**（CC0）[Cinevva 浏览器重定向](https://app.cinevva.com/tools/animations) |
| 笨拙→熟练 | 同一 clip：**timeScale 0.7 + 故意丢帧/偏移** → 正常 → **1.1 + 加粒子**；或 Blender 改关键帧做 `dance_clumsy` / `dance_good` 两版 |
| 2D 化 | Blender 插件 **[Blender-Spritesheet-Renderer](https://github.com/chrishayesmu/Blender-Spritesheet-Renderer)**（MIT）或 **sprite-sheet-generator**（GPL）→ 导出 PNG 序列 + JSON |
| 播放 | **PixiJS `AnimatedSprite`**（BSD-3）或自研 Canvas 裁帧 |

**优点**：真舞蹈动作、可换肤、文件小。  
**缺点**：要一轮 Blender/Spine 管线（和 Tripo 3D 可共用同一汤圆模型）。

---

### B. 矢量交互方案：**Rive**

| 项 | 说明 |
|----|------|
| 运行时 | [@rive-app/canvas](https://github.com/rive-app/rive-wasm) **MIT** |
| 用法 | 在 Rive 编辑器里做 **State Machine**：`clumsy` → `learning` → `shine`，输入 `progress` 0→1 |
| 优点 | 文件极小、插值丝滑、适合 UI 级角色 |
| 缺点 | 需学 Rive；复杂芭蕾足尖不如 Spine 骨骼 |

适合：**尊巴 / Hip-hop 大动作**；芭蕾细腿可用简化 Q 版。

---

### C. 轻量方案（当前 MVP）：**Canvas 程序动画**

| 项 | 说明 |
|----|------|
| 实现 | `ending-dance.html` + `js/ending-dance.js` |
| 原理 | 同一套关节参数，按 `progress` 降低 `wobble`、提高 `amplitude` |
| 优点 | 零依赖、立刻可玩、验证叙事节奏 |
| 缺点 | 不是真舞蹈，仅「像那么在跳」 |

**现状**：已做 MVP，用于确认节奏与 UI；正式版换 Spine/Rive 资源即可替换渲染层。

---

### D. 不推荐 / 慎用

| 方案 | 原因 |
|------|------|
| **整仓 Phaser + Spine** | 你已是 Vanilla Canvas 架构，为 ending 换引擎过重 |
| **Lottie 舞蹈** | 难做 6 舞种 × 3 阶段分支；JSON 大、难改 |
| **Mixamo 直接商用** | 许可与风格不统一；需转 2D 且难 Pastel 化 |
| **纯 AI 视频** | 不可交互、难接评分/选舞、体积大 |

---

## 三、推荐流水线（确认后执行）

```
1. 汤圆角色（已有 2D/3D） 
      ↓
2. CC0 舞蹈 FBX（KayKit / Quaternius 里挑 6 段）
      ↓
3. Blender  retarget + 每舞种做 clumsy / good 两版（或一版 + 代码 timeScale）
      ↓
4. Spritesheet-Renderer → PNG 序列 + JSON（侧视或 3/4 视，横版）
      ↓
5. PixiJS AnimatedSprite 或 Canvas 裁帧（替换 ending-dance.js 里的 drawDancer）
      ↓
6. ending-dance.html 读 profile.danceStyle + profile.city
```

---

## 四、游戏内数据（已预留）

```js
profile.danceStyle  // ballet | belly | zumba | street | jazz | hiphop
profile.flags.chose_dance_class
```

- 大学社团线可选「去试舞蹈课」写入 `danceStyle`
- 若未选，ending 页可补选
- 舞毕 → `letter.html`

---

## 五、舞种 → 动作气质（正式资源时用）

| ID | 中文 | 笨拙感 | 熟练感 |
|----|------|--------|--------|
| ballet | 芭蕾 | 踮脚晃、手位乱 | 延伸稳、下巴抬 |
| belly | 肚皮舞 | 腰僵、节奏慢半拍 | 波浪连贯 |
| zumba | 尊巴 | 同手同脚 | 胯部弹、笑 |
| street | 街舞 | 定格摔 | 卡点脆 |
| jazz | 爵士 | 肩没打开 | 线条长、转稳 |
| hiphop | Hip-hop | 缩肩蹭步 | 弹、松弛有力 |

---

## 六、下一步（等你确认）

1. **MVP 节奏 OK？** → 打开 `ending-dance.html` 看 30s 三阶段  
2. **选 Spine 还是 Rive？** → 我建议 Spine + CC0 FBX + Blender 出 2D 序列（和 Pastel 最贴）  
3. **确认后** → 批量导出 6 舞种 × 2 质量档 sprite sheet，替换 MVP 渲染
