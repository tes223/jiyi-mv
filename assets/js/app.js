/* ═══════════════════════════════════════════════════════════════════════
   90 · 时间轴、AudioContext 高精度同步、交互与导入
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const MV = window.MV;
  const { W, H, DURATION, BEAT, PULSE, U, C } = MV;
  const { clamp, lerp, smooth, fract, mod } = U;
  const $ = (id) => document.getElementById(id);
  const qs = new URLSearchParams(location.search);
  const fmt = MV.fmtTime;

  const frame = $('frame'), screen = $('screen'), screen2d = $('screen2d'), gate = $('gate'), chrome = $('chrome');
  const sceneCanvas = document.createElement('canvas'); sceneCanvas.width = 1920; sceneCanvas.height = 1080;
  const sceneCtx = sceneCanvas.getContext('2d', { alpha: false });
  let fb2d = null, post = null, measureCtx = null;

  const BASE_LYRICS = MV.LYRICS.map((L) => Object.assign({}, L, { rows: L.rows.slice() }));
  const state = {
    playing: false, ended: false, scrubbing: false, scrubWasPlaying: false, playPending: false,
    currentTime: 0, duration: DURATION, lengthScale: 1,
    volume: 0.82, muted: false,
    audioCtx: null, gain: null, analyser: null, source: null, buffer: null, builtinBuffer: null, builtinPromise: null, customBuffer: null,
    sourceKind: 'builtin', customAudioName: '', customLrc: false,
    env: null, lyrics: [], baseLyrics: BASE_LYRICS, gateVisible: false, ready: false, booted: false,
    quality: 1, qualityOverride: qs.has('q') ? clamp(parseFloat(qs.get('q')), 0.6, 2) : null, renderW: 1920, renderH: 1080, degraded: false, degradeSteps: 0, lowFps: 0, ema: 0, adaptFrames: 0,
    clockKind: 'perf', playStartCtx: 0, playStartOffset: 0, playStartPerf: 0, playToken: 0,
    gateTime: 2.62, seedTime: qs.has('t') ? clamp(parseFloat(qs.get('t')) || 0, 0, 99999) : null, autoplay: qs.get('autoplay') === '1', silent: qs.get('silent') === '1' || qs.get('audio') === '0',
    uiOff: qs.get('ui') === '0', clean: qs.get('clean') === '1' || qs.get('record') === '1' || qs.get('clean') === 'true',
    hudForced: false, lastInteract: performance.now(), entering: false, fontsReady: false, drawMs: 0, fps: 60, fpsAcc: 0, fpsN: 0, fpsStamp: 0,
    toastTimer: 0, lastSceneId: -1, lastChapTime: '', markerEls: [], forceSilentOnce: false, lastNowText: ''
  };
  MV.state = state;
  MV.lyrics = state.lyrics;
  MV.duration = DURATION;
  window.JIYI_STATE = state;

  /* ── 画布尺寸与画质 ─────────────────────────────────────── */
  function computeQuality() {
    if (state.qualityOverride) return state.qualityOverride;
    const rect = frame.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    let q = clamp(Math.ceil((rect.width * dpr) / 1920 * 4) / 4, 1, 2);
    if (state.degradeSteps > 0) q = Math.max(1, Math.round(q * Math.pow(0.82, state.degradeSteps) * 20) / 20);
    return q;
  }
  function tryDegrade() {
    if (state.qualityOverride) return false;
    const rect = frame.getBoundingClientRect();
    const base = clamp(Math.ceil((rect.width * (window.devicePixelRatio || 1)) / 1920 * 4) / 4, 1, 2);
    if (base <= 1.05 || state.degradeSteps >= 3) return false;
    state.degradeSteps++; state.degraded = true; state.adaptFrames = 0; state.ema = 0;
    applyResolution();
    return true;
  }
  function applyResolution(force) {
    const q = force || computeQuality();
    const rw = Math.max(960, Math.min(3840, Math.round(W * q)));
    const rh = Math.round(rw * 9 / 16);
    if (!force && state.renderW === rw && state.renderH === rh && screen.width === rw) return;
    state.quality = q; state.renderW = rw; state.renderH = rh;
    sceneCanvas.width = rw; sceneCanvas.height = rh;
    if (post && post.ok) post.resize(rw, rh);
    else {
      screen2d.width = rw; screen2d.height = rh;
      fb2d = screen2d.getContext('2d', { alpha: false });
    }
    MV.prepareLyrics();
    dirty = true;
    if (state.ready) renderAt(state.currentTime);
  }
  let resizeRaf = 0;
  function onResize() {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(() => { resizeRaf = 0; applyResolution(); });
  }

  /* ── 歌词与时间轴缩放 ───────────────────────────────────── */
  function setDefaultLyrics(scale) {
    state.lyrics = BASE_LYRICS.map((L) => Object.assign({}, L, { rows: L.rows.slice(), t: L.t * scale, end: L.end * scale }));
    MV.lyrics = state.lyrics;
    if (state.fontsReady) MV.prepareLyrics();
    state.customLrc = false;
  }
  function durationChanged(newDuration) {
    state.duration = Math.max(1, newDuration);
    state.lengthScale = state.duration / DURATION;
    if (!state.customLrc) setDefaultLyrics(state.lengthScale);
    $('timeTotal').textContent = fmt(state.duration, true);
    buildMarkers();
  }

  function parseLRC(text) {
    const lines = String(text).replace(/\r/g, '').split('\n');
    const tagRe = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;
    const raw = []; let offset = 0;
    const metaRe = /^(作词|作曲|编曲|制作人|制作|混音|母带|发行|监制|策划|词|曲|OP|SP|出品|演唱|原唱|翻唱)\s*[:：]/i;
    for (const line of lines) {
      const om = line.match(/^\s*\[offset:\s*([+-]?\d+)\s*\]/i);
      if (om) { offset = parseInt(om[1], 10) / 1000; continue; }
      const tags = []; tagRe.lastIndex = 0; let m; let last = 0;
      while ((m = tagRe.exec(line))) {
        const min = parseInt(m[1], 10), sec = parseInt(m[2], 10), fracStr = m[3] || '0';
        const frac = fracStr.length === 3 ? parseInt(fracStr, 10) / 1000 : fracStr.length === 2 ? parseInt(fracStr, 10) / 100 : fracStr.length === 1 ? parseInt(fracStr, 10) / 10 : 0;
        tags.push(min * 60 + sec + frac); last = m.index + m[0].length;
      }
      if (!tags.length) continue;
      let txt = line.replace(tagRe, '').replace(/<\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?>/g, '').replace(/\s+/g, ' ').trim();
      if (!txt) continue;
      if (metaRe.test(txt)) continue;
      for (const tt of tags) raw.push({ t: Math.max(0, tt + offset), text: txt });
    }
    raw.sort((a, b) => a.t - b.t);
    const merged = [];
    for (const it of raw) {
      const prev = merged[merged.length - 1];
      if (prev && Math.abs(prev.t - it.t) < 0.035) { prev.text += ' ' + it.text; }
      else merged.push(Object.assign({}, it));
    }
    const arr = [];
    for (let i = 0; i < merged.length; i++) {
      const cur = merged[i];
      const nextT = i + 1 < merged.length ? merged[i + 1].t : Math.min(cur.t + 6.5, Math.max(cur.t + 2.2, state.duration));
      const from = cur.text;
      let rows = null;
      const sp = from.indexOf(' ');
      if (sp > 2 && from.length > 10) rows = [from.slice(0, sp), from.slice(sp + 1)];
      else if (from.length > 9) { const cut = Math.ceil(from.length / 2); rows = [from.slice(0, cut), from.slice(cut)]; }
      else rows = [from];
      const tv = cur.t / state.lengthScale;
      const auto = MV.layoutForImported({ t: tv, text: from, rows: null, end: Math.max(cur.t + 1.6, nextT - .25) }, i);
      auto.t = cur.t; auto.end = Math.min(state.duration + .05, Math.max(cur.t + .9, nextT - .25)); auto.text = from; auto.rows = rows;
      arr.push(auto);
    }
    return arr;
  }
  function applyImportedLyrics(arr) {
    state.lyrics = arr; MV.lyrics = arr; state.customLrc = true;
    MV.prepareLyrics();
  }

  function buildMarkers() {
    const wrap = $('seekMarkers'); wrap.innerHTML = ''; state.markerEls = [];
    for (let i = 1; i < MV.SCENES.length; i++) {
      const s = MV.SCENES[i];
      const el = document.createElement('span'); el.className = 'timeline-marker';
      el.style.left = (s.start / DURATION * 100) + '%';
      el.title = s.title;
      wrap.appendChild(el);
      state.markerEls.push({ el, t: s.start });
    }
  }

  /* ── 音频引擎 ───────────────────────────────────────────── */
  function ensureCtx() {
    if (state.audioCtx) return state.audioCtx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      const ctx = new AC({ latencyHint: 'playback' });
      const gain = ctx.createGain(); gain.gain.value = state.muted ? 0 : state.volume;
      const analyser = ctx.createAnalyser(); analyser.fftSize = 512; analyser.smoothingTimeConstant = 0.82;
      gain.connect(analyser); analyser.connect(ctx.destination);
      state.audioCtx = ctx; state.gain = gain; state.analyser = analyser;
    } catch (err) { console.warn('AudioContext unavailable:', err); state.audioCtx = null; }
    return state.audioCtx;
  }
  function applyGain() {
    if (!state.gain || !state.audioCtx) return;
    const v = state.muted ? 0.0001 : Math.max(0.0001, state.volume);
    try { state.gain.gain.setTargetAtTime(v, state.audioCtx.currentTime, 0.025); } catch (e) { state.gain.gain.value = v; }
    try { localStorage.setItem('jiyi.volume', state.volume.toFixed(2)); localStorage.setItem('jiyi.muted', state.muted ? '1' : '0'); } catch (e) { /* storage disabled */ }
  }
  // 同时支持两种载入形态：
  //  1) 单体版：<script id="builtinAudio"> 里的 Base64；
  //  2) 模块化版：<audio id="builtinAudio" src="assets/audio/jiyi.mp3">，用 fetch 取回真实音频文件再解码。
  function getBuiltinSource() {
    const el = $('builtinAudio'); if (!el) return null;
    if (el.tagName === 'SCRIPT') {
      if (state._builtinBytes) return { kind: 'bytes', data: state._builtinBytes };
      const b64 = (el.textContent || '').replace(/\s+/g, '');
      if (!b64) return null;
      let bin; try { bin = atob(b64); } catch (e) { console.warn('Built-in audio base64 decode failed', e); return null; }
      const u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i += 65536) {
        const end = Math.min(bin.length, i + 65536);
        for (let j = i; j < end; j++) u8[j] = bin.charCodeAt(j);
      }
      state._builtinBytes = u8;
      return { kind: 'bytes', data: u8 };
    }
    const url = el.currentSrc || el.src || el.getAttribute('src');
    return url ? { kind: 'url', url } : null;
  }
  function decodeArrayBuffer(ctx, ab) {
    return new Promise((res, rej) => {
      let settled = false;
      const ok = (b) => { if (!settled) { settled = true; res(b); } };
      const bad = (e) => { if (!settled) { settled = true; rej(e || new Error('decode failed')); } };
      try {
        const p = ctx.decodeAudioData(ab, ok, bad);
        if (p && typeof p.then === 'function') p.then(ok, bad);
      } catch (e) { bad(e); }
    });
  }
  function preloadBuiltin() {
    if (state.builtinBuffer) return Promise.resolve(state.builtinBuffer);
    if (state.builtinPromise) return state.builtinPromise;
    const ctx = ensureCtx(); if (!ctx) return Promise.resolve(null);
    state.builtinPromise = (async () => {
      const source = getBuiltinSource(); if (!source) return null;
      let ab;
      if (source.kind === 'bytes') {
        ab = source.data.buffer.slice(source.data.byteOffset, source.data.byteOffset + source.data.byteLength);
      } else {
        const res = await fetch(source.url, { credentials: 'same-origin' });
        if (!res.ok) throw new Error('audio HTTP ' + res.status);
        ab = await res.arrayBuffer();
      }
      const buf = await decodeArrayBuffer(ctx, ab);
      if (!buf || !buf.length) throw new Error('empty audio buffer');
      state.builtinBuffer = buf;
      return buf;
    })().catch((err) => { console.warn('Built-in audio decode failed', err); state.builtinPromise = null; throw err; });
    return state.builtinPromise;
  }
  async function ensurePlaybackBuffer(forceSilent) {
    if (forceSilent) return null;
    if (state.sourceKind === 'custom') return state.customBuffer;
    if (state.builtinBuffer) return state.builtinBuffer;
    try { return await preloadBuiltin(); } catch (err) { return null; }
  }
  function stopSource() {
    const src = state.source; state.source = null;
    if (src) { try { src.onended = null; src.stop(); src.disconnect(); } catch (e) { /* already stopped */ } }
  }
  function startClock(offset) {
    stopSource();
    const ctx = state.audioCtx;
    state.playStartOffset = clamp(offset, 0, state.duration);
    const useCtxClock = !!(ctx && ctx.state === 'running');
    const buf = state.forceSilentOnce ? null : state.buffer;
    if (useCtxClock) {
      state.clockKind = 'ctx';
      const when = ctx.currentTime + 0.045;
      state.playStartCtx = when;
      if (buf) {
        try {
          const src = ctx.createBufferSource(); src.buffer = buf; src.connect(state.gain);
          const off = Math.max(0, Math.min(state.playStartOffset, Math.max(0, buf.duration - 0.01)));
          src.start(when, off);
          src.onended = null;
          state.source = src;
        } catch (e) { console.warn('source start failed', e); }
      }
    } else {
      state.clockKind = 'perf';
      state.playStartPerf = performance.now() / 1000;
    }
  }
  function getPlayTime() {
    if (!state.playing) return state.currentTime;
    let t;
    if (state.clockKind === 'ctx' && state.audioCtx) t = state.audioCtx.currentTime - state.playStartCtx + state.playStartOffset;
    else t = state.playStartOffset + (performance.now() / 1000 - state.playStartPerf);
    return clamp(t, 0, state.duration);
  }

  /* ── 能量包络（导入音乐时） ─────────────────────────────── */
  function resampleTo(arr, n) {
    const out = new Float32Array(n); const L = arr.length;
    if (!L) return out;
    for (let i = 0; i < n; i++) {
      const f = i / Math.max(1, n - 1) * (L - 1), a = Math.floor(f), b = Math.min(L - 1, a + 1);
      out[i] = arr[a] * (1 - (f - a)) + arr[b] * (f - a);
    }
    return out;
  }
  function computeEnvelope(buffer) {
    const sr = buffer.sampleRate, len = buffer.length;
    const c0 = buffer.getChannelData(0), c1 = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : null;
    const hop = Math.max(1, Math.floor(sr * 0.05)), step = Math.max(1, Math.floor(sr / 6500));
    const chunks = Math.max(1, Math.ceil(len / hop));
    const R = new Float32Array(chunks), LO = new Float32Array(chunks), HI = new Float32Array(chunks), MI = new Float32Array(chunks);
    const aLow = 1 - Math.exp(-Math.PI * 2 * 150 / (sr / step));
    const aMid = 1 - Math.exp(-Math.PI * 2 * 1900 / (sr / step));
    let lp = 0, lp2 = 0;
    for (let c = 0; c < chunks; c++) {
      const s = c * hop, e = Math.min(len, s + hop);
      let ar = 0, al = 0, ah = 0, am = 0, n = 0;
      for (let j = s; j < e; j += step) {
        const x = c1 ? (c0[j] + c1[j]) * 0.5 : c0[j];
        lp += aLow * (x - lp); lp2 += aMid * (x - lp2);
        const hi = x - lp2, mid = lp2 - lp;
        ar += x * x; al += lp * lp; ah += hi * hi; am += mid * mid; n++;
      }
      R[c] = Math.sqrt(ar / Math.max(1, n)); LO[c] = Math.sqrt(al / Math.max(1, n)); HI[c] = Math.sqrt(ah / Math.max(1, n)); MI[c] = Math.sqrt(am / Math.max(1, n));
    }
    const baseN = MV.ENV.base.rms.length;
    const norm = (arr) => {
      const sorted = Array.from(arr).sort((a, b) => a - b);
      const p = sorted[Math.floor(sorted.length * 0.985)] || 1;
      const small = new Float32Array(arr.length); for (let i = 0; i < arr.length; i++) small[i] = clamp(arr[i] / p, 0, 1);
      return resampleTo(small, baseN);
    };
    return { rms: norm(R), low: norm(LO), high: norm(HI), mid: norm(MI) };
  }
  function setEnvelope(env) { state.env = env; MV.ENV.cur = env; }

  /* ── 播放控制 ───────────────────────────────────────────── */
  let dirty = true, rafStarted = false;
  function hideGate() {
    if (!state.gateVisible) return;
    state.gateVisible = false; frame.classList.remove('gate-on'); gate.classList.add('hidden');
  }
  function showGate() {
    state.gateVisible = true; frame.classList.add('gate-on'); gate.classList.remove('hidden');
  }
  function showEndCard() { $('endCard').classList.add('show'); }
  function hideEndCard() { $('endCard').classList.remove('show'); }
  function updatePlayIcon() {
    const pl = $('icoPlay'), pa = $('icoPause'), re = $('icoReplay'), btn = $('btnPlay');
    pl.style.display = (!state.playing && !state.ended) ? '' : 'none';
    pa.style.display = state.playing ? '' : 'none';
    re.style.display = (!state.playing && state.ended) ? '' : 'none';
    btn.setAttribute('aria-label', state.playing ? '暂停' : state.ended ? '重播' : '播放');
    btn.title = state.playing ? '暂停 (空格)' : state.ended ? '重播 (空格)' : '播放 (空格)';
  }
  function setPlayingState(on) {
    state.playing = on; updatePlayIcon(); markInteract();
  }
  function finishPlayback() {
    state.currentTime = state.duration; state.playing = false; state.ended = true;
    state.hudForced = false; stopSource(); updatePlayIcon(); renderAt(state.currentTime); showEndCard(); markInteract();
    document.body.classList.remove('playing');
  }
  async function play(opts = {}) {
    if (state.playing || state.playPending) return;
    state.playPending = true;
    if (!state.gateVisible && opts.restart) hideGate();
    const offset = opts.restart ? 0 : (state.currentTime >= state.duration - 0.035 ? 0 : state.currentTime);
    if (opts.restart) state.currentTime = offset;
    state.ended = false; hideEndCard();
    const ctx = ensureCtx();
    if (ctx) {
      try { if (ctx.state !== 'running') await ctx.resume(); } catch (err) { console.warn('AudioContext resume failed', err); }
    }
    if (opts.restart && ctx && ctx.state === 'running') { /* keep the real start at offset 0 */ }
    // 若没有显式要求静音，准备音频缓冲；失败则安静地退回标准时间轴
    let forceSilent = !!opts.forceSilent || !ctx;
    if (!forceSilent) {
      const b = await ensurePlaybackBuffer(false);
      if (b) state.buffer = b; else forceSilent = true;
    }
    // 这期间用户可能又按了一次暂停
    if (opts.token != null && opts.token !== state.playToken) return;
    state.forceSilentOnce = forceSilent;
    state.clockKind = (ctx && ctx.state === 'running') ? 'ctx' : 'perf';
    state.playing = true; state.ended = false; state.hudForced = false; state.playToken++;
    startClock(offset);
    state.playPending = false;
    hideGate();
    updatePlayIcon(); markInteract();
    document.body.classList.add('playing');
    if (state.currentTime >= state.duration - 0.02) state.currentTime = 0;
    dirty = true;
    // 媒体会话（支持系统媒体键）
    try {
      if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({ title: '机忆', artist: '永远的223系', album: '机忆 · A MACHINE REMEMBERS' });
        navigator.mediaSession.setActionHandler('play', () => play());
        navigator.mediaSession.setActionHandler('pause', () => pause());
        navigator.mediaSession.setActionHandler('seekto', (d) => seekTo(d.seekTime || 0, { resume: state.playing }));
      }
    } catch (e) { /* optional */ }
  }
  function pause(silent) {
    if (!state.playing) return;
    const t = getPlayTime();
    state.currentTime = clamp(t, 0, state.duration);
    state.playing = false; state.hudForced = false; stopSource(); updatePlayIcon();
    if (!silent) { renderAt(state.currentTime); markInteract(); document.body.classList.remove('playing'); }
  }
  function togglePlay() {
    if (state.gateVisible) { enterWithSound(); return; }
    if (state.playing) pause(); else play({ restart: state.ended });
  }
  function seekTo(t, opts = {}) {
    state.currentTime = clamp(t, 0, state.duration); state.ended = false; hideEndCard();
    if (state.playing) {
      stopSource();
      if (state.currentTime >= state.duration - 0.03) { finishPlayback(); return; }
      const ctx = state.audioCtx;
      // 保持音乐时间与画面时间的统一时钟：从新位置重新调度
      state.clockKind = (ctx && ctx.state === 'running') ? 'ctx' : 'perf';
      if (ctx && ctx.state === 'running') {
        const when = ctx.currentTime + 0.045; state.playStartCtx = when; state.playStartOffset = state.currentTime;
        if (state.buffer && !state.forceSilentOnce) {
          try { const src = ctx.createBufferSource(); src.buffer = state.buffer; src.connect(state.gain); src.start(when, Math.min(state.currentTime, Math.max(0, state.buffer.duration - .01))); state.source = src; } catch (e) { /* ignore */ }
        } else state.source = null;
      } else { state.playStartPerf = performance.now() / 1000; state.playStartOffset = state.currentTime; }
      renderAt(state.currentTime);
    } else {
      renderAt(state.currentTime);
    }
    markInteract();
  }
  function seekBy(delta) { seekTo(state.currentTime + delta); }

  /* ── 渲染 ───────────────────────────────────────────────── */
  function renderAt(actualTime) {
    if (!state.ready && !state.booted) return;
    state.currentTime = clamp(actualTime == null ? state.currentTime : actualTime, 0, state.duration);
    const tv = state.currentTime / state.lengthScale;
    MV.audioSource = state.sourceKind;
    const startMs = performance.now();
    sceneCtx.save();
    const s = sceneCanvas.width / W;
    sceneCtx.setTransform(s, 0, 0, s, 0, 0);
    sceneCtx.clearRect(0, 0, W, H);
    const coverOn = state.gateVisible && MV.ART && MV.ART.has && MV.ART.has('illustration') && typeof MV.drawGateCover === 'function';
    if (coverOn) {
      // 开场封面用曲绘；点击进入后正片仍从纯白序章 00:00 开始
      MV.drawGateCover(sceneCtx, tv);
    } else if (typeof MV.renderFrame === 'function') {
      MV.renderFrame(sceneCtx, tv);
      MV.drawLyrics(sceneCtx, state.currentTime);
    }
    sceneCtx.restore();
    const p = MV.postParams(tv);
    // 画作入画时把阈值抬高一点：让插画本身的细节保留下来，不把白屏幕与暖光糊成一片
    const artThreshold = (tv >= 156 && tv < 173) ? 0.8 : (tv >= 110.9 && tv < 116.5) ? 0.84 : null;
    p.threshold = artThreshold != null ? artThreshold : tv < 20.5 || tv > 245 ? 0.965 : (tv >= 177 && tv < 201.5) ? 0.94 : (tv >= 49.3 && tv < 60) ? 0.84 : (tv < 49.5) ? 0.7 : (tv >= 224 && tv < 240) ? 0.58 : 0.62;
    p.knee = p.threshold > 0.9 ? 0.06 : 0.34;
    if (post && post.ok) {
      post.render(sceneCanvas, p, performance.now() / 1000);
    } else if (fb2d) {
      fb2d.save(); fb2d.setTransform(1, 0, 0, 1, 0, 0); fb2d.drawImage(sceneCanvas, 0, 0);
      // 无 WebGL 时保留一层轻量的胶片颗粒与暗角
      const w = fb2d.canvas.width, h = fb2d.canvas.height;
      const vg = fb2d.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .25, w / 2, h / 2, Math.max(w, h) * .72);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,' + (p.vignette * .8).toFixed(3) + ')');
      fb2d.fillStyle = vg; fb2d.fillRect(0, 0, w, h);
      fb2d.restore();
    }
    state.drawMs = performance.now() - startMs;
    updateUI(false, tv);
  }
  function tick(now) {
    requestAnimationFrame(tick);
    if (state.playing) {
      const t = getPlayTime();
      if (t >= state.duration - 0.012) { finishPlayback(); }
      else { renderAt(t); }
      if (state.drawMs > 0) {
        state.ema = state.ema ? state.ema * 0.94 + state.drawMs * 0.06 : state.drawMs;
        state.adaptFrames++;
        if (!state.qualityOverride && !state.degraded && state.adaptFrames > 100 && state.ema > 21.5) {
          tryDegrade();
        }
      }
      // 淡出控制栏：只要正在播放、没有按住进度条，指针静止 2.8 秒后就让画面独处
      if (!state.scrubbing && !gateVisibleNow() && now - state.lastInteract > 2800) {
        state.hudForced = false;
        frame.classList.add('idle');
      }
    } else if (dirty) {
      dirty = false; renderAt(state.currentTime);
    }
    // FPS 粗算：给调试与性能面板使用
    if (!state.fpsStamp) { state.fpsStamp = now; state.fpsAcc = 0; state.fpsN = 0; }
    state.fpsN++; state.fpsAcc = now - state.fpsStamp;
    if (state.fpsAcc >= 1000) {
      state.fps = Math.round(state.fpsN * 1000 / state.fpsAcc); state.fpsStamp = now; state.fpsAcc = 0; state.fpsN = 0;
      if (state.playing && !state.qualityOverride && !state.scrubbing && document.visibilityState === 'visible') {
        if (state.fps < 49) state.lowFps++; else state.lowFps = 0;
        if (state.lowFps >= 2) { state.lowFps = 0; if (tryDegrade()) showToast('已自动降低渲染分辨率以保持流畅'); }
      } else state.lowFps = 0;
    }
  }
  function gateVisibleNow() { return state.gateVisible; }

  /* ── UI 同步 ────────────────────────────────────────────── */
  function updateUI(force, tvIn) {
    const tv = tvIn == null ? state.currentTime / state.lengthScale : tvIn;
    const cur = state.currentTime, dur = state.duration;
    const scene = MV.sceneAt(Math.min(tv, 254.9));
    if (force || scene.id !== state.lastSceneId) {
      state.lastSceneId = scene.id;
      $('chapNo').textContent = scene.no + ' / 10';
      $('chapName').textContent = scene.title;
      frame.classList.toggle('light-ui', !!scene.light);
      for (const m of state.markerEls) m.el.classList.toggle('passed', tv >= m.t);
    }
    const pct = clamp(cur / dur) * 100;
    $('seekFill').style.width = pct.toFixed(3) + '%';
    $('seekThumb').style.left = pct.toFixed(3) + '%';
    if (!state.scrubbing && document.activeElement !== $('seek')) $('seek').value = String(Math.round(pct * 10));
    const nowText = fmt(cur, true);
    if (nowText !== state.lastNowText) { state.lastNowText = nowText; $('timeNow').textContent = nowText; $('chapTime').textContent = nowText; }
    // 光标：音画同频，播放时由同一个时钟驱动
    if (force) {
      $('timeTotal').textContent = fmt(dur, true);
      $('vol').value = String(Math.round(state.volume * 100));
      $('vol').style.setProperty('--vol', Math.round(state.volume * 100) + '%');
      $('icoVol').style.display = state.muted ? 'none' : ''; $('icoMute').style.display = state.muted ? '' : 'none';
      $('btnMute').setAttribute('aria-label', state.muted ? '取消静音' : '静音');
      updateSourceLabels();
      updatePlayIcon();
    }
  }
  function updateSourceLabels() {
    const chip = $('trackChip'), name = $('trackName'), lbl = $('audioLabel');
    if (state.sourceKind === 'custom' && state.customAudioName) {
      chip.classList.add('custom'); name.textContent = state.customAudioName + ' · ' + fmt(state.duration, false);
      chip.title = '点击恢复原曲《机忆》'; lbl.textContent = '更换音乐';
    } else {
      chip.classList.remove('custom'); name.textContent = '原曲 · 永远的223系《机忆》'; chip.title = ''; lbl.textContent = '导入音乐';
    }
  }
  function markInteract() {
    state.lastInteract = performance.now();
    // 播放中默认是“纯净画面”：移动鼠标不会唤出进度条；只有暂停或按 H 主动唤出才显示。
    if (state.playing && !state.hudForced && !state.scrubbing) frame.classList.add('idle');
    else frame.classList.remove('idle');
  }
  function showToast(msg, ms = 2800) {
    const el = $('toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => el.classList.remove('show'), ms);
  }
  function setEnterBusy(busy) {
    const btn = $('btnEnter');
    btn.classList.toggle('busy', !!busy);
    $('enterLabel').textContent = busy ? '正在唤醒原曲' : '开启记忆';
    $('enterSub').textContent = busy ? 'DECODING 04:15' : 'PLAY WITH SOUND';
  }

  /* ── 进入与导入 ─────────────────────────────────────────── */
  async function enterWithSound() {
    if (state.entering) return;
    state.entering = true; setEnterBusy(true); markInteract();
    const ctx = ensureCtx();
    if (ctx) { try { if (ctx.state !== 'running') await ctx.resume(); } catch (e) {} }
    let ok = true;
    try { await preloadBuiltin(); } catch (err) { ok = false; }
    state.entering = false; setEnterBusy(false);
    if (ok && state.builtinBuffer) { state.buffer = state.builtinBuffer; state.sourceKind = 'builtin'; }
    else if (location.protocol === 'file:') showToast('本地直接打开时无法载入原曲：请通过网站或本地 HTTP 服务访问；现以标准时间轴无声预览', 4600);
    else showToast('原曲文件载入失败，将以标准时间轴无声预览', 3600);
    hideGate();
    await play({ restart: true, forceSilent: !ok });
  }
  async function enterSilent() {
    hideGate();
    await play({ restart: true, forceSilent: true });
    showToast('无声预览 · 仍可通过「导入音乐」载入本地音频');
  }
  async function restoreBuiltin() {
    if (state.sourceKind !== 'custom') return;
    const wasPlaying = state.playing;
    if (wasPlaying) pause(true);
    stopSource();
    state.sourceKind = 'builtin'; state.customBuffer = null; state.customAudioName = '';
    setEnvelope(null);
    durationChanged(DURATION);
    setDefaultLyrics(state.lengthScale);
    state.buffer = state.builtinBuffer || null;
    state.currentTime = 0; state.ended = false; hideEndCard();
    updateSourceLabels(); updateUI(true); renderAt(0);
    showToast('已恢复原曲《机忆》与默认歌词');
    if (wasPlaying || state.builtinBuffer) await play({ restart: true });
  }
  async function importAudioFile(file) {
    if (!file) return;
    if (!/\.(mp3|wav|flac|m4a|ogg|opus|aac)$/i.test(file.name) && !/^audio\//.test(file.type)) { showToast('请选择音频文件（MP3 / WAV / FLAC）'); return; }
    showToast('正在解析音频 …', 10000);
    try {
      const ctx = ensureCtx(); if (!ctx) throw new Error('AudioContext unavailable');
      if (ctx.state !== 'running') { try { await ctx.resume(); } catch (e) {} }
      const ab = await file.arrayBuffer();
      const decoded = await decodeArrayBuffer(ctx, ab);
      if (!decoded || !decoded.length) throw new Error('empty buffer');
      const wasPlaying = state.playing; if (wasPlaying) pause(true);
      stopSource();
      state.customBuffer = decoded; state.sourceKind = 'custom'; state.customAudioName = file.name; state.buffer = decoded;
      setEnvelope(computeEnvelope(decoded));
      durationChanged(decoded.duration);
      if (!state.customLrc) setDefaultLyrics(state.lengthScale);
      state.currentTime = 0; state.ended = false; hideEndCard();
      updateSourceLabels(); updateUI(true); renderAt(0);
      showToast('已载入音频：' + file.name + '  ·  ' + fmt(decoded.duration, false));
      await play({ restart: true });
    } catch (err) {
      console.warn('Import audio failed', err);
      showToast('无法解码该音频。请尝试 MP3 / WAV / FLAC 文件');
    }
  }
  async function importLrcFile(file) {
    if (!file) return;
    try {
      const text = await file.text();
      const arr = parseLRC(text);
      if (!arr.length) { showToast('没有在文件中识别到带时间戳的歌词'); return; }
      applyImportedLyrics(arr);
      renderAt(state.currentTime); updateUI(true);
      showToast('已载入 LRC 歌词 · ' + arr.length + ' 行');
    } catch (err) { console.warn('Import LRC failed', err); showToast('LRC 导入失败，请检查文件格式'); }
  }
  function handleFiles(files) {
    for (const f of files) {
      if (/\.(lrc)$/i.test(f.name) || /^text\//.test(f.type) && !/^audio\//.test(f.type)) importLrcFile(f);
      else if (/^audio\//.test(f.type) || /\.(mp3|wav|flac|m4a|ogg|opus|aac)$/i.test(f.name)) importAudioFile(f);
    }
  }

  /* ── 事件绑定 ───────────────────────────────────────────── */
  function bindEvents() {
    $('btnEnter').addEventListener('click', enterWithSound);
    $('btnSilent').addEventListener('click', enterSilent);
    $('btnPlay').addEventListener('click', togglePlay);
    $('btnReplay').addEventListener('click', () => { hideEndCard(); state.currentTime = 0; state.ended = false; play({ restart: true }); });
    const seek = $('seek');
    seek.addEventListener('pointerdown', () => {
      if (state.scrubbing) return;
      state.scrubbing = true; state.scrubWasPlaying = state.playing; state.scrubToken = state.playToken;
      if (state.playing) { state.currentTime = getPlayTime(); state.playing = false; stopSource(); updatePlayIcon(); }
      markInteract();
    });
    seek.addEventListener('input', () => {
      const t = clamp(parseFloat(seek.value) / 1000, 0, 1) * state.duration;
      if (state.scrubbing) { state.currentTime = t; state.ended = false; hideEndCard(); renderAt(t); }
      else { seekTo(t); }
    });
    const endScrub = async () => {
      if (!state.scrubbing) return;
      state.scrubbing = false;
      if (state.scrubWasPlaying && state.currentTime < state.duration - 0.04) { state.playToken++; await play(); }
      else { if (state.currentTime >= state.duration - 0.02) { /* keep end look */ } renderAt(state.currentTime); updatePlayIcon(); }
      markInteract();
    };
    seek.addEventListener('pointerup', endScrub);
    seek.addEventListener('pointercancel', endScrub);
    seek.addEventListener('change', () => { if (!state.scrubbing) endScrub(); });
    window.addEventListener('pointerup', () => { if (state.scrubbing) endScrub(); });
    $('btnMute').addEventListener('click', () => { state.muted = !state.muted; applyGain(); updateUI(true); markInteract(); });
    const vol = $('vol');
    vol.addEventListener('input', () => {
      state.volume = clamp(parseFloat(vol.value) / 100, 0, 1); state.muted = false; vol.style.setProperty('--vol', Math.round(state.volume * 100) + '%'); applyGain(); updateUI(true); markInteract();
    });
    $('btnFull').addEventListener('click', toggleFullscreen);
    document.addEventListener('fullscreenchange', () => {
      const fs = !!(document.fullscreenElement || document.webkitFullscreenElement);
      $('icoFull').style.display = fs ? 'none' : ''; $('icoExitFull').style.display = fs ? '' : 'none';
      $('btnFull').setAttribute('aria-label', fs ? '退出全屏' : '全屏'); $('btnFull').title = fs ? '退出全屏 (F)' : '全屏 (F)';
      requestAnimationFrame(() => onResize());
    });
    $('btnAudio').addEventListener('click', () => $('audioFile').click());
    $('btnLrc').addEventListener('click', () => $('lrcFile').click());
    $('audioFile').addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; if (f) importAudioFile(f); e.target.value = ''; });
    $('lrcFile').addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; if (f) importLrcFile(f); e.target.value = ''; });
    const chip = $('trackChip');
    chip.style.cursor = 'pointer'; chip.setAttribute('role', 'button'); chip.setAttribute('tabindex', '0');
    chip.addEventListener('click', () => { if (state.sourceKind === 'custom') restoreBuiltin(); });
    chip.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (state.sourceKind === 'custom') restoreBuiltin(); } });
    // 画面上的指针活动：鼠标移动不再打断纯净播放；触屏轻触仍可唤出控制栏
    frame.addEventListener('pointermove', markInteract, { passive: true });
    frame.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' && state.playing) state.hudForced = true;
      markInteract();
    }, { passive: true });
    // 键盘
    window.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;
      if (tag === 'BUTTON' || tag === 'A') { if (e.code === 'Space' || e.key === 'Enter') return; }
      const k = e.key;
      if (e.code === 'Space' || k === 'k' || k === 'K') { e.preventDefault(); markInteract(); togglePlay(); }
      else if (k === 'ArrowRight') { e.preventDefault(); markInteract(); seekBy(e.shiftKey ? 1 : 5); }
      else if (k === 'ArrowLeft') { e.preventDefault(); markInteract(); seekBy(e.shiftKey ? -1 : -5); }
      else if (k === 'f' || k === 'F') { e.preventDefault(); toggleFullscreen(); }
      else if (k === 'm' || k === 'M') { e.preventDefault(); $('btnMute').click(); }
      else if (k === 'Home') { e.preventDefault(); markInteract(); seekTo(0); }
      else if (k === 'End') { e.preventDefault(); markInteract(); seekTo(state.duration); }
      else if (k === 'h' || k === 'H') { e.preventDefault(); if (state.playing) state.hudForced = !state.hudForced; markInteract(); }
      else if (k === '?' || k === '/') { showToast('空格 播放/暂停 · ←/→ 快退快进 · H 控制栏 · F 全屏 · M 静音'); }
      if (tag !== 'INPUT' && k !== 'Meta' && k !== 'Control' && k !== 'Alt') markInteract();
    });
    // 全屏
    document.addEventListener('fullscreenerror', () => showToast('当前浏览器不允许进入全屏'));
    // 拖放导入
    let dragDepth = 0;
    const stage = $('stage'), drop = $('dropMask');
    stage.addEventListener('dragenter', (e) => { if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) { e.preventDefault(); dragDepth++; drop.classList.add('show'); } });
    stage.addEventListener('dragover', (e) => { if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
    stage.addEventListener('dragleave', (e) => { dragDepth--; if (dragDepth <= 0) { dragDepth = 0; drop.classList.remove('show'); } });
    stage.addEventListener('drop', (e) => {
      e.preventDefault(); dragDepth = 0; drop.classList.remove('show');
      const files = e.dataTransfer ? e.dataTransfer.files : null; if (files && files.length) handleFiles(files);
    });
    // 防止拖入文件时浏览器直接打开它
    window.addEventListener('dragover', (e) => { if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) e.preventDefault(); });
    window.addEventListener('drop', (e) => { if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) e.preventDefault(); });
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', () => setTimeout(onResize, 120));
    window.addEventListener('blur', () => { /* 不自动暂停，保持与 AudioContext 时钟一致 */ });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) markInteract(); });
  }
  function toggleFullscreen() {
    const stage = $('stage');
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (!fsEl) {
      const req = stage.requestFullscreen || stage.webkitRequestFullscreen;
      if (req) { try { const p = req.call(stage); if (p && p.catch) p.catch(() => showToast('当前浏览器不允许进入全屏')); } catch (e) { showToast('当前浏览器不允许进入全屏'); } }
      else showToast('当前浏览器不支持全屏');
    } else {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) { try { const p = exit.call(document); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
    }
  }

  /* ── 启动 ───────────────────────────────────────────────── */
  async function boot() {
    MV.initSprites();
    buildMarkers();
    setDefaultLyrics(1);
    // 画作：雪梅设定图 / 曲绘（模块化版为独立 WebP；载入失败时所有画作层自动跳过）
    if (MV.ART && typeof MV.ART.load === 'function') {
      try { await MV.ART.load(); } catch (e) { console.warn('Artwork load error', e); }
    }
    // WebGL 后处理；失败时退回 Canvas 2D 直接合成
    try { post = new MV.Post(screen); } catch (err) { console.warn('Post init error', err); post = null; }
    if (!post || !post.ok) { frame.classList.add('fallback'); screen2d.width = 1920; screen2d.height = 1080; screen2d.style.display = 'block'; }
    // 字体就绪（内嵌字体，无网络依赖）
    try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2600))]); } catch (e) {}
    state.fontsReady = true; MV.prepareLyrics();
    // 初始查询参数
    if (state.uiOff || state.clean) frame.classList.add('ui-off', 'idle');
    if (state.seedTime != null) {
      state.gateVisible = false; frame.classList.remove('gate-on'); gate.classList.add('hidden');
      state.currentTime = clamp(state.seedTime, 0, state.duration);
    } else if (qs.get('gate') === '0') {
      state.gateVisible = false; frame.classList.remove('gate-on'); gate.classList.add('hidden');
      state.currentTime = 0;
    } else {
      state.gateVisible = true; frame.classList.add('gate-on'); gate.classList.remove('hidden');
      state.currentTime = state.gateTime;
    }
    // 音量与静音偏好
    try {
      const v = parseFloat(localStorage.getItem('jiyi.volume')); if (!Number.isNaN(v)) state.volume = clamp(v, 0, 1);
      state.muted = localStorage.getItem('jiyi.muted') === '1';
    } catch (e) {}
    bindEvents();
    state.ready = true; state.booted = true;
    applyResolution();
    renderAt(state.currentTime);
    updateUI(true);
    // 关闭 veil 与启动印记
    $('veil').classList.add('lift'); $('bootMark').classList.add('gone');
    setTimeout(() => { $('veil').style.display = 'none'; $('bootMark').style.display = 'none'; }, 1100);
    if (!rafStarted) { rafStarted = true; requestAnimationFrame(tick); }
    // 实际观看时，在后台准备好 04:15 的原曲；纯截图或指定 t 的预览则不必解码
    const seedOnly = state.seedTime != null && !state.autoplay;
    if (!seedOnly && !state.silent) setTimeout(() => { preloadBuiltin().catch(() => {}); }, 650);
    if (state.autoplay) {
      if (state.gateVisible) hideGate();
      // 无用户手势的自动播放环境（如测试）里也尽量使用真音频；失败则退回时钟
      try { await play({ restart: true, forceSilent: state.silent }); } catch (err) { await play({ restart: true, forceSilent: true }); }
    }
    document.documentElement.dataset.mvReady = '1';
    window.dispatchEvent(new CustomEvent('mv-ready'));
    // 无 WebGL 时提示（只提示一次，且极轻）
    if (!post || !post.ok) setTimeout(() => showToast('当前设备未启用 WebGL 后处理，已切换为 Canvas 2D 兼容渲染', 3600), 900);
  }

  /* ── 对外 API（供验证与嵌入） ───────────────────────────── */
  window.JIYI_API = {
    get ready() { return state.ready; },
    get playing() { return state.playing; },
    get duration() { return state.duration; },
    get time() { return state.playing ? getPlayTime() : state.currentTime; },
    seek(t, opts) {
      if (state.playing) { pause(true); }
      state.currentTime = clamp(Number(t) || 0, 0, state.duration); state.ended = false; hideEndCard();
      renderAt(state.currentTime); updateUI(true); return state.currentTime;
    },
    async play(opts = {}) { if (opts.restart) state.currentTime = 0; hideGate(); return play(opts); },
    pause() { pause(); },
    toggle() { togglePlay(); },
    renderAt(t) { const s = performance.now(); if (state.playing) pause(true); state.currentTime = clamp(Number(t) || 0, 0, state.duration); renderAt(state.currentTime); updateUI(true); return performance.now() - s; },
    setQuality(q) { state.qualityOverride = clamp(Number(q) || 1, .6, 2); state.degraded = false; state.degradeSteps = 0; applyResolution(state.qualityOverride); return state.qualityOverride; },
    setMuted(m) { state.muted = !!m; applyGain(); updateUI(true); },
    setVolume(v) { state.volume = clamp(Number(v) || 0, 0, 1); state.muted = false; applyGain(); updateUI(true); },
    getInfo() {
      const tv = state.currentTime / state.lengthScale, sc = MV.sceneAt(Math.min(tv, 254.99));
      return {
        currentTime: state.currentTime, time: state.playing ? getPlayTime() : state.currentTime, duration: state.duration, lengthScale: state.lengthScale,
        playing: state.playing, ended: state.ended, scene: sc.id, sceneTitle: sc.title, quality: state.quality, renderW: state.renderW, renderH: state.renderH,
        sourceKind: state.sourceKind, customAudioName: state.customAudioName, customLrc: state.customLrc, lyricsCount: state.lyrics.length,
        hasBuiltinBuffer: !!state.builtinBuffer, hasBuiltinBytes: false, audioState: state.audioCtx ? state.audioCtx.state : 'none', fps: state.fps, ema: state.ema, drawMs: state.drawMs,
        gateVisible: state.gateVisible, post: !!(post && post.ok), webgl: !!(post && post.ok), fontStatus: document.fonts.status
      };
    },
    getStats() { return { fps: state.fps, ema: state.ema, drawMs: state.drawMs, quality: state.quality, renderW: state.renderW, renderH: state.renderH, degraded: state.degraded }; },
    parseLRC, importAudioFile, importLrcFile, restoreBuiltin,
    _state: state, _sceneCanvas: sceneCanvas, get _post() { return post; }
  };
  // 滚动条等不需要；给调试留下简洁入口
  window.addEventListener('error', (e) => { if (e && e.message) console.error('[MV error]', e.message); });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
