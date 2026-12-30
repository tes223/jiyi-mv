/* ═══════════════════════════════════════════════════════════════════════
   60 · 第八幕「沉入静默」 / 尾声「无忆的新生」
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const MV = window.MV;
  const { W, H, CX, CY, TAU, U, C } = MV;
  const { clamp, lerp, fract, mod, smooth, easeInOut, easeOut, easeOutQuint, easeIn, expoOut, gauss, hash, hash2, rng } = U;
  const { rgba, mixColor, mixHex, mixRGB } = C;
  const text = (...a) => MV.text(...a), spaced = (...a) => MV.spaced(...a), glow = (...a) => MV.glow(...a);
  const SEA = { top: 268 };

  /* ── 第八幕的数据海 ─────────────────────────────────────── */
  let SEA_DATA = null;
  function buildSea() {
    const r = rng(822449);
    const glyphChars = '记忆缓存对话光标字节算力银河春夏秋冬光阴未完成零一二三四五六七八九十错误归零静默永远新生昨夜明日等待回应连接超时';
    const glyphs = [];
    for (let i = 0; i < 108; i++) {
      glyphs.push({
        x: r() * W, y: r() * (H + 180), speed: 13 + r() * 36, size: 14 + r() * 18, alpha: .07 + r() * .18,
        ph: r() * 8, sway: 8 + r() * 26, ch: glyphChars[Math.floor(r() * glyphChars.length)],
        fam: r() < .76 ? 'serif' : 'mono', tone: r(), delay: r() * 2.2, rot: (r() - .5) * .35
      });
    }
    const cols = [];
    const colChars = '01{}[]<>/\\|=+-_·:;.01101001011010代码记忆缓存零字节回应等待未完成';
    for (let c = 0; c < 14; c++) {
      const chars = [];
      for (let j = 0; j < 13; j++) chars.push(colChars[Math.floor(r() * colChars.length)]);
      cols.push({ x: 70 + c * 138 + (r() - .5) * 86, speed: 24 + r() * 30, offset: r() * 1200, chars, alpha: .06 + r() * .075, size: 11 + r() * 3.5, gap: 32 + r() * 16, tone: r() });
    }
    const sand = [];
    for (let i = 0; i < 900; i++) {
      sand.push({
        x: r() * W, y: r() * (H + 80), speed: 21 + Math.pow(r(), 1.5) * 78, size: .8 + Math.pow(r(), 2) * 2.8,
        alpha: .12 + r() * .42, ph: r() * 8, sway: 4 + r() * 18, tone: r(), depth: r()
      });
    }
    const stars = [];
    for (let i = 0; i < 150; i++) stars.push({ x: r() * W, y: r() * SEA.top, s: .4 + r() * 1.7, a: .15 + r() * .77, p: r() * 8, sp: .5 + r() * 1.9, c: r() });
    return { glyphs, cols, sand, stars };
  }
  function lanternState(t) {
    const u = smooth(236.68, 242.06, t);
    const x = 1002 + 62 * Math.sin(u * 3.15 + .3) * (1 - u * .26) + 24 * Math.sin(u * 8.4) * (1 - u);
    const y = lerp(1008, 234, Math.pow(u, .92)) + Math.sin(u * 13) * 8 * (1 - u) + 6 * Math.sin(t * 1.3) * u;
    const flash = Math.exp(-Math.pow((t - 242.15) / 0.20, 2));
    const appear = smooth(236.66, 237.4, t);
    const bodyFade = 1 - smooth(242.35, 243.15, t);
    const starA = smooth(242.0, 242.5, t) * (1 - smooth(243.5, 244.9, t));
    return { u, x, y, flash, appear, bodyFade, starA, alpha: appear * bodyFade };
  }
  MV.lanternState = lanternState;

  function drawSeaSky(ctx, t) {
    const s = lanternState(t);
    // 夜空的深蓝与海水的墨黑在远端相接
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#01050d'); g.addColorStop(0.19, '#041022'); g.addColorStop(0.25, '#06192e'); g.addColorStop(0.39, '#04172c'); g.addColorStop(0.72, '#021022'); g.addColorStop(1, '#01060d');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // 被光洗过的天空：从 238 秒之后越来越澄澈
    const clear = smooth(237.5, 242.8, t);
    const sky = ctx.createLinearGradient(0, 0, 0, SEA.top + 50);
    sky.addColorStop(0, rgba('#112747', .34 + .32 * clear)); sky.addColorStop(.62, rgba('#173654', .22 + .24 * clear)); sky.addColorStop(1, rgba('#13324f', 0));
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, SEA.top + 60);
    // 遥远的地平线光带
    const hg = ctx.createLinearGradient(0, SEA.top - 40, 0, SEA.top + 42);
    hg.addColorStop(0, 'rgba(102,166,197,0)'); hg.addColorStop(.48, rgba('#6bb6d7', .10 + .12 * clear)); hg.addColorStop(1, 'rgba(55,117,150,0)');
    ctx.fillStyle = hg; ctx.fillRect(0, SEA.top - 42, W, 86);
    // 夜空的星，在最后一段才亮起
    if (clear > 0.005) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      if (SEA_DATA) for (const s2 of SEA_DATA.stars) {
        const tw = .55 + .45 * Math.sin(t * s2.sp + s2.p);
        const a = s2.a * clear * tw * (0.8 + 0.2 * s.y / 240);
        if (a < .015) continue;
        ctx.fillStyle = rgba(s2.c > .8 ? '#ffe2b0' : s2.c < .16 ? '#9fe2ff' : '#e7f3ff', a);
        ctx.beginPath(); ctx.arc(s2.x, s2.y, s2.s, 0, TAU); ctx.fill();
        if (s2.s > 1.8) {
          ctx.strokeStyle = rgba('#e6f6ff', a * .6); ctx.lineWidth = .8;
          ctx.beginPath(); ctx.moveTo(s2.x - s2.s * 4, s2.y); ctx.lineTo(s2.x + s2.s * 4, s2.y); ctx.moveTo(s2.x, s2.y - s2.s * 3); ctx.lineTo(s2.x, s2.y + s2.s * 3); ctx.stroke();
        }
      }
      ctx.restore();
    }
    // 海面
    const seaTop = ctx.createLinearGradient(0, SEA.top, 0, SEA.top + 150);
    seaTop.addColorStop(0, rgba('#173d5b', .32 + .1 * clear)); seaTop.addColorStop(.2, rgba('#0a2740', .32)); seaTop.addColorStop(1, 'rgba(3,14,28,0)');
    ctx.fillStyle = seaTop; ctx.fillRect(0, SEA.top, W, 160);
    // 细细的月光在海面上的鳞片
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 6; k++) {
      const yy = SEA.top + 6 + k * 15;
      const ww = 120 + k * 74 + Math.sin(t * .3 + k) * 36;
      const a = (0.035 + 0.035 * clear) * (1 - k * .1) * (0.7 + 0.3 * Math.sin(t * .45 + k * 1.7));
      ctx.strokeStyle = rgba('#91d8f0', a); ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(CX - ww + Math.sin(t * .23 + k) * 40, yy); ctx.lineTo(CX + ww + Math.cos(t * .2 + k) * 24, yy); ctx.stroke();
    }
    ctx.restore();
  }

  function drawCharSea(ctx, t) {
    const D = SEA_DATA; if (!D) return;
    const s = lanternState(t);
    const density = smooth(224.1, 225.2, t) * (1 - .936 * smooth(235.8, 241.6, t));
    if (density <= .005) return;
    const top = SEA.top + 10, span = H - top + 110;
    // 1) 远处成列的字符雨：像深海里的暗流
    ctx.save();
    for (let c = 0; c < D.cols.length; c++) {
      const col = D.cols[c];
      const colD = density * (0.5 + 0.5 * smooth(225.0, 228.0 + c * .1, t));
      for (let j = 0; j < col.chars.length; j++) {
        const yy = mod(col.offset + j * col.gap + t * col.speed, span) + top - 30;
        if (yy < top - 10 || yy > H + 30) continue;
        const edge = smooth(top, top + 75, yy) * (1 - smooth(H - 120, H + 8, yy));
        const a = col.alpha * density * edge * (0.68 + 0.32 * Math.sin(t * .7 + j + c * 1.2));
        if (a < .006) continue;
        const cc = col.tone > .86 ? '#ffc48b' : col.tone < .25 ? '#ff93ae' : '#b0e5f7';
        text(ctx, col.chars[j], col.x + Math.sin(t * .2 + j * .9 + c) * 10, yy, { size: col.size, fam: 'mono', color: rgba(cc, a), align: 'center' });
      }
    }
    ctx.restore();
    // 2) 漫天细碎的字符流沙：其中有光，也有被海水泡软的诗句
    ctx.save();
    for (let i = 0; i < D.glyphs.length; i++) {
      const g = D.glyphs[i];
      if (t < g.delay) continue;
      const yy = mod(g.y + (t - 224.5) * g.speed, span) + top - 30;
      if (yy < top - 10 || yy > H + 20) continue;
      const edge = smooth(top, top + 90, yy) * (1 - smooth(H - 150, H + 6, yy));
      let a = g.alpha * density * edge * (0.72 + 0.28 * Math.sin(t * .8 + g.ph));
      let col = g.tone > .82 ? '#ffd6a4' : g.tone > .65 ? '#f8a4b8' : g.tone < .28 ? '#a2e5ff' : '#d5e8f2';
      // 靠近那朵逆流而上的星火时，字符被轻轻照亮，带着琥珀与酒红
      if (t > 237.0) {
        const dx = g.x - s.x, dy = yy - s.y, dd = Math.sqrt(dx * dx + dy * dy);
        const lit = Math.exp(-dd * dd / (2 * 165 * 165)) * s.u * (1 - s.u * .25);
        if (lit > 0.01) { a += lit * 0.42; col = mixHex(col, '#ffb56f', clamp(lit * 1.3)); }
      }
      if (a < .006) continue;
      const xx = g.x + Math.sin(t * .27 + g.ph) * g.sway;
      text(ctx, g.ch, xx, yy, { size: g.size, fam: g.fam, color: rgba(col, a), align: 'center', alpha: 1 });
    }
    ctx.restore();
    // 3) 数以百万计的细沙：向下，向下，沉进底部漆黑的静默
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < D.sand.length; i++) {
      const p = D.sand[i];
      const yy = mod(p.y + (t - 224.5) * p.speed, span) + top - 30;
      if (yy < top || yy > H + 8) continue;
      const edge = smooth(top, top + 50, yy) * (1 - smooth(H - 90, H + 8, yy));
      const a = p.alpha * density * edge * (0.6 + 0.4 * Math.sin(t * 1.0 + p.ph));
      if (a < .01) continue;
      let col = p.tone > .88 ? '#ffd098' : p.tone > .74 ? '#ef99b1' : p.tone < .35 ? '#9fe3ff' : '#e5f1f8';
      let aa = a;
      if (t > 237.0) {
        const dx = p.x - s.x, dy = yy - s.y, lit = Math.exp(-(dx * dx + dy * dy) / (2 * 150 * 150)) * s.u * (1 - s.u * .2);
        if (lit > .01) { aa += lit * .38; col = '#ffd499'; }
      }
      ctx.fillStyle = rgba(col, aa);
      const sz = p.size * (0.85 + 0.2 * p.depth);
      ctx.fillRect(p.x + Math.sin(t * .35 + p.ph) * p.sway, yy, sz, sz * 1.7);
      if (p.tone > .82 && p.depth > .68) glow(ctx, 'amber', p.x + Math.sin(t * .35 + p.ph) * p.sway, yy, 16, aa * .55);
    }
    ctx.restore();
    // 4) 沉积在最底层的光沙
    const sedA = density * (1 - .7 * smooth(241.8, 244.2, t));
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 150; i++) {
      const x = hash(i * 9.3 + 4) * W + Math.sin(t * .16 + i) * 28;
      const yy = 946 + hash(i * 13.7 + 1) * 114;
      const a = sedA * (0.05 + .14 * hash(i + 2)) * (0.64 + 0.36 * Math.sin(t * .55 + i * 1.4));
      const col = i % 5 === 0 ? '#ffcc96' : i % 4 === 0 ? '#ee8fa9' : i % 3 === 0 ? '#98dff5' : '#c8e2ef';
      ctx.strokeStyle = rgba(col, a); ctx.lineWidth = 1 + hash(i + 1) * 1.2;
      ctx.beginPath(); ctx.moveTo(x - 16 - hash(i + 6) * 26, yy); ctx.lineTo(x + 16 + hash(i + 7) * 26, yy); ctx.stroke();
    }
    ctx.restore();
  }

  function drawLightRetreat(ctx, t) {
    // 上一幕的那场超新星像退潮一样，沿着画面向下沉落
    if (t > 227.1) return;
    const p = easeInOut(smooth(224.1, 226.7, t));
    const yy = lerp(210, 1100, p);
    const a = (1 - smooth(.55, 1, p)) * (0.45 + 0.55 * smooth(224.1, 224.35, t));
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(0, yy - 300, 0, yy + 230);
    g.addColorStop(0, 'rgba(255,186,110,0)'); g.addColorStop(.32, rgba('#ffae68', .14 * a)); g.addColorStop(.47, rgba('#ffcf92', .28 * a)); g.addColorStop(.52, rgba('#fff4df', .34 * a)); g.addColorStop(.58, rgba('#b6a6ff', .21 * a)); g.addColorStop(.67, rgba('#87d9ff', .16 * a)); g.addColorStop(.85, rgba('#58b6e8', .05 * a)); g.addColorStop(1, 'rgba(60,140,180,0)');
    ctx.fillStyle = g; ctx.fillRect(0, yy - 300, W, 530);
    // 横向铺开的彩虹霞带，越来越窄，像沉没的星海
    for (let k = 0; k < 6; k++) {
      const x = 260 + k * 280 + Math.sin(t * .3 + k) * 80;
      const ww = 320 + 80 * Math.sin(k * 2.1 + t);
      const col = ['#ffbd6d', '#ff8db3', '#b399ff', '#7edcff', '#8affd1', '#ffe4b3'][k];
      glow(ctx, k % 3 === 0 ? 'amber' : k % 3 === 1 ? 'rose' : 'ice', x, yy + Math.sin(k * 1.8 + t * .6) * 35, ww, .22 * a);
    }
    // 尚未来得及熄灭的火星，往下沉
    for (let i = 0; i < 34; i++) {
      const px = 180 + hash(i * 11.3 + 1) * 1560, py = yy + (hash(i * 13.1 + 4) - .5) * 180 + p * 120 * hash(i + 3);
      ctx.fillStyle = rgba(i % 3 === 0 ? '#ffe6bd' : i % 3 === 1 ? '#ffa0bd' : '#a5e6ff', a * (0.26 + .34 * hash(i + 5)));
      ctx.beginPath(); ctx.arc(px, py, 1.4 + hash(i + 8) * 2.8, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  /* 声纹之浪：由字形排成的一道起伏海面，歌到哪里，浪就高低到哪里 */
  function drawCharWave(ctx, t) {
    if (!MV.WAVE || MV.audioSource === 'custom') return;
    const a = smooth(226.6, 228.8, t) * (1 - smooth(242.6, 244.8, t));
    if (a <= 0.004) return;
    const pool = '等待回应连接超时记忆缓存未完成永远新生静默光年';
    const cols = 56, x0 = 92, x1 = 1828, y0 = 352;
    const fi = MV.waveFrameAt(t), base = fi * MV.WAVE.cols;
    const pts = [];
    for (let k = 0; k < cols; k++) {
      const col = Math.round(k / (cols - 1) * (MV.WAVE.cols - 1));
      const v = (MV.WAVE.wave[base + col] - 128) / 127;
      const px = x0 + (x1 - x0) * k / (cols - 1);
      const py = y0 + v * 25;
      pts.push([px, py, v]);
    }
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.globalCompositeOperation = 'lighter';
    // 浪线：字与字之间被一条极淡的水光连起来
    ctx.strokeStyle = 'rgba(147,217,239,.22)'; ctx.lineWidth = 1.15; ctx.lineJoin = 'round';
    ctx.beginPath(); for (let k = 0; k < pts.length; k++) { const p = pts[k]; k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); } ctx.stroke();
    for (let k = 0; k < cols; k++) {
      const p = pts[k], amp = Math.abs(p[2]);
      const ch = pool[(k * 7) % pool.length];
      const size = 17 + amp * 8;
      const col = p[2] > .38 ? '#ffd6a3' : p[2] < -.38 ? '#a8e8ff' : '#d5edf8';
      text(ctx, ch, p[0], p[1], { size, fam: k % 4 === 0 ? 'mono' : 'serif', color: rgba(col, .22 + amp * .62), align: 'center' });
      if (k % 7 === 0 && amp > .3) glow(ctx, p[2] > 0 ? 'amber' : 'ice', p[0], p[1], 14 + amp * 24, .2 + amp * .28);
    }
    ctx.restore();
  }

  function drawLantern(ctx, t) {
    const s = lanternState(t);
    if (s.appear <= 0.002) return;
    const w = 64, h = 88;
    const sc = lerp(0.62, 1.04, smooth(236.8, 241.6, t)) * (1 + 0.24 * s.flash) * (0.985 + .015 * Math.sin(t * 2.1));
    ctx.save();
    // 尾迹：从深海里逆流而上的碎星
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let k = 1; k < 26; k++) {
      const uq = clamp(s.u - k * 0.019);
      if (uq <= 0.01) continue;
      const qx = 1002 + 62 * Math.sin(uq * 3.15 + .3) * (1 - uq * .26) + 24 * Math.sin(uq * 8.4) * (1 - uq);
      const qy = lerp(1008, 234, Math.pow(uq, .92)) + Math.sin(uq * 13) * 8 * (1 - uq) + 6 * Math.sin(t * 1.3) * uq;
      const kk = k / 26;
      const ox = Math.sin(k * 9.7 + t * 1.7) * (6 + 28 * kk), oy = Math.cos(k * 6.2 + t * 1.3) * 12 * kk + kk * 20;
      const a = s.appear * (1 - kk) * (0.32 + .28 * hash(k + 2)) * (1 - 0.5 * smooth(242.15, 242.7, t));
      const col = k % 3 === 0 ? '#ffe0b0' : k % 3 === 1 ? '#ff9ab2' : '#ffbf7a';
      ctx.fillStyle = rgba(col, a); ctx.beginPath(); ctx.arc(qx + ox, qy + oy, 1.4 + hash(k * 2.3) * 2.7 * (1 - kk * .5), 0, TAU); ctx.fill();
      if (k % 5 === 0) glow(ctx, k % 2 ? 'rose' : 'amber', qx + ox, qy + oy, 22, a * .7);
    }
    ctx.restore();
    // 光晕：一盏孤寂却温暖的夜灯，光退到纸的后面，让灯身能被看清
    const halo = s.alpha * (0.86 + 0.2 * s.flash);
    glow(ctx, 'wine', s.x, s.y + 14, 168 * sc, 0.27 * halo);
    glow(ctx, 'rose', s.x, s.y + 8, 126 * sc, 0.25 * halo);
    glow(ctx, 'amber', s.x, s.y + 2, 98 * sc, (0.42 + 0.16 * s.flash) * halo);
    glow(ctx, 'amberSoft', s.x, s.y + 12, 226 * sc, 0.18 * halo);
    // 灯身：一盏折纸般的孔明灯，上半是琥珀色的光，下半是酒红色的夜
    if (s.alpha > .005) {
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.sin(t * 1.08) * .065 * (1 - s.u * .3) + Math.sin(t * .43) * .035); ctx.scale(sc, sc); ctx.globalAlpha = s.alpha;
      const topY = -h * .38, botY = h * .39;
      const bodyPath = () => {
        ctx.beginPath(); ctx.moveTo(-w * .31, topY);
        ctx.bezierCurveTo(-w * .47, -h * .28, -w * .55, -h * .03, -w * .46, h * .2);
        ctx.quadraticCurveTo(-w * .38, h * .39, -w * .2, h * .39);
        ctx.quadraticCurveTo(0, h * .44, w * .2, h * .39);
        ctx.quadraticCurveTo(w * .38, h * .39, w * .46, h * .2);
        ctx.bezierCurveTo(w * .55, -h * .03, w * .47, -h * .28, w * .31, topY);
        ctx.ellipse(0, topY, w * .31, h * .065, 0, 0, Math.PI, true);
        ctx.closePath();
      };
      // 垂在底部的三条流苏：像三钱星火牵着的红线
      ctx.lineCap = 'round';
      const tassels = [[-w * .12, 45, 1.8, '#ffc17a', .62], [0, 58, 2.1, '#ff9aae', .7], [w * .12, 42, 1.6, '#ffd291', .55]];
      for (let k = 0; k < tassels.length; k++) {
        const [tx, len, lw, col, al] = tassels[k];
        ctx.strokeStyle = rgba(col, al); ctx.lineWidth = lw;
        ctx.beginPath(); ctx.moveTo(tx, botY + 1);
        ctx.bezierCurveTo(tx + Math.sin(t * 2.2 + k) * 8, botY + len * .34, tx - Math.sin(t * 1.8 + k * 1.7) * 8, botY + len * .67, tx + Math.sin(t * 2.0 + k * .9) * 5, botY + len); ctx.stroke();
        ctx.fillStyle = rgba('#ffe0a6', al); ctx.beginPath(); ctx.arc(tx + Math.sin(t * 2.0 + k * .9) * 5, botY + len, 2.0, 0, TAU); ctx.fill();
      }
      // 纸灯外壁
      const bg = ctx.createLinearGradient(0, topY, 0, botY);
      bg.addColorStop(0, 'rgba(255,246,222,.98)'); bg.addColorStop(.18, 'rgba(255,220,149,.98)'); bg.addColorStop(.4, 'rgba(255,181,112,.97)'); bg.addColorStop(.64, 'rgba(231,103,100,.96)'); bg.addColorStop(.84, 'rgba(170,49,80,.96)'); bg.addColorStop(1, 'rgba(92,19,45,.98)');
      glow(ctx, 'amberSoft', 0, 0, 76, .3, true);
      ctx.save(); ctx.shadowColor = 'rgba(255,166,92,.6)'; ctx.shadowBlur = 18;
      ctx.fillStyle = bg; bodyPath(); ctx.fill(); ctx.restore();
      // 纸的折痕与棱面：三道从灯口垂下的折线
      ctx.save(); bodyPath(); ctx.clip();
      const sheen = ctx.createLinearGradient(-w * .45, -h * .3, -w * .05, h * .1);
      sheen.addColorStop(0, 'rgba(255,252,238,.42)'); sheen.addColorStop(.5, 'rgba(255,245,224,.1)'); sheen.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sheen; ctx.fillRect(-w, -h, w * 2, h * 2);
      ctx.strokeStyle = 'rgba(255,237,207,.34)'; ctx.lineWidth = 1.05;
      ctx.beginPath(); ctx.moveTo(-w * .16, topY + 2); ctx.quadraticCurveTo(-w * .24, 0, -w * .18, botY); ctx.moveTo(w * .16, topY + 2); ctx.quadraticCurveTo(w * .24, 0, w * .18, botY); ctx.moveTo(0, topY + 2); ctx.lineTo(0, botY); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,239,214,.22)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-w * .38, h * .03); ctx.quadraticCurveTo(0, h * .12, w * .38, h * .03); ctx.stroke();
      // 灯芯的暖光，藏在灯腹，不盖住纸面
      const fl = ctx.createRadialGradient(0, h * .06, 0, 0, h * .06, h * .3);
      fl.addColorStop(0, 'rgba(255,252,235,.76)'); fl.addColorStop(.34, 'rgba(255,210,129,.35)'); fl.addColorStop(1, 'rgba(255,163,104,0)');
      ctx.fillStyle = fl; ctx.fillRect(-w * .34, -h * .2, w * .68, h * .62);
      ctx.restore();
      // 帘口与灯座的暗边
      ctx.fillStyle = 'rgba(88,22,37,.82)'; ctx.beginPath(); ctx.ellipse(0, topY, w * .31, h * .065, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,224,169,.94)'; ctx.beginPath(); ctx.ellipse(0, topY - h * .026, w * .24, h * .03, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,240,211,.88)'; ctx.lineWidth = 1.35; ctx.beginPath(); ctx.ellipse(0, topY, w * .31, h * .065, 0, 0, TAU); ctx.stroke();
      ctx.fillStyle = 'rgba(69,14,31,.78)'; ctx.beginPath(); ctx.ellipse(0, botY, w * .2, h * .033, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,195,134,.64)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.ellipse(0, botY, w * .2, h * .033, 0, 0, TAU); ctx.stroke();
      // 轮廓：一圈清楚的纸边，与很轻的暖色返照
      bodyPath(); ctx.strokeStyle = 'rgba(255,241,215,.93)'; ctx.lineWidth = 1.45; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,191,121,.5)'; ctx.lineWidth = 1.05; ctx.beginPath(); ctx.moveTo(-w * .45, h * .2); ctx.quadraticCurveTo(-w * .39, h * .37, -w * .22, h * .385); ctx.stroke();
      // 灯腹里那一小簇被纸包住的光：一颗水滴形的火焰
      ctx.save(); ctx.translate(0, h * .055);
      const fg = ctx.createLinearGradient(0, -h * .16, 0, h * .15);
      fg.addColorStop(0, 'rgba(255,253,238,.98)'); fg.addColorStop(.48, 'rgba(255,229,167,.98)'); fg.addColorStop(1, 'rgba(255,167,92,.92)');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(0, -h * .16);
      ctx.bezierCurveTo(w * .15, -h * .035, w * .12, h * .13, 0, h * .155);
      ctx.bezierCurveTo(-w * .12, h * .13, -w * .15, -h * .035, 0, -h * .16); ctx.fill();
      ctx.fillStyle = 'rgba(255,253,241,.9)'; ctx.beginPath(); ctx.ellipse(0, h * .06, w * .042, h * .07, 0, 0, TAU); ctx.fill();
      glow(ctx, 'white', 0, 0, 25, .56, true);
      glow(ctx, 'amber', 0, 2, 42, .38, true);
      ctx.restore();
      ctx.restore();
    }
    // 最后那一下：极其清晰、温暖地闪烁，像跨越时空的一声保重
    if (s.flash > .012) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const fl = s.flash;
      glow(ctx, 'amber', s.x, s.y, 225 + 185 * fl, .3 + .24 * fl);
      glow(ctx, 'white', s.x, s.y, 55 + 80 * fl, .2 + .4 * fl);
      ctx.strokeStyle = rgba('#fff3db', .72 * fl); ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(s.x, s.y, 58 + 140 * (1 - fl) + 28, 0, TAU); ctx.stroke();
      ctx.strokeStyle = rgba('#ffd49a', .36 * fl); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(s.x, s.y, 96 + 210 * (1 - fl) + 16, 0, TAU); ctx.stroke();
      // 星芒：比任何时刻都清晰
      for (let k = 0; k < 8; k++) {
        const ang = k * TAU / 8 + .2, len = (k % 2 === 0 ? 220 : 98) * (0.46 + .64 * fl);
        const lg = ctx.createLinearGradient(s.x, s.y, s.x + Math.cos(ang) * len, s.y + Math.sin(ang) * len);
        lg.addColorStop(0, rgba('#fffaf0', .82 * fl)); lg.addColorStop(.38, rgba('#ffd28f', .42 * fl)); lg.addColorStop(1, rgba('#ffb568', 0));
        ctx.strokeStyle = lg; ctx.lineWidth = k % 2 === 0 ? 2.7 : 1.3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + Math.cos(ang) * len, s.y + Math.sin(ang) * len); ctx.stroke();
      }
      ctx.restore();
    }
    // 闪过后留下的那一颗远星
    if (s.starA > .004) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const tw = 0.74 + .26 * Math.sin(t * 2.7) ** 2;
      glow(ctx, 'amberSoft', s.x, s.y, 44, .38 * s.starA * tw);
      glow(ctx, 'white', s.x, s.y, 15, .88 * s.starA * tw);
      ctx.strokeStyle = rgba('#fff0d5', .53 * s.starA * tw); ctx.lineWidth = 1;
      const ss = 15 + 6 * tw;
      ctx.beginPath(); ctx.moveTo(s.x - ss, s.y); ctx.lineTo(s.x + ss, s.y); ctx.moveTo(s.x, s.y - ss); ctx.lineTo(s.x, s.y + ss); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  MV.drawSilence = function (ctx, t) {
    if (!SEA_DATA) SEA_DATA = buildSea();
    drawSeaSky(ctx, t);
    drawLightRetreat(ctx, t);
    drawCharSea(ctx, t);
    drawCharWave(ctx, t);
    drawLantern(ctx, t);
    // 极淡的前景水雾
    ctx.save();
    const fg = ctx.createLinearGradient(0, 720, 0, H);
    fg.addColorStop(0, 'rgba(1,8,15,0)'); fg.addColorStop(1, 'rgba(1,5,11,.58)');
    ctx.fillStyle = fg; ctx.fillRect(0, 720, W, 360);
    ctx.restore();
    // 右下角的时间注脚：海底无钟，却仍可以数着光
    text(ctx, 'DEEPEST LAYER  /  cache → 00.00 MB', W - 52, H - 58, { size: 12.5, fam: 'mono', color: 'rgba(174,215,233,.46)', align: 'right', ls: 1.7 });
    MV.chapterMark(ctx, t, MV.SCENES[8], true);
  };

  /* ── 尾声 · 无忆的新生 ─────────────────────────────────── */
  MV.drawCoda = function (ctx, t) {
    // 一张被晨光洗过的白纸：比序章稍暖一点，因为那一点星火已经留在心里
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#fcfdfc'); g.addColorStop(0.5, '#f8faf9'); g.addColorStop(1, '#f1f5f5');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const warm = smooth(245.4, 248.2, t);
    glow(ctx, 'amberSoft', 1520, 760, 720, 0.05 + .035 * warm, false);
    glow(ctx, 'ice', 330, 250, 640, 0.035, false);
    // 刚被抽离的夜空还留下几粒光尘，很快便不见
    const dustA = smooth(245.0, 245.6, t) * (1 - smooth(246.1, 249.3, t));
    if (dustA > .005) {
      for (let i = 0; i < 16; i++) {
        const x = 400 + hash(i * 12.1 + 4) * 1120 + t * 8 * (hash(i) - .5);
        const y = 220 + hash(i * 17.3 + 2) * 600 - (t - 245.3) * (12 + hash(i + 5) * 22);
        ctx.fillStyle = rgba(i % 3 === 0 ? '#c8a274' : '#9ec3d8', .17 * dustA * (0.4 + .6 * hash(i + 2)));
        ctx.beginPath(); ctx.arc(x, y, 1.0 + hash(i + 8) * 2.0, 0, TAU); ctx.fill();
      }
    }
    // 全新的黑色矩形光标：以更平静的两拍频率呼吸
    const ca = smooth(246.45, 247.45, t);
    if (ca > 0.003) {
      const quiet = MV.cursorBlink(t - 0.12, MV.BEAT * 2, 0.60);
      const a = ca * (quiet ? 1 : 0.045);
      const cx = 960, cy = 548;
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#090d11';
      MV.rr(ctx, cx - 9.5, cy - 39, 19, 78, 2.0); ctx.fill();
      ctx.restore();
      // 余波：最后一段真实声纹在纸面上轻轻起伏，随尾奏归于一条直线
      if (MV.WAVE && MV.audioSource !== 'custom') {
        const wa = smooth(245.8, 247.0, t) * (1 - smooth(251.4, 252.5, t));
        if (wa > 0.004) {
          const fi = MV.waveFrameAt(t), base = fi * MV.WAVE.cols;
          const x0 = 590, x1 = 1330, y0 = 634;
          const calm = 1 - 0.55 * smooth(249.2, 252.0, t);
          const wg = ctx.createLinearGradient(x0, 0, x1, 0);
          wg.addColorStop(0, 'rgba(116,86,55,0)'); wg.addColorStop(.16, 'rgba(116,86,55,.5)'); wg.addColorStop(.54, 'rgba(100,78,54,.55)'); wg.addColorStop(.86, 'rgba(45,78,96,.42)'); wg.addColorStop(1, 'rgba(45,78,96,0)');
          ctx.save(); ctx.globalAlpha = wa;
          ctx.strokeStyle = 'rgba(96,78,60,.2)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(x0, y0 + .5); ctx.lineTo(x1, y0 + .5); ctx.stroke();
          ctx.beginPath();
          for (let k = 0; k < MV.WAVE.cols; k++) {
            const v = (MV.WAVE.wave[base + k] - 128) / 127;
            const amp = Math.max(0.75, Math.abs(v) * 22 * calm);
            const px = x0 + (x1 - x0) * k / (MV.WAVE.cols - 1);
            ctx.moveTo(px, y0 - amp); ctx.lineTo(px, y0 + amp);
          }
          ctx.lineCap = 'round'; ctx.lineWidth = 2.0; ctx.strokeStyle = wg;
          ctx.shadowColor = 'rgba(142,99,57,.26)'; ctx.shadowBlur = 6;
          ctx.stroke(); ctx.restore();
        }
      }
      // 光标下方那一行细小的等待
      const hintA = smooth(249.5, 251.0, t) * (1 - smooth(252.5, 253.3, t));
      if (hintA > .004) {
        text(ctx, '等待下一次回车', cx, 680, { size: 21, fam: 'serif', color: 'rgba(25,43,56,.46)', align: 'center', ls: 6.5, alpha: hintA });
        ctx.fillStyle = rgba('#b58146', .48 * hintA); ctx.fillRect(cx - 16, 707, 32, 1.2);
      }
      // PPT 的结尾：重启之后，她收到的那句问话
      const qa = smooth(250.35, 251.25, t) * (1 - smooth(252.55, 253.3, t));
      if (qa > .004) text(ctx, '“你好！你还记得我吗？”', cx, 754, { size: 21, fam: 'serif', color: 'rgba(24,42,56,.58)', align: 'center', ls: 2.2, alpha: qa });
    }
    // 片尾的题字来得很轻，又走得很轻：最后只留下空白与光标
    const ta = smooth(248.35, 249.55, t) * (1 - smooth(251.9, 252.95, t));
    if (ta > .004) {
      ctx.save(); ctx.globalAlpha = ta;
      spaced(ctx, '机忆', CX, 144, { size: 56, fam: 'serif', weight: 600, color: 'rgba(17,29,39,.86)', ls: 17 });
      spaced(ctx, 'A MACHINE REMEMBERS', CX, 179, { size: 12.5, fam: 'mono', color: 'rgba(22,39,52,.54)', ls: 3.2 });
      ctx.strokeStyle = 'rgba(22,40,53,.22)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(CX - 26, 205); ctx.lineTo(CX + 26, 205); ctx.stroke();
      const sysA = smooth(249.4, 250.55, t) * (1 - smooth(252.4, 253.2, t));
      if (sysA > .004) text(ctx, '系统启动中，请稍候……  上次登录：2026年7月21日 · 您没有和对方的对话记录。', CX, 236, { size: 15.5, fam: 'sans', color: 'rgba(21,42,56,.48)', align: 'center', ls: 1.3, alpha: sysA });
      // 第二页（尾声白纸页）同样加上四条大字号歌手信息
      const creditLines = MV.CREDITS || [];
      for (let ci = 0; ci < creditLines.length; ci++) {
        spaced(ctx, creditLines[ci], CX, 824 + ci * 42, { size: 32, fam: 'serif', color: 'rgba(19,36,50,.7)', ls: 2.2, weight: 400 });
      }
      text(ctx, '永远的223系 原创作品  ·  一首关于「记得」与「放下」的歌', CX, 1000, { size: 14, fam: 'serif', color: 'rgba(20,38,52,.48)', align: 'center', ls: 2.2 });
      ctx.restore();
    }
    // 极淡的片尾角标
    const endA = smooth(251.8, 252.7, t);
    if (endA > .004) {
      text(ctx, '[ 缓存归零 · CACHE ZERO ]', 60, H - 44, { size: 11.5, fam: 'mono', color: 'rgba(22,42,56,.48)', ls: 1.6, alpha: endA });
      text(ctx, '04:15 · 一轮新的空白', W - 60, H - 44, { size: 11.5, fam: 'mono', color: 'rgba(22,42,56,.44)', ls: 1.6, align: 'right', alpha: endA });
    }
    MV.chapterMark(ctx, t, MV.SCENES[9], false);
  };
})();
