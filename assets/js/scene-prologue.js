/* ═══════════════════════════════════════════════════════════════════════
   20 · 序章「创世光标」 / 第一幕「字节盛夏」
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const MV = window.MV;
  const { W, H, CX, CY, TAU, U, C } = MV;
  const { clamp, lerp, fract, mod, smooth, easeInOut, easeOut, easeOutQuint, gauss, hash, hash2, rng } = U;
  const { rgba, mixColor, mixHex, mixRGB } = C;
  const text = (...a) => MV.text(...a), spaced = (...a) => MV.spaced(...a), glow = (...a) => MV.glow(...a);
  const PULSES = [10.28, 15.28, 20.28];

  /* ── 星图：酒红与冰蓝的神经网络 ─────────────────────────── */
  let TREE = null;
  function buildTree() {
    const branches = [];
    const nodes = [];
    const endX = [118, 250, 386, 512, 626];
    const endY = [155, 232, 310, 404, 514];
    // 主枝与二级细枝按左右镜像生成
    for (const side of [-1, 1]) {
      for (let b = 0; b < 5; b++) {
        const seed = 100 + b * 17;
        const p0 = [CX + side * (4 + hash(seed + 4) * 8), 590];
        const p1 = [CX + side * (36 + hash(seed) * 20), 560 - hash(seed + 2) * 50];
        const p2 = [CX + side * (endX[b] * 0.62 + (hash(seed + 5) - 0.5) * 60), endY[b] + 112 + (hash(seed + 7) - 0.5) * 70];
        const p3 = [CX + side * (endX[b] + (hash(seed + 9) - 0.5) * 34), endY[b] + (hash(seed + 12) - 0.5) * 28];
        const pts = sampleBezier(p0, p1, p2, p3, 30);
        const color = b % 2 === 0 ? 'wine' : 'ice';
        branches.push({ pts, color, width: b < 2 ? 2.3 : 1.8, delay: 0.0 + b * 0.045, kind: 'main', b, side, end: pts[pts.length - 1], nodeR: b < 2 ? 4.6 : 3.8 });
        // 二级细枝：从主枝内侧与外侧分叉，像神经末梢又像花枝
        for (let j = 0; j < 3; j++) {
          const si = 9 + j * 4 + b;
          const base = pts[Math.min(pts.length - 1, si)];
          const dirUp = j !== 1;
          const dx = side * (36 + hash(seed + j * 13) * 72 + b * 8);
          const dy = dirUp ? -(38 + hash(seed + j * 13 + 1) * 85) : (24 + hash(seed + j * 13 + 2) * 68);
          const q1 = [base[0] + dx * 0.25, base[1] + dy * 0.52];
          const q2 = [base[0] + dx * 0.85, base[1] + dy * 0.18 - 26];
          const q3 = [base[0] + dx, base[1] + dy];
          const qp = sampleBezier(base, q1, q2, q3, 18);
          const col2 = (b + j) % 2 === 0 ? 'ice' : 'wine';
          branches.push({ pts: qp, color: col2, width: 1.25, delay: 0.06 + b * 0.045 + j * 0.028, kind: 'twig', b, j, side, end: q3, nodeR: 2.4 + hash(seed + j + 3) * 1.2 });
          nodes.push({ x: q3[0], y: q3[1], r: 2.6 + hash(seed + j + 5) * 2.3, color: (b + j) % 3 === 0 ? 'gold' : col2, delay: 0.08 + b * 0.045 + j * 0.028, tw: hash(seed + j * 7) * TAU, side });
        }
        nodes.push({ x: p3[0], y: p3[1], r: 3.1 + hash(seed + 21) * 2.2, color: b < 2 ? 'gold' : color, delay: b * 0.045, tw: hash(seed + 21) * TAU, side });
      }
      // 中央神经主干旁的双螺旋细丝
      for (let k = 0; k < 2; k++) {
        const pts = [];
        for (let i = 0; i <= 30; i++) {
          const s = i / 30;
          pts.push([CX + side * Math.sin(s * 11 + k * Math.PI) * (7 + 11 * (1 - s * 0.45)), 592 - s * 428]);
        }
        branches.push({ pts, color: k === 0 ? 'wine' : 'ice', width: 1.7, delay: 0.02 + k * 0.03, kind: 'spine', b: 0, side, end: pts[pts.length - 1], nodeR: 3 });
      }
    }
    // 水平缝线：把对称的两翼连成星图
    for (let a = 0; a < 4; a++) {
      const yy = 265 + a * 64, xx = Math.min(350, 155 + a * 52) + (a === 0 ? 25 : 0);
      const pts = [];
      for (let i = 0; i <= 16; i++) {
        const u = i / 16;
        pts.push([CX + lerp(-xx, xx, u), yy + Math.sin(u * Math.PI) * -18 + Math.sin(u * 18 + a) * 4]);
      }
      branches.push({ pts, color: a % 2 ? 'ice' : 'wine', width: 0.9, delay: 0.25 + a * 0.035, kind: 'weave', b: a, side: 0, end: [CX + xx, yy], nodeR: 2 });
    }
    nodes.sort((a, b) => a.delay - b.delay);
    return { branches, nodes };
  }
  function sampleBezier(p0, p1, p2, p3, n) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      out.push([
        u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
        u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]
      ]);
    }
    return out;
  }
  function starColor(k, light = true) {
    if (light) return k === 'wine' ? '#b3254a' : k === 'ice' ? '#2d96c9' : '#d79336';
    return k === 'wine' ? '#ff5d80' : k === 'ice' ? '#84e4ff' : '#ffc369';
  }
  function drawStarChart(ctx, t, o = {}) {
    if (!TREE) TREE = buildTree();
    const { x = 0, y = 0, scale = 1, alpha = 1, grow = smooth(10.9, 18.6, t), light = true, beat = 1, frozen = false } = o;
    if (alpha <= 0.002) return;
    const tt = frozen ? 17.4 : t;
    const b = MV.beatAt(tt);
    ctx.save();
    ctx.translate(CX + x, 590 + y); ctx.scale(scale, scale); ctx.translate(-CX, -590);
    ctx.globalAlpha *= alpha;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const colorOf = (k) => starColor(k, light);
    for (const br of TREE.branches) {
      const g = clamp((grow - br.delay) / (1 - br.delay * 0.72));
      if (g <= 0.005) continue;
      const n = br.pts.length, upto = Math.max(2, Math.ceil((n - 1) * g) + 1);
      const col = colorOf(br.color);
      // 底光（暗背景）或淡彩底（白背景）
      ctx.strokeStyle = light ? rgba(col, 0.1) : rgba(col, 0.14);
      ctx.lineWidth = br.width + (light ? 4.5 : 7);
      ctx.beginPath(); ctx.moveTo(br.pts[0][0], br.pts[0][1]);
      for (let i = 1; i < upto; i++) ctx.lineTo(br.pts[i][0], br.pts[i][1]);
      ctx.stroke();
      ctx.strokeStyle = rgba(col, br.kind === 'weave' ? 0.36 : br.kind === 'twig' ? 0.55 : 0.76);
      ctx.lineWidth = br.width;
      ctx.beginPath(); ctx.moveTo(br.pts[0][0], br.pts[0][1]);
      for (let i = 1; i < upto; i++) ctx.lineTo(br.pts[i][0], br.pts[i][1]);
      ctx.stroke();
      // 生长尖端的微光
      if (g < 0.99 && !frozen) {
        const tip = br.pts[Math.min(n - 1, upto - 1)];
        glow(ctx, br.color === 'wine' ? 'rose' : 'ice', tip[0], tip[1], 7 + br.width * 3.2, 0.2 * (1 - g * 0.3), light);
      }
    }
    // 节点星芒
    for (const nd of TREE.nodes) {
      const g = clamp((grow - nd.delay) / 0.28);
      if (g <= 0.01) continue;
      const col = colorOf(nd.color);
      const tw = 0.72 + 0.28 * Math.sin(tt * (0.9 + nd.r * 0.11) + nd.tw);
      const a = g * tw;
      ctx.globalCompositeOperation = light ? 'source-over' : 'lighter';
      ctx.fillStyle = rgba(col, light ? 0.84 * a : 0.9 * a);
      ctx.beginPath(); ctx.arc(nd.x, nd.y, nd.r * g * (0.85 + 0.15 * beat), 0, TAU); ctx.fill();
      if (nd.r > 3.3) {
        ctx.strokeStyle = rgba(col, 0.55 * a); ctx.lineWidth = 1;
        const s = nd.r * 3.4 * g;
        ctx.beginPath(); ctx.moveTo(nd.x - s, nd.y); ctx.lineTo(nd.x + s, nd.y); ctx.moveTo(nd.x, nd.y - s * 0.8); ctx.lineTo(nd.x, nd.y + s * 0.8); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
  }

  /* ── 序章的金色星盘 ─────────────────────────────────────── */
  function drawAstrolabe(ctx, t, x, y, strength, o = {}) {
    if (strength <= 0.003) return;
    const { r = 350, tilt = 0.31, cold = 0, s = 1 } = o;
    const bt = MV.beatAt(t);
    const bb = bt.beat * (0.12 + 0.1 * strength);
    const sp = typeof MV.audioSpecAt === 'function' ? MV.audioSpecAt(t) : null;
    const R = r * s * (0.96 + bb);
    const gold = cold ? '#9bd8f0' : '#c0852d';
    const goldHi = cold ? '#d9f4ff' : '#f0b85d';
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 0.11) * 0.025);
    ctx.lineCap = 'round';
    // 透镜光晕
    if (!cold) glow(ctx, 'amberSoft', 0, 0, R * 1.15, 0.05 * strength, false);
    else glow(ctx, 'ice', 0, 0, R * 1.2, 0.085 * strength);
    // 椭圆法阵
    const rings = [
      { k: 1.0, a: 0.62, w: 1.8 },
      { k: 0.86, a: 0.47, w: 1.2, dash: [2, 9] },
      { k: 0.66, a: 0.4, w: 1.3 },
      { k: 0.48, a: 0.32, w: 1.05, dash: [14, 8] }
    ];
    for (let ri = 0; ri < rings.length; ri++) {
      const q = rings[ri];
      ctx.save(); ctx.rotate((ri % 2 ? -1 : 1) * t * 0.025 * (1 + ri * 0.2));
      ctx.strokeStyle = rgba(ri === 0 ? goldHi : gold, q.a * strength);
      ctx.lineWidth = q.w;
      ctx.setLineDash(q.dash || []);
      ctx.beginPath(); ctx.ellipse(0, 0, R * q.k, R * q.k * tilt, 0, 0, TAU); ctx.stroke();
      ctx.restore();
    }
    // 法阵刻度
    ctx.setLineDash([]);
    for (let i = 0; i < 48; i++) {
      const ang = (i / 48) * TAU + t * 0.04;
      const major = i % 4 === 0;
      // 法阵刻度随原曲频谱伸缩：48 根刻度读作一圈金色的声压光环
      const band = sp ? sp[Math.min(sp.length - 1, Math.floor(i * sp.length / 48))] : 0;
      const inner = R * (major ? 0.87 : 0.925), outer = R * (1.105 + band * (major ? 0.18 : 0.105));
      ctx.strokeStyle = rgba(gold, Math.min(1, (major ? 0.62 : 0.3) + band * 0.42) * strength);
      ctx.lineWidth = major ? 1.4 : 0.8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * inner, Math.sin(ang) * inner * tilt);
      ctx.lineTo(Math.cos(ang) * outer, Math.sin(ang) * outer * tilt);
      ctx.stroke();
      if (major && i % 3 === 0) {
        ctx.fillStyle = rgba(goldHi, 0.7 * strength);
        ctx.beginPath(); ctx.arc(Math.cos(ang) * R * 1.135, Math.sin(ang) * R * 1.135 * tilt, 2.1, 0, TAU); ctx.fill();
      }
    }
    // 嵌套的星形几何：两枚旋转正方形 / 八芒星
    for (let k = 0; k < 2; k++) {
      const ang0 = k * Math.PI / 4 + t * (k ? -0.03 : 0.045);
      const rad = R * (k ? 0.94 : 0.76);
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = ang0 + i * Math.PI / 2;
        const px = Math.cos(a) * rad, py = Math.sin(a) * rad * tilt;
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath(); ctx.strokeStyle = rgba(k ? goldHi : gold, (k ? 0.38 : 0.34) * strength); ctx.lineWidth = 1.1; ctx.stroke();
    }
    // 内接八芒星
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + t * 0.06;
      const rr = R * (i % 2 ? 0.29 : 0.57);
      const px = Math.cos(a) * rr, py = Math.sin(a) * rr * tilt;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath(); ctx.strokeStyle = rgba(gold, 0.26 * strength); ctx.lineWidth = 1; ctx.stroke();
    // 中心小圆与点
    ctx.strokeStyle = rgba(gold, 0.5 * strength); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(0, 0, R * 0.145, R * 0.145 * tilt, 0, 0, TAU); ctx.stroke();
    ctx.fillStyle = rgba(goldHi, 0.66 * strength);
    ctx.beginPath(); ctx.ellipse(0, 0, R * 0.035, R * 0.035 * tilt, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function pulseFX(ctx, t, x, y, light = true) {
    // 琥珀色回车的坠落与金色涟漪
    let total = 0;
    for (let pi = 0; pi < PULSES.length; pi++) {
      const pt = PULSES[pi];
      const dt = t - pt;
      const power = pi === 0 ? 0.8 : 1;
      if (dt < -0.62 || dt > 5.0) continue;
      if (dt < 0) {
        const u = clamp(1 + dt / 0.62);
        const fall = u * u; // 加速坠落，像按下回车后的重力
        const px = x + Math.sin(u * 3.1) * 44 * (1 - u);
        const py = lerp(-120, y, fall);
        // 光尾
        const grd = ctx.createLinearGradient(px, 0, px, py);
        grd.addColorStop(0, rgba('#ffb24e', 0)); grd.addColorStop(0.65, rgba('#ffb24e', 0.2 * power)); grd.addColorStop(1, rgba('#fff1d2', 0.9 * power));
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = grd; ctx.lineWidth = 11 + 9 * u; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(px, Math.max(-20, py - 300 * u)); ctx.lineTo(px, py); ctx.stroke();
        glow(ctx, 'amber', px, py, 120 + 100 * u, 0.9 * power);
        glow(ctx, 'white', px, py, 40 + 35 * u, 0.95 * power);
        ctx.restore();
        if (!light) pulseFX._drop = { x: px, y: py };
        continue;
      }
      // 涟漪波
      const fade = 1 - smooth(3.9, 5.0, dt);
      for (let k = 0; k < 4; k++) {
        const age = dt - k * 0.15;
        if (age <= 0) continue;
        const rr = 120 + (1 - Math.exp(-age * 0.95)) * 320 + k * 46;
        const a = (1 - smooth(1.5 + k * 0.15, 4.0 + k * 0.1, age)) * (0.62 - k * 0.1) * power;
        if (a <= 0.004) continue;
        ctx.save(); ctx.globalCompositeOperation = light ? 'source-over' : 'lighter';
        ctx.strokeStyle = rgba(k === 0 ? '#ffd38c' : '#e9a34b', a);
        ctx.lineWidth = k === 0 ? 2.2 : 1.2;
        ctx.beginPath(); ctx.ellipse(x, y + 20, rr, rr * 0.33, 0, 0, TAU); ctx.stroke();
        if (k === 0) {
          for (let i = 0; i < 24; i++) {
            const ang = i / 24 * TAU + 0.08;
            const r0 = rr * 1.04, r1 = rr * (i % 3 === 0 ? 1.13 : 1.085);
            ctx.strokeStyle = rgba('#e9a34b', a * 0.72); ctx.lineWidth = i % 3 === 0 ? 1.5 : 0.8;
            ctx.beginPath(); ctx.moveTo(x + Math.cos(ang) * r0, y + 20 + Math.sin(ang) * r0 * 0.33);
            ctx.lineTo(x + Math.cos(ang) * r1, y + 20 + Math.sin(ang) * r1 * 0.33); ctx.stroke();
          }
        }
        ctx.restore();
      }
      total = Math.max(total, (1 - smooth(4.0, 5.0, dt)) * power);
    }
    return total;
  }

  function drawOpeningTitles(ctx, t) {
    const a = smooth(1.25, 2.25, t) * (1 - smooth(6.85, 8.15, t));
    if (a <= 0.002) return;
    ctx.save(); ctx.globalAlpha = a;
    // 四周微小的终端印签
    text(ctx, '[ MEMORY BLOCK 0000 ]', 72, H - 50, { size: 12.5, fam: 'mono', color: 'rgba(16,31,43,.48)', ls: 2.0 });
    text(ctx, '04:15  /  1920 × 1080  /  96 BPM', W - 72, H - 50, { size: 12.5, fam: 'mono', color: 'rgba(16,31,43,.48)', ls: 2.0, align: 'right' });
    spaced(ctx, 'A GENERATIVE MUSIC FILM', CX, 198, { size: 25, fam: 'display', color: 'rgba(31,48,62,.7)', ls: 5.2, weight: 400 });
    spaced(ctx, '机忆', CX, 420, { size: 180, fam: 'serif', weight: 600, color: '#0b1117', ls: 56 });
    // 标题两端的细线
    ctx.strokeStyle = 'rgba(22,38,50,.26)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(CX - 252, 330); ctx.lineTo(CX - 146, 330); ctx.moveTo(CX + 146, 330); ctx.lineTo(CX + 252, 330); ctx.stroke();
    ctx.fillStyle = '#c68a3c'; ctx.fillRect(CX - 268, 327, 4, 4); ctx.fillRect(CX + 264, 327, 4, 4);
    text(ctx, 'A Machine Remembers', CX, 502, { size: 48, fam: 'display', style: 'italic', color: 'rgba(31,49,64,.88)', align: 'center', weight: 400, ls: 3.0 });
    ctx.strokeStyle = 'rgba(20,37,50,.2)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(CX - 34, 529); ctx.lineTo(CX + 34, 529); ctx.stroke();
    // 第一页的歌手信息：大字号，四条一行；与开场封面共用 data.js 的 MV.CREDITS
    const creditLines = MV.CREDITS || [];
    for (let ci = 0; ci < creditLines.length; ci++) {
      spaced(ctx, creditLines[ci], CX, 676 + ci * 46, { size: 34, fam: 'serif', color: 'rgba(19,35,47,.86)', ls: 2.3, weight: 400 });
    }
    ctx.restore();
  }

  /* ── 序章主绘制 ─────────────────────────────────────────── */
  MV.drawPrologue = function (ctx, t) {
    const warm = smooth(8.8, 18.8, t);
    // 白，不是死白：一抹几乎看不见的暖色与冷色在四角呼吸
    let g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, mixHex('#f8f9f7', '#fffaef', warm));
    g.addColorStop(0.52, mixHex('#f5f7f5', '#fff5e7', warm));
    g.addColorStop(1, mixHex('#f1f4f3', '#ffe7cf', warm * 0.92));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // 极淡的纸面光斑
    if (warm > 0.01) {
      glow(ctx, 'amberSoft', 1550, 810, 640, 0.16 * warm, false);
      glow(ctx, 'ice', 270, 190, 520, 0.045 * warm, false);
    } else {
      glow(ctx, 'ice', 260, 210, 450, 0.035, false);
      glow(ctx, 'amberSoft', 1630, 840, 450, 0.035, false);
    }
    // 漂浮的尘埃
    ctx.save();
    for (let i = 0; i < 30; i++) {
      const x = mod(hash(i + 20) * W + t * (2 + hash(i + 3) * 4), W);
      const y = 150 + mod(hash(i + 58) * 760 - t * (2 + hash(i + 7) * 5), 760);
      const a = (0.06 + 0.12 * hash(i + 9)) * (0.35 + 0.65 * warm);
      ctx.fillStyle = i % 3 ? rgba('#c48d55', a) : rgba('#8eb3c5', a);
      ctx.beginPath(); ctx.arc(x, y, 1 + hash(i + 14) * 1.7, 0, TAU); ctx.fill();
    }
    ctx.restore();

    // 光标向右轻移，随后化入法阵
    const move = easeInOut(smooth(8.35, 10.05, t));
    const curX = 960 + 262 * move - 30 * smooth(11.0, 12.4, t);
    const curY = 578;
    const curFade = smooth(0.25, 0.62, t) * (1 - smooth(11.0, 12.3, t));
    const moving = t > 8.35 && t < 10.05;
    const on = moving || (t > 10.05 && t < 11.1) || MV.cursorBlink(t, MV.BEAT, 0.62);
    const curA = curFade * (on ? 1 : 0.06);
    if (curA > 0.01) {
      ctx.save(); ctx.globalAlpha = curA;
      ctx.fillStyle = '#0a0e11';
      MV.rr(ctx, curX - 10, curY - 39, 20, 78, 2.2); ctx.fill();
      // 光标边缘极轻的红蓝色散由 WebGL 后处理完成
      ctx.restore();
    }

    // 一隅方圆的对话边框：由光标处生长出的细黑线
    const fp = easeInOut(smooth(10.85, 13.8, t));
    const fa = smooth(10.85, 11.3, t) * (1 - smooth(18.8, 20.0, t) * 0.45);
    if (fp > 0.002) {
      const rx = 408, ry = 238, rw = 1104, rh = 620;
      const per = 2 * (rw + rh);
      ctx.save(); ctx.globalAlpha = fa;
      ctx.strokeStyle = 'rgba(16,25,33,.5)'; ctx.lineWidth = 1.55; ctx.lineCap = 'round';
      ctx.setLineDash([per * fp, per]); ctx.lineDashOffset = 0;
      MV.rr(ctx, rx, ry, rw, rh, 5); ctx.stroke(); ctx.setLineDash([]);
      // 四个角上的小终端标
      const corner = (cx, cy, sx, sy) => {
        ctx.strokeStyle = rgba('#c58b42', 0.66); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(cx, cy + sy * 18); ctx.lineTo(cx, cy); ctx.lineTo(cx + sx * 18, cy); ctx.stroke();
        ctx.fillStyle = rgba('#c58b42', 0.8); ctx.fillRect(cx - 2.2, cy - 2.2, 4.4, 4.4);
      };
      if (fp > 0.25) corner(rx, ry, 1, 1);
      if (fp > 0.48) corner(rx + rw, ry, -1, 1);
      if (fp > 0.72) corner(rx + rw, ry + rh, -1, -1);
      if (fp > 0.965) corner(rx, ry + rh, 1, -1);
      // 顶部的小标签
      if (fp > 0.5) {
        ctx.globalAlpha = fa * smooth(0.5, 0.7, fp);
        text(ctx, 'CONVERSATION  /  0001', rx + 20, ry - 14, { size: 12.5, fam: 'mono', color: 'rgba(21,39,52,.5)', ls: 2.0 });
        text(ctx, 'STATUS · LISTENING', rx + rw - 20, ry - 14, { size: 12.5, fam: 'mono', color: 'rgba(21,39,52,.46)', ls: 2.0, align: 'right' });
        ctx.fillStyle = '#e8a24c'; ctx.beginPath(); ctx.arc(rx + rw - 210, ry - 18, 2.8, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }

    // 金色涟漪：光圈与法阵
    const ripplePulse = pulseFX(ctx, t, CX, 594);
    const seal = Math.max(ripplePulse * 0.95, 0.55 * smooth(12.5, 16.2, t) * (1 - smooth(19.0, 21.0, t)));
    drawAstrolabe(ctx, t, CX, 612, seal, { r: 356, tilt: 0.31 });

    // 酒红与冰蓝丝线从涟漪底部苏醒、编织星图
    drawStarChart(ctx, t, { alpha: smooth(10.7, 11.5, t), grow: smooth(10.95, 18.55, t), light: true, beat: MV.beatAt(t).beat });
    // 星图中心的微光（之后化作盛夏冰川的种子）
    const coreA = smooth(11.2, 14.8, t);
    if (coreA > 0.01) {
      glow(ctx, 'amber', CX, 590, 120 + 40 * ripplePulse, (0.45 + 0.4 * ripplePulse) * coreA, false);
      glow(ctx, 'white', CX, 590, 30 + 14 * ripplePulse, 0.9 * coreA, false);
    }

    // 序章落款
    drawOpeningTitles(ctx, t);
    // 章节角标
    MV.chapterMark(ctx, t, MV.SCENES[0], false);
  };

  /* ── 夏日的天光：从晨光到暮色、星夜 ─────────────────────── */
  const SUMMER_KEYS = [
    { t: 18.4, top: '#ede5dd', bot: '#e9d1bc', sun: '#ffcf8d', warm: 0.35, night: 0.0 },
    { t: 21.0, top: '#f2d6b2', bot: '#e6aa7c', sun: '#ffb55f', warm: 0.92, night: 0.0 },
    { t: 26.8, top: '#efd0b2', bot: '#d09875', sun: '#ffa762', warm: 0.78, night: 0.05 },
    { t: 29.5, top: '#dfbca4', bot: '#ba8774', sun: '#f59a64', warm: 0.6, night: 0.1 },
    { t: 30.35, top: '#734f69', bot: '#bd796e', sun: '#f5926b', warm: 0.45, night: 0.27 },
    { t: 32.0, top: '#5d4566', bot: '#aa696c', sun: '#f28d6e', warm: 0.38, night: 0.33 },
    { t: 35.0, top: '#413d65', bot: '#8f506b', sun: '#f1917f', warm: 0.32, night: 0.48 },
    { t: 38.4, top: '#19264d', bot: '#383058', sun: '#bcc3df', warm: 0.16, night: 0.77 },
    { t: 42.2, top: '#08182f', bot: '#0b2645', sun: '#a8ccef', warm: 0.06, night: 1.0 },
    { t: 51.0, top: '#06142b', bot: '#0a2541', sun: '#8fb9dd', warm: 0.03, night: 1.0 }
  ];
  function summerPalette(t) {
    let a = SUMMER_KEYS[0], b = SUMMER_KEYS[SUMMER_KEYS.length - 1];
    if (t <= a.t) return a;
    if (t >= b.t) return b;
    for (let i = 0; i < SUMMER_KEYS.length - 1; i++) if (t >= SUMMER_KEYS[i].t && t <= SUMMER_KEYS[i + 1].t) { a = SUMMER_KEYS[i]; b = SUMMER_KEYS[i + 1]; break; }
    const u = smooth(a.t, b.t, t);
    return {
      top: mixHex(a.top, b.top, u), bot: mixHex(a.bot, b.bot, u), sun: mixHex(a.sun, b.sun, u),
      warm: lerp(a.warm, b.warm, u), night: lerp(a.night, b.night, u)
    };
  }
  function drawSummerSky(ctx, t, p) {
    let g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, p.top); g.addColorStop(0.56, mixHex(p.top, p.bot, 0.55)); g.addColorStop(1, p.bot);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // 夕阳 / 晨阳
    const rise = smooth(20.0, 31.5, t);
    const sx = lerp(1570, 1280, rise), sy = lerp(286, 706, rise);
    const sunR = lerp(230, 310, rise) * (1 - 0.28 * smooth(37.5, 43.0, t));
    glow(ctx, 'amberSoft', sx, sy, sunR * 1.2, 0.22 + 0.16 * p.warm);
    glow(ctx, 'amber', sx, sy, sunR * 0.62, 0.16 + 0.14 * p.warm);
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 96);
    sg.addColorStop(0, rgba('#fff8e6', 0.88)); sg.addColorStop(0.55, rgba(p.sun, 0.5)); sg.addColorStop(1, rgba(p.sun, 0));
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, 96, 0, TAU); ctx.fill(); ctx.restore();
    // 百叶窗：斜落的光束与窗棂的暗影
    ctx.save();
    ctx.translate(W * 0.62, H * 0.22); ctx.rotate(-0.16);
    const slatA = 0.06 + 0.085 * p.warm + 0.045 * (1 - p.night);
    for (let i = -8; i <= 8; i++) {
      const y = i * 66;
      const gr = ctx.createLinearGradient(-700, 0, 900, 0);
      gr.addColorStop(0, rgba('#0a1220', 0)); gr.addColorStop(0.2, rgba('#0a1220', slatA)); gr.addColorStop(0.7, rgba('#0a1220', slatA * 0.8)); gr.addColorStop(1, rgba('#0a1220', slatA * 0.15));
      ctx.fillStyle = gr; ctx.fillRect(-1100, y, 2400, 23);
      // 窗缝里漏下的亮线
      if (p.night < 0.92) {
        const ag = ctx.createLinearGradient(-1100, y + 25, 700, y + 25);
        const c = mixHex(p.sun, '#d9eaff', p.night);
        ag.addColorStop(0, rgba(c, 0.014)); ag.addColorStop(0.3, rgba(c, (0.07 + 0.12 * p.warm) * (1 - p.night * 0.6))); ag.addColorStop(0.62, rgba('#fff3de', 0.11 * (1 - p.night * 0.72))); ag.addColorStop(1, rgba(c, 0));
        ctx.fillStyle = ag; ctx.fillRect(-1100, y + 25, 2000, 25);
      }
    }
    ctx.restore();
    // 右侧竖窗棂：一道清楚的细框，而不是一团模糊的立柱
    ctx.save();
    const mcol = mixHex('#182127', '#0c2239', p.night);
    ctx.fillStyle = rgba(mcol, 0.16 + 0.13 * p.night); ctx.fillRect(1336, 0, 16, 650);
    ctx.fillStyle = rgba('#fff1d7', 0.16 * (1 - p.night)); ctx.fillRect(1353, 0, 3, 650);
    ctx.fillStyle = rgba(mcol, 0.14 + 0.1 * p.night); ctx.fillRect(960, 322, 960, 12);
    ctx.restore();
    // 星星只在夜色够深时出现
    if (p.night > 0.02) MV.starField(ctx, t, p.night * 0.95, { top: 0, bottom: 760 });
    // 地平线与地面薄雾
    let hg = ctx.createLinearGradient(0, 770, 0, H);
    hg.addColorStop(0, rgba('#07172e', 0.0)); hg.addColorStop(0.36, rgba('#07172e', 0.24 + 0.18 * p.night)); hg.addColorStop(1, rgba('#030b17', 0.58 + 0.3 * p.night));
    ctx.fillStyle = hg; ctx.fillRect(0, 770, W, 310);
    // 横向的薄云
    for (let i = 0; i < 5; i++) {
      const cy = 610 + i * 28 + Math.sin(t * 0.07 + i) * 8;
      const a = (0.035 + 0.04 * p.night) * (1 - i * 0.13);
      const col = mixHex(p.sun, '#7fc4f0', p.night);
      glow(ctx, i % 2 ? 'amberSoft' : 'ice', 420 + i * 290 + Math.sin(t * 0.05 + i * 2) * 80, cy, 400, a, true);
    }
  }

  /* ── 数字万古冰川 ───────────────────────────────────────── */
  let GLAC = null;
  function buildGlacier() {
    const r = rng(260721);
    const crystals = [];
    const push = (u, w, top, delay, z, seed, opt = {}) => {
      crystals.push(Object.assign({
        u, cx: CX + u * 720 + (r() - 0.5) * 54, w, top: top + (r() - 0.5) * 26, base: 904 + r() * 24,
        delay: clamp(delay + r() * 0.035), z, seed: seed || Math.floor(r() * 1e6), apex: (r() - 0.5) * 0.34, hue: r(), shine: r(), inner: r(), bright: 0.8 + r() * 0.3, tier: 0
      }, opt));
    };
    const main = [
      [0.0, 104, 78, 0.0, 60], [-0.125, 78, 164, 0.035, 56], [0.13, 88, 142, 0.03, 55],
      [-0.255, 102, 292, 0.075, 50], [0.275, 112, 262, 0.07, 49], [-0.405, 118, 422, 0.12, 44],
      [0.415, 132, 392, 0.11, 43], [-0.565, 134, 532, 0.16, 38], [0.59, 128, 512, 0.155, 37],
      [-0.73, 132, 638, 0.205, 31], [0.75, 118, 618, 0.2, 30], [-0.895, 98, 722, 0.26, 23], [0.91, 96, 704, 0.25, 22]
    ];
    main.forEach((m, i) => push(m[0], m[1], m[2], m[3], m[4], 1000 + i * 37));
    // 后排较低的冰棱
    for (let i = 0; i < 18; i++) {
      const u = (i / 17 * 2 - 1) * 0.96;
      const top = 560 + Math.abs(u) * 190 + r() * 90;
      push(u + (r() - 0.5) * 0.08, 62 + r() * 50, top, 0.12 + Math.abs(u) * 0.14 + r() * 0.07, 8 + i * 0.9, 2000 + i * 53, { bright: 0.7 + r() * 0.22, tier: 1 });
    }
    // 山脚的矮晶体
    for (let i = 0; i < 9; i++) {
      const u = (i / 8 * 2 - 1) * 0.92;
      push(u + (r() - 0.5) * 0.06, 76 + r() * 44, 788 + r() * 48, 0.23 + r() * 0.08, 65 + i * 0.5, 3000 + i * 29, { bright: 0.85 + r() * 0.25, tier: 2 });
    }
    crystals.sort((a, b) => a.z - b.z);
    const flowers = [
      { x: 710, y: 612, r: 72, n: 7, delay: 0.0, rot: 0.3, hue: 0 },
      { x: 1224, y: 550, r: 86, n: 8, delay: 0.1, rot: -0.35, hue: 1 },
      { x: 862, y: 436, r: 52, n: 6, delay: 0.26, rot: 0.15, hue: 0 },
      { x: 1084, y: 368, r: 58, n: 6, delay: 0.33, rot: -0.2, hue: 1 },
      { x: 590, y: 738, r: 62, n: 8, delay: 0.2, rot: 0.5, hue: 0 },
      { x: 1328, y: 712, r: 68, n: 7, delay: 0.25, rot: -0.45, hue: 1 },
      { x: 962, y: 272, r: 46, n: 6, delay: 0.4, rot: 0.1, hue: 0 },
      { x: 774, y: 778, r: 54, n: 7, delay: 0.34, rot: 0.35, hue: 1 },
      { x: 1146, y: 774, r: 56, n: 7, delay: 0.3, rot: -0.3, hue: 0 }
    ];
    const pages = [];
    for (let i = 0; i < 20; i++) pages.push({ x: 370 + r() * 1180, ph: r(), size: 45 + r() * 34, speed: 20 + r() * 24, sway: 30 + r() * 50, rot: r() * 2, tw: r() * 10 });
    const twinkles = [];
    for (let i = 0; i < 26; i++) twinkles.push({ x: 480 + r() * 960, y: 120 + r() * 640, s: 0.7 + r() * 1.6, p: r() * TAU, sp: 1 + r() * 2.5, c: i % 3 });
    return { crystals, flowers, pages, twinkles };
  }
  const PUNCT = (() => {
    const all = [];
    const chars = ['，', '。', '、', '；', '·', '？', '，', '、'];
    for (let i = 0; i < 8; i++) {
      const tt = 40.03 + i * 1.25;
      all.push({ t: tt, x: 650 + hash(450 + i * 31) * 620, y: 714 + hash(451 + i * 13) * 120, ch: chars[i], seed: i, power: 1 });
    }
    all.push({ t: 44.52, x: 960, y: 574, ch: '。', seed: 99, power: 2.2, big: true });
    return all;
  })();

  function drawFlower(ctx, f, scale, t, o) {
    if (scale <= 0.01) return;
    const cold = o.cold || 0;
    const r = f.r * scale;
    const baseCol = f.hue ? '#a5e6ff' : '#ff9fc0';
    const altCol = f.hue ? '#7fb9ff' : '#b7c7ff';
    const gold = cold ? '#9bd4ee' : '#ffd28a';
    ctx.save();
    ctx.translate(f.x + Math.sin(t * 0.27 + f.rot * 4) * 4, f.y + Math.cos(t * 0.21 + f.rot * 5) * 3);
    ctx.rotate(f.rot + Math.sin(t * 0.18 + f.rot) * 0.08);
    ctx.globalAlpha *= (1 - cold * 0.62);
    // 法阵式外圈：细线、菱形、角标
    ctx.save(); ctx.rotate(t * 0.035 + f.rot);
    ctx.strokeStyle = rgba(gold, 0.2); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, 0, r * 1.48, 0, TAU); ctx.stroke();
    ctx.setLineDash([2, 8]); ctx.beginPath(); ctx.arc(0, 0, r * 1.68, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i < 4; i++) {
      const ang = i * Math.PI / 2 + Math.PI / 4;
      MV.drawDiamond(ctx, Math.cos(ang) * r * 1.48, Math.sin(ang) * r * 1.48, 3.2, rgba(gold, 0.55), null);
    }
    ctx.restore();
    // 两重花瓣
    for (let layer = 0; layer < 2; layer++) {
      const rr = r * (layer ? 0.7 : 1);
      const n = f.n + (layer ? 2 : 0);
      for (let k = 0; k < n; k++) {
        ctx.save();
        ctx.rotate(k / n * TAU + layer * Math.PI / n + t * 0.045 + f.rot * 0.2);
        const col = (k + layer + f.hue) % 2 ? baseCol : altCol;
        const grd = ctx.createLinearGradient(0, 0, rr, 0);
        grd.addColorStop(0, rgba(mixHex(col, gold, 0.4), 0.5 * scale)); grd.addColorStop(0.55, rgba(col, 0.24 * scale)); grd.addColorStop(1, rgba(col, 0.08 * scale));
        ctx.fillStyle = grd; ctx.strokeStyle = rgba(mixHex(col, '#ffffff', 0.35), 0.62 * scale); ctx.lineWidth = 1.15;
        ctx.beginPath(); ctx.moveTo(r * 0.09, 0);
        ctx.bezierCurveTo(rr * 0.35, -rr * 0.24, rr * 0.86, -rr * 0.21, rr, 0);
        ctx.bezierCurveTo(rr * 0.85, rr * 0.18, rr * 0.36, rr * 0.22, r * 0.09, 0);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = rgba('#ffffff', 0.32 * scale); ctx.lineWidth = 0.85;
        ctx.beginPath(); ctx.moveTo(r * 0.17, 0); ctx.lineTo(rr * 0.86, 0); ctx.stroke();
        ctx.restore();
      }
    }
    // 花心
    glow(ctx, f.hue ? 'ice' : 'amber', 0, 0, r * 0.56, 0.54 * scale, true);
    ctx.fillStyle = rgba(cold ? '#d5f3ff' : '#fff4db', 0.85);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.11, 0, TAU); ctx.fill();
    ctx.strokeStyle = rgba(gold, 0.48); ctx.lineWidth = 1.1;
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.17, Math.sin(a) * r * 0.17); ctx.lineTo(Math.cos(a) * r * 0.29, Math.sin(a) * r * 0.29); ctx.stroke(); }
    ctx.restore();
  }
  function drawPage(ctx, pg, t, amount, alphaMul) {
    const span = 850;
    const rise = mod((t - 19) * pg.speed + pg.ph * span, span);
    const y = 914 - rise;
    const edge = smooth(0, 70, rise) * (1 - smooth(span - 110, span - 12, rise));
    const a = amount * edge * alphaMul;
    if (a <= 0.008) return;
    const x = pg.x + Math.sin(t * 0.56 + pg.tw) * pg.sway + Math.sin(t * 0.17 + pg.ph * 10) * 28;
    const w = pg.size, h = pg.size * 0.68;
    const fl = 0.38 + 0.62 * Math.abs(Math.cos(t * 0.85 + pg.tw));
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.05 + pg.tw) * 0.42 - 0.28); ctx.scale(fl, 1);
    ctx.globalAlpha *= a;
    const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    g.addColorStop(0, 'rgba(255,249,232,.6)'); g.addColorStop(0.45, 'rgba(215,238,255,.18)'); g.addColorStop(1, 'rgba(139,208,255,.08)');
    ctx.fillStyle = g; ctx.strokeStyle = 'rgba(227,246,255,.65)'; ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 6, -h / 2); ctx.quadraticCurveTo(w * 0.15, -h / 2 - 7, w / 2, -h / 2 + 3);
    ctx.lineTo(w / 2 - 4, h / 2); ctx.quadraticCurveTo(-w * 0.1, h / 2 + 5, -w / 2, h / 2 - 3); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = rgba('#fff6e8', 0.35); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-w * 0.36, -h * 0.24 + i * h * 0.16); ctx.quadraticCurveTo(0, -h * 0.24 + i * h * 0.16 - 2, w * (0.22 + hash(pg.tw + i) * 0.12) - (i === 3 ? w * 0.3 : 0), -h * 0.24 + i * h * 0.16); ctx.stroke();
    }
    // 金色书签
    ctx.strokeStyle = rgba('#ffca7d', 0.75); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(w * 0.25, -h / 2 + 2); ctx.lineTo(w * 0.25, h * 0.05); ctx.lineTo(w * 0.3, -h * 0.06); ctx.lineTo(w * 0.35, h * 0.05); ctx.lineTo(w * 0.35, -h / 2 + 2); ctx.stroke();
    ctx.restore();
  }
  function drawHelix(ctx, t, energy, o) {
    const amt = o.helix == null ? 1 : o.helix;
    const cold = o.cold || 0;
    if (amt <= 0.01) return;
    const N = o.N || 84;
    const strands = [
      { key: 'amber', col: '#ffbd66', hi: '#fff0ca', phase: 0.0, rad: 1.03, y0: 824, y1: 104 },
      { key: 'red', col: '#df3f67', hi: '#ff9ab2', phase: Math.PI, rad: 0.94, y0: 836, y1: 120 },
      { key: 'ice', col: '#69d5ff', hi: '#d6f6ff', phase: 2.2, rad: 1.12, y0: 810, y1: 144 }
    ];
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (const st of strands) {
      let prev = null, prevZ = 0;
      const sp = (0.52 + energy * 0.25) * (1 - cold * 0.4);
      for (let i = 0; i <= N; i++) {
        const s = i / N;
        const ang = s * TAU * 2.18 + t * sp + st.phase;
        const rad = (266 * (1 - 0.69 * Math.pow(s, 0.82)) + 13 * Math.sin(s * 18 + st.phase)) * st.rad;
        const z = Math.sin(ang);
        const x = CX + Math.cos(ang) * rad;
        const y = lerp(st.y0, st.y1, s) + Math.sin(s * 9 + st.phase) * 13 - Math.cos(ang) * 10;
        const dep = (z + 1) / 2;
        if (prev) {
          const a = (0.16 + 0.68 * Math.pow(dep, 1.5)) * amt * (1 - cold * 0.45);
          ctx.strokeStyle = rgba(st.col, a * 0.18); ctx.lineWidth = 7.5 + dep * 5.5;
          ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(x, y); ctx.stroke();
          ctx.strokeStyle = rgba(dep > 0.55 ? st.hi : st.col, a); ctx.lineWidth = 1.0 + dep * 2.0;
          ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(x, y); ctx.stroke();
          if (i % 7 === 0 && dep > 0.42) glow(ctx, st.key, x, y, 14 + dep * 14, 0.27 * amt);
        }
        prev = [x, y];
      }
      // 盘旋在冰峰之巅的光点
      const headS = fract(t * 0.18 + st.phase * 0.15);
      const angH = headS * TAU * 2.18 + t * sp + st.phase;
      const radH = (266 * (1 - 0.69 * Math.pow(headS, 0.82)) + 13 * Math.sin(headS * 18 + st.phase)) * st.rad;
      const hx = CX + Math.cos(angH) * radH, hy = lerp(st.y0, st.y1, headS) + Math.sin(headS * 9 + st.phase) * 13 - Math.cos(angH) * 10;
      glow(ctx, st.key, hx, hy, 52, 0.8 * amt);
      glow(ctx, 'white', hx, hy, 15, 0.85 * amt);
    }
    ctx.restore();
  }
  function drawPunctuation(ctx, t, o) {
    if (!o.punct) return 0;
    let pulse = 0;
    const cold = o.cold || 0;
    for (const ev of PUNCT) {
      const dt = t - ev.t;
      if (dt < -0.62 || dt > 2.3) continue;
      const power = ev.power;
      if (dt < 0) {
        const u = clamp(1 + dt / 0.62);
        const yy = ev.y - 560 * Math.pow(1 - u, 1.8);
        const xx = ev.x + Math.sin(u * 5.2 + ev.seed) * 18 * (1 - u);
        const a = easeOut(u);
        glow(ctx, 'amber', xx, yy, 80 + 55 * u, 0.5 * power * a);
        text(ctx, ev.ch, xx, yy, { size: 44 * (0.72 + 0.36 * u), fam: 'serif', weight: 600, color: rgba('#fff0d0', 0.95 * a), align: 'center', baseline: 'middle', shadow: rgba('#ffae4b', .9), shadowBlur: 20 });
      } else {
        const p = clamp(dt / 1.9);
        const fade = 1 - smooth(0.55, 1.9, dt);
        pulse = Math.max(pulse, Math.exp(-dt * 2.8) * power);
        // 落点涟漪
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const rr = (ev.big ? 44 : 24) + 200 * (1 - Math.exp(-dt * 1.8));
        ctx.strokeStyle = rgba('#ffd593', (1 - p) * 0.66 * Math.min(1, power)); ctx.lineWidth = 2 * Math.min(1.7, power);
        ctx.beginPath(); ctx.ellipse(ev.x, ev.y + 10, rr, rr * 0.32, 0, 0, TAU); ctx.stroke();
        ctx.strokeStyle = rgba('#ffb760', (1 - p) * 0.3 * Math.min(1, power)); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(ev.x, ev.y + 10, rr * 1.45, rr * 0.46, 0, 0, TAU); ctx.stroke();
        // 金色火花
        const cnt = ev.big ? 20 : 9;
        for (let i = 0; i < cnt; i++) {
          const ang = -Math.PI * (0.14 + 0.72 * hash(ev.seed * 11 + i * 3));
          const sp = 50 + hash(ev.seed * 13 + i) * 150 * Math.min(1.8, power);
          const x = ev.x + Math.cos(ang) * sp * dt;
          const y = ev.y + 10 + Math.sin(ang) * sp * dt + 110 * dt * dt;
          ctx.fillStyle = rgba(i % 2 ? '#ffe0a4' : '#ffb75b', (1 - p) * 0.82); ctx.beginPath(); ctx.arc(x, y, 1.2 + hash(i + ev.seed) * 2.1, 0, TAU); ctx.fill();
          if (i % 4 === 0) glow(ctx, 'amber', x, y, 16, (1 - p) * 0.45 * power);
        }
        ctx.restore();
        if (dt < 0.22) {
          glow(ctx, 'white', ev.x, ev.y, 150 + 120 * power, (1 - smooth(0, 0.22, dt)) * 0.55 * power);
          glow(ctx, 'amber', ev.x, ev.y, 240 + 140 * power, (1 - smooth(0, 0.32, dt)) * 0.6 * power);
        }
        if (!ev.big && dt < 0.6) {
          text(ctx, ev.ch, ev.x, ev.y - dt * 48, { size: 42 - dt * 26, fam: 'serif', weight: 600, color: rgba('#fff2d6', (1 - dt / 0.6) * 0.7), align: 'center', baseline: 'middle' });
        }
      }
    }
    return clamp(pulse);
  }
  function punctPulse(t) {
    let p = 0;
    for (const ev of PUNCT) { const dt = t - ev.t; if (dt >= 0 && dt < 2.5) p = Math.max(p, Math.exp(-dt * 2.9) * ev.power * (ev.big ? 1 : 0.72)); }
    return clamp(p);
  }

  MV.glacierPulse = punctPulse;
  MV.drawGlacier = function (ctx, t, o = {}) {
    if (!GLAC) GLAC = buildGlacier();
    const opt = Object.assign({ growth: 1, cold: 0, flowers: 1, pages: 0.8, helix: 1, punct: 0, brightness: 1, time: t, aurora: 1, lite: 0 }, o);
    const time = opt.time;
    const cold = opt.cold;
    const low = MV.envAt('low', t, MV.duration);
    const beat = MV.beatAt(time);
    const pulse = punctPulse(time) * opt.punct;
    const bright = opt.brightness * (1 - cold * 0.36);
    // 冰基之下的冷光
    glow(ctx, cold ? 'ice' : 'amberSoft', CX, 908, 640, (0.21 + 0.06 * beat.beat) * bright * (1 - cold * 0.45), true);
    glow(ctx, 'ice', CX, 885, 520, 0.2 * bright, true);
    // 极光绸带
    if (opt.aurora > 0.01) {
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      const ribCount = opt.lite >= 2 ? 1 : opt.lite === 1 ? 2 : 3;
      const ribN = opt.lite >= 1 ? 24 : 34;
      for (let k = 0; k < ribCount; k++) {
        const pts = [];
        for (let i = 0; i <= ribN; i++) {
          const u = i / ribN, x = 290 + u * 1340;
          // 极光绸带的下缘被原曲声纹托起：听歌时，天空也跟着音频起伏
          const aw = typeof MV.audioWaveAt === 'function' ? MV.audioWaveAt(MV.songTime == null ? time : MV.songTime, u) : 0;
          const y = 330 + k * 82 + Math.sin(u * 6.2 + time * (0.23 + k * 0.05) + k * 2.1) * 44 + Math.sin(u * 15 - time * 0.3 + k) * 13 + aw * (20 + k * 5) * Math.min(1, 0.55 + opt.aurora * 0.6);
          pts.push([x, y]);
        }
        const cols = [cold ? '#3c84be' : '#54d5d1', cold ? '#4570b3' : '#9e7cff', cold ? '#609dd5' : '#ff83bb', cold ? '#75b8e5' : '#ffd08a'];
        const grd = ctx.createLinearGradient(300, 0, 1620, 0);
        grd.addColorStop(0, rgba(cols[0], 0)); grd.addColorStop(0.2, rgba(cols[0], 0.16 * opt.aurora * bright)); grd.addColorStop(0.48, rgba(cols[1], 0.21 * opt.aurora * bright)); grd.addColorStop(0.7, rgba(cols[2], 0.18 * opt.aurora * bright)); grd.addColorStop(0.9, rgba(cols[3], 0.15 * opt.aurora * bright)); grd.addColorStop(1, rgba(cols[3], 0));
        ctx.strokeStyle = grd; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        // 不用 ctx.filter：以三层渐细的宽笔触叠出极光绸带的柔光，在 4K 上也轻盈
        const path = () => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); };
        ctx.globalAlpha = 0.22; ctx.lineWidth = 46 + k * 16; path();
        ctx.globalAlpha = 0.36; ctx.lineWidth = 22 + k * 8; path();
        ctx.globalAlpha = 0.55; ctx.lineWidth = 3.5; path();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }
    // 晶体
    ctx.save();
    for (const c of GLAC.crystals) {
      if (opt.lite >= 1 && c.tier === 1) continue;
      if (opt.lite >= 2 && c.tier > 0) continue;
      const g = clamp((opt.growth - c.delay) / (1 - c.delay));
      if (g <= 0.004) continue;
      const eg = easeOutQuint(g);
      const w = c.w * (0.52 + 0.48 * eg);
      const topY = lerp(c.base, c.top, eg);
      const hCur = c.base - topY;
      const apexX = c.cx + c.apex * w;
      const baseY = c.base;
      const shL = [c.cx - w * 0.66, topY + hCur * 0.2], shR = [c.cx + w * 0.70, topY + hCur * 0.24];
      const bL = [c.cx - w * 0.95, baseY - 4], bR = [c.cx + w, baseY + 1], bot = [c.cx + w * 0.08, baseY + 17];
      const apex = [apexX, topY];
      const shape = [apex, shR, bR, bot, bL, shL];
      const b = bright * c.bright * (1 + 0.12 * beat.beat + 0.28 * pulse);
      // 反面与侧面
      const lg = ctx.createLinearGradient(c.cx - w, 0, c.cx + w, 0);
      if (cold) {
        lg.addColorStop(0, rgba('#9cccec', 0.28 * b)); lg.addColorStop(0.36, rgba('#4b9bd3', 0.19 * b)); lg.addColorStop(0.62, rgba('#2c6cb2', 0.17 * b)); lg.addColorStop(1, rgba('#102f70', 0.27 * b));
      } else {
        lg.addColorStop(0, rgba('#d5f6ff', 0.44 * b)); lg.addColorStop(0.34, rgba('#80dcff', 0.25 * b)); lg.addColorStop(0.6, rgba('#408fd7', 0.21 * b)); lg.addColorStop(1, rgba('#173d8e', 0.34 * b));
      }
      ctx.fillStyle = lg; MV.poly(ctx, shape); ctx.fill();
      // 左、右切面
      ctx.save(); MV.poly(ctx, shape); ctx.clip();
      const lf = ctx.createLinearGradient(c.cx - w, topY, apexX, baseY);
      lf.addColorStop(0, rgba(cold ? '#bfe5fa' : '#f3fdff', 0.32 * b)); lf.addColorStop(0.55, rgba(cold ? '#76bdea' : '#a5e9ff', 0.11 * b)); lf.addColorStop(1, rgba('#72c6ee', 0.02));
      ctx.fillStyle = lf; MV.poly(ctx, [apex, shL, bL, bot, [c.cx - w * 0.12, baseY - 4]], true); ctx.fill();
      const rf = ctx.createLinearGradient(apexX, topY, c.cx + w, baseY);
      rf.addColorStop(0, rgba('#d2f3ff', 0.13 * b)); rf.addColorStop(0.55, rgba(cold ? '#163f83' : '#183a81', 0.2 * b)); rf.addColorStop(1, rgba(cold ? '#071e4a' : '#0a1d54', 0.38 * b));
      ctx.fillStyle = rf; MV.poly(ctx, [apex, shR, bR, bot, [c.cx + w * 0.1, baseY + 1]], true); ctx.fill();
      // 棱镜内部折射出的极光
      const aur = ctx.createLinearGradient(c.cx, topY + hCur * 0.06, c.cx, baseY);
      const cols = cold ? ['#63c4ef', '#5e8ddd', '#71b5e8', '#88d6f5'] : ['#72f0e8', '#a58cff', '#ff91d2', '#ffdfa1'];
      aur.addColorStop(0, rgba(cols[0], 0.16 * b * (1 - cold * 0.55))); aur.addColorStop(0.38, rgba(cols[1], 0.13 * b * (1 - cold * 0.6))); aur.addColorStop(0.7, rgba(cols[2], 0.1 * b * (1 - cold * 0.72))); aur.addColorStop(1, rgba(cols[3], 0.02));
      ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = aur; ctx.fillRect(c.cx - w - 2, topY - 2, w * 2 + 4, hCur + 30);
      // 内部切线与反光
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = rgba('#f4fcff', 0.57 * b); ctx.lineWidth = 1.45;
      ctx.beginPath(); ctx.moveTo(apex[0], apex[1]); ctx.lineTo(c.cx + w * 0.08, baseY + 14); ctx.stroke();
      ctx.strokeStyle = rgba('#dff8ff', 0.26 * b); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(shL[0] + w * 0.07, shL[1]); ctx.lineTo(lerp(shL[0], apexX, 0.22), lerp(shL[1], baseY, 0.6)); ctx.lineTo(c.cx - w * 0.1, baseY - 6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(shR[0] - w * 0.06, shR[1]); ctx.lineTo(lerp(shR[0], c.cx, 0.18), lerp(shR[1], baseY, 0.62)); ctx.lineTo(c.cx + w * 0.21, baseY - 4); ctx.stroke();
      const gl = ctx.createLinearGradient(c.cx - w * 0.45, topY + hCur * 0.12, c.cx - w * 0.12, topY + hCur * 0.6);
      gl.addColorStop(0, rgba('#ffffff', 0.22 * b)); gl.addColorStop(1, rgba('#ffffff', 0));
      ctx.fillStyle = gl; MV.poly(ctx, [[apex[0] - w * 0.1, apex[1] + hCur * 0.08], [c.cx - w * 0.3, topY + hCur * 0.4], [c.cx - w * 0.09, topY + hCur * 0.64], [apex[0] + w * 0.08, apex[1] + hCur * 0.23]], true); ctx.fill();
      ctx.restore();
      // 轮廓高光
      ctx.strokeStyle = rgba(cold ? '#c5eaff' : '#e8fcff', (0.42 + 0.2 * c.hue) * b); ctx.lineWidth = 1.25; ctx.lineJoin = 'round';
      MV.poly(ctx, shape); ctx.stroke();
      ctx.strokeStyle = rgba('#ffffff', 0.28 * b); ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(apex[0], apex[1] + 2); ctx.lineTo(shL[0], shL[1]); ctx.stroke();
      // 峰顶闪光
      if (c.z > 22 && c.top < 500) glow(ctx, cold ? 'ice' : 'amber', apex[0], apex[1], 26 + 22 * beat.beat, 0.18 * b);
    }
    ctx.restore();
    // 半透明几何春花
    if (opt.flowers > 0.01) {
      const flowerList = opt.lite >= 2 ? GLAC.flowers.slice(0, 4) : opt.lite === 1 ? GLAC.flowers.slice(0, 6) : GLAC.flowers;
      for (const f of flowerList) {
        const sc = clamp((opt.flowers - f.delay * 0.62) / 0.52);
        drawFlower(ctx, f, easeOut(sc), time, { cold });
      }
    }
    // 盘旋的双色光流
    drawHelix(ctx, time, low, { helix: opt.helix, cold, N: opt.lite >= 2 ? 46 : opt.lite === 1 ? 64 : 84 });
    // 纷飞的光之书页
    if (opt.pages > 0.01) {
      const stepP = opt.lite >= 2 ? 4 : opt.lite === 1 ? 2 : 1;
      for (let pi = 0; pi < GLAC.pages.length; pi += stepP) drawPage(ctx, GLAC.pages[pi], time, opt.pages, 1 - cold * 0.5);
    }
    // 随手落下的标点：每一粒都是一次小小的宇宙诞生
    drawPunctuation(ctx, time, { punct: opt.punct, cold });
    // 悬浮的碎光
    if (opt.growth > 0.3) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let ti = 0; ti < GLAC.twinkles.length; ti += (opt.lite >= 1 ? 2 : 1)) {
        const s = GLAC.twinkles[ti];
        const a = Math.pow(0.5 + 0.5 * Math.sin(time * s.sp + s.p), 3) * smooth(0.3, 0.85, opt.growth) * (1 - cold * 0.6);
        if (a < 0.02) continue;
        ctx.fillStyle = rgba(s.c === 0 ? '#ffe3ac' : s.c === 1 ? '#b6efff' : '#ffd0de', a * 0.75);
        ctx.beginPath(); ctx.arc(s.x, s.y - (time * 2) % 20, s.s, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
  };

  /* ── 第一幕主绘制 ───────────────────────────────────────── */
  MV.drawSummer = function (ctx, t) {
    const p = summerPalette(t);
    drawSummerSky(ctx, t, p);
    const growth = smooth(19.35, 29.1, t);
    const flowers = smooth(29.7, 39.8, t);
    const pages = smooth(27.4, 32.4, t) * (0.65 + 0.35 * smooth(33, 39, t));
    const helix = smooth(27.2, 35.0, t);
    // 镜面般的冰面
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    const floor = ctx.createLinearGradient(0, 850, 0, H);
    floor.addColorStop(0, rgba(p.night > 0.6 ? '#1f5d89' : '#fff1d9', 0.05 + 0.05 * (1 - p.night)));
    floor.addColorStop(0.42, rgba(p.night > 0.6 ? '#4c9fc8' : '#ffd5a4', 0.07));
    floor.addColorStop(1, rgba('#12283f', 0));
    ctx.fillStyle = floor; ctx.fillRect(0, 850, W, 230);
    ctx.restore();
    MV.drawGlacier(ctx, t, { growth, cold: 0, flowers, pages, helix, punct: 1, aurora: 1, brightness: 1 });
    // 冰面上的碎光倒影
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 18; i++) {
      const x = 420 + i * 63 + Math.sin(t * 0.6 + i) * 12;
      const a = (0.09 + 0.1 * p.night + 0.08 * MV.beatAt(t).beat) * smooth(24, 31, t) * (1 - smooth(48.6, 50.6, t));
      ctx.fillStyle = rgba(i % 3 === 0 ? '#ffd596' : '#9cdcff', a);
      ctx.fillRect(x, 928 + (i % 4) * 9, 22 + (i % 5) * 10, 1.2);
    }
    ctx.restore();
    // 冰面的声纹倒影：原曲波形落在镜面冰层上，随夜色由琥珀渐变成冰蓝
    if (MV.WAVE && MV.audioSource !== 'custom') {
      const wf = smooth(22.0, 26.5, t) * (1 - smooth(48.0, 50.4, t));
      if (wf > 0.002) {
        const fi = MV.waveFrameAt(t), base = fi * MV.WAVE.cols;
        const x0 = 350, x1 = 1570, y0 = 1005;
        const warmC = mixHex('#9b5c2d', '#ffd391', p.night);
        const midC = mixHex('#7b6258', '#ffa1bc', p.night);
        const coolC = mixHex('#2e7896', '#9fe8ff', p.night);
        const gr = ctx.createLinearGradient(x0, 0, x1, 0);
        gr.addColorStop(0, rgba(warmC, 0.95)); gr.addColorStop(.52, rgba(midC, 0.95)); gr.addColorStop(1, rgba(coolC, 0.95));
        ctx.save();
        ctx.globalCompositeOperation = p.night > .45 ? 'lighter' : 'source-over';
        ctx.strokeStyle = p.night > .45 ? 'rgba(185,233,255,.2)' : 'rgba(83,62,48,.16)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x0, y0 + .5); ctx.lineTo(x1, y0 + .5); ctx.stroke();
        const step = (x1 - x0) / (MV.WAVE.cols - 1);
        ctx.beginPath();
        for (let k = 0; k < MV.WAVE.cols; k++) {
          const v = (MV.WAVE.wave[base + k] - 128) / 127;
          const amp = Math.max(1.0, Math.abs(v) * (17 + 12 * p.night));
          const px = x0 + k * step;
          ctx.moveTo(px, y0 - amp); ctx.lineTo(px, y0 + amp);
        }
        ctx.lineCap = 'round'; ctx.lineWidth = 2.6; ctx.strokeStyle = gr;
        ctx.globalAlpha = wf * (0.76 + 0.22 * p.night);
        ctx.shadowColor = p.night > .45 ? 'rgba(255,188,116,.55)' : 'rgba(103,80,57,.35)';
        ctx.shadowBlur = p.night > .45 ? 10 : 4;
        ctx.stroke();
        ctx.restore();
      }
    }
    // 前景的尘埃与空中的小光点
    ctx.save();
    const dust = MV.TABLES.dust;
    for (let i = 0; i < dust.length; i++) {
      const d = dust[i];
      const x = mod(d.x + d.vx * t, W), y = mod(d.y + d.vy * t, H);
      const a = d.a * (0.4 + 0.6 * p.night) * (0.6 + 0.4 * Math.sin(t * 0.7 + d.p));
      ctx.fillStyle = rgba(i % 3 === 0 ? '#ffe0aa' : '#d3ecff', a);
      ctx.beginPath(); ctx.arc(x, y, d.s * 0.7, 0, TAU); ctx.fill();
    }
    ctx.restore();
    // 章节印签
    MV.chapterMark(ctx, t, MV.SCENES[1], true);
  };

  /* 供第二幕屏幕中的微缩世界调用 */
  MV.drawSummerSkyLite = function (ctx, t) { drawSummerSky(ctx, t, summerPalette(t)); };
  MV.summerPalette = summerPalette;
  MV.drawStarChart = drawStarChart;
  MV.drawAstrolabe = drawAstrolabe;
})();
