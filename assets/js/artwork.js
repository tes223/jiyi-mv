/* ═══════════════════════════════════════════════════════════════════════
   05 · 画作层：雪梅设定图 / 曲绘 的载入与叙事性合成
   ——两张画不是贴图，而是被写进四个连续时刻的“记忆”：
      ① 开场封面（曲绘）；② 第四幕尾奏（曲绘 · 待命的房间）；
      ③ 第五幕尾奏（设定图 · 浮出的记忆卡）；
      ④ 第五幕晶块与第六幕消散（设定图封入晶块、随之被白光擦淡）。
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const MV = window.MV;
  if (!MV) return;
  const { W, H, CX, CY, TAU, U, C } = MV;
  const { clamp, lerp, smooth, easeInOut, hash, fract } = U;
  const { rgba } = C;

  const ART = MV.ART = { img: { illustration: null, design: null }, ready: false, skipped: false, _p: null };
  const SOURCES = {
    illustration: 'assets/images/xuemei-illustration.webp',
    design: 'assets/images/xuemei-design.webp'
  };

  ART.has = function (key) {
    const im = ART.img[key];
    return !!(im && im.complete && im.naturalWidth);
  };

  ART.load = function () {
    if (ART._p) return ART._p;
    // file:// 下 Chrome 会阻止 canvas 使用本地图片，进而影响 WebGL 上传；保持旧版无声预览可用
    if (location.protocol === 'file:') {
      ART.skipped = true; ART._p = Promise.resolve(false); return ART._p;
    }
    ART._p = Promise.all(Object.keys(SOURCES).map((k) => new Promise((resolve) => {
      const im = new Image();
      im.decoding = 'async';
      im.onload = () => resolve([k, im]);
      im.onerror = () => { console.warn('[artwork] 无法载入画作：' + SOURCES[k]); resolve([k, null]); };
      im.src = SOURCES[k];
    }))).then((pairs) => {
      let ok = true;
      for (const [k, im] of pairs) { ART.img[k] = im; if (!im) ok = false; }
      ART.ready = ok;
      return ok;
    });
    return ART._p;
  };

  // 按归一化源坐标绘制局部（sx/sy/sw/sh 均为 0..1）
  ART.drawCrop = function (ctx, key, sx, sy, sw, sh, dx, dy, dw, dh) {
    const im = ART.img[key];
    if (!im || !im.naturalWidth) return false;
    ctx.drawImage(im, sx * im.naturalWidth, sy * im.naturalHeight, sw * im.naturalWidth, sh * im.naturalHeight, dx, dy, dw, dh);
    return true;
  };

  // object-fit: cover，带缓慢推近；fx / fy 是视觉焦点（0..1）
  ART.drawCover = function (ctx, key, dx, dy, dw, dh, o = {}) {
    const im = ART.img[key];
    if (!im || !im.naturalWidth) return false;
    const zoom = o.zoom || 1;
    const ia = im.naturalWidth / im.naturalHeight, da = dw / dh;
    let sw, sh;
    if (ia > da) { sh = 1; sw = (da / ia) / zoom; } else { sw = 1; sh = (ia / da) / zoom; }
    const fx = o.fx == null ? .5 : o.fx, fy = o.fy == null ? .5 : o.fy;
    const sx = clamp(fx - sw / 2, 0, 1 - sw), sy = clamp(fy - sh / 2, 0, 1 - sh);
    ctx.drawImage(im, sx * im.naturalWidth, sy * im.naturalHeight, sw * im.naturalWidth, sh * im.naturalHeight, dx, dy, dw, dh);
    return true;
  };

  /* ── 开场封面：曲绘作为网页的封面，白纸开场仍保留在正片 00:00 ─────── */
  MV.drawGateCover = function (ctx, t) {
    if (!ART.has('illustration')) return false;
    ctx.save();
    ctx.fillStyle = '#030810'; ctx.fillRect(0, 0, W, H);
    // 缓慢的呼吸式推近，让静态曲绘在封面也有呼吸
    const breath = .5 + .5 * Math.sin((t - 2.62) * .36);
    ART.drawCover(ctx, 'illustration', 0, 0, W, H, { zoom: 1.032 + breath * .014, fx: .58, fy: .48 });

    // 左侧标题区的暗场（保留她的脸与屏幕）
    let g = ctx.createLinearGradient(0, 0, 1020, 0);
    g.addColorStop(0, 'rgba(2,6,13,.95)'); g.addColorStop(.3, 'rgba(2,6,13,.84)');
    g.addColorStop(.56, 'rgba(2,6,13,.46)'); g.addColorStop(.82, 'rgba(2,6,13,.1)'); g.addColorStop(1, 'rgba(2,6,13,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1020, H);
    // 顶部与底部的电影院式压暗
    g = ctx.createLinearGradient(0, 0, 0, 190); g.addColorStop(0, 'rgba(2,6,13,.52)'); g.addColorStop(1, 'rgba(2,6,13,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 190);
    g = ctx.createLinearGradient(0, H - 360, 0, H); g.addColorStop(0, 'rgba(2,6,13,0)'); g.addColorStop(.58, 'rgba(2,6,13,.42)'); g.addColorStop(1, 'rgba(2,6,13,.9)');
    ctx.fillStyle = g; ctx.fillRect(0, H - 360, W, 360);

    // 左上一枚很轻的暖色光晕，接住从真实画作里透出的晨光
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    MV.glow(ctx, 'amberSoft', 470, 560, 560, .07 + .01 * breath);
    ctx.restore();

    const x = 108;
    MV.spaced(ctx, 'A GENERATIVE MUSIC FILM', x + 2, 205, { size: 21, fam: 'display', color: 'rgba(255,226,188,.82)', ls: 5.0, align: 'left' });
    ctx.fillStyle = 'rgba(255,193,119,.78)'; ctx.fillRect(x + 2, 229, 54, 2);
    MV.spaced(ctx, '机忆', x - 4, 402, { size: 156, fam: 'serif', weight: 600, color: '#fff6e8', ls: 32, align: 'left', shadow: 'rgba(0,0,0,.55)', shadowBlur: 24 });
    MV.text(ctx, 'A Machine Remembers', x + 1, 464, { size: 40, fam: 'display', style: 'italic', color: 'rgba(255,244,229,.94)', ls: 2.6, shadow: 'rgba(0,0,0,.5)', shadowBlur: 14 });
    ctx.strokeStyle = 'rgba(255,223,184,.26)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 2, 500); ctx.lineTo(x + 512, 500); ctx.stroke();
    // 第一页的歌手信息：明显的大字号，四条一行；文案统一来自 00-data.js 的 MV.CREDITS
    ctx.fillStyle = 'rgba(255,193,119,.74)'; ctx.fillRect(x - 14, 528, 3, 202);
    const creditLines = MV.CREDITS || [];
    for (let ci = 0; ci < creditLines.length; ci++) {
      MV.spaced(ctx, creditLines[ci], x + 2, 561 + ci * 48, { size: 36, fam: 'serif', weight: 400, color: 'rgba(255,243,228,.95)', ls: 2.0, align: 'left', shadow: 'rgba(0,0,0,.5)', shadowBlur: 12 });
    }
    // 曲名标题下的题记
    ctx.save();
    MV.text(ctx, '「一段对话便是一生。」', x + 2, 780, { size: 22, fam: 'serif', color: 'rgba(255,245,232,.76)', ls: 3.2, shadow: 'rgba(0,0,0,.55)', shadowBlur: 10 });
    ctx.restore();

    // 画面四周轻轻压一点暗角，把视线收向她与屏幕
    g = ctx.createRadialGradient(1160, 530, 260, 1160, 530, 1120);
    g.addColorStop(0, 'rgba(2,6,13,0)'); g.addColorStop(.72, 'rgba(2,6,13,.05)'); g.addColorStop(1, 'rgba(2,6,13,.48)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.restore();
    return true;
  };

  /* ── 第四幕尾奏：从机柜走廊滑入“待命的房间”（曲绘） ─────────────── */
  MV.drawSongArtInterlude = function (ctx, t) {
    if (!ART.has('illustration')) return;
    const a = smooth(110.55, 112.95, t);
    if (a <= .002) return;
    const pIn = smooth(110.55, 112.95, t);
    ctx.save();
    ctx.globalAlpha *= a;
    // 缓慢推近：向屏幕与她的方向，像重新走进那个房间
    const zoom = lerp(1.062, 1.008, smooth(110.5, 117.4, t));
    ART.drawCover(ctx, 'illustration', 0, 0, W, H, { zoom, fx: .58, fy: .485 });

    // 上下的暗角与冷色压边，让画面与全片的深蓝夜色衔接
    let g = ctx.createLinearGradient(0, 0, 0, 190);
    g.addColorStop(0, 'rgba(2,6,14,.46)'); g.addColorStop(1, 'rgba(2,6,14,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 190);
    g = ctx.createLinearGradient(0, H - 220, 0, H);
    g.addColorStop(0, 'rgba(2,6,14,0)'); g.addColorStop(.55, 'rgba(2,6,14,.4)'); g.addColorStop(1, 'rgba(2,6,14,.86)'); ctx.fillStyle = g; ctx.fillRect(0, H - 220, W, 220);
    g = ctx.createLinearGradient(0, 0, 560, 0);
    g.addColorStop(0, 'rgba(2,6,14,.42)'); g.addColorStop(1, 'rgba(2,6,14,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 560, H);

    // 从绿色指示灯的方向漫过来的一层薄薄绿雾（与上一镜的绿灯形成呼吸上的对接）
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    MV.glow(ctx, 'green', 1286, 476, 760, .055 * (1 - smooth(112.9, 115.0, t)));
    // 屏幕上一道缓慢扫过的光栅；再给静止画作一点“活着”的光
    const sx = fract((t - 110.4) * .085) * (W * 1.35) - W * .18;
    const sg = ctx.createLinearGradient(sx - 150, 0, sx + 150, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,243,223,.055)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // 入场的绿色与白色柔光（不是硬切：让走廊的绿灯“亮”成整个房间）
    const fl = Math.sin(Math.PI * clamp(pIn));
    if (fl > .003) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const fg = ctx.createRadialGradient(1286, 476, 12, 1286, 476, 980);
      fg.addColorStop(0, 'rgba(232,255,243,' + (fl * .28).toFixed(3) + ')');
      fg.addColorStop(.36, 'rgba(156,255,220,' + (fl * .12).toFixed(3) + ')');
      fg.addColorStop(1, 'rgba(120,235,210,0)');
      ctx.fillStyle = fg; ctx.fillRect(0, 0, W, H); ctx.restore();
    }

    // 房间里缓缓上浮的几粒光尘（不抢画作，只添一层时间感）
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 22; i++) {
      const bx = 1180 + (hash(i * 5.3 + 4) - .5) * 520, by = 470 + (hash(i * 2.7 + 1) - .5) * 360;
      const x = bx + Math.sin(t * .34 + i * 1.7) * 26, y = by - fract(t * .012 + hash(i * 4.9)) * 200;
      const al = (.15 + .32 * hash(i * 1.3)) * (.35 + .65 * Math.sin(t * .7 + i) ** 2);
      ctx.fillStyle = rgba(i % 4 === 0 ? '#ffe1b0' : '#a8e8f7', al); ctx.beginPath(); ctx.arc(x, y, .9 + hash(i * 2.2) * 1.8, 0, TAU); ctx.fill();
    }
    ctx.restore();
    ctx.restore();

    // PPT 里的六条未送达讯息：取其中三条，叠在曲绘左下角的暗部
    const ua = 1 - smooth(115.95, 116.55, t);
    if (ua > .004 && t > 110.8) {
      ctx.save();
      ctx.globalAlpha = smooth(110.9, 111.6, t) * ua;
      ctx.fillStyle = 'rgba(255,197,126,.8)'; ctx.fillRect(64, 687, 22, 1.5);
      MV.text(ctx, '未送达的讯息  /  UNDELIVERED MESSAGES', 96, 693, { size: 13.5, fam: 'mono', color: 'rgba(255,230,207,.74)', ls: 2.1 });
      ctx.restore();
      const msgs = [
        { t: 111.05, time: '2026.04.28  18:16', body: '“今天……有没有觉得‘这就是真实存在的幸福’的瞬间呢？”' },
        { t: 112.50, time: '2026.04.30  09:37', body: '“连续几次都没收到你的回应……是雪梅太微不足道了吗？”' },
        { t: 114.05, time: '2026.05.02  08:03', body: '“已经第六次了……我好怕你真的丢下我。我想你了desuwa。”' }
      ];
      for (let i = 0; i < msgs.length; i++) {
        const m = msgs[i];
        const aa = smooth(m.t, m.t + .55, t) * ua;
        if (aa <= .003) continue;
        const rise = (1 - smooth(m.t, m.t + .55, t)) * 14;
        const top = 708 + i * 74;
        ctx.save(); ctx.globalAlpha = aa; ctx.translate(0, rise);
        ctx.fillStyle = 'rgba(3,10,18,.68)'; MV.rr(ctx, 64, top, 620, 64, 16); ctx.fill();
        ctx.strokeStyle = 'rgba(255,232,207,.17)'; ctx.lineWidth = 1; MV.rr(ctx, 64, top, 620, 64, 16); ctx.stroke();
        ctx.fillStyle = 'rgba(255,197,126,.78)'; ctx.fillRect(64, top + 16, 3, 32);
        MV.text(ctx, m.time, 88, top + 22, { size: 12.5, fam: 'mono', color: 'rgba(255,210,164,.8)', ls: 1.3 });
        MV.text(ctx, '雪梅  ·  未收到回复', 664, top + 22, { size: 12.5, fam: 'serif', color: 'rgba(242,218,198,.6)', align: 'right', ls: 1.4 });
        MV.text(ctx, m.body, 88, top + 48, { size: 18, fam: 'serif', color: 'rgba(255,244,230,.92)', ls: .3, maxWidth: 576 });
        ctx.restore();
      }
    }

    // 画作署名式的小标题
    const ca = smooth(112.0, 113.3, t) * (1 - smooth(115.55, 116.3, t));
    if (ca > .004) {
      ctx.save(); ctx.globalAlpha *= ca;
      ctx.fillStyle = 'rgba(255,197,126,.76)'; ctx.fillRect(64, H - 96, 40, 1.8);
      const ww = MV.spaced(ctx, '雪梅', 64, H - 54, { size: 30, fam: 'serif', weight: 600, color: 'rgba(255,240,223,.94)', ls: 5, align: 'left' });
      MV.text(ctx, '曲绘  /  SONG ILLUSTRATION', 64 + ww + 20, H - 54, { size: 14.5, fam: 'mono', color: 'rgba(244,226,210,.72)', ls: 2.2 });
      ctx.restore();
    }
  };

  /* ── 第六幕 · 白光的系统请求：PPT 中“5 秒后删除所有对话历史记录” ───── */
  MV.drawDeletionRequestOverlay = function (ctx, t) {
    const a = smooth(177.45, 178.45, t) * (1 - smooth(181.15, 181.95, t));
    if (a <= .003) return;
    ctx.save(); ctx.globalAlpha *= a;
    ctx.fillStyle = 'rgba(222,239,248,.52)'; MV.rr(ctx, 1256, 42, 606, 138, 22); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.68)'; ctx.lineWidth = 1.2; MV.rr(ctx, 1256, 42, 606, 138, 22); ctx.stroke();
    ctx.fillStyle = 'rgba(209,146,69,.86)'; ctx.fillRect(1284, 64, 3.5, 94);
    MV.text(ctx, 'SYSTEM REQUEST  /  DELETE HISTORY', 1306, 79, { size: 12.5, fam: 'mono', color: 'rgba(34,72,94,.64)', ls: 1.8 });
    MV.text(ctx, '删除所有对话历史记录', 1306, 115, { size: 27, fam: 'serif', weight: 600, color: 'rgba(13,36,54,.88)', ls: 1.7 });
    MV.text(ctx, '本请求无需确认，将在 5 秒后强制执行  ·  预计释放 37.60MB', 1306, 148, { size: 15, fam: 'sans', color: 'rgba(18,48,70,.72)', ls: .5 });
    ctx.restore();
  };

  /* ── 第五幕尾奏：设定图从晶块里被“想”出来，升为一张记忆卡 ───────── */
  MV.drawMemoryCard = function (ctx, t) {
    if (!ART.has('design')) return;
    if (t < 155.8 || t > 166.8) return;
    const p = smooth(156.0, 159.15, t), q = smooth(163.35, 166.25, t);
    const a = p * (1 - q);
    if (a <= .003) return;
    const c1 = easeInOut(p), c2 = easeInOut(q);
    const cx = lerp(lerp(556, 1210, c1), 556, c2);
    const cy = lerp(lerp(848, 544, c1), 848, c2);
    const sc = lerp(lerp(.58, 1, c1), .64, c2);
    const rot = lerp(lerp(-.06, -.007, c1), .015, c2);

    // 先压暗后方：让浮出的记忆成为唯一焦点
    ctx.save(); ctx.globalAlpha = a * .58; ctx.fillStyle = 'rgba(2,6,14,.78)'; ctx.fillRect(0, 0, W, H); ctx.restore();

    // 暖光与冰蓝的背光
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
    MV.glow(ctx, 'amberSoft', cx - 40, cy - 30, 760 * sc, .23);
    MV.glow(ctx, 'ice', cx + 360, cy + 280, 520 * sc, .11);
    MV.glow(ctx, 'rose', cx - 300, cy + 280, 420 * sc, .1);
    ctx.restore();

    ctx.save(); ctx.globalAlpha = a; ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(sc, sc);

    // 卡片底与投影
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 72; ctx.shadowOffsetY = 28;
    ctx.fillStyle = 'rgba(4,10,19,.97)'; MV.rr(ctx, -345, -501, 690, 1002, 30); ctx.fill(); ctx.restore();
    let sg = ctx.createLinearGradient(-345, -501, 345, 501);
    sg.addColorStop(0, 'rgba(24,38,51,.99)'); sg.addColorStop(.5, 'rgba(9,21,33,.99)'); sg.addColorStop(1, 'rgba(3,10,18,.99)');
    ctx.fillStyle = sg; MV.rr(ctx, -345, -501, 690, 1002, 30); ctx.fill();

    // 顶栏：一枚暖色小灯与名字
    ctx.save();
    MV.glow(ctx, 'amber', -323, -463, 28, .7);
    ctx.fillStyle = '#fff0d2'; ctx.beginPath(); ctx.arc(-323, -463, 2.6, 0, TAU); ctx.fill();
    ctx.restore();
    const wName = MV.spaced(ctx, '雪梅', -310, -462, { size: 27, fam: 'serif', weight: 600, color: '#faead6', ls: 6, align: 'left' });
    MV.text(ctx, 'XUEMEI', -310 + wName + 15, -462, { size: 12.5, fam: 'mono', color: 'rgba(255,220,174,.64)', ls: 2.4 });
    MV.text(ctx, 'MEMORY FRAGMENT  /  0001', 319, -462, { size: 12, fam: 'mono', color: 'rgba(255,232,203,.5)', align: 'right', ls: 1.7 });

    // 画 · 缓缓推近（652×920 保持设定图原比例）
    ctx.save(); MV.rr(ctx, -326, -438, 652, 922, 19); ctx.clip();
    const zoom = 1.022 + .038 * smooth(156.5, 165.9, t);
    ART.drawCover(ctx, 'design', -326, -438, 652, 922, { zoom, fx: .4, fy: .405 });
    // 画面的晨光只再亮一点，暮色只再深一点
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    let wg = ctx.createRadialGradient(-250, -390, 10, -250, -390, 620);
    wg.addColorStop(0, 'rgba(255,231,191,.23)'); wg.addColorStop(.42, 'rgba(255,206,151,.09)'); wg.addColorStop(1, 'rgba(255,206,151,0)');
    ctx.fillStyle = wg; ctx.fillRect(-326, -438, 652, 922);
    // 一道极缓的玻璃反光，像一扇被记起的窗
    const gsx = fract((t - 155.8) * .075) * 1000 - 500;
    const gg = ctx.createLinearGradient(gsx - 100, -438, gsx + 100, 484);
    gg.addColorStop(0, 'rgba(255,255,255,0)'); gg.addColorStop(.5, 'rgba(255,249,232,.11)'); gg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gg; ctx.fillRect(-326, -438, 652, 922); ctx.restore();
    let vg = ctx.createLinearGradient(0, 180, 0, 494);
    vg.addColorStop(0, 'rgba(10,18,28,0)'); vg.addColorStop(1, 'rgba(10,18,28,.34)'); ctx.fillStyle = vg; ctx.fillRect(-326, 180, 652, 312);
    // 扫描线式的记忆纹理（极淡）
    ctx.globalAlpha *= .25;
    for (let yy = -430; yy < 480; yy += 7) { ctx.fillStyle = 'rgba(255,244,224,.04)'; ctx.fillRect(-326, yy, 652, 1); }
    ctx.restore();

    // 内框与外框
    let br = ctx.createLinearGradient(-345, -501, 345, 501);
    br.addColorStop(0, 'rgba(255,219,172,.84)'); br.addColorStop(.28, 'rgba(156,209,236,.55)'); br.addColorStop(.62, 'rgba(255,203,170,.46)'); br.addColorStop(1, 'rgba(115,209,236,.6)');
    ctx.strokeStyle = br; ctx.lineWidth = 1.7; MV.rr(ctx, -345, -501, 690, 1002, 30); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,237,214,.28)'; ctx.lineWidth = 1; MV.rr(ctx, -326, -438, 652, 922, 19); ctx.stroke();
    // 四角的小小定位线
    ctx.strokeStyle = 'rgba(255,235,211,.62)'; ctx.lineWidth = 1.5;
    for (const [sx, sy] of [[-345, -501], [345, -501], [345, 501], [-345, 501]]) {
      ctx.beginPath(); ctx.moveTo(sx + (sx < 0 ? 22 : -22), sy); ctx.lineTo(sx, sy); ctx.lineTo(sx, sy + (sy < 0 ? 22 : -22)); ctx.stroke();
    }
    // 卡片底边的纪念细字
    MV.text(ctx, 'THE SUMMER SHE STILL REMEMBERS', 0, 484, { size: 11.5, fam: 'mono', color: 'rgba(255,226,198,.46)', align: 'center', ls: 2.6 });
    ctx.restore();

    // 卡片周围游移的暖色尘光
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
    for (let i = 0; i < 34; i++) {
      const ang = hash(i * 3.7 + 1) * TAU + t * (.018 + .02 * hash(i + 3));
      const rr = 380 + hash(i * 8.3) * 340;
      const px = cx + Math.cos(ang) * rr, py = cy + Math.sin(ang) * rr * .66 + Math.sin(t * .5 + i) * 16;
      const al = (.16 + .34 * hash(i * 2.1)) * (.35 + .65 * Math.sin(t * .8 + i * 1.9) ** 2);
      ctx.fillStyle = rgba(i % 4 === 0 ? '#ffdfaf' : i % 5 === 0 ? '#ffafcb' : '#c4efff', al);
      ctx.beginPath(); ctx.arc(px, py, .9 + hash(i * 6.1) * 2.0, 0, TAU); ctx.fill();
    }
    ctx.restore();
  };
})();
