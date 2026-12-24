'use strict';
// 生活具象场景组件：所有内部文案与动作均按本地时间/参数驱动，可直接被 JSON 或定制 CJS 调用。
module.exports = function (A) {
  const { W, H, CN, EN, UI, PI, TAU, sin, cos, abs, min, max, floor, round, lg, radial, at, alpha, s, lin, mix, mod, sat,
    disc, rect, box, strokeRect, arc, poly, pathD, line, type, measure, glow, star, layer, stamp, sky, trail, dust, colors, gold, ivory, blue, mint, rose } = A;
  const art = require('./art_base.cjs')(A);
  const styles = ['#ffc864', '#84d4ff', '#77dfc8', '#ffaaa6'];

  function pillLabel(str, y = 642, col = ivory) {
    if (!str) return;
    const w = Math.min(1100, measure(str, 26, CN, 600) + 56);
    box(640 - w / 2, y - 25, w, 50, 'rgba(8,14,32,0.72)', 'rgba(255,214,140,0.22)', 1, 25);
    type(str, 640, y, 26, col, CN, 600, 'center', w - 28);
  }

  function calendar(o, t, u) {
    const same = s(0.21, 0.79, u), gap = 240 - 46 * same, txt = (o.month || 5) + ' 月 ' + (o.day || 18) + ' 日';
    const month = o.month || 5, day = o.day || 18;
    for (const i of [0, 1]) {
      const side = i ? 1 : -1, k = 1 + 0.06 * same, x = 640 + gap * side;
      at(x, 398 + 8 * sin(t * 2 + i), () => {
        const z = i ? blue : gold;
        glow(0, 0, 215, z, 0.38);
        for (let m = 3; m >= 0; m--) rect(-132 + m * 3, -131 + m * 3, 266, 278, m ? '#cbad94' : lg(0, -146, 0, 160, '#fffbe7', '#ffdeaf'), 15);
        rect(-132, -131, 266, 82, i ? '#3076aa' : '#c65835', 14); rect(-132, -85, 266, 35, i ? '#3076aa' : '#c65835');
        for (const d of [-1, 1]) { disc(74 * d, -108, 9, '#36253f'); rect(74 * d - 5, -153, 10, 49, lg(74 * d - 5, 0, 74 * d + 5, 0, '#595272', '#fffbd1', '#9e888b'), 5); }
        type(month + ' 月', 0, -85, 29, ivory, CN, 700);
        if (u < 0.21 && i) type('?', 0, 29, 108, '#322337', EN, 700);
        else type(String((u < 0.414 && i) ? (1 + floor(mod(t * 13, 28))) : day), 0, 27, 107, '#372439', EN, 700);
        const d = s(0.414, 0.60, u);
        if (d > 0) at(0, 21, () => arc(0, 0, 73, -1.24, -1.24 + 6.48 * d, '#d44232', 5.2), -0.16, 1, 0.73);
        art.avatar(i, -68, 106, 31, t, true);
        type((o.tags && o.tags[i]) || ['你', '同桌'][i], 32, 105, 24, '#342035', CN, 700, 'center', 125, 0.35);
      }, side * (0.09 - 0.07 * same), k);
    }
    alpha(s(0.42, 0.59, u), () => { star(640, 420, 9, gold); pillLabel(o.label || (txt + ' · 同一天'), 618); });
  }

  function cake(o, t, u) {
    const z = A.rand(544), reveal = s(0, 0.36, u), blow = s(0.72, 0.83, u);
    art.city(t, 60);
    glow(640, 462, 440, '#ff9160', 0.62);
    for (let i = 0; i < 25; i++) {
      const x = 70 + i * 47.5, y = 176 + 52 * sin(PI * i / 24);
      if (i) line(x - 47.5, 176 + 52 * sin(PI * (i - 1) / 24), x, y, '#e5be8580', 1.25);
      line(x, y, x, y + 15, '#b68d5d', 1.5); if (i % 2) star(x, y + 19, 3.7 + sin(t * 2 + i) * 0.66, gold, 0.46); else disc(x, y + 17, 3, ivory);
    }
    for (let i = 0; i < 4; i++) {
      const x = [202, 375, 905, 1078][i], y = 403 + 51 * abs(i - 1.5) + 11 * sin(t * 2 + i);
      art.avatar(i, x, y, 62 + 8 * sin(2 * t + i), t, true);
    }
    disc(640, 757, 782, lg(0, 540, 0, 730, '#bd7346', '#753239'), 0, 184);
    at(640, 551 + (1 - reveal) * 80, () => {
      disc(0, 52, 221, '#5e3028ab', 0, 40); disc(0, 41, 209, '#eb9c70', 0, 40); disc(0, 33, 211, '#fff7d7', 0, 39);
      for (let j = 0; j < 2; j++) {
        const r = j ? 133 : 172, y = j ? -120 : -52;
        rect(-r, y, 2 * r, 73, lg(-r, 0, r, 0, '#da735a', '#ffe1ac', '#ffb178', '#ed7960'), 4);
        disc(0, y + 72, r, '#f3a874', 0, 23); disc(0, y + 62, r, '#fff0c4', 0, 22);
        disc(0, y, r, lg(-r, 0, r, 0, '#ffc78c', '#fff9dc', '#ffd59a'), 0, 22);
        if (!j) for (const d of [-1, 1]) disc(d * 151, y, 12, '#cf3943', 0, 14);
      }
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 40, y = -166 - 12 * cos(2 * i), z2 = colors[i % 4];
        rect(x - 6, y, 12, -118 - y, z2, 3);
        for (let j = 0; j < 3; j++) line(x - 6, y + 12 * j + 6, x + 6, y + 12 * j + 1, '#ffefd6', 3);
        line(x, y, x, y - 10, '#39243d', 2.1);
        alpha(1 - blow, () => at(x, y - 10, () => {
          glow(0, -11, 69, '#ffb42e', 0.89); pathD('M0 2 C-18 0 -10 -16 1 -33 C0 -16 18 -4 0 2Z', '#ffc237'); disc(0, -6, 5, '#fff9c9', 0, 9);
        }, 0.15 * sin(t * 5 + i), 1, 0.97 + 0.17 * sin(t * 8 + i)));
        if (blow > 0.04) alpha(0.47 * blow * (1 - s(0.91, 1, u)), () => pathD('M' + x + ' ' + (y - 11) + ' q-16 -18 0 -32 t7 -34', '#fff0d8', 2));
      }
    }, 0, 0.87 + 0.06 * reveal);
    for (let i = 0; i < 86; i++) {
      const x = mod(z() * 1280 + sin(2 * t + i) * 30, 1280), y = mod(z() * 740 + t * (40 + 61 * z()), 766);
      at(x, y, () => rect(-2, -4, 4, 9, colors[i % 4], 1), i + t * (1 + z()), 0.38 + z() * 0.64);
    }
    pillLabel(o.label || '把愿望留在今天', 644);
  }

  // 通用群聊/私聊气泡：支持逐字打字、改消息（editText）、自动向上滚动、可选金色轨迹汇聚收尾。
  function chat(o, tLocal, u, dur = 8) {
    sky(tLocal, u * 3, 'chat-space');
    A.save(() => {
      A.c.globalAlpha = 1;
      art.city(tLocal, 0.15 * H * (1 - s(0, 0.2, u)));
    });
    const title = o.title || '老同学  ( 4 )';
    type(title, 640, 202, 25, '#c6d4ed', CN, 600, 'center', 480);
    line(250, 202, max(250, 640 - measure(title, 25, CN, 600) / 2 - 24), 202, '#d0e0fc56', 1);
    line(min(1030, 640 + measure(title, 25, CN, 600) / 2 + 24), 202, 1030, 202, '#d0e0fc56', 1);

    const msgs = (o.messages && o.messages.length ? o.messages : [{ sender: 0, text: '改天聚聚？' }, { sender: 'me', text: '周六七点，老地方？' }, { sender: 1, text: '行，我调个班！' }]).slice(0, 6);
    const n = msgs.length, span = max(2, dur);
    const startTimes = msgs.map((m, i) => m.at !== undefined ? m.at : 0.35 + i * ((span * 0.72) / max(1, n - 1)));
    const layout = [];
    let cursorY = 278;
    for (let i = 0; i < n; i++) {
      const m = msgs[i];
      const isMe = m.sender === 'me' || m.sender === -1 || Number(m.sender) === -1;
      const who = isMe ? 4 : (Number(m.sender) || 0) % 4;
      const full = (m.editText && tLocal >= (m.editAt !== undefined ? m.editAt : startTimes[i] + 1.8)) ? m.editText : m.text;
      const fullW = Math.min(760, measure(full, 32, CN, 650) + 54);
      const h = 66, gap = 84;
      const y = cursorY + h / 2;
      layout.push({ m, isMe, who, x: isMe ? 905 : 375, dir: isMe ? -1 : 1, full, fullW, y, gap });
      cursorY += gap;
    }
    // 当消息增多超出舞台下部时平滑向上滚动，保证最新气泡完整可见
    const shownUntil = startTimes.findIndex(st => tLocal < st);
    const activeIdx = shownUntil === -1 ? n - 1 : max(0, shownUntil - 1);
    const targetBottom = layout[min(n - 1, activeIdx)].y + 36;
    const scroll = max(0, targetBottom - 618);
    const scrollNow = scroll;

    alpha(s(0, 0.18, u), () => {
      for (let i = 0; i < n; i++) {
        const L = layout[i], st = startTimes[i];
        if (tLocal < st) continue;
        const p = A.pop(lin(st, st + 0.42, tLocal)), f = lin(st, st + 0.2, tLocal);
        const y = L.y - scrollNow;
        if (y < 150 || y > 700) continue;
        // 打字 / 改文案逻辑
        let visible = '';
        if (L.m.editText && tLocal >= (L.m.editAt !== undefined ? L.m.editAt : st + 1.8)) {
          const e0 = L.m.editAt !== undefined ? L.m.editAt : st + 1.8, e1 = e0 + 0.9, e2 = e1 + min(1.4, 0.12 * L.m.editText.length);
          if (tLocal < e1) visible = L.m.text.slice(0, floor(L.m.text.length * (1 - lin(e0, e1, tLocal))));
          else visible = L.m.editText.slice(0, floor(L.m.editText.length * lin(e1, e2, tLocal)));
        } else {
          visible = L.m.text.slice(0, floor(L.m.text.length * lin(st + 0.12, st + 0.12 + min(1.4, 0.11 * L.m.text.length), tLocal)));
        }
        const curTarget = (visible.length / max(1, L.full.length)) * L.fullW;
        const w = max(78, mix(curTarget, L.fullW, 0.35 * p));
        const col = L.isMe ? gold : styles[L.who], colStroke = L.isMe ? 'rgba(255,197,98,0.92)' : A.rgba(styles[L.who], 0.87);
        const cx = L.isMe ? 1030 - w / 2 : 250 + w / 2;
        const dir = L.isMe ? -1 : 1;
        const avX = L.isMe ? 1118 : 162;
        art.avatar(L.isMe ? (o.meChar !== undefined ? o.meChar : 0) : L.who, L.isMe ? 1118 : 162, y, 32 * p, tLocal + i, true);
        alpha(f, () => {
          A.save(() => {
            at(cx, y, () => {
              A.box(-w / 2, -32, w, 64, L.isMe ? 'rgba(46,33,18,0.94)' : 'rgba(12,23,49,0.93)', colStroke, 1.5, 16);
              glow(-dir * (w / 2 - 25), 0, 100, col, 0.13, 0.52);
              if (visible) type(visible, -w / 2 + 26, 1, 32, ivory, CN, 650, 'left', w - 46);
              const typingActive = tLocal > st && (tLocal < st + 0.25 + min(1.4, 0.11 * L.m.text.length) || (L.m.editText && tLocal < (L.m.editAt !== undefined ? L.m.editAt : st + 1.8) + 2.5));
              if (typingActive && sin(tLocal * 14) > -0.6) {
                const tw = visible ? measure(visible, 32, CN, 650) : 0;
                line(min(w / 2 - 16, -w / 2 + 26 + tw + 5), -16, min(w / 2 - 16, -w / 2 + 26 + tw + 5), 17, col, 2.3);
              }
            });
          });
        });
      }
      // 可选：多条消息化作光丝汇聚到中心金色光斑（情绪升维）
      const conv = o.converge ? s(span * 0.82, span * 0.97, tLocal) : 0;
      if (conv > 0) {
        for (let i = 0; i < n; i++) {
          const L = layout[i], sx = L.x, sy = L.y - scrollNow, z = L.isMe ? gold : styles[L.who];
          const f = k => [mix(sx, 640, k) + sin(k * PI) * (i % 2 ? -1 : 1) * 150, mix(sy, 432, k) - sin(k * PI) * 90];
          trail(f, conv, z, 2.6, conv >= 1 ? 0 : 6, max(0, conv - 0.6));
        }
        glow(640, 432, 560 * conv, gold, 0.7 * conv); glow(640, 432, 340 * conv, ivory, 0.75 * conv);
      }
    });
  }

  // 通用纸面卡片（备忘录/课程表/错题本/手账），内部文字完全可改，动作由本地进度 u 驱动。
  function card(o, tLocal, u) {
    const bg = layer('desk-bg', W, H, () => {
      const r = A.rand(98727);
      rect(0, 0, W, H, lg(20, 0, 824, 720, '#512435', '#a75230', '#d3843e', '#764035'));
      for (let j = 0; j < 8; j++) { rect(0, j * 103 - 2, W, 3, '#441c2580'); rect(0, j * 103 + 2, W, 1, '#ffc46e7d'); }
      for (let i = 0; i < 1400; i++) {
        const x = r() * 1280, y = r() * 720, w = r() * 260;
        pathD('M' + x + ' ' + y + ' q' + w * 0.4 + ' -3 ' + w + ' 0', i % 2 ? '#ffbd611a' : '#50192b26', r() * 1.6 + 0.1);
      }
    });
    stamp(bg);
    const bookTitle = o.bookTitle || '生活纪念册';
    at(92, 440, () => {
      for (let j = 0; j < 4; j++) { rect(-134 + j * 3, -210 + j * 15, 286, 446, '#38162455', 5); rect(-131 + j * 3, -212 + j * 16, 282, 436, '#733025', 4); rect(-128 + j * 3, -206 + j * 16, 278, 426, '#f7d69a', 5); }
      box(-132, -230, 290, 438, lg(0, -230, 0, 208, '#32404a', '#22333d'), null, 0, 6);
      type(bookTitle.slice(0, 8), 12, -102, 30, '#ffe199', CN, 700, 'center', 235);
      star(12, 40, 9, '#ffd789', 0.7);
    }, -0.25);
    glow(920, 211, 750, '#ffbc62', 0.72);
    const angle = -0.062 + 0.006 * tLocal, k = 0.92 + 0.025 * u;
    at(655, 438 - tLocal * 1.4, () => {
      rect(-417, -217, 858, 483, '#40182555', 5);
      box(-425, -229, 846, 474, lg(-335, -241, 386, 233, '#ffedb3', '#fff1cd', '#f9d490'), null, 0, 4);
      const ink = '#583834';
      type(o.title || '备忘录', 0, -181, 45, ink, CN, 700, 'center', 340);
      if (o.sub !== '') type(o.sub || '日常手记', -365, -162, 19, ink, CN, 600, 'left', 220);
      const rows = Array.isArray(o.rows) ? o.rows.slice(0, 5) : [];
      const cols = Array.isArray(o.cols) ? o.cols.slice(0, 5) : null;
      if (cols && cols.length) {
        const cw = 156, x0 = -350;
        cols.forEach((cName, i) => type(cName, x0 + cw * (i + 0.5), -112, 23, ink, CN, 700, 'center', cw - 12));
        rows.forEach((r, j) => {
          const arr = Array.isArray(r) ? r : String(r).split(' ');
          const y = -54 + j * 52;
          line(-366, y - 26, 366, y - 26, '#9b704e', 1);
          arr.slice(0, cols.length).forEach((cell, i) => type(cell, x0 + cw * (i + 0.5), y, 22, '#654638', CN, 600, 'center', cw - 14));
        });
      } else {
        rows.forEach((r, j) => {
          const y = -116 + j * 52;
          line(-356, y + 24, 356, y + 24, '#9b704e66', 1.2);
          const p = s(0.05 + j * 0.06, 0.28 + j * 0.06, u);
          const txt = String(r);
          type(txt.slice(0, ceilBy(txt.length, p)), -342, y, 26, '#4e3433', CN, 600, 'left', 692);
        });
      }
      const footLabel = o.footerLabel !== undefined ? o.footerLabel : '放学后';
      const footText = o.footer || '';
      const fy = 188;
      rect(-384, fy - 28, 768 * s(0.26, 0.44, u), 54, '#ffb74270', 5);
      if (footLabel) type(footLabel, -342, fy, 24, ink, CN, 700, 'left', 170);
      const reveal = lin(0.32, 0.64, u), shown = footText.slice(0, floor(footText.length * reveal));
      type(shown, footLabel ? -150 : -342, fy, 33, '#a6382a', CN, 700, 'left', footLabel ? 512 : 690);
      const cp = s(0.64, 0.88, u);
      if (cp > 0 && footText) {
        const startX = footLabel ? -150 : -342, textW = Math.min(footLabel ? 512 : 690, measure(footText, 33, CN, 700));
        const cx = startX + textW / 2, rx = textW / 2 + 26;
        A.c.save(); A.c.strokeStyle = '#bf3e2e'; A.c.lineWidth = 5.2;
        A.c.beginPath(); A.c.ellipse(cx, fy - 1, rx, 31, -0.012, -1.55, -1.55 + 6.68 * cp); A.c.stroke(); A.c.restore();
      }
      for (let i = 0; i < 4; i++) star(268 + 42 * i, fy + 7 * sin(i), 5.5 * s(0.72 + 0.03 * i, 0.84 + 0.03 * i, u), colors[i]);
    }, angle, k);
    // 右侧铅笔与纸飞机
    at(1110 + 3 * tLocal, 474, () => {
      rect(5, -197, 33, 485, '#5f292688', 6);
      box(-13, -202, 30, 449, lg(-13, 0, 17, 0, '#a3351d', '#ffbc35', '#ca5021'), null, 0, 4);
      poly([-13, -201, 2, -266, 17, -201], '#ffe4a2'); poly([-3, -249, 2, -266, 7, -249], '#4a3036');
      rect(-14, 180, 32, 31, '#ae8571', 2); rect(-14, 211, 32, 37, '#cc6561', 5);
    }, 0.36);
    at(1120, 190, () => art.plane(-7, 0, 1.3, 0.36), 0.4);
    for (let i = 0; i < 3; i++) poly([-240 + i * 621 + tLocal * 6, 0, -162 + i * 621 + tLocal * 6, 0, -584 + i * 621 + tLocal * 6, 720, -664 + i * 621 + tLocal * 6, 720], '#62243a22');
    glow(963, 235, 550, '#ffdc87', 0.34); dust(tLocal + 1, '#fff7c9', 60);
    if (o.label) pillLabel(o.label, 642);
  }
  function ceilBy(len, p) { return floor(max(0, min(1, p)) * len + 0.0001); }

  // 双人/双人以上全身侧面小人（用于排队场景），风格与放学插画一致
  function sidePerson(x, y, k, i, walk = 0, highlight = false) {
    at(x, y, () => {
      const z = highlight ? '#ffbe55' : styles[i % 4];
      if (highlight) { glow(0, -28, 54, gold, 0.22); A.c.save(); A.c.fillStyle = 'rgba(255,197,98,0.32)'; A.c.beginPath(); A.c.ellipse(0, 0, 26, 6.5, 0, 0, TAU); A.c.fill(); A.c.restore(); }
      line(-5, -36, -7 + walk * 8, 0, '#2b2238', 8); line(5, -36, 8 - walk * 8, 0, '#2b2238', 8);
      box(-15, -68, 30, 36, lg(-15, -68, 15, -32, z, '#b97943'), null, 0, 9);
      rect(-14, -44, 28, 16, '#473651', 6);
      disc(0, -83, 14, '#32223a');
      disc(-10, -95, 6, '#432c42');
      box(-15, -86, 30, 20, '#4d3042', null, 0, 6);
      arc(2, -82, 14, -1.2, 0.5, '#ffe0a3', 1.6);
      line(12, -58, 18 + walk * 5, -38, z, 8);
    }, 0.012 * sin(walk), k, k);
  }
  function rgbaHex(h, a) { return A.rgba(h, a); }

  // 排队/等公交场景：side = 黄昏街道双队对比插画；top = 深蓝星空俯瞰队列点阵。
  function queue(o, tLocal, u, dur = 8) {
    const mode = o.mode || 'side';
    const count = Math.max(1, Math.min(18, o.count !== undefined ? o.count : 9));
    const otherCount = Math.max(1, Math.min(18, o.otherCount !== undefined ? o.otherCount : 3));
    if (mode === 'top') {
      sky(tLocal, u);
      const lanes = [{ y: 340, n: count, col: gold, name: o.labelA || '这一队' }, { y: 510, n: otherCount, col: mint, name: o.labelB || '另一队' }];
      for (const L of lanes) {
        line(170, L.y, 1120, L.y, 'rgba(150,190,255,0.22)', 2);
        rect(160, L.y - 30, 950, 60, 'rgba(255,255,255,0.02)', 14);
        for (let i = 0; i < L.n; i++) {
          const x = 235 + i * min(94, 800 / max(count, otherCount));
          const bob = 3 * sin(tLocal * 2.2 + i);
          glow(x, L.y + bob, 32, L.col, 0.42);
          art.avatar(i % 4, x, L.y + bob, 20, tLocal + i * 0.7, false);
        }
        type(L.name + '  ' + L.n + ' 人', 190, L.y - 56, 24, L.col, CN, 600, 'left');
      }
      pillLabel(o.label || '', 642);
      return;
    }
    // 黄昏暖色公交站插画
    stamp(layer('busstop-bg', W, H, () => {
      rect(0, 0, W, H, lg(0, 120, 0, 620, '#18224a', '#3d3361', '#b85f58', '#f0a45f'));
      glow(1040, 375, 330, '#ffcf7d', 0.85); disc(1040, 375, 42, '#fff4c2');
      const r = A.rand(717);
      for (let b = 0, x = 0; x < 1280; b++) {
        const w = 45 + r() * 80, h = 90 + r() * 150, y = 500 - h;
        rect(x, y, w, h, lg(0, y, 0, 500, '#3a3058', '#28213f'));
        for (let wx = x + 8; wx < x + w - 10; wx += 16) for (let wy = y + 12; wy < 490; wy += 20) if (r() > 0.45) rect(wx, wy, 7, 9, rgbaHex('#ffd48a', 0.35 + r() * 0.5));
        x += w + 5;
      }
      rect(0, 498, W, 222, lg(0, 498, 0, 720, '#5b3d4d', '#2a1d32'));
      for (let i = 0; i < 40; i++) rect(i * 33, 618, 16, 3, '#ffd58b44');
    }));
    // 远处另一队
    const pB = 1 - s(0.55, 0.9, u) * (o.drainOther ? 0.6 : 0);
    const signText = o.sign || '星河路', otherSign = o.otherSign || '站台另一侧';
    // 站牌 B（左侧另一队：空间紧凑、人数少，远处快车先到先走）
    drawStopSign(452, 500, otherSign);
    for (let i = 0; i < Math.round(otherCount * pB); i++) sidePerson(432 - i * 32, 570, 0.80, (i + 1) % 4, sin(tLocal * 2 + i) * 0.5, false);
    const busP = o.bus === false ? 0 : s(0.28, 0.62, u);
    if (busP > 0.01 && o.busLane !== 'mine') drawBus(mix(-330, 275, busP), 552, 0.64, o.busName || '快线');

    // 我的这一队（右侧主视觉：队伍向右前方延伸，你穿暖金外套）
    drawStopSign(1212, 602, signText, true);
    if (o.busLane === 'mine') {
      const mineBus = s(0.02, 0.42, u);
      if (mineBus > 0.01) drawBus(mix(1680, 860, mineBus), 576, 0.86, o.busName || '回家线');
    }
    const meIdx = Math.min(count - 1, Math.max(0, o.meIndex !== undefined ? o.meIndex - 1 : Math.floor(count * 0.42)));
    for (let i = count - 1; i >= 0; i--) {
      const step = min(44, 420 / max(1, count - 1));
      const x = 1092 - i * step - s(0, 1, u) * 10, y = 616 + sin(i * 1.7) * 2;
      const walk = sin(tLocal * 4 + i * 1.3) * 0.6;
      sidePerson(x, y, 1.06, i % 4, walk, i === meIdx);
      if (i === meIdx) {
        const tagY = y - 128;
        box(x - 24, tagY - 16, 48, 30, 'rgba(24,18,38,0.92)', 'rgba(255,197,98,0.95)', 1.4, 10);
        type('你', x, tagY - 1, 19, gold, CN, 700);
        poly([x - 6, tagY + 14, x + 6, tagY + 14, x, tagY + 21], gold);
      }
    }
    // 温暖路灯与飘浮光尘
    glow(1140, 300, 260, '#ffb756', 0.34); dust(tLocal, '#ffe3a3', 45);
    pillLabel(o.label || '', 670, '#fff4dc');
  }
  function drawStopSign(x, baseY, textStr, main = false) {
    line(x, baseY, x, baseY - 158, '#31283f', 7);
    box(x - 56, baseY - 204, 112, 54, main ? '#253a6e' : '#232942', gold, main ? 2 : 1, 8);
    type(String(textStr || '').slice(0, 6), x, baseY - 177, 21, main ? gold : ivory, CN, 700, 'center', 96);
    glow(x, baseY - 177, 70, gold, main ? 0.35 : 0.18);
  }
  function drawBus(x, y, k, name) {
    at(x, y, () => {
      glow(420, -8, 170, '#ffe699', 0.65, 0.55);
      box(-360, -138, 400, 138, lg(-360, -138, 40, 0, '#d98a3d', '#f7c268', '#b85b33'), null, 0, 18);
      box(-345, -122, 340, 56, '#1a2747', '#ffe3a3', 2, 8);
      type(name || '', -175, -94, 24, '#ffe5a3', CN, 700, 'center', 300);
      for (let i = 0; i < 5; i++) box(-338 + i * 68, -56, 56, 44, 'rgba(255,226,150,0.42)', '#ffe9b0', 1.5, 4);
      disc(-298, 2, 28, '#1a1524'); disc(12, 2, 28, '#1a1524'); disc(-298, 2, 13, '#6b6478'); disc(12, 2, 13, '#6b6478');
      glow(40, -26, 48, '#fff3b0', 0.95); disc(38, -26, 9, '#fffbe0');
    }, 0, k, k);
  }

  return {
    calendar, cake, chat, card, queue,
    school: (o, t, u) => { art.school(26.4 + u * 7.35); if (o.label) pillLabel(o.label, 646); },
    table: (o, t, u) => {
      art.dinner(46.45 + u * 6.9);
      if (o.bubble) {
        const w = min(880, measure(o.bubble, 30, CN, 700) + 64);
        box(640 - w / 2, 206 - 28, w, 56, 'rgba(24,15,34,0.84)', 'rgba(255,205,115,0.85)', 1.6, 28);
        type(o.bubble, 640, 206, 30, gold, CN, 700, 'center', w - 34);
      }
      if (o.label) pillLabel(o.label, 652);
    },
    city: art.city, avatar: art.avatar, plane: art.plane, schoolRaw: art.school, dinnerRaw: art.dinner, timetableRaw: art.timetable,
    sidePerson, drawBus, pillLabel, drawStopSign,
  };
};
