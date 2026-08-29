# Tripo3D MCP（Cursor 集成）

在 Cursor 中通过 MCP 调用 Tripo REST API，与 `scripts/tripo_pipeline.py` 共用同一套密钥。

## 可用方案对比

| 方案 | 来源 | 适用场景 |
|------|------|----------|
| **tripo3d（已配置）** | [lxy2109/tripo-mcp](https://github.com/lxy2109/tripo-mcp) | 文本/图片/多视图转 3D、绑骨、动画、格式转换、余额查询；**无需 Blender** |
| tripo-mcp（官方） | [VAST-AI-Research/tripo-mcp](https://github.com/VAST-AI-Research/tripo-mcp) | Alpha，依赖 Blender + Tripo Blender 插件，适合在 Blender 内生成并导入 |

本项目选用社区 REST API 封装（`lxy2109`），与现有 `tripo_pipeline.py` 工作流一致。

## 安装（一次性）

```bash
# 1. 克隆到用户目录
git clone https://github.com/lxy2109/tripo-mcp.git ~/.local/tripo-mcp-api

# 2. 创建虚拟环境并安装依赖（需 mcp<2）
python3 -m venv ~/.local/tripo-mcp-api/.venv
~/.local/tripo-mcp-api/.venv/bin/pip install -r ~/.local/tripo-mcp-api/requirements.txt
~/.local/tripo-mcp-api/.venv/bin/pip install 'mcp[cli]<2'

# 3. 确保项目根目录 .env.local 中有 TRIPO_API_KEY（勿提交 git）
# TRIPO_API_KEY=你的密钥
```

## Cursor 配置

配置文件：`~/.cursor/mcp.json`（用户级，不在 git 中）

```json
{
  "mcpServers": {
    "tripo3d": {
      "command": "/Users/jingwen/Projects/town-girl-game/scripts/run-tripo-mcp.sh"
    }
  }
}
```

启动脚本 `scripts/run-tripo-mcp.sh` 会从项目 `.env.local` 读取 `TRIPO_API_KEY`，**无需在 mcp.json 中重复写入密钥**。

### 启用步骤

1. 完成上述安装
2. 确认 `~/.cursor/mcp.json` 已包含 `tripo3d` 条目
3. **重启 Cursor** 或打开 Settings → MCP → 刷新服务器列表
4. 看到 `tripo3d` 绿点即表示连接成功

## 可用工具（15 个）

- `tripo3d_text_to_model` — 文本转 3D
- `tripo3d_image_to_model` — 图片转 3D
- `tripo3d_multiview_to_model` — 多视图转 3D
- `tripo3d_texture_model` — 模型贴图
- `tripo3d_refine_model` — 模型精修
- `tripo3d_animate_prerigcheck` — 动画预检查
- `tripo3d_animate_rig` — 骨骼绑定
- `tripo3d_animate_retarget` — 动画重定向
- `tripo3d_stylize_model` — 风格化
- `tripo3d_convert_model` — 格式转换
- `tripo3d_get_task_status` — 查询任务状态
- `tripo3d_upload_image` — 上传图片
- `tripo3d_get_balance` — 查询 API 余额

## 使用示例（在 Cursor 对话中）

- 「查询 Tripo API 余额」
- 「用文本生成一个 cozy 风格的小镇女孩 3D 模型，面数限制 8000」
- 「查询任务 ID xxx 的处理进度」
- 「把这个模型转换为 GLB 格式」

生成结果 URL 可配合 `scripts/tripo_pipeline.py` 下载到 `assets/models/`。

## 与 pipeline 脚本的关系

| 方式 | 入口 | 输出 |
|------|------|------|
| MCP | Cursor 对话自然语言 | API 返回 task_id / model_url |
| Pipeline | `python3 scripts/tripo_pipeline.py girl rig anim props` | 自动下载到 `assets/models/` |

两者共用 `.env.local` 中的 `TRIPO_API_KEY`。

## 故障排查

| 现象 | 处理 |
|------|------|
| MCP 红叉 / client closed | 手动运行 `scripts/run-tripo-mcp.sh`，查看 stderr |
| `TRIPO_API_KEY 未设置` | 检查项目根 `.env.local` |
| `No module named mcp.server.fastmcp` | 执行 `pip install 'mcp[cli]<2'`（mcp 2.x 不兼容） |
| 工具列表为空 | 重启 Cursor 后刷新 MCP |

## 参考

- [Tripo3D 官方 API 文档](https://platform.tripo3d.ai/docs)
- [lxy2109/tripo-mcp](https://github.com/lxy2109/tripo-mcp)
- [VAST-AI-Research/tripo-mcp（官方 Blender 版）](https://github.com/VAST-AI-Research/tripo-mcp)
