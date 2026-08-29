# Tripo 资产提示词清单 · 圆润 Pastel 治愈系

> 复制到 Tripo **Text** 框。建议：生成草稿 → Stylize **Low Poly / Soft** → 角色再 **Auto Rig (Biped)** → 导出 **GLB**（开启 Bottom Center Pivot）。  
> 统一后缀已写进每条；面数目标：角色 &lt; 8k，场景块 &lt; 15k。

**积分粗算（2000 预算）**：角色 1 + 表情变体 5 ≈ 200；场景 8 ≈ 200；道具 12 ≈ 300；预留迭代 500+。够用。

---

## 0. 统一后缀（每条已内含，勿重复堆砌）

```
low poly style, soft edges, pastel colors, gentle geometry,
round soft shapes, Ghibli inspired softness, game asset, white background
```

---

## 1. 角色 · 汤圆旅行者女孩

### 1.1 基础 T-Pose（风格锚点 · 先做这张）

```
A cute chibi girl, round head like a rice ball, no neck,
short stubby limbs like soft cylinders, wearing a pastel pink dress
and a small brown backpack, wide brim cream hat,
simple black dot eyes, tiny curved smile, soft round edges everywhere,
low poly style, soft edges, pastel colors, gentle geometry,
round soft shapes, Ghibli inspired softness,
game character asset, T-pose, full body, facing forward, white background
```

**导出**：`girl_base.glb` · 绑骨 · 跑/走动画各一

### 1.2 表情变体（图生 3D：用基础渲染图 + 文字改表情，或文生后挑）

| ID | 表情 | 追加描述（替换 smile 句） |
|----|------|---------------------------|
| `girl_nervous` | 紧张 | worried eyebrows, tiny sweat drop, lips pressed |
| `girl_breathe` | 深呼吸 | eyes gently closed, calm inhale expression |
| `girl_sing` | 唱歌投入 | eyes closed, mouth open singing, soft glow feeling |
| `girl_smile` | 唱完开心 | big curved smile, sparkling simple eyes |
| `girl_tear` | 感动擦泪 | tiny tear on cheek, soft sad-happy smile |
| `girl_proud` | 叉腰自信 | hands on hips, confident small smile, chin up |

文生模板：

```
Same cute chibi traveler girl as before, round rice-ball head, no neck,
pastel pink dress, brown backpack, [表情描述],
low poly style, soft edges, pastel colors, gentle geometry,
game character bust or full body, white background
```

### 1.3 服装阶段变体（同一身体换装）

| 阶段 | 提示词关键词 |
|------|----------------|
| 高中 | school uniform pastel, white shirt, soft plaid skirt, backpack |
| 毕业季 | light graduation gown simplified, soft mortarboard round |
| 面试 | simple pastel blazer, neat skirt, still chibi round |
| 旅行 | capelet, wider hat, hiking shoes chunky round |
| 支教 | soft cardigan, chalk stain tiny, warm smile |

---

## 2. NPC（每人 1 基础 + 可选 1 表情）

### 2.1 室友小雯

```
A cute chibi young woman, round head, short bob hair with subtle highlight,
glasses, casual blazer over printed tee, holding coffee cup,
confident friendly smile, no sharp edges, low poly style, soft edges,
pastel blue-gray colors, gentle geometry, game character, T-pose, white background
```

### 2.2 领导王姐

```
A cute chibi office woman about 35, round head, neat bun hair,
pastel olive cardigan, calm firm expression, soft round limbs,
low poly style, pastel colors, game character, T-pose, white background
```

### 2.3 房东张叔

```
A cute chibi middle-aged man, round head, short gray-black hair,
holding a keyring, worn jacket pastel brown, kind tired smile,
low poly style, soft edges, game character, T-pose, white background
```

### 2.4 暗恋对象阿杰（可选）

```
A cute chibi young man, round head, soft fluffy hair, pastel hoodie,
shy smile, short stubby limbs, low poly style, pastel colors,
game character, T-pose, white background
```

---

## 3. 场景环境（按人生节点）

### 3.1 童年小镇 · 土路小屋

```
A small stone cottage with wooden roof, pumpkin on roof,
dirt path leading to door, round bushes on sides, autumn trees behind,
soft warm window light, low poly style, soft edges, fairy tale feeling,
pastel warm brown and green, game environment asset, white background
```

### 3.2 考试 · 雪地 / 安静教室外

```
A snowy field with round snowmen, pine trees with snow on branches,
soft blue shadows on white snow, distant small school silhouette,
low poly style, pastel blue and white, gentle geometry,
game environment asset, white background
```

备选教室：

```
A cozy low poly classroom, round desk corners, soft daylight from windows,
chalkboard with simple chalk doodles, empty seats, pastel wood and cream,
soft edges, game environment interior, white background
```

### 3.3 面试 · 洗手间镜子角（情绪关）

```
A soft low poly office restroom corner, round mirror, pastel tiles,
warm ceiling light, plant in corner, calm lonely mood,
gentle geometry, game environment interior, white background
```

### 3.4 暗恋 · 咖啡馆 / 公园长椅

```
A pastel cafe patio with round tables, soft pink flowers,
wooden bench, warm afternoon light, low poly style, soft edges,
pastel cream and pink, game environment asset, white background
```

### 3.5 旅行 · 薰衣草花田

```
A lavender flower field with dense soft purple dots, rolling hills,
autumn colored round trees red yellow green, small waterfall mist far away,
low poly style, soft lighting, pastel purple and green,
game environment asset, white background
```

### 3.6 旅行 · 溪流风铃

```
A gentle stream through forest, pink wildflowers on banks,
wooden wind chimes hanging from a tree, distant mountains soft fog,
low poly style, pastel blue and green, Ghibli inspired softness,
game environment asset, white background
```

### 3.7 支教 · 海边营地 / 山村小学

```
A seaside campsite with wooden cabins, campfire, tents, pine trees,
ocean in distance, sunset pastel orange and blue, low poly style,
soft edges, game environment asset, white background
```

备选山村：

```
A small mountain village school, crooked blackboard, terraced fields outside,
round trees, warm late light, low poly style, pastel green and earth,
game environment asset, white background
```

### 3.8 城市远景 · 天台黄昏（终点剪影）

```
A rooftop terrace overlooking soft pastel city skyline at dusk,
water tanks simplified round, laundry on line, warm orange to purple sky,
low poly style, soft fog, gentle geometry, game environment asset,
white background
```

### 3.9 核心跑道模块 · 森林小径（Humblets · 可平铺）

```
A winding forest path segment going forward, tall round pine trees both sides,
soft green grass, small round stones, dirt path pastel brown,
low poly style, soft lighting, fog friendly, modular game path piece,
white background
```

---

## 4. 道具 / 关卡锚点

| 文件名 | 提示词要点 |
|--------|------------|
| `prop_windchime` | wooden wind chimes hanging, soft pastel, simple, low poly |
| `prop_alarm` | cute round alarm clock, pastel cream and coral, low poly |
| `prop_mirror` | oval standing mirror, soft frame, low poly prop |
| `prop_coffee` | round coffee cup with soft steam swirl, pastel mug |
| `prop_chalkboard` | small chalkboard easel, chalk doodles, low poly |
| `prop_suitcase` | worn pastel pink suitcase, rounded corners, low poly |
| `prop_letter` | folded letter with wax seal simplified, low poly |
| `prop_lantern` | round paper lantern warm glow, low poly |
| `prop_bench` | wooden park bench rounded, pastel brown |
| `prop_pumpkin` | cute round pumpkin, soft edges |
| `fx_wind_ribbon` | abstract soft white ribbon particles swirl, low poly stylized VFX mesh |
| `fx_note_orb` | soft glowing pastel orb (music note substitute), simple sphere low poly |

文生模板：

```
[物品描述], cute prop, soft round edges, pastel colors,
low poly style, gentle geometry, game asset, isolated, white background
```

---

## 5. 导出与接入 Three.js

| 步骤 | 设置 |
|------|------|
| 格式 | **GLB** |
| Pivot | Bottom Center |
| 减面 | 网页优先；过密则 Decimate |
| 命名 | `girl_base.glb`, `env_forest_path.glb`, `prop_windchime.glb` |
| 放置 | `assets/models/`（生成后放入；原型现阶段用几何占位） |

---

## 6. 生成顺序（省积分）

1. `girl_base`（锚点）→ 满意后再批量表情 / 换装  
2. `env_forest_path`（跑道模块）→ 复制拼场景  
3. 花田 / 小屋 / 雪地 / 天台 各 1  
4. 道具 6 个核心锚点  
5. NPC 按剧情需要再开  

对照风格：`docs/美术风格圣经.md`
