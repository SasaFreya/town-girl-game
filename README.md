# 城漂

封面开局 → 出身/性格/家庭 → 高三备考 → 广州/深圳/北京 → 大学与社交支线 → **一封信**。

## SheNicest 2026 黑客松（提交）

| 项 | 说明 |
|----|------|
| 赛道 Topic | 仓库需添加 GitHub topic：**`shenicest-fission`**（全小写、连字符，拼写须完全一致） |
| 项目文档 | [docs/PROJECT_DOC.md](docs/PROJECT_DOC.md) — SheNicest 完整项目说明（背景→检查清单） |
| 提交要点 | [docs/SUBMISSION.md](docs/SUBMISSION.md) — 表单摘要、运行、录屏分镜 |
| 玩法文字版 | [docs/GAMEPLAY.md](docs/GAMEPLAY.md) — 评审用规则说明 |
| 可运行 Demo | 静态页 + 本地 HTTP（见下方） |

### 仓库 URL

当前本地 Git **尚未配置 `remote`**（`git remote -v` 为空）。请先创建 GitHub 仓库并关联，例如：

```bash
cd ~/Projects/town-girl-game
git remote add origin https://github.com/<你的用户名>/town-girl-game.git
git push -u origin main   # 或 master，按你本地默认分支
```

推送后仓库地址形如：`https://github.com/<你的用户名>/town-girl-game`

### 设置 GitHub Topic

已登录 `gh` 时，在推送完成后执行（将 `OWNER/REPO` 换成你的仓库）：

```bash
gh repo edit OWNER/REPO --add-topic shenicest-fission
```

或在 GitHub 网页：**Repository → About → Topics** 中添加 `shenicest-fission`。

验证：

```bash
gh repo view OWNER/REPO --json url,repositoryTopics
```

## 玩家怎么开

```bash
cd ~/Projects/town-girl-game
python3 -m http.server 5180
```

打开 **http://127.0.0.1:5180/cover.html**

1. 开始游戏  
2. 填写童年地、高考地；选性格（多面最多3）与原生家庭  
3. 进入高三剧情；可选音乐关卡壮胆  
4. 选择城市（广/深/京）→ 社团/三下乡/实习/恋爱/团建/秋招…  
5. 结局生成一封信  

## 文档

- [docs/PROJECT_DOC.md](docs/PROJECT_DOC.md) / [docs/SUBMISSION.md](docs/SUBMISSION.md) / [docs/GAMEPLAY.md](docs/GAMEPLAY.md) — 项目文档、提交与玩法  
- `docs/人生流程与角色系统.md` — 主流程与多面角色  
- `docs/剧情叙事风格.md` / `docs/音乐关卡内部规范.md` / `docs/美术风格圣经.md`  
- `.cursor/skills/town-girl-cozy-asset-gen/` — 生图 Skill  

开发枢纽：`hub.html`
