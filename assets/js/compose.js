/* ═══════════════════════════════════════════════════════════════════════
   75 · 一镜到底：把十个章节接成同一条呼吸
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const MV = window.MV;
  const { W, H, CX, CY, U, C, TAU } = MV;
  const { clamp, smooth, easeInOut } = U;
  const { rgba } = C;

  function withAlpha(ctx, a, fn) {
    if (a <= 0.002) return;
    ctx.save(); ctx.globalAlpha = a; fn(); ctx.restore();
  }

  MV.renderFrame = function (ctx, t) {
    MV.songTime = t;
    ctx.save();
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#02050a'; ctx.fillRect(0, 0, W, H);

    /* 序章 → 第一幕：白纸被晨光自然洇开 */
    if (t < 20.75) {
      MV.drawPrologue(ctx, t);
      if (t >= 19.05) withAlpha(ctx, smooth(19.15, 20.6, t), () => MV.drawSummer(ctx, t));
    } else if (t < 51.35) {
      /* 第一幕 → 第二幕：镜头倒退出屏幕里面的盛夏 */
      MV.drawSummer(ctx, t);
      if (t >= 49.3) withAlpha(ctx, smooth(49.5, 51.3, t), () => MV.drawHover(ctx, t));
    } else if (t < 70.2) {
      MV.drawHover(ctx, t);
    }
    /* 第二幕 → 第三幕：现实褪成夜色，方框坠入宏大的虚空 */
    if (t >= 70.2 && t < 73.15) {
      if (t < 73.1) withAlpha(ctx, 1 - smooth(70.6, 72.7, t), () => MV.drawHover(ctx, t));
      withAlpha(ctx, smooth(70.55, 72.7, t), () => MV.drawFirstChorus(ctx, t));
    }

    /* 第三幕 → 第四幕：坠入绿色指示灯的微光里 */
    if (t >= 73.15 && t < 102.9) {
      if (t < 102.65) withAlpha(ctx, 1 - smooth(100.85, 102.6, t), () => MV.drawFirstChorus(ctx, t));
      else MV.drawFirstChorus(ctx, t);
    }
    if (t >= 100.85 && t < 102.65) withAlpha(ctx, smooth(100.9, 102.65, t), () => MV.drawStandby(ctx, t));
    else if (t >= 102.65 && t < 116.35) MV.drawStandby(ctx, t);

    /* 第四幕 → 第五幕：镜头沉入下一层，日志像雪落下来 */
    if (t >= 116.35 && t < 118.75) {
      const p = smooth(116.35, 118.75, t);
      ctx.save(); ctx.translate(0, -95 * p);
      withAlpha(ctx, 1, () => MV.drawStandby(ctx, t));
      ctx.restore();
      ctx.save(); ctx.translate(0, 80 * (1 - p));
      withAlpha(ctx, p, () => MV.drawOverwrite(ctx, t));
      ctx.restore();
    } else if (t >= 118.75 && t < 182.25) {
      if (t < 177.03) MV.drawOverwrite(ctx, t);
    }

    /* 第五幕 → 第六幕：一道纯白的擦拭，自天而降 */
    if (t >= 177.03) {
      const p = easeInOut(smooth(177.05, 182.25, t));
      if (t < 182.25) {
        // 擦过的地方：旧的服务器碑林与永存的晶块还留在白光的下面
        const yBound = p * (H + 260) - 130;
        if (yBound >= H - 1) {
          MV.drawDissolution(ctx, t);
        } else {
          MV.drawOverwrite(ctx, t);
          if (yBound > 0) {
            ctx.save(); ctx.beginPath(); ctx.rect(0, yBound, W, H - yBound + 1); ctx.clip();
            MV.drawDissolution(ctx, t);
            ctx.restore();
          }
          MV.drawWipeBand(ctx, t);
        }
      } else {
        MV.drawDissolution(ctx, t);
      }
    }

    /* 第六幕 → 第七幕：白光从中心收成一个圆，镜头穿过它落入宇宙 */
    if (t >= 199.12 && t < 201.42) {
      const p = easeInOut(smooth(199.12, 201.42, t));
      const radius = p * 1400;
      if (t < 201.42) MV.drawDissolution(ctx, t);
      ctx.save(); ctx.beginPath(); ctx.arc(CX, 548, radius, 0, Math.PI * 2); ctx.clip();
      MV.drawCacheZero(ctx, t);
      ctx.restore();
      // 光圈边缘：被推开的白色涟漪
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = rgba('#ffffff', (1 - p) * 0.7); ctx.lineWidth = 10 * (1 - p) + 1.5;
      ctx.beginPath(); ctx.arc(CX, 548, radius, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = rgba('#bfe6ff', (1 - p) * 0.38); ctx.lineWidth = 28 * (1 - p) + 1;
      ctx.beginPath(); ctx.arc(CX, 548, radius + 18, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    } else if (t >= 201.42 && t < 223.6) {
      MV.drawCacheZero(ctx, t);
    }

    /* 第七幕 → 第八幕：超新星的光海退潮，沉入深海的字符沙 */
    if (t >= 223.6 && t < 226.62) {
      const a = smooth(224.3, 226.6, t);
      // 先画正在退潮的海，再把还没有熄灭的宇宙覆在上方，直到它沉没
      withAlpha(ctx, 1, () => MV.drawSilence(ctx, t));
      withAlpha(ctx, 1 - a, () => MV.drawCacheZero(ctx, t));
    } else if (t >= 226.62 && t < 246.6) {
      MV.drawSilence(ctx, t);
    }

    /* 第八幕 → 尾声：整片夜空被向上抽离，白昼从底部潮水般升起 */
    if (t >= 243.75 && t < 245.95) {
      const p = easeInOut(smooth(243.75, 245.95, t));
      ctx.save(); ctx.translate(0, -130 * p); MV.drawSilence(ctx, t); ctx.restore();
      // 被抽离后，底部露出的白
      ctx.fillStyle = '#f7faf9'; ctx.fillRect(0, H - 130 * p - 2, W, 130 * p + 4);
      const yBound = p * (H + 80) - 60;
      if (yBound >= H - 1) MV.drawCoda(ctx, t);
      else if (yBound > 0) {
        ctx.save(); ctx.beginPath(); ctx.rect(0, yBound, W, H - yBound + 1); ctx.clip();
        MV.drawCoda(ctx, t);
        ctx.restore();
      }
      // 交界处：一道温柔的白光
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(0, yBound - 90, 0, yBound + 40);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.55, 'rgba(255,252,241,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, yBound - 90, W, 140);
      ctx.restore();
    } else if (t >= 245.95) {
      MV.drawCoda(ctx, t);
    }
    ctx.restore();
  };

  /* 供后处理读取：色散、泛光随章节克制变化 */
  MV.postParams = function (t) {
    let aberration = 0.00095, bloom = 0.62, grain = 0.035, exposure = 1.0, vignette = 0.2;
    if (t < 19.2) { aberration = 0.0013; bloom = 0.38; vignette = 0.07; grain = 0.026; }
    else if (t < 49.6) { aberration = 0.0011; bloom = 0.64; grain = 0.034; vignette = 0.22; }
    else if (t < 72.0) { aberration = 0.0012; bloom = 0.56; grain = 0.032; vignette = 0.2; }
    else if (t < 100.8) { aberration = 0.00115 + (MV.clickAmp ? MV.clickAmp(t) * 0.0048 : 0); bloom = 0.8; grain = 0.034; vignette = 0.26; }
    else if (t < 117.4) { aberration = 0.00105; bloom = 0.7; grain = 0.036; vignette = 0.27; }
    else if (t < 177.0) { aberration = 0.0010; bloom = 0.58; grain = 0.035; vignette = 0.23; }
    else if (t < 199.0) { aberration = 0.00075; bloom = 0.3; grain = 0.026; vignette = 0.11; exposure = 0.99; }
    else if (t < 224.3) {
      const b = t >= 221.53 ? Math.exp(-(t - 221.53) * 0.75) : 0;
      aberration = 0.0011 + b * 0.0010; bloom = 0.67 + b * 0.13; grain = 0.032; vignette = 0.25; exposure = 0.99 + b * 0.025;
    } else if (t < 245.4) { aberration = 0.0010; bloom = 0.6; grain = 0.036; vignette = 0.24; }
    else { aberration = 0.0013; bloom = 0.32; grain = 0.022; vignette = 0.04; }
    // 片头与尾声的留白：让屏幕边缘出现极细的红蓝色散
    if (t < 20 || t > 245.4) aberration = Math.max(aberration, 0.0015);
    // 画作入画的段落：克制的泛光，保留原画色彩与线条
    if (t >= 110.8 && t < 116.6) { aberration = 0.0009; bloom = 0.43; grain = 0.031; vignette = 0.27; exposure = 0.985; }
    if (t >= 156.0 && t < 173.0) { aberration = 0.00085; bloom = 0.45; grain = 0.033; vignette = 0.24; exposure = 0.985; }
    return { aberration, bloom, grain, exposure, vignette };
  };
})();
