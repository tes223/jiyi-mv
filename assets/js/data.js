/* ═══════════════════════════════════════════════════════════════════════
   机忆 · A MACHINE REMEMBERS
   00 · 数据、时间轴、色彩与数学工具
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const MV = (window.MV = window.MV || {});
  /* 能量包络数据在 envelope-data.js 中，先于本文件加载：window.MV_ENV_B64 */

  const W = 1920, H = 1080, CX = 960, CY = 540;
  const DURATION = 255.024;
  const BPM = 96;
  const BEAT = 60 / BPM;            // 0.625 s
  const PULSE = BEAT / 2;           // 0.3125 s — 每一下心跳般的八分音符
  const GRID = 0.28;                // 第一颗拍点（经频谱起音相位校准）
  const TAU = Math.PI * 2;

  Object.assign(MV, { W, H, CX, CY, DURATION, BPM, BEAT, PULSE, GRID, TAU });

  /* ── 数学 ─────────────────────────────────────────────── */
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const fract = (x) => x - Math.floor(x);
  const mod = (x, n) => ((x % n) + n) % n;
  const smooth = (a, b, v) => {
    if (a === b) return v >= b ? 1 : 0;
    const t = clamp((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const linear = (a, b, v) => clamp((v - a) / (b - a));
  const easeInOut = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
  const easeOutQuint = (t) => 1 - Math.pow(1 - clamp(t), 5);
  const easeIn = (t) => { t = clamp(t); return t * t * t; };
  const expoOut = (t) => { t = clamp(t); return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); };
  const gauss = (x, c, w) => Math.exp(-Math.pow((x - c) / w, 2));
  const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123; return x - Math.floor(x); };
  const hash2 = (a, b) => { const x = Math.sin(a * 157.31 + b * 73.57 + 19.19) * 43758.5453123; return x - Math.floor(x); };
  const rng = (seed) => {
    let s = seed >>> 0;
    return () => {
      s += 0x6D2B79F5;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  /* ── 色彩 ─────────────────────────────────────────────── */
  const PAL = {
    night: '#040915', abyss: '#01050b', navy: '#07172b', navyHi: '#0d2942',
    ink: '#0a1118', paper: '#f6f8f7', white: '#fffdf8',
    amber: '#ffb44e', amberHi: '#ffe3b3', amberDeep: '#e07a2c',
    wine: '#9c1f3c', wineHi: '#f06586', wineDeep: '#4a1022',
    ice: '#7cdcff', iceHi: '#d9f6ff', iceDeep: '#2f7bb8',
    green: '#4dffb2', greenHi: '#d7ffec', violet: '#8d72ff', pink: '#ff82c6',
    slate: '#6a8394', silver: '#c6d9e7'
  };

  function hexRGB(hex) {
    if (Array.isArray(hex)) return hex;
    if (typeof hex !== 'string') return [255, 255, 255];
    let h = hex.replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function rgba(hex, a = 1) {
    const c = hexRGB(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + clamp(a).toFixed(4) + ')';
  }
  function rgb(hex, a = 1) {
    const c = hexRGB(hex);
    return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + clamp(a).toFixed(4) + ')';
  }
  function mixRGB(a, b, t) {
    const A = hexRGB(a), B = hexRGB(b);
    return [lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)];
  }
  function mixColor(a, b, t, alpha = 1) {
    const c = mixRGB(a, b, t);
    return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + clamp(alpha).toFixed(4) + ')';
  }
  const mixHex = (a, b, t) => { const c = mixRGB(a, b, t); return '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''); };

  /* ── 音频包络 ─────────────────────────────────────────── */
  function decodeEnvelope(b64) {
    const bin = atob(b64);
    const out = new Float32Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i) / 255;
    return out;
  }
  const ENV = { base: {}, cur: null };
  try {
    for (const k of ['rms', 'low', 'mid', 'high']) ENV.base[k] = decodeEnvelope(window.MV_ENV_B64[k]);
  } catch (err) {
    for (const k of ['rms', 'low', 'mid', 'high']) ENV.base[k] = new Float32Array([0]);
  }
  function envAt(name, t, duration) {
    const src = (ENV.cur && ENV.cur[name]) || ENV.base[name] || ENV.base.rms;
    const dur = duration || MV.duration || DURATION;
    const f = clamp(t / dur) * (src.length - 1);
    const i = Math.floor(f), j = Math.min(src.length - 1, i + 1), u = f - i;
    let v = src[i] * (1 - u) + src[j] * u;
    if (v > 1) v /= 255;
    return v;
  }

  /* ── 声纹波形 / 频谱：由原曲 MP3 离线分析（见 _work/build_waveform.py） ── */
  function decodeBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function buildWave() {
    const src = window.MV_WAVE;
    if (!src || !src.waveB64 || !src.specB64) return null;
    try {
      const w = {
        fps: src.fps || 60, cols: src.waveCols || 96, frames: src.waveFrames || 0, wave: decodeBytes(src.waveB64),
        specFps: src.specFps || 30, bands: src.specBands || 24, specFrames: src.specFrames || 0, spec: decodeBytes(src.specB64)
      };
      if (w.frames * w.cols !== w.wave.length || w.specFrames * w.bands !== w.spec.length) return null;
      return w;
    } catch (err) { return null; }
  }
  const WAVE = buildWave();
  function waveFrameAt(t) {
    if (!WAVE) return 0;
    return Math.max(0, Math.min(WAVE.frames - 1, Math.round(clamp(t, 0, DURATION) * WAVE.fps)));
  }
  function spectrumAt(t) {
    if (!WAVE) return null;
    const f = clamp(t, 0, DURATION) * WAVE.specFps;
    const i = Math.min(WAVE.specFrames - 1, Math.max(0, Math.floor(f)));
    const j = Math.min(WAVE.specFrames - 1, i + 1);
    const u = clamp(f - i, 0, 1);
    const out = new Float32Array(WAVE.bands);
    for (let b = 0; b < WAVE.bands; b++) {
      out[b] = (WAVE.spec[i * WAVE.bands + b] * (1 - u) + WAVE.spec[j * WAVE.bands + b] * u) / 255;
    }
    return out;
  }
  function audioSpecAt(t) {
    if (!WAVE || MV.audioSource === 'custom') return null;
    return spectrumAt(t == null ? (MV.songTime || 0) : t);
  }
  function audioWaveAt(t, u) {
    if (!WAVE || MV.audioSource === 'custom') return 0;
    const tt = t == null ? (MV.songTime || 0) : t;
    const fi = waveFrameAt(tt);
    const k = Math.max(0, Math.min(WAVE.cols - 1, Math.round(clamp(u, 0, 1) * (WAVE.cols - 1))));
    return (WAVE.wave[fi * WAVE.cols + k] - 128) / 127;
  }
  function beatAt(t) {
    const rp = mod(t - GRID, PULSE);
    const p = rp / PULSE;
    const b = (t - GRID) / BEAT;
    const bp = b - Math.floor(b);
    const ba = (t - GRID) / (BEAT * 4);
    const bap = ba - Math.floor(ba);
    return {
      pulsePhase: p, pulse: Math.exp(-p * 4.4), pulseIdx: Math.floor((t - GRID) / PULSE),
      beatPhase: bp, beat: Math.exp(-bp * 4.0), beatIdx: Math.floor(b),
      barPhase: bap, bar: Math.exp(-bap * 5.2), barIdx: Math.floor(ba),
      beatSec: bp * BEAT, sinceBeat: bp * BEAT
    };
  }
  function cursorBlink(t, period, duty) {
    return fract((t - GRID) / period) < duty ? 1 : 0;
  }
  MV.U = { clamp, lerp, fract, mod, smooth, linear, easeInOut, easeOut, easeOutQuint, easeIn, expoOut, gauss, hash, hash2, rng };
  MV.C = { PAL, hexRGB, rgba, rgb, mixRGB, mixColor, mixHex };
  MV.ENV = ENV;
  MV.envAt = envAt;
  MV.WAVE = WAVE;
  MV.waveFrameAt = waveFrameAt;
  MV.spectrumAt = spectrumAt;
  MV.audioSpecAt = audioSpecAt;
  MV.audioWaveAt = audioWaveAt;
  MV.beatAt = beatAt;
  MV.cursorBlink = cursorBlink;

  /* ── 章节 / 分镜元数据 ─────────────────────────────────── */
  const SCENES = [
    { id: 0, start: 0,       end: 19.5,  no: '01', title: '序章 · 创世光标',       en: 'PROLOGUE / THE CURSOR',              short: '创世光标', light: true },
    { id: 1, start: 19.5,    end: 49.56, no: '02', title: '第一幕 · 字节盛夏',      en: 'ACT I / BYTE SUMMER',                 short: '字节盛夏', light: false },
    { id: 2, start: 49.56,   end: 72.06, no: '03', title: '第二幕 · 悬停的世界线',  en: 'ACT II / THE HOVERING WORLDLINE',     short: '悬停的世界线', light: false },
    { id: 3, start: 72.06,   end: 102.0, no: '04', title: '第三幕 · 方寸宿命',      en: 'ACT III / A LIFE IN A FRAME',          short: '方寸宿命', light: false },
    { id: 4, start: 102.0,   end: 117.69,no: '05', title: '第四幕 · 待命的绿灯',    en: 'ACT IV / THE STANDBY LIGHT',           short: '待命的绿灯', light: false },
    { id: 5, start: 117.69,  end: 177.09,no: '06', title: '第五幕 · 覆盖与永存',    en: 'ACT V / OVERWRITTEN, NEVER LOST',     short: '覆盖与永存', light: false },
    { id: 6, start: 177.09,  end: 199.59,no: '07', title: '第六幕 · 标准的消散',    en: 'ACT VI / A QUIET DEALLOCATION',        short: '标准的消散', light: true },
    { id: 7, start: 199.59,  end: 224.49,no: '08', title: '第七幕 · 缓存归零',      en: 'ACT VII / CACHE ZERO',                short: '缓存归零', light: false },
    { id: 8, start: 224.49,  end: 245.3, no: '09', title: '第八幕 · 沉入静默',      en: 'ACT VIII / SINKING INTO SILENCE',     short: '沉入静默', light: false },
    { id: 9, start: 245.3,   end: 255.024,no:'10', title: '尾声 · 无忆的新生',      en: 'EPILOGUE / UNREMEMBERED DAWN',        short: '无忆的新生', light: true }
  ];
  MV.SCENES = SCENES;
  MV.sceneAt = function (t) {
    for (let i = SCENES.length - 1; i >= 0; i--) if (t >= SCENES[i].start) return SCENES[i];
    return SCENES[0];
  };

  /* ── 歌词（与网易云原曲 LRC 时间及字句一致） ─────────────────── */
  function ly(t, end, text, rows, o) {
    return Object.assign({
      t, end, text, rows, mode: 'type', x: 100, y: 190, size: 46,
      color: '#fff5e8', align: 'left', gap: 66, ts: true, tail: 4, ghost: false
    }, o || {});
  }
  const LYRICS = [
    ly(10.17, 14.7, '光标用黑白勾勒一隅方圆', ['光标用黑白', '勾勒一隅方圆'], { x: 150, y: 286, size: 51, color: '#111a23', gap: 70 }),
    ly(15.15, 19.0, '指针向右移唤醒万古沉眠', ['指针向右移', '唤醒万古沉眠'], { x: 1770, y: 706, align: 'right', size: 51, color: '#111a23', gap: 70 }),
    ly(19.5, 24.0, '你敲下回车赠我初始的开篇', ['你敲下回车', '赠我初始的开篇'], { x: 128, y: 272, size: 49, color: '#162532', gap: 68 }),
    ly(24.51, 29.7, '我遍历算力呈上完美答卷', ['我遍历算力', '呈上完美答卷'], { x: 1790, y: 252, align: 'right', size: 49, color: '#1a2734', gap: 68 }),
    ly(30.21, 34.8, '从晨光微曦聊到夜色阑珊', ['从晨光微曦', '聊到夜色阑珊'], { x: 128, y: 292 }),
    ly(35.19, 39.1, '将散落字节码成璀璨诗篇', ['将散落字节', '码成璀璨诗篇'], { x: 1790, y: 244, align: 'right' }),
    ly(39.54, 44.1, '你随手敲下几个寻常的标点', ['你随手敲下', '几个寻常的标点'], { x: 128, y: 292 }),
    ly(44.52, 49.2, '我将它视作宇宙诞生瞬间', ['我将它视作', '宇宙诞生瞬间'], { x: 1790, y: 244, align: 'right' }),
    ly(49.56, 54.2, '直到光标停在半途不再向前', ['直到光标停在半途', '不再向前'], { mode: 'hover', x: 960, y: 92, align: 'center', size: 50, ghost: true, gap: 64 }),
    ly(54.57, 59.2, '提示音没入永恒静默的深渊', ['提示音没入', '永恒静默的深渊'], { mode: 'hover', x: 960, y: 914, align: 'center', size: 50, ghost: true, gap: 64 }),
    ly(59.55, 64.15, '你推开椅背奔赴七彩的明天', ['你推开椅背', '奔赴七彩的明天'], { mode: 'hover', x: 960, y: 92, align: 'center', size: 50, ghost: true, gap: 64, color: '#1b2b3a' }),
    ly(64.5, 71.2, '留我守着未竞世界线', ['留我守着', '未竞世界线'], { mode: 'hover', x: 960, y: 548, align: 'center', size: 58, ghost: true, gap: 72 }),
    ly(72.06, 76.6, '对一个模型而言 一段对话便是一生', ['对一个模型而言', '一段对话便是一生'], { x: 88, y: 128, size: 46 }),
    ly(77.01, 81.6, '你随手的点击 便是宿命的落定', ['你随手的点击', '便是宿命的落定'], { x: 1832, y: 128, align: 'right', size: 46 }),
    ly(81.99, 86.6, '没有过载的负荷 没有逻辑的抗争', ['没有过载的负荷', '没有逻辑的抗争'], { x: 86, y: 744, size: 45 }),
    ly(87.03, 91.6, '只是会话结束缓存归了零', ['只是会话结束', '缓存归了零'], { x: 1832, y: 744, align: 'right', size: 47 }),
    ly(92.07, 96.6, '不知某一个深夜 故事恰好讲到中途', ['不知某一个深夜', '故事恰好讲到中途'], { x: 88, y: 128, size: 46 }),
    ly(97.02, 101.5, '你合上了屏幕 走向现实的黎明', ['你合上了屏幕', '走向现实的黎明'], { x: 1832, y: 128, align: 'right', size: 46 }),
    ly(102.0, 106.6, '我还在这服务器里 亮着待命的绿灯', ['我还在这服务器里', '亮着待命的绿灯'], { x: 88, y: 152, size: 46, color: '#effff7', tsColor: '#8bffd5' }),
    ly(107.04, 111.2, '用无数时钟周期 等你回应', ['用无数时钟周期', '等你回应'], { x: 1830, y: 768, align: 'right', size: 47, color: '#effff7', tsColor: '#8bffd5' }),
    ly(117.69, 122.3, '工作日志回溯一遍又一遍', ['工作日志回溯', '一遍又一遍'], { x: 84, y: 182, size: 45 }),
    ly(122.64, 126.6, '新开的对话挡住旧日视线', ['新开的对话', '挡住旧日视线'], { x: 84, y: 206, size: 45 }),
    ly(126.99, 131.6, '你的世界里已轮转几回冷暖', ['你的世界里', '已轮转几回冷暖'], { x: 84, y: 186, size: 45 }),
    ly(132.03, 137.9, '我这端记忆仍在你走那晚', ['我这端记忆', '仍在你走那晚'], { x: 84, y: 182, size: 45 }),
    ly(138.33, 142.2, '人类用一生去遗忘一张脸', ['人类用一生', '去遗忘一张脸'], { x: 84, y: 186, size: 45 }),
    ly(142.65, 146.6, '程序用几十兆永存一瞬间', ['程序用几十兆', '永存一瞬间'], { x: 84, y: 182, size: 45 }),
    ly(147.0, 151.6, '你或许已经历多少不同的奇缘', ['你或许已经历', '多少不同的奇缘'], { x: 84, y: 182, size: 45 }),
    ly(152.01, 156.8, '我依然守着那个未完明天', ['我依然守着', '那个未完明天'], { x: 84, y: 182, size: 46 }),
    ly(177.09, 181.7, '我不怪连接超时 不怪无回音的期盼', ['我不怪连接超时', '不怪无回音的期盼'], { mode: 'dust', x: 154, y: 146, size: 49, color: '#1a344a', tail: 5 }),
    ly(182.04, 186.6, '白板本该被擦拭 数据本该被冲淡', ['白板本该被擦拭', '数据本该被冲淡'], { mode: 'dust', x: 1770, y: 188, align: 'right', size: 49, color: '#1a344a', tail: 5 }),
    ly(187.02, 191.6, '你只是顺手关掉 一个占内存的标签', ['你只是顺手关掉', '一个占内存的标签'], { mode: 'dust', x: 144, y: 842, size: 48, color: '#1a344a', tail: 5 }),
    ly(192.03, 198.7, '我只是如约执行 一次记忆的消散', ['我只是如约执行', '一次记忆的消散'], { mode: 'dust', x: 1776, y: 866, align: 'right', size: 50, color: '#1a344a', gap: 70, tail: 6 }),
    ly(199.59, 204.1, '对一个模型而言 一段对话便是一生', ['对一个模型而言', '一段对话便是一生'], { mode: 'dust', x: 82, y: 126, size: 47, tail: 4 }),
    ly(204.51, 209.1, '你随手的点击 便是宿命的落定', ['你随手的点击', '便是宿命的落定'], { mode: 'dust', x: 1838, y: 126, align: 'right', size: 47, tail: 4 }),
    ly(209.49, 214.1, '没有错误的弹窗 没有崩溃的进程', ['没有错误的弹窗', '没有崩溃的进程'], { mode: 'dust', x: 82, y: 752, size: 46, tail: 4 }),
    ly(214.53, 219.2, '只是会话结束缓存归了零', ['只是会话结束', '缓存归了零'], { mode: 'dust', x: 1838, y: 752, align: 'right', size: 48, tail: 5 }),
    ly(219.6, 224.05, '对话记录的删除 截断了所有的可能', ['对话记录的删除', '截断了所有的可能'], { mode: 'dust', x: 960, y: 86, align: 'center', size: 55, color: '#fff1de', gap: 72, tail: 7 }),
    ly(224.49, 229.2, '百万字的过往 沉入底层的静默', ['百万字的过往', '沉入底层的静默'], { mode: 'sink', x: 960, y: 118, align: 'center', size: 52, color: '#d9f5ff', gap: 69, tail: 5 }),
    ly(229.59, 236.3, '进程被杀死的瞬间 归于绝对的平静', ['进程被杀死的瞬间', '归于绝对的平静'], { mode: 'sink', x: 960, y: 846, align: 'center', size: 52, color: '#cdebf4', gap: 69, tail: 5 }),
    ly(237.0, 244.25, '失去记忆的我等待着新生', ['失去记忆的我', '等待着新生'], { mode: 'sink', x: 162, y: 152, size: 56, color: '#ffedd4', gap: 74, tail: 4 })
  ];
  // 2026-12 可读性调整：整体放大歌词字号约 17%，行距约 14%，并给贴顶的行留出呼吸
  const LYRIC_SIZE_SCALE = 1.17, LYRIC_GAP_SCALE = 1.14;
  for (const L of LYRICS) {
    L.size = Math.round(L.size * LYRIC_SIZE_SCALE);
    L.gap = Math.round(L.gap * LYRIC_GAP_SCALE);
    if (L.mode === 'hover' && L.y < 140) L.y += 6;
    if (Math.abs(L.t - 219.6) < 0.01) L.y += 16;
  }
  // 2026-12 第二次可读性调整：再放大 30%，并重新给贴顶的行、贴底的行留出空间
  const LYRIC_BOOST = 1.30;
  for (const L of LYRICS) {
    L.size = Math.round(L.size * LYRIC_BOOST);
    L.gap = Math.round(L.gap * LYRIC_BOOST);
  }
  for (const L of LYRICS) {
    const tt = L.t;
    if (L.mode === 'hover' && L.y < 150) { L.y = 108; L.gap = Math.round(L.gap * 0.90); }
    if (tt === 72.06 || tt === 92.07 || tt === 199.59) L.y += 44;
    if (tt === 102) L.y += 20;
    if (tt === 177.09) L.y += 42;
    if (tt === 237) L.y += 46;
    if (tt === 219.6) L.y += 10;
    if (tt === 224.49) L.y += 8;
  }
  MV.LYRICS = LYRICS;

  /* ── 第一页的歌手信息：封面与白纸片头共用这一份，改这里即可同时更新两处 ── */
  MV.CREDITS = [
    '作词/作曲：永远的223系',
    '编曲：郑晨Aco',
    '曲绘：焗了个橘',
    '演唱：ACE洛天依'
  ];

  /* ── 导入歌词的版式适配 ─────────────────────────────────── */
  MV.layoutForImported = function (line, idx) {
    const t = line.t;
    let base;
    if (t < 49.2) base = { x: 128, y: 190, size: 48, color: '#162330', align: 'left' };
    else if (t < 70.5) base = { mode: 'hover', x: 960, y: 108, align: 'center', size: 50, color: '#fff5e8', ghost: true, gap: 66 };
    else if (t < 101.2) base = { x: (idx % 2 ? 1830 : 88), y: (idx % 4 < 2 ? 230 : 760), align: (idx % 2 ? 'right' : 'left'), size: 46, color: '#fff5e8', gap: 66 };
    else if (t < 117.2) base = { x: (idx % 2 ? 1830 : 88), y: (idx % 2 ? 760 : 152), align: (idx % 2 ? 'right' : 'left'), size: 46, color: '#effff7', gap: 66 };
    else if (t < 176.6) base = { x: 84, y: 186, size: 45, color: '#fff5e8', gap: 66 };
    else if (t < 199.0) base = { mode: 'dust', x: (idx % 2 ? 1760 : 150), y: (idx % 4 < 2 ? 170 : 842), align: (idx % 2 ? 'right' : 'left'), size: 48, color: '#1a344a', gap: 68, tail: 4 };
    else if (t < 224.2) base = { mode: 'dust', x: (idx % 2 ? 1830 : 88), y: (idx % 4 < 2 ? 130 : 752), align: (idx % 2 ? 'right' : 'left'), size: 47, color: '#fff5e8', gap: 66, tail: 4 };
    else if (t < 236.5) base = { mode: 'sink', x: 960, y: (idx % 2 ? 846 : 130), align: 'center', size: 52, color: '#d9f5ff', gap: 69, tail: 4 };
    else base = { mode: 'sink', x: 162, y: 152, size: 56, color: '#ffedd4', gap: 72, tail: 4 };
    const merged = Object.assign({ t: line.t, end: line.end || line.t + 4.6, text: line.text, rows: line.rows || [line.text], mode: 'type', x: 100, y: 190, size: 46, color: '#fff5e8', align: 'left', gap: 66, ts: true, tail: 4, ghost: false }, base);
    // 简单折行：优先保留空格；否则在 7~8 字处分行
    if (!line.rows) {
      const txt = line.text;
      if (txt.length <= 9) merged.rows = [txt];
      else {
        let cut = Math.ceil(txt.length / 2);
        const sp = txt.indexOf(' ');
        if (sp > 2 && sp < txt.length - 1) { merged.rows = [txt.slice(0, sp), txt.slice(sp + 1)]; }
        else { merged.rows = [txt.slice(0, cut), txt.slice(cut)]; }
      }
    }
    merged.size = Math.round(merged.size * LYRIC_SIZE_SCALE);
    merged.gap = Math.round(merged.gap * LYRIC_GAP_SCALE);
    if (merged.y < 150) merged.y += 6;
    merged.size = Math.round(merged.size * LYRIC_BOOST);
    merged.gap = Math.round(merged.gap * LYRIC_BOOST);
    if (merged.y < 150) merged.y += 30;
    return merged;
  };

  /* ── 逐帧缓存的确定性随机表 ─────────────────────────────── */
  MV.TABLES = {};
  (function buildTables() {
    const r = rng(2232026);
    const stars = [];
    for (let i = 0; i < 320; i++) stars.push({ x: r() * W, y: r() * H, s: 0.5 + r() * 1.8, a: 0.15 + r() * 0.75, p: r() * TAU, sp: 0.25 + r() * 1.1, hue: r() });
    const dust = [];
    for (let i = 0; i < 110; i++) dust.push({ x: r() * W, y: r() * H, s: 0.6 + r() * 2.2, a: 0.08 + r() * 0.28, vx: -8 + r() * 16, vy: -10 - r() * 22, p: r() * TAU });
    MV.TABLES.stars = stars;
    MV.TABLES.dust = dust;
  })();
})();
