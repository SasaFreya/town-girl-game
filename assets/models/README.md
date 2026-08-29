# Tripo 3D 模型目录

由 `scripts/tripo_pipeline.py` 生成（密钥在 `.env.local`，勿提交）。

**Cursor MCP**：已配置 Tripo3D MCP（见 [docs/tripo-mcp.md](../../docs/tripo-mcp.md)），与 pipeline 共用 `.env.local` 中的 `TRIPO_API_KEY`。配置后需重启 Cursor。

## 工作流（2D 拆分 → 单物件 3D → 拼进场景）

1. **2D 参考图**：`assets/generated/props/tripo/{name}.png`（白底单体；可 GenerateImage 或从 `ui2d/` 复制）
2. **图生 3D**：`python3 scripts/tripo_pipeline.py props`（批量 image-to-model，`smart_low_poly`，face_limit≈4000）
3. **输出 GLB**：`assets/models/props/{name}.glb`
4. **场景拼接**：`js/music-level-scene.js` 加载 GLB；缺失时保留程序化占位

## 角色

| 文件 | 用途 |
|------|------|
| `girl_base.glb` | 主角基础 mesh |
| `girl_base_rigged.glb` | 绑骨后 |
| `girl_walk.glb` | 音乐关跑步 |
| `girl_idle.glb` | 剧情待机 |
| `girl_sing.glb` | 演唱动作 |

## 音乐关道具（`props/`）

| GLB | 2D 参考 | 场景用途 |
|-----|---------|----------|
| `props/prop_path_block.glb` | `generated/props/tripo/prop_path_block.png` | 彩虹跑道 InstancedMesh |
| `props/fx_note_orb.glb` | `generated/props/tripo/fx_note_orb.png` | 音符光球（预留） |
| `props/prop_donut_building.glb` | `generated/props/tripo/prop_donut_building.png` | 天际线甜甜圈楼 |
| `props/prop_tree_round.glb` | `generated/props/tripo/prop_tree_round.png` | 路边圆树克隆 |

## 房间道具（待生成，额度允许时）

| 计划 GLB | 说明 |
|----------|------|
| `prop_computer.glb` | 电脑 |
| `prop_notebook.glb` | 笔记本 |
| `prop_radio.glb` | 收音机 |
| `prop_guitar.glb` | 吉他 |

## 命令

```bash
# 查余额
python3 scripts/tripo_pipeline.py balance

# 仅批量道具（推荐，约 20–40 credits/个）
python3 scripts/tripo_pipeline.py props

# 指定参考图目录 / 强制重跑
python3 scripts/tripo_pipeline.py props --folder assets/generated/props/tripo --force

# 主角全流程
python3 scripts/tripo_pipeline.py girl rig anim
```

生成记录见 `tripo-manifest.json`。
