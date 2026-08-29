# 陪伴型生长架构 · 人生模拟器平台

> **定位**：Town Girl Game = **长期陪伴 · 自备音乐 · 卡拉OK 解压** + **可生长 UGC 平台**  
> 剧情是「第一季人生」；之后是 **日常循环 + 用户导入内容无限扩展**。

---

## 三层架构

```
┌─────────────────────────────────────────────┐
│  Layer 3 · UGC / 官方扩展包                  │
│  songs / events / dances / characters        │
│  user-content/ · official-content/         │
├─────────────────────────────────────────────┤
│  Layer 2 · 官方季节包（定期发布）             │
│  official-content/spring-daily/ …           │
├─────────────────────────────────────────────┤
│  Layer 1 · 核心引擎（harness）               │
│  content-loader · condition-evaluator        │
│  beat-engine · daily-loop · achievements     │
│  karaoke-scoring · dance-renderer · profile  │
└─────────────────────────────────────────────┘
```

---

## 双层档案（永久 + 季节）

| 永久层 | 季节层 |
|--------|--------|
| songs.unlocked / custom / history | chapter / flags |
| life.season / streak / daily | 当季 music |
| imports.* / growth.achievements | 可开新季，不删歌单 |

---

## 用户循环（能玩很久）

```
每日 2–5 分钟
  home.html → 今日运势 / 推荐歌 / 日常事件
  → songs → music-level（自备音乐 + 麦克风评分）
  → history 永久记录

每周
  周末小结：本周开嗓次数 / 均分 / 新解锁

季终
  letter（信 + 动态群舞）→ 回城里（不删档）

UGC
  import-song.html 表单 · JSON 包 · 示例包 · official 自动扫描
```

---

## 四种内容包

| 类型 | 入口 | 引擎 |
|------|------|------|
| 歌曲 | import-song / JSON | ContentLoader → song-registry |
| 事件 | JSON events[] | daily-loop pickDailyEvent |
| 角色 | JSON characters[] | dance-renderer resolveDanceFriends |
| 舞蹈 | JSON dances[] | imports.dances（V2 接 sprite） |

Schema：`docs/content-pack-schema.json`  
模板：`user-content/templates/`

---

## 核心模块

| 文件 | 作用 |
|------|------|
| `js/content-loader.js` | ContentLoader · 校验 / 合并 / 扫 official |
| `js/condition-evaluator.js` | 解锁 / 群舞 / 事件条件 |
| `js/beat-engine.js` | 唱后 / 回城 beat · 去重 beatsSeen |
| `js/daily-loop.js` | 每日签到 / 推荐歌 / 周末总结 |
| `js/achievements.js` | 里程碑成就 |
| `js/growth-engine.js` | 演唱记录 / 解锁 / 季终 |
| `js/dance-renderer.js` | 独舞→群舞 · 最多 7 友 + 导入角色 |

---

## 群舞动态生长

`resolveDanceFriends(profile)` = 主线 flag 朋友 + `imports.characters` 满足 `joinDanceCondition`  
玩越久、导入越多、关系越深 → 结局群舞人数越多（最多 8 位含主角）。

---

## 路线图

- [x] MVP：home / songs / history / import / 季终不删档
- [x] V1：四类包 / ContentLoader / daily / beat 弹窗 / 成就
- [ ] V2：dance pack 接 Spine/Rive sprite · Agent CLI 生成 pack
- [ ] V3：Capacitor + 云同步
