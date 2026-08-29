# 卡拉OK 评分模式（正式方案）

> **零版权 · 无限曲库 · 真 KTV 体验**  
> 用户自备 QQ音乐/网易云/Spotify，游戏只开麦克风做本地分析。

---

## 技术栈（可出货）

| 层 | 选型 | 理由 |
|----|------|------|
| 游戏本体 | **Vanilla HTML + ES Module**（现状） | 无构建也能跑；画风 CSS 已统一 Pastel |
| 音频分析 | **Web Audio API**（`karaoke-analyzer.js`） | 自相关音高 + 响度 onset，零第三方 |
| 评分 | **`karaoke-scoring.js`** | 四维加权 → S/A/B/C/D → 写 `profile.music` |
| 桌面/手机壳 | **Capacitor**（推荐）或 Tauri | 把 `cover.html` 打包成 iOS/Android/macOS App；麦克风权限走系统对话框 |
| 分发 | App Store / 侧载 APK / itch.io 网页版 | 同一套资源，网页版用 `localhost`/HTTPS |

**不引入** Phaser/Unity：你的叙事是 VN + 轻关卡，保持轻量才能和「一封信」一起维护。

---

## 评分维度与权重

| 维度 | 权重 | 测什么 |
|------|------|--------|
| **音准** | 30% | 有声音时的音高半音标准差（越小越稳） |
| **节奏** | 28% | 响度峰间隔的规律性（跟拍子起伏） |
| **音量** | 18% | 有效演唱时段的平均响度 |
| **稳定** | 24% | 演唱时长 × 连续出声比例（鼓励唱满 ~25s） |

**总分 → 等级**

| 等级 | 总分 | 叙事标签 |
|------|------|----------|
| S | ≥90 | 从容 |
| A | ≥80 | 尽力 |
| B | ≥70 | 真实 |
| C | ≥55 | 仍来了 |
| D | <55 | 也算唱过 |

**叙事加成**（写入 `profile.flags.mood_bonus` / `social_bonus`）：

- S/A：心态 +15~18，社交 +5~8  
- B/C/D：递减，**低分不卡关**

权重可在 `js/karaoke-scoring.js` 的 `KARAOKE_WEIGHTS` 调整。

---

## 隐私

- 不上传音频  
- 不保存录音文件  
- 只存 **数值指标** 到 `localStorage`  
- `getUserMedia` 需 **HTTPS 或 localhost**

---

## 玩法流程

```
剧情触发 → music-level.html?song=exam&return=play
    ↓
【准备】外开放歌 → 点「开始演唱」→ 开麦
    ↓
【演唱】实时四维条 + 音高条 + 波形（≥12s，≤120s）
    ↓
【停止】结算 → 回 play.html → 旁白读 grade
```

---

## 代码入口

| 文件 | 作用 |
|------|------|
| `js/karaoke-analyzer.js` | `KaraokeSession` 实时分析 |
| `js/karaoke-scoring.js` | 加权、等级、写 profile |
| `js/music-level.js` | 卡拉OK UI + Pastel 舞台 |
| `js/score-story.js` | 剧情侧 `examAftermathByGrade` 等 |

---

## 触发点（可继续加）

| slot | 剧情节点 |
|------|----------|
| `exam` | 高考前（已有） |
| `kaoyan` | 考研备考（已有） |
| `crush` | 失恋/心事（预留 copy） |
| `interview` | 面试前（预留 copy） |

---

## 本地试玩

```bash
python3 -m http.server 5180
# http://localhost:5180/music-level.html?song=exam&return=play
```

---

## 后续增强（非 MVP）

1. 戴耳机检测提示（外放过大时 UI 黄字提醒）  
2. 多段触发不同 `SLOT_COPY` 与场景图  
3. Capacitor 打包脚本 + 图标  
4. 可选：上传**用户自有** MP3 仅本地 BPM 参考（仍不扒库）
