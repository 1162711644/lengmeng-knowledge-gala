'use strict';
// 冷檬知识大赏 V3 统一渲染器（Node + @napi-rs/canvas + ffmpeg 裸像素管道并行编码）
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { once } = require('events');

const args = process.argv.slice(2);
function opt(k, d) { const i = args.indexOf('--' + k); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : d; }
function has(k) { return args.includes('--' + k); }

let CanvasLib;
try { CanvasLib = require('@napi-rs/canvas'); }
catch (e) {
  console.error('缺少画布依赖 @napi-rs/canvas。请先运行：node scripts/preflight.cjs --fix  （或在 Skill 目录执行 npm install）');
  process.exit(2);
}
const { createCanvas } = CanvasLib;
const { createKit } = require('./kit.cjs');
const checkFilm = require('./check.cjs');

const episodeArg = opt('episode', path.join(__dirname, '..', 'examples', 'entropy_gala.json'));
const entry = path.resolve(episodeArg);
if (!fs.existsSync(entry)) throw new Error('找不到分镜文件：' + entry);

const width = Number(opt('width', has('still') || has('sheet') ? 1280 : 1920));
const fps = Number(opt('fps', 30));
if (!Number.isInteger(width) || width % 32 !== 0 || width < 320 || width > 3840) throw new Error('--width 须为 320–3840 的 32 的倍数（默认 1920）');
if (!Number.isFinite(fps) || fps < 12 || fps > 60) throw new Error('--fps 须在 12–60 之间');
const height = Math.round(width * 9 / 16 / 2) * 2;

function loadFilm(kit) {
  if (entry.toLowerCase().endsWith('.json')) {
    const raw = JSON.parse(fs.readFileSync(entry, 'utf8').replace(/^\uFEFF/, ''));
    // 兼容 V1 字段：subtitles: [{t0, title, subtitle, gold}] 自动转换为 captions
    if (!raw.captions && Array.isArray(raw.subtitles)) {
      raw.captions = raw.subtitles.map(s => [Number(s.t0), s.zh || s.title || '', s.en || s.subtitle || '', s.gold ? true : undefined]);
    }
    if (raw.scenes && raw.scenes[0]) {
      raw.scenes = raw.scenes.map(s => {
        if (!s.kind && s.type) return { ...s, kind: s.type };
        return s;
      });
    }
    return require('./json_scenes.cjs')(kit, raw);
  }
  const mod = require(entry);
  return typeof mod === 'function' ? mod(kit) : mod;
}

const canvas = createCanvas(width, height);
const ctx = canvas.getContext('2d');
const kit = createKit(opt, canvas, () => ctx);
kit.life = require('./life.cjs')(kit);
kit.fx = (name, o, tLocal, dur, alpha) => require('./fx.cjs').drawFx(name, kit, o, tLocal, dur, alpha === undefined ? 1 : alpha);
const film = loadFilm(kit);
const duration = Number(film.duration), captions = film.captions;
const n = Math.round(duration * fps);

function check() {
  if (film.check) film.check();
  checkFilm({ ...film, title: film.title || '未命名', duration, captions, scenes: film.scenes || [{ at: 0, kind: 'skyline' }] });
  if (!kit.GlobalFonts.has(kit.CN) && !kit.GlobalFonts.has(kit.CNB)) throw new Error('中文字体未注册成功，请用 --font 指定宋体 TTF/OTF 文件。');
}

function subtitle(t) {
  const i = captions.findLastIndex(row => t >= row[0]), [a, zh, en, accent] = captions[i], b = captions[i + 1]?.[0] ?? duration;
  const k = (i === 0 ? 1 : kit.s(a, a + 0.16, t)) * (i === captions.length - 1 ? 1 : 1 - kit.s(b - 0.1, b, t));
  const c = kit.c;
  kit.rect(0, 0, 1280, 206, kit.lg(0, 0, 0, 206, 'rgba(1,3,10,0.96)', [0.36, 'rgba(2,4,11,0.88)'], [0.68, 'rgba(4,6,21,0.55)'], 'rgba(4,6,24,0)'));
  kit.alpha(k, () => {
    const y = 70 + (1 - kit.sat(k)) * 4;
    const prevShadowBlur = c.shadowBlur, prevShadowColor = c.shadowColor, prevOffset = c.shadowOffsetY;
    c.shadowBlur = 7 * kit.scale; c.shadowColor = 'rgba(0,0,0,0.78)'; c.shadowOffsetY = 1.4 * kit.scale;
    const segs = [];
    if (typeof accent === 'string' && accent && zh.includes(accent)) {
      let rest = zh, pos = 0;
      while (rest.includes(accent)) {
        const j = rest.indexOf(accent);
        if (j > 0) segs.push({ t: rest.slice(0, j), gold: false });
        segs.push({ t: accent, gold: true });
        rest = rest.slice(j + accent.length);
      }
      if (rest) segs.push({ t: rest, gold: false });
    } else {
      segs.push({ t: zh, gold: accent === true });
    }
    kit.rich(segs, 640, y, 49, kit.ivory, kit.gold, kit.CN, 700, 1156, 'center');
    c.shadowBlur = prevShadowBlur; c.shadowColor = prevShadowColor; c.shadowOffsetY = prevOffset;
    kit.type(en, 640, y + 55, 25, '#eee7d7', kit.EN, 400, 'center', 1060);
  });
  const brand = opt('brand', film.brand ?? '冷檬');
  if (brand && brand !== 'none') kit.alpha(0.36, () => { kit.type(brand, 30, 366, 18, '#fffaf0', kit.CN, 600, 'left', 150); });
}

function frame(t) {
  t = Math.max(0, Math.min(t, duration - 1 / fps));
  ctx.resetTransform(); ctx.scale(kit.scale, kit.scale);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
  kit.rect(0, 0, 1280, 720, '#06091a');
  kit.save(() => film.draw(t));
  subtitle(t);
  if (t > duration - 0.44) kit.rect(0, 0, 1280, 720, kit.rgba('#02040a', kit.s(duration - 0.44, duration, t)));
  return ctx;
}

function command(exe, list) {
  const p = cp.spawnSync(exe, list, { encoding: 'utf8', windowsHide: true, maxBuffer: 64 * 1024 * 1024 });
  if (p.error || p.status) throw new Error((p.stderr || '') + (p.error ? String(p.error) : (exe + ' exit ' + p.status)));
  return p.stdout;
}

async function renderChunk(a, b, file, preset) {
  const encoder = cp.spawn('ffmpeg', ['-loglevel', 'error', '-nostdin', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', width + 'x' + height, '-r', '' + fps, '-i', 'pipe:0', '-an', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-threads', '1', '-crf', String(opt('crf', '16')), '-preset', preset, '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-video_track_timescale', '90000', file], { stdio: ['pipe', 'ignore', 'inherit'], windowsHide: true });
  const finish = once(encoder, 'close');
  let pipeErr = null;
  encoder.stdin.on('error', e => { pipeErr = e; });
  for (let i = a; i < b; i++) {
    frame(i / fps);
    const pixels = canvas.data();
    if (encoder.exitCode !== null || pipeErr) throw new Error('ffmpeg 编码进程提前退出');
    if (!encoder.stdin.write(pixels)) await once(encoder.stdin, 'drain');
    if (pipeErr) throw pipeErr;
    if (i % 240 === 0) console.log('frame', i, '/', n);
    if (i % 10 === 0) await new Promise(r => setImmediate(r));
    
  }
  encoder.stdin.end();
  const res = await finish;
  if (res[0] !== 0 || res[1]) throw Error('分块编码异常退出 code=' + res[0] + ' signal=' + res[1] + '：' + file);
}

function countFrames(file) {
  return Number(command('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_frames', '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', file]).trim());
}
function probe(file, hasAudio) {
  const info = JSON.parse(command('ffprobe', ['-v', 'error', '-of', 'json', '-show_streams', file]));
  const v = info.streams.find(a => a.codec_type === 'video'), a = info.streams.find(a => a.codec_type === 'audio');
  if (!v || Number(v.nb_frames) !== n || v.width !== width || v.height !== height || Math.abs(Number(v.duration) - duration) > 0.09) throw new Error('成片视频流校验未通过：' + JSON.stringify(v));
  if (hasAudio && (!a || Math.abs(Number(a.duration) - duration) > 0.15)) throw new Error('成片音轨缺失或时长不匹配。');
  const out = { video: v.codec_name, seconds: Number(v.duration), frames: Number(v.nb_frames), size: [v.width, v.height], audio: a ? a.codec_name : 'silent', sizeMB: +(fs.statSync(file).size / 1e6).toFixed(2) };
  if (a) {
    try {
      const eb = cp.spawnSync('ffmpeg', ['-nostdin', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8', windowsHide: true });
      const tail = (eb.stderr || '').slice(-1800);
      const sum = tail.slice(tail.lastIndexOf('Summary:'));
      const iMatch = sum.match(/I:\s+(-?[\d.]+)\s+LUFS/), tpMatch = sum.match(/Peak:\s+(-?[\d.]+)\s+dBFS/);
      out.loudness = iMatch ? iMatch[1] + ' LUFS' : 'unknown';
      out.truePeak = tpMatch ? tpMatch[1] + ' dBTP' : 'unknown';
      if (iMatch && (Number(iMatch[1]) < -22 || Number(iMatch[1]) > -9)) console.warn('提示：整片响度 ' + iMatch[1] + ' LUFS，偏离 -14 LUFS 目标较多。');
    } catch { /* 响度检测失败不阻断出片 */ }
  }
  console.log('PROBE ' + JSON.stringify(out));
  return out;
}

async function main() {
  check();
  if (has('worker')) {
    const [a, b] = opt('worker').split(',').map(Number);
    await renderChunk(a, b, opt('part'), opt('preset', 'veryfast'));
    return;
  }
  if (has('check')) {
    console.log(JSON.stringify({ ok: true, title: film.title, duration, captions: captions.length, frames: n, scenes: (film.scenes || []).map(s => s.kind) }));
    return;
  }
  const outArg = opt('out');
  const still = opt('still'), sheet = opt('sheet');
  if (!outArg) throw new Error('请提供 --out 输出路径（预览建议同时指定 --still 或 --sheet 时间点）。');
  const out = path.resolve(outArg);
  if (fs.existsSync(out) && !has('overwrite')) throw new Error('目标文件已存在（防止误覆盖用户成片）：' + out + '。如需覆盖请加 --overwrite，或换用新文件名。');
  fs.mkdirSync(path.dirname(out), { recursive: true });

  if (still != null || sheet != null) {
    const ts = (sheet || still).split(',').map(Number);
    if (ts.some(t => !Number.isFinite(t) || t < 0 || t >= duration) || ts.length > 30 || ts.length * width * height > 48000000) throw new Error('预览时间点超出片长或图片过大。');
    const cols = sheet ? Math.min(3, ts.length) : 1, rows = Math.ceil(ts.length / cols);
    const all = createCanvas(width * cols, height * rows), g = all.getContext('2d');
    ts.forEach((t, i) => { frame(t); g.drawImage(canvas, i % cols * width, Math.floor(i / cols) * height); });
    fs.writeFileSync(out, all.toBuffer('image/png'));
    console.log('PREVIEW ' + out);
    return;
  }

  if (has('silent') && opt('audio')) throw new Error('--silent 与 --audio 只能二选一。');
  const defaultMusic = path.join(__dirname, '..', 'assets', 'jimo-yanhuo.m4a');
  if (!opt('audio') && !film.music && !has('silent') && !fs.existsSync(defaultMusic)) require('./gen_bgm.cjs').ensureBgm(defaultMusic);
  const music = has('silent') ? null : (opt('audio') || film.music || defaultMusic);
  if (music) {
    if (!fs.existsSync(music)) throw new Error('找不到配乐：' + music + '（可用 --audio 指定，或 --silent 输出无声片）');
    const meta = JSON.parse(command('ffprobe', ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=duration:format=duration', '-of', 'json', path.resolve(music)]));
    const d = Number(meta.streams?.[0]?.duration ?? meta.format?.duration);
    if (!meta.streams?.length || !d) throw new Error('配乐文件没有可用音轨：' + music);
    if (d < duration - 0.06 && !has('loop-audio')) throw new Error('配乐长度 ' + d.toFixed(2) + 's 短于片长 ' + duration + 's。可换更长音轨、缩短片长，或显式加 --loop-audio 循环配乐。');
  }

  let jobs = Number(opt('jobs', Math.min(4, os.cpus().length || 1)));
  if (!Number.isInteger(jobs) || jobs < 1) jobs = 1;
  jobs = Math.max(1, Math.min(8, jobs));
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'lmgala-'));
  const files = Array.from({ length: jobs }, (_, j) => path.join(temp, 'part' + j + '.mp4'));
  const ranges = Array.from({ length: jobs }, (_, j) => [Math.floor(n * j / jobs), Math.floor(n * (j + 1) / jobs)]);
  console.log('Rendering ' + n + ' frames at ' + width + 'x' + height + ' (' + jobs + ' workers)…');
  const t0 = Date.now();
  const runWorker = (j, attempt) => new Promise((resolve, reject) => {
    const wargs = [__filename, '--episode', entry, '--width', String(width), '--fps', String(fps), '--crf', String(opt('crf', '16'))];
    for (const fk of ['font', 'font-bold', 'sans']) if (opt(fk)) wargs.push('--' + fk, opt(fk));
    wargs.push('--worker', ranges[j][0] + ',' + ranges[j][1], '--part', files[j]);
    const child = cp.spawn(process.execPath, wargs, { stdio: 'inherit', windowsHide: true, execArgv: ['--max-old-space-size=512'] });
    child.on('error', reject);
    child.on('close', (code, signal) => {
      if (code === 0 && !signal) resolve();
      else {
        console.warn('Worker ' + j + ' exited with code=' + code + ' signal=' + signal);
        resolve(); // 交给下方帧数核验决定是否重试
      }
    });
  });
  await Promise.all(files.map((_, j) => runWorker(j, 1)));
  for (let j = 0; j < files.length; j++) {
    let ok = fs.existsSync(files[j]) && countFrames(files[j]) === ranges[j][1] - ranges[j][0];
    if (!ok) {
      console.warn('分块 ' + j + ' 帧数不完整，改为单进程独立重试…');
      await runWorker(j, 2);
      ok = fs.existsSync(files[j]) && countFrames(files[j]) === ranges[j][1] - ranges[j][0];
    }
    if (!ok) throw new Error('分块 ' + j + ' 重试后帧数仍不完整（临时文件保留于 ' + temp + '）');
  }
  console.log('Video chunks encoded in ' + ((Date.now() - t0) / 1000).toFixed(1) + 's');
  const list = path.join(temp, 'parts.txt');
  fs.writeFileSync(list, files.map(f => "file '" + f.replace(/\\/g, "/").replace(/'/g, "'\\''") + "'").join('\n'));
  const au = [];
  if (music) {
    if (has('loop-audio')) au.push('-stream_loop', '-1');
    au.push('-i', path.resolve(music), '-map', '0:v:0', '-map', '1:a:0',
      '-filter:a', 'aresample=48000,loudnorm=I=-14.5:TP=-2.0:LRA=11,atrim=duration=' + duration + ',afade=in:d=0.18,afade=out:st=' + Math.max(0, duration - 0.9).toFixed(3) + ':d=0.9',
      '-c:a', 'aac', '-b:a', '192k', '-ar', '48000');
  } else au.push('-an');
  command('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, ...au, '-c:v', 'copy', '-movflags', '+faststart', '-metadata', 'title=' + (film.title || ''), out]);
  probe(out, Boolean(music));

  // 自动抽片质检拼图（每秒 1 帧），供创作者逐段检查字幕、构图、转场
  if (!has('no-sheet')) {
    const qaDir = path.join(path.dirname(out), path.basename(out, path.extname(out)) + '.qa');
    fs.mkdirSync(qaDir, { recursive: true });
    try {
      command('ffmpeg', ['-y', '-v', 'error', '-i', out, '-vf', `fps=1,scale=480:270,drawtext=text='%{pts\\:hms}':x=6:y=6:fontsize=19:fontcolor=yellow:box=1:boxcolor=black@0.6,tile=5x3`, path.join(qaDir, 'sheet_%02d.jpg')]);
      console.log('QA_SHEETS ' + qaDir);
    } catch (e) { console.warn('自动质检拼图生成跳过：' + e.message); }
  }
  for (const p of [...files, list]) { try { fs.unlinkSync(p); } catch {} }
  fs.rmdirSync(temp);
}
main().catch(e => { console.error(e); process.exitCode = 1; });
