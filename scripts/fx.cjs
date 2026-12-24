'use strict';
// 冷檬 V1 丝滑发光粒子/物理引擎适配器（零拷贝直绘主画布版）
// 直接复用 scripts/engine.js 中的 10 个经典场景：所有光晕贴图在启动时一次性转为 Image，
// 文字点阵结果按文案缓存，直接在主画布绘制，避免每帧离屏位图缩放拷贝。
const fs = require('fs');
const path = require('path');
const { Image } = require('@napi-rs/canvas');

let runtime = null;
function getRuntime(kit) {
  if (runtime) return runtime;
  const bootCanvas = kit.createCanvas(1920, 1080);
  const documentShim = {
    getElementById: () => bootCanvas,
    createElement: () => kit.createCanvas(300, 150),
  };
  let code = fs.readFileSync(path.join(__dirname, 'engine.js'), 'utf8');
  code = code.replaceAll('\'"Noto Serif CJK SC", "AR PL UMing CN", serif\'', `'${kit.CNB}, "${kit.CN}", serif'`)
             .replaceAll('\'"Liberation Serif", "DejaVu Serif", serif\'', `'${kit.EN}, "Liberation Serif", serif'`);
  // 光晕贴图只生成一次，转为不可变 Image（规避 drawImage(Canvas) 缩放路径的原生位图泄漏）
  code = code.replace('spriteCache[key] = c;\n    return c;',
    'const im = new Image(); im.src = c.toBuffer("image/png"); spriteCache[key] = im; return im;');
  // 文字点阵结果按文案缓存，避免每帧创建离屏画布与读取像素
  code = code.replace("const targets = getTextPoints(sc.params && sc.params.text || '秩序', 960);",
    "window.__TP = window.__TP || {}; const __tk = (sc.params && sc.params.text) || '秩序'; const targets = window.__TP[__tk] || (window.__TP[__tk] = getTextPoints(__tk, 960));");
  // 曲线进度为 0 时返回 null，对齐浏览器规范（空路径不画光斑）
  code = code.replace('if (sub.length < 2) return sub;', 'if (sub.length < 2) return null;');
  code = code.replace(/\}\)\(\);\s*$/, 'window.__LM_FX = { SCENES };\n})();');
  const windowShim = {};
  new Function('canvas', 'document', 'window', 'Image', code)(bootCanvas, documentShim, windowShim, Image);
  runtime = { fx: windowShim.__LM_FX };
  return runtime;
}

const FX_KINDS = ['cup', 'entropy_lattice', 'room_decay', 'drift_apart', 'rise_fall_curve', 'negentropy', 'text_morph', 'climb_curve', 'bridge_stars', 'galaxy'];
const NUMERIC_METHODS = new Set(['arc','ellipse','moveTo','lineTo','rect','roundRect','fillRect','strokeRect','clearRect','translate','scale','rotate','bezierCurveTo','quadraticCurveTo','fillText','strokeText']);

function alphaContext(raw, factor, blend) {
  const f = Math.max(0, Math.min(1, factor));
  return new Proxy(raw, {
    get(target, prop) {
      if (prop === 'globalAlpha') return target.globalAlpha / (f || 1);
      const val = Reflect.get(target, prop, target);
      if (typeof val !== 'function') return val;
      if (NUMERIC_METHODS.has(prop)) return (...a) => { for (const v of a) if ((v === undefined || v === null || typeof v === 'number') && !Number.isFinite(Number(v))) return; return target[prop].apply(target, a); };
      return (...a) => target[prop].apply(target, a);
    },
    set(target, prop, value) {
      if (prop === 'globalAlpha') { target.globalAlpha = Math.max(0, Math.min(1, Number(value) || 0)) * f; return true; }
      if (typeof value === 'number' && !Number.isFinite(value)) return true;
      return Reflect.set(target, prop, value, target);
    },
  });
}

// name: 场景名；o: 场景参数；tLocal: 镜头内本地秒数；dur: 镜头时长；alpha: 整体透明度
// 直接绘制在 A.c 当前主画布上（调用方需先铺好背景，如 kit.sky 或深蓝底）。
function drawFx(name, A, o = {}, tLocal = 0, dur = 6, alpha = 1) {
  const { fx } = getRuntime(A);
  const fn = fx.SCENES[name];
  if (!fn) throw new Error('Unknown fx scene: ' + name);
  const c = A.c, span = Math.max(0.1, dur);
  c.save();
  try {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1; c.globalCompositeOperation = o.blend || 'source-over';
    c.shadowBlur = 0; c.shadowColor = 'transparent';
    c.setLineDash([]);
    // 镜头内部按 1920×1080 原设计坐标绘制（主画布默认 1920×1080；其它宽度按比例映射）
    const k = A.width / 1920;
    c.scale(k, k);
    fn(alphaContext(c, alpha, o.blend || 'source-over'), { t0: 0, t1: span, params: o.params || o, cam: o.cam || {} }, Math.max(0, Math.min(span, tLocal)));
  } finally {
    c.restore();
  }
  if (o.label && A.life) A.life.pillLabel(o.label, o.labelY || 654);
}

module.exports = { FX_KINDS, drawFx };
