/* ═══════════════════════════════════════════════════════════════════════
   70 · 动态歌词：打字机、悬停重影、字节尾迹
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const MV = window.MV;
  const { W, H, CX, CY, TAU, U, C } = MV;
  const { clamp, lerp, smooth, hash, fract, easeOut } = U;
  const { rgba, hexRGB } = C;
  const text = (...a) => MV.text(...a);

  let measure = null;
  function getMeasure() {
    if (!measure) { const c = document.createElement('canvas'); c.width = c.height = 8; measure = c.getContext('2d'); }
    return measure;
  }

  function prepareLine(L) {
    const m = getMeasure();
    const size = L.size || 46, fam = MV.FONT.serif, weight = L.weight || 500;
    const track = L.track == null ? (L.mode === 'hover' ? 2.4 : 1.3) : L.track;
    m.font = weight + ' ' + size + 'px ' + fam;
    const rows = [];
    let ci = 0;
    const rowsIn = L.rows && L.rows.length ? L.rows : [L.text];
    for (let r = 0; r < rowsIn.length; r++) {
      const chs = Array.from(rowsIn[r]);
      const widths = chs.map((ch) => m.measureText(ch).width);
      const rowW = widths.reduce((a, b) => a + b, 0) + Math.max(0, chs.length - 1) * track;
      let cur = L.align === 'center' ? L.x - rowW / 2 : L.align === 'right' ? L.x - rowW : L.x;
      const row = { chars: [], width: rowW, baseline: L.y + r * (L.gap || 66), y: L.y + r * (L.gap || 66) };
      for (let k = 0; k < chs.length; k++) {
        row.chars.push({ ch: chs[k], x: cur, w: widths[k], ci: ci++, row: r, k, baseline: row.baseline });
        cur += widths[k] + track;
      }
      rows.push(row);
    }
    L._rows = rows;
    L._total = ci;
    L._track = track;
    const rgb = hexRGB(L.color);
    L._darkText = (rgb[0] * .299 + rgb[1] * .587 + rgb[2] * .114) < 132;
  }
  MV.prepareLyrics = function () {
    const arr = MV.lyrics || MV.LYRICS;
    for (const L of arr) prepareLine(L);
  };

  function drawCharParticles(ctx, L, t, state, floatY) {
    if (L.mode !== 'dust' && L.mode !== 'sink') return;
    if (state.dp <= 0.003) return;
    const down = L.mode === 'sink';
    const rows = L._rows, total = L._total;
    const size = L.size, tail = Math.min(L.tail || 4, total);
    const pcol = L._darkText
      ? ['rgba(47,97,130,', 'rgba(101,140,164,', 'rgba(60,121,153,']
      : (L.t >= 235 ? ['rgba(255,217,162,', 'rgba(255,158,178,', 'rgba(255,182,111,'] : ['rgba(255,220,171,', 'rgba(255,158,184,', 'rgba(178,233,255,']);
    ctx.save();
    for (const row of rows) {
      for (const c of row.chars) {
        const order = total - 1 - c.ci;
        if (order >= tail) continue;
        const local = clamp(state.dp * tail - order, 0, 1);
        if (local <= 0.002) continue;
        // 每个字吐出 11 粒字节，先跟着字的下缘，再被风带走
        const count = 11;
        for (let k = 0; k < count; k++) {
          const h1 = hash(c.ci * 17.37 + k * 7.13 + L.t * .17), h2 = hash(c.ci * 9.21 + k * 11.71 + 5);
          const h3 = hash(c.ci * 3.17 + k * 5.9 + 2);
          const age = local * state.dissolveDur;
          const p = clamp(local * (0.55 + h3 * .55));
          const sx = c.x + h1 * c.w + (Math.sin(age * .7 + k + c.ci) * 8) * p;
          let sy;
          if (down) sy = row.baseline + floatY - size * .82 + h2 * size * .86 + p * (65 + h2 * 110) + age * (8 + h3 * 14);
          else sy = row.baseline + floatY - size * .1 - h2 * size * .8 - p * (55 + h2 * 110) - age * (5 + h3 * 10);
          const dx = (h1 - .5) * (down ? 34 : 60) * p + Math.sin(age * 1.1 + k * 2.2 + c.ci) * 7 * p;
          const px = sx + dx;
          const a = Math.pow(1 - p, 1.25) * (.62 + .3 * h3);
          if (a < .01) continue;
          const sz = (down ? 1.4 : 1.2) + h3 * 2.5 + (L.t >= 235 ? .3 : 0);
          ctx.globalAlpha = 1;
          ctx.fillStyle = pcol[k % 3] + (a * (L._darkText ? .62 : .88)).toFixed(3) + ')';
          if (k % 4 === 0) {
            ctx.save(); ctx.translate(px, sy); ctx.rotate(age * (h2 - .5) * 3 + k); ctx.fillRect(-sz, -sz * .55, sz * 2, sz * 1.1); ctx.restore();
          } else if (k % 5 === 1) {
            // 一粒小小的 0 或 1，成为真正意义上的字节
            const gcol = pcol[k % 3] + (a * (L._darkText ? .68 : .8)).toFixed(3) + ')';
            ctx.fillStyle = gcol;
            MV.setFont(ctx, 9 + Math.round(h3 * 4), 'mono', 400);
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText((k + c.ci) % 2 ? '1' : '0', px, sy);
          } else {
            ctx.beginPath(); ctx.arc(px, sy, sz * .72, 0, TAU); ctx.fill();
          }
        }
      }
    }
    ctx.restore();
  }

  function drawOneLine(ctx, L, t, lightBeat) {
    const elapsed = t - L.t, dur = L.end - L.t;
    if (elapsed < -0.03 || elapsed > dur + 0.04) return;
    const rows = L._rows; if (!rows) return;
    const total = L._total, size = L.size;
    const hover = L.mode === 'hover';
    const dust = L.mode === 'dust', sink = L.mode === 'sink';
    const typewriter = !hover;
    const beat = MV.beatAt(t);
    const pulse = clamp(beat.pulse);
    const chorus = (L.t >= 71.9 && L.t < 101.7) || (L.t >= 199.4 && L.t < 219.3);
    // 打字节奏：整句匀速敲出；末句放慢
    let typeDur = clamp(dur * .25, .85, 2.5);
    if (L.t === 237.0) typeDur = 2.7;
    if (L.t === 224.49) typeDur = 1.9;
    const charDur = typeDur / Math.max(1, total);
    let nVis = total;
    if (typewriter) nVis = elapsed <= 0 ? 0 : clamp(Math.floor(elapsed / charDur) + 1, 0, total);
    // 进入与退出的透明度
    let alpha = hover ? smooth(0, .62, elapsed) * (1 - smooth(dur - .65, dur, elapsed)) : smooth(0, .35, elapsed);
    let floatY = hover ? Math.sin(t * .82 + L.t * .13) * 2.6 : 0;
    let dp = 0, dissolveDur = 1, disStart = dur;
    if (dust || sink) {
      dissolveDur = clamp(dur * .38, 1.55, 3.25);
      const holdEnd = Math.max(L.t + typeDur + .7, L.end - dissolveDur - .55);
      disStart = clamp(holdEnd, L.t + typeDur, L.end - dissolveDur - .2);
      dp = clamp((t - disStart) / dissolveDur);
      alpha *= 1 - smooth(dur - .45, dur, elapsed);
    } else if (!hover) {
      alpha *= 1 - smooth(dur - .42, dur, elapsed);
    }
    if (alpha <= 0.003) return;

    const darkText = L._darkText;
    const float = floatY;
    // 逐字的节拍呼吸：整行的轻微上下浮动只在标点/副歌出现
    const beatY = hover ? 0 : -pulse * (chorus ? 2.6 : 1.1);
    const tailN = Math.min(L.tail || 4, total);
    const charCa = (c) => {
      if (dust || sink) {
        const order = total - 1 - c.ci;
        if (order < tailN) return 1 - clamp(dp * tailN - order, 0, 1);
      }
      return 1;
    };
    const charAge = (c) => typewriter ? elapsed - c.ci * charDur : 1;
    const charBorn = (c) => {
      if (!typewriter) return 1;
      const age = charAge(c);
      return age <= 0 ? 0 : clamp(age / .22, 0, 1);
    };
    const charJitter = (c) => {
      if (hover) return [0, 0];
      const ph = beat.pulseIdx * 1.73 + c.ci * 1.87 + c.row * 1.1;
      return [Math.sin(ph) * pulse * (chorus ? 2.4 : 1.15), Math.cos(ph * 1.21) * pulse * (chorus ? 1.5 : .7)];
    };

    // 悬停的歌词停在透明屏障前：在它身后晕开一小片暗（或亮）的呼吸，
    // 让字句在晨光与屏幕之间都能被安静地读完。
    if (hover) {
      for (const row of rows) {
        const rcx = L.align === 'center' ? L.x : L.align === 'right' ? L.x - row.width / 2 : L.x + row.width / 2;
        const rcy = row.baseline + float - size * .3;
        const rad = row.width * .61 + 96;
        ctx.save(); ctx.translate(rcx, rcy); ctx.scale(1, .44);
        const pg = ctx.createRadialGradient(0, 0, 6, 0, 0, rad);
        if (darkText) {
          pg.addColorStop(0, 'rgba(255,251,242,' + (.56 * alpha).toFixed(3) + ')');
          pg.addColorStop(.62, 'rgba(255,250,240,' + (.25 * alpha).toFixed(3) + ')'); pg.addColorStop(1, 'rgba(255,250,240,0)');
        } else {
          pg.addColorStop(0, 'rgba(2,8,17,' + (.64 * alpha).toFixed(3) + ')');
          pg.addColorStop(.62, 'rgba(2,8,17,' + (.3 * alpha).toFixed(3) + ')'); pg.addColorStop(1, 'rgba(2,8,17,0)');
        }
        ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(0, 0, rad, 0, TAU); ctx.fill();
        ctx.restore();
      }
    }

    // 色散重影：悬停行保留冷暖双影；其余行按节拍做轻微的红蓝分离（副歌更明显）
    if (hover) {
      ctx.save();
      ctx.font = '500 ' + size + 'px ' + MV.FONT.serif;
      ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
      const off = 2.4 + pulse * 2.0;
      ctx.globalAlpha = alpha * (.30 + pulse * .10); ctx.fillStyle = darkText ? 'rgba(47,105,130,1)' : '#78d9ff';
      for (const row of rows) ctx.fillText(row.chars.map((c) => c.ch).join(''), (L.align === 'center' ? L.x - row.width / 2 : L.align === 'right' ? L.x - row.width : L.x) - off, row.baseline + float + 1.1);
      ctx.globalAlpha = alpha * (.22 + pulse * .08); ctx.fillStyle = darkText ? 'rgba(135,85,94,1)' : '#ff6f93';
      for (const row of rows) ctx.fillText(row.chars.map((c) => c.ch).join(''), (L.align === 'center' ? L.x - row.width / 2 : L.align === 'right' ? L.x - row.width : L.x) + off, row.baseline + float - 0.9);
      ctx.restore();
    } else {
      ctx.save();
      ctx.font = (L.weight || 500) + ' ' + size + 'px ' + MV.FONT.serif;
      ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
      const off = chorus ? 2.2 + pulse * 3.1 : 1.1 + pulse * 1.5;
      for (const pass of [0, 1]) {
        ctx.fillStyle = pass === 0 ? (darkText ? 'rgba(57,118,150,1)' : '#7fe3ff') : (darkText ? 'rgba(146,87,105,1)' : '#ff6e9b');
        ctx.globalAlpha = alpha * (pass === 0 ? (chorus ? .27 : .17) : (chorus ? .23 : .15));
        for (const row of rows) for (const c of row.chars) {
          if (c.ci >= nVis) continue;
          const ca = charCa(c); if (ca <= .004) continue;
          ctx.globalAlpha = alpha * ca * (pass === 0 ? (chorus ? .27 : .17) : (chorus ? .23 : .15));
          ctx.fillText(c.ch, c.x + (pass === 0 ? -off : off), row.baseline + float + beatY + (pass === 0 ? -off * .25 : off * .25));
        }
      }
      ctx.restore();
    }

    // 行首的终端时间戳／状态；贴顶的居中行把时间戳放到第一行右侧，避免顶出画面
    const tsA = alpha * (hover ? .72 : .82) * smooth(0, .45, elapsed);
    if (L.ts !== false && tsA > 0.01) {
      const tsSide = L.align === 'center' && L.y < 170;
      let tsX = L.x, tsY;
      if (tsSide) {
        const maxW = Math.max(...rows.map((r) => r.width));
        tsX = L.x + maxW / 2 + 18;
        tsY = L.y - size * .32 + float;
      } else {
        tsY = L.y - size - (hover ? 13 : 14) + float;
      }
      const tsCol = L.tsColor || (darkText ? 'rgba(17,43,63,.54)' : 'rgba(231,244,252,.52)');
      let status = 'MEMORY';
      if (hover) status = 'NO RESPONSE';
      else if (nVis < total) status = 'INPUT';
      else if (dust || sink) status = dp > 0.01 ? 'DISSOLVING' : 'HELD';
      text(ctx, '[' + MV.fmtTime(L.t, true) + ']  ' + status, tsX, tsY, { size: 13.5, fam: 'mono', color: tsCol, align: tsSide ? 'left' : L.align, ls: 1.85, alpha: tsA });
      // 一条极细的引线
      ctx.save(); ctx.globalAlpha = tsA * .46; ctx.fillStyle = tsCol;
      if (tsSide) ctx.fillRect(tsX, tsY + 8, 32, 1);
      else if (L.align === 'left') ctx.fillRect(L.x, tsY + 8, 32, 1);
      else if (L.align === 'right') ctx.fillRect(L.x - 32, tsY + 8, 32, 1);
      else ctx.fillRect(L.x - 13, tsY + 8, 26, 1);
      ctx.restore();
    }

    // 主文字：逐字入场（轻微下落、缩放、旋转），再加节拍微震与副歌辉光
    ctx.save();
    ctx.font = (L.weight || 500) + ' ' + size + 'px ' + MV.FONT.serif;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    if (darkText) { ctx.shadowColor = 'rgba(255,255,255,.44)'; ctx.shadowBlur = 4 + pulse * 2; ctx.shadowOffsetY = 1; }
    else { ctx.shadowColor = 'rgba(0,7,15,.84)'; ctx.shadowBlur = chorus ? 15 + pulse * 9 : 10; ctx.shadowOffsetY = 2; }
    ctx.fillStyle = L.color;
    for (const row of rows) {
      for (const c of row.chars) {
        if (c.ci >= nVis) continue;
        const ca = charCa(c); if (ca <= .004) continue;
        const born = charBorn(c); if (born <= 0) continue;
        const ent = born >= 1 ? 1 : 1 - Math.pow(1 - born, 3);
        const [jx, jy] = charJitter(c);
        ctx.globalAlpha = alpha * ca * (born >= 1 ? 1 : ent);
        if (born < .999) {
          ctx.save();
          ctx.translate(c.x + c.w / 2 + jx, row.baseline + float + beatY + jy + (1 - ent) * size * .24);
          ctx.rotate((1 - ent) * (c.ci % 2 ? .04 : -.04));
          const sc = 1 + (1 - ent) * .12;
          ctx.scale(sc, sc);
          ctx.fillText(c.ch, -c.w / 2, 0);
          ctx.restore();
        } else {
          ctx.fillText(c.ch, c.x + jx, row.baseline + float + beatY + jy);
        }
      }
    }
    ctx.restore();

    // 一道缓慢扫过字面的高光，像屏幕在字上走过一遍
    ctx.save();
    ctx.font = (L.weight || 500) + ' ' + size + 'px ' + MV.FONT.serif;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.fillStyle = darkText ? '#ffffff' : (chorus ? '#fff8e8' : '#fff1da');
    const sweepSpeed = chorus ? 2.3 : 1.55;
    for (const row of rows) {
      for (const c of row.chars) {
        if (c.ci >= nVis) continue;
        const ca = charCa(c); if (ca <= .004) continue;
        const age = charAge(c);
        const born = charBorn(c);
        if (typewriter && (age <= .14 || born < .55)) continue;
        const wave = Math.pow(.5 + .5 * Math.cos((t - L.t) * sweepSpeed * 2.2 - c.ci * .62), 8);
        if (wave < .015) continue;
        const [jx, jy] = charJitter(c);
        ctx.globalAlpha = alpha * ca * wave * (darkText ? .32 : (chorus ? .72 : .55));
        if (born < .999) {
          const ent = 1 - Math.pow(1 - born, 3);
          ctx.save();
          ctx.translate(c.x + c.w / 2 + jx, row.baseline + float + beatY + jy + (1 - ent) * size * .24);
          ctx.rotate((1 - ent) * (c.ci % 2 ? .04 : -.04));
          const sc = 1 + (1 - ent) * .12;
          ctx.scale(sc, sc);
          ctx.fillText(c.ch, -c.w / 2, 0);
          ctx.restore();
        } else ctx.fillText(c.ch, c.x + jx, row.baseline + float + beatY + jy);
      }
    }
    ctx.restore();

    // 字行下方的一线微光：随逐字敲出而生长，副歌拍点更亮
    if (!hover) {
      const last = rows[rows.length - 1];
      const prog = typewriter ? clamp(nVis / total, 0, 1) : 1;
      if (prog > .01) {
        const ux = last.chars[0].x, uw = last.width * prog, uy = last.baseline + float + beatY + size * .25;
        const col = darkText ? (chorus ? '#2b7fa8' : '#34637e') : (chorus ? '#ffc071' : '#a9e6ff');
        ctx.save();
        ctx.globalAlpha = alpha * (chorus ? .74 : .5);
        const ug = ctx.createLinearGradient(ux, 0, ux + last.width, 0);
        ug.addColorStop(0, rgba(col, 0)); ug.addColorStop(.45, rgba(col, .32)); ug.addColorStop(1, rgba(col, .92));
        ctx.fillStyle = ug; ctx.fillRect(ux, uy, uw, chorus ? 2.2 : 1.5);
        if (chorus) {
          ctx.globalAlpha = alpha * .3; ctx.fillStyle = rgba(col, .62);
          ctx.fillRect(ux + last.width * .16, uy + 6, Math.max(0, uw - last.width * .16), 1);
        }
        ctx.globalAlpha = 1;
        MV.glow(ctx, darkText ? 'ice' : (chorus ? 'amber' : 'ice'), ux + uw, uy + 1, size * .36, alpha * (chorus ? .24 : .14));
        ctx.restore();
      }
    }

    // 逐字敲出的闪烁下划线光标
    if (typewriter && (nVis < total || elapsed < typeDur + 1.15)) {
      let curX, curY;
      let last = null;
      for (const row of rows) for (const c of row.chars) if (c.ci === nVis - 1) last = c;
      if (last) { curX = last.x + last.w + (L._track || 1.3) * .45; curY = last.baseline + float + beatY; }
      else { const first = rows[0].chars[0]; curX = first.x; curY = rows[0].baseline + float + beatY; }
      const blink = (Math.floor((t - MV.GRID) / MV.PULSE) % 2 === 0) ? 1 : .14;
      const fadingOut = nVis >= total ? 1 - smooth(typeDur + .55, typeDur + 1.15, elapsed) : 1;
      if (fadingOut > .005) {
        const cw = Math.max(14, size * .47);
        ctx.save();
        ctx.globalAlpha = 1;
        MV.glow(ctx, darkText ? 'white' : (chorus ? 'amber' : 'ice'), curX + cw / 2, curY + size * .11, size * .4, alpha * blink * fadingOut * .22);
        ctx.globalAlpha = alpha * blink * fadingOut;
        ctx.fillStyle = L.color; ctx.shadowColor = darkText ? 'rgba(255,255,255,.3)' : 'rgba(0,6,14,.8)'; ctx.shadowBlur = 6;
        ctx.fillRect(curX, curY + size * .11, cw, Math.max(2.8, size * .052));
        ctx.restore();
        // 光标上方极小的提示符
        if (nVis < total) {
          ctx.save(); ctx.globalAlpha = alpha * .65;
          ctx.fillStyle = L.tsColor || (darkText ? 'rgba(17,43,63,.5)' : 'rgba(237,244,248,.52)');
          ctx.fillRect(curX + cw + 5, curY + size * .11, 2, -9);
          ctx.restore();
        }
      }
    }
    // 字句的尾迹：散成细小的像素／字节微粒
    if (dust || sink) drawCharParticles(ctx, L, t, { dp, dissolveDur }, float);
  }
  MV.drawLyrics = function (ctx, t) {
    const arr = MV.lyrics || MV.LYRICS;
    if (!arr || !arr.length) return;
    // 按时间先后绘制，旧句自然先消失，新句在其上出现
    const active = [];
    for (let i = 0; i < arr.length; i++) if (t >= arr[i].t - .06 && t <= arr[i].end + .06) active.push(arr[i]);
    for (const L of active) drawOneLine(ctx, L, t, 0);
  };
})();
