/* ═══════════════════════════════════════════════════════════════════════
   50 · 第六幕「标准的消散」 / 第七幕「缓存归零」
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const MV = window.MV;
  const { W, H, CX, CY, TAU, U, C } = MV;
  const { clamp, lerp, fract, mod, smooth, easeInOut, easeOut, easeOutQuint, easeIn, expoOut, gauss, hash, hash2, rng } = U;
  const { rgba, mixColor, mixHex, mixRGB } = C;
  const text = (...a) => MV.text(...a), spaced = (...a) => MV.spaced(...a), glow = (...a) => MV.glow(...a);

  /* ═══════════════ 第六幕 · 标准的消散 ═══════════════ */
  let DISSOLVE = null;
  function buildDissolve() {
    const r = rng(6117709);
    const defs = [
      [-230, 368, 124, .12], [-112, 274, 98, .03], [26, 236, 114, 0], [154, 326, 112, .06], [292, 428, 137, .15],
      [-344, 566, 142, .21], [-186, 512, 106, .1], [102, 496, 93, .08], [260, 566, 108, .18], [388, 676, 112, .3],
      [-424, 738, 124, .3], [-56, 680, 122, .2], [170, 724, 128, .25], [60, 812, 148, .4], [-270, 828, 130, .38]
    ];
    const crystals = defs.map((d, i) => {
      const x = CX + d[0] + (r() - .5) * 36, w = d[2], top = 906 - d[1] + (r() - .5) * 22, base = 906 + r() * 16;
      return { x, w, top, base, delay: d[3], seed: i, apex: (r() - .5) * w * .3 };
    });
    // 雾化中的冰川——只保留一层淡蓝的骨架
    const particles = [];
    for (let i = 0; i < 1480; i++) {
      let x0, y0;
      const pick = r();
      if (pick < 0.38) {
        // 被封存的棱镜晶块
        x0 = 556 + (r() - .5) * 480; y0 = 842 + (r() - .5) * 322;
      } else if (pick < 0.84) {
        const c = crystals[Math.floor(r() * crystals.length)];
        x0 = c.x + (r() - .5) * c.w * 1.9; y0 = lerp(c.top, c.base, Math.pow(r(), .82));
      } else {
        // 星盘法阵
        const ang = r() * TAU, rr = 190 + r() * 280;
        x0 = CX + Math.cos(ang) * rr; y0 = 764 + Math.sin(ang) * rr * 0.31;
      }
      const g = 0.15 + r() * 0.85;
      const start = 178.85 + Math.max(0, y0 - 120) / 1000 * 2.5 + Math.pow(r(), 1.3) * 10.4;
      particles.push({
        x0, y0, start, life: 4.2 + r() * 4.9, vy: 25 + r() * 58, vx: (r() - .5) * 19, sway: 8 + r() * 18, sph: r() * TAU,
        size: 1.0 + Math.pow(r(), 2) * 3.2, kind: r() < 0.085 ? 1 : r() < 0.185 ? 2 : 0, g: r(), spark: r() < 0.13,
        glyph: ['0', '1', '·', '01', '10', '∅', '[]', 'byte'][Math.floor(r() * 8)], rot: (r() - .5) * 1.4, tw: 0.8 + r() * 2.5
      });
    }
    const seeds = [];
    for (let i = 0; i < 18; i++) {
      seeds.push({ x: CX - 300 + r() * 600, y: 660 - r() * 250, start: 180.1 + i * 0.52, drift: (r() - .5) * 100, rise: 480 + r() * 270, size: 0.8 + r() * 0.55, ph: r() * 8, rot: (r() - .5) * .45 });
    }
    const flowers = [
      { x: 722, y: 600, r: 88, n: 7, rot: 0.25, hue: 0, delay: 0.0 },
      { x: 1228, y: 544, r: 96, n: 8, rot: -0.35, hue: 1, delay: 0.08 },
      { x: 964, y: 384, r: 62, n: 6, rot: 0.1, hue: 0, delay: 0.22 },
      { x: 1352, y: 738, r: 74, n: 7, rot: -0.2, hue: 1, delay: 0.26 },
      { x: 632, y: 760, r: 68, n: 8, rot: 0.5, hue: 0, delay: 0.18 },
      { x: 1098, y: 716, r: 58, n: 7, rot: -0.4, hue: 1, delay: 0.32 }
    ];
    return { crystals, particles, seeds, flowers };
  }
  MV.buildDissolveForDebug = () => (DISSOLVE || (DISSOLVE = buildDissolve()));

  function drawGhostGlacier(ctx, t, s) {
    const dis = s.dis, fade = s.structFade;
    if (fade <= 0.004) return;
    const rise = 30 + 46 * smooth(0.2, 0.9, dis);
    // 法阵：冰蓝色的刻线在白光里愈发像一圈圈将被擦掉的铅笔印
    MV.drawAstrolabe(ctx, t, CX, 768, 0.44 * fade * (1 - 0.35 * dis), { r: 362, tilt: 0.31, cold: true });
    ctx.save();
    for (const c of DISSOLVE.crystals) {
      const g = smooth(0.0, 0.12, dis - c.delay * 0.24);
      if (g <= 0) continue;
      const a = fade * g * (0.7 + 0.3 * (1 - dis));
      const eg = easeOutQuint(g);
      const w = c.w * (0.7 + .3 * eg) * (1 - .15 * dis);
      const top = lerp(c.base, c.top, eg) - rise * (0.35 + c.delay);
      const base = c.base - rise * 0.25;
      const shape = [[c.x + c.apex, top], [c.x + w * .7, lerp(top, base, .22)], [c.x + w, base], [c.x + w * .1, base + 14], [c.x - w * .95, base], [c.x - w * .66, lerp(top, base, .2)]];
      const grd = ctx.createLinearGradient(c.x - w, top, c.x + w, base);
      grd.addColorStop(0, rgba('#ffffff', .36 * a)); grd.addColorStop(0.42, rgba('#d4eaf7', .22 * a)); grd.addColorStop(0.72, rgba('#9dc8e4', .16 * a)); grd.addColorStop(1, rgba('#739bbd', .2 * a));
      ctx.fillStyle = grd; MV.poly(ctx, shape); ctx.fill();
      ctx.strokeStyle = rgba('#f5fcff', (0.62 - 0.28 * dis) * a); ctx.lineWidth = 1.15;
      const dashA = lerp(40, 1.5, smooth(.2, .95, dis)), dashB = lerp(1, 22, smooth(.2, .95, dis));
      ctx.setLineDash([dashA, dashB]); ctx.lineDashOffset = -t * (4 + dis * 16 + c.seed);
      MV.poly(ctx, shape); ctx.stroke();
      ctx.setLineDash([]);
      // 内部棱线：先变细，然后一段段断开
      ctx.strokeStyle = rgba('#f7fdff', (0.43 - 0.25 * dis) * a); ctx.lineWidth = 1;
      ctx.setLineDash([18 * (1 - dis * .65), 8 + 14 * dis]); ctx.lineDashOffset = c.seed * 9 + t * 6;
      ctx.beginPath(); ctx.moveTo(shape[0][0], shape[0][1]); ctx.lineTo(c.x + w * .1, base + 12); ctx.moveTo(shape[5][0] + w * .08, shape[5][1]); ctx.lineTo(c.x - w * .1, base); ctx.stroke();
      ctx.setLineDash([]);
      // 内部微弱的彩虹，仅剩一层记忆的色散
      if (dis < 0.66) {
        ctx.save(); MV.poly(ctx, shape); ctx.clip(); ctx.globalCompositeOperation = 'screen';
        const ar = ctx.createLinearGradient(c.x, top, c.x, base);
        ar.addColorStop(0, rgba('#7fdcd9', .17 * a * (1 - dis / .66))); ar.addColorStop(.45, rgba('#ab8cff', .12 * a * (1 - dis / .66))); ar.addColorStop(.72, rgba('#ff91cb', .10 * a * (1 - dis / .66))); ar.addColorStop(1, rgba('#ffe0a5', .02));
        ctx.fillStyle = ar; ctx.fillRect(c.x - w - 2, top - 2, w * 2 + 4, base - top + 40);
        ctx.restore();
      }
    }
    ctx.restore();
  }
  function drawGhostFlowers(ctx, t, s) {
    const dis = s.dis, fade = s.structFade;
    if (fade <= .004 || !DISSOLVE) return;
    for (const f of DISSOLVE.flowers) {
      const g = clamp((dis - f.delay * .32) / .2);
      if (g <= .01) continue;
      const a = fade * g * (1 - smooth(.36, .93, dis));
      if (a <= .004) continue;
      const r = f.r * (.72 + .28 * easeOut(g)) * (1 - .1 * dis);
      const col = f.hue ? '#e2f6ff' : '#fff0f5';
      ctx.save();
      ctx.translate(f.x + Math.sin(t * .23 + f.rot * 5) * 5, f.y + Math.cos(t * .19 + f.rot * 3) * 4 - 24 * dis);
      ctx.rotate(f.rot + Math.sin(t * .16 + f.rot) * .08 + t * .015);
      ctx.globalAlpha *= a;
      ctx.save(); ctx.rotate(t * .022);
      ctx.strokeStyle = 'rgba(243,252,255,.4)'; ctx.lineWidth = 1.05; ctx.setLineDash([lerp(18, 2, dis), lerp(2, 10, dis)]);
      ctx.beginPath(); ctx.arc(0, 0, r * 1.47, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, r * 1.69, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      for (let i = 0; i < 4; i++) { const ang = i * Math.PI / 2 + Math.PI / 4; MV.drawDiamond(ctx, Math.cos(ang) * r * 1.47, Math.sin(ang) * r * 1.47, 3, 'rgba(255,246,227,.62)', null); }
      ctx.restore();
      for (let layer = 0; layer < 2; layer++) {
        const rr = r * (layer ? .7 : 1), n = f.n + (layer ? 2 : 0);
        for (let k = 0; k < n; k++) {
          ctx.save(); ctx.rotate(k / n * TAU + layer * Math.PI / n + f.rot * .3);
          const grad = ctx.createLinearGradient(0, 0, rr, 0);
          grad.addColorStop(0, rgba('#ffffff', .26 * g)); grad.addColorStop(.56, rgba(col, .11 * (1 - dis * .4))); grad.addColorStop(1, rgba(col, .025));
          ctx.fillStyle = grad; ctx.strokeStyle = rgba('#ffffff', .7 * g * (1 - dis * .45)); ctx.lineWidth = 1.05;
          ctx.setLineDash([lerp(26, 2.5, dis), lerp(2, 11, dis)]);
          ctx.beginPath(); ctx.moveTo(r * .09, 0);
          ctx.bezierCurveTo(rr * .35, -rr * .24, rr * .86, -rr * .21, rr, 0);
          ctx.bezierCurveTo(rr * .85, rr * .18, rr * .36, rr * .22, r * .09, 0);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.setLineDash([]); ctx.strokeStyle = rgba('#ffffff', .38 * g * (1 - dis * .6)); ctx.lineWidth = .8;
          ctx.beginPath(); ctx.moveTo(r * .17, 0); ctx.lineTo(rr * .82, 0); ctx.stroke();
          ctx.restore();
        }
      }
      ctx.fillStyle = rgba('#fff6df', .8 * g * (1 - dis * .5)); ctx.beginPath(); ctx.arc(0, 0, r * .095, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }
  function drawGhostCrystal(ctx, t, s) {
    const dis = s.dis;
    const a0 = (1 - smooth(0.04, 0.7, dis)) * s.structFade;
    if (a0 <= 0.004) return;
    const cx = 556 - 26 * dis, cy = 848 - 64 * dis, w = 498 * (1 - .08 * dis), h = 346 * (1 - .07 * dis);
    const dx = w * .115, dy = -h * .13;
    const out = [[-.5 * w, -.4 * h], [-.4 * w, -.5 * h], [.4 * w, -.5 * h], [.5 * w, -.4 * h], [.5 * w, .36 * h], [.4 * w, .5 * h], [-.4 * w, .5 * h], [-.5 * w, .38 * h]];
    ctx.save(); ctx.translate(cx, cy); ctx.rotate((1 - smooth(0, 1, dis)) * 0.02 + dis * .04); ctx.globalAlpha *= a0;
    // 被白光洗亮的棱镜：通体透成冰白，已看不见先前那块沉重的深色玻璃
    glow(ctx, 'white', -w * .04, -h * .04, w * .72, .2 * (1 - dis * .65), true);
    glow(ctx, 'rose', -w * .12, h * .06, w * .55, .13 * (1 - dis), true);
    glow(ctx, 'ice', w * .42, -h * .16, w * .44, .18 * (1 - dis * .5), true);
    // 顶面与右侧面
    const topF = [out[0], out[1], out[2], out[3]], topB = topF.map(([x, y]) => [x + dx, y + dy]);
    const tf = ctx.createLinearGradient(-w * .4, -h * .58, w * .38, -h * .36);
    tf.addColorStop(0, 'rgba(255,249,235,.62)'); tf.addColorStop(.32, 'rgba(255,226,233,.48)'); tf.addColorStop(.58, 'rgba(226,221,255,.45)'); tf.addColorStop(.82, 'rgba(192,237,255,.5)'); tf.addColorStop(1, 'rgba(208,250,239,.47)');
    ctx.fillStyle = tf; MV.poly(ctx, [...topF, ...topB.slice().reverse()]); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.86)'; ctx.lineWidth = 1.25; ctx.setLineDash([lerp(30, 2, dis), lerp(2, 14, dis)]); ctx.stroke(); ctx.setLineDash([]);
    const rf = [out[3], out[4], out[5], out[6]], rb = rf.map(([x, y]) => [x + dx, y + dy]);
    const rface = ctx.createLinearGradient(w * .4, -h * .45, w * .62, h * .4);
    rface.addColorStop(0, 'rgba(238,250,255,.46)'); rface.addColorStop(.45, 'rgba(152,204,235,.36)'); rface.addColorStop(1, 'rgba(107,168,211,.28)');
    ctx.fillStyle = rface; MV.poly(ctx, [...rf, ...rb.slice().reverse()]); ctx.fill();
    ctx.strokeStyle = 'rgba(247,253,255,.78)'; ctx.lineWidth = 1.15; ctx.setLineDash([lerp(24, 1.5, dis), lerp(1, 15, dis)]); ctx.stroke(); ctx.setLineDash([]);
    // 正面内里：仍看得见昨夜的一小片星空
    ctx.save(); MV.poly(ctx, out); ctx.clip();
    const bg = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    bg.addColorStop(0, 'rgba(207,233,248,.46)'); bg.addColorStop(.48, 'rgba(137,188,222,.34)'); bg.addColorStop(1, 'rgba(91,153,201,.3)');
    ctx.fillStyle = bg; ctx.fillRect(-w, -h, w * 2, h * 2);
    // 内里柔和的光核
    const pool = ctx.createRadialGradient(-w * .02, -h * .05, 6, -w * .02, -h * .05, w * .45);
    pool.addColorStop(0, 'rgba(255,251,239,.48)'); pool.addColorStop(.38, 'rgba(222,244,255,.25)'); pool.addColorStop(1, 'rgba(155,207,235,0)');
    ctx.fillStyle = pool; ctx.fillRect(-w, -h, w * 2, h * 2);
    // 那段夏日与读书的她，也被白光一点点擦淡
    const portraitA = (1 - smooth(.1, .62, dis)) * (1 - dis * .3);
    if (portraitA > .004 && MV.ART && MV.ART.has('design')) {
      ctx.save(); ctx.globalAlpha *= portraitA;
      MV.ART.drawCrop(ctx, 'design', 0, .27, 1, .491, -w / 2, -h / 2, w, h);
      ctx.globalCompositeOperation = 'screen';
      const wash = ctx.createLinearGradient(-w * .4, -h * .45, w * .4, h * .45);
      wash.addColorStop(0, 'rgba(238,249,255,' + (.12 + .45 * dis).toFixed(3) + ')');
      wash.addColorStop(.55, 'rgba(213,236,250,' + (.08 + .48 * dis).toFixed(3) + ')');
      wash.addColorStop(1, 'rgba(164,214,241,' + (.25 + .4 * dis).toFixed(3) + ')');
      ctx.fillStyle = wash; ctx.fillRect(-w, -h, w * 2, h * 2);
      ctx.restore();
    }
    // 记忆里的冰川：只剩几座冰白的峰，每一道棱线都在慢慢松开
    const peaks = [
      { x: -w * .22, b: h * .36, top: h * .04, ww: w * .15, a: .58 },
      { x: -w * .035, b: h * .38, top: -h * .24, ww: w * .165, a: .76 },
      { x: w * .145, b: h * .37, top: -h * .12, ww: w * .15, a: .66 },
      { x: w * .29, b: h * .36, top: h * .08, ww: w * .115, a: .46 }
    ];
    for (let i = 0; i < peaks.length; i++) {
      const pk = peaks[i];
      ctx.strokeStyle = rgba('#ffffff', pk.a * (1 - dis * .72)); ctx.lineWidth = 1.25;
      ctx.setLineDash([lerp(34, 2, dis), lerp(2, 12, dis)]); ctx.lineDashOffset = i * 7 + t * 6;
      ctx.beginPath(); ctx.moveTo(pk.x - pk.ww, pk.b); ctx.lineTo(pk.x + pk.ww * .08, pk.top); ctx.lineTo(pk.x + pk.ww * .24, pk.b - (pk.b - pk.top) * .32); ctx.lineTo(pk.x + pk.ww, pk.b); ctx.stroke();
      ctx.strokeStyle = rgba('#ffffff', pk.a * .55 * (1 - dis * .75)); ctx.beginPath(); ctx.moveTo(pk.x + pk.ww * .08, pk.top); ctx.lineTo(pk.x + pk.ww * .02, pk.b); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = rgba(i % 2 ? '#e9f7ff' : '#ffffff', .075 * (1 - dis)); MV.poly(ctx, [[pk.x - pk.ww, pk.b], [pk.x + pk.ww * .08, pk.top], [pk.x + pk.ww, pk.b]]); ctx.fill();
    }
    // 金色世界线的一小段，仍停在半途
    ctx.strokeStyle = rgba('#fff0cf', .6 * (1 - dis)); ctx.lineWidth = 1.8; ctx.setLineDash([lerp(22, 2, dis), lerp(2, 10, dis)]);
    ctx.beginPath(); ctx.moveTo(-w * .32, h * .29); ctx.quadraticCurveTo(-w * .08, h * .04, w * .055, -h * .03); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = rgba('#fff5dd', .88 * (1 - dis * .5)); ctx.beginPath(); ctx.arc(w * .055, -h * .03, 3.2, 0, TAU); ctx.fill();
    // 那一晚的星光：仍是暖的
    for (let i = 0; i < 38; i++) {
      const px = (hash(i * 21.7) - .5) * w * .84, py = (hash(i * 17.3 + 4) - .5) * h * .8;
      const aa = (0.42 + 0.38 * Math.sin(t * (0.8 + hash(i) * 1.7) + i)) * Math.pow(1 - dis, 1.3);
      ctx.fillStyle = rgba(i % 4 === 0 ? '#fff2d8' : '#ffffff', aa); ctx.beginPath(); ctx.arc(px, py, 1 + hash(i * 3.3) * 1.9, 0, TAU); ctx.fill();
      if (i % 9 === 0 && aa > .24) {
        ctx.strokeStyle = rgba('#ffffff', aa * .6); ctx.lineWidth = .8;
        ctx.beginPath(); ctx.moveTo(px - 5, py); ctx.lineTo(px + 5, py); ctx.moveTo(px, py - 4); ctx.lineTo(px, py + 4); ctx.stroke();
      }
    }
    ctx.restore();
    // 正面的薄薄虹彩与冰壳
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    const irid = ctx.createLinearGradient(-w * .5, -h * .5, w * .5, h * .5);
    irid.addColorStop(0, 'rgba(255,240,209,.22)'); irid.addColorStop(.28, 'rgba(255,194,218,.13)'); irid.addColorStop(.55, 'rgba(183,183,255,.12)'); irid.addColorStop(.82, 'rgba(169,234,255,.16)'); irid.addColorStop(1, 'rgba(194,255,234,.15)');
    ctx.fillStyle = irid; MV.poly(ctx, out); ctx.fill(); ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,.88)'; ctx.lineWidth = 1.65; ctx.setLineDash([lerp(42, 2.5, dis), lerp(2, 17, dis)]); ctx.lineDashOffset = t * 8; MV.poly(ctx, out); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = rgba('#fff6de', .74 * (1 - dis * .5)); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(out[0][0], out[0][1]); ctx.lineTo(out[1][0], out[1][1]); ctx.lineTo(out[2][0], out[2][1]); ctx.stroke();
    // 掠过晶面的光
    const sheen = ctx.createLinearGradient(-w * .46, -h * .42, -w * .05, h * .1);
    sheen.addColorStop(0, 'rgba(255,255,255,.3)'); sheen.addColorStop(.55, 'rgba(255,255,255,.06)'); sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen; MV.poly(ctx, [[-w * .42, -h * .44], [-w * .28, -h * .46], [-w * .1, h * .16], [-w * .22, h * .09]], true); ctx.fill();
    // 酒红丝线的虚影
    ctx.strokeStyle = rgba('#d46a87', .42 * (1 - dis)); ctx.lineWidth = 1.55; ctx.setLineDash([lerp(22, 2, dis), lerp(2, 11, dis)]);
    ctx.beginPath(); ctx.ellipse(0, 0, w * .61, h * .63, -.3, -0.7, 2.7); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
  }
  function drawDandelion(ctx, t) {
    if (!DISSOLVE) return;
    for (const d of DISSOLVE.seeds) {
      const age = t - d.start; if (age <= 0 || age > 7.2) continue;
      const u = clamp(age / 7.2);
      const x = d.x + d.drift * easeOut(u) + Math.sin(age * .9 + d.ph) * (12 + 28 * u);
      const y = d.y - d.rise * easeOutQuint(u) - 10 * age;
      const a = smooth(0, 0.5, age) * Math.pow(1 - u, 1.3);
      const sc = d.size * (0.8 + 0.4 * u);
      ctx.save(); ctx.translate(x, y); ctx.rotate(d.rot + age * 0.16 + Math.sin(age * .7 + d.ph) * .13); ctx.globalAlpha = a;
      // 每一粒种子都是一把小小的伞：细线带起点点银白
      ctx.shadowColor = 'rgba(35,86,120,.62)'; ctx.shadowBlur = 4.5;
      ctx.strokeStyle = 'rgba(255,255,255,.86)'; ctx.lineWidth = 1.15; ctx.lineCap = 'round';
      for (let i = 0; i < 11; i++) {
        const ang = -Math.PI * 0.92 + i / 10 * Math.PI * 0.84;
        const len = (27 + (i % 2) * 6) * sc;
        const ex = Math.cos(ang) * len, ey = Math.sin(ang) * len;
        ctx.beginPath(); ctx.moveTo(0, 6 * sc); ctx.quadraticCurveTo(ex * .55, ey * .4, ex, ey); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(ex, ey, 1.45 * sc, 0, TAU); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(236,248,255,.8)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, 5 * sc); ctx.lineTo(0, 30 * sc); ctx.stroke();
      ctx.fillStyle = 'rgba(255,244,218,.95)'; ctx.beginPath(); ctx.ellipse(0, 31 * sc, 2.1 * sc, 3.8 * sc, 0.2, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }
  function drawByteParticles(ctx, t, s) {
    let count = 0;
    ctx.save();
    for (let i = 0; i < s.length; i++) {
      const p = s[i];
      const age = t - p.start;
      if (age <= 0 || age >= p.life) continue;
      count++;
      const u = age / p.life;
      const rise = p.vy * age * (0.72 + 0.28 * (1 - u)) + 5.0 * age * age * 0.5;
      const x = p.x0 + p.vx * age + Math.sin(age * (0.6 + p.g * 0.8) + p.sph) * p.sway * (0.35 + u);
      const y = p.y0 - rise;
      if (y < -40 || y > H + 40) continue;
      const a = smooth(0, 0.45, age) * Math.pow(1 - u, 1.22) * (0.63 + 0.37 * p.g);
      const sz = p.size * (0.8 + 0.35 * u);
      // 在浅色背景上，先投下一粒极淡的冷蓝影子，再以银白亮起
      if (p.kind === 2) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot + age * 0.25 * (p.g - .5)); ctx.globalAlpha = a * 0.92;
        ctx.shadowColor = 'rgba(24,66,96,.78)'; ctx.shadowBlur = 4.5;
        ctx.fillStyle = 'rgba(255,255,255,.98)'; ctx.fillRect(-sz * 1.5, -sz * 0.45, sz * 3, sz * 0.9);
        ctx.restore();
      } else if (p.kind === 1) {
        ctx.save(); ctx.globalAlpha = a * 0.86;
        ctx.shadowColor = 'rgba(25,68,99,.7)'; ctx.shadowBlur = 4;
        text(ctx, p.glyph, x, y, { size: 12 + p.g * 10, fam: 'mono', color: 'rgba(255,255,255,.97)', align: 'center', baseline: 'middle', alpha: 1 });
        ctx.restore();
      } else {
        ctx.globalAlpha = 1;
        ctx.fillStyle = rgba('#2c668b', 0.2 * a); ctx.beginPath(); ctx.arc(x, y + .7, sz + 1.05, 0, TAU); ctx.fill();
        if (p.spark) { ctx.fillStyle = rgba('#ffffff', 0.2 * a); ctx.beginPath(); ctx.arc(x, y, sz * 2.5, 0, TAU); ctx.fill(); }
        ctx.fillStyle = rgba(p.g > .74 ? '#fff5e9' : '#ffffff', 0.93 * a); ctx.beginPath(); ctx.arc(x, y, sz * 0.75, 0, TAU); ctx.fill();
        if (p.g > 0.82) {
          ctx.strokeStyle = rgba('#ffffff', 0.56 * a); ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.moveTo(x - sz * 3, y); ctx.lineTo(x + sz * 3, y); ctx.moveTo(x, y - sz * 3); ctx.lineTo(x, y + sz * 3); ctx.stroke();
        }
      }
    }
    ctx.restore();
    return count;
  }

  MV.drawDissolution = function (ctx, t) {
    if (!DISSOLVE) DISSOLVE = buildDissolve();
    const dis = smooth(179.6, 194.9, t);
    const fadeArt = 1 - smooth(192.0, 198.5, t);
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, mixHex('#c9e2f1', '#edf7fc', smooth(191, 199, t)));
    bg.addColorStop(0.44, '#bbd7e9'); bg.addColorStop(0.78, '#a6c7dd'); bg.addColorStop(1, '#93bad5');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    // 被擦到一半的白板：一层极细的冷色网格，随时会随字句一起被抹去
    ctx.save();
    const spGrid = MV.audioSpecAt(t);
    for (let ix = 0; ix <= 20; ix++) for (let iy = 0; iy <= 11; iy++) {
      const gx = 60 + ix * 90, gy = 68 + iy * 90;
      // 白板网格像一整面安静的频谱：整列十字点随对应频段亮起
      const band = spGrid ? spGrid[Math.min(spGrid.length - 1, Math.floor(ix / 21 * spGrid.length))] : 0.5;
      const ga = 0.105 * (0.4 + 0.6 * fadeArt) * (0.7 + 0.3 * Math.sin(t * .25 + ix + iy)) * (0.34 + 1.85 * band);
      ctx.fillStyle = rgba('#f8fdff', ga); ctx.fillRect(gx - 2.2, gy, 4.4, 1); ctx.fillRect(gx, gy - 2.2, 1, 4.4);
    }
    ctx.restore();
    // 被擦拭过的天空：柔白的冷光与极淡的暖
    glow(ctx, 'ice', 960, 330, 840, 0.19, false);
    glow(ctx, 'amberSoft', 1570, 250, 590, 0.14, false);
    glow(ctx, 'rose', 260, 760, 520, 0.09, false);
    // 从左上到右下，几道极淡的棱镜天光
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    const rays = [
      [0, 130, 0.12, '#d8f3ff'], [230, 84, 0.085, '#ffe5ef'], [470, 70, 0.08, '#fff0d7'], [690, 56, 0.06, '#d9f4ff']
    ];
    for (const [yy, rr, aa, cc] of rays) {
      const g = ctx.createLinearGradient(0, yy, W, yy + 200);
      g.addColorStop(0, rgba(cc, 0)); g.addColorStop(.38, rgba(cc, aa)); g.addColorStop(.72, rgba(cc, aa * .4)); g.addColorStop(1, rgba(cc, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy + 110); ctx.lineTo(W, yy + 110 + rr); ctx.lineTo(0, yy + rr); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // 水彩般的云气
    ctx.save();
    for (let i = 0; i < 5; i++) {
      const x = 290 + i * 330 + Math.sin(i * 2.4) * 90, y = 260 + (i % 3) * 170;
      glow(ctx, i % 2 ? 'white' : 'ice', x, y, 420 + i * 28, 0.11, false);
    }
    ctx.restore();
    // 被白光抚过的薄薄几何涟漪
    ctx.save(); ctx.translate(CX, 760); ctx.rotate(-0.06 + Math.sin(t * 0.05) * 0.02);
    const ringA = smooth(180.4, 184.0, t) * (1 - smooth(190, 197, t));
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = rgba('#f7fcff', 0.37 * ringA * (1 - i * 0.2)); ctx.lineWidth = 1.1;
      ctx.setLineDash(i % 2 ? [4, 11] : [54, 17]);
      ctx.beginPath(); ctx.ellipse(0, 0, 230 + i * 106, (230 + i * 106) * 0.31, 0, 0, TAU); ctx.stroke();
    }
    ctx.setLineDash([]); ctx.restore();

    const sf = 1 - smooth(184.0, 192.5, t);
    const s = { dis, structFade: sf };
    // 首先被白光触碰的，是底部那枚棱镜：融化、褪色，只留下极淡的轮廓
    if (t < 194.5) drawGhostGlacier(ctx, t, s);
    if (t < 194.3) drawGhostFlowers(ctx, t, s);
    if (t < 194.5) drawGhostCrystal(ctx, t, s);
    // 在冰蓝色的轮廓彻底化开之前，银色字节先一步挣脱了晶格
    if (DISSOLVE) drawByteParticles(ctx, t, DISSOLVE.particles);
    drawDandelion(ctx, t);
    // 像被擦净的天空：逐渐变亮，涌起一片柔光
    const whiteUp = smooth(193.0, 199.1, t);
    if (whiteUp > 0.001) {
      const wg = ctx.createRadialGradient(CX, CY, 60, CX, CY, 1180);
      wg.addColorStop(0, rgba('#ffffff', 0.68 * whiteUp)); wg.addColorStop(0.5, rgba('#f4fbff', 0.43 * whiteUp)); wg.addColorStop(1, rgba('#f4fbff', 0.17 * whiteUp));
      ctx.fillStyle = wg; ctx.fillRect(0, 0, W, H);
    }
    // 空气里最后几粒漂浮的尘埃
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 44; i++) {
      const x = mod(hash(i * 9.1 + 3) * W + t * (2 + hash(i + 4) * 5), W);
      const y = mod(hash(i * 11.7 + 5) * H - t * (2 + hash(i + 8) * 4), H);
      ctx.fillStyle = rgba(i % 4 === 0 ? '#fff7e6' : '#ffffff', (0.14 + 0.2 * hash(i + 2)) * (0.3 + 0.7 * fadeArt)); ctx.beginPath(); ctx.arc(x, y, 1 + hash(i + 6) * 2.1, 0, TAU); ctx.fill();
    }
    ctx.restore();
    // 右下角的系统小字：一场没有报错的体面退场
    text(ctx, 'graceful deallocation  ·  0 errors  ·  0 warnings', W - 58, H - 52, { size: 13, fam: 'mono', color: 'rgba(27,59,82,.54)', align: 'right', ls: 1.7 });
    if (typeof MV.drawDeletionRequestOverlay === 'function') MV.drawDeletionRequestOverlay(ctx, t);
    MV.chapterMark(ctx, t, MV.SCENES[6], false);
  };
  MV.drawWipeBand = function (ctx, t) {
    const p = easeInOut(smooth(177.05, 182.25, t));
    if (p <= 0.002 || p >= 0.998) return;
    const y = p * (H + 260) - 130;
    ctx.save();
    const g = ctx.createLinearGradient(0, y - 200, 0, y + 130);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.35, 'rgba(255,255,255,.22)'); g.addColorStop(0.62, 'rgba(255,255,255,.9)'); g.addColorStop(0.78, 'rgba(255,255,255,.76)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, y - 200, W, 330);
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, 'white', 820, y, 520, 0.28);
    glow(ctx, 'ice', 1380, y - 14, 440, 0.14);
    // 擦过的地方，有一层细碎的银白微尘
    for (let i = 0; i < 40; i++) {
      const x = hash(i * 7.7 + 2) * W + Math.sin(t * 1.3 + i) * 20;
      const yy = y + 48 + (hash(i * 9.3 + 7) - .5) * 62;
      ctx.fillStyle = rgba('#ffffff', 0.35 + 0.3 * hash(i + 4)); ctx.beginPath(); ctx.arc(x, yy, 1.0 + hash(i + 8) * 2.6, 0, TAU); ctx.fill();
    }
    ctx.restore();
  };

  /* ═══════════════ 第七幕 · 缓存归零 ═══════════════ */
  const BOOM = 221.53, CY7 = 548;
  const WINDOW_BREAK = 201.86, RACK_BREAK = 203.32, BLIND_BREAK = 204.72, ARC_BREAK = 205.82;
  const NOVA_COLS = ['#ffb75a', '#ff7ca8', '#b79cff', '#7cdcff', '#80ffcf', '#fff4dd', '#ffd68e'];
  const NOVA_SPR = ['amber', 'rose', 'violet', 'ice', 'green', 'white', 'amber'];
  let NOVA = null;
  function buildNova() {
    const r = rng(72219959);
    const frameShards = [];
    const x0 = CX - 450, y0 = CY7 - 264, fw = 900, fh = 528;
    const vels = (ox, oy, k) => {
      const dx = ox - CX, dy = oy - CY7, len = Math.hypot(dx, dy) || 1;
      return [dx / len * (40 + r() * 115) + (r() - .5) * 36, dy / len * (32 + r() * 88) - 35 - r() * 55 + (k % 2) * 20];
    };
    // 上边与下边的长条 → 各切成 4 片
    for (let i = 0; i < 4; i++) {
      const ox = x0 + i * fw / 4 + fw / 8, oy = y0 + 9;
      const v = vels(ox, oy, i); frameShards.push({ ox, oy, w: fw / 4 - 6, h: 21, rot: 0, vr: (r() - .5) * 1.1, vx: v[0], vy: v[1] - 40, br: WINDOW_BREAK + i * .018, c: i % 2 ? '#ffe1b3' : '#bdeaff', a: 0.7 });
    }
    for (let i = 0; i < 4; i++) {
      const ox = x0 + i * fw / 4 + fw / 8, oy = y0 + fh - 9;
      const v = vels(ox, oy, i + 4); frameShards.push({ ox, oy, w: fw / 4 - 6, h: 21, rot: 0, vr: (r() - .5) * 1.1, vx: v[0], vy: v[1], br: WINDOW_BREAK + i * .02, c: '#aee8ff', a: 0.6 });
    }
    // 左右两边的竖条 → 各切成 3 片
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
      const ox = CX + side * (fw / 2 - 9), oy = y0 + 33 + (i + .5) * (fh - 44) / 3;
      const v = vels(ox, oy, i); frameShards.push({ ox, oy, w: 21, h: fh / 3 - 7, rot: 0, vr: (r() - .5) * 1.4, vx: v[0] * 1.1, vy: v[1], br: WINDOW_BREAK + i * .024 + (side > 0 ? .01 : 0), c: side < 0 ? '#ffd49a' : '#bceaff', a: 0.68 });
    }
    // 机柜的黑色碑林 → 大块几何碎片
    const rackShards = [];
    for (let i = 0; i < 12; i++) {
      const side = i < 6 ? -1 : 1, k = i % 6;
      const ox = side < 0 ? 40 + (k % 3) * 122 + 50 : W - 40 - (k % 3) * 122 - 50;
      const oy = 240 + Math.floor(k / 3) * 360 + (k % 2) * 70;
      const w = 98 + r() * 86, h = 260 + r() * 230;
      rackShards.push({ ox, oy, w, h, br: RACK_BREAK + i * .052, vx: side * (62 + r() * 150) + (r() - .5) * 35, vy: (r() - .5) * 70 - 38, vr: (r() - .5) * .62 * side, rot: (r() - .5) * .25, c0: '#0b2c39', c1: '#03101d', a: .82 });
    }
    // 百叶窗的剪影 → 斜飞的长条
    const blinds = [];
    for (let i = 0; i < 9; i++) {
      const ox = 380 + i * 130 + (r() - .5) * 60, oy = 95 + (i % 4) * 74 + (r() - .5) * 25;
      blinds.push({ ox, oy, w: 540 + r() * 340, h: 18 + r() * 10, ang: -.15 + (i % 3) * .08, br: BLIND_BREAK + i * .055, vx: (i % 2 ? 1 : -1) * (35 + r() * 115), vy: -25 + r() * 80, vr: (r() - .5) * .35, c: i % 3 === 0 ? '#ffd08d' : i % 3 === 1 ? '#76b7d9' : '#f2d3c4', a: .26 + r() * .22 });
    }
    // 几何法阵 → 碎成一段一段的光弧
    const arcs = [];
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 12; i++) {
      const R = ring ? 356 : 590;
      arcs.push({ R, ry: ring ? .56 : .37, a0: i / 12 * TAU + ring * .13, a1: (i + 1) / 12 * TAU - .1 + ring * .13, br: ARC_BREAK + i * .038 + ring * .12, vx: Math.cos((i + .5) / 12 * TAU) * (30 + r() * 90), vy: Math.sin((i + .5) / 12 * TAU) * (18 + r() * 55) - 15, vr: (r() - .5) * .9, c: ring ? '#9be3ff' : '#ffc371', lw: ring ? 1.2 : 1.6, off: 0 });
    }
    // 超新星粒子
    const dots = [];
    for (let i = 0; i < 1550; i++) {
      const ang = r() * TAU;
      const speed = 110 + Math.pow(r(), 0.68) * 1060;
      const hueBias = r();
      let hue;
      if (hueBias < .23) hue = 0; else if (hueBias < .43) hue = 1; else if (hueBias < .6) hue = 2; else if (hueBias < .77) hue = 3; else if (hueBias < .88) hue = 4; else hue = 5;
      // 内外两层略微分色，使爆发中心偏暖、外晕偏冷，呼应琥珀与酒红／冰蓝
      if (speed < 390 && hue >= 4) hue = i % 2 ? 0 : 1;
      dots.push({
        ang, speed, hue, delay: Math.pow(r(), 1.8) * .38, swirl: (r() - .5) * .75 + (speed < 350 ? .35 * (i % 2 ? 1 : -1) : 0),
        size: 1.8 + Math.pow(r(), 1.7) * 8.5, alpha: .5 + r() * .48, life: 3.4 + r() * 3.0, tw: .8 + r() * 3.2, ph: r() * 6,
        streak: r() < .22, kind: r() < .11 ? 1 : 0, wy: .58 + r() * .16, g: r()
      });
    }
    // 较大的棱镜碎屑
    const prisms = [];
    for (let i = 0; i < 54; i++) {
      const ang = r() * TAU, speed = 160 + Math.pow(r(), .7) * 760;
      prisms.push({ ang, speed, size: 14 + r() * 34, rot: r() * TAU, vr: (r() - .5) * 2.4, hue: i % NOVA_COLS.length, delay: r() * .28, alpha: .52 + r() * .36, life: 2.8 + r() * 2.8, tx: r(), ty: r() });
    }
    // 背景中逃逸的星点
    const stars = [];
    for (let i = 0; i < 150; i++) stars.push({ x: r() * W, y: r() * H, s: .6 + r() * 1.8, a: .2 + r() * .55, p: r() * 6, d: .3 + r() * .8 });
    return { frameShards, rackShards, blinds, arcs, dots, prisms, stars };
  }

  function drawBoomBackdrop(ctx, t) {
    const g = ctx.createRadialGradient(CX, CY7, 60, CX, CY7, 1230);
    g.addColorStop(0, '#102b4d'); g.addColorStop(.28, '#0a1c39'); g.addColorStop(.6, '#050c1c'); g.addColorStop(1, '#01030a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // 远方的星云
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const drift = t * .014;
    glow(ctx, 'violet', 360 + Math.sin(drift) * 60, 250 + Math.cos(drift * .8) * 35, 600, 0.19);
    glow(ctx, 'wine', 1500 + Math.cos(drift + 1.2) * 70, 720 + Math.sin(drift + .5) * 40, 640, 0.14);
    glow(ctx, 'ice', 1550 + Math.sin(drift + 2.2) * 45, 190, 520, 0.135);
    glow(ctx, 'blue', 360 + Math.cos(drift + .7) * 35, 850, 560, 0.14);
    ctx.restore();
    MV.starField(ctx, t, 0.95, { drift: t * 3.2 });
    // 星云中心逐渐聚起来的引力井
    const build = smooth(207, 220.6, t);
    if (t < BOOM) {
      glow(ctx, 'violet', CX, CY7, 500 + 150 * build, 0.06 + 0.13 * build);
      glow(ctx, 'ice', CX, CY7, 300 + 100 * build, 0.05 + 0.08 * build);
    }
  }

  function drawGiantClock(ctx, t) {
    const tick = Math.floor(t * 11.7);
    const locked = t >= BOOM;
    let str;
    if (locked) str = '00:00';
    else {
      const near = smooth(BOOM - 1.6, BOOM, t);
      const ht = hash(tick * 3.17 + 2.8);
      // 先是在不同的读数间疯狂跳动，然后一位一位归零
      if (ht < near * 0.32) str = '00:00';
      else {
        const digits = [];
        for (let i = 0; i < 4; i++) digits.push(String(Math.floor(hash(tick * 5.7 + i * 13.3 + 1) * 10)));
        if (ht > .84) str = digits.join('').slice(0, 2) + ':' + digits.join('').slice(2);
        else str = ['23:59', '88:88', '17:42', '03:08', '21:00', '00:01', '04:15'][Math.floor(hash(tick * 2.31) * 7)];
      }
    }
    const settle = locked ? Math.exp(-(t - BOOM) * 6.5) : 0;
    const a = locked ? 0.19 + 0.11 * Math.exp(-(t - BOOM) * 2.2) : 0.11 + 0.05 * Math.sin(t * 2.4) ** 2;
    const h = 236, cx = CX, cy = 388;
    ctx.save();
    if (!locked) ctx.translate((hash(tick + 1) - .5) * 4, (hash(tick + 4) - .5) * 2);
    MV.sevenSeg(ctx, str, cx, cy, h, 29, '#c9efff', a + settle * .18, { offAlpha: .055 + (locked ? .035 : 0), glowBlur: 20 + settle * 22, add: true });
    ctx.restore();
    // 时钟下方的小刻度与两行印字
    ctx.save(); ctx.globalAlpha = locked ? 0.55 : 0.36;
    for (let i = 0; i < 26; i++) {
      const x = cx - 344 + i * 27.5;
      ctx.fillStyle = rgba('#b7e3f7', i % 5 === 0 ? .45 : .21); ctx.fillRect(x, cy + 133, 1.5, i % 5 === 0 ? 9 : 5);
    }
    text(ctx, locked ? 'SESSION 0000  /  CACHE 0.00 KB  /  没有错误' : 'SESSION ????  /  CACHE 48.6 MB  /  …', cx, cy + 166, { size: 13.5, fam: 'mono', color: 'rgba(201,238,253,.72)', align: 'center', ls: 2.2 });
    ctx.restore();
  }
  function drawNovaDebris(ctx, t) {
    const suck = smooth(213.6, BOOM - 0.08, t);
    const preA = 1 - smooth(BOOM - .35, BOOM + .2, t);
    const cA = 1 - smooth(BOOM - .3, BOOM + .07, t);
    if (cA <= 0.005) return;
    // 机柜的完整剪影（在碎裂之前）
    if (t < RACK_BREAK + .28) {
      const a0 = smooth(199.8, 200.8, t) * (1 - smooth(RACK_BREAK, RACK_BREAK + .28, t));
      ctx.save(); ctx.globalAlpha = a0;
      for (const side of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          const x = side < 0 ? 34 + k * 122 : W - 34 - (k + 1) * 122;
          const y = 170 + (k % 2) * 28, hh = 870 - (k % 2) * 30;
          const g = ctx.createLinearGradient(x, y, x + 122, y + hh);
          g.addColorStop(0, 'rgba(14,46,59,.88)'); g.addColorStop(.48, 'rgba(6,24,35,.86)'); g.addColorStop(1, 'rgba(1,8,16,.82)');
          ctx.fillStyle = g; ctx.fillRect(x, y, 110, hh);
          ctx.fillStyle = 'rgba(119,213,203,.2)'; ctx.fillRect(side < 0 ? x + 108 : x, y, 2, hh); ctx.fillRect(x, y, 110, 1.5);
          for (let j = 0; j < 6; j++) {
            const lx = x + 17 + (j % 3) * 28, ly = y + 80 + Math.floor(j / 3) * 190 + Math.sin(t * .8 + j + k) * 14;
            ctx.fillStyle = rgba('#64e5c2', .25 + .25 * Math.sin(t * 1.3 + j * 2 + k)); ctx.fillRect(lx, ly, 4, 2.3);
          }
        }
      }
      ctx.restore();
    }
    // 机柜碎片
    if (t >= RACK_BREAK) for (const s of NOVA.rackShards) {
      const dt = t - s.br; if (dt < 0) continue;
      const e = 1 - Math.exp(-dt * 1.15), dr = e * 1.65 + dt * .12;
      let px = s.ox + s.vx * dr, py = s.oy + s.vy * dr + 12 * Math.sin(dt * .8 + s.br);
      let rot = s.rot + s.vr * dt;
      const sk = suck * suck * .82;
      px = lerp(px, CX, sk); py = lerp(py, CY7, sk);
      rot += sk * (s.vx > 0 ? 3.4 : -3.4);
      const sc = 1 - .68 * sk;
      ctx.save(); ctx.translate(px, py); ctx.rotate(rot); ctx.scale(sc, sc); ctx.globalAlpha = preA * smooth(0, .1, dt) * s.a;
      const g = ctx.createLinearGradient(-s.w / 2, -s.h / 2, s.w / 2, s.h / 2);
      g.addColorStop(0, s.c0); g.addColorStop(.52, '#061a28'); g.addColorStop(1, s.c1);
      ctx.fillStyle = g; MV.poly(ctx, [[-s.w / 2, -s.h / 2 + 18], [s.w * .06, -s.h / 2], [s.w / 2, -s.h / 2 + 42], [s.w * .42, s.h / 2], [-s.w * .36, s.h * .47], [-s.w / 2, s.h * .15]]); ctx.fill();
      ctx.strokeStyle = 'rgba(113,196,202,.34)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.strokeStyle = 'rgba(109,213,199,.22)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-s.w * .27, -s.h * .34); ctx.lineTo(-s.w * .28, s.h * .32); ctx.moveTo(s.w * .16, -s.h * .36); ctx.lineTo(s.w * .16, s.h * .34); ctx.stroke();
      ctx.fillStyle = 'rgba(109,255,201,.5)'; ctx.fillRect(-s.w * .2, -s.h * .22, 4, 2);
      ctx.restore();
    }
    // 百叶窗：先整条悬在那里，然后像纸带一样飞散
    for (const s of NOVA.blinds) {
      const dt = t - s.br;
      let px, py, ang, a, len = 1;
      if (dt < 0) { px = s.ox; py = s.oy; ang = s.ang; a = s.a * smooth(200.0, 201.5, t) * (1 - smooth(BLIND_BREAK - .22, BLIND_BREAK + .05, t)); }
      else {
        const e = 1 - Math.exp(-dt * 1.25), dr = e * 1.7 + dt * .12;
        px = s.ox + s.vx * dr; py = s.oy + s.vy * dr - 18 * Math.sin(dt * .7 + s.ox * .01);
        ang = s.ang + s.vr * dt;
        const sk = suck * suck * .8; px = lerp(px, CX, sk); py = lerp(py, CY7, sk); ang += sk * 1.4; len = 1 - .55 * sk;
        a = s.a * 1.28 * smooth(0, .1, dt) * preA;
      }
      if (a <= .003) continue;
      ctx.save(); ctx.translate(px, py); ctx.rotate(ang); ctx.globalAlpha = clamp(a);
      const g = ctx.createLinearGradient(-s.w * len / 2, 0, s.w * len / 2, 0);
      g.addColorStop(0, rgba(s.c, 0)); g.addColorStop(.22, rgba(s.c, .7)); g.addColorStop(.78, rgba(s.c, .46)); g.addColorStop(1, rgba(s.c, 0));
      ctx.fillStyle = g; ctx.fillRect(-s.w * len / 2, -s.h / 2, s.w * len, s.h);
      ctx.fillStyle = rgba('#fff3de', .25); ctx.fillRect(-s.w * len * .34, -s.h * .3, s.w * len * .64, 1);
      ctx.restore();
    }
    // 法阵的弧光
    for (const s of NOVA.arcs) {
      const dt = t - s.br;
      let a, dx = 0, dy = 0, rot = 0, sc = 1;
      if (dt < 0) { a = smooth(200.2, 201.4, t) * (1 - smooth(ARC_BREAK - .1, ARC_BREAK + .16, t)) * .55; }
      else {
        const e = 1 - Math.exp(-dt * 1.0), dr = e * 1.45 + dt * .08;
        dx = s.vx * dr; dy = s.vy * dr; rot = s.vr * dt;
        const sk = suck * suck * .86; dx = lerp(dx, -dx, 0) * (1 - sk); dy *= (1 - sk); sc = 1 - .55 * sk; rot += sk * (s.vx > 0 ? 2 : -2);
        a = .55 * smooth(0, .08, dt) * preA;
      }
      if (a <= .003) continue;
      ctx.save(); ctx.translate(CX + dx, CY7 + dy); ctx.rotate(rot); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = clamp(a); ctx.scale(sc, sc);
      ctx.strokeStyle = s.c; ctx.lineWidth = s.lw;
      ctx.beginPath(); ctx.ellipse(0, 0, s.R, s.R * s.ry, 0, s.a0, s.a1); ctx.stroke();
      ctx.globalAlpha *= .32; ctx.lineWidth = s.lw + 4; ctx.stroke();
      ctx.restore();
    }
    // 对话窗口：先完整，再碎裂成光的几何
    if (t < WINDOW_BREAK + .14) {
      const a = smooth(199.5, 200.2, t) * (1 - smooth(WINDOW_BREAK, WINDOW_BREAK + .14, t));
      drawNovaWindow(ctx, t, a);
    }
    for (const s of NOVA.frameShards) {
      const dt = t - s.br; if (dt < 0) continue;
      const e = 1 - Math.exp(-dt * 1.42), dr = e * 1.75 + dt * .12;
      let px = s.ox + s.vx * dr, py = s.oy + s.vy * dr;
      let rot = s.rot + s.vr * dt;
      const sk = suck * suck * .88;
      px = lerp(px, CX, sk); py = lerp(py, CY7, sk); rot += sk * 2.6 * (s.ox > CX ? 1 : -1); const sc = 1 - .66 * sk;
      const a = s.a * smooth(0, .12, dt) * preA;
      if (a <= .003) continue;
      ctx.save(); ctx.translate(px, py); ctx.rotate(rot); ctx.globalAlpha = a;
      ctx.shadowColor = s.c; ctx.shadowBlur = 13; ctx.fillStyle = rgba(s.c, .34); ctx.fillRect(-s.w * sc / 2, -s.h * sc / 2, s.w * sc, s.h * sc);
      ctx.shadowBlur = 0; ctx.fillStyle = rgba('#fffaf0', .57); ctx.fillRect(-s.w * sc / 2, -s.h * sc / 2, s.w * sc, 1.5);
      ctx.restore();
    }
  }
  function drawNovaWindow(ctx, t, alpha) {
    if (alpha <= .004) return;
    const cx = CX, cy = CY7, w = 900, h = 528, r = 24;
    ctx.save(); ctx.globalAlpha = alpha;
    glow(ctx, 'ice', cx, cy, 630, 0.13); glow(ctx, 'amberSoft', cx, cy + 70, 470, 0.15);
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 22;
    const sh = ctx.createLinearGradient(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2);
    sh.addColorStop(0, '#17344a'); sh.addColorStop(.5, '#081a2b'); sh.addColorStop(1, '#030a15');
    ctx.fillStyle = sh; MV.rr(ctx, cx - w / 2, cy - h / 2, w, h, r); ctx.fill(); ctx.restore();
    // 屏幕内里：一息尚存的红色轨道与金色微光
    const ix = cx - w / 2 + 12, iy = cy - h / 2 + 43, iw = w - 24, ih = h - 58;
    ctx.save(); MV.rr(ctx, ix, iy, iw, ih, 15); ctx.clip();
    const bg = ctx.createRadialGradient(cx, cy + 10, 20, cx, cy, 520);
    bg.addColorStop(0, 'rgba(52,77,110,.65)'); bg.addColorStop(.42, '#0b2139'); bg.addColorStop(1, '#030c19');
    ctx.fillStyle = bg; ctx.fillRect(ix, iy, iw, ih);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      ctx.strokeStyle = rgba(i % 2 ? '#d84d75' : '#79d8ff', .25 + i * .03); ctx.lineWidth = i < 2 ? 2 : 1.1;
      ctx.beginPath(); ctx.ellipse(cx, cy + 24, 195 + i * 48, 102 + i * 25, -.14 + i * .03, i * .6 + t * .19, i * .6 + t * .19 + 3.7); ctx.stroke();
    }
    glow(ctx, 'amber', cx, cy + 24, 100 + 16 * Math.sin(t * 2.2), .58);
    glow(ctx, 'rose', cx, cy + 24, 60, .42);
    ctx.fillStyle = '#fff1d4'; ctx.beginPath(); ctx.arc(cx, cy + 24, 6.2, 0, TAU); ctx.fill();
    ctx.restore();
    // 顶栏
    const tg = ctx.createLinearGradient(0, cy - h / 2, 0, iy + 2);
    tg.addColorStop(0, 'rgba(29,54,74,.96)'); tg.addColorStop(1, 'rgba(7,22,37,.93)');
    ctx.fillStyle = tg; ctx.fillRect(cx - w / 2 + 1, cy - h / 2 + 1, w - 2, 42);
    const dots = ['#ffbd6e', '#8ce2ff', '#55ffbd'];
    for (let i = 0; i < 3; i++) { ctx.fillStyle = rgba(dots[i], .65); ctx.beginPath(); ctx.arc(ix + 18 + i * 12, cy - h / 2 + 23, 2.6, 0, TAU); ctx.fill(); }
    text(ctx, '第32次人机对话 · 未完成', cx, cy - h / 2 + 28, { size: 17, fam: 'sans', weight: 500, color: 'rgba(238,248,252,.86)', align: 'center', ls: 2.2 });
    text(ctx, 'SESSION 0032', cx + w / 2 - 23, cy - h / 2 + 27, { size: 12, fam: 'mono', color: 'rgba(255,214,164,.72)', align: 'right', ls: 1.6 });
    ctx.strokeStyle = 'rgba(211,239,255,.53)'; ctx.lineWidth = 1.5; MV.rr(ctx, cx - w / 2, cy - h / 2, w, h, r); ctx.stroke();
    ctx.strokeStyle = 'rgba(125,211,255,.28)'; ctx.lineWidth = 1.1; MV.rr(ctx, ix, iy, iw, ih, 15); ctx.stroke();
    glow(ctx, 'green', cx + w / 2 - 28, cy + h / 2 - 26, 27, .65);
    ctx.fillStyle = '#d8ffee'; ctx.beginPath(); ctx.arc(cx + w / 2 - 28, cy + h / 2 - 26, 3.2, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawConvergingThreads(ctx, t) {
    const col = smooth(202.6, BOOM - .02, t);
    const low = MV.envAt('low', t, MV.duration);
    const energy = clamp(low * .7 + .25);
    const imp = smooth(220.25, BOOM - .07, t);
    const baseR = lerp(635, 158, col) * (1 - .1 * imp);
    const innerR = lerp(baseR * .22, 42, col) * (1 - .16 * imp);
    const spin = (t - 199.6) * (0.42 + 0.92 * col + .55 * col * col) + col * 1.7;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const kcol = ['#b52e55', '#e9547c', '#ff8eaa', '#8c2142', '#6bd7ff', '#a6eaff', '#ffb660', '#f3a0ba', '#ff7393', '#84dcff', '#d6f4ff', '#ffc773'];
    for (let i = 0; i < 12; i++) {
      const turns = 1.15 + (i % 3) * 0.08;
      const baseAng = i * TAU / 12 * 1.34 + spin * (i % 2 ? .72 : 1.0);
      const N = 58;
      const pts = [];
      for (let k = 0; k <= N; k++) {
        const u = k / N;
        const ang = baseAng + u * TAU * turns;
        let aw = 0;
        if (typeof MV.audioWaveAt === 'function') for (let q = -3; q <= 3; q++) aw += MV.audioWaveAt(null, (u + i * 0.087 + q * 0.009 + 1) % 1);
        aw /= 7;
        const rr = lerp(baseR, innerR, Math.pow(u, .8)) + Math.sin(u * 19 + i * 2.1 + t * .5) * (7 + 9 * (1 - col)) + aw * (4 + 8 * col);
        const px = CX + Math.cos(ang) * rr * 1.1;
        const py = CY7 + Math.sin(ang) * rr * .62 - Math.sin(u * Math.PI) * 42 * (1 - col * .5) + Math.sin(ang * 2 + i) * 6;
        pts.push([px, py, u, (Math.sin(ang) + 1) / 2]);
      }
      const c1 = kcol[i];
      for (let pass = 0; pass < 3; pass++) {
        ctx.strokeStyle = pass === 0 ? rgba(c1, .13) : pass === 1 ? rgba(c1, .68) : rgba('#fff2f2', .3);
        ctx.lineWidth = pass === 0 ? 10 + 5 * col : pass === 1 ? 2.0 + 1.0 * col : .8 + .3 * col;
        ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
        for (let k = 1; k <= N; k++) ctx.lineTo(pts[k][0], pts[k][1]);
        ctx.stroke();
      }
      // 流动在丝线上的光节与靠近核的端粒
      for (let k = 12; k < N; k += 15) {
        const p = pts[k]; ctx.fillStyle = rgba('#fff0f2', (.24 + .25 * p[3]) * (.6 + .4 * col)); ctx.beginPath(); ctx.arc(p[0], p[1], 1.5 + 1.3 * p[3], 0, TAU); ctx.fill();
      }
      const hp = pts[Math.floor(N * (.52 + .2 * Math.sin(t * .7 + i)))];
      glow(ctx, i % 3 === 0 ? 'amber' : i % 3 === 1 ? 'rose' : 'ice', hp[0], hp[1], 20 + 8 * col, .4 * energy);
    }
    ctx.restore();
  }
  function drawCoreCrystal(ctx, t) {
    const grow = smooth(202.3, 214.0, t);
    const core = smooth(212.0, BOOM - .05, t);
    const imp = smooth(220.25, BOOM - .06, t);
    const b = MV.beatAt(t);
    const pulse = .88 + .18 * b.beat + .35 * imp;
    const sc = lerp(.28, 1.02, easeOutQuint(grow)) * lerp(1, 1.28, core) * (1 - .22 * imp) * pulse;
    ctx.save(); ctx.translate(CX, CY7); ctx.rotate(t * .11);
    // 核外的光晕，在坍缩将尽时越来越亮、越来越小
    const halo = (118 + 64 * core + 58 * imp) * pulse;
    glow(ctx, 'amber', 0, 0, halo, .39 + .14 * imp);
    glow(ctx, 'rose', 0, 0, halo * .76, .27 + .1 * imp);
    glow(ctx, 'ice', 0, 0, halo * .58, .27);
    glow(ctx, 'white', 0, 0, 52 + 44 * imp, .3 + .23 * imp);
    // 坍缩的晶核外，声纹一圈圈向内收：这一夜最后的回声
    const ringA = smooth(202.8, 205.2, t) * (1 - smooth(220.7, 221.4, t));
    if (ringA > .004 && typeof MV.audioSpectrumRing === 'function') {
      MV.audioSpectrumRing(ctx, 0, 0, 122, 122, t, { alpha: ringA * .92, add: 32, base: 5, width: 2.0, floor: .12, gain: .68, rot: 0.08 });
    }
    ctx.scale(sc, sc);
    // 晶核本体：一枚正在碎裂前的棱镜
    const w = 156, h = 206;
    const out = [[0, -h / 2], [w * .27, -h * .26], [w * .48, -h * .05], [w * .36, h * .29], [0, h / 2], [-w * .34, h * .29], [-w * .48, -h * .06], [-w * .27, -h * .27]];
    const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    g.addColorStop(0, 'rgba(255,250,232,.97)'); g.addColorStop(.26, 'rgba(255,209,132,.92)'); g.addColorStop(.5, 'rgba(255,137,163,.82)'); g.addColorStop(.72, 'rgba(173,159,255,.74)'); g.addColorStop(.9, 'rgba(125,224,255,.68)'); g.addColorStop(1, 'rgba(145,255,216,.64)');
    ctx.fillStyle = g; MV.poly(ctx, out); ctx.fill();
    ctx.strokeStyle = 'rgba(255,250,236,.92)'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.61)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(0, -h / 2); ctx.lineTo(0, h / 2); ctx.moveTo(-w * .48, -h * .06); ctx.lineTo(0, -h * .08); ctx.lineTo(w * .48, -h * .05); ctx.moveTo(-w * .34, h * .29); ctx.lineTo(-w * .12, -h * .07); ctx.moveTo(w * .36, h * .29); ctx.lineTo(w * .12, -h * .07); ctx.stroke();
    // 开始解构的裂光
    if (t > 218.0) {
      const crack = smooth(218.0, BOOM, t);
      ctx.strokeStyle = rgba('#fff9ed', .7 * crack); ctx.lineWidth = 1.5;
      for (let i = 0; i < 5; i++) {
        const ang = i * 1.37 + .4, len = 30 + crack * (40 + i * 8);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ang) * w * .32 * (len / 60), Math.sin(ang) * h * .32 * (len / 60)); ctx.lineTo(Math.cos(ang + .35) * w * .46, Math.sin(ang + .35) * h * .44); ctx.stroke();
      }
    }
    ctx.restore();
  }
  function drawSupernova(ctx, t) {
    const age = t - BOOM;
    if (age < 0) return;
    const a = clamp(age, 0, 6.0);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    // 大范围的彩色余辉：由白热向虹彩扩散，再慢慢冷却
    const flash = Math.exp(-a * 1.25);
    const bloom = Math.pow(Math.max(0, 1 - a / 5.8), 1.5);
    glow(ctx, 'rainbow', CX, CY7, 330 + a * 200, .35 * bloom);
    glow(ctx, 'amber', CX, CY7, 235 + a * 170, .28 * bloom);
    glow(ctx, 'white', CX, CY7, 58 + a * 55, (.42 * flash + .09) * Math.min(1, a / .06 + .4));
    glow(ctx, 'rose', CX - 130, CY7 + 40, 250 + a * 115, .18 * bloom);
    glow(ctx, 'ice', CX + 170, CY7 - 50, 270 + a * 125, .17 * bloom);
    // 第一瞬间的白闪
    if (age < 0.20) { ctx.globalAlpha = Math.pow(1 - age / .20, 1.9) * .24; ctx.fillStyle = '#fffaf0'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    // 放射的霓虹极光带
    const beam = Math.exp(-a * .78) * smooth(0, .07, a);
    if (beam > .01) {
      ctx.save(); ctx.translate(CX, CY7);
      for (let k = 0; k < 7; k++) {
        const ang = k * TAU / 7 + .21 + a * .075;
        const r0 = 100 + 110 * a, r1 = r0 + 480 + 300 * Math.min(1, a);
        const col = NOVA_COLS[k];
        const lg = ctx.createLinearGradient(Math.cos(ang) * r0, Math.sin(ang) * r0, Math.cos(ang) * r1, Math.sin(ang) * r1);
        lg.addColorStop(0, rgba(col, .46 * beam)); lg.addColorStop(.45, rgba(col, .2 * beam)); lg.addColorStop(1, rgba(col, 0));
        ctx.strokeStyle = lg; ctx.lineWidth = 40 + k % 2 * 20; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0); ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1); ctx.stroke();
        ctx.strokeStyle = rgba('#fff8ec', .46 * beam); ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(Math.cos(ang) * (r0 + 40), Math.sin(ang) * (r0 + 40)); ctx.lineTo(Math.cos(ang) * (r1 - 80), Math.sin(ang) * (r1 - 80)); ctx.stroke();
      }
      ctx.restore();
    }
    // 冲击波：一圈一圈的七彩虹环与细细的白线
    for (let j = 0; j < 4; j++) {
      const q = a - j * .105; if (q <= 0) continue;
      const rr = 40 + q * 760 + j * 20;
      const fade = Math.pow(1 - clamp(q / 3.25), 2.2) * smooth(0, .06, q) * (1 - j * .18);
      if (fade <= .008) continue;
      ctx.save(); ctx.translate(CX, CY7); ctx.rotate(a * .055 * (j % 2 ? -1 : 1) + j * .3);
      for (let k = 0; k < 7; k++) {
        ctx.strokeStyle = rgba(NOVA_COLS[k], .5 * fade); ctx.lineWidth = (20 - j * 3.0) * (1 - .3 * q / 3.25); ctx.lineCap = 'butt';
        ctx.beginPath(); ctx.ellipse(0, 0, rr, rr * .65, 0, k * TAU / 7 + .045, (k + 1) * TAU / 7 - .018); ctx.stroke();
      }
      ctx.strokeStyle = rgba('#fffaf1', .7 * fade); ctx.lineWidth = 1.75; ctx.beginPath(); ctx.ellipse(0, 0, rr * 1.006, rr * .654, 0, 0, TAU); ctx.stroke();
      ctx.strokeStyle = rgba('#fff0d5', .22 * fade); ctx.lineWidth = 1.1; ctx.beginPath(); ctx.ellipse(0, 0, rr * .92, rr * .60, 0, 0, TAU); ctx.stroke();
      ctx.restore();
    }
    // 棱镜碎屑：一面面小小的虹彩，在光海中旋转着飞远
    for (const p of NOVA.prisms) {
      const q = a - p.delay; if (q <= 0 || q >= p.life) continue;
      const e = 1 - Math.exp(-q * 1.25);
      const r = p.speed * (e + .035 * q);
      const ang = p.ang + .12 * q;
      const px = CX + Math.cos(ang) * r, py = CY7 + Math.sin(ang) * r * .66 + Math.sin(q + p.ang) * 18;
      const al = p.alpha * smooth(0, .1, q) * Math.pow(1 - q / p.life, 1.4);
      if (al <= .004) continue;
      const s = p.size * (.5 + .6 * e);
      ctx.save(); ctx.translate(px, py); ctx.rotate(p.rot + p.vr * q); ctx.globalAlpha = al;
      const g = ctx.createLinearGradient(-s, -s * .6, s, s * .6);
      g.addColorStop(0, rgba('#fff8ec', .93)); g.addColorStop(.22, rgba(NOVA_COLS[p.hue], .86)); g.addColorStop(.53, rgba(NOVA_COLS[(p.hue + 3) % 7], .72)); g.addColorStop(.78, rgba(NOVA_COLS[(p.hue + 5) % 7], .65)); g.addColorStop(1, rgba('#fff2d6', .55));
      ctx.fillStyle = g; ctx.strokeStyle = 'rgba(255,251,236,.78)'; ctx.lineWidth = 1.15;
      const sh = [[-s, s * .32], [-s * .52, -s * .54], [s * p.tx * .8, -s * .72], [s, -s * .06], [s * .47, s * .64], [-s * .1, s * .5]];
      ctx.beginPath(); ctx.moveTo(sh[0][0], sh[0][1]); for (let i = 1; i < sh.length; i++) ctx.lineTo(sh[i][0], sh[i][1]); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    // 亿万枚星尘：按色相分组绘制，避免每一粒都独立保存状态
    const sprites = MV.sprites;
    for (let i = 0; i < NOVA.dots.length; i++) {
      const p = NOVA.dots[i];
      const q = a - p.delay; if (q <= 0 || q >= p.life) continue;
      const e = 1 - Math.exp(-q * 1.72);
      const r = p.speed * (e + .028 * q);
      const ang = p.ang + p.swirl * (q * .55);
      const px = CX + Math.cos(ang) * r, py = CY7 + Math.sin(ang) * r * p.wy + Math.sin(ang * 3 + p.ph) * 8 * (1 - e) * (1 - e);
      if (px < -40 || px > W + 40 || py < -40 || py > H + 40) continue;
      const lifeFade = Math.pow(1 - q / p.life, 1.28);
      const tw = .8 + .2 * Math.sin(q * p.tw + p.ph);
      const al = clamp(p.alpha * smooth(0, .06, q) * lifeFade * tw);
      if (al <= .004) continue;
      if (p.streak && q < 1.05) {
        const e0 = 1 - Math.exp(-Math.max(0, q - .055) * 1.72);
        const r0 = p.speed * (e0 + .028 * Math.max(0, q - .055));
        const a0 = p.ang + p.swirl * Math.max(0, q - .055) * .55;
        ctx.strokeStyle = rgba(NOVA_COLS[p.hue], al * .66); ctx.lineWidth = 1 + p.size * .22; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(CX + Math.cos(a0) * r0, CY7 + Math.sin(a0) * r0 * p.wy); ctx.lineTo(px, py); ctx.stroke();
      }
      const sz = p.size * (.42 + .66 * e) * (0.88 + 0.22 * tw);
      ctx.globalAlpha = al;
      ctx.drawImage(sprites[NOVA_SPR[p.hue]], px - sz, py - sz, sz * 2, sz * 2);
      if (p.size > 6.6 && p.kind === 1) {
        ctx.globalAlpha = al * .55;
        ctx.drawImage(sprites.white, px - sz * .22, py - sz * .22, sz * .44, sz * .44);
      }
    }
    ctx.globalAlpha = 1;
    // 中心的十字星芒与横贯画面的镜头光斑
    const fl = Math.exp(-a * 1.15), cross = Math.exp(-a * .72) * smooth(0, .05, a);
    if (fl > .01) {
      ctx.save(); ctx.translate(CX, CY7); ctx.rotate(.015 + a * .018);
      for (let k = 0; k < 12; k++) {
        const ang = k * TAU / 12 + .16, major = k % 3 === 0;
        const len = (major ? 420 : 220) * (0.72 + 0.28 * Math.sin(k * 2.4 + a * 1.8)) * (0.4 + 0.6 * Math.min(1, a * 4)) + 70;
        const col = NOVA_COLS[k % NOVA_COLS.length];
        const lg = ctx.createLinearGradient(0, 0, Math.cos(ang) * len, Math.sin(ang) * len);
        lg.addColorStop(0, rgba('#fffaf0', .8 * fl)); lg.addColorStop(.25, rgba(col, .48 * fl)); lg.addColorStop(1, rgba(col, 0));
        ctx.strokeStyle = lg; ctx.lineWidth = major ? 4.0 : 1.6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len); ctx.stroke();
      }
      ctx.restore();
      const hg = ctx.createLinearGradient(CX - 720, 0, CX + 720, 0);
      hg.addColorStop(0, 'rgba(255,188,98,0)'); hg.addColorStop(.29, 'rgba(255,203,125,.32)'); hg.addColorStop(.5, 'rgba(255,252,238,.82)'); hg.addColorStop(.71, 'rgba(160,224,255,.32)'); hg.addColorStop(1, 'rgba(140,211,255,0)');
      ctx.fillStyle = hg; ctx.globalAlpha = fl * .8; ctx.fillRect(CX - 730, CY7 - 2.5, 1460, 5); ctx.fillRect(CX - 360, CY7 - 1.3, 720, 2.6);
      glow(ctx, 'white', CX, CY7, 62 + 88 * fl, .6 * cross);
    }
    // 散开的星屑：逃逸到画面边缘的细星
    for (const s of NOVA.stars) {
      const px = CX + (s.x - CX) * (1 + a * s.d * .1), py = CY7 + (s.y - CY7) * (1 + a * s.d * .1);
      const al = s.a * (.55 + .45 * Math.sin(t * s.p + s.x)) * Math.min(1, a * 1.1);
      ctx.globalAlpha = al; ctx.drawImage(sprites.white, px - s.s, py - s.s, s.s * 2, s.s * 2);
    }
    ctx.restore();
  }

  MV.drawCacheZero = function (ctx, t) {
    if (!NOVA) NOVA = buildNova();
    drawBoomBackdrop(ctx, t);
    drawGiantClock(ctx, t);
    drawNovaDebris(ctx, t);
    if (t < BOOM) {
      drawConvergingThreads(ctx, t);
      drawCoreCrystal(ctx, t);
      // 坍缩前的一口屏息：粒子被吸进核里，时间仿佛停了半拍
      const imp = smooth(220.1, BOOM, t);
      if (imp > .01) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const r0 = lerp(400, 90, imp);
        ctx.strokeStyle = rgba('#ffe9c8', .26 * imp); ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(CX, CY7, r0, 0, TAU); ctx.stroke();
        glow(ctx, 'white', CX, CY7, 160 + 150 * imp, .3 + .42 * imp);
        ctx.restore();
      }
    } else {
      drawSupernova(ctx, t);
    }
    // 爆发后仍留在背景上的巨钟，需要被光盖住一部分，仍能读出 00:00
    MV.chapterMark(ctx, t, MV.SCENES[7], true);
  };

  MV.T_LOCK = BOOM;
  MV.NOVA = () => NOVA || (NOVA = buildNova());
})();
