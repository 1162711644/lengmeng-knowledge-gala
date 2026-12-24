# 冷檬知识大赏Skill V3 — Windows PowerShell 一键包装脚本
# 用法示例：
#   powershell -ExecutionPolicy Bypass -File run.ps1 -Episode "..\examples\queue_inspection.cjs" -Out "D:\out\排队.mp4" -Overwrite
[CmdletBinding()]
param(
    [string]$Episode = "",
    [Parameter(Mandatory = $true)][string]$Out,
    [string]$Audio = "",
    [switch]$Silent,
    [switch]$LoopAudio,
    [int]$Width = 1920,
    [int]$Fps = 30,
    [int]$Crf = 16,
    [int]$Jobs = 4,
    [switch]$Overwrite,
    [switch]$SkipPreflight,
    [string]$Font = "",
    [string]$FontBold = ""
)

$ErrorActionPreference = "Stop"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$SkillDir = Split-Path -Parent $ScriptDir

if ([string]::IsNullOrWhiteSpace($Episode)) {
    $Episode = Join-Path $SkillDir "examples\queue_inspection.cjs"
} elseif (-not [System.IO.Path]::IsPathRooted($Episode)) {
    $Episode = Join-Path (Get-Location).Path $Episode
}
if (-not (Test-Path -LiteralPath $Episode)) {
    throw "找不到分镜文件：$Episode"
}

# 检查 Node 与 ffmpeg
foreach ($cmd in @("node", "ffmpeg", "ffprobe")) {
    if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
        throw "未找到命令 '$cmd'。请先安装 Node.js (>=20) 与 ffmpeg（含 libx264/aac），并把它们的 bin 目录加入 PATH。"
    }
}

# 检查原生画布依赖
$CanvasMod = Join-Path $SkillDir "node_modules\@napi-rs\canvas"
if (-not (Test-Path -LiteralPath $CanvasMod)) {
    Write-Host "首次运行：正在 skill 目录安装 @napi-rs/canvas ..." -ForegroundColor Cyan
    Push-Location $SkillDir
    try { & npm install --no-audit --no-fund } finally { Pop-Location }
}

if (-not $SkipPreflight) {
    & node (Join-Path $ScriptDir "preflight.cjs")
    if ($LASTEXITCODE -ne 0) { throw "环境自检未通过（可重跑或加 -SkipPreflight 跳过）。" }
}

$renderArgs = @(
    (Join-Path $ScriptDir "render.cjs"),
    "--episode", $Episode,
    "--out", $Out,
    "--width", "$Width",
    "--fps", "$Fps",
    "--crf", "$Crf",
    "--jobs", "$Jobs"
)
if ($Audio) { $renderArgs += @("--audio", $Audio) }
if ($Silent) { $renderArgs += "--silent" }
if ($LoopAudio) { $renderArgs += "--loop-audio" }
if ($Overwrite) { $renderArgs += "--overwrite" }
if ($Font) { $renderArgs += @("--font", $Font) }
if ($FontBold) { $renderArgs += @("--font-bold", $FontBold) }

& node @renderArgs
if ($LASTEXITCODE -ne 0) { throw "渲染失败（退出码 $LASTEXITCODE）。" }
Write-Host "完成！成片位置：$Out" -ForegroundColor Green
