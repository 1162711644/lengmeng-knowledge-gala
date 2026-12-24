'use strict';
// 出片前自检：Node、@napi-rs/canvas、ffmpeg、字体、配乐、示例分镜与预览渲染一次验完。
const fs = require('fs'), path = require('path'), cp = require('child_process');
const args = process.argv.slice(2), hasFix = args.includes('--fix');

function run(exe, list) {
  const r = cp.spawnSync(exe, list, { encoding: 'utf8', windowsHide: true });
  if (r.error || r.status) throw new Error((r.stderr || r.error?.message || (exe + ' 执行失败')).slice(0, 500));
  return (r.stdout || '').trim();
}
function ensureCanvas() {
  try { return require('@napi-rs/canvas'); } catch {}
  if (hasFix) {
    const dir = path.resolve(__dirname, '..');
    console.log('正在在 Skill 目录自动安装 @napi-rs/canvas@0.1.100 …');
    run('npm', ['install', '@napi-rs/canvas@0.1.100', '--no-audit', '--no-fund', '--no-package-lock', '--omit=dev', '--prefix', dir]);
    return require(path.join(dir, 'node_modules', '@napi-rs', 'canvas'));
  }
  throw new Error('缺少 @napi-rs/canvas。加 --fix 自动安装，或在 Skill 目录运行 npm install。');
}

try {
  if (Number(process.versions.node.split('.')[0]) < 20) throw new Error('Node 版本需 ≥ 20，当前 ' + process.versions.node);
  console.log('Node OK', process.versions.node);
  const canvasLib = ensureCanvas();
  console.log('@napi-rs/canvas OK');

  const ff = run('ffmpeg', ['-hide_banner', '-encoders']);
  if (!ff.includes('libx264') || !ff.includes('aac')) throw new Error('ffmpeg 需支持 libx264 与 aac。');
  run('ffprobe', ['-version']);
  console.log('ffmpeg + libx264 + aac OK');

  process.chdir(path.dirname(__dirname));
  const width = 960, height = 540;
  const cv = canvasLib.createCanvas(width, height), ctx = cv.getContext('2d');
  const { createKit } = require('./kit.cjs');
  const kit = createKit(k => k === 'width' ? String(width) : undefined, cv, () => ctx);
  console.log('字体 OK：CN=' + kit.CN + ' CNB=' + kit.CNB + ' UI=' + kit.UI + ' EN=' + kit.EN);
  if (!kit.GlobalFonts.has(kit.CN) || !kit.GlobalFonts.has(kit.CNB)) throw new Error('未找到可用中文宋体，请通过环境变量 LM_FONT 指定字体文件。');

  const bgm = path.join(__dirname, '..', 'assets', 'jimo-yanhuo.m4a');
  if (!fs.existsSync(bgm)) { console.log('未检测到预置配乐，正在用纯代码合成默认配乐…'); require('./gen_bgm.cjs').ensureBgm(bgm); }
  const meta = JSON.parse(run('ffprobe', ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=duration', '-of', 'json', bgm]));
  console.log('配乐 OK 时长 ' + meta.streams[0].duration + 's（默认片长 53.6s）');

  // 预览两个代表场景：JSON 混合与内置 fx
  const jf = require('./json_scenes.cjs')(kit, {
    title: '自检样片', duration: 12,
    captions: [[0, '自检画面，一切正常。', 'Preflight frame.']],
    scenes: [{ at: 0, kind: 'chat', title: '老友群 (4)', messages: [{ sender: 0, text: '下班一起吃饭吗？' }, { sender: 'me', text: '好啊，老地方见！' }] }],
  });
  jf.check();
  ctx.save(); ctx.scale(width / 1280, width / 1280); jf.draw(2); ctx.restore();
  const { drawFx } = require('./fx.cjs');
  drawFx('text_morph', kit, { params: { text: '秩序', caption: '自检' } }, 3, 6, 1);
  console.log('渲染烟测 OK');
  const topics = require('./topics.cjs');
  const rec = topics.recommend({ count: 3, seed: 'preflight' });
  const rad = topics.radar({ days: 30, keywords: '寒潮,AI大模型' });
  if (rec.picked.length !== 3 || !rad.hotspotProposals.length) throw new Error('选题雷达烟测异常');
  console.log('选题雷达烟测 OK（题库、节点日历、热点规则就绪）');
  console.log('PREFLIGHT PASS');
} catch (e) {
  console.error('PREFLIGHT FAIL: ' + e.message);
  process.exit(1);
}
