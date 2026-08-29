# 用户内容包 · user-content/

把自创内容放在这里（本地开发时可手动导入 JSON；浏览器版通过城里主页「选择 JSON 文件」导入）。

## 四种包类型

| 类型 | 文件示例 | 说明 |
|------|----------|------|
| 歌曲包 | `songs/my-playlist.json` | 最简单，用户最愿意做 |
| 事件包 | `events/my-stories.json` | 日常/随机剧情 |
| 舞蹈包 | `dances/hiphop-pack.json` | 结局舞种扩展（V2 接 sprite） |
| 角色包 | `characters/my-friend.json` | 群舞新成员 |

也可在一个 JSON 里混合多种类型（`type: "mixed"`）。

## 歌曲包模板

见 `templates/song-pack.json`

## 事件包模板

见 `templates/event-pack.json`

## 角色包模板

见 `templates/character-pack.json`

## 场景 ID

必须使用 `js/story-visuals.js` 里 `SCENES` 的键名，例如：

- `dorm_night` · `cafe_warm` · `office_mirror`
- `library_quiet` · `campus_path` · `prep_desk`

## 快速导入

1. 复制 `templates/` 里任一 JSON
2. 改 `packId`（全局唯一）
3. 城里主页 → 选择 JSON 文件

或使用「导入歌曲」表单快速加一首。

> 此目录默认 gitignore，不会上传你的私人歌单。
