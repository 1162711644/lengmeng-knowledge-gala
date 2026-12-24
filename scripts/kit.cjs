'use strict';
// 统一绘图工具箱 kit：供 JSON 场景、定制 CJS 镜头与移植粒子场景共同使用。
// 设计坐标固定 1280×720，字幕由渲染器画在最上层，因此镜头内部缩放/移动不会挤压字幕。
const fs = require('fs');
const path = require('path');
const { createCanvas, GlobalFonts, Path2D, Image } = require('@napi-rs/canvas');

function firstFile(list) {
  return list.find(f => { try { return fs.existsSync(f) && fs.statSync(f).isFile(); } catch { return false; } }) || null;
}

function registerFonts(opt) {
  const cnPath = opt('font') || process.env.LM_FONT || firstFile([
    'C:/Windows/Fonts/NotoSerifSC-VF.ttf', 'C:/Windows/Fonts/simsun.ttc',
    '/System/Library/Fonts/Supplemental/Songti.ttc', '/System/Library/Fonts/Supplemental/STSong.ttf',
    '/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc',
    '/usr/share/fonts/opentype/noto/NotoSerifCJK.ttc',
    '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',
  ]);
  const cnBoldPath = opt('font-bold') || firstFile([
    'C:/Windows/Fonts/msyhbd.ttc', 'C:/Windows/Fonts/simsun.ttc',
    '/System/Library/Fonts/Supplemental/Songti.ttc',
    '/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc',
  ]) || cnPath;
  const uiPath = opt('sans') || process.env.LM_SANS || firstFile([
    'C:/Windows/Fonts/msyh.ttc', 'C:/Windows/Fonts/simhei.ttf',
    '/System/Library/Fonts/PingFang.ttc',
    '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
  ]);
  const enPath = firstFile([
    'C:/Windows/Fonts/times.ttf',
    '/System/Library/Fonts/Supplemental/Times New Roman.ttf',
    '/usr/share/fonts/truetype/liberation2/LiberationSerif-Regular.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf',
  ]);
  const CN = cnPath ? 'LMSerif' : 'serif';
  const CNB = cnBoldPath ? 'LMSerifBold' : CN;
  const UI = uiPath ? 'LMSans' : 'sans-serif';
  const EN = enPath ? 'LMSerifEN' : 'Liberation Serif';
  if (cnPath) GlobalFonts.registerFromPath(cnPath, CN);
  if (cnBoldPath) GlobalFonts.registerFromPath(cnBoldPath, CNB);
  if (uiPath) GlobalFonts.registerFromPath(uiPath, UI);
  if (enPath) GlobalFonts.registerFromPath(enPath, EN);
  return { CN, CNB, UI, EN };
}

function createKit(opt, canvas, ctxGetter) {
  const fonts = registerFonts(opt);
  const width = canvas.width, height = canvas.height;
  const scale = width / 1280;
  let c = ctxGetter ? ctxGetter() : canvas.getContext('2d');
  const PI = Math.PI, TAU = 2 * PI;
  const { sin, cos, tan, asin, acos, atan2, pow, exp, sqrt, abs, max, min, floor, ceil, round, hypot } = Math;
  const gold = '#ffc562', ivory = '#fff4dc', blue = '#82b8ff', mint = '#72efd0', rose = '#ff9c9c', purple = '#b69cff';
  const colors = [gold, blue, mint, rose, purple];

  function rgba(hex, a = 1) {
    if (typeof hex === 'string' && hex.startsWith('#')) {
      const h = hex.replace('#', '');
      const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
      return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a))})`;
    }
    return hex;
  }
  const sat = v => Math.max(0, Math.min(1, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const lin = (a, b, t) => sat((t - a) / (b - a || 1));
  const ease = t => { t = sat(t); return t * t * (3 - 2 * t); };
  const s = (a, b, t) => ease(lin(a, b, t));
  const pop = u => { u = sat(u); return u === 0 || u === 1 ? u : 1 - Math.pow(2, -9 * u) * Math.cos(u * 11); };
  const mod = (a, b) => ((a % b) + b) % b;
  function rand(seed) { let x = (seed >>> 0) || 1; return () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; }; }
  function lg(x0, y0, x1, y1, ...stops) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    for (let i = 0; i < stops.length; i++) { const st = stops[i]; Array.isArray(st) ? g.addColorStop(st[0], st[1]) : g.addColorStop(i / (stops.length - 1), st); }
    return g;
  }
  function radial(x, y, r, ...stops) {
    const g = c.createRadialGradient(x, y, 0, x, y, Math.max(0.1, r));
    for (let i = 0; i < stops.length; i++) { const st = stops[i]; Array.isArray(st) ? g.addColorStop(st[0], st[1]) : g.addColorStop(i / (stops.length - 1), st); }
    return g;
  }
  function save(fn) { const old = c; c.save(); try { fn(); } finally { c.restore(); } }
  function alpha(a, fn) { if (a <= 0.001) return; const oldA = c.globalAlpha; c.globalAlpha = oldA * Math.min(1, a); try { fn(); } finally { c.globalAlpha = oldA; } }
  function at(x, y, fn, rot = 0, sx = 1, sy = sx) { save(() => { c.translate(x, y); c.rotate(rot); c.scale(sx, sy); fn(); }); }
  function rect(x, y, w, h, z, r = 0, stroke = 0) {
    if (!r && !stroke) { c.fillStyle = z; c.fillRect(x, y, w, h); return; }
    c.beginPath(); if (r) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h);
    paint(z, stroke);
  }
  function strokeRect(x, y, w, h, strokeCol, lw = 1, r = 0) {
    c.beginPath(); if (r) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); c.strokeStyle = strokeCol; c.lineWidth = lw; c.stroke();
  }
  function box(x, y, w, h, fillCol, borderCol, lw = 1, r = 0) {
    c.beginPath(); if (r) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h);
    if (fillCol) { c.fillStyle = fillCol; c.fill(); }
    if (borderCol) { c.strokeStyle = borderCol; c.lineWidth = lw; c.stroke(); }
  }
  function paint(z, w = 0) { if (w) { c.lineWidth = w; c.strokeStyle = z; c.stroke(); } else { c.fillStyle = z; c.fill(); } }
  function disc(x, y, r, z, w = 0, ry = r) { if (r <= 0 || ry <= 0) return; c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, TAU); paint(z, w); }
  function line(x, y, X, Y, z, w = 1) { c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.strokeStyle = z; c.lineWidth = w; c.stroke(); }
  function arc(x, y, r, a, b, z, w = 1) { if (r <= 0) return; c.beginPath(); c.arc(x, y, r, a, b); c.strokeStyle = z; c.lineWidth = w; c.stroke(); }
  function poly(pts, z, w = 0, close = true) {
    c.beginPath(); for (let i = 0; i < pts.length; i += 2) i ? c.lineTo(pts[i], pts[i + 1]) : c.moveTo(pts[i], pts[i + 1]);
    if (close) c.closePath();
    if (w) { c.lineWidth = w; c.strokeStyle = z; c.stroke(); } else { c.fillStyle = z; c.fill(); }
  }
  function pathD(d, z, w = 0) { const p = new Path2D(d); if (w) { c.strokeStyle = z; c.lineWidth = w; c.stroke(p); } else { c.fillStyle = z; c.fill(p); } }

  function fontSpec(px, family, weight) {
    weight = Math.round(weight / 100) * 100;
    // 中文宋体 650 以上走真粗体字库，避免假描边让宋体失去粗细对比。
    const fam = (family === fonts.CN && weight >= 600 && GlobalFonts.has(fonts.CNB)) ? fonts.CNB : family;
    return `${weight} ${px}px "${fam}"`;
  }
  function measure(str, px, family = fonts.CN, weight = 600) {
    c.font = fontSpec(px, family, weight);
    return c.measureText(String(str)).width;
  }
  function type(str, x, y, px, fill = ivory, family = fonts.CN, weight = 600, align = 'center', maxW = 1200, heavy = 0) {
    str = String(str ?? '');
    if (!str) return 0;
    let f = fontSpec(px, family, weight);
    c.textAlign = align; c.textBaseline = 'middle'; c.font = f;
    const w = c.measureText(str).width;
    if (w > maxW) { px = px * maxW / w; f = fontSpec(px, family, weight); c.font = f; }
    if (heavy > 0) { c.lineWidth = heavy * (px / 50); c.lineJoin = 'round'; c.strokeStyle = fill; c.strokeText(str, x, y); }
    c.fillStyle = fill; c.fillText(str, x, y);
    return Math.min(w, maxW);
  }
  // 句内局部金色高亮（支持中文里任意片段，也支持纯文本多段 [{t, gold}]）。
  function rich(segments, x, y, px, baseCol = ivory, accentCol = gold, family = fonts.CN, weight = 700, maxW = 1160, align = 'center') {
    const parts = segments.map(p => Array.isArray(p) ? { t: String(p[0]), gold: !!p[1] } : (typeof p === 'string' ? { t: p, gold: false } : p));
    let total = 0;
    c.font = fontSpec(px, family, weight);
    const rawW = parts.reduce((acc, p) => acc + c.measureText(p.t).width, 0);
    const k = rawW > maxW ? maxW / rawW : 1;
    if (k < 1) { px *= k; c.font = fontSpec(px, family, weight); }
    const ws = parts.map(p => c.measureText(p.t).width);
    total = ws.reduce((a, b) => a + b, 0);
    let startX = align === 'left' ? x : align === 'right' ? x - total : x - total / 2;
    const prevAlign = c.textAlign, prevAlpha = c.globalAlpha;
    parts.forEach((p, i) => {
      const col = p.gold ? accentCol : baseCol;
      type(p.t, startX, y, px, col, family, weight, 'left', 9999, 0);
      startX += ws[i];
    });
    c.textAlign = prevAlign; c.globalAlpha = prevAlpha;
    return total;
  }

  function glow(x, y, r, col = gold, opacity = 1, vy = 1) {
    if (r < 0.1 || opacity <= 0) return;
    at(x, y, () => rect(-r, -r, 2 * r, 2 * r, radial(0, 0, r, rgba(col, 0.85 * opacity), [0.18, rgba(col, 0.48 * opacity)], [0.47, rgba(col, 0.15 * opacity)], rgba(col, 0))), 0, 1, vy);
  }
  function star(x, y, r, col = gold, flare = 1) {
    if (r <= 0) return;
    glow(x, y, r * 6.2, col, 0.69); glow(x, y, r * 2.3, col, 0.9);
    if (flare > 0) at(x, y, () => {
      poly([-7 * r, 0, -0.7 * r, -0.21 * r, 0, -r * 3.8, 0.7 * r, -0.21 * r, 7 * r, 0, 0.7 * r, 0.21 * r, 0, r * 3.8, -0.7 * r, 0.21 * r], rgba(col, 0.65));
      disc(0, 0, r * 1.6, rgba('#ffffff', 0.47), 0, r * 0.37);
    }, 0, flare);
    disc(x, y, r * 0.95, col); disc(x, y, r * 0.65, '#fffef0');
  }
  const cache = new Map();
  function layer(key, w, h, draw, k = scale) {
    if (!cache.has(key)) {
      const prev = c, surface = createCanvas(Math.max(1, Math.ceil(w * k)), Math.max(1, Math.ceil(h * k)));
      c = surface.getContext('2d'); c.scale(k, k); c.lineCap = 'round'; c.lineJoin = 'round';
      try { draw(); } finally { c = prev; }
      // 转成一次性不可变 Image：避免 napi-rs drawImage(Canvas) 在缩放变换下重复分配原生位图
      const im = new Image();
      im.src = surface.toBuffer('image/png');
      cache.set(key, im);
    }
    return cache.get(key);
  }
  function stamp(im, x = 0, y = 0, w = W, h = H) { c.drawImage(im, x, y, w, h); }
  const W = 1280, H = 720;
  function sky(t, u = 0, base = 'space') {
    stamp(layer(base, W, H, () => {
      rect(0, 0, W, H, radial(670, 443, 820, '#202958', [0.46, '#111936'], '#030611'));
      glow(1111, 507, 560, '#395599', 0.16); glow(340, 291, 380, '#403375', 0.14);
      const r = rand(1131); for (let i = 0; i < 1100; i++) { const x = r() * W, y = r() * H; disc(x, y, 0.14 + r() * 0.84, rgba('#d1dfff', 0.05 + 0.32 * r())); }
    }));
    const r = rand(808); for (let i = 0; i < 76; i++) {
      const x = mod(r() * W + t * (r() - 0.5) * 2 + u * 35, W), y = mod(r() * 720 - u * 34 + i % 3 * t * 0.48, 720), a = 0.52 + 0.4 * sin(t * (0.8 + r()) + i * 11);
      disc(x, y, i % 7 ? 0.78 : 1.26, rgba(ivory, a)); if (i % 14 === 0) glow(x, y, 10, blue, a * 0.33);
    }
  }
  function trail(f, p, z, w = 2, head = 4, start = 0) {
    if (p < start || p <= 0) return;
    const pts = [], N = max(2, ceil(128 * (p - start)));
    for (let i = 0; i <= N; i++) pts.push(...f(mix(start, p, i / N)));
    save(() => { c.shadowBlur = 7 * scale; c.shadowColor = rgba(z, 0.75); poly(pts, z, w, false); });
    if (head) star(...f(p), head, z);
  }
  function dust(t, z = gold, n = 70) {
    const r = rand(654);
    for (let i = 0; i < n; i++) {
      const x = mod(r() * 1360 + t * (4 + r() * 12) + 8 * sin(i + t), 1360) - 40, y = mod(r() * 780 - t * (5 + r() * 13) + 7 * sin(t * 0.9 + i), 780) - 30;
      const q = r(); disc(x, y, 0.45 + 1.8 * q, rgba(z, (0.38 + 0.33 * sin(i + t)) * q)); if (i % 8 === 0) glow(x, y, 10, z, 0.27);
    }
  }

  // —— 冷檬 V1 丝滑发光语言专用原语（叠加混合发光曲线与运动光轨）——
  const spriteCache = new Map();
  function glowSprite(col) {
    if (spriteCache.has(col)) return spriteCache.get(col);
    const sp = createCanvas(256, 256), g = sp.getContext('2d');
    const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, rgba(col, 1)); grad.addColorStop(0.18, rgba(col, 0.72));
    grad.addColorStop(0.45, rgba(col, 0.24)); grad.addColorStop(1, rgba(col, 0));
    g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
    spriteCache.set(col, sp); return sp;
  }
  function bloom(x, y, r, col, opacity = 1) {
    if (r <= 0 || opacity <= 0) return;
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = min(1, opacity);
    c.drawImage(glowSprite(col), x - r, y - r, r * 2, r * 2); c.restore();
  }
  function catmull(points, samples = 80) {
    if (points.length < 2) return points;
    const out = [], n = points.length - 1;
    for (let i = 0; i <= samples; i++) {
      const u = (i / samples) * n, k = min(n - 1, floor(u)), t = u - k;
      const p0 = points[max(0, k - 1)], p1 = points[k], p2 = points[k + 1], p3 = points[min(n, k + 2)];
      const q = m => 0.5 * ((2 * m[1]) + (-m[0] + m[2]) * t + (2 * m[0] - 5 * m[1] + 4 * m[2] - m[3]) * t * t + (-m[0] + 3 * m[1] - 3 * m[2] + m[3]) * t * t * t);
      out.push(q([0, p0[0], p1[0], p2[0], p3[0]]), q([0, p0[1], p1[1], p2[1], p3[1]]));
    }
    return out;
  }
  function strokeGlow(pts, progress, col, width = 3, opacity = 1, headGlow = true) {
    const p = sat(progress); if (p <= 0 || pts.length < 4) return null;
    const segs = pts.length / 2 - 1, end = p * segs;
    const arr = [];
    for (let i = 0; i < floor(end); i++) arr.push(pts[i * 2], pts[i * 2 + 1]);
    const j = min(segs - 1, floor(end)), f = end - j;
    arr.push(mix(pts[j * 2], pts[(j + 1) * 2], f), mix(pts[j * 2 + 1], pts[(j + 1) * 2 + 1], f));
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = opacity;
    for (const [w, a] of [[width * 4.5, 0.12], [width * 2.4, 0.32], [width, 0.95]]) {
      c.beginPath(); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
      // 外发光层透明度独立控制，叠出丝绒辉光
      c.globalAlpha = opacity * a;
      c.moveTo(arr[0], arr[1]); for (let i = 2; i < arr.length; i += 2) c.lineTo(arr[i], arr[i + 1]); c.stroke();
    }
    c.restore();
    const hx = arr[arr.length - 2], hy = arr[arr.length - 1];
    if (headGlow) bloom(hx, hy, width * 10, col, 0.85 * opacity);
    return { x: hx, y: hy };
  }
  // 金色柔光大光斑 match-cut 遮罩：把两个不同媒介（抽象推演 ↔ 生活插画）无缝接在一起。
  function flareCut(t, center, halfDur, x = 640, y = 380, strength = 1) {
    const v = sat(1 - abs(t - center) / halfDur);
    if (v <= 0) return;
    save(() => {
      const e = v * v * strength;
      c.globalCompositeOperation = 'lighter';
      bloom(x, y, 950 * v * 1.5, '#ffb647', e * 0.75);
      glow(x, y, 1040 * v, '#ffcd73', e * 0.74);
      glow(x, y, 550 * v, '#fff3b4', e * 0.85, 0.85);
      star(x, y, 32 * e, '#ffe39b', 1.3 * e);
    });
  }

  const kit = {
    get c() { return c; },
    setCtx(nc) { c = nc; },
    createCanvas, Path2D, GlobalFonts,
    W, H, width, height, scale,
    CN: fonts.CN, CNB: fonts.CNB, UI: fonts.UI, EN: fonts.EN,
    PI, TAU, sin, cos, tan, asin, acos, atan2, pow, exp, sqrt, abs, max, min, floor, ceil, round, hypot,
    gold, ivory, blue, mint, rose, purple, colors,
    sat, mix, lin, ease, s, pop, mod, rand, rgba, lg, radial,
    save, alpha, at, rect, strokeRect, box, disc, line, arc, poly, pathD,
    type, rich, measure, fontSpec, glow, star, layer, stamp, sky, trail, dust,
    bloom, glowSprite, catmull, strokeGlow, flareCut,
  };
  return kit;
}

module.exports = { createKit, registerFonts, createCanvas, GlobalFonts };
