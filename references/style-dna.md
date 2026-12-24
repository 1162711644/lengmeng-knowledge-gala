# 冷檬知识大赏 V3 · 视觉 DNA 与 23 种 JSON 场景参数速查

## 1. 色彩与材质 DNA

- **底色**：深蓝夜空渐变（`A.sky(t)`：深藏青 `#0b1328` → 紫蓝），带极淡星云与缓慢流动的星尘。
- **主金**：暖金 `#ffc562`（`A.gold`）——光斑、光丝、关键词高亮、核心数字。
- **主白**：暖象牙白 `#fff4dc`（`A.ivory`）——主标题与普通字幕，柔光而非刺眼纯白。
- **辅助色**：冰蓝 `blue`、薄荷 `mint`、玫瑰 `rose` 等（`A.colors` 循环色板）。冷蓝代表无序/旁证，暖金代表焦点/你/规律。
- **字体**：真粗宋体（Linux `LMSerifBold` 对应 NotoSerifCJK-Bold），句内金字用 `A.rich` 分段绘制（支持字符串、二元数组、`{t,gold}` 三种段格式）。
- **字幕层（渲染器统一绘制，定制脚本不用自己画字幕）**：
  - 顶部 0–206px 黑色渐变衬底；中文在 y≈70，49px 宋体粗体，象牙白底 + 局部暖金；英文紧随其下（y+55，衬线体）。
  - 末 0.44 秒整屏自动淡出至黑。
- **安全区**（1280×720 设计坐标）：
  - 顶部 y=0–205：字幕与英文翻译专属，画面文字/主体不要进入。
  - 中部 y=215–600：核心插画、粒子、图表、标题。
  - 底部 y=635–680：放 `pillLabel` 暗色胶囊补充说明。
  - 左侧：默认小水印（`brand` 控制，设 `"none"` 隐藏）。

## 2. 转场

- `fade`：约 0.38s 交叉淡化。
- `flare`：**金色柔光大光斑 match-cut**（约 0.5s 高峰交接），在光斑最亮时无缝换景，跨插画与粒子场景尤其丝滑。
  - JSON 顶层 `"transition": "flare"` 设全局默认，或单镜设 `"transition": "flare"`。
  - 定制 CJS 用 `A.flareCut(t, tCenter, halfDur, x=640, y=380, strength=1)`（1280×720 坐标系，坐标点与视觉焦点对齐）。

## 3. JSON 23 种场景完整参数表

通用字段：`kind`（必填）、`at`（必填，首镜 0，单镜间隔 ≥1.2s）、`transition`（可选 `fade|flare`）、`label`（≤32 字）。

### A. 数学与数据原语（6 种）

| kind | 必填字段 | 可选字段 | 视觉与适用 |
|---|---|---|---|
| `pairs` | `count` (2–64) | `mode`: `'one'` 或 `'all'`(默认)、`label`、`note` | 圆环星点两两连线 + 右侧超大金色计数，适合组合数/两两相遇/关系网 |
| `dots` | `count` (2–1200) | `mark` (0–count)、`cols`、`label` | 矩阵点阵抽样点亮，适合概率抽样、样本命中、人群占比 |
| `orbit` | `count` (2–48) | `tags`（每项 ≤8 字，长度 ≤ min(count,24)）、`label`、`note` | 轨道环绕光点 + 中心金色大词，适合关系/要素环绕核心概念 |
| `burst` | `count` (2–160) | `tags`（规则同 orbit） | 中心向外爆发螺旋星轨，适合裂变、扩散、随机扰动 |
| `plot` | `min`、`max`、`series`（1–4 条） | `unit`、`precision` (0–5)、`guide`、`ticks`（≤9）、`label` | 平滑生长折线；series `{label:≤10字, values:[2–3000项且在min..max内], marks?:[{index,text}]}` |
| `skyline` | 无 | `label` | 城市天际线 + 暖月光晕 + 流星轨迹 |

### B. 生活共鸣场景（7 种）

| kind | 参数（均可省略走默认） | 视觉 |
|---|---|---|
| `calendar` | `month`(1–12)、`day`(合法日期)、`tags`（≤2 个，默认 `['你','同桌']`）、`label` | 双日历靠拢，同一天亮金星 |
| `cake` | `label` | 夜晚窗前四人围坐双层生日蛋糕，烛火摇曳 → 吹灭飘烟、彩纸落下 |
| `school` | `label` | 校园夕阳与课桌光影 |
| `table` | `bubble`（短句）、`label` | 四人饭桌聚餐插画 + 顶部金色气泡文字 |
| `chat` | `title`(≤16字)、`meChar`(0–3，默认0)、`messages`(1–6 条)、`converge`(true/false) | 聊天气泡逐字打字 + 光标 + 弹性扩宽 + 自动上滚。message：`{sender:0..3或'me', text:≤26字, at?:本地秒, editText?:改后文字, editAt?:触发秒}`；`converge:true` 结尾光丝汇聚 |
| `card` | `title`(≤10字)、`sub`(≤10字)、`bookTitle`(≤8字)、`rows`(≤5行，字符串≤22字或数组格子≤10字)、`cols`(≤5列，表头≤6字)、`footerLabel`(≤6字)、`footer`(≤22字)、`label` | 木桌书册手账卡：文字逐行浮现，红笔在 `footer` 外画椭圆圈重点 |
| `queue` | `mode`(`'side'`默认/`'top'`)、`count`(1–18)、`otherCount`(1–18)、`meIndex`(1–count)、`sign`(≤6字)、`otherSign`(≤6字)、`drainOther`、`bus`(默认true)、`busLane`(`'mine'`/`'other'`)、`busName`、`label`（top 模式用 `labelA/labelB` ≤10字） | side：黄昏公交站两队，“你”穿暖金外套带标签；top：星空双队光点 |

### C. 冷檬 V1 招牌粒子物理场景（10 种，内部坐标 1920×1080）

通用可选字段：`params`（透传给场景参数对象，如 `{"text":"秩序"}`）、`label`（底部胶囊；`entropy_lattice` 自带文字说明建议省略外层 label）。

| kind | 视觉内容 | 常用 params |
|---|---|---|
| `cup` | 杯中水与秩序暖光开场 | 默认即可 |
| `entropy_lattice` | 数百光点晶格升温瓦解、熵值曲线生长 | 默认即可 |
| `room_decay` | 整齐方块逐渐散乱、秩序度下降 | 默认即可 |
| `drift_apart` | 两颗光点与连线网络逐渐漂远 | 默认即可 |
| `rise_fall_curve` | 发光曲线起落与星点轨迹 | 默认即可 |
| `negentropy` | 混乱粒子收拢成有序光旋 | 默认即可 |
| `text_morph` | 粒子聚合排成汉字再散开流转 | `text`（1–6 字） |
| `climb_curve` | 光点沿生长曲线向上攀爬 | 默认即可 |
| `bridge_stars` | 两岸星点架起金色光桥 | 默认即可 |
| `galaxy` | 旋涡星系多旋臂自旋聚合 | `caption`（≤24字） |

## 4. 定制 CJS 组织分镜的推荐写法（参考 `examples/queue_inspection.cjs`）

1. 维护镜头时间段，每个镜头画自己的背景（插画函数自带背景；粒子场景前先 `sky(t)`）。
2. 在镜头交界附近调用 `A.flareCut(t, center, halfDur, x, y, s)` 做金色光斑交接，不生硬切白也不黑场。
3. 用 `A.alpha(s(t0, t0+0.5, t), () => ...)` 让文字/胶囊柔入，不突兀弹出。
4. 所有随机数统一用 `A.rand(seed)` 固定种子，**禁用 `Math.random()`**（保证并行渲染同一帧结果一致）。