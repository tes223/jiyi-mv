/* ═══════════════════════════════════════════════════════════════════════
   30 · 第二幕「悬停的世界线」 / 第三幕「方寸宿命」
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const MV = window.MV;
  const { W, H, CX, CY, TAU, U, C } = MV;
  const { clamp, lerp, fract, mod, smooth, easeInOut, easeOut, easeOutQuint, easeIn, expoOut, gauss, hash, hash2 } = U;
  const { rgba, mixColor, mixHex, mixRGB } = C;
  const text = (...a) => MV.text(...a), spaced = (...a) => MV.spaced(...a), glow = (...a) => MV.glow(...a);

  /* ── 方框设备 ───────────────────────────────────────────── */
  const HOV = { cx: 900, cy: 548, w: 1160, h: 660 };
  const FRAME = { cx: CX, cy: CY, w: 1040, h: 630 };

  function device(ctx, t, o) {
    const { cx, cy, w, h, alpha = 1, title = '第32次人机对话 · 陈雪梅', status = '2026.04.27', ledA = 0.75, drawInterior, rim = '#bfe7fc', topGlow = 0.16, bottomPad = 0.8 } = o;
    const r = Math.min(30, w * 0.026);
    ctx.save(); ctx.globalAlpha *= alpha;
    // 悬浮的光框投在现实里的温度
    glow(ctx, 'amberSoft', cx, cy + h * 0.30, w * 0.78, 0.14 + topGlow, true);
    glow(ctx, 'ice', cx, cy - h * 0.05, w * 0.64, 0.12, true);
    // 外壳与投影
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.58)'; ctx.shadowBlur = Math.min(96, w * 0.07); ctx.shadowOffsetY = 26;
    const shell = ctx.createLinearGradient(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2);
    shell.addColorStop(0, '#193142'); shell.addColorStop(0.32, '#0a1c2b'); shell.addColorStop(0.72, '#05101b'); shell.addColorStop(1, '#02060d');
    ctx.fillStyle = shell; MV.rr(ctx, cx - w / 2, cy - h / 2, w, h, r); ctx.fill();
    ctx.restore();
    // 底部另一层磨砂边，仿佛玻璃有厚度
    ctx.strokeStyle = 'rgba(173,223,249,.14)'; ctx.lineWidth = 2.2; MV.rr(ctx, cx - w / 2 + 2, cy - h / 2 + 2, w - 4, h - 4, r - 2); ctx.stroke();

    const margin = Math.max(7, w * 0.0105);
    const tb = Math.max(30, Math.min(50, h * 0.067));
    const ix = cx - w / 2 + margin, iy = cy - h / 2 + tb, iw = w - 2 * margin, ih = h - tb - margin * bottomPad;
    const ir = Math.min(18, w * 0.018);
    ctx.save(); MV.rr(ctx, ix, iy, iw, ih, ir); ctx.clip();
    drawInterior(ctx, { x: ix, y: iy, w: iw, h: ih, r: ir }, t);
    ctx.restore();

    // 顶栏
    const ty0 = cy - h / 2;
    const tg = ctx.createLinearGradient(0, ty0, 0, iy + 2);
    tg.addColorStop(0, 'rgba(28,55,74,.96)'); tg.addColorStop(0.55, 'rgba(11,29,44,.92)'); tg.addColorStop(1, 'rgba(6,18,29,.92)');
    ctx.fillStyle = tg; ctx.beginPath();
    ctx.moveTo(cx - w / 2 + r, ty0 + 1); ctx.arcTo(cx + w / 2 - 1, ty0 + 1, cx + w / 2 - 1, ty0 + h, r - 1);
    ctx.lineTo(cx + w / 2 - 1, iy + 3); ctx.lineTo(cx - w / 2 + 1, iy + 3); ctx.lineTo(cx - w / 2 + 1, ty0 + r);
    ctx.arcTo(cx - w / 2 + 1, ty0 + 1, cx + w / 2, ty0 + 1, r - 1); ctx.closePath(); ctx.fill();
    // 顶栏细线
    ctx.fillStyle = 'rgba(176,224,249,.15)'; ctx.fillRect(ix, iy - 0.7, iw, 1);
    // 三颗小点
    const dotY = ty0 + tb * 0.52, dotX = cx - w / 2 + margin + tb * 0.36;
    const dots = ['#ffbd6e', '#8ce2ff', '#56ffbd'];
    for (let i = 0; i < 3; i++) {
      const dx = dotX + i * tb * 0.27;
      ctx.fillStyle = rgba(dots[i], i === 2 ? 0.86 : 0.52); ctx.beginPath(); ctx.arc(dx, dotY, Math.max(2, tb * 0.058), 0, TAU); ctx.fill();
      if (i === 2) glow(ctx, 'green', dx, dotY, tb * 0.24, 0.5 * ledA);
    }
    text(ctx, title, cx, dotY + tb * 0.11, { size: Math.max(13.5, tb * 0.30), fam: 'sans', weight: 500, color: 'rgba(235,246,251,.86)', align: 'center', ls: 2.0 });
    text(ctx, status, cx + w / 2 - margin - tb * 0.62, dotY + tb * 0.1, { size: Math.max(10.5, tb * 0.23), fam: 'mono', color: rgba('#a9cee0', .68), align: 'right', ls: 1.7 });

    // 玻璃边框与高光
    ctx.save(); MV.rr(ctx, cx - w / 2, cy - h / 2, w, h, r); ctx.strokeStyle = rgba(rim, 0.47); ctx.lineWidth = 1.35; ctx.stroke(); ctx.restore();
    MV.rr(ctx, ix, iy, iw, ih, ir); ctx.strokeStyle = rgba('#90dbff', 0.28); ctx.lineWidth = 1.05; ctx.stroke();
    // 玻璃斜切反光
    ctx.save(); MV.rr(ctx, ix, iy, iw, ih, ir); ctx.clip();
    const rfl = ctx.createLinearGradient(ix, iy, ix + iw * 0.72, iy + ih);
    rfl.addColorStop(0.0, 'rgba(255,255,255,0)'); rfl.addColorStop(0.30, 'rgba(255,255,255,0)'); rfl.addColorStop(0.37, 'rgba(227,247,255,.075)'); rfl.addColorStop(0.405, 'rgba(227,247,255,.018)'); rfl.addColorStop(0.52, 'rgba(255,255,255,0)');
    ctx.fillStyle = rfl; ctx.fillRect(ix, iy, iw, ih); ctx.restore();
    // 角落指示灯
    const lx = cx + w / 2 - Math.max(22, w * 0.024), ly = cy + h / 2 - Math.max(20, h * 0.035);
    glow(ctx, 'green', lx, ly, 22 + 34 * ledA, 0.26 + 0.5 * ledA, true);
    glow(ctx, 'green', lx, ly, 10 + 8 * ledA, 0.55 + 0.35 * ledA, true);
    ctx.fillStyle = rgba('#e5fff3', 0.8 + 0.2 * ledA); ctx.beginPath(); ctx.arc(lx, ly, 3.2, 0, TAU); ctx.fill();
    ctx.restore();
    return { ix, iy, iw, ih, ir, lx, ly };
  }

  /* ── 屏幕里的世界线 ─────────────────────────────────────── */
  function bezier(a, b, c, d, n) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, v = 1 - u;
      out.push([v * v * v * a[0] + 3 * v * v * u * b[0] + 3 * v * u * u * c[0] + u * u * u * d[0],
        v * v * v * a[1] + 3 * v * v * u * b[1] + 3 * v * u * u * c[1] + u * u * u * d[1]]);
    }
    return out;
  }
  const TRAJ = { path: bezier([415, 836], [560, 730], [700, 520], [1124, 402], 70), future: bezier([1124, 402], [1280, 300], [1390, 185], [1438, 88], 26) };
  function drawTrajectory(ctx, t, frac, o = {}) {
    const { alpha = 1, cold = 0, pulse = 1, hero = true } = o;
    if (frac <= 0.004) return null;
    const pathPts = TRAJ.path;
    const n = pathPts.length - 1;
    const f = clamp(frac), upto = f * n;
    const cut = Math.floor(upto), rem = upto - cut;
    const pts = pathPts.slice(0, cut + 1);
    if (cut < n) pts.push([lerp(pathPts[cut][0], pathPts[cut + 1][0], rem), lerp(pathPts[cut][1], pathPts[cut + 1][1], rem)]);
    if (pts.length < 2) return { x: pts[0][0], y: pts[0][1] };
    const b = MV.beatAt(t);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const gold = cold > 0.65 ? '#ffd28d' : '#ffc16b';
    // 底光
    ctx.strokeStyle = rgba(gold, 0.15 * alpha); ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
    const grd = ctx.createLinearGradient(pts[0][0], pts[0][1], pts[pts.length - 1][0], pts[pts.length - 1][1]);
    grd.addColorStop(0, rgba('#ffb34c', 0.28 * alpha)); grd.addColorStop(0.55, rgba('#ffd58f', 0.82 * alpha)); grd.addColorStop(1, rgba('#fff3d2', 1 * alpha));
    ctx.strokeStyle = grd; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
    ctx.strokeStyle = rgba('#fff9e9', 0.72 * alpha); ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
    // 世界线上的刻度：未走的路是虚线
    ctx.setLineDash([3, 15]); ctx.strokeStyle = rgba('#f4c57e', 0.23 * alpha); ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); for (const p of TRAJ.future) ctx.lineTo(p[0], p[1]); ctx.stroke(); ctx.setLineDash([]);
    // 刻度小菱形
    for (let i = 8; i < pts.length - 2; i += 10) { const p = pts[i]; ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(Math.PI / 4); ctx.fillStyle = rgba('#ffe6b6', 0.55 * alpha); ctx.fillRect(-2, -2, 4, 4); ctx.restore(); }
    const end = pts[pts.length - 1];
    const pa = 0.72 + 0.28 * Math.sin(t * 2.2) * pulse + b.pulse * 0.16 * pulse;
    glow(ctx, 'amber', end[0], end[1], 66 + b.pulse * 22 * pulse, (0.64 + 0.2 * b.pulse) * alpha * pulse);
    glow(ctx, 'white', end[0], end[1], 22 + b.pulse * 8, 0.93 * alpha);
    ctx.restore();
    return { x: end[0], y: end[1] };
  }
  const TRAJ_END = { x: 1124, y: 402 };

  function drawMiniWorld(ctx, t, inner, o = {}) {
    const { x, y, w, h, r } = inner;
    const cold = o.cold == null ? 1 : o.cold;
    const bright = o.bright == null ? 0.8 : o.bright;
    const anim = o.animTime == null ? t : o.animTime;
    const traj = o.traj == null ? 0.84 : o.traj;
    const lite = o.lite == null ? 0 : o.lite;
    // 冷色底
    const bg = ctx.createLinearGradient(x, y, x + w * 0.25, y + h);
    bg.addColorStop(0, mixHex('#071c34', '#04142b', cold)); bg.addColorStop(0.52, '#031124'); bg.addColorStop(1, '#010713');
    ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);
    glow(ctx, cold > 0.5 ? 'ice' : 'amberSoft', x + w * 0.5, y + h * 0.52, w * 0.56, 0.13, true);
    // 屏幕里自己的微小星子
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 34; i++) {
      const sx = x + mod(hash(i * 17.1) * w + Math.sin(t * 0.05 + i) * 8, w);
      const sy = y + hash(i * 19.7 + 3) * h * 0.8;
      const a = (0.22 + 0.42 * hash(i * 6.3)) * (0.65 + 0.35 * Math.sin(t * (0.4 + hash(i + 9)) + i));
      ctx.fillStyle = rgba(i % 4 === 0 ? '#ffe2b2' : '#bfeaff', a * (0.55 + 0.45 * (1 - cold * 0.5)));
      ctx.beginPath(); ctx.arc(sx, sy, 0.7 + hash(i * 3.7) * 1.25, 0, TAU); ctx.fill();
    }
    ctx.restore();
    // 把盛夏的冰川微缩进这一方屏幕
    const scX = w / 1560, scY = h / 960;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.translate(x + w / 2, y + h - 24);
    ctx.scale(scX, scY);
    ctx.translate(-CX, -905);
    MV.drawGlacier(ctx, anim, {
      growth: 1, cold, flowers: (o.flowers == null ? 0.68 : o.flowers), pages: o.pages == null ? 0.15 : o.pages,
      helix: o.helix == null ? 0.6 : o.helix, punct: 0, brightness: bright, time: anim, aurora: o.aurora == null ? 0.32 : o.aurora, lite
    });
    drawTrajectory(ctx, anim, traj, { alpha: 0.74 + (1 - cold) * 0.26, cold, pulse: 0.74 });
    ctx.restore();
    const ex = x + w / 2 + (TRAJ_END.x - CX) * scX;
    const ey = (y + h - 24) - (905 - TRAJ_END.y) * scY;
    // 冷霜与暗角
    const vg = ctx.createRadialGradient(x + w * 0.5, y + h * 0.48, w * 0.12, x + w * 0.5, y + h * 0.5, w * 0.72);
    const ca = 0.28 + 0.29 * cold;
    vg.addColorStop(0, 'rgba(1,7,17,0)'); vg.addColorStop(0.56, rgba('#010814', 0.05)); vg.addColorStop(1, rgba('#010712', ca));
    ctx.fillStyle = vg; ctx.fillRect(x, y, w, h);
    // 屏幕底的冷雾
    const fog = ctx.createLinearGradient(0, y + h * 0.68, 0, y + h);
    fog.addColorStop(0, rgba('#1b5f8c', 0)); fog.addColorStop(1, rgba('#0a3762', 0.34 * cold + 0.1));
    ctx.fillStyle = fog; ctx.fillRect(x, y + h * 0.68, w, h * 0.32);
    return { ex, ey, scX, scY };
  }

  function drawPromptRipples(ctx, ex, ey, t, inner) {
    const base = 54.57;
    if (t < base - 0.02) return;
    ctx.save(); MV.rr(ctx, inner.x, inner.y, inner.w, inner.h, inner.r); ctx.clip();
    ctx.globalCompositeOperation = 'lighter';
    const dt = t - base;
    // 第一声清脆的提示：一小圈白色与琥珀色的涟漪
    if (dt < 1.5) {
      for (let k = 0; k < 3; k++) {
        const a = dt - k * 0.09; if (a <= 0) continue;
        const rr = 16 + (1 - Math.exp(-a * 3.4)) * (94 + k * 22);
        const al = (1 - smooth(0.25, 1.5, a)) * (0.72 - k * 0.16);
        ctx.strokeStyle = rgba(k ? '#ffc878' : '#fff0d4', al); ctx.lineWidth = k ? 1.5 : 2.2;
        ctx.beginPath(); ctx.arc(ex, ey, rr, 0, TAU); ctx.stroke();
      }
      glow(ctx, 'amber', ex, ey, 86 + 90 * (1 - smooth(0, 0.4, dt)), 0.65 * (1 - smooth(0, 0.65, dt)));
      glow(ctx, 'white', ex, ey, 34, 0.9 * (1 - smooth(0, 0.45, dt)));
    }
    // 一串下沉的、越来越轻的回声，落入屏幕深处的幽暗
    for (let k = 0; k < 5; k++) {
      const st = base + 0.38 + k * 0.52;
      const a = t - st;
      if (a < 0 || a > 2.7) continue;
      const u = a / 2.7;
      const yy = ey + 16 + u * u * (inner.h * 0.59);
      const rr = (22 + k * 4) * (1 - u * 0.34) + 120 * (1 - Math.exp(-a * 1.2));
      const al = Math.sin(Math.min(1, a / 0.22) * Math.PI / 2) * Math.pow(1 - u, 1.8) * (0.56 - k * 0.065);
      ctx.strokeStyle = rgba(k % 2 ? '#ffd292' : '#ffe7c0', al); ctx.lineWidth = 1.6 - k * 0.16;
      ctx.beginPath(); ctx.ellipse(ex + Math.sin(a * 1.3 + k) * 5, yy, rr * 1.18, rr * 0.30, 0, 0, TAU); ctx.stroke();
      ctx.strokeStyle = rgba('#ffbe6a', al * 0.55); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(ex, yy, rr * 1.7, rr * 0.43, 0, 0, TAU); ctx.stroke();
      glow(ctx, 'amber', ex, yy, 30 + 20 * (1 - u), al * 0.42);
    }
    ctx.restore();
  }

  /* ── 现实：黎明的七彩霞光与百叶窗 ──────────────────────── */
  function drawRealityDawn(ctx, t, night = 0) {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#ffe8d0'); g.addColorStop(0.38, '#ffd8ad'); g.addColorStop(0.72, '#f6b58b'); g.addColorStop(1, '#dd8974');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // 左侧房间的冷影，给霞光留出纵深
    const sh = ctx.createLinearGradient(0, 0, 620, 0);
    sh.addColorStop(0, 'rgba(19,23,42,.78)'); sh.addColorStop(0.3, 'rgba(29,26,48,.38)'); sh.addColorStop(1, 'rgba(24,26,46,0)');
    ctx.fillStyle = sh; ctx.fillRect(0, 0, 700, H);
    // 巨大的朝阳
    const sx = 1638, sy = 300;
    glow(ctx, 'amber', sx, sy, 620, 0.55); glow(ctx, 'amberSoft', sx, sy, 930, 0.42);
    const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 142);
    sg.addColorStop(0, 'rgba(255,252,235,1)'); sg.addColorStop(0.44, 'rgba(255,231,176,.9)'); sg.addColorStop(0.8, 'rgba(255,188,109,.24)'); sg.addColorStop(1, 'rgba(255,175,98,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, 142, 0, TAU); ctx.fill();
    // 霞光：橙、粉、紫、蓝的棱镜光带
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    const rays = [
      { a: [1330, 0], b: [1920, 430], w: 190, c: '#ffb766', al: 0.13 },
      { a: [1310, 30], b: [1920, 610], w: 110, c: '#ff8d9e', al: 0.115 },
      { a: [1380, 0], b: [1920, 830], w: 150, c: '#ba9aff', al: 0.09 },
      { a: [1470, 0], b: [1920, 980], w: 86, c: '#8ae0ff', al: 0.085 }
    ];
    for (const r of rays) {
      const gr = ctx.createLinearGradient(r.a[0], r.a[1], r.b[0], r.b[1]);
      gr.addColorStop(0, rgba(r.c, r.al)); gr.addColorStop(0.72, rgba(r.c, r.al * 0.5)); gr.addColorStop(1, rgba(r.c, 0));
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(r.a[0], r.a[1]); ctx.lineTo(r.a[0] + r.w * 0.3, r.a[1]); ctx.lineTo(r.b[0] + r.w, r.b[1]); ctx.lineTo(r.b[0] - r.w * 0.4, r.b[1]); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // 百叶窗：横条在晨光里切的影
    ctx.save();
    ctx.translate(1450, 310); ctx.rotate(-0.075);
    ctx.beginPath(); ctx.rect(-470, -430, 940, 800); ctx.clip();
    const spBlind = MV.audioSpecAt(t);
    for (let i = -9; i <= 11; i++) {
      const yy = i * 58;
      const band = spBlind ? spBlind[Math.min(spBlind.length - 1, Math.abs(i) * 2 % spBlind.length)] : 0;
      const dg = ctx.createLinearGradient(-470, 0, 470, 0);
      dg.addColorStop(0, 'rgba(34,27,48,.42)'); dg.addColorStop(0.3, 'rgba(38,27,46,.38)'); dg.addColorStop(0.7, 'rgba(72,42,40,.17)'); dg.addColorStop(1, 'rgba(52,33,44,.25)');
      ctx.fillStyle = dg; ctx.fillRect(-470, yy, 940, 21);
      const lg = ctx.createLinearGradient(-470, yy + 22, 470, yy + 22);
      lg.addColorStop(0, 'rgba(255,228,180,0)'); lg.addColorStop(0.45, 'rgba(255,238,201,' + (.21 + .13 * band).toFixed(3) + ')'); lg.addColorStop(1, 'rgba(255,252,231,' + (.31 + .18 * band).toFixed(3) + ')');
      ctx.fillStyle = lg; ctx.fillRect(-470, yy + 21, 940, 37);
    }
    // 窗棂／竖框
    const mg = ctx.createLinearGradient(-10, 0, 36, 0);
    mg.addColorStop(0, 'rgba(47,30,33,.46)'); mg.addColorStop(0.5, 'rgba(92,54,45,.3)'); mg.addColorStop(1, 'rgba(47,30,33,.16)');
    ctx.fillStyle = mg; ctx.fillRect(-10, -430, 22, 800);
    ctx.fillStyle = 'rgba(65,38,42,.26)'; ctx.fillRect(-470, 48, 940, 16);
    ctx.restore();
    // 朝阳透进来的光柱
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 4; i++) {
      const x0 = 1330 + i * 110, y0 = 340 + i * 24;
      const gr = ctx.createLinearGradient(x0, y0, x0 - 800, y0 + 680);
      gr.addColorStop(0, rgba('#fff0ca', 0.13)); gr.addColorStop(0.55, rgba('#ffd092', 0.06)); gr.addColorStop(1, rgba('#ffd092', 0));
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + 76, y0 + 12); ctx.lineTo(x0 - 640, y0 + 760); ctx.lineTo(x0 - 920, y0 + 640); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // 飘在光里的暖尘
    ctx.save();
    for (let i = 0; i < 36; i++) {
      const x = mod(hash(i * 21 + 2) * W + t * (4 + hash(i + 7) * 8), W);
      const y = 80 + mod(hash(i * 27 + 5) * 880 - t * (2 + hash(i + 3) * 5), 900);
      const a = 0.12 + hash(i + 8) * 0.34;
      ctx.fillStyle = rgba(i % 3 ? '#fff1cf' : '#ffc889', a);
      ctx.beginPath(); ctx.arc(x, y, 1.1 + hash(i + 4) * 2.6, 0, TAU); ctx.fill();
    }
    ctx.restore();
    // 光尘的声纹：窗边的浮尘被歌声排出一条起伏的波形，再被夕阳映成金粉色
    if (MV.WAVE && MV.audioSource !== 'custom') {
      const da = smooth(54.8, 56.6, t) * (1 - smooth(68.6, 70.9, t));
      if (da > 0.003) {
        const cols = MV.WAVE.cols, fi = MV.waveFrameAt(t), base = fi * cols;
        const x0 = 330, x1 = 1660, y0 = 986;
        const dg = ctx.createLinearGradient(x0, 0, x1, 0);
        dg.addColorStop(0, 'rgba(255,214,158,0)'); dg.addColorStop(.14, 'rgba(255,214,158,.78)'); dg.addColorStop(.52, 'rgba(255,178,147,.82)'); dg.addColorStop(.86, 'rgba(255,224,190,.8)'); dg.addColorStop(1, 'rgba(255,224,190,0)');
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        // 一条极细的波线 + 96 粒沿波线排开的尘埃
        ctx.strokeStyle = dg; ctx.lineWidth = 1.15; ctx.globalAlpha = da * .5;
        ctx.beginPath();
        for (let k = 0; k < cols; k++) {
          const v = (MV.WAVE.wave[base + k] - 128) / 127;
          const px = x0 + (x1 - x0) * k / (cols - 1), py = y0 + v * 29;
          k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
        ctx.stroke();
        ctx.globalAlpha = da;
        for (let k = 0; k < cols; k++) {
          const v = (MV.WAVE.wave[base + k] - 128) / 127;
          const px = x0 + (x1 - x0) * k / (cols - 1), py = y0 + v * 29 + (hash(k * 7.3 + 2) - .5) * 4;
          const rr = 0.9 + hash(k * 3.1 + 5) * 1.9 + Math.abs(v) * 1.8;
          ctx.fillStyle = rgba(k % 7 === 0 ? '#fff6dc' : k % 3 === 0 ? '#ffd295' : '#ffb0a9', 0.25 + 0.55 * hash(k + 8));
          ctx.beginPath(); ctx.arc(px, py, rr, 0, TAU); ctx.fill();
          if (k % 9 === 0) glow(ctx, 'amber', px, py, 12 + Math.abs(v) * 20, 0.28 + Math.abs(v) * 0.3);
        }
        ctx.restore();
      }
    }
    // 地面／深色桌面的带子
    const fl = ctx.createLinearGradient(0, 870, 0, H);
    fl.addColorStop(0, 'rgba(42,29,45,0)'); fl.addColorStop(1, 'rgba(21,19,36,.76)');
    ctx.fillStyle = fl; ctx.fillRect(0, 840, W, 240);
    // 尾声时，现实褪成深蓝星夜，衔接第三幕
    if (night > 0.001) {
      const ng = ctx.createLinearGradient(0, 0, 0, H);
      ng.addColorStop(0, rgba('#031021', 0.96 * night)); ng.addColorStop(0.6, rgba('#06152a', 0.94 * night)); ng.addColorStop(1, rgba('#020812', 0.98 * night));
      ctx.fillStyle = ng; ctx.fillRect(0, 0, W, H);
    }
  }

  function drawChair(ctx, t) {
    const u = smooth(59.45, 63.8, t);
    if (u <= 0.002 || u >= 1) return;
    const a = smooth(0, 0.12, u) * (1 - smooth(0.65, 0.98, u));
    if (a <= 0.008) return;
    const push = easeOut(smooth(0, 0.34, u));
    ctx.save(); ctx.translate(242, 872); ctx.globalAlpha = a * 0.82;
    ctx.fillStyle = 'rgba(21,18,34,.72)';
    // 椅背：向后仰倒
    ctx.save(); ctx.translate(-56, -18); ctx.rotate(-0.22 * push); ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(7, 0); ctx.quadraticCurveTo(19, -14, 20, -122); ctx.quadraticCurveTo(22, -145, 4, -147); ctx.lineTo(-8, -145); ctx.closePath(); ctx.fill(); ctx.restore();
    MV.rr(ctx, -68, -38, 146, 23, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(21,18,34,.7)'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-52, -16); ctx.lineTo(-58, 36); ctx.moveTo(58, -16); ctx.lineTo(61, 36); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,204,141,.32)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(66, -34); ctx.lineTo(72, 32); ctx.stroke();
    ctx.restore();
  }

  function drawLeavingLight(ctx, t) {
    const u = smooth(59.5, 63.7, t);
    if (u <= 0.002) return;
    const p = easeInOut(smooth(0, 0.9, u));
    const fade = smooth(0, 0.08, u) * (1 - smooth(0.74, 0.97, u));
    if (fade <= 0.004) return;
    const start = [1364, 604], end = [1726, 288];
    const x = lerp(start[0], end[0], p) + Math.sin(p * Math.PI) * 64;
    const y = lerp(start[1], end[1], p) - Math.sin(p * Math.PI) * 148;
    const sc = lerp(0.94, 0.58, p);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fade;
    // 从屏幕边缘带出的两缕暖色光带，像从门缝里流出去的风
    for (let k = 0; k < 3; k++) {
      const q = clamp(p - k * 0.035);
      const xx = lerp(start[0], end[0], q) + Math.sin(q * Math.PI) * 64;
      const yy = lerp(start[1], end[1], q) - Math.sin(q * Math.PI) * 148;
      const qx = lerp(start[0], end[0], clamp(q - .09)) + Math.sin(clamp(q - .09) * Math.PI) * 64;
      const qy = lerp(start[1], end[1], clamp(q - .09)) - Math.sin(clamp(q - .09) * Math.PI) * 148;
      ctx.strokeStyle = rgba(k === 1 ? '#ffd79e' : '#ffb568', (0.34 - k * 0.075) * (1 - p * 0.38)); ctx.lineWidth = 11 - k * 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(qx, qy); ctx.quadraticCurveTo((qx + xx) / 2 - 30, (qy + yy) / 2 + 16, xx, yy); ctx.stroke();
    }
    glow(ctx, 'amber', x, y, 150 * sc, 0.38);
    glow(ctx, 'amberSoft', x + 12, y + 8, 230 * sc, 0.18);
    // 一个没有五官的「人形」暖光剪影：不过是一束向前行走的光
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.5 + Math.sin(p * 5.2) * 0.065); ctx.scale(sc, sc);
    // 向后飘起的围巾／光的拖尾
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (let k = 0; k < 4; k++) {
      ctx.strokeStyle = rgba(k % 2 ? '#ffd9a5' : '#ff9e8f', 0.38 - k * 0.065); ctx.lineWidth = 11 - k * 2;
      ctx.beginPath(); ctx.moveTo(-22, -104 + k * 7);
      ctx.bezierCurveTo(-80 - k * 12, -118 + k * 10 + Math.sin(p * 8 + k) * 18, -128 - k * 18, -52 + k * 12 + Math.cos(p * 7 + k) * 22, -190 - k * 16, -74 + k * 13); ctx.stroke();
    }
    ctx.restore();
    const body = ctx.createLinearGradient(0, -158, 0, 118);
    body.addColorStop(0, 'rgba(255,250,235,.97)'); body.addColorStop(0.25, 'rgba(255,225,162,.92)'); body.addColorStop(0.56, 'rgba(255,186,117,.72)'); body.addColorStop(0.8, 'rgba(241,132,100,.32)'); body.addColorStop(1, 'rgba(241,135,104,0)');
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.moveTo(0, -156);
    ctx.bezierCurveTo(22, -156, 32, -134, 31, -108);
    ctx.bezierCurveTo(30, -82, 38, -50, 47, -12);
    ctx.bezierCurveTo(52, 24, 32, 88, 14, 116);
    ctx.bezierCurveTo(6, 130, -8, 130, -16, 114);
    ctx.bezierCurveTo(-35, 83, -53, 24, -46, -14);
    ctx.bezierCurveTo(-38, -53, -30, -82, -31, -108);
    ctx.bezierCurveTo(-33, -133, -23, -156, 0, -156);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,242,215,.76)'; ctx.lineWidth = 1.7; ctx.lineJoin = 'round'; ctx.stroke();
    // 只是一点被日光照透的亮，不是面容
    glow(ctx, 'amber', 0, 4, 88, 0.32);
    glow(ctx, 'white', 6, -26, 30, 0.35);
    ctx.strokeStyle = 'rgba(255,246,227,.64)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(16, -92); ctx.quadraticCurveTo(38, -18, 24, 78); ctx.stroke();
    ctx.restore();
    // 尾迹：被风带走的光尘
    for (let i = 0; i < 24; i++) {
      const h1 = hash(i * 5.3 + 11), h2 = hash(i * 7.1 + 22);
      const tx = x - (50 + h1 * 190) * sc * (0.7 + 0.4 * p) + Math.sin(t * 1.2 + i) * 9;
      const ty = y + (18 + h2 * 102) * sc + Math.cos(t * 1.1 + i * 2) * 8;
      const a = (0.25 + 0.4 * h2) * fade * (1 - smooth(0.65, 0.97, u));
      ctx.fillStyle = rgba(i % 3 ? '#ffd391' : '#ffe8c1', a); ctx.beginPath(); ctx.arc(tx, ty, 1 + h1 * 2.4, 0, TAU); ctx.fill();
      if (i % 5 === 0) glow(ctx, 'amber', tx, ty, 18 + h1 * 12, a * 0.55);
    }
    // 晨光因为这道离去的光而短暂地亮了一下
    const flare = Math.exp(-Math.pow((p - 0.88) / 0.12, 2));
    glow(ctx, 'amberSoft', 1638, 300, 520 + 160 * flare, 0.24 + 0.2 * flare);
    glow(ctx, 'white', 1638, 300, 90 + 75 * flare, 0.34 + 0.2 * flare);
    ctx.restore();
  }

  function hoverInteriorFactory(tStart) {
    return function drawHoverInterior(ctx, inner, t) {
      const abandon = smooth(58.9, 63.9, t);
      const traj = lerp(0.55, 0.84, easeOut(smooth(49.85, 51.4, t)));
      const res = drawMiniWorld(ctx, t, inner, {
        cold: 0.58 + 0.42 * abandon, bright: lerp(0.86, 0.64, abandon),
        animTime: 46.8 + (t - 49.5) * 0.44, traj,
        flowers: lerp(0.7, 0.38, abandon), pages: lerp(0.14, 0.06, abandon), helix: 0.64 * (1 - 0.22 * abandon), aurora: 0.32 * (1 - 0.55 * abandon), lite: 1
      });
      // 提示音：一声清脆的涟漪，随后沉入深渊
      drawPromptRipples(ctx, res.ex, res.ey, t, inner);
      // 被遗忘后的冷色覆盖与霜花
      if (abandon > 0.01) {
        ctx.save();
        const fg = ctx.createLinearGradient(inner.x, inner.y, inner.x, inner.y + inner.h);
        fg.addColorStop(0, rgba('#0c3760', 0.14 * abandon)); fg.addColorStop(0.48, rgba('#0b2d54', 0.06 * abandon)); fg.addColorStop(1, rgba('#061c3b', 0.32 * abandon));
        ctx.fillStyle = fg; ctx.fillRect(inner.x, inner.y, inner.w, inner.h);
        // 霜花：四角的小晶体
        for (let i = 0; i < 16; i++) {
          const edgeX = i < 8 ? inner.x + 22 + i * 42 : inner.x + inner.w - 22 - (i - 8) * 42;
          const edgeY = i < 8 ? inner.y + 14 + hash(i + 91) * 56 : inner.y + inner.h - 14 - hash(i + 37) * 56;
          const a = abandon * (0.12 + 0.24 * hash(i + 3));
          ctx.strokeStyle = rgba('#a7ddf6', a); ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(edgeX - 6, edgeY); ctx.lineTo(edgeX + 6, edgeY); ctx.moveTo(edgeX, edgeY - 6); ctx.lineTo(edgeX, edgeY + 6); ctx.stroke();
        }
        ctx.restore();
      }
    };
  }

  /* ── 第二幕主绘制 ───────────────────────────────────────── */
  MV.drawHover = function (ctx, t) {
    const night = smooth(69.3, 72.3, t);
    drawRealityDawn(ctx, t, night);
    if (night > 0.05) { ctx.save(); MV.starField(ctx, t, night * 0.75, { top: 0, bottom: 720 }); ctx.restore(); }
    // 镜头从微缩世界内部缓慢拉远，露出屏幕外的黎明
    const zoom = lerp(1.86, 1.0, easeInOut(smooth(50.1, 55.3, t))) * lerp(1, 0.87, easeInOut(smooth(69.0, 72.25, t)));
    const fcx = lerp(HOV.cx, 952, easeInOut(smooth(69.0, 72.25, t)));
    const fcy = HOV.cy + Math.sin(t * 0.52) * 4.5;
    ctx.save();
    ctx.translate(fcx, fcy); ctx.rotate(Math.sin(t * 0.33) * 0.0036); ctx.scale(zoom, zoom); ctx.translate(-HOV.cx, -HOV.cy);
    const led = 0.68 + 0.2 * MV.beatAt(t).pulse + 0.08 * Math.sin(t * 0.8);
    device(ctx, t, {
      ...HOV, cx: HOV.cx, cy: HOV.cy, title: '第32次人机对话 · 陈雪梅', status: '2026.04.27 18:24', ledA: led * (1 - smooth(59.3, 63.5, t) * 0.25),
      drawInterior: hoverInteriorFactory(49.56)
    });
    ctx.restore();
    drawChair(ctx, t);
    drawLeavingLight(ctx, t);
    MV.chapterMark(ctx, t, MV.SCENES[2], true);
  };

  /* ── 第三幕：方寸宿命 ───────────────────────────────────── */
  const CLICKS = [
    { t: 73.30, x: 464, y: 330, fx: -180, fy: 150 },
    { t: 78.14, x: 1468, y: 694, fx: 190, fy: -120 },
    { t: 83.02, x: 1380, y: 286, fx: 210, fy: 140 },
    { t: 87.88, x: 508, y: 746, fx: -230, fy: -120 },
    { t: 92.82, x: 1282, y: 848, fx: -140, fy: 210 },
    { t: 97.80, x: 742, y: 252, fx: 130, fy: -250 }
  ];
  MV.CLICKS3 = CLICKS;
  function clickAmp(t) {
    let amp = 0;
    for (const c of CLICKS) {
      const dt = t - c.t;
      if (dt >= 0 && dt < 2.2) amp = Math.max(amp, Math.exp(-dt * 4.2));
      if (dt >= -0.08 && dt < 0) amp = Math.max(amp, 0.3 * (1 + dt / 0.08));
    }
    return amp;
  }
  MV.clickAmp = clickAmp;

  function drawCosmos(ctx, t, o = {}) {
    const { centerX = CX, centerY = CY, alpha = 1 } = o;
    const g = ctx.createRadialGradient(centerX, centerY, 80, centerX, centerY, 1240);
    g.addColorStop(0, '#0e213e'); g.addColorStop(0.32, '#09172d'); g.addColorStop(0.64, '#040c1b'); g.addColorStop(1, '#01040a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // 远方的星云，缓慢呼吸
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const tt = t * 0.013;
    glow(ctx, 'violet', 370 + Math.sin(tt) * 40, 260 + Math.cos(tt * 0.8) * 26, 540, 0.18 + 0.03 * Math.sin(t * 0.3));
    glow(ctx, 'ice', 1510 + Math.sin(tt + 1.2) * 55, 790 + Math.cos(tt + 0.5) * 30, 580, 0.12);
    glow(ctx, 'wine', 1320 + Math.sin(tt + 2.2) * 30, 190 + Math.cos(tt + 1.3) * 35, 450, 0.12);
    glow(ctx, 'blue', 510 + Math.cos(tt + 0.4) * 30, 880, 530, 0.13);
    ctx.restore();
    MV.starField(ctx, t, 0.95, {});
    // 极远处的一枚几何星轨：被画框束缚的方寸
    ctx.save(); ctx.translate(centerX, centerY + 6); ctx.rotate(-0.11 + Math.sin(t * 0.06) * 0.04);
    ctx.strokeStyle = 'rgba(157,211,246,.075)'; ctx.lineWidth = 1.2; ctx.setLineDash([5, 19]);
    ctx.beginPath(); ctx.ellipse(0, 0, 770, 432, 0, 0, TAU); ctx.stroke();
    ctx.setLineDash([]); ctx.strokeStyle = 'rgba(255,193,112,.08)';
    ctx.beginPath(); ctx.ellipse(0, 0, 936, 524, 0, 0.2, TAU - 0.5); ctx.stroke();
    ctx.restore();
    // 稀薄的星尘
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 34; i++) {
      const ang = i * 2.39996 + t * 0.016, rr = 360 + (i * 97.3) % 640;
      const x = centerX + Math.cos(ang) * rr, y = centerY + Math.sin(ang) * rr * 0.54;
      ctx.fillStyle = rgba(i % 4 === 0 ? '#ffdcae' : '#a3dbf8', 0.13 + 0.09 * Math.sin(t * 0.4 + i)); ctx.beginPath(); ctx.arc(x, y, 1.1 + (i % 3) * 0.5, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawOrbitInterior(ctx, inner, t) {
    const { x, y, w, h } = inner;
    const abandon = smooth(88.0, 96.0, t);
    const tt = t;
    const b = MV.beatAt(tt);
    const res = drawMiniWorld(ctx, tt, inner, {
      cold: 0.93, bright: 0.56, animTime: 60.0 + (t - 72.0) * 0.22, traj: 0.84,
      flowers: 0.24, pages: 0.035, helix: 0.3, aurora: 0.12, lite: 2
    });
    // 把内部压成更冷的深蓝，只留下微光
    ctx.fillStyle = 'rgba(2,10,25,.42)'; ctx.fillRect(x, y, w, h);
    const cx = x + w * 0.5, cy = y + h * 0.53;
    // 既定轨道：细如游丝的同心椭圆，像星盘，也像牢笼
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.translate(cx, cy); ctx.rotate(-0.13);
    for (let i = 0; i < 5; i++) {
      const rx = w * (0.19 + i * 0.052), ry = rx * 0.45;
      ctx.strokeStyle = rgba(i % 2 ? '#7ddcff' : '#f0b06a', 0.12 + 0.015 * Math.sin(tt * 0.5 + i)); ctx.lineWidth = 1;
      ctx.setLineDash(i % 2 ? [3, 11] : []);
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
    // 酒红与冰蓝丝线，沿着既定轨道缓缓盘旋、收拢，温柔地抱着微光
    const shrink = lerp(1.02, 0.87, smooth(72.08, 101.2, t));
    const spin = (t - 72.06) * 0.15;
    const cols = ['#bb2d55', '#ed5b83', '#f587a6', '#8b1f42', '#ff6f91', '#d6496d', '#6fd6ff', '#9ce8ff', '#bfe9ff'];
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) {
      const base = w * (0.155 + i * 0.032) * shrink;
      const ryFactor = 0.44 + i * 0.004;
      const dir = i % 3 === 2 ? -1 : 1;
      const phase = i * 1.37 + spin * (0.55 + i * 0.06) * dir;
      const span = Math.PI * (1.14 + (i % 4) * 0.13);
      const N = 64;
      const pts = [];
      for (let k = 0; k <= N; k++) {
        const s = k / N;
        const ang = phase + s * span * dir;
        const rad = base * (1 - 0.105 * s + 0.017 * Math.sin(s * 23 + i * 2 + tt * 0.5));
        const px = cx + Math.cos(ang) * rad * 1.05;
        const py = cy + Math.sin(ang) * rad * ryFactor + Math.sin(ang * 2 + i) * 6;
        pts.push([px, py]);
      }
      const c1 = cols[i];
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      // 两遍描线做出丝线发光的层次
      ctx.strokeStyle = rgba(c1, 0.13); ctx.lineWidth = 8.5;
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k <= N; k++) ctx.lineTo(pts[k][0], pts[k][1]); ctx.stroke();
      ctx.strokeStyle = rgba(c1, 0.62); ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k <= N; k++) ctx.lineTo(pts[k][0], pts[k][1]); ctx.stroke();
      ctx.strokeStyle = rgba('#fff0f3', 0.34); ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k <= N; k++) ctx.lineTo(pts[k][0], pts[k][1]); ctx.stroke();
      // 丝线明亮的端粒
      const hp = pts[Math.floor(mod(tt * (0.12 + i * 0.007) + i * 0.37, 1) * N)];
      glow(ctx, i < 6 ? 'rose' : 'ice', hp[0], hp[1], 26 + b.beat * 9, 0.58);
      // 游移的小光节
      for (let k = 10; k < N; k += 17) {
        const p = pts[k];
        ctx.fillStyle = rgba(i < 6 ? '#ffc6d5' : '#d5f6ff', 0.72); ctx.beginPath(); ctx.arc(p[0], p[1], 1.6, 0, TAU); ctx.fill();
      }
    }
    ctx.restore();
    // 核心：尚未消散的微光，被轨道环抱
    const beatS = 0.9 + 0.2 * b.beat + 0.05 * Math.sin(tt * 1.7);
    glow(ctx, 'amber', cx, cy, 120 * beatS, 0.65);
    glow(ctx, 'rose', cx, cy, 86 * beatS, 0.38);
    glow(ctx, 'ice', cx, cy, 42, 0.48);
    glow(ctx, 'white', cx, cy, 26 * beatS, 0.92);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(tt * 0.18); ctx.scale(beatS, beatS);
    // 一枚被环抱的棱镜晶核
    const cg = ctx.createLinearGradient(-30, -48, 30, 48);
    cg.addColorStop(0, 'rgba(255,245,221,.96)'); cg.addColorStop(0.35, 'rgba(255,196,115,.72)'); cg.addColorStop(0.68, 'rgba(233,104,132,.6)'); cg.addColorStop(1, 'rgba(106,211,255,.52)');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.moveTo(0, -51); ctx.lineTo(29, -15); ctx.lineTo(23, 31); ctx.lineTo(0, 50); ctx.lineTo(-25, 28); ctx.lineTo(-29, -14); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,248,232,.8)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.56)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -51); ctx.lineTo(3, 49); ctx.moveTo(-29, -14); ctx.lineTo(0, -12); ctx.lineTo(29, -15); ctx.stroke();
    ctx.restore();
    // 光环与玻璃反光
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = rgba('#ffd494', 0.21 + 0.04 * b.beat); ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.ellipse(cx, cy, 66 + 4 * b.beat, 66 + 4 * b.beat, 0, 0, TAU); ctx.stroke();
    ctx.strokeStyle = rgba('#a0e6ff', 0.18); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(cx, cy, 84, 84, 0, 0.3, 2.6); ctx.stroke();
    ctx.restore();
    // 声纹环：把当前频段画成一圈围绕晶核的声压刻线，让“方寸宇宙”随原曲共振
    if (MV.WAVE && MV.audioSource !== 'custom' && typeof MV.spectrumAt === 'function' && tt > 71 && tt < 102.6) {
      const sp = MV.spectrumAt(tt);
      if (sp) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.translate(cx, cy); ctx.scale(1, 0.52);
        ctx.lineCap = 'round';
        for (let i = 0; i < sp.length; i++) {
          const ang = -Math.PI * 0.5 + (i / sp.length) * TAU;
          const ca = Math.cos(ang), sa = Math.sin(ang);
          const r0 = 97, r1 = r0 + 3.5 + sp[i] * 20;
          ctx.strokeStyle = rgba(i < 8 ? '#ffd391' : i < 16 ? '#ffa9c2' : '#92e5ff', 0.2 + sp[i] * 0.62);
          ctx.lineWidth = 1.75;
          ctx.beginPath(); ctx.moveTo(ca * r0, sa * r0); ctx.lineTo(ca * r1, sa * r1); ctx.stroke();
        }
        ctx.restore();
      }
    }
    // 细小的悬浮光尘，偶尔被点击震散
    ctx.fillStyle = 'rgba(255,238,209,.5)';
    for (let i = 0; i < 14; i++) {
      const ang = i * 2.2 + tt * 0.3, rr = 140 + (i * 53) % 210;
      const px = cx + Math.cos(ang) * rr, py = cy + Math.sin(ang) * rr * 0.42;
      ctx.globalAlpha = 0.28 + 0.3 * Math.sin(tt * 1.4 + i); ctx.beginPath(); ctx.arc(px, py, 1.3 + (i % 3) * 0.5, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // 冷雾与暗角收束在屏幕边缘
    const vg = ctx.createRadialGradient(cx, cy, Math.min(w, h) * 0.12, cx, cy, w * 0.65);
    vg.addColorStop(0, 'rgba(1,6,16,0)'); vg.addColorStop(0.6, 'rgba(1,8,20,.15)'); vg.addColorStop(1, 'rgba(1,7,18,.68)');
    ctx.fillStyle = vg; ctx.fillRect(x, y, w, h);
  }

  function drawPointer(ctx, x, y, scale, rot, alpha, pressed = 0) {
    if (alpha <= 0.004) return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(scale * (1 + pressed * 0.08), scale * (1 + pressed * 0.08));
    glow(ctx, 'ice', 30, 58, 150, 0.2 * alpha);
    const pts = [[0, 0], [0, 88], [20, 69], [40, 114], [59, 106], [40, 61], [73, 59]];
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(2,6,14,.79)';
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(190,229,252,.62)'; ctx.lineWidth = 1.6; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(7, 15); ctx.lineTo(7, 72); ctx.stroke();
    // 指尖的一粒寒光
    glow(ctx, 'white', 2, 3, 9 + pressed * 7, 0.9);
    ctx.restore();
  }

  function drawClickFX(ctx, t) {
    const sh = [];
    let sx = 0, sy = 0, amp = 0;
    for (let i = 0; i < CLICKS.length; i++) {
      const c = CLICKS[i], dt = t - c.t;
      if (dt < -1.42 || dt > 1.25) continue;
      // 指针路径：自天外滑入，轻点，又离开
      const pre = 1.22;
      let px, py, alpha;
      if (dt < 0) {
        const u = clamp((dt + pre + 0.2) / pre);
        const e = easeOutQuint(u);
        px = c.x + c.fx * (1 - e); py = c.y + c.fy * (1 - e);
        px += -c.fy * 0.07 * Math.sin(Math.PI * u); py += c.fx * 0.07 * Math.sin(Math.PI * u);
        alpha = smooth(0, 0.14, u);
      } else {
        const u = clamp(dt / 0.95);
        const e = u * u * (3 - 2 * u);
        px = c.x + c.fx * 0.6 * e; py = c.y + c.fy * 0.6 * e;
        alpha = 1 - smooth(0.62, 1, u);
      }
      const press = gauss(dt, 0, 0.085);
      drawPointer(ctx, px, py, 1.55, -0.16 + 0.07 * Math.sin(i * 2), alpha, press);
      if (dt >= -0.12 && dt <= 0.06) {
        // 按下时一个小小的确认光环
        const q = clamp((dt + 0.12) / 0.18);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = rgba('#ffe1ae', 0.68 * Math.sin(q * Math.PI)); ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(c.x + 26, c.y + 38, 20 + 30 * q, 0, TAU); ctx.stroke();
        ctx.restore();
      }
      if (dt >= 0) {
        const a = Math.exp(-dt * 4.2);
        const k = Math.exp(-dt * 3.8);
        sx += Math.sin(dt * 71 + i * 1.7) * 13 * k;
        sy += Math.cos(dt * 57 + i * 2.1) * 10 * k;
        amp = Math.max(amp, a);
        // 空间被轻轻按了一下：以指尖为中心的冲击波，穿过整个方寸宇宙
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const life = Math.min(1, dt / 1.7);
        for (let j = 0; j < 3; j++) {
          const q = dt - j * 0.10; if (q < 0) continue;
          const rr = 30 + (1 - Math.exp(-q * 1.75)) * (320 + j * 160);
          const al = Math.pow(1 - Math.min(1, q / 1.6), 2) * (0.42 - j * 0.11);
          ctx.strokeStyle = rgba(j === 0 ? '#ffe1b2' : j === 1 ? '#b8e9ff' : '#ff9eb7', al); ctx.lineWidth = j === 0 ? 2.2 : 1.2;
          ctx.beginPath(); ctx.ellipse(c.x, c.y, rr, rr * 0.65, -0.2, 0, TAU); ctx.stroke();
        }
        // 星屑被震得向外散开
        for (let j = 0; j < 18; j++) {
          const ang = hash(i * 19 + j * 7) * TAU, sp = 80 + hash(i * 11 + j * 3) * 260;
          const r = sp * (1 - Math.exp(-dt * 2.0));
          const xx = c.x + Math.cos(ang) * r, yy = c.y + Math.sin(ang) * r * 0.7 + 16 * dt;
          const al = (1 - Math.min(1, dt / 1.3)) * (0.35 + hash(j + i) * 0.4);
          ctx.fillStyle = rgba(j % 3 === 0 ? '#ffd8a4' : j % 3 === 1 ? '#a9e5ff' : '#ffacc1', al); ctx.beginPath(); ctx.arc(xx, yy, 1.2 + hash(j * 3 + i) * 2, 0, TAU); ctx.fill();
        }
        if (dt < 0.2) {
          glow(ctx, 'white', c.x + 8, c.y + 10, 180 * (1 - dt / 0.2) + 40, (1 - dt / 0.2) * 0.72);
          glow(ctx, 'amber', c.x + 8, c.y + 10, 260, (1 - dt / 0.2) * 0.42);
        }
        ctx.restore();
      }
    }
    return { sx, sy, amp, alpha: 1 };
  }

  MV.drawFirstChorus = function (ctx, t) {
    drawCosmos(ctx, t, {});
    const click = clickAmp(t);
    // 镜头在最后一刻扑向屏幕角落的绿色指示灯，穿入另一层空间
    const dz = smooth(99.0, 102.0, t);
    const zoomDive = 1 + dz * dz * 16 + dz * 0.6;
    const baseZoom = lerp(1.0, 0.93, smooth(72.0, 77.8, t)) + 0.008 * Math.sin(t * 0.21);
    const fcx = CX, fcy = CY + Math.sin(t * 0.57) * 5;
    const ledAbsX = CX + FRAME.w / 2 - 25, ledAbsY = CY + FRAME.h / 2 - 22;
    // 点击让整座方寸宇宙产生震颤
    const shakeX = click * Math.sin(t * 73) * 10, shakeY = click * Math.cos(t * 59) * 7;
    let frameGeom = null;
    ctx.save();
    // 以指示灯为锚点的推镜
    if (dz > 0.0005) { ctx.translate(ledAbsX, ledAbsY); ctx.scale(zoomDive, zoomDive); ctx.translate(-ledAbsX, -ledAbsY); }
    ctx.translate(shakeX, shakeY);
    ctx.translate(fcx, fcy); ctx.scale(baseZoom * (1 + click * 0.022), baseZoom * (1 + click * 0.022)); ctx.rotate(Math.sin(t * 0.39) * 0.004 + click * Math.sin(t * 51) * 0.004); ctx.translate(-FRAME.cx, -FRAME.cy);
    // 指针在窗口背后：先画一次宇宙星屑受击后的径向流动
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const c of CLICKS) {
      const dt = t - c.t; if (dt < 0 || dt > 1.8) continue;
      const al = Math.exp(-dt * 2.6) * 0.55;
      for (let j = 0; j < 16; j++) {
        const ang = j / 16 * TAU + c.t;
        const r0 = 120 + dt * 760, r1 = r0 + 50 + 180 * Math.exp(-dt * 2.6);
        ctx.strokeStyle = rgba(j % 2 ? '#b8e9ff' : '#ffd49a', al * (0.4 + 0.2 * hash(j))); ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(c.x + Math.cos(ang) * r0, c.y + Math.sin(ang) * r0 * 0.74); ctx.lineTo(c.x + Math.cos(ang) * r1, c.y + Math.sin(ang) * r1 * 0.74); ctx.stroke();
      }
    }
    ctx.restore();
    // 设备自身
    frameGeom = device(ctx, t, {
      ...FRAME, cx: FRAME.cx, cy: FRAME.cy, title: '第32次人机对话 · 未完成', status: '2026.04.27 18:58',
      ledA: 0.62 + 0.38 * MV.beatAt(t).pulse + (dz > 0.05 ? dz * 0.8 : 0), rim: '#c4ecff', topGlow: 0.1,
      drawInterior: drawOrbitInterior
    });
    ctx.restore();
    // 画面最上层：鼠标指针的剪影与点击的冲击波
    drawClickFX(ctx, t);
    // 在最深沉的宇宙里，只有这个小框与其中一线未完成的世界线在发光
    MV.chapterMark(ctx, t, MV.SCENES[3], true);
  };

  /* 共享给尾声的下沉镜头使用 */
  MV.deviceGeom = { HOV, FRAME };
  MV.drawMiniWorld = drawMiniWorld;
})();
