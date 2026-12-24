# 冷檬知识大赏（lengmeng-knowledge-gala）

> 纯代码生成「深蓝星空 × 暖金发光粒子 × 宋体局部金字字幕」横版 16:9 知识哲思短片，外加内置「选题雷达」（提供新选题 + 近期热点嫁接 + 历史去重天天更新）。

- **零 AI 生图 / 生视频额度消耗**：画面、粒子、光效、字幕、运镜全部由 Canvas 与 Node.js 实时绘制，`ffmpeg` 编码输出 1080p MP4。
- **V3 共鸣叙事内核**：先戳普通人生活痛点，再用一个可复算的小模型讲明白，最后用温暖小动作收尾（参考了抖音博主「时间算法」获《人民日报》转发作品的「数字清醒 → 温柔行动」公式）。
- **两种创作模式**：
  - **Tier A（默认主推）**：Node 定制分镜脚本 + 23 种内置场景 `kind` 自由混排，叙事与视觉最贴合选题。
  - **Tier B（最快出片）**：纯 JSON 分镜文件（内置大量示例场景），一条命令直出成片。

## 环境要求

- **Node.js ≥ 20**
- **ffmpeg**（需支持 `libx264` 与 `aac`，并带有 `ffprobe`）
- 依赖包：`@napi-rs/canvas@0.1.100`（一键自检安装）

## 快速开始

```bash
# 1. 克隆仓库
git clone https://github.com/1162711644/lengmeng-knowledge-gala.git
cd lengmeng-knowledge-gala

# 2. 环境自检并自动安装 @napi-rs/canvas（同时烟测渲染器与选题雷达）
node scripts/preflight.cjs --fix   # 若缺少默认配乐还会自动纯代码合成 53.6s 氛围配乐

# 3. 查看内置示例并渲染预览帧（不编码整片，几秒出图）
node scripts/render.cjs --episode examples/entropy_gala.json --check
node scripts/render.cjs --episode examples/entropy_gala.json --sheet 2,10,20,35 --out preview_sheet.png

# 4. 正式渲染整片（用 --out 指定输出路径）
node scripts/render.cjs --episode examples/entropy_gala.json --out output/demo.mp4 --overwrite
```

## 选题雷达（V3.1 新增）：不知道拍什么？先看它

选题能力由纯本地确定性脚本 `scripts/topics.cjs`（40 个精修题库 + 27 个全年节点日历 + 25 类日常热点嫁接规则 + 风险话题过滤）与 Agent 联网检索精修配合完成：

```bash
# 1) 推荐新选题（resonance 生活痛点款 / time-algo 诗意假设款 / mix 混合）
node scripts/topics.cjs recommend --count 5 --style mix

# 2) 记住推荐过的选题、自动去重（适合天天更新）
node scripts/topics.cjs recommend --count 5 --history topics-used.json --save

# 3) 未来节日/节点选题日历（含建议最晚发布日）
node scripts/topics.cjs radar --days 45 --node-count 5

# 4) 结合实时热点嫁接（先用搜索工具查近期真实热点并整理为 [{title, url, publish_time}] 存成 hotspots.json）
node scripts/topics.cjs radar --input hotspots.json --days 45 --count 6

# 5) 查看对标博主「时间算法」选题拆解档案
node scripts/topics.cjs profile
```

> 所有加 `--json` 的命令都会输出结构化 JSON，方便接入任何 Agent（豆包、Claude Code、Codex 等）或工作流。

## 在豆包 / 支持 Skills 的 Agent 中使用

仓库根目录包含标准 `SKILL.md` 与 `references/`。把整个目录放到 Agent 的 Skills 目录（例如豆包工作区的 `.user_skills/lengmeng-knowledge-gala/`）下，即可通过触发词唤醒：

> 「用冷檬知识大赏做一期为什么下班越累越不想睡」
> 「给我推荐几个近期热点选题」

当 Agent 判断题材有独特机制时，会走 **Tier A** 为该选题定制 6–10 幕场景与动画细节；普通选题可直接改 `examples/` 下的 JSON 模板走 **Tier B** 快速成片。

## 目录结构

```
lengmeng-knowledge-gala/
├── SKILL.md                   # Skill 入口说明与触发词、创作与渲染规范
├── package.json               # 版本与依赖声明
├── assets/                    # 默认配乐与视觉素材
├── data/
│   ├── topic-bank.json        # 40 个精修选题库（含钩子/模型/拐点/收尾/kinds）
│   ├── hotspot-rules.json     # 27 个全年节点日历 + 25 类热点嫁接规则 + 安全过滤词表
│   └── time-algo-profile.json # 对标博主「时间算法」选题拆解档案（含公开来源链接）
├── examples/                  # 示例 JSON 分镜与场景示例
├── references/                # 叙事公式、视觉 DNA、选题雷达 SOP、成片制作规范
└── scripts/
    ├── engine.js / kit.cjs / fx.cjs / json_scenes.cjs  # 粒子、光效、字幕与 23 种内置场景引擎
    ├── render.cjs / preflight.cjs / check.cjs          # 渲染器、一键自检与分镜合法性检查
    └── topics.cjs                                      # 选题雷达 CLI 与 Node API
```

## 安全与内容边界

- 本 Skill 专注生活共鸣、知识哲思与温暖治愈，不制作涉政、灾害伤亡消费、恶意焦虑贩卖或未经核实的伪科学内容。
- 选题雷达涉及模型估算比例时，画面字幕需以“假设情景”交代；农历节日日期只使用已核验公历映射，未内置年份明确提示核对当年日历。

## License

- 代码与文档采用 **MIT License**（见 `LICENSE`）。
- **配乐版权友好**：仓库不预置外部版权歌曲；首次运行自检或渲染时会由 `scripts/gen_bgm.cjs` 用纯代码自动合成一段 53.6 秒的星空钢琴氛围垫音配乐（MIT 授权、可自由使用）。你也可以把任意已获授权的音频放到 `assets/jimo-yanhuo.m4a` 覆盖默认，或在分镜中用 `music` 字段指定配乐路径。
