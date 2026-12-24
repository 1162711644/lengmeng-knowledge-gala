/* 冷檬知识大赏 Skill — 确定性二维代码动画引擎
 * 所有画面均为时间 t（秒）的纯函数：固定随机种子 + 解析轨迹 + 确定性插值，支持并行乱序逐帧渲染。
 */
(function () {
  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d');
  const W = 1920, H = 1080;
  const SERIF_ZH = '"Noto Serif CJK SC", "AR PL UMing CN", serif';
  const SERIF_EN = '"Liberation Serif", "DejaVu Serif", serif';

  const PALETTE = {
    gold:   { core: '#FFF3C4', mid: '#F3C969', glow: [243, 201, 105] },
    cyan:   { core: '#E8FCFF', mid: '#6FE3FF', glow: [111, 227, 255] },
    rose:   { core: '#FFE8F0', mid: '#FF8FB3', glow: [255, 143, 179] },
    violet: { core: '#F3EEFF', mid: '#B7A6FF', glow: [183, 166, 255] },
    orange: { core: '#FFF0D6', mid: '#FF9F4D', glow: [255, 159, 77] },
    white:  { core: '#FFFFFF', mid: '#DCEBFF', glow: [200, 225, 255] }
  };

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const easeInOut = t => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const easeOut = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const seg = (u, a, b) => clamp((u - a) / (b - a), 0, 1);
  function hash1(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  // ---------- 预生成柔光贴图（避免逐粒子 shadowBlur 的性能瓶颈） ----------
  const spriteCache = {};
  function getGlowSprite(key) {
    if (spriteCache[key]) return spriteCache[key];
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    const rgb = (PALETTE[key] || PALETTE.gold).glow;
    const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grd.addColorStop(0, `rgba(255,255,255,1)`);
    grd.addColorStop(0.12, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.85)`);
    grd.addColorStop(0.32, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.28)`);
    grd.addColorStop(0.65, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.06)`);
    grd.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
    g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
    spriteCache[key] = c;
    return c;
  }
  function glow(ctx, x, y, r, key = 'gold', alpha = 1) {
    if (alpha <= 0.002 || r <= 0.2) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.drawImage(getGlowSprite(key), x - r, y - r, r * 2, r * 2);
    ctx.restore();
  }
  function flare(ctx, x, y, size, key = 'gold', alpha = 1, crossLen = 0) {
    if (alpha <= 0.002) return;
    glow(ctx, x, y, size, key, alpha);
    const pal = PALETTE[key] || PALETTE.gold;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillStyle = pal.core;
    ctx.beginPath(); ctx.arc(x, y, Math.max(1.6, size * 0.09), 0, Math.PI * 2); ctx.fill();
    const cl = crossLen || size * 2.6;
    if (cl > 6) {
      for (const rot of [0, Math.PI / 2]) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
        const g = ctx.createLinearGradient(-cl / 2, 0, cl / 2, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.5, `rgba(${pal.glow.join(',')},${0.85 * alpha})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(-cl / 2, -1.4, cl, 2.8);
        ctx.restore();
      }
    }
    ctx.restore();
  }
  function rgba(key, a) {
    const rgb = (PALETTE[key] || PALETTE.gold).glow;
    return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
  }

  function text(ctx, str, x, y, size, color, opts = {}) {
    ctx.save();
    ctx.globalAlpha = opts.alpha !== undefined ? opts.alpha : 1;
    ctx.font = `${opts.weight || 600} ${size}px ${opts.font || SERIF_ZH}`;
    ctx.textAlign = opts.align || 'center';
    ctx.textBaseline = 'middle';
    if (opts.shadow !== false) {
      ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = opts.shadowBlur || 10;
    }
    if (opts.glowKey) { ctx.shadowColor = rgba(opts.glowKey, 0.8); ctx.shadowBlur = 18; }
    ctx.fillStyle = color;
    if (opts.spacing && ctx.letterSpacing !== undefined) ctx.letterSpacing = opts.spacing + 'px';
    ctx.fillText(str, x, y);
    ctx.restore();
  }

  // 折线采样（支持 Catmull-Rom 平滑曲线）
  function catmullRom(points, samplesPerSeg = 24) {
    const pts = [];
    const n = points.length;
    if (n < 2) return points.slice();
    for (let i = 0; i < n - 1; i++) {
      const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(n - 1, i + 2)];
      for (let j = 0; j < samplesPerSeg; j++) {
        const t = j / samplesPerSeg, t2 = t * t, t3 = t2 * t;
        pts.push([
          0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
          0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
        ]);
      }
    }
    pts.push(points[n - 1]);
    return pts;
  }
  function partialPath(pts, p) {
    p = clamp(p, 0, 1);
    if (p <= 0 || !pts.length) return [];
    const exact = p * (pts.length - 1), idx = Math.floor(exact), frac = exact - idx;
    const out = pts.slice(0, idx + 1);
    if (idx < pts.length - 1) out.push([lerp(pts[idx][0], pts[idx + 1][0], frac), lerp(pts[idx][1], pts[idx + 1][1], frac)]);
    return out;
  }
  function strokeGlow(ctx, pts, progress = 1, key = 'gold', width = 3, alpha = 1) {
    const sub = partialPath(pts, progress);
    if (sub.length < 2) return sub;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const passes = [
      { w: width * 7.5, a: 0.06 * alpha },
      { w: width * 3.4, a: 0.16 * alpha },
      { w: width * 1.5, a: 0.42 * alpha },
      { w: width * 0.75, a: 0.96 * alpha }
    ];
    for (const p of passes) {
      ctx.beginPath();
      ctx.moveTo(sub[0][0], sub[0][1]);
      for (let i = 1; i < sub.length; i++) ctx.lineTo(sub[i][0], sub[i][1]);
      ctx.lineWidth = p.w;
      ctx.strokeStyle = p.w < width ? PALETTE[key].core : rgba(key, 1);
      ctx.globalAlpha = clamp(p.a, 0, 1);
      ctx.stroke();
    }
    ctx.restore();
    return sub[sub.length - 1];
  }
  function dashedLine(ctx, x0, y0, x1, y1, color, width = 1.5, dash = [8, 10], alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.restore();
  }

  // ---------- 背景、星空、颗粒、顶部黑带与双语字幕 ----------
  const bgRng = mulberry32(20261223);
  const STARS = Array.from({ length: 380 }, () => ({
    x: bgRng() * W, y: 170 + bgRng() * (H - 170), r: 0.6 + bgRng() * 1.7, ph: bgRng() * 6.28, w: 0.4 + bgRng() * 1.8, a: 0.15 + bgRng() * 0.5
  }));
  const noiseCanvas = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'), img = g.createImageData(256, 256), r = mulberry32(99);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = r() * 255; img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 20;
    }
    g.putImageData(img, 0, 0); return c;
  })();
  let noisePattern = null;

  function drawBackground(ctx, t, accent = 'blue') {
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    const base = ctx.createLinearGradient(0, 0, 0, H);
    base.addColorStop(0, '#020309'); base.addColorStop(0.24, '#070B20'); base.addColorStop(0.55, '#121A44'); base.addColorStop(1, '#060A1E');
    ctx.fillStyle = base; ctx.fillRect(0, 0, W, H);

    const rad = ctx.createRadialGradient(W * 0.52, H * 0.56, 40, W * 0.5, H * 0.55, 980);
    rad.addColorStop(0, accent === 'warm' ? 'rgba(52,46,86,0.85)' : 'rgba(35,46,102,0.88)');
    rad.addColorStop(0.55, 'rgba(20,28,68,0.45)');
    rad.addColorStop(1, 'rgba(4,6,18,0)');
    ctx.fillStyle = rad; ctx.fillRect(0, 0, W, H);

    // 缓慢流动的星云团
    glow(ctx, W * (0.45 + 0.06 * Math.sin(t * 0.13)), H * 0.6, 520, 'violet', 0.07);
    glow(ctx, W * (0.58 + 0.05 * Math.cos(t * 0.11)), H * 0.5, 420, 'cyan', 0.05);

    for (const s of STARS) {
      const a = s.a * (0.55 + 0.45 * Math.sin(t * s.w + s.ph));
      ctx.fillStyle = `rgba(210,225,255,${a.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    if (!noisePattern) noisePattern = ctx.createPattern(noiseCanvas, 'repeat');
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = noisePattern;
    ctx.translate(-37, -91); ctx.fillRect(0, 0, W + 256, H + 256);
    ctx.restore();
  }

  function drawOverlays(ctx, story, t) {
    // 顶部纯黑渐变字幕带（与参考片一致，标题区不受镜头运动影响）
    ctx.save();
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    const top = ctx.createLinearGradient(0, 0, 0, 268);
    top.addColorStop(0, 'rgba(0,0,0,1)');
    top.addColorStop(0.62, 'rgba(0,0,0,0.98)');
    top.addColorStop(0.82, 'rgba(2,4,12,0.78)');
    top.addColorStop(1, 'rgba(2,4,12,0)');
    ctx.fillStyle = top; ctx.fillRect(0, 0, W, 268);

    // 暗角
    const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, W * 0.62);
    vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // 左侧水印
    const wm = story.watermark !== undefined ? story.watermark : '冷檬';
    if (wm) text(ctx, wm, 44, 568, 30, 'rgba(188,200,228,0.46)', { align: 'left', weight: 500, shadow: false });

    // 双语字幕（在各自 [t0, t1] 区间内淡入淡出，相邻字幕不叠影）
    const fade = 0.27;
    for (const s of story.subtitles || []) {
      let a = 0;
      if (t >= s.t0 && t <= s.t1) {
        const inK = s.t0 === 0 ? 1 : smooth((t - s.t0) / fade);
        a = Math.min(inK, smooth((s.t1 - t) / fade));
      }
      if (a <= 0.003) continue;
      const lift = (1 - a) * 6;
      const col = s.gold ? '#EAC878' : '#F6F4EE';
      text(ctx, s.zh, W / 2, 114 - lift, s.size || 64, col, { alpha: a, weight: 700, spacing: 2, shadowBlur: 14 });
      if (s.en) text(ctx, s.en, W / 2, 194 - lift, s.enSize || 31, s.gold ? 'rgba(236,208,140,0.92)' : 'rgba(238,236,228,0.92)', { alpha: a, weight: 400, font: SERIF_EN });
    }
    // 片尾柔和淡出
    if (story.duration && t > story.duration - 0.85) {
      ctx.save(); ctx.fillStyle = `rgba(2,4,12,${clamp((t - (story.duration - 0.85)) / 0.85, 0, 1)})`;
      ctx.fillRect(0, 0, W, H); ctx.restore();
    }
  }

  function withCamera(ctx, scene, u, fn) {
    const cam = scene.cam || {};
    const sc = lerp(cam.scale0 || 1, cam.scale1 || 1, easeInOut(u));
    const cx = lerp(cam.x0 !== undefined ? cam.x0 : W / 2, cam.x1 !== undefined ? cam.x1 : (cam.x0 !== undefined ? cam.x0 : W / 2), easeInOut(u));
    const cy = lerp(cam.y0 !== undefined ? cam.y0 : 600, cam.y1 !== undefined ? cam.y1 : (cam.y0 !== undefined ? cam.y0 : 600), easeInOut(u));
    ctx.save();
    ctx.translate(W / 2, H * 0.58); ctx.scale(sc, sc); ctx.translate(-cx, -cy);
    fn();
    ctx.restore();
  }

  // ---------- 场景 1：热水冷却（分子热运动与热量散失） ----------
  const cupParticles = (() => {
    const r = mulberry32(101), arr = [];
    for (let i = 0; i < 240; i++) {
      const ang = r() * Math.PI * 2, sp = (0.35 + Math.sqrt(r()) * 0.9) * 165;
      arr.push({
        x0: (r() * 2 - 1) * 135,
        y0: topYOffset(r),
        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
        ph: r() * 6.28
      });
    }
    return arr;
  })();
  function topYOffset(r) { return -160 + r() * 350; }
  // 预计算牛顿冷却下分子有效时间积分表（解析速度 sqrt(T(t)/100) 的数值积分，保证任意时刻随机访问确定）
  const TAU_TABLE = (() => {
    const N = 4000, maxT = 20, dt = maxT / N, tab = new Float64Array(N + 1);
    for (let i = 1; i <= N; i++) {
      const tm = (i - 0.5) * dt;
      const temp = 26 + 74 * Math.exp(-(3.1 / 6.6) * tm);
      tab[i] = tab[i - 1] + Math.sqrt(temp / 100) * dt;
    }
    return { tab, maxT, N };
  })();
  function tauAt(tSec) {
    const p = clamp(tSec, 0, TAU_TABLE.maxT - 0.001) / TAU_TABLE.maxT * TAU_TABLE.N;
    const i = Math.floor(p), f = p - i;
    return lerp(TAU_TABLE.tab[i], TAU_TABLE.tab[i + 1], f);
  }
  function reflectPos(v, lo, hi) {
    const span = hi - lo;
    let m = (v - lo) % (2 * span); if (m < 0) m += 2 * span;
    return m < span ? lo + m : hi - (m - span);
  }
  function sceneCup(ctx, sc, t) {
    const u = clamp((t - sc.t0) / (sc.t1 - sc.t0), 0, 1);
    const cx = 860, cy = 610, halfW = 175, topY = cy - 210, botY = cy + 215;
    // 温度按牛顿冷却规律下降 100°C -> 26°C
    const temp = 26 + 74 * Math.exp(-3.1 * u);
    const speedRatio = Math.sqrt(temp / 100);

    withCamera(ctx, sc, u, () => {
      // 环境热气光晕（随温度下降收缩、冷却）
      glow(ctx, cx, cy, lerp(430, 240, u), temp > 60 ? 'orange' : (temp > 40 ? 'gold' : 'cyan'), 0.34 * Math.exp(-1.4 * u) + 0.08);

      // 桌面透视参考线
      const floorG = ctx.createLinearGradient(0, botY + 6, 0, botY + 190);
      floorG.addColorStop(0, 'rgba(120,160,230,0.22)'); floorG.addColorStop(1, 'rgba(120,160,230,0)');
      ctx.strokeStyle = 'rgba(140,175,240,0.28)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(cx - 420, botY + 8); ctx.lineTo(cx + 420, botY + 8); ctx.stroke();
      ctx.strokeStyle = floorG; ctx.lineWidth = 1;
      for (let i = -6; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(cx + i * 62, botY + 8); ctx.lineTo(cx + i * 125, botY + 170); ctx.stroke(); }

      // 杯子内壁区域（截锥形水杯）
      const innerHalf = (y) => lerp(halfW - 12, halfW * 0.78, (y - (topY + 12)) / (botY - topY - 24));
      // 杯内水体底色
      const waterG = ctx.createLinearGradient(0, topY, 0, botY);
      waterG.addColorStop(0, `rgba(255,165,80,${0.11 * speedRatio})`);
      waterG.addColorStop(1, `rgba(90,190,255,${0.06 + 0.06 * (1 - speedRatio)})`);
      ctx.fillStyle = waterG;
      ctx.beginPath();
      ctx.moveTo(cx - halfW, topY); ctx.lineTo(cx + halfW, topY);
      ctx.lineTo(cx + halfW * 0.76, botY); ctx.lineTo(cx - halfW * 0.76, botY); ctx.closePath(); ctx.fill();

      // 分子二维弹性碰撞运动（X/Y 双方向镜面反射 + 冷却速度积分）
      const localTime = u * (sc.t1 - sc.t0);
      const tau = tauAt(localTime) * 1.35;
      const heatK = clamp((temp - 28) / 72, 0, 1); // 1=滚烫橙 0=冷蓝
      const cr = Math.round(lerp(120, 255, heatK)), cg = Math.round(lerp(222, 168, heatK)), cb = Math.round(lerp(255, 88, heatK));
      for (const p of cupParticles) {
        const minX = cx - halfW * 0.7, maxX = cx + halfW * 0.7;
        const minY = topY + 24, maxY = botY - 24;
        const px = reflectPos(cx + p.x0 + p.vx * tau, minX, maxX);
        const py = reflectPos(topY + 190 + p.y0 + p.vy * tau, minY, maxY);
        const haloA = 0.45 + 0.3 * heatK;
        glow(ctx, px, py, 15, heatK > 0.6 ? 'orange' : (heatK > 0.25 ? 'gold' : 'cyan'), haloA);
        ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
        ctx.beginPath(); ctx.arc(px, py, 2.6, 0, Math.PI * 2); ctx.fill();
      }

      // 上升的热蒸汽流线（温度高时清晰）
      const steamA = clamp((temp - 30) / 70, 0, 1) * 0.5;
      for (let s = 0; s < 6; s++) {
        const sx = cx - 120 + s * 48;
        const pts = [];
        for (let k = 0; k <= 30; k++) {
          const yy = topY - 10 - k * 5.2;
          pts.push([sx + Math.sin(yy * 0.025 - t * 2.6 + s) * 14, yy]);
        }
        strokeGlow(ctx, pts, 1, 'gold', 1.4, steamA * (0.5 + 0.5 * Math.sin(t * 2 + s)));
      }

      // 玻璃杯轮廓高光
      ctx.save();
      ctx.strokeStyle = 'rgba(210,235,255,0.78)'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - halfW, topY); ctx.lineTo(cx - halfW * 0.76, botY);
      ctx.lineTo(cx + halfW * 0.76, botY); ctx.lineTo(cx + halfW, topY); ctx.stroke();
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(230,245,255,0.85)';
      ctx.beginPath(); ctx.ellipse(cx, topY, halfW, 22, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath(); ctx.ellipse(cx, topY, halfW, 22, 0, 0, Math.PI * 2); ctx.fill();
      // 左侧玻璃高光条
      ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(cx - halfW + 18, topY + 30); ctx.lineTo(cx - halfW * 0.79, botY - 28); ctx.stroke();
      ctx.restore();

      // 向外扩散的热量波纹箭头（环境吸热）
      const outA = Math.sin(u * Math.PI) * 0.75;
      for (const dir of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          const prog = ((u * 2.2 + k / 3) % 1);
          const ox = cx + dir * (halfW + 45 + prog * 190), oy = cy - 40 + k * 55;
          dashedLine(ctx, ox - dir * 40, oy, ox, oy, rgba('cyan', 0.55), 2, [6, 6], outA * (1 - prog));
          text(ctx, dir < 0 ? '←' : '→', ox + dir * 14, oy, 26, rgba('cyan', 1), { alpha: outA * (1 - prog), shadow: false });
        }
      }

      // 右侧温度计与数值面板
      const tx = 1435, ty0 = 430, ty1 = 835;
      dashedLine(ctx, tx, ty0, tx, ty1, 'rgba(180,205,255,0.35)', 4, [1, 0], 1);
      const frac = (temp - 20) / 85;
      const ty = lerp(ty1, ty0, frac);
      ctx.save();
      const tg = ctx.createLinearGradient(0, ty0, 0, ty1);
      tg.addColorStop(0, '#FF9F4D'); tg.addColorStop(0.5, '#F3C969'); tg.addColorStop(1, '#6FE3FF');
      ctx.strokeStyle = tg; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(tx, ty1); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.restore();
      for (let d = 0; d <= 100; d += 20) {
        const yy = lerp(ty1, ty0, (d - 20) / 80);
        dashedLine(ctx, tx - 14, yy, tx + 14, yy, 'rgba(190,210,245,0.5)', 1.5, [1, 0], 1);
        text(ctx, d + '°', tx + 32, yy, 22, 'rgba(200,218,248,0.7)', { align: 'left', font: SERIF_EN, shadow: false });
      }
      flare(ctx, tx, ty, 28, temp > 60 ? 'orange' : 'cyan', 0.95, 0);
      text(ctx, Math.round(temp) + '°C', tx - 40, ty - 28, 46, PALETTE[temp > 60 ? 'orange' : 'cyan'].core, { align: 'right', weight: 700, font: SERIF_EN, glowKey: temp > 60 ? 'orange' : 'cyan' });
      text(ctx, temp > 55 ? '分子热运动剧烈' : (temp > 36 ? '热量持续散失' : '趋于环境温度'), cx, botY + 105, 30, 'rgba(220,232,255,0.88)', { weight: 500 });
    });
  }

  // ---------- 场景 2：低熵晶格 → 高熵无序（第二定律） ----------
  const latticePts = (() => {
    const r = mulberry32(202), arr = [], cols = 19, rows = 11;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      arr.push({
        gx: (i - (cols - 1) / 2) * 58, gy: (j - (rows - 1) / 2) * 54,
        rx: (r() - 0.5) * 1360, ry: (r() - 0.5) * 540,
        ph: r() * 6.28, s1: 0.7 + r() * 1.1, s2: 0.7 + r() * 1.1, r: 2.2 + r() * 1.6
      });
    }
    return arr;
  })();
  function sceneEntropyLattice(ctx, sc, t) {
    const u = clamp((t - sc.t0) / (sc.t1 - sc.t0), 0, 1);
    const ord = 1 - easeInOut(seg(u, 0.12, 0.92)); // 1 = 完全有序, 0 = 高熵
    const cx = 930, cy = 625;
    withCamera(ctx, sc, u, () => {
      // 连接晶格的键线
      if (ord > 0.06) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = rgba('cyan', 0.22 * ord); ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let idx = 0; idx < latticePts.length; idx++) {
          const p = latticePts[idx];
          const k = 1 - ord;
          const x = cx + lerp(p.rx, p.gx, ord) + Math.sin(t * p.s1 + p.ph) * 34 * k;
          const y = cy + lerp(p.ry, p.gy, ord) + Math.cos(t * p.s2 + p.ph) * 30 * k;
          // 右邻与下邻
          if ((idx + 1) % 19 !== 0) {
            const q = latticePts[idx + 1], kq = 1 - ord;
            const qx = cx + lerp(q.rx, q.gx, ord) + Math.sin(t * q.s1 + q.ph) * 34 * kq;
            const qy = cy + lerp(q.ry, q.gy, ord) + Math.cos(t * q.s2 + q.ph) * 30 * kq;
            ctx.moveTo(x, y); ctx.lineTo(qx, qy);
          }
          if (idx + 19 < latticePts.length) {
            const q = latticePts[idx + 19], kq = 1 - ord;
            const qx = cx + lerp(q.rx, q.gx, ord) + Math.sin(t * q.s1 + q.ph) * 34 * kq;
            const qy = cy + lerp(q.ry, q.gy, ord) + Math.cos(t * q.s2 + q.ph) * 30 * kq;
            ctx.moveTo(x, y); ctx.lineTo(qx, qy);
          }
        }
        ctx.stroke(); ctx.restore();
      }
      for (const p of latticePts) {
        const k = 1 - ord;
        const x = cx + lerp(p.rx, p.gx, ord) + Math.sin(t * p.s1 + p.ph) * 34 * k;
        const y = cy + lerp(p.ry, p.gy, ord) + Math.cos(t * p.s2 + p.ph) * 30 * k;
        glow(ctx, x, y, 24, ord > 0.5 ? 'cyan' : (Math.floor(p.ph * 10) % 3 === 0 ? 'gold' : 'violet'), 0.58);
        ctx.fillStyle = ord > 0.5 ? PALETTE.cyan.core : 'rgba(235,230,255,0.95)';
        ctx.beginPath(); ctx.arc(x, y, p.r * 1.15, 0, Math.PI * 2); ctx.fill();
      }
      // 底部熵值曲线（S 随时间单调上升，完整避开底部暗角）
      const gx = 450, gy = 940, gw = 1020, gh = 92;
      dashedLine(ctx, gx, gy, gx + gw + 20, gy, 'rgba(180,200,240,0.45)', 1.5, [1, 0], 1);
      const sPts = [];
      for (let i = 0; i <= 80; i++) {
        const p = i / 80;
        const entropy = 1 - Math.pow(1 - p, 2.2);
        sPts.push([gx + p * gw, gy - entropy * gh]);
      }
      const drawP = easeOut(seg(u, 0.05, 0.95));
      const endPt = strokeGlow(ctx, sPts, drawP, 'gold', 3.6, 1);
      if (endPt) flare(ctx, endPt[0], endPt[1], 34, 'gold', 1, 48);
      text(ctx, '熵 S（混乱度）随时间不断累积  →', gx + gw / 2, gy + 40, 26, 'rgba(243,211,132,0.95)', { weight: 600 });
      text(ctx, ord > 0.6 ? '低熵 · 有序晶格' : (ord > 0.25 ? '结构正在瓦解…' : '高熵 · 无序弥散'), 320, 296, 33, ord > 0.6 ? '#8FE8FF' : '#EAC878', { align: 'left', weight: 600, glowKey: ord > 0.6 ? 'cyan' : 'gold' });
    });
  }

  // ---------- 场景 3：房间不整理就会变乱 ----------
  const blocks = (() => {
    const r = mulberry32(303), arr = [];
    for (let row = 0; row < 4; row++) for (let col = 0; col < 7; col++) {
      arr.push({
        x0: -300 + col * 98, y0: -165 + row * 96,
        x1: (r() - 0.5) * 880, y1: (r() - 0.5) * 480 + 20,
        rot1: (r() - 0.5) * 2.4, delay: r() * 0.32, ph: r() * 6.28,
        c: (row + col) % 3 === 0 ? 'cyan' : 'gold', h: 26 + r() * 26
      });
    }
    return arr;
  })();
  function sceneRoom(ctx, sc, t) {
    const u = clamp((t - sc.t0) / (sc.t1 - sc.t0), 0, 1);
    const cx = 960, cy = 640;
    withCamera(ctx, sc, u, () => {
      // 透视房间轮廓（地板、后墙、透视线）
      ctx.save();
      ctx.strokeStyle = 'rgba(140,175,245,0.26)'; ctx.lineWidth = 1.6;
      ctx.strokeRect(cx - 460, 360, 920, 490);
      ctx.beginPath();
      ctx.moveTo(cx - 620, 965); ctx.lineTo(cx - 460, 850); ctx.lineTo(cx + 460, 850); ctx.lineTo(cx + 620, 965); ctx.closePath();
      ctx.moveTo(cx - 620, 965); ctx.lineTo(cx - 690, 310); ctx.moveTo(cx + 620, 965); ctx.lineTo(cx + 690, 310);
      ctx.stroke();
      for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(cx + i * 105, 850); ctx.lineTo(cx + i * 145, 965); ctx.stroke(); }
      ctx.restore();

      const k = easeInOut(seg(u, 0.08, 0.95));
      for (const b of blocks) {
        const bk = easeInOut(clamp((k - b.delay) / (1 - b.delay), 0, 1));
        const x = cx + lerp(b.x0, b.x1, bk), y = cy + lerp(b.y0, b.y1, bk) + Math.sin(t * 1.6 + b.ph) * 6 * bk;
        const rot = b.rot1 * bk;
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = rgba(b.c, 0.14 + 0.05 * (1 - bk));
        ctx.strokeStyle = rgba(b.c, 0.85); ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.roundRect(-40, -b.h / 2, 80, b.h, 4); ctx.fill(); ctx.stroke();
        // 书脊/文件纹理线
        ctx.strokeStyle = rgba(b.c, 0.4); ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(-28, -b.h / 2 + 7); ctx.lineTo(28, -b.h / 2 + 7); ctx.stroke();
        ctx.restore();
        if (bk > 0.02 && bk < 0.98) glow(ctx, x, y, 36, b.c, 0.16);
      }
      const tidy = Math.round(lerp(96, 18, k));
      text(ctx, `秩序度  ${tidy}%`, 330, 330, 32, tidy > 60 ? '#8FE8FF' : '#EAC878', { align: 'left', weight: 600 });
    });
  }

  // ---------- 场景 4：关系不联系就会越走越远 ----------
  const clusterPts = (() => {
    const r = mulberry32(404), arr = [];
    for (let side = 0; side < 2; side++) for (let i = 0; i < 34; i++) {
      const ang = r() * Math.PI * 2, rad = 45 + Math.sqrt(r()) * 135;
      arr.push({ side, dx: Math.cos(ang) * rad, dy: Math.sin(ang) * rad * 0.8, ph: r() * 6.28, key: i % 5 === 0 ? 'rose' : (side === 0 ? 'cyan' : 'gold') });
    }
    return arr;
  })();
  function sceneDriftApart(ctx, sc, t) {
    const u = clamp((t - sc.t0) / (sc.t1 - sc.t0), 0, 1);
    const sep = easeInOut(seg(u, 0.05, 0.98));
    const A = [lerp(770, 470, sep), lerp(620, 500, sep)];
    const B = [lerp(1150, 1450, sep), lerp(620, 745, sep)];
    const posOf = (p, t) => {
      const base = p.side === 0 ? A : B;
      return [base[0] + p.dx * (1 + 0.35 * sep) + Math.sin(t * 0.8 + p.ph) * 9, base[1] + p.dy * (1 + 0.35 * sep) + Math.cos(t * 0.7 + p.ph) * 9];
    };
    withCamera(ctx, sc, u, () => {
      // 细丝连接（随距离拉远逐根断裂消失）
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const a0 = clusterPts.slice(0, 34), b0 = clusterPts.slice(34);
      for (let i = 0; i < 75; i++) {
        const pa = a0[i % a0.length], pb = b0[(i * 7 + 3) % b0.length];
        const thresh = hash1(i * 13.7);
        const alive = clamp((thresh - u * 0.92) * 5, 0, 1);
        if (alive <= 0.01) continue;
        const p1 = posOf(pa, t), p2 = posOf(pb, t);
        const mx = (p1[0] + p2[0]) / 2, my = (p1[1] + p2[1]) / 2 + 40 * Math.sin(i);
        ctx.strokeStyle = rgba(i % 3 === 0 ? 'gold' : 'cyan', 0.32 * alive);
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.quadraticCurveTo(mx, my, p2[0], p2[1]); ctx.stroke();
      }
      ctx.restore();
      for (const p of clusterPts) {
        const [x, y] = posOf(p, t);
        glow(ctx, x, y, 22, p.key, 0.35);
        ctx.fillStyle = PALETTE[p.key].core;
        ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
      }
      flare(ctx, A[0], A[1], 62, 'cyan', 0.95, 90);
      flare(ctx, B[0], B[1], 62, 'gold', 0.95, 90);
      text(ctx, '你们', A[0], A[1] - 52, 28, '#DFF8FF', { weight: 600 });
      text(ctx, 'TA', B[0], B[1] - 52, 28, '#FFF0C8', { weight: 600, font: SERIF_EN });
    });
  }

  // ---------- 场景 5：自然衰减曲线 vs 持续投入能量的上升曲线 ----------
  function sceneRiseFallCurve(ctx, sc, t) {
    const u = clamp((t - sc.t0) / (sc.t1 - sc.t0), 0, 1);
    const ox = 290, oy = 915, gw = 1360, gh = 445;
    const rawY = (x, kind) => {
      if (kind === 'decay') return 0.88 * Math.exp(-x * 0.32) + 0.06;
      const base = 0.68 * Math.exp(-x * 0.11) + 0.05 + 0.34 * (x / 10);
      const pulses = [[1.5, 0.18, 0.45], [3.8, 0.25, 0.5], [6.2, 0.22, 0.48], [8.4, 0.26, 0.55]];
      let v = base;
      for (const [px, amp, wid] of pulses) v += amp * Math.exp(-Math.pow((x - px) / wid, 2)) * 0.6 + (x > px ? amp * 0.48 * (1 - Math.exp(-(x - px) * 1.4)) : 0);
      return v;
    };
    const maxV = 1.05;
    const yVal = (x, kind) => rawY(x, kind) / maxV;
    const toXY = (x, v) => [ox + (x / 10) * gw, oy - v * gh];
    withCamera(ctx, sc, u, () => {
      // 坐标轴与刻度（全部位于字幕黑带下方）
      dashedLine(ctx, ox, oy, ox + gw + 40, oy, 'rgba(190,210,250,0.55)', 1.8, [1, 0], 1);
      dashedLine(ctx, ox, oy, ox, oy - gh - 35, 'rgba(190,210,250,0.45)', 1.8, [1, 0], 1);
      for (let i = 0; i <= 10; i++) {
        dashedLine(ctx, ox + i * gw / 10, oy, ox + i * gw / 10, oy + 14, 'rgba(190,210,250,0.5)', 1.5, [1, 0], 1);
        text(ctx, String(i), ox + i * gw / 10, oy + 36, 22, 'rgba(190,208,245,0.65)', { font: SERIF_EN, weight: 400, shadow: false });
      }
      text(ctx, '时间 →', ox + gw + 10, oy + 72, 26, 'rgba(200,215,248,0.78)', { align: 'right' });
      text(ctx, '秩序 / 状态', ox - 12, oy - gh - 48, 27, 'rgba(205,220,250,0.88)', { align: 'left' });

      // 放任自流衰减线
      const dPts = [];
      for (let i = 0; i <= 120; i++) dPts.push(toXY((i / 120) * 10, yVal((i / 120) * 10, 'decay')));
      strokeGlow(ctx, dPts, easeOut(seg(u, 0, 0.75)), 'cyan', 2.4, 0.48);
      text(ctx, '放任不管：自然滑向混乱', ox + gw * 0.68, oy - yVal(6.8, 'decay') * gh - 34, 28, 'rgba(150,228,255,0.88)', { weight: 500 });

      // 发光上升主线（带波峰）
      const mPts = [];
      for (let i = 0; i <= 200; i++) mPts.push(toXY((i / 200) * 10, yVal((i / 200) * 10, 'main')));
      const prog = easeInOut(seg(u, 0.02, 0.96));
      const head = strokeGlow(ctx, mPts, prog, 'gold', 4.6, 1);

      const milestones = [
        { x: 1.5, label: '认真学习' }, { x: 3.8, label: '持续练习' },
        { x: 6.2, label: '对抗惰性' }, { x: 8.4, label: '再次投入' }
      ];
      for (const m of milestones) {
        const mx = ox + (m.x / 10) * gw;
        if (prog * 10 >= m.x) {
          const a = clamp((prog * 10 - m.x) * 2.5, 0, 1);
          const my = oy - yVal(m.x, 'main') * gh;
          const labelY = Math.max(345, my - 92);
          dashedLine(ctx, mx, my, mx, labelY + 22, 'rgba(243,201,105,0.6)', 1.6, [4, 5], a);
          text(ctx, m.label, mx, labelY, 29, '#FFE6A8', { alpha: a, weight: 600, glowKey: 'gold' });
          glow(ctx, mx, my, 38, 'gold', 0.65 * a);
        }
      }
      if (head && prog > 0.01 && prog < 0.999) flare(ctx, head[0], head[1], 62, 'gold', 1, 125);
      else if (prog >= 0.999) flare(ctx, head[0], head[1], 50, 'gold', 0.95, 90);
    });
  }

  // ---------- 场景 6：开放系统汲取负熵（薛定谔） ----------
  const negParticles = (() => {
    const r = mulberry32(606), arr = [];
    for (let i = 0; i < 340; i++) {
      const ring = i % 5; // 5 层有序同心环
      const rad = 95 + ring * 44;
      const ang = (Math.floor(i / 5) / 68) * Math.PI * 2 * (1 + ring * 0.03);
      arr.push({
        ang, rad, chaosR: Math.sqrt(r()) * 265, chaosA: r() * Math.PI * 2,
        ph: r() * 6.28, spd: (ring % 2 === 0 ? 1 : -1) * (0.08 + ring * 0.02), key: ring < 2 ? 'gold' : 'cyan'
      });
    }
    return arr;
  })();
  const photons = (() => {
    const r = mulberry32(607), arr = [];
    for (let i = 0; i < 210; i++) arr.push({ off: r(), src: i % 3, speed: 0.22 + r() * 0.2, jitter: (r() - 0.5) * 180, ph: r() * 6.28 });
    return arr;
  })();
  function sceneNegentropy(ctx, sc, t) {
    const u = clamp((t - sc.t0) / (sc.t1 - sc.t0), 0, 1);
    const cx = 990, cy = 640, R = 325;
    const openK = easeInOut(seg(u, 0.22, 0.85)); // 从封闭系统到开放系统
    const orgK = easeInOut(seg(u, 0.28, 0.95));  // 内部从混乱重排为秩序
    const sources = [[260, 390], [1620, 350], [1500, 960]];
    withCamera(ctx, sc, u, () => {
      // 外部能量源（恒星般的光源）
      sources.forEach((s, idx) => {
        const a = 0.45 + 0.55 * seg(u, idx * 0.06, idx * 0.06 + 0.25);
        glow(ctx, s[0], s[1], 220, 'gold', 0.55 * a);
        flare(ctx, s[0], s[1], 72, 'gold', a, 190);
      });

      // 流入的金色负熵光流（外部 → 内部）
      ctx.save();
      for (let sIdx = 0; sIdx < sources.length; sIdx++) {
        const s = sources[sIdx];
        const sa = seg(u, 0.1 + sIdx * 0.05, 0.28 + sIdx * 0.05);
        if (sa <= 0) continue;
        // 流线轨迹线
        for (let l = -2; l <= 2; l++) {
          const pts = [];
          for (let k = 0; k <= 40; k++) {
            const f = k / 40;
            const x = lerp(s[0], cx, f), y = lerp(s[1], cy, f) + Math.sin(f * Math.PI) * (l * 48 + s.jitterOf || 0) + l * 22 * Math.sin(f * Math.PI);
            pts.push([x, y]);
          }
          strokeGlow(ctx, pts, 1, 'gold', 1.2, 0.12 * sa);
        }
      }
      ctx.restore();
      for (const p of photons) {
        const s = sources[p.src];
        const sa = seg(u, 0.12 + p.src * 0.05, 0.3 + p.src * 0.05);
        if (sa <= 0.01) continue;
        const prog = (p.off + t * p.speed) % 1;
        // 沿二次贝塞尔曲线从光源流向中心附近
        const ex = cx + Math.cos(p.ph) * (60 + orgK * 40), ey = cy + Math.sin(p.ph) * (60 + orgK * 40);
        const mx = (s[0] + ex) / 2 + p.jitter, my = (s[1] + ey) / 2 - 80;
        const q = 1 - prog;
        const x = q * q * s[0] + 2 * q * prog * mx + prog * prog * ex;
        const y = q * q * s[1] + 2 * q * prog * my + prog * prog * ey;
        const a = Math.sin(prog * Math.PI) * sa * 0.9;
        glow(ctx, x, y, 22, 'gold', a);
        ctx.fillStyle = `rgba(255,242,200,${a})`;
        ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
      }

      // 系统边界（虚线圆环，随开放而消散）
      const bAlpha = lerp(0.85, 0.12, openK);
      ctx.save();
      ctx.strokeStyle = rgba('cyan', bAlpha); ctx.lineWidth = 2.5; ctx.setLineDash([14, 12]);
      ctx.lineDashOffset = -t * 18;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      text(ctx, openK < 0.45 ? '孤立系统（与外界隔绝）' : '开放系统 · 吸收能量与秩序', cx, cy - R - 38, 29, openK < 0.45 ? 'rgba(160,225,255,0.88)' : '#FFE2A0', { weight: 600 });

      // 系统内部粒子：从混沌弥散重排为旋转的同心环秩序结构
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if (orgK > 0.4) {
        const la = (orgK - 0.4) / 0.6 * 0.22;
        ctx.strokeStyle = rgba('cyan', la); ctx.lineWidth = 1;
        ctx.beginPath();
        for (let ring = 0; ring < 5; ring++) {
          const rr = 95 + ring * 44;
          ctx.moveTo(cx + Math.cos(t * 0.15) * rr, cy + Math.sin(t * 0.15) * rr);
          ctx.arc(cx, cy, rr, 0, Math.PI * 2);
        }
        ctx.stroke();
      }
      ctx.restore();
      for (const p of negParticles) {
        const chaosAng = p.chaosA + t * 0.25 * Math.sin(p.ph);
        const cR = p.chaosR + Math.sin(t * 1.3 + p.ph) * 18 * (1 - orgK);
        const cx1 = cx + Math.cos(chaosAng) * cR, cy1 = cy + Math.sin(chaosAng) * cR;
        const ordAng = p.ang + t * p.spd * (0.6 + orgK);
        const ox1 = cx + Math.cos(ordAng) * p.rad, oy1 = cy + Math.sin(ordAng) * p.rad;
        const x = lerp(cx1, ox1, orgK), y = lerp(cy1, oy1, orgK);
        glow(ctx, x, y, 16, orgK > 0.5 ? p.key : 'violet', 0.45);
        ctx.fillStyle = orgK > 0.5 ? PALETTE[p.key].core : 'rgba(195,200,255,0.85)';
        ctx.beginPath(); ctx.arc(x, y, 2.3, 0, Math.PI * 2); ctx.fill();
      }
      flare(ctx, cx, cy, 70 + orgK * 60, orgK > 0.4 ? 'gold' : 'violet', 0.35 + orgK * 0.65, 120 * orgK);
    });
  }

  // 文字点阵采样缓存
  const textTargetsCache = {};
  function getTextPoints(str, count = 900) {
    const key = str + '_' + count;
    if (textTargetsCache[key]) return textTargetsCache[key];
    const c = document.createElement('canvas'); c.width = 900; c.height = 420;
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.font = `700 300px ${SERIF_ZH}`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(str, 450, 210);
    const img = g.getImageData(0, 0, 900, 420).data;
    const pts = [];
    for (let y = 0; y < 420; y += 4) for (let x = 0; x < 900; x += 4) {
      if (img[(y * 900 + x) * 4 + 3] > 128) pts.push([x - 450, y - 210]);
    }
    // 重采样到固定数量
    const r = mulberry32(777), out = [];
    for (let i = 0; i < count; i++) {
      const p = pts[Math.floor((i / count) * pts.length)] || [0, 0];
      out.push([p[0] + (r() - 0.5) * 3, p[1] + (r() - 0.5) * 3]);
    }
    textTargetsCache[key] = out;
    return out;
  }
  const morphScatter = (() => { const r = mulberry32(808); return Array.from({ length: 1000 }, () => ({ x: (r() - 0.5) * 1500, y: (r() - 0.5) * 620, ph: r() * 6.28 })); })();
  function sceneTextMorph(ctx, sc, t) {
    const u = clamp((t - sc.t0) / (sc.t1 - sc.t0), 0, 1);
    const k = easeInOut(seg(u, 0.02, 0.66));
    const targets = getTextPoints(sc.params && sc.params.text || '秩序', 960);
    withCamera(ctx, sc, u, () => {
      // 背景网格淡入（象征秩序坐标）
      const ga = k * 0.1;
      ctx.save(); ctx.strokeStyle = `rgba(140,220,255,${ga})`; ctx.lineWidth = 1;
      for (let x = 160; x <= 1760; x += 64) { ctx.beginPath(); ctx.moveTo(x, 310); ctx.lineTo(x, 960); ctx.stroke(); }
      for (let y = 310; y <= 960; y += 64) { ctx.beginPath(); ctx.moveTo(160, y); ctx.lineTo(1760, y); ctx.stroke(); }
      ctx.restore();
      for (let i = 0; i < targets.length; i++) {
        const s = morphScatter[i % morphScatter.length], tg = targets[i];
        const stag = clamp((k - (i % 17) * 0.012) / 0.8, 0, 1);
        const kk = easeOut(stag);
        const x = lerp(W / 2 + s.x, W / 2 + tg[0], kk) + Math.sin(t * 1.4 + s.ph) * (1 - kk) * 25;
        const y = lerp(640 + s.y, 640 + tg[1], kk) + Math.cos(t * 1.2 + s.ph) * (1 - kk) * 25;
        glow(ctx, x, y, 12, kk > 0.6 ? 'cyan' : 'gold', 0.35 + 0.3 * kk);
        ctx.fillStyle = kk > 0.6 ? 'rgba(225,252,255,0.95)' : 'rgba(255,225,160,0.9)';
        ctx.fillRect(x - 1.6, y - 1.6, 3.2, 3.2);
      }
      if (sc.params && sc.params.caption) {
        text(ctx, sc.params.caption, W / 2, 955, 32, 'rgba(243,216,150,0.96)', { alpha: smooth(seg(u, 0.4, 0.8)), weight: 600, glowKey: 'gold' });
      }
    });
  }

  // ---------- 场景 8：逆流而上的曲线（把下坠的自己拉起来） ----------
  const rainPts = (() => { const r = mulberry32(909); return Array.from({ length: 260 }, () => ({ x: r() * 1600 + 160, off: r(), spd: 0.18 + r() * 0.22 })); })();
  function sceneClimbCurve(ctx, sc, t) {
    const u = clamp((t - sc.t0) / (sc.t1 - sc.t0), 0, 1);
    const ctrl = [[200, 700], [480, 865], [760, 895], [1050, 760], [1350, 520], [1660, 300]];
    const curve = catmullRom(ctrl, 40);
    withCamera(ctx, sc, u, () => {
      // 向下坠落的灰暗粒子（惯性 / 重力）
      for (const p of rainPts) {
        const prog = (p.off + u * 2.2 * p.spd * 2) % 1;
        const y = 310 + prog * 660, x = p.x;
        const a = Math.sin(prog * Math.PI) * 0.52;
        ctx.strokeStyle = `rgba(165,190,235,${a})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 28); ctx.stroke();
      }
      // 谷底到山顶的基准细线
      strokeGlow(ctx, curve, 1, 'violet', 1.5, 0.2);
      const prog = easeInOut(seg(u, 0.05, 0.94));
      const head = strokeGlow(ctx, curve, prog, 'gold', 5, 1);
      if (head) {
        flare(ctx, head[0], head[1], 76, 'gold', 1, 150);
        // 上坡方向箭头标签
      }
      const end = curve[curve.length - 1];
      flare(ctx, end[0], end[1], 38, 'rose', 0.45 * seg(u, 0.7, 1), 0);
      text(ctx, '自然下坠的惯性 ↓', 390, 335, 29, 'rgba(185,205,245,0.85)', { weight: 500 });
      text(ctx, '向上托举自己', 1470, 385, 35, '#FFE3A1', { alpha: seg(u, 0.45, 0.85), weight: 600, glowKey: 'gold' });
    });
  }

  // ---------- 场景 9：重新连接人与人的星座桥梁 ----------
  const netStars = (() => {
    const r = mulberry32(1010), arr = [];
    for (let i = 0; i < 68; i++) arr.push({ x: 260 + r() * 1400, y: 330 + r() * 590, ph: r() * 6.28, r: 2 + r() * 2.4 });
    return arr;
  })();
  function sceneBridgeStars(ctx, sc, t) {
    const u = clamp((t - sc.t0) / (sc.t1 - sc.t0), 0, 1);
    const L = [440, 640], R = [1480, 610];
    withCamera(ctx, sc, u, () => {
      // 主桥多道发光弧线（双向奔赴）
      for (let k = -3; k <= 3; k++) {
        const p1 = L, p2 = R, mx = (L[0] + R[0]) / 2, my = (L[1] + R[1]) / 2 - 220 + k * 48;
        const pts = [];
        for (let i = 0; i <= 60; i++) {
          const f = i / 60, q = 1 - f;
          pts.push([q * q * p1[0] + 2 * q * f * mx + f * f * p2[0], q * q * p1[1] + 2 * q * f * my + f * f * p2[1]]);
        }
        const pk = k < 0 ? seg(u, 0, 0.5) : seg(u, 0.2, 0.7);
        strokeGlow(ctx, pts, easeOut(pk), k % 2 === 0 ? 'gold' : 'cyan', k === 0 ? 3.6 : 1.8, k === 0 ? 1 : 0.55);
      }
      // 星座网络扩散
      const links = [];
      for (let i = 0; i < netStars.length; i++) {
        for (let j = i + 1; j < netStars.length; j++) {
          const dx = netStars[i].x - netStars[j].x, dy = netStars[i].y - netStars[j].y;
          const d = Math.hypot(dx, dy);
          if (d < 235) links.push([i, j, d]);
        }
      }
      const netProg = seg(u, 0.25, 0.95);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let idx = 0; idx < links.length; idx++) {
        const [i, j, d] = links[idx];
        const on = hash1(idx * 3.1) < netProg;
        if (!on) continue;
        const a = netStars[i], b = netStars[j];
        ctx.strokeStyle = rgba('cyan', (1 - d / 260) * 0.85 * netProg); ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      ctx.restore();
      for (let i = 0; i < netStars.length; i++) {
        const s = netStars[i];
        const lit = seg(netProg, hash1(i * 5.3) * 0.8, hash1(i * 5.3) * 0.8 + 0.2);
        glow(ctx, s.x, s.y, 22, 'cyan', 0.15 + 0.45 * lit);
        ctx.fillStyle = `rgba(230,250,255,${0.5 + 0.5 * lit})`;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      }
      flare(ctx, L[0], L[1], 88, 'gold', 1, 160);
      flare(ctx, R[0], R[1], 88, 'gold', 1, 160);
    });
  }

  // ---------- 场景 10：粒子与人生词群汇聚成螺旋银河（收尾） ----------
  const galaxyPts = (() => {
    const r = mulberry32(1111), arr = [];
    const arms = 4, N = 1750;
    for (let i = 0; i < N; i++) {
      const arm = i % arms;
      const tFrac = Math.pow(r(), 0.78);
      const baseAng = (arm / arms) * Math.PI * 2 + tFrac * 3.5 + (r() - 0.5) * (0.34 + tFrac * 0.42);
      const rad = 22 + tFrac * 590 + (r() - 0.5) * 52 * tFrac;
      arr.push({
        ang: baseAng, rad,
        wideR: 280 + r() * 760, wideA: r() * Math.PI * 2,
        z: r(), key: tFrac < 0.28 ? 'gold' : (arm % 2 === 0 ? 'cyan' : (r() < 0.4 ? 'violet' : 'white')),
        size: 1.2 + r() * 2.4, ph: r() * 6.28
      });
    }
    return arr;
  })();
  const galaxyLabels = ['读书', '早睡', '复盘', '运动', '专注', '热爱', '善意', '行动', '耐心', '勇敢', '思考', '自律', '温柔', '坚持', '好奇心', '创造力'];
  function sceneGalaxy(ctx, sc, t) {
    const u = clamp((t - sc.t0) / (sc.t1 - sc.t0), 0, 1);
    const k = easeOut(seg(u, 0.02, 0.85));
    const cx = 960, cy = 665;
    const rot = t * 0.085;
    withCamera(ctx, sc, u, () => {
      // 银河背景大光晕（保留旋臂层次，核心不过曝）
      glow(ctx, cx, cy, 640, 'violet', 0.22 + 0.1 * k);
      glow(ctx, cx, cy, 390, 'gold', 0.22 + 0.2 * k);
      glow(ctx, cx, cy, 140, 'white', 0.3 + 0.25 * k);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const p of galaxyPts) {
        const scatterR = p.wideR, scatterA = p.wideA + t * 0.12;
        const sx = cx + Math.cos(scatterA) * scatterR, sy = cy + Math.sin(scatterA) * scatterR * 0.62;
        const ang = p.ang + rot + (1 - k) * 1.4;
        const gx = cx + Math.cos(ang) * p.rad, gy = cy + Math.sin(ang) * p.rad * 0.56;
        const x = lerp(sx, gx, k), y = lerp(sy, gy, k);
        const a = 0.35 + 0.65 * (1 - Math.min(1, p.rad / 650)) + 0.15 * Math.sin(t * 2 + p.ph);
        const rr = (PALETTE[p.key] || PALETTE.white).glow;
        ctx.fillStyle = `rgba(${rr[0]},${rr[1]},${rr[2]},${clamp(a, 0.1, 1)})`;
        ctx.beginPath(); ctx.arc(x, y, p.size, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // 沿旋臂环绕的行动词（保持正立，淡入并缓慢外扩）
      const la = smooth(seg(u, 0.15, 0.65)) * (1 - smooth(seg(u, 0.9, 1.0)) * 0.2);
      galaxyLabels.forEach((w, i) => {
        const ang = (i / galaxyLabels.length) * Math.PI * 2 + rot * 0.7 + 0.3;
        const rad = 335 + (i % 3) * 95;
        const x = cx + Math.cos(ang) * rad, y = cy + Math.sin(ang) * rad * 0.55;
        text(ctx, w, x, y, 27, i % 2 === 0 ? 'rgba(255,228,166,0.9)' : 'rgba(195,240,255,0.88)', { alpha: la, weight: 500 });
        flare(ctx, x - 27, y, 15, i % 2 === 0 ? 'gold' : 'cyan', la * 0.8, 0);
      });

      // 明亮核心星爆与衍射十字
      flare(ctx, cx, cy, 95 + 18 * Math.sin(t * 1.3), 'gold', 0.85, 290);
      flare(ctx, cx, cy, 32, 'white', 0.95, 110);
    });
  }

  const SCENES = {
    cup: sceneCup,
    entropy_lattice: sceneEntropyLattice,
    room_decay: sceneRoom,
    drift_apart: sceneDriftApart,
    rise_fall_curve: sceneRiseFallCurve,
    negentropy: sceneNegentropy,
    text_morph: sceneTextMorph,
    climb_curve: sceneClimbCurve,
    bridge_stars: sceneBridgeStars,
    galaxy: sceneGalaxy
  };

  let STORY = { scenes: [], subtitles: [], duration: 54, watermark: '冷檬' };

  function renderFrame(t) {
    drawBackground(ctx, t, STORY.accent || 'blue');
    const cross = STORY.crossfade !== undefined ? STORY.crossfade : 0.38;
    for (let i = 0; i < STORY.scenes.length; i++) {
      const sc = STORY.scenes[i];
      const w0 = sc.t0 - (i === 0 ? 0 : cross / 2);
      const w1 = sc.t1 + (i === STORY.scenes.length - 1 ? 0 : cross / 2);
      if (t < w0 || t > w1) continue;
      let a = 1;
      if (i !== 0) a *= smooth((t - w0) / cross);
      if (i !== STORY.scenes.length - 1) a *= smooth((w1 - t) / cross);
      const fn = SCENES[sc.type];
      if (!fn) continue;
      ctx.save();
      ctx.globalAlpha = a;
      fn(ctx, sc, clamp(t, sc.t0, sc.t1));
      ctx.restore();
    }
    drawOverlays(ctx, STORY, t);
  }

  window.initEngine = function (story) {
    STORY = story || STORY;
    return new Promise(resolve => {
      Promise.all([
        document.fonts.load('700 62px "Noto Serif CJK SC"'),
        document.fonts.load('500 30px "Noto Serif CJK SC"'),
        document.fonts.load('400 31px "Liberation Serif"')
      ]).then(() => document.fonts.ready).then(() => {
        renderFrame(0);
        resolve(true);
      });
    });
  };
  window.renderFrame = renderFrame;
  window.__ENGINE_READY = true;
})();
