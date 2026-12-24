'use strict';
/**
 * 冷檬知识大赏 V3.1 · 选题雷达引擎（纯本地零依赖、确定性可复现）
 *
 * 功能：
 *   1) recommend：从精选常青选题库（40+）按风格/情绪/母题/节点过滤 + 历史去重 + 母题多样性轮转推荐
 *   2) radar：未来 N 天节日节点日历（精确农历已核验表 + 节气近似提示） + 实时热点词映射嫁接选题（自动过滤非适合话题）
 *   3) profile：输出博主「时间算法」选题拆解档案（离线可查，附公开来源链接）
 *
 * 用法示例：
 *   node topics.cjs recommend --count 6 --style mix
 *   node topics.cjs recommend --mood 焦虑,遗憾 --history used.json --save
 *   node topics.cjs radar --days 45 --input hotspots.json --count 8
 *   node topics.cjs radar --keywords "寒潮,12306候补,AI大模型,双十一满减" --days 60
 *   node topics.cjs profile
 *   加 --json 输出结构化对象，供 Agent 二次加工。
 */
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
function readJSON(name) {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, name), 'utf8').replace(/^\uFEFF/, ''));
}
function bankData() { return readJSON('topic-bank.json').topics; }
function rulesData() { return readJSON('hotspot-rules.json'); }
function profileData() { return readJSON('time-algo-profile.json'); }

// ---------- 参数解析 ----------
function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { out._.push(a); continue; }
    const eq = a.indexOf('=');
    if (eq > 0) { out[a.slice(2, eq)] = a.slice(eq + 1); continue; }
    const k = a.slice(2);
    const next = argv[i + 1];
    if (next !== undefined && !next.startsWith('--')) { out[k] = next; i++; }
    else out[k] = true;
  }
  return out;
}

// ---------- 确定性随机（mulberry32 + FNV 字符串哈希）----------
function hashStr(str) {
  let h = 2166136261 >>> 0;
  const s = String(str);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rngFrom(seed) {
  let a = typeof seed === 'number' ? seed >>> 0 : hashStr(seed);
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function seededShuffle(arr, seedStr) {
  const a = arr.slice(), r = rngFrom(seedStr);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- 本地日期工具（本地时区，避免 UTC 偏移导致节日差一天）----------
function todayLocal() {
  const d = new Date();
  return fmtDate(new Date(d.getFullYear(), d.getMonth(), d.getDate()));
}
function parseLocalDate(str) {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(str || '').trim());
  if (!m) throw new Error('日期格式须为 YYYY-MM-DD：' + str);
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (d.getMonth() !== Number(m[2]) - 1) throw new Error('非法日期：' + str);
  return d;
}
function fmtDate(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function daysBetween(a, b) {
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}
function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }

function nthWeekdayOfMonth(year, month1, weekday, nth) {
  const first = new Date(year, month1 - 1, 1);
  const offset = (weekday - first.getDay() + 7) % 7;
  let day = 1 + offset + (nth - 1) * 7;
  const lastDay = new Date(year, month1, 0).getDate();
  if (day > lastDay) day -= 7; // 若指定第5个超出月末则回退到最后一个
  return new Date(year, month1 - 1, day);
}

// ---------- 选题库推荐（风格/情绪/母题过滤 + 历史去重 + 母题均衡轮转）----------
function recommend(opts = {}) {
  const bank = bankData();
  const count = Math.max(1, Math.min(30, Number(opts.count || 5)));
  const style = opts.style || 'mix';
  const seed = opts.seed !== undefined ? String(opts.seed) : todayLocal().replace(/-/g, '');

  const usedIds = new Set();
  (opts.exclude || []).forEach(id => usedIds.add(String(id).trim()));
  if (opts.history) {
    const hp = path.resolve(opts.history);
    if (fs.existsSync(hp)) {
      try {
        const raw = JSON.parse(fs.readFileSync(hp, 'utf8').replace(/^\uFEFF/, ''));
        (Array.isArray(raw) ? raw : raw.usedIds || []).forEach(id => usedIds.add(String(id)));
      } catch (e) { throw new Error('历史去重文件不是合法 JSON：' + hp + '（' + e.message + '）'); }
    }
  }

  let pool = bank.filter(t => {
    if (style && style !== 'mix' && t.style !== style) return false;
    if (usedIds.has(t.id)) return false;
    if (opts.pillar && !t.pillar.includes(String(opts.pillar))) return false;
    if (opts.mood) {
      const ms = String(opts.mood).split(/[,，、\s]+/).filter(Boolean);
      if (ms.length && !ms.some(m => t.moods.includes(m) || t.title.includes(m) || t.hook.includes(m))) return false;
    }
    if (opts.node) {
      const ns = String(opts.node).split(/[,，、\s]+/).filter(Boolean);
      if (ns.length && !ns.some(n => t.nodeTags.includes(n) || t.title.includes(n) || t.hook.includes(n))) return false;
    }
    return true;
  });

  // 过滤后不够数量时，若仅因历史去重导致不足且开了 allowRepeat，则放宽历史；默认不重复，直接返回实际可用条数并提示 exhausted。
  const byPillar = new Map();
  for (const t of pool) {
    if (!byPillar.has(t.pillar)) byPillar.set(t.pillar, []);
    byPillar.get(t.pillar).push(t);
  }
  const pillars = seededShuffle(Array.from(byPillar.keys()), seed + '|pillars');
  const shuffledPillars = new Map(pillars.map(p => [p, seededShuffle(byPillar.get(p), seed + '|' + p)]));

  const picked = [];
  let round = 0;
  while (picked.length < count) {
    let addedThisRound = 0;
    for (const p of pillars) {
      const arr = shuffledPillars.get(p);
      if (arr && round < arr.length && picked.length < count) { picked.push(arr[round]); addedThisRound++; }
    }
    if (!addedThisRound) break;
    round++;
  }

  if (opts.save) {
    if (!opts.history) throw new Error('--save 需配合 --history <文件路径> 使用（例如 --history topics-used.json --save）');
    const hp = path.resolve(opts.history);
    const merged = Array.from(new Set([...usedIds, ...picked.map(t => t.id)]));
    fs.mkdirSync(path.dirname(hp), { recursive: true });
    fs.writeFileSync(hp, JSON.stringify({ updatedAt: todayLocal(), usedIds: merged }, null, 2), 'utf8');
  }
  return { date: todayLocal(), seed, style, requested: count, returned: picked.length, poolSizeBeforeExclude: bank.length, picked, historyFile: opts.history ? path.resolve(opts.history) : null };
}

// ---------- 近期节点日历计算 ----------
function upcomingNodes(dateStr, horizonDays = 45) {
  const base = parseLocalDate(dateStr || todayLocal());
  const data = rulesData();
  const out = [];
  const unresolved = new Map();
  const years = [base.getFullYear(), base.getFullYear() + 1];

  for (const n of data.nodes) {
    let matchedDate = null;
    for (const y of years) {
      let d = null;
      if (n.type === 'solar') d = new Date(y, n.month - 1, n.day);
      else if (n.type === 'nth-weekday') d = nthWeekdayOfMonth(y, n.month, n.weekday, n.nth);
      else if (n.type === 'lookup') {
        const ds = n.dates && n.dates[String(y)];
        if (!ds) {
          // 只有该农历节点的参考公历位置落在窗口附近时才提醒核验，避免远处节点干扰
          if (n.approxSolar) {
            const ad = new Date(y, n.approxSolar[0] - 1, n.approxSolar[1]);
            const dl = daysBetween(base, ad);
            if (dl >= -5 && dl <= horizonDays) unresolved.set(n.id, n.name + '（未内置 ' + y + ' 年农历换算，预计 ' + fmtDate(ad) + ' 前后，需查当年日历核实）');
          }
          continue;
        }
        d = parseLocalDate(ds);
      }
      if (!d) continue;
      const left = daysBetween(base, d);
      if (left >= 0 && left <= horizonDays) { matchedDate = { dateObj: d, daysLeft: left }; break; }
    }
    if (matchedDate) {
      out.push({
        id: n.id, name: n.name,
        date: fmtDate(matchedDate.dateObj),
        daysLeft: matchedDate.daysLeft,
        suggestPublishBefore: fmtDate(addDays(matchedDate.dateObj, -Math.min(3, matchedDate.daysLeft))),
        approx: Boolean(n.approx), note: n.note || '',
        topic: n.topic
      });
    }
  }
  out.sort((a, b) => a.daysLeft - b.daysLeft);
  return { baseDate: fmtDate(base), horizonDays, nodes: out, unresolvedNodes: Array.from(unresolved.values()) };
}

// ---------- 实时热点关键词嫁接 ----------
function normalizeHotspots(raw) {
  let list = raw;
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    list = raw.hotspots || raw.items || raw.data || raw.results || raw.list;
    if (!Array.isArray(list) && list && typeof list === 'object') list = Object.values(list);
  }
  if (!Array.isArray(list)) throw new Error('热点输入必须是数组（字符串数组或 {title,url,heat} 对象数组），或含 hotspots/items 字段的对象。');
  const out = [];
  for (const item of list) {
    if (typeof item === 'string' && item.trim()) out.push({ title: item.trim(), url: '', heat: null, publishTime: '' });
    else if (item && typeof item === 'object') {
      const title = String(item.title || item.name || item.word || item.keyword || '').trim();
      if (!title) continue;
      const rawHeat = item.heat ?? item.hot_value ?? item.hotValue ?? item.likes ?? item.hot ?? null;
      const heatNum = rawHeat !== null && rawHeat !== undefined && rawHeat !== '' ? Number(String(rawHeat).replace(/[^\d.]/g, '')) : null;
      out.push({ title, url: String(item.url || item.link || item.note_url || ''), heat: Number.isFinite(heatNum) ? heatNum : null, publishTime: String(item.publish_time || item.date || '') });
    }
  }
  return out;
}

function radar(opts = {}) {
  const baseDate = opts.date || todayLocal();
  const horizonDays = Math.max(0, Number(opts.days !== undefined ? opts.days : 45));
  const nodeCount = Math.max(0, Number(opts.nodeCount !== undefined ? opts.nodeCount : 5));
  const hotspotCount = Math.max(0, Number(opts.count !== undefined ? opts.count : 8));
  const up = upcomingNodes(baseDate, horizonDays);

  let hotspots = [];
  if (opts.input) {
    const raw = JSON.parse(fs.readFileSync(path.resolve(opts.input), 'utf8').replace(/^\uFEFF/, ''));
    hotspots = normalizeHotspots(raw);
  }
  if (opts.keywords) {
    const extra = String(opts.keywords).split(/[,，、;；\n]+/).map(s => s.trim()).filter(Boolean).map(title => ({ title, url: '', heat: null, publishTime: '' }));
    hotspots = hotspots.concat(extra);
  }

  const { risk_keywords, rules } = rulesData();
  const skipped = [], unmatched = [];
  const byRule = new Map();

  for (const h of hotspots) {
    if (risk_keywords.some(w => h.title.includes(w))) { skipped.push({ title: h.title, url: h.url }); continue; }
    const matches = [];
    for (const r of rules) {
      const hitKws = r.keywords.filter(k => h.title.includes(k));
      if (!hitKws.length) continue;
      // 热度只做微弱同分加权（无量纲对数），避免虚高数值完全主导；关键词命中数量为主排序依据
      const heatBonus = h.heat ? Math.min(3, Math.log10(Math.max(10, h.heat)) - 1) : 0;
      matches.push({ rule: r, score: hitKws.length * 10 + heatBonus, matchedKw: hitKws[0], hitCount: hitKws.length });
    }
    matches.sort((a, b) => b.score - a.score);
    if (!matches.length) { unmatched.push({ title: h.title, url: h.url, heat: h.heat }); continue; }
    const best = matches[0];
    const prev = byRule.get(best.rule.id);
    if (!prev || best.score > prev.score) byRule.set(best.rule.id, { hotspot: h, rule: best.rule, matchedKw: best.matchedKw });
  }

  const proposals = Array.from(byRule.values())
    .slice(0, hotspotCount)
    .map(({ hotspot, rule, matchedKw }) => ({
      sourceHotspot: hotspot,
      matchedRule: rule.name,
      matchedKeyword: matchedKw,
      bridgeNote: `借「${hotspot.title}」的公共注意力做引子，开场点一下热点场景后立刻转入普通人处境，不消费事件当事人。`,
      topic: rule.topic
    }));

  return {
    date: baseDate, horizonDays,
    upcomingSummary: up.nodes.map(n => ({ name: n.name, date: n.date, daysLeft: n.daysLeft, suggestPublishBefore: n.suggestPublishBefore, approx: n.approx, note: n.note })),
    featuredNodes: up.nodes.slice(0, nodeCount),
    unresolvedNodes: up.unresolvedNodes,
    
    inputHotspotCount: hotspots.length,
    matchedHotspotCount: byRule.size,
    hotspotProposals: proposals,
    unmatchedHotspots: unmatched,
    skippedHotspots: skipped
  };
}

// ---------- Markdown 格式化（方便 Agent 直接展示或整理给用户）----------
function formatTopicCard(t, idx, extraPrefix = '') {
  const lines = [];
  lines.push(`${idx}. **${extraPrefix}${t.title}**`);
  lines.push(`   - 开场痛点钩子：${t.hook}`);
  lines.push(`   - 请观众先猜：${t.intuition}`);
  lines.push(`   - 可复算模型：${t.model}`);
  lines.push(`   - 情绪拐点：${t.twist}`);
  lines.push(`   - 温暖收尾：${t.ending}`);
  lines.push(`   - 推荐内置场景 kind：${t.kinds.join(' / ')}（建议片长 ${t.duration || 53.6}s，可搭配 Tier A 定制动画）`);
  return lines.join('\n');
}

function formatRecommendMd(res) {
  const out = [`# 冷檬知识大赏 · 选题提案（${res.date} · 风格 ${res.style} · 种子 ${res.seed}）`, ''];
  if (!res.picked.length) out.push('> 当前过滤或去重条件下暂无未用过的选题。可放宽 `--mood` / `--style` 过滤，或更换 `--history` 文件。');
  res.picked.forEach((t, i) => {
    out.push(formatTopicCard(t, i + 1));
    out.push(`   - 编号 \`${t.id}\` ｜ 母题：${t.pillar} ｜ 情绪标签：${t.moods.join('、')}`);
    out.push('');
  });
  if (res.returned < res.requested) out.push(`> 提示：去重后本次只出了 ${res.returned} 个（需求 ${res.requested} 个）。日常“天天更新不重复”建议用 --history used.json --save 持续记录已做选题。`);
  return out.join('\n');
}

function formatRadarMd(r) {
  const out = [`# 冷檬知识大赏 · 近期节点与热点选题雷达（基准日 ${r.date}，向后看 ${r.horizonDays} 天）`, ''];
  out.push('## 一、未来节点总览（建议提前 2–3 天发布蹭前置流量）');
  if (!r.upcomingSummary.length) out.push('未来这段时间内无内置节点（农历查表缺口见下方说明）。');
  r.upcomingSummary.forEach(n => {
    const tag = n.daysLeft === 0 ? '今天' : `${n.daysLeft} 天后`;
    out.push(`- **${n.name}**：${n.date}（${tag}${n.approx ? '，近似日期' : ''}）｜ 建议最晚发布：${n.suggestPublishBefore}${n.note ? ' ｜ 注：' + n.note : ''}`);
  });
  if (r.unresolvedNodes.length) out.push(`- 未内置精确农历换算需另行核实的节点：${r.unresolvedNodes.join('；')}`);

  out.push('', '## 二、临近节点重点选题提案');
  r.featuredNodes.forEach((n, i) => {
    out.push(formatTopicCard(n.topic, i + 1, `【${n.name} · ${n.date}】`));
    out.push('');
  });

  out.push('## 三、近期热点嫁接提案（热点外壳 + 人生内核）');
  if (!r.inputHotspotCount) out.push('本次未传入实时热点词（可用 --input hotspots.json 或 --keywords 传入）。想让结果结合今天热搜，Agent 应先检索近期热榜后写入 JSON 再调用本脚本。');
  r.hotspotProposals.forEach((p, i) => {
    out.push(`### 热点来源：${p.sourceHotspot.title}${p.sourceHotspot.url ? '（' + p.sourceHotspot.url + '）' : ''}`);
    out.push(`- 嫁接思路：${p.bridgeNote}`);
    out.push(formatTopicCard(p.topic, i + 1));
    out.push('');
  });
  if (r.unmatchedHotspots.length) {
    out.push('**未命中内置规则、但可留给 Agent 自行创意嫁接的热点（无内置规则≠不能做，Agent 可用 story-formula.md 自拟模型）**：');
    r.unmatchedHotspots.forEach(h => out.push(`- ${h.title}${h.url ? '（' + h.url + '）' : ''}`));
  }
  if (r.skippedHotspots.length) out.push(`\n> 安全边界提示：已自动跳过 ${r.skippedHotspots.length} 条时政/灾害伤亡/负面冲突类热词（不适合温情治愈知识片定位）。`);
  return out.join('\n');
}

function formatProfileMd(p) {
  const a = p.account;
  const out = [
    `# 对标博主「${a.name}」选题档案（快照 ${p.snapshot_date}）`, '',
    `- 抖音号：${a.douyin_id} ｜ 粉丝：${a.followers} ｜ 总获赞：${a.total_likes} ｜ 简介：“${a.bio}”`,
    `- 主页：${a.profile_url}`, '',
    '## 被《人民日报》转发的出圈爆款', `- **${p.peoples_daily_viral.title}**（${p.peoples_daily_viral.repost_date} ${p.peoples_daily_viral.source_name}转发）`,
    `- 文案节选：${p.peoples_daily_viral.repost_caption}`, `- 来源：${p.peoples_daily_viral.source_url}`,
    `- 为什么能出圈：${p.peoples_daily_viral.why_it_works}`, '',
    '## 选题母题与标题公式', `- 定位：${p.formulas.positioning}`,
    ...p.formulas.pillars.map(x => `  - 母题：${x}`),
    ...p.formulas.title_patterns.map(x => `  - 句式：${x}`), '', '## 主页当前可见作品（♡ 为点赞口径）',
    ...p.visible_works.map((w, i) => `${i + 1}. ${w.title}（♡${w.likes}）｜${w.mechanism}｜${w.url}`)
  ];
  return out.join('\n');
}

function runCli(argv) {
  const args = parseArgs(argv);
  const cmd = args._[0] || 'recommend';
  const exclude = args.exclude ? String(args.exclude).split(/[,，\s]+/).filter(Boolean) : [];
  let outObj, md;

  if (cmd === 'recommend') {
    outObj = recommend({ count: args.count, style: args.style, mood: args.mood, pillar: args.pillar, node: args.node, seed: args.seed, exclude, history: args.history, save: args.save });
    md = formatRecommendMd(outObj);
  } else if (cmd === 'radar') {
    outObj = radar({ date: args.date, days: args.days, count: args.count, nodeCount: args['node-count'], input: args.input, keywords: args.keywords });
    md = formatRadarMd(outObj);
  } else if (cmd === 'profile') {
    outObj = profileData();
    md = formatProfileMd(outObj);
  } else {
    throw new Error('未知子命令：' + cmd + '。支持 recommend / radar / profile。');
  }
  console.log(args.json ? JSON.stringify(outObj, null, 2) : md);
  return outObj;
}

if (require.main === module) {
  try { runCli(process.argv.slice(2)); }
  catch (e) { console.error('topics.cjs 错误：' + e.message); process.exit(1); }
}

module.exports = { recommend, radar, upcomingNodes, normalizeHotspots, runCli };
