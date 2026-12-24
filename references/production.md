# 冷檬知识大赏 V3 · 安装、跨平台与渲染排错手册

## 1. 跨平台安装清单

1. **Node.js ≥ 20**（推荐 22 LTS）：`node -v` 检查。
2. **ffmpeg**：必须带 `libx264` 与 `aac` 编码器，并且 `ffprobe` 在 PATH 中。命令行执行 `ffmpeg -encoders` 可验证。Windows 可下载 gyan.dev 的 `ffmpeg-release-essentials.zip`，把 `bin` 目录加入系统 PATH。
3. **napi 原生画布**：在 skill 根目录执行 `npm install`（会安装 `package.json` 指定的 `@napi-rs/canvas@0.1.100`，自带预编译二进制，通常无需本地编译环境）。或直接跑 `node scripts/preflight.cjs --fix` 一键自动补齐并做烟测。

`scripts/run.ps1`（Windows PowerShell）参数：
- `-Episode <.cjs|.json 路径>`（默认 skill 自带示例）
- `-Out <输出 mp4 路径>`（必填）
- `-Audio <配乐路径>` / `-Silent` / `-LoopAudio`
- `-Width 1920`、`-Fps 30`、`-Crf 16`、`-Jobs 4`
- `-Overwrite`（不加则保护已存在文件）
- `-SkipPreflight`（确认环境已就绪时跳过自检省 2 秒）

## 2. 字体说明

引擎启动时通过 `GlobalFonts.registerFromPath` 注册字体：

- Linux：自动探测 `/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc` 与 `-Bold.ttc`（粗宋体标题效果最好），无 Noto 时回退文泉驿/文鼎。
- Windows：自动尝试 `C:/Windows/Fonts/simsun.ttc`、`msyhbd.ttc`、`msyh.ttc`；若追求与 Linux 一致的思源宋体粗体效果，可下载免费的思源宋体 `NotoSerifCJK-Regular.ttc` / `NotoSerifCJK-Bold.ttc` 放到本地，然后传 `--font` 与 `--font-bold` 指定路径（或通过环境变量 `LM_FONT` 指定常规字体）。
- macOS：候选含 `Songti.ttc`。
- 中文标题 `weight >= 600` 时自动切换到 `CNB`（Bold 字体族），不再用描边模拟粗体（描边粗宋容易糊成一团）。

## 3. 配乐与响度

- 默认配乐：`assets/jimo-yanhuo.m4a`，时长精确 **53.60 秒**。示例脚本 `duration = 53.6` 正好完整用尽，无需循环。
- 若把 `duration` 改成超过 53.6 秒：不加 `--loop-audio` 会报错拦截（防止音乐播完后无声）；加上 `--loop-audio` 自动循环并裁齐。
- 若自定义配乐路径：CLI `--audio /path/bgm.m4a` 或在 JSON 顶层 `"music": "/abs/path.m4a"`。也可以用 `--silent` 出无声片。
- 合成阶段统一执行 `loudnorm=I=-14.5:TP=-2.0:LRA=11`（短视频平台响度安全区间，实测输出约 -15.0 LUFS、True Peak -3.1 dBTP）+ 0.18s 淡入 + 末 0.9s 淡出，AAC 192kbps 48kHz，H.264 `yuv420p` 带 `+faststart`（各平台上传秒开）。

## 4. 并行渲染、内存与为什么快（维护者必读）

本引擎在开发期定位过 `@napi-rs/canvas@0.1.100` 的两个**原生内存坑**，后续改代码千万别踩回去：

1. **`ctx.getImageData(0, 0, 1920, 1080)` 每帧泄漏约 8MB 原生像素缓冲，且 GC 无法释放。**
   4 个并行进程各渲 400 帧就会漏 3.2GB/进程，直接触发 Linux cgroup OOM SIGKILL。
   **正解**：像素导出用画布原生方法 **`canvas.data()`**（返回 RGBA `Buffer`，约 1.3ms/帧，零泄漏）。`render.cjs` 已采用。
2. **缩放的 `ctx.drawImage(canvasSource, ...)`（含外层 `ctx.scale` 变换下 3 参数绘制或 5 参数缩放）也会每帧泄漏源位图（1920×1080 源即 8MB/帧）。**
   **正解**：
   - `kit.layer(key, w, h, drawFn)` 创建离屏 Canvas 绘制完静态内容后，**一次性转成不可变 `Image`（`im.src = surface.toBuffer('image/png')`）存入缓存**，之后 `stamp` 绘制 `Image` 任意缩放都不漏；
   - `fx.cjs` 不用每帧 1920×1080 离屏画布拷贝，而是让 `engine.js` 的 10 个场景**直接画在主画布 `A.c` 上**；内置光晕精灵贴图（`getGlowSprite`）在启动时生成一次 `Image` 缓存复用；`text_morph` 的文字点阵 `getTextPoints` 按文字缓存；
   - `engine.js` 曲线进度为 0 时采样点为空数组，`strokeGlow` 返回 `null` 防止 `flare` 收到 `undefined` 报错（浏览器 Canvas 对 NaN/undefined 静默忽略，`@napi-rs/canvas` 会直接抛 Rust 类型转换异常！所以 `fx.cjs` 的 `alphaContext` Proxy 也会拦截非有限数值参数）。

**防静默丢帧机制**：每个 worker 子进程结束后，`render.cjs` 会用 `ffprobe -count_frames` 核对分块精确帧数；发现子进程被信号杀死或帧数不足会自动独立重试一次，重试仍不完整则报错退出（保留临时目录供排查），绝不会把少帧的拼接片当成品交付。成片后 `probe()` 还会再核一次总帧数与分辨率、响度。

**预览快速迭代建议**：写定制 CJS 时先用 `--sheet t1,t2,...`（1280 宽秒出单张多时间点拼图）或 `--still t` 调构图，最后才跑 1080p 全片，避免盲等。

## 5. 常见问题速查

| 现象 | 原因与处理 |
|---|---|
| `找不到模块 @napi-rs/canvas` | 在 skill 目录运行 `npm install`，或 `node scripts/preflight.cjs --fix` |
| `目标文件已存在` | 引擎防误覆盖保护；确认要覆盖加 `--overwrite` |
| `高亮词应当出现在中文原句里` | `captions` 第 4 项填的字符串必须是第 2 项中文里的连续子串；整句高亮用 `true` |
| `配乐长度 X 短于片长 Y` | 换更长配乐、把片长设为 53.6s、加 `--loop-audio` 或 `--silent` |
| QA 拼图中文时间码/英文字体警告 | QA 拼图用 ffmpeg `drawtext` 绘制；极少数 Windows 精简版 ffmpeg 不支持 drawtext 会自动跳过拼图但不影响成片，可用 `--sheet` 手动预览 |
| 粒子场景中文文字用了 fallback 衬线 | 确认系统装了 Noto Serif CJK，或 `--font` 显式传入中文字体文件 |
