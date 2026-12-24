'use strict';
/**
 * 纯代码合成「冷檬知识大赏」默认星空钢琴氛围配乐（53.6 秒精确时长）。
 * 零外部音轨依赖、MIT 自由使用；首次运行自检或正式渲染时若缺少 assets/jimo-yanhuo.m4a 会自动生成。
 */
const fs = require('fs'), path = require('path'), cp = require('child_process');

function ensureBgm(targetPath) {
  const out = targetPath || path.join(__dirname, '..', 'assets', 'jimo-yanhuo.m4a');
  if (fs.existsSync(out) && fs.statSync(out).size > 10000) return out;
  fs.mkdirSync(path.dirname(out), { recursive: true });

  const SR = 44100, DUR = 53.6, N = Math.round(SR * DUR);
  const L = new Float32Array(N), R = new Float32Array(N);
  const LUT = new Float32Array(16384);
  for (let i = 0; i < 16384; i++) LUT[i] = Math.sin((2 * Math.PI * i) / 16384);
  const fastSin = (phase) => LUT[(phase | 0) & 16383];

  // 16 小节和弦（Cmaj9 → Gadd9 → Am9 → Fmaj9）×4，每小节 3.35s = 共 53.6s
  const chords = [
    [130.81, 196.00, 246.94, 293.66, 329.63],
    [98.00, 146.83, 196.00, 246.94, 293.66],
    [110.00, 164.81, 246.94, 261.63, 329.63],
    [87.31, 130.81, 196.00, 220.00, 329.63],
  ];
  const bar = 3.35, cross = 1.2;

  // 1) 温暖长音垫（Pad）：带谐波与平滑交叠包络
  for (let b = 0; b < 16; b++) {
    const notes = chords[b % 4];
    const startS = Math.max(0, b * bar - cross);
    const endS = Math.min(DUR, (b + 1) * bar + cross);
    const s0 = Math.floor(startS * SR), s1 = Math.floor(endS * SR);
    for (let ni = 0; ni < notes.length; ni++) {
      const f = notes[ni];
      const dPhi = (f * 16384) / SR;
      let ph = ni * 97 + b * 31;
      const baseGain = (0.034 / (1 + ni * 0.18));
      const panL = 0.85 + 0.15 * Math.cos(ni * 1.3);
      const panR = 0.85 + 0.15 * Math.sin(ni * 1.3 + 1);
      for (let i = s0; i < s1; i++) {
        const t = (i - s0) / SR, remain = (s1 - 1 - i) / SR;
        const fi = Math.min(1, t / cross), fo = Math.min(1, remain / cross);
        const fade = (0.5 - 0.5 * Math.cos(Math.PI * fi)) * (0.5 - 0.5 * Math.cos(Math.PI * fo));
        const v = baseGain * fade * (fastSin(ph) + 0.26 * fastSin(ph * 2) + 0.08 * fastSin(ph * 3));
        L[i] += v * panL; R[i] += v * panR;
        ph += dPhi;
      }
    }
  }

  // 2) 星光钟琴分解音（软起音 + 指数衰减）
  const patterns = [0, 2, 4, 3, 1, 3, 2, 4];
  for (let b = 0; b < 16; b++) {
    const notes = chords[b % 4];
    for (let k = 0; k < 4; k++) {
      const step = b * 4 + k;
      const idx = patterns[(b * 4 + k) % patterns.length] % notes.length;
      let f = notes[idx] * (k === 3 ? 4 : 2);
      const onset = (b * bar + k * (bar / 4) + 0.06);
      if (onset >= DUR - 0.2) continue;
      const dur = Math.min(2.8, DUR - onset);
      const s0 = Math.floor(onset * SR), s1 = Math.floor((onset + dur) * SR);
      const dPhi = (f * 16384) / SR;
      let ph = 0;
      const vel = (step % 4 === 0 ? 0.11 : 0.075);
      const pan = k % 2 === 0 ? 0.72 : 0.28;
      for (let i = s0; i < s1; i++) {
        const t = (i - s0) / SR;
        const atk = t < 0.012 ? t / 0.012 : 1;
        const env = atk * (Math.exp(-t * 2.4) + 0.25 * Math.exp(-t * 6.0));
        const v = vel * env * (fastSin(ph) + 0.22 * fastSin(ph * 2) * Math.exp(-t * 3));
        L[i] += v * pan; R[i] += v * (1 - pan);
        ph += dPhi;
      }
    }
  }

  // 3) 多抽头空间混响（左右交叉）
  const taps = [[0.27, 0.20], [0.41, 0.15], [0.63, 0.11], [0.91, 0.075], [1.27, 0.05]];
  const dryL = L.slice(), dryR = R.slice();
  for (const [sec, g] of taps) {
    const d = Math.floor(sec * SR);
    for (let i = d; i < N; i++) { L[i] += dryR[i - d] * g; R[i] += dryL[i - d] * g; }
  }

  // 4) 首尾淡入淡出 + 峰值归一化
  let peak = 0;
  for (let i = 0; i < N; i++) {
    const tIn = Math.min(1, i / (SR * 1.2)), tOut = Math.min(1, (N - i) / (SR * 3.0));
    const g = Math.min(tIn, tOut);
    L[i] *= g; R[i] *= g;
    peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  }
  const norm = peak > 0 ? 0.72 / peak : 1;

  const dataBytes = N * 4;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + dataBytes, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(dataBytes, 40);
  let off = 44;
  for (let i = 0; i < N; i++) {
    buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(L[i] * norm * 32767))), off); off += 2;
    buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(R[i] * norm * 32767))), off); off += 2;
  }
  const tmpWav = out + '.tmp.wav';
  fs.writeFileSync(tmpWav, buf);
  try {
    cp.execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmpWav, '-c:a', 'aac', '-b:a', '192k', out], { stdio: 'inherit' });
  } finally {
    try { fs.unlinkSync(tmpWav); } catch {}
  }
  console.log('已用纯代码合成默认配乐：' + out + '（53.6s）');
  return out;
}

module.exports = { ensureBgm };
if (require.main === module) ensureBgm(process.argv[2]);
