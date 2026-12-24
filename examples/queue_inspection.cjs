'use strict';
/**
 * V3 标杆示例（定制 CJS 镜头脚本）：《为什么你排的队，总是最慢的那一队？》
 * 结构：生活痛点开场（0–5.7）→ 钟表光环建立一小时模型（5.7–11.3）→ 时间条次数对比（11.3–20.2）
 *      → 面积直觉与 60 点随机抽样（20.2–32.6）→ 回到公交站生活场景（32.6–41.2）
 *      → 老友聊天框共鸣收尾（41.2–49.6）→ 车灯亮起一起等（49.6–53.6）
 * 知识点：检查悖论 / 长度偏倚抽样（Inspection Paradox）。
 * 可复算模型：发车长间隔 20 分钟、短间隔 10 分钟交替，一小时恰好 2 个长间隔、2 个短间隔；
 *            但随机时刻落在长间隔的概率 = 40 / 60 = 2/3 ≈ 66.7%（而非直觉的 50%）。
 */
module.exports = function (A) {
  const { CN, EN, PI, TAU, sin, cos, abs, min, max, floor, round, s, lin, mix, sat, alpha, at, rect, box, disc, line, arc, type, rich, measure, glow, star, sky, trail, dust, bloom, colors, gold, ivory, blue, mint, rgba } = A;
  const duration = 53.6;
  const captions = [
    [0.00, '为什么你排的队，总是看起来更慢？', "Why is the line you're in always the slowest-looking one?", '看起来更慢'],
    [2.85, '隔壁都走了两趟了，你还站在这儿。', "The next line has moved twice. You're still here.", '还站在这儿'],
    [5.70, '真是因为你天生运气差吗？先别急着认。', "Is it just your bad luck? Don't blame yourself yet.", '运气差'],
    [8.60, '我们先把这件事，换成一段干净的时间。', "Let's turn the frustration into a clean stretch of time.", '干净的时间'],
    [11.30, '假设公交交替按 20 分钟、10 分钟间隔发车。', 'Buses alternate 20-minute and 10-minute headways.', '交替'],
    [14.20, '一小时里，长间隔 2 段、短间隔 2 段，次数一样。', 'In one hour: two long gaps and two short gaps. Same count.', '次数一样'],
    [17.20, '那你随机挑一刻到站，撞上长间隔的机会是多少？', 'Arrive at a random moment. Chance of hitting a long gap?', '随机挑一刻'],
    [20.20, '直觉会猜 50%——毕竟两种间隔的数量一样多。', 'Instinct guesses 50%, because the counts are equal.', '50%'],
    [23.00, '可随机到站，抽的不是“第几段”，而是“哪一秒”。', 'Random arrival picks a moment, not an interval number.', '“哪一秒”'],
    [26.20, '长间隔占了 40 分钟。撒下 60 个随机点。', '40 of the 60 minutes are long gaps. Drop 60 random points.', '40 分钟'],
    [29.40, '60 次到站，40 次落进长间隔：恰好三分之二。', '40 of 60 arrivals land in long gaps: exactly two thirds.', '三分之二'],
    [32.60, '所以不是车针对你，是长间隔更容易被你撞上。', "It's not targeting you. Long gaps are simply easier to hit.", '更容易被你撞上'],
    [35.60, '排队也一样：人越多、停得越久，你越会撞上。', 'Queues work the same way: busier lines last longer to meet.', '停得越久'],
    [38.40, '更何况，站在队尾的你，总忍不住抬头看别人。', 'And from the back of the line, you keep looking sideways.', '看别人'],
    [41.20, '你看得见别人整条的队，却只看得见自己的等待。', 'You see their whole line, and only your own waiting.', '自己的等待'],
    [44.00, '下次再着急，就把眼睛从队伍身上挪开一会儿。', "Next time you're restless, look away from the queue for a while.", '挪开一会儿'],
    [46.80, '车会来的。你可以先松口气。', 'The bus will come. You can let your shoulders drop now.', true],
    [49.60, '车灯亮起来的时候，有人正陪你一起等。', "When headlights glow ahead, someone is waiting with you.", '陪你一起等'],
  ];

  // —— 可复算核验：60 分钟 = 2×1200s + 2×600s ——
  const LONG = 1200, SHORT = 600;
  const intervals = [[0, 1200, 1], [1200, 1800, 0], [1800, 3000, 1], [3000, 3600, 0]]; // 1=长间隔
  const longSeconds = intervals.filter(d => d[2]).reduce((a, d) => a + d[1] - d[0], 0);

  // 固定种子寻找一组恰好 40/60 落在长间隔的 60 次抽样（保证画面计数与理论值完全一致）
  const samples = (() => {
    for (let seed = 202601; seed < 209000; seed++) {
      const r = A.rand(seed), arr = [];
      let hit = 0;
      for (let i = 0; i < 60; i++) {
        const sec = r() * 3600;
        const seg = intervals.find(d => sec >= d[0] && sec < d[1]);
        const isLong = seg[2] === 1;
        if (isLong) hit++;
        arr.push({ sec, xMin: sec / 60, isLong, delay: (i % 20) * 0.07 + floor(i / 20) * 0.05 });
      }
      if (hit === 40) return arr;
    }
    throw new Error('Sampling seed search failed');
  })();

  // 复用插画组件（内部文案与动作均参数化）
  const L = A.life;

  // 1) 开场与回切公交站：共用黄昏街道生活插画，可做平滑镜头推拉
  function drawStreet(t, phase, opts) {
    A.save(() => {
      const z = 1.0 + 0.03 * phase;
      A.c.translate(640, 430); A.c.scale(z, z); A.c.translate(-640, -430);
      L.queue(opts, t, phase, 10);
    });
    dust(t, '#ffe3a3', 32);
  }

  // 2) 发光钟表盘：一小时被拆成 20 / 10 / 20 / 10 四段弧
  const clockSpots = [
    { a0: -PI / 2, a1: -PI / 2 + TAU * (1 / 3), col: gold, label: '20 分钟' },
    { a0: -PI / 2 + TAU * (1 / 3), a1: -PI / 2 + TAU * (1 / 2), col: blue, label: '10 分钟' },
    { a0: -PI / 2 + TAU * (1 / 2), a1: -PI / 2 + TAU * (5 / 6), col: gold, label: '20 分钟' },
    { a0: -PI / 2 + TAU * (5 / 6), a1: -PI / 2 + TAU, col: blue, label: '10 分钟' },
  ];
  function drawClockHour(t, u) {
    sky(t, u);
    const cx = 640, cy = 408, R = 192;
    const build = s(0, 0.55, u);
    for (const r of [R + 28, R + 36, 126]) disc(cx, cy, r, 'rgba(170,205,255,0.20)', 1.2);
    for (let i = 0; i < 60; i++) {
      const a = i * TAU / 60 - PI / 2, r0 = i % 5 === 0 ? R + 10 : R + 16, r1 = R + 24;
      const on = build > i / 60;
      line(cx + r0 * cos(a), cy + r0 * sin(a), cx + r1 * cos(a), cy + r1 * sin(a), on ? (i % 5 ? 'rgba(240,220,175,0.7)' : gold) : 'rgba(150,170,220,0.16)', i % 5 ? 1.4 : 2.6);
    }
    clockSpots.forEach((sp, i) => {
      const p = s(i * 0.12, i * 0.12 + 0.42, build);
      if (p <= 0) return;
      const aEnd = mix(sp.a0, sp.a1, p);
      glow(cx, cy, R * 1.5, sp.col, 0.08);
      arc(cx, cy, R, sp.a0, aEnd, sp.col, 22);
      arc(cx, cy, R, sp.a0, aEnd, rgba('#ffffff', 0.55), 2.4);
      star(cx + R * cos(aEnd), cy + R * sin(aEnd), 7.5, sp.col, 1.1);
      const mid = (sp.a0 + sp.a1) / 2, lx = cx + (R + 68) * cos(mid), ly = cy + (R + 68) * sin(mid);
      alpha(s(i * 0.12 + 0.2, i * 0.12 + 0.5, build), () => type(sp.label, lx, ly, 25, sp.col, CN, 700, 'center', 130));
    });
    // 中央小时读数与柔和呼吸光
    glow(cx, cy, 180, gold, 0.22 + 0.06 * sin(t * 2));
    type('1 小时', cx, cy - 22, 48, ivory, CN, 700, 'center', 220);
    type('60 分钟', cx, cy + 38, 30, gold, CN, 600, 'center', 200);
    dust(t, '#ffe7a8', 50);
  }

  // 3) 时间条与面积直觉（x ∈ [140, 920]，右侧面板 x ≈ 1060）
  const X0 = 140, X1 = 920, PW = X1 - X0;
  const xOfMin = m => X0 + (m / 60) * PW;
  const blocks = [
    { m0: 0, m1: 20, long: true }, { m0: 20, m1: 30, long: false },
    { m0: 30, m1: 50, long: true }, { m0: 50, m1: 60, long: false },
  ];
  function drawTimelineMath(t, t0, u, mode) {
    // mode: 'bar' (次数一样多) 或 'area' (长间隔占据更多时间面积)
    sky(t, t * 0.4);
    // 底部干净刻度线
    const baseY = 556;
    const barGrow = s(0, 0.28, u);
    line(X0, baseY, X0 + PW * barGrow, baseY, 'rgba(210,228,255,0.7)', 2);
    for (let m = 0; m <= 60; m += 10) {
      const x = xOfMin(m);
      alpha(s(0, 0.2, u), () => {
        line(x, baseY, x, baseY + 9, 'rgba(210,228,255,0.6)', 1.5);
        type(m + ' 分', x, baseY + 30, 20, '#c8d7f3', CN, 500);
      });
    }
    const areaMorph = s(23.0, 24.3, t); // 从等高水平条平滑长高为面积柱（高度正比于分钟数）

    blocks.forEach((b, i) => {
      const appear = s(i * 0.08, i * 0.08 + 0.22, u), x0 = xOfMin(b.m0), x1 = xOfMin(b.m1);
      if (appear <= 0) return;
      const bw = (x1 - x0 - 6) * appear;
      const flatH = mode === 'bar' ? 68 : mix(68, 168, areaMorph); // bar 模式保持等高，23s 后进入面积对比
      const h = (b.long ? mix(flatH, 260, areaMorph) : mix(flatH, 130, areaMorph));
      // 修正：bar 模式下全部为等高 68，area 模式下 20 分钟=260 高、10 分钟=130 高（严格 2:1）
      const targetH = mix(68, b.long ? 260 : 130, areaMorph);
      const yTop = baseY - targetH;
      const col = b.long ? gold : blue;
      box(x0 + 3, yTop, bw, targetH, A.lg(0, yTop, 0, baseY, b.long ? 'rgba(255,197,98,0.34)' : 'rgba(130,184,255,0.28)', b.long ? 'rgba(255,197,98,0.14)' : 'rgba(130,184,255,0.10)'), rgba(col, 0.78), 1.8, 6);
      glow(x0 + bw / 2 + 3, yTop + targetH / 2, bw * 1.4, col, 0.14);
      star(x1 - 3, yTop, 5 * appear, col, 0.9);
      alpha(s(0.08, 0.3, u), () => {
        // 字标放进柱体内部，给落在顶边线上的随机光点留出干净空间
        type(b.long ? '20 分钟' : '10 分钟', x0 + (x1 - x0) / 2, yTop + 32, 24, ivory, CN, 700, 'center', x1 - x0 - 18);
      });
      // 11.3–20.2s 的“段数计数”标签：次数各 2 段一目了然
      alpha(1 - areaMorph, () => {
        type('第 ' + (i + 1) + ' 段', x0 + (x1 - x0) / 2, baseY + 64, 22, ivory, CN, 500);
      });
    });

    // 次数对比徽章（14.2–20.2s 出现，面积阶段退场）
    const countAlpha = s(14.2, 15.0, t) * (1 - s(22.4, 23.2, t));
    if (countAlpha > 0) {
      alpha(countAlpha, () => {
        box(180, 204, 310, 50, 'rgba(255,197,98,0.1)', 'rgba(255,197,98,0.5)', 1.3, 25);
        type('长间隔段数：2 次', 335, 229, 24, gold, CN, 700);
        box(545, 204, 310, 50, 'rgba(130,184,255,0.1)', 'rgba(130,184,255,0.5)', 1.3, 25);
        type('短间隔段数：2 次', 700, 229, 24, blue, CN, 700);
      });
    }

    // 17.2s 的试探性随机落点（小范围预热）
    const probeP = s(17.2, 20.0, t) * (1 - s(22.5, 23.1, t));
    if (probeP > 0) {
      const r = A.rand(99);
      for (let i = 0; i < 8; i++) {
        const mPos = r() * 60, p = s(i * 0.06, i * 0.06 + 0.12, probeP);
        const x = xOfMin(mPos), y = mix(250, baseY - 68, p);
        if (p > 0) { glow(x, y, 36, gold, 0.45); star(x, y, 4.5, gold, 0.7); }
      }
    }

    // 20.2s 的直觉 50% 卡片（右侧）
    const guessA = s(20.2, 20.8, t) * (1 - s(22.4, 23.0, t));
    if (guessA > 0) {
      alpha(guessA, () => {
        type('直觉猜测', 1060, 300, 25, '#d4def5', CN, 600);
        glow(1060, 402, 170, gold, 0.22);
        type('50%', 1060, 394, 82, ivory, EN, 500);
        type('？', 1148, 348, 42, gold, CN, 700);
        type('因为段数各占一半', 1060, 466, 22, '#c8d7f3', CN, 500, 'center', 250);
      });
    }

    // 26.2s 起：60 个随机点沿面积高度落下，点亮长间隔/短间隔
    const dropAll = s(26.2, 28.9, t);
    let landedLong = 0;
    if (t >= 26.15) {
      for (const pnt of samples) {
        const p = s(26.2 + pnt.delay, 26.72 + pnt.delay, t);
        if (p <= 0) continue;
        const x = xOfMin(pnt.xMin);
        const targetTop = baseY - (pnt.isLong ? mix(68, 260, areaMorph) : mix(68, 130, areaMorph));
        const y = mix(236, targetTop - 6, p * p); // 重力加速下落
        const col = pnt.isLong ? gold : blue;
        if (p >= 1) {
          if (pnt.isLong) landedLong++;
          disc(x, targetTop - 7, 4.4, col);
          if (pnt.isLong) bloom(x, targetTop - 7, 20, col, 0.45);
        } else {
          trail(k => [x, mix(236, targetTop - 6, k * k)], p, col, 2.2, 4.2, max(0, p - 0.28));
        }
      }
    }
    // 右侧揭示结果：三分之二 / 66.7%
    const resA = s(28.9, 29.6, t);
    if (resA > 0) {
      alpha(resA, () => {
        type('长间隔时间占比', 1062, 268, 24, '#d4def5', CN, 600);
        glow(1062, 360, 190, gold, 0.32 * resA);
        type('66.7%', 1062, 358, 74, gold, EN, 600, 'center', 290);
        type('2/3 = 40 分钟 ÷ 60 分钟', 1062, 426, 22, ivory, CN, 600, 'center', 290);
        // 实时命中计数胶囊
        box(966, 456, 192, 48, 'rgba(255,197,98,0.12)', 'rgba(255,197,98,0.55)', 1.3, 24);
        type('命中长间隔 ' + landedLong + '/60', 1062, 480, 23, gold, CN, 700);
      });
    }
  }

  function chatAt(tLocal) {
    return L.chat({
      title: '晚风老友  ( 2 )', meChar: 0,
      messages: [
        { sender: 0, text: '又卡在路上了？', at: 0.25 },
        { sender: 'me', text: '嗯，总觉得别人的队更快。', at: 1.15 },
        { sender: 0, text: '别数时间了，看看右边的晚霞。', at: 3.0 },
        { sender: 'me', text: '看到了，今晚的云真好看。', at: 5.65 },
      ],
    }, tLocal, lin(0, 8.4, tLocal), 8.4);
  }

  function draw(t) {
    const FLARES = [5.7, 32.6, 41.2, 49.6];
    if (t < 5.7) {
      drawStreet(t, s(0, 5.7, t), { sign: '星河路', otherSign: '快线口', count: 10, otherCount: 3, drainOther: true, busName: '快线', label: '' });
    } else if (t < 11.3) {
      drawClockHour(t, lin(5.7, 11.3, t));
    } else if (t < 32.6) {
      // 11.3–23s areaMorph=0 为等高横条（突出“段数各半”），23–24.3s 平滑长高为面积柱
      drawTimelineMath(t, 11.3, lin(11.3, 32.6, t), 'area');
    } else if (t < 41.2) {
      drawStreet(t, lin(32.6, 41.2, t), { sign: '星河路', otherSign: '快线口', count: 11, otherCount: 3, drainOther: true, busName: '快线', label: '' });
      alpha(s(35.6, 36.3, t), () => {
        box(902, 266, 236, 46, 'rgba(20,16,36,0.82)', 'rgba(255,197,98,0.7)', 1.4, 23);
        type('长队停留更久 · 更易撞上', 1020, 289, 21, gold, CN, 700, 'center', 216);
        box(248, 236, 190, 44, 'rgba(20,16,36,0.8)', 'rgba(130,184,255,0.6)', 1.3, 22);
        type('短队人少 · 先走', 343, 258, 21, blue, CN, 700);
      });
    } else if (t < 49.6) {
      chatAt(t - 41.2);
    } else {
      drawStreet(t, lin(49.6, 53.6, t), { sign: '星河路', otherSign: '快线口', count: 10, otherCount: 3, busLane: 'mine', busName: '回家线', label: '车灯亮了，慢慢走过去就好。' });
    }
    // 四个跨媒介衔接点统一叠金色柔光大光斑，实现 match-cut 质感
    for (const ft of FLARES) {
      const center = ft + 0.04;
      A.flareCut(t, center, 0.46, 640, 410, 1.05);
    }
  }

  function check() {
    if (longSeconds !== 2400) throw Error('模型自检失败：长间隔总时长应为 2400 秒');
    if (samples.length !== 60 || samples.filter(p => p.isLong).length !== 40) throw Error('抽样自检失败：样本命中数须恰好为 40/60');
    const nLong = intervals.filter(d => d[2] === 1).length, nShort = intervals.filter(d => d[2] === 0).length;
    if (nLong !== nShort || nLong !== 2) throw Error('模型自检失败：长短间隔次数必须各为 2 次');
  }

  return { title: '为什么你排的队，总是最慢的那一队？', duration, captions, draw, check };
};
