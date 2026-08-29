---
name: town-girl-story-branch
description: >-
  Writes multi-tone story beats for Town Girl Game: bitter / sweet / thrill versions
  of a chapter, plus flag wiring. Use when user asks for thicker narrative,
  考研/恋爱分支文案, S/A/B/C singing aftermath, or town-girl-story-branch.
---

# Town Girl Game · 剧情分支加厚 Skill

## 何时用

用户要：**加厚某一章**、考研/恋爱多面、唱完后四档文案、心酸/甜蜜/激动并置。

## 强制配比

每一交付物至少包含：

1. **心酸**一句（具体物：饭卡、已读、排名、房租）  
2. **甜蜜**一句（具体物：伞、豆浆、耳机）  
3. **激动或释然**一句（出分、牵手、offer、哭完再站）  
4. **flag 名**与下一章 `next`

禁忌：鸡汤口号、贬低平凡、扁平反派家庭。

## 输出格式

写到 `docs/scripts/level-XX-*.md` 或直接给可粘贴进 `js/story-data.js` 的片段：

```
【章】kaoyan_prep
【心酸】…
【甜蜜】…
【激动】…
【选项】
- label → flag + next
```

恋爱章按五拍：meet / sweet / crack / peak|pause / 信余波。
