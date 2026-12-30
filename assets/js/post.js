/* ═══════════════════════════════════════════════════════════════════════
   80 · WebGL 后处理：泛光、色散、胶片颗粒与暗角
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const MV = window.MV;
  const VS = [
    'attribute vec2 aPos;',
    'varying vec2 vUv;',
    'void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }'
  ].join('\n');
  const PREC = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH',
    'precision highp float;',
    '#else',
    'precision mediump float;',
    '#endif'
  ].join('\n');
  const BRIGHT_FS = PREC + '\n' + [
    'varying vec2 vUv;',
    'uniform sampler2D uTex;',
    'uniform vec2 uTexel;',
    'uniform float uThreshold;',
    'uniform float uKnee;',
    'void main(){',
    '  vec3 c = texture2D(uTex, vUv + uTexel * vec2(0.5, 0.5)).rgb;',
    '  c += texture2D(uTex, vUv + uTexel * vec2(-0.5, 0.5)).rgb;',
    '  c += texture2D(uTex, vUv + uTexel * vec2(0.5, -0.5)).rgb;',
    '  c += texture2D(uTex, vUv + uTexel * vec2(-0.5, -0.5)).rgb;',
    '  c *= 0.25;',
    '  float br = max(c.r, max(c.g, c.b));',
    '  float k = smoothstep(uThreshold, uThreshold + uKnee, br);',
    '  gl_FragColor = vec4(c * k, 1.0);',
    '}'
  ].join('\n');
  const BLUR_FS = PREC + '\n' + [
    'varying vec2 vUv;',
    'uniform sampler2D uTex;',
    'uniform vec2 uDir;',
    'void main(){',
    '  vec3 c = texture2D(uTex, vUv).rgb * 0.226;',
    '  c += (texture2D(uTex, vUv + uDir * 1.41).rgb + texture2D(uTex, vUv - uDir * 1.41).rgb) * 0.194;',
    '  c += (texture2D(uTex, vUv + uDir * 3.30).rgb + texture2D(uTex, vUv - uDir * 3.30).rgb) * 0.122;',
    '  c += (texture2D(uTex, vUv + uDir * 5.40).rgb + texture2D(uTex, vUv - uDir * 5.40).rgb) * 0.054;',
    '  c += (texture2D(uTex, vUv + uDir * 7.55).rgb + texture2D(uTex, vUv - uDir * 7.55).rgb) * 0.017;',
    '  gl_FragColor = vec4(c, 1.0);',
    '}'
  ].join('\n');
  const FINAL_FS = PREC + '\n' + [
    'varying vec2 vUv;',
    'uniform sampler2D uScene;',
    'uniform sampler2D uBloom1;',
    'uniform sampler2D uBloom2;',
    'uniform vec2 uRes;',
    'uniform float uTime;',
    'uniform float uAberr;',
    'uniform float uBloom;',
    'uniform float uGrain;',
    'uniform float uVig;',
    'uniform float uExposure;',
    'float hash21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }',
    'void main(){',
    '  vec2 uv = vUv;',
    '  vec2 p = uv - 0.5;',
    '  p.x *= uRes.x / uRes.y;',
    '  float r2 = dot(p, p);',
    '  vec2 off = (uv - 0.5) * r2 * uAberr * 1.7;',
    '  vec3 base;',
    '  base.r = texture2D(uScene, uv - off).r;',
    '  base.g = texture2D(uScene, uv).g;',
    '  base.b = texture2D(uScene, uv + off).b;',
    '  vec3 b1 = texture2D(uBloom1, uv).rgb;',
    '  vec3 b2 = texture2D(uBloom2, uv).rgb;',
    '  vec3 col = base + (b1 * 0.38 + b2 * 0.52) * uBloom;',
    '  // 柔和的高光滚降，保持白色仍是白色',
    '  col = mix(col, col / (1.0 + 0.10 * max(col - 0.55, 0.0)), 0.55);',
    '  col *= uExposure;',
    '  float v = smoothstep(0.34, 1.04, length(p));',
    '  col *= 1.0 - uVig * v * v;',
    '  // 胶片颗粒：亮部少一点，暗部多一点，并且永远不完全静止',
    '  vec2 gp = gl_FragCoord.xy + vec2(fract(uTime * 13.7) * 331.0, fract(uTime * 7.3) * 197.0);',
    '  float n = hash21(gp) + hash21(gp * 1.73 + 13.1) - 1.0;',
    '  float lum = dot(col, vec3(0.299, 0.587, 0.114));',
    '  col += n * uGrain * mix(1.15, 0.55, smoothstep(0.3, 0.92, lum));',
    '  // 抖动，消除大面积渐变的色带',
    '  col += (hash21(gl_FragCoord.xy * 0.713 + fract(uTime) * 57.0) - 0.5) / 255.0;',
    '  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);',
    '}'
  ].join('\n');

  function compile(gl, type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(s);
      console.error('[MV post] shader compile failed:', log);
      gl.deleteShader(s); return null;
    }
    return s;
  }
  function program(gl, fs) {
    const vs = compile(gl, gl.VERTEX_SHADER, VS), f = compile(gl, gl.FRAGMENT_SHADER, fs);
    if (!vs || !f) return null;
    const p = gl.createProgram(); gl.attachShader(p, vs); gl.attachShader(p, f); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error('[MV post] program link failed:', gl.getProgramInfoLog(p)); return null; }
    return p;
  }
  function uniformMap(gl, p) {
    const names = ['uTex', 'uTexel', 'uThreshold', 'uKnee', 'uDir', 'uScene', 'uBloom1', 'uBloom2', 'uRes', 'uTime', 'uAberr', 'uBloom', 'uGrain', 'uVig', 'uExposure'];
    const u = {}; for (const n of names) u[n] = gl.getUniformLocation(p, n);
    return u;
  }

  class Post {
    constructor(canvas) {
      this.canvas = canvas;
      let gl = null;
      try {
        const opts = { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' };
        gl = canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts);
      } catch (e) { gl = null; }
      this.gl = gl; this.ok = false; this.w = 0; this.h = 0;
      if (!gl) return;
      this.progBright = program(gl, BRIGHT_FS); this.progBlur = program(gl, BLUR_FS); this.progFinal = program(gl, FINAL_FS);
      if (!this.progBright || !this.progBlur || !this.progFinal) return;
      this.uBright = uniformMap(gl, this.progBright); this.uBlur = uniformMap(gl, this.progBlur); this.uFinal = uniformMap(gl, this.progFinal);
      this.quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      this.sceneTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.sceneTex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([10, 12, 18, 255]));
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
      this.ok = true;
    }
    makeTarget(w, h) {
      const gl = this.gl, tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (!ok) { console.warn('[MV post] framebuffer incomplete'); }
      return { tex, fb, w, h };
    }
    resize(w, h) {
      const gl = this.gl;
      this.canvas.width = w; this.canvas.height = h;
      this.w = w; this.h = h;
      const hw = Math.max(2, Math.floor(w / 2)), hh = Math.max(2, Math.floor(h / 2));
      const qw = Math.max(2, Math.floor(w / 4)), qh = Math.max(2, Math.floor(h / 4));
      this.HA = this.makeTarget(hw, hh); this.HB = this.makeTarget(hw, hh);
      this.QA = this.makeTarget(qw, qh); this.QB = this.makeTarget(qw, qh);
      gl.viewport(0, 0, w, h);
      gl.clearColor(0.02, 0.03, 0.05, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    }
    bindQuad(prog) {
      const gl = this.gl;
      gl.useProgram(prog);
      const loc = gl.getAttribLocation(prog, 'aPos');
      gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    }
    pass(prog, target, textures, uniforms) {
      const gl = this.gl;
      gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fb : null);
      gl.viewport(0, 0, target ? target.w : this.w, target ? target.h : this.h);
      this.bindQuad(prog);
      let unit = 0;
      if (textures) for (const [loc, tex] of textures) {
        gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.uniform1i(loc, unit); unit++;
      }
      if (uniforms) for (const [loc, kind, value] of uniforms) {
        if (!loc) continue;
        if (kind === '1f') gl.uniform1f(loc, value);
        else if (kind === '2f') gl.uniform2f(loc, value[0], value[1]);
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return target;
    }
    render(sceneCanvas, params, time) {
      if (!this.ok) return false;
      const gl = this.gl;
      if (this.w !== sceneCanvas.width || this.h !== sceneCanvas.height) this.resize(sceneCanvas.width, sceneCanvas.height);
      // 2D 场景 → 纹理（翻转 Y，让图片方向正确）
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.sceneTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sceneCanvas);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      const w = this.w, h = this.h;
      const threshold = params.threshold == null ? 0.62 : params.threshold;
      // 1) 亮部提取到 1/2
      this.pass(this.progBright, this.HA, [[this.uBright.uTex, this.sceneTex]], [
        [this.uBright.uTexel, '2f', [1 / w, 1 / h]], [this.uBright.uThreshold, '1f', threshold], [this.uBright.uKnee, '1f', params.knee == null ? 0.34 : params.knee]
      ]);
      // 2) 半分辨率高斯模糊（一遍较宽的核，足够柔和的近辉光；更宽的一层由 1/4 分辨率负责）
      const spread = 1.7;
      this.pass(this.progBlur, this.HB, [[this.uBlur.uTex, this.HA.tex]], [[this.uBlur.uDir, '2f', [spread / this.HA.w, 0]]]);
      this.pass(this.progBlur, this.HA, [[this.uBlur.uTex, this.HB.tex]], [[this.uBlur.uDir, '2f', [0, spread / this.HA.h]]]);
      // 3) 下采样至 1/4（无阈值），再模糊一次形成更宽的辉光
      this.pass(this.progBright, this.QA, [[this.uBright.uTex, this.HA.tex]], [
        [this.uBright.uTexel, '2f', [1 / this.HA.w, 1 / this.HA.h]], [this.uBright.uThreshold, '1f', -1.0], [this.uBright.uKnee, '1f', 0.01]
      ]);
      this.pass(this.progBlur, this.QB, [[this.uBlur.uTex, this.QA.tex]], [[this.uBlur.uDir, '2f', [1.7 / this.QA.w, 0]]]);
      this.pass(this.progBlur, this.QA, [[this.uBlur.uTex, this.QB.tex]], [[this.uBlur.uDir, '2f', [0, 1.7 / this.QA.h]]]);
      // 4) 合成到屏幕
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
      this.bindQuad(this.progFinal);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.sceneTex); gl.uniform1i(this.uFinal.uScene, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.HA.tex); gl.uniform1i(this.uFinal.uBloom1, 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.QA.tex); gl.uniform1i(this.uFinal.uBloom2, 2);
      gl.uniform2f(this.uFinal.uRes, w, h);
      gl.uniform1f(this.uFinal.uTime, time);
      gl.uniform1f(this.uFinal.uAberr, params.aberration);
      gl.uniform1f(this.uFinal.uBloom, params.bloom);
      gl.uniform1f(this.uFinal.uGrain, params.grain);
      gl.uniform1f(this.uFinal.uVig, params.vignette);
      gl.uniform1f(this.uFinal.uExposure, params.exposure);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return true;
    }
  }
  MV.Post = Post;
})();
