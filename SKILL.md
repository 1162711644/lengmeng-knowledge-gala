---
name: lengmeng-knowledge-gala
description: 「冷檬知识大赏Skill」——纯代码生成深蓝星空 × 暖金发光粒子 × 宋体局部金字字幕的横版 16:9 知识哲思短片（1080p、无真人配音、零 AI 生图/视频额度消耗）。叙事采用「抛出普通人生活痛点问题 → 请观众先猜 → 可复算视觉推演 → 情绪拐点照见处境 → 温暖小事收尾」公式，拒绝干巴巴科普。支持定制 CJS 镜头脚本（主推，质感天花板）与纯 JSON 23 种内置场景（批量混排）。新增内置「选题雷达」：提供新选题、历史去重天天更新、未来节日节点选题、联网结合近期热点嫁接选题，及对标博主「时间算法」选题档案。触发词：冷檬知识大赏Skill、冷檬知识大赏、知识大赏、用知识大赏做XX、发光粒子知识短片、知识大赏推荐选题、给我几个选题、近期热点选题、结合热点做一期。
---

# 冷檬知识大赏 Skill（V3）

纯代码（Node.js + `@napi-rs/canvas` + ffmpeg）生成横版 16:9 知识短片。**不调用生图/生视频模型、零付费生成额度**，1080p 全片 4 进程并行约 40 秒出片，自动完成响度标准化（目标 -14.5 LUFS）与每秒质检拼图。

## 一、V3 灵魂：先共鸣，再讲道理

用户的核心审美：不要“什么是 XX 定律”式的干科普，而是把问题抛出去、和普通人有共鸣的小事连在一起讲明白一个知识点。

- **V1 的长处（已保留）**：丝滑发光粒子、星空、金色光尘、曲线星轨、文字聚合等粒子物理效果；真粗宋体标题 + 句内局部暖金关键词（`#ffc562` 与 `#fff4dc`）；金色柔光大光斑 match-cut 转场。
- **V2 的长处（已合并）**：快速 Node/napi-rs 直出渲染、生活插画（公交站双队/手账卡片/群聊打字气泡/日历/蛋糕/校园/饭桌/城市）、句内局部金字、严格前置参数校验 `check.cjs`、生活共鸣叙事。
- **铁律**：
  1. 首句一定是具体生活痛点或反直觉提问（带“你”），不是概念定义。
  2. 数学/物理模型必须可复算、假设明确；示例 CJS 应在脚本内用确定性代码自检画面数字与理论一致。
  3. 25–40 秒附近必须有一次「从数字转向人生处境」的情绪拐点，落点具体，不喊空洞口号。
  4. 完整方法与选题库见 [references/story-formula.md](references/story-formula.md)，视觉规范与 23 场景参数表见 [references/style-dna.md](references/style-dna.md)。

## 二、环境与首次自检

依赖：Node.js ≥ 20（推荐 22）、ffmpeg（含 libx264、aac；ffprobe 同包）、`@napi-rs/canvas@0.1.100`（`package.json` 已声明）。

**Skill 目录**：`<skill_root>/lengmeng-knowledge-gala`（下文记为 `$SKILL`）。本机已装好 `node_modules` 时直接出片。

```bash
# 首次使用、换机器或缺依赖时执行（--fix 会自动在 skill 目录 npm install）
node "$SKILL/scripts/preflight.cjs" --fix
```

Windows 本机也可在 PowerShell 运行包装脚本（自动检查 Node/ffmpeg、缺依赖装依赖、透传参数）：

```powershell
powershell -ExecutionPolicy Bypass -File "$SKILL\scripts\run.ps1" -Episode "$SKILL\examples\queue_inspection.cjs" -Out "D:\out\demo.mp4" -Overwrite
```

字体：Linux 自动用 Noto Serif CJK（`LMSerif` 常规 / `LMSerifBold` 真粗体），Windows 自动尝试 `C:/Windows/Fonts` 下的宋体/微软雅黑，也可 `--font` / `--font-bold` / `--sans` 显式指定字体文件路径。详见 [references/production.md](references/production.md)。

## 三、选题雷达：提供新选题与近期热点（V3.1 新增）

当用户「不知道拍什么 / 要几个新选题 / 结合近期热点做一期 / 想看时间算法在做什么题」时，**不要凭空硬想**，先调用内置选题雷达脚本 `scripts/topics.cjs`（纯本地零付费额度，自带 40 个精修选题、27 个全年节点专属选题、25 类日常热点嫁接规则、安全过滤、已做选题去重记录，以及时间算法对标档案）：

```bash
# 1) 推荐新选题：--style mix（默认混合）/ resonance（生活痛点强共鸣款）/ time-algo（对标时间算法的诗意假设款）
#    --history + --save 记住推荐过的编号，后续自动去重（支撑“天天更新”）
node "$SKILL/scripts/topics.cjs" recommend --count 5 --style mix --history topics-used.json --save

# 2) 近期节点雷达：离线计算未来 N 天节日/节点并给出专属选题（含建议最晚发布日，自动避开未内置农历换算年份乱猜日期）
node "$SKILL/scripts/topics.cjs" radar --days 45

# 3) 近期热点嫁接：先用 general_search / video_search 检索近 7–14 天真实热点（避开时政、灾害伤亡、明星绯闻互撕），
#    整理成 [{"title":"...","url":"信源链接","publish_time":"YYYY-MM-DD"}] 写入 JSON 再喂给脚本；链接会保留
node "$SKILL/scripts/topics.cjs" radar --input hotspots.json --days 45 --count 6

# 4) 对标博主「时间算法」选题档案速查（含主页可见作品点赞、被人民日报转发出圈爆款文案与信源 URL）
node "$SKILL/scripts/topics.cjs" profile
```

**配套工作流铁律**（完整 SOP 见 [references/topic-radar.md](references/topic-radar.md)）：
1. 脚本负责确定性底座（题库、日历、去重、规则匹配），**Agent 必须先联网搜真实近期热点喂给 `--input`**，不能拿 `--keywords` 的假关键词假装是今天热搜。
2. 脚本返回的提案是**基线草稿**：你必须阅读热点摘要，把标题与开场钩子按热点真实语境润色后再交付给用户（例如热点讲短途票火爆，不要硬套候补段子）；`unmatchedHotspots` 里适合生活共鸣的热点也可自创模型嫁接。
3. **先给 4–5 张提案卡让用户挑方向，用户选定后再正式出片**。给用户看的是“标题 / 开场戳心句 / 小模型 / 情绪拐点 / 温暖收尾”简明版，技术 `kind` 参数留在后台。
4. 凡引用检索到的新闻、节日安排、对标账号数据，按用户偏好附来源 URL，并在最终回复中用 `<RichMediaReference>["url"]</RichMediaReference>` 标注信源。

## 四、两种创作模式（默认优先 Tier A）

### Tier A：定制 CJS 镜头脚本（主推，爆款叙事与动效上限最高）

写一个 `.cjs` 文件导出 `module.exports = function (A) { return { title, duration, brand?, music?, captions, draw }; }`。
标杆模板直接抄改：`examples/queue_inspection.cjs`（《为什么你排的队，总是看起来更慢？》53.6s、18 句字幕、数学自检、公交站 + 粒子时间条 + 群聊逐字对话 + 跨媒介金色光斑 match-cut）。

- `captions` 数组元素：`[开始秒, "中文", "English", "句内高亮子串" 或 true(整句暖金)]`。首条秒数必须为 0，间隔 ≥1.15s，中文 ≤26 字，英文 ≤88 字符，高亮子串必须是中文原句里真实存在的连续子串。
- `A` 工具箱常用方法：
  - 基础：`A.type(text,x,y,px,color,family,weight,align,maxW)`、`A.rich([{t:'普通'},{t:'金字',gold:true}],x,y,px)`、`A.measure`、`A.rect(x,y,w,h,fill,lw)`、`A.box(x,y,w,h,fill,border,lw,r)`、`A.disc`、`A.line`、`A.arc`、`A.star`、`A.glow(x,y,r,color,alpha)`。
  - 状态/颜色：`A.s(e0,e1,u)` 平滑进度、`A.lin(a,b,u)`、`A.mix(a,b,t)`、`A.alpha(a,fn)` 限时透明绘制、`A.at(x,y,fn,rot,scale)` 局部坐标系、`A.gold/ivory/blue/mint/colors`、`A.rgba(col,a)`、`A.sky(t)` 星空底、`A.dust(t,col,n)`、`A.trail(fn,q,color,w)`。
  - 生活场景 `L = A.life`：
    - `L.queue({mode:'side',count,otherCount,meIndex,sign,otherSign,drainOther,bus,busLane:'mine'|'other',busName,label}, tLocal, u, dur)`：黄昏公交站双队（side）或星空双队点阵（top）。
    - `L.chat({title,messages:[{sender:0..3|'me',text,editText?,editAt?,at?}],converge:true}, tLocal, u, dur)`：逐字打字 + 弹性气泡 + 自动上滚 + 可选光丝汇聚。
    - `L.card({title,sub,bookTitle,rows,cols,footer,footerLabel,label}, tLocal, u)`：手账纸卡 + 红笔打字圈选。
    - 另有 `L.calendar(o,t,u)`、`L.cake(o,t,u)`、`L.school(o,t,u)`、`L.table({bubble,label},t,u)`、`L.city(t)`、`L.pillLabel(text,y)`。
  - 粒子场景 `A.fx(name, o, tLocal, dur, alpha)`：10 个 V1 粒子场景（`cup/entropy_lattice/room_decay/drift_apart/rise_fall_curve/negentropy/text_morph/climb_curve/bridge_stars/galaxy`），直接画在当前主画布上，外层先 `A.sky(tLocal)` 铺底。
  - 转场：`A.flareCut(t, centerT, halfDur, x=640, y=380, strength=1)` 金色光斑遮罩；镜头切换过渡组织方式直接参考 `examples/queue_inspection.cjs`。
  - 坐标系：生活/排版采用 **1280×720** 设计坐标（引擎自动缩放到 1920×1080）；粒子 `A.fx` 内部按 1920×1080 绘制。字幕由渲染器统一画在**顶部**（y≈70），画面主体文字和图形放在 y=210–600，底部胶囊标签 `pillLabel` 放在 y=642–670。
  - **随机数必须用 `A.rand(seed)` 固定种子，禁用 `Math.random()`**，否则并行 worker 分块渲染相邻帧会产生拼缝跳变。

写完后**必须先自检与预览**：

```bash
node "$SKILL/scripts/render.cjs" --episode my.cjs --check                      # 只校验不渲染
node "$SKILL/scripts/render.cjs" --episode my.cjs --sheet 1,8,18,27,36,45,51 --out /tmp/preview.png
```

### Tier B：纯 JSON 分镜（不写代码、批量出片或接入外部模型）

JSON 只包含数据、不执行代码（接收外部模型产出的分镜时优先走 JSON，避免执行不可信脚本）。

最小结构：
```json
{
  "title": "为什么越忙越乱？",
  "duration": 53.6,
  "transition": "flare",
  "brand": "冷檬",
  "captions": [[0, "为什么越忙越乱？房间只是其中一个答案。", "Why does chaos build up?", "越忙越乱"]],
  "scenes": [{ "kind": "room_decay", "at": 0, "label": "没人收拾的房间会自己变整齐吗？" }]
}
```
- 可选顶层字段：`brand`（水印文字，设 `"none"` 或 CLI `--brand none` 关闭）、`transition`（全局默认转场 `"fade"` 或 `"flare"`，单镜可用 `o.transition` 覆盖）、`music`（自定义配乐路径）。
- `scenes`：第一镜 `at` 为 0，按 `at` 升序，单镜时长 ≥1.2s。完整 23 种 `kind` 与字段约束见 [references/style-dna.md](references/style-dna.md)；给外部大模型一键生成分镜 JSON 的提示词模板见 [references/model-prompt.txt](references/model-prompt.txt)。

内置示例：`examples/entropy_gala.json`（负熵主题，粒子场景与“留热汤”聊天插画混排）。

## 五、正式渲染与质检

```bash
# 正式出片（默认 1920x1080、30fps、CRF 16、最多 4 进程并行；默认配乐 assets/jimo-yanhuo.m4a 53.6s（若仓库克隆后未预置该音频，render.cjs 会自动调用 gen_bgm.cjs 纯代码合成））
node "$SKILL/scripts/render.cjs" --episode episode.cjs --out 成片.mp4 --overwrite
```

常用参数：
- `--audio path.m4a` 自定义配乐（长度须 ≥ 片长，除非加 `--loop-audio`）；`--silent` 输出无声片。
- `--crf 16` 画质；`--jobs 4` 并行进程数（低内存机器用 `--jobs 2`）；`--fps 30`；`--width 1920`（32 的倍数）。
- `--check` 仅运行严格校验；`--still 12` 或 `--sheet 2,10,25,40` 输出预览拼图 PNG（此时默认宽 1280，极快）。
- `--brand none` 关闭水印；`--no-sheet` 关闭成片后的自动质检拼图。
- 防误覆盖：`--out` 文件已存在且未加 `--overwrite` 会报错退出，保护已交付成片。

成片完成后脚本自动输出 `PROBE`（编码、分辨率、精确帧数、时长、体积、LUFS 响度、True Peak）并生成 `<文件名>.qa/sheet_XX.jpg`（每秒 1 帧 5×3 带时间码拼图）。**务必用 Read 工具逐张查看 `.qa` 拼图**，检查字幕重叠、局部高亮、转场衔接与主体遮挡，确认后再交付。

## 六、交付给用户

- 对话内交付 MP4 使用富媒体卡片（多环境格式），不要把视频塞进 `present_files`：
  `<RichMediaCard>{"refs":[{"ref":"<MP4绝对路径>","env_id":"<env_id>"}]}</RichMediaCard>`
- 分发 Skill 压缩包用 `zip`（排除 `node_modules`），连同示例分镜用 `present_files` 交付。
- 按用户习惯，附上 2–3 条视频标题建议与 5–8 个关键词。

## 七、安全边界

- `.json` 分镜是纯数据，适合来自外部/大模型的不可信内容。
- `.cjs` 分镜会通过 `require()` 执行本地 Node 代码，**只渲染自己编写或用户明确确认可信的脚本**；不要运行网上下载的未知 `.cjs` 分镜。
- 只使用免费/本地资源与本地已有配乐；如用户指定额外在线素材，先确认版权与费用。
