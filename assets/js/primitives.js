/* ═══════════════════════════════════════════════════════════════════════
   10 · 绘图基元：辉光精灵、文字、七段数码、路径
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const MV = window.MV;
  const { W, H, CX, CY, TAU, U, C } = MV;
  const { clamp, lerp, smooth, fract, hash, mod } = U;

  const FONT = {
    serif: '"serif-0","serif-1","Noto Serif SC","Songti SC","SimSun",serif',
    sans: '"sans-0","sans-1","Noto Sans SC","PingFang SC","Microsoft YaHei UI",sans-serif',
    mono: '"JYMono","IBM Plex Mono","Cascadia Mono",Consolas,monospace',
    display: '"JYDisplay","Cormorant Garamond","Times New Roman",serif'
  };
  MV.FONT = FONT;

  /* ── 辉光精灵 ─────────────────────────────────────────── */
  MV.initSprites = function () {
    if (MV.sprites) return;
    const sp = {};
    const make = (stops) => {
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const g = c.getContext('2d');
      const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      for (const [p, col] of stops) grad.addColorStop(p, col);
      g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
      return c;
    };
    const mk = (core, mid, edge) => make([
      [0, core], [0.14, mid], [0.34, C.rgba(mid, 0.62)], [0.6, C.rgba(edge, 0.22)], [0.82, C.rgba(edge, 0.045)], [1, C.rgba(edge, 0)]
    ]);
    sp.white = mk('rgba(255,255,255,1)', '#e9f5ff', '#b9d9f3');
    sp.soft = mk('rgba(255,255,255,.85)', '#e2f0ff', '#c4dcf2');
    sp.amber = mk('rgba(255,249,226,1)', '#ffbe62', '#ff8c32');
    sp.amberSoft = mk('rgba(255,240,208,.8)', '#ffb45c', '#e78b3c');
    sp.red = mk('rgba(255,232,236,1)', '#ef5478', '#a51b3e');
    sp.rose = mk('rgba(255,240,247,1)', '#ff7bae', '#b43068');
    sp.wine = mk('rgba(255,220,232,.92)', '#a1264c', '#450c20');
    sp.ice = mk('rgba(247,254,255,1)', '#8fe4ff', '#318ed1');
    sp.blue = mk('rgba(224,242,255,1)', '#6fb8ff', '#2a57ba');
    sp.green = mk('rgba(240,255,248,1)', '#5bffb7', '#0f9a69');
    sp.violet = mk('rgba(246,239,255,1)', '#aa8cff', '#5736bf');
    sp.pink = mk('rgba(255,243,251,1)', '#ff90ca', '#b83787');
    sp.dust = mk('rgba(255,255,255,.92)', '#d6ecfa', '#9fbfd8');
    sp.rainbow = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const g = c.getContext('2d');
      const cols = [['#ffe4a8', '#ffb049'], ['#ff9db8', '#e24b78'], ['#d4a1ff', '#8b64ff'], ['#aef1ff', '#42bde8'], ['#c5ffd8', '#52e0a0']];
      g.globalCompositeOperation = 'lighter';
      for (const [mid, edge] of cols) {
        const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
        grad.addColorStop(0, C.rgba(mid, 0.65)); grad.addColorStop(0.26, C.rgba(mid, 0.43)); grad.addColorStop(0.58, C.rgba(edge, 0.16)); grad.addColorStop(1, C.rgba(edge, 0));
        g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
      }
      return c;
    })();
    MV.sprites = sp;
  };

  function glow(ctx, key, x, y, r, a = 1, add = true) {
    const sp = MV.sprites && (MV.sprites[key] || MV.sprites.white);
    if (!sp || r <= 0 || a <= 0) return;
    const prevOp = ctx.globalCompositeOperation;
    if (add) ctx.globalCompositeOperation = 'lighter';
    const prev = ctx.globalAlpha;
    ctx.globalAlpha = prev * clamp(a);
    ctx.drawImage(sp, x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = prev;
    ctx.globalCompositeOperation = prevOp;
  }
  MV.glow = glow;

  /* ── 声纹频谱环：把当前频段画成一圈围绕主体的声压刻线 ─────────────
     场景内的“声音可视化”基元：第一幕的晶核、第七幕的坍缩核都用它；
     不用 HUD 底板，只是从被画对象自身向外生长的一段段光。 */
  function audioSpectrumRing(ctx, cx, cy, rx, ry, t, o = {}) {
    if (!MV.WAVE || MV.audioSource === 'custom' || typeof MV.spectrumAt !== 'function') return;
    const tt = t == null ? (MV.songTime || 0) : t;
    const sp = o.spectrum || MV.spectrumAt(tt);
    if (!sp) return;
    const alpha = o.alpha == null ? 1 : o.alpha;
    if (alpha <= 0.003) return;
    const add = o.add == null ? 20 : o.add;
    const base = o.base == null ? 3.5 : o.base;
    const width = o.width == null ? 1.75 : o.width;
    const start = o.start == null ? -Math.PI / 2 : o.start;
    const sweep = o.sweep == null ? TAU : o.sweep;
    const floor = o.floor == null ? 0.2 : o.floor;
    const gain = o.gain == null ? 0.62 : o.gain;
    const colors = o.colors || ['#ffd391', '#ffa9c2', '#92e5ff'];
    const n = sp.length;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha *= clamp(alpha);
    ctx.translate(cx, cy);
    if (o.rot) ctx.rotate(o.rot);
    ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const a = clamp(sp[i]);
      const ang = start + (i + 0.5) / n * sweep;
      const len = base + a * add;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const x0 = ca * rx, y0 = sa * ry;
      const x1 = ca * (rx + len), y1 = sa * (ry + len * (ry / rx));
      ctx.strokeStyle = C.rgba(colors[Math.min(colors.length - 1, Math.floor(i / n * colors.length))], floor + a * gain);
      ctx.lineWidth = width;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    }
    ctx.restore();
  }
  MV.audioSpectrumRing = audioSpectrumRing;

  /* ── 基础形状 ─────────────────────────────────────────── */
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(typeof r === 'number' ? r : 16, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function poly(ctx, pts, close = true) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    if (close) ctx.closePath();
  }
  function polyPath(ctx, pts, close = true) {
    if (close) {
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
    } else {
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    }
  }
  function line(ctx, x1, y1, x2, y2, color, width = 1, alpha = 1) {
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.restore();
  }
  function polyline(ctx, pts, color, width = 1.5, alpha = 1, add = false) {
    if (!pts || pts.length < 2) return;
    ctx.save();
    if (add) ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha *= alpha; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke(); ctx.restore();
  }
  function drawDiamond(ctx, x, y, r, fill, stroke, lw = 1) {
    ctx.save(); ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    ctx.restore();
  }

  /* ── 文字 ─────────────────────────────────────────────── */
  function setFont(ctx, size, fam = 'serif', weight = 400, style = 'normal') {
    ctx.font = style + ' ' + weight + ' ' + size + 'px ' + (FONT[fam] || fam);
  }
  function text(ctx, str, x, y, o = {}) {
    const { size = 32, fam = 'sans', weight = 400, color = '#fff', align = 'left', baseline = 'alphabetic', alpha = 1, ls = 0, style = 'normal',
      shadow = null, shadowBlur = 0, stroke = null, strokeWidth = 0, glowColor = null, glowBlur = 0, maxWidth = null } = o;
    if (alpha <= 0 || str === '' || str == null) return;
    ctx.save();
    setFont(ctx, size, fam, weight, style);
    ctx.textAlign = align; ctx.textBaseline = baseline;
    if ('letterSpacing' in ctx) ctx.letterSpacing = ls + 'px';
    ctx.globalAlpha *= clamp(alpha);
    if (shadow) { ctx.shadowColor = shadow; ctx.shadowBlur = shadowBlur || 8; ctx.shadowOffsetY = 1.5; }
    if (glowColor) { ctx.shadowColor = glowColor; ctx.shadowBlur = glowBlur || 12; }
    if (stroke) { ctx.lineJoin = 'round'; ctx.strokeStyle = stroke; ctx.lineWidth = strokeWidth || 2; ctx.strokeText(str, x, y, maxWidth || undefined); }
    ctx.fillStyle = color;
    ctx.fillText(str, x, y, maxWidth || undefined);
    ctx.restore();
  }
  function spacedWidth(ctx, str, ls) {
    let w = 0;
    for (const ch of str) w += ctx.measureText(ch).width + ls;
    return Math.max(0, w - ls);
  }
  function spaced(ctx, str, x, y, o = {}) {
    const { size = 48, fam = 'serif', weight = 400, color = '#fff', align = 'center', alpha = 1, ls = 10, baseline = 'alphabetic', shadow = null, shadowBlur = 0 } = o;
    if (alpha <= 0) return 0;
    ctx.save(); setFont(ctx, size, fam, weight);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.textBaseline = baseline; ctx.globalAlpha *= clamp(alpha);
    if (shadow) { ctx.shadowColor = shadow; ctx.shadowBlur = shadowBlur || 8; }
    ctx.fillStyle = color;
    const chars = Array.from(str);
    const widths = chars.map((ch) => ctx.measureText(ch).width);
    const total = widths.reduce((a, b) => a + b, 0) + ls * Math.max(0, chars.length - 1);
    let cx0 = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
    ctx.textAlign = 'left';
    for (let i = 0; i < chars.length; i++) { ctx.fillText(chars[i], cx0, y); cx0 += widths[i] + ls; }
    ctx.restore();
    return total;
  }
  function fmtTime(sec, centis = false) {
    sec = Math.max(0, sec);
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    if (!centis) return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    const cs = Math.floor((sec - Math.floor(sec)) * 100);
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + '.' + String(cs).padStart(2, '0');
  }
  MV.fmtTime = fmtTime;

  /* ── 七段数码时钟 ─────────────────────────────────────── */
  const SEG = {
    '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgecd', '7': 'abc', '8': 'abcdefg', '9': 'abfgcd',
    '-': 'g', ' ': '', '_': 'g'
  };
  function sevenSeg(ctx, str, cx, cy, h, thick, color, alpha = 1, o = {}) {
    const { glowBlur = 0, offAlpha = 0.07, add = true, gapRatio = 0.15, colonRatio = 0.24 } = o;
    if (alpha <= 0) return;
    const dw = h * 0.5, gap = h * gapRatio, cw = h * colonRatio;
    let total = 0;
    for (const ch of str) total += (ch === ':' ? cw : dw) + gap;
    total -= gap;
    let px = cx - total / 2;
    ctx.save();
    if (add) ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha *= clamp(alpha);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (glowBlur > 0) { ctx.shadowColor = color; ctx.shadowBlur = glowBlur; }
    const y0 = cy - h / 2, ym = cy, y1 = cy + h / 2;
    const padY = thick * 0.95;
    const segY0 = y0 + padY, segY1 = y1 - padY, segYM = ym;
    for (const ch of str) {
      if (ch === ':') {
        ctx.fillStyle = color;
        for (const yy of [cy - h * 0.17, cy + h * 0.17]) { ctx.beginPath(); ctx.arc(px + cw / 2, yy, thick * 0.68, 0, TAU); ctx.fill(); }
        px += cw + gap; continue;
      }
      const xL = px + thick * 0.62, xR = px + dw - thick * 0.62;
      // 轻微前倾的终端数字
      const sk = h * 0.045;
      const on = SEG[ch] !== undefined ? SEG[ch] : '';
      const drawSeg = (s, a) => {
        if (a <= 0) return;
        ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = color; ctx.lineWidth = thick;
        ctx.beginPath();
        const d = sk * 0.4;
        if (s === 'a') { ctx.moveTo(xL - d + 2, segY0); ctx.lineTo(xR - d - 2, segY0); }
        else if (s === 'g') { ctx.moveTo((xL + xR) / 2 + 0.5, segYM); ctx.lineTo((xL + xR) / 2 - 0.5, segYM); ctx.stroke(); ctx.restore(); return; }
        else if (s === 'd') { ctx.moveTo(xL + d + 2, segY1); ctx.lineTo(xR + d - 2, segY1); }
        else if (s === 'f') { ctx.moveTo(xL - d * 0.5, segY0 + thick * 0.9); ctx.lineTo(xL + d * 0.5, segYM - thick * 0.85); }
        else if (s === 'b') { ctx.moveTo(xR - d * 0.5, segY0 + thick * 0.9); ctx.lineTo(xR + d * 0.5, segYM - thick * 0.85); }
        else if (s === 'e') { ctx.moveTo(xL + d * 0.5, segYM + thick * 0.85); ctx.lineTo(xL - d * 0.5, segY1 - thick * 0.9); }
        else if (s === 'c') { ctx.moveTo(xR + d * 0.5, segYM + thick * 0.85); ctx.lineTo(xR - d * 0.5, segY1 - thick * 0.9); }
        ctx.stroke(); ctx.restore();
      };
      // 中段用更长的横线
      const gxL = xL + thick * 0.95, gxR = xR - thick * 0.95;
      for (const s of 'abcdefg') {
        if (on.includes(s)) {
          ctx.save(); ctx.globalAlpha *= 1; ctx.strokeStyle = color; ctx.lineWidth = thick; ctx.beginPath();
          const d = sk * 0.3;
          if (s === 'a') { ctx.moveTo(gxL - d + 2, segY0); ctx.lineTo(gxR - d - 2, segY0); }
          else if (s === 'g') { ctx.moveTo(gxL + d * 0.3, segYM); ctx.lineTo(gxR + d * 0.3, segYM); }
          else if (s === 'd') { ctx.moveTo(gxL + d + 2, segY1); ctx.lineTo(gxR + d - 2, segY1); }
          else if (s === 'f') { ctx.moveTo(xL - d, segY0 + thick * 1.15); ctx.lineTo(xL + d, segYM - thick * 0.95); }
          else if (s === 'b') { ctx.moveTo(xR - d, segY0 + thick * 1.15); ctx.lineTo(xR + d, segYM - thick * 0.95); }
          else if (s === 'e') { ctx.moveTo(xL + d, segYM + thick * 0.95); ctx.lineTo(xL - d, segY1 - thick * 1.15); }
          else if (s === 'c') { ctx.moveTo(xR + d, segYM + thick * 0.95); ctx.lineTo(xR - d, segY1 - thick * 1.15); }
          ctx.stroke(); ctx.restore();
        } else if (offAlpha > 0) {
          ctx.save(); ctx.globalAlpha *= offAlpha; ctx.strokeStyle = color; ctx.lineWidth = thick * 0.9;
          const d = sk * 0.3; ctx.beginPath();
          if (s === 'a') { ctx.moveTo(gxL - d + 2, segY0); ctx.lineTo(gxR - d - 2, segY0); }
          else if (s === 'g') { ctx.moveTo(gxL + d * 0.3, segYM); ctx.lineTo(gxR + d * 0.3, segYM); }
          else if (s === 'd') { ctx.moveTo(gxL + d + 2, segY1); ctx.lineTo(gxR + d - 2, segY1); }
          else if (s === 'f') { ctx.moveTo(xL - d, segY0 + thick * 1.15); ctx.lineTo(xL + d, segYM - thick * 0.95); }
          else if (s === 'b') { ctx.moveTo(xR - d, segY0 + thick * 1.15); ctx.lineTo(xR + d, segYM - thick * 0.95); }
          else if (s === 'e') { ctx.moveTo(xL + d, segYM + thick * 0.95); ctx.lineTo(xL - d, segY1 - thick * 1.15); }
          else if (s === 'c') { ctx.moveTo(xR + d, segYM + thick * 0.95); ctx.lineTo(xR - d, segY1 - thick * 1.15); }
          ctx.stroke(); ctx.restore();
        }
      }
      px += dw + gap;
    }
    ctx.restore();
  }

  /* ── 星野 ─────────────────────────────────────────────── */
  function starField(ctx, t, alpha = 1, o = {}) {
    const { top = 0, bottom = H, drift = 0, shift = 0 } = o;
    const stars = MV.TABLES.stars;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      let y = mod(s.y + drift * (0.2 + s.s * 0.10), H);
      if (y < top || y > bottom) continue;
      const tw = 0.58 + 0.42 * Math.sin(t * s.sp + s.p);
      const a = s.a * tw * alpha;
      if (a < 0.02) continue;
      const x = mod(s.x + shift * (0.2 + (s.hue - 0.5) * 0.15), W);
      ctx.globalAlpha = clamp(a);
      ctx.fillStyle = s.hue > 0.82 ? '#ffd9ac' : s.hue < 0.16 ? '#a9e4ff' : '#e7f2ff';
      const r = s.s * 0.65;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      if (s.s > 1.85) { ctx.globalAlpha = a * 0.4; ctx.fillRect(x - r * 3.2, y - 0.35, r * 6.4, 0.7); ctx.fillRect(x - 0.35, y - r * 3.2, 0.7, r * 6.4); }
    }
    ctx.restore();
  }

  /* ── 七段数码 · 清晰的圆角笔段（大号 00:00 与远处的电子钟共用） ── */
  function sevenSegClean(ctx, str, cx, cy, h, thick, color, alpha = 1, o = {}) {
    const { glowBlur = 0, offAlpha = 0.06, add = true, gapRatio = .16, colonRatio = .24 } = o;
    if (alpha <= 0.002) return;
    const dw = h * .5, gap = h * gapRatio, cw = h * colonRatio, t = thick, unit = h * .01;
    let total = 0;
    for (const ch of str) total += (ch === ':' ? cw : dw) + gap;
    total -= gap;
    let px = cx - total / 2;
    const y0 = cy - h / 2, y1 = cy + h / 2, g = t * .055, rad = Math.min(t * .24, 6);
    const baseA = ctx.globalAlpha * clamp(alpha);
    ctx.save();
    if (add) ctx.globalCompositeOperation = 'lighter';
    if (glowBlur > 0) { ctx.shadowColor = color; ctx.shadowBlur = glowBlur; }
    const bar = (x, y, w, hh) => { if (w <= 0 || hh <= 0) return; rr(ctx, x, y, w, hh, Math.min(rad, w * .3, hh * .36)); ctx.fill(); };
    for (const ch of str) {
      if (ch === ':') {
        ctx.globalAlpha = baseA; ctx.fillStyle = color;
        for (const yy of [cy - h * .16, cy + h * .16]) bar(px + cw * .5 - t * .48, yy - t * .48, t * .96, t * .96);
        px += cw + gap; continue;
      }
      const on = SEG[ch] !== undefined ? SEG[ch] : '';
      // 先点亮本段，再以很低的透明度描出未亮的笔段，像真正的电子钟
      for (let pass = 0; pass < 2; pass++) {
        const lit = pass === 0;
        if (lit) { ctx.globalAlpha = baseA; ctx.fillStyle = color; }
        else { ctx.globalAlpha = baseA * offAlpha; ctx.fillStyle = color; ctx.shadowBlur = 0; }
        for (const s of 'abcdefg') {
          if ((lit && !on.includes(s)) || (!lit && on.includes(s))) continue;
          const xL = px, xR = px + dw;
          if (s === 'a') bar(xL + t + g, y0, dw - 2 * (t + g), t);
          else if (s === 'g') bar(xL + t + g, cy - t / 2, dw - 2 * (t + g), t);
          else if (s === 'd') bar(xL + t + g, y1 - t, dw - 2 * (t + g), t);
          else if (s === 'f') bar(xL, y0 + t + g, t, h / 2 - t * 1.5 - g * 2);
          else if (s === 'b') bar(xR - t, y0 + t + g, t, h / 2 - t * 1.5 - g * 2);
          else if (s === 'e') bar(xL, cy + t / 2 + g, t, h / 2 - t * 1.5 - g * 2);
          else if (s === 'c') bar(xR - t, cy + t / 2 + g, t, h / 2 - t * 1.5 - g * 2);
        }
      }
      px += dw + gap;
    }
    ctx.restore();
  }

  /* ── 章节角标（融入画面的电影标记，而非固定 UI） ───────── */
  function chapterMark(ctx, t, scene, dark = true) {
    // 控制栏或开场海报出现时，让出左上角的位置；只有当画面独自呼吸（UI 已淡出）时，章节印签才浮现
    const st = MV.state;
    if (st && st.clean) return;
    if (st && st.ready) {
      const fr = document.getElementById('frame');
      if (fr && !fr.classList.contains('ui-off') && (st.gateVisible || !fr.classList.contains('idle'))) return;
    }
    const a = smooth(0.4, 1.6, t) * (1 - smooth(scene.end - 0.9, scene.end - 0.1, t) * 0.6);
    if (a <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = a;
    const col = dark ? 'rgba(225,241,250,.58)' : 'rgba(20,38,52,.48)';
    const accent = dark ? 'rgba(255,193,110,.92)' : 'rgba(180,108,40,.88)';
    ctx.fillStyle = accent; ctx.fillRect(38, 46, 5, 5);
    text(ctx, scene.no + ' / 10', 52, 55, { size: 13.5, fam: 'mono', color: col, weight: 400, ls: 1.1 });
    text(ctx, scene.short, 138, 56, { size: 19, fam: 'serif', color: dark ? 'rgba(239,247,251,.82)' : 'rgba(19,36,48,.76)', weight: 400, ls: 2.2, alpha: .92 });
    ctx.restore();
  }

  Object.assign(MV, { rr, poly, polyPath, line, polyline, drawDiamond, setFont, text, spaced, spacedWidth, sevenSeg: sevenSegClean, starField, chapterMark });
})();
