'use strict';
// 纯数据分镜 JSON 的前置严格校验：渲染前先拦截超宽、叠字、非法计数和参数错误。
const FX_KINDS = ['cup', 'entropy_lattice', 'room_decay', 'drift_apart', 'rise_fall_curve', 'negentropy', 'text_morph', 'climb_curve', 'bridge_stars', 'galaxy'];
const LIFE_KINDS = ['calendar', 'cake', 'school', 'table', 'chat', 'card', 'queue'];
const MATH_KINDS = ['pairs', 'dots', 'orbit', 'burst', 'plot', 'skyline'];
const ALL_KINDS = [...MATH_KINDS, ...LIFE_KINDS, ...FX_KINDS];

module.exports = function checkFilm(film) {
  const stop = msg => { throw new Error(msg); };
  const text = (v, limit, field) => { if (typeof v !== 'string' || !v.trim() || v.length > limit || /[\r\n\t]/.test(v)) stop(field + ' 要填 1 至 ' + limit + ' 个字符，保持单行。'); };
  const optText = (v, limit, field) => { if (v !== undefined && v !== null && v !== '') text(v, limit, field); };
  const num = (v, a, b, field) => { if (!Number.isFinite(v) || v < a || v > b) stop(field + ' 应在 ' + a + ' 到 ' + b + ' 之间。'); };
  const int = (v, a, b, field) => { num(v, a, b, field); if (!Number.isInteger(v)) stop(field + ' 应为整数。'); };

  if (!film || typeof film !== 'object' || Array.isArray(film)) stop('请提供一份完整的 JSON 对象。');
  text(film.title, 96, 'title');
  num(film.duration, 3, 300, 'duration');
  if (film.brand != null) text(film.brand, 12, 'brand');
  if (film.transition != null && !['fade', 'flare'].includes(film.transition)) stop('transition 只能为 fade 或 flare。');

  const { captions, scenes, duration } = film;
  if (!Array.isArray(captions) || !captions.length || captions[0]?.[0] !== 0) stop('第一条字幕必须从数字 0 开始。');
  captions.forEach((row, i) => {
    const n = '字幕 ' + (i + 1) + ' ';
    if (!Array.isArray(row) || row.length < 3 || row.length > 4) stop(n + '请使用 [开始秒数, "中文", "English", "重点词"] 格式。');
    const [a, zh, en, key] = row, b = captions[i + 1]?.[0] ?? duration;
    num(a, 0, duration, n + '起始秒数');
    if (b - a < 1.15 - 1e-7) stop(n + '至少保留 1.15 秒，并按时间递增。');
    text(zh, 26, n + '中文'); text(en, 88, n + '英文');
    if (key != null && typeof key !== 'boolean' && !(typeof key === 'string' && key && zh.includes(key))) stop(n + '高亮词「' + key + '」应当出现在中文原句里。');
  });

  if (!Array.isArray(scenes) || !scenes.length || scenes[0]?.at !== 0) stop('必须提供 scenes，第一镜的 at 为数字 0。');
  const bounds = { pairs: [2, 64], dots: [2, 1200], orbit: [2, 48], burst: [2, 160] };
  scenes.forEach((o, i) => {
    const n = '镜头 ' + (i + 1) + ' ';
    if (!o || !ALL_KINDS.includes(o.kind)) stop(n + '未知 kind。可用：' + ALL_KINDS.join('、'));
    num(o.at, 0, duration, n + 'at');
    if ((scenes[i + 1]?.at ?? duration) - o.at < 1.2 - 1e-6) stop(n + '时长不足 1.2 秒或顺序不对（短切镜头至少留够 1.2 秒让信息读清）。');
    if (o.transition != null && !['fade', 'flare'].includes(o.transition)) stop(n + 'transition 只能为 fade 或 flare。');
    const lim = bounds[o.kind]; if (lim) int(o.count, ...lim, n + 'count');
    optText(o.label, 32, n + 'label'); optText(o.note, 32, n + 'note'); optText(o.unit, 6, n + 'unit');

    if (o.tags != null) {
      if (!['orbit', 'burst', 'calendar'].includes(o.kind) || !Array.isArray(o.tags) || o.tags.length > Math.min(o.count ?? 2, 24)) stop(n + 'tags 仅用于 orbit/burst/calendar，且数量不能超过点数。');
      o.tags.forEach(a => { if (a !== '') text(a, 8, n + 'tags'); });
    }
    if (o.kind === 'dots') {
      if (o.mark != null) int(o.mark, 0, o.count, n + 'mark');
      if (o.cols != null) int(o.cols, 1, Math.min(o.count, 120), n + 'cols');
    }
    if (o.kind === 'pairs' && o.mode != null && !['one', 'all'].includes(o.mode)) stop(n + 'mode 只能为 one 或 all。');
    if (o.kind === 'calendar') {
      int(o.month, 1, 12, n + 'month'); int(o.day, 1, [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][o.month], n + 'day');
    }
    if (FX_KINDS.includes(o.kind) && o.params) {
      if (o.kind === 'text_morph') optText(o.params.text || '', 6, n + 'params.text');
      optText(o.params.caption || '', 24, n + 'params.caption');
    }
    if (o.kind === 'chat') {
      if (o.title != null) text(o.title, 16, n + 'title');
      if (!Array.isArray(o.messages) || !o.messages.length || o.messages.length > 6) stop(n + 'chat 的 messages 需要 1 至 6 条消息。');
      o.messages.forEach((m, j) => {
        const p = n + '消息' + (j + 1) + ' ';
        const s = m.sender;
        if (!(s === 'me' || s === -1 || [0, 1, 2, 3].includes(Number(s)))) stop(p + 'sender 用 0–3 或 "me"。');
        text(m.text, 26, p + 'text');
        optText(m.editText, 26, p + 'editText');
        if (m.at !== undefined) num(m.at, 0, 300, p + 'at');
      });
    }
    if (o.kind === 'card') {
      optText(o.title, 10, n + '卡片标题'); optText(o.sub, 10, n + 'sub'); optText(o.bookTitle, 8, n + 'bookTitle');
      optText(o.footer, 22, n + 'footer'); optText(o.footerLabel, 6, n + 'footerLabel');
      if (o.rows != null) {
        if (!Array.isArray(o.rows) || o.rows.length > 5) stop(n + 'card 的 rows 最多 5 行。');
        o.rows.forEach((r, j) => {
          if (Array.isArray(r)) { if (r.length > 5) stop(n + '第' + (j + 1) + '行格子过多'); r.forEach(c => text(String(c), 10, n + '格子文字')); }
          else text(String(r), 22, n + '第' + (j + 1) + '行文字');
        });
      }
      if (o.cols != null) { if (!Array.isArray(o.cols) || o.cols.length > 5) stop(n + 'card 的 cols 最多 5 列。'); o.cols.forEach(c => text(String(c), 6, n + '列表头')); }
    }
    if (o.kind === 'queue') {
      if (o.count != null) int(o.count, 1, 18, n + 'count');
      if (o.otherCount != null) int(o.otherCount, 1, 18, n + 'otherCount');
      if (o.mode != null && !['side', 'top'].includes(o.mode)) stop(n + 'queue 的 mode 只能为 side 或 top。');
      optText(o.sign, 6, n + 'sign'); optText(o.otherSign, 6, n + 'otherSign'); optText(o.labelA, 10, n + 'labelA'); optText(o.labelB, 10, n + 'labelB');
      if (o.busLane != null && !['mine', 'other'].includes(o.busLane)) stop(n + 'busLane 只能为 mine 或 other。');
    }
    if (o.kind === 'plot') {
      if (!Array.isArray(o.series) || o.series.length < 1 || o.series.length > 4) stop(n + 'series 需要 1 至 4 条数据线。');
      const lo = o.min ?? 0; num(lo, -1e12, 1e12, n + 'min'); num(o.max, -1e12, 1e12, n + 'max'); if (lo >= o.max) stop(n + 'max 须大于 min。');
      if (o.precision != null) int(o.precision, 0, 5, n + 'precision');
      if (o.guide != null) num(o.guide, lo, o.max, n + 'guide');
      if (o.ticks != null) { if (!Array.isArray(o.ticks) || o.ticks.length > 9) stop(n + 'ticks 最多 9 个刻度。'); o.ticks.forEach(v => text(String(v), 12, n + '刻度')); }
      const size = o.series[0]?.values?.length;
      o.series.forEach((d, j) => {
        const p = n + '曲线 ' + (j + 1) + ' '; text(d?.label, 10, p + 'label');
        if (!Array.isArray(d.values) || d.values.length !== size || size < 2 || size > 3000) stop(p + 'values 至少 2 项，所有曲线采样点数一致。');
        d.values.forEach(v => num(v, lo, o.max, p + '数值'));
        if (d.marks != null) { if (!Array.isArray(d.marks)) stop(p + 'marks 须为数组。'); d.marks.forEach(a => { int(a.index, 0, size - 1, p + '标记索引'); text(a.text, 12, p + '标记名称'); }); }
      });
    }
  });
  return film;
};
module.exports.ALL_KINDS = ALL_KINDS;
