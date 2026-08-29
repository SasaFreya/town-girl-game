# 资产优先级清单（Cursor → 2D 先用 → Tripo 后补）

## 现状

- 关卡内：**优先 2D**（`assets/generated/ui2d/`），Three.js 丑几何先退役  
- 3D：等风格稳了再 Image→3D

## P0

| 资产 | 状态 | 路径/说明 |
|------|------|-----------|
| 主角表情六面 | ✅ 已生成 | `assets/generated/character/girl-expressions-six.png` |
| Path block 粉/绿/蓝 | ✅ | `ui2d/path-block-*.png` |
| 关卡内 2D 背景 | ✅ | `ui2d/bg-music-road-pastel.png` |
| 跟跑女孩背影精灵 | ✅ | `ui2d/sprite-girl-back.png` |
| 音乐关卡形态 | ✅ 横版侧视 | `js/music-level.js` |
| 横版背景 | ✅ | `ui2d/bg-side-scroll-pastel.png` |
| 侧面跑步精灵 | ✅ | `ui2d/sprite-girl-side-run.png` |
| 面试镜子场景 | ✅ | `scenes/scene-interview-mirror.png` |
| 西装换装 | ✅ | `character/character-girl-suit.png` |
| 考试道具 Kit | ✅ | `props/props-exam-kit.png` |

## P1 关卡道具（白底单物）

考试：试卷、闹钟、铅笔、书堆  
面试：咖啡、文件夹、楼宇剪影  
约会：花瓣、礼物、圆桌  
旅行：行李箱、车票、相机  
支教：黑板、粉笔、草帽、萤火虫罐  

## P1 场景

薰衣草花田、山村小学、霓虹夜景、咖啡馆内景  

## P2 UI

对话气泡框、地图节点图标、Perfect/Good/Miss 字样  

## 命名

`character-girl-nervous.png` / `prop-exam-clock.png` / `scene-lavender-field.png`
