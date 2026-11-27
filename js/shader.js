/**
 * Live WebGL GLSL Flowing Silk & Interactive Ripple Shader
 * - Smooth damped pointer velocity tracking
 * - Click/tap energy ripple wave (u_ripple, u_ripplePos)
 * - Scroll-synced atmosphere shift
 * - Interactive Silk / Aurora / Calm mode switcher
 * - Respects prefers-reduced-motion and document.hidden
 */
export function initShader() {
  const canvas = document.getElementById('webgl-gradient');
  if (!canvas) return;

  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' })
          || canvas.getContext('experimental-webgl', { alpha: false });
  if (!gl) return;

  const vsSource = `
    attribute vec2 a_position;
    void main() {
      gl_Position = vec4(a_position, 0.0, 1.0);
    }
  `;

  const fsSource = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    uniform float u_time;
    uniform vec2 u_resolution;
    uniform vec2 u_mouse;
    uniform float u_scroll;
    uniform float u_ripple;
    uniform vec2 u_ripplePos;
    uniform float u_mode;

    // Mobile fp16-safe 2D value noise (avoids mod289/permute >65504 overflow on mobile GPUs)
    float hash21(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 19.19);
      return fract((p3.x + p3.y) * p3.z);
    }

    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, u.x), mix(c, d, u.x), u.y) * 2.0 - 1.0;
    }

    void main() {
      vec2 res = max(u_resolution, vec2(1.0));
      float minDim = min(res.x, res.y);
      float diagDim = mix(minDim, max(res.x, res.y), 0.35);
      vec2 uv = (gl_FragCoord.xy - 0.5 * res) / diagDim;
      vec2 normMouse = u_mouse / res;

      float t = u_time;
      float scrollShift = u_scroll * 0.55;

      // Smooth expanding circular click/tap ripple ring
      vec2 rVec = (gl_FragCoord.xy - u_ripplePos) / minDim;
      float rDist = length(rVec);
      vec2 rDir = rDist > 0.0005 ? (rVec / rDist) : vec2(0.0);
      float ringRadius = (1.0 - u_ripple) * 0.72;
      float ringBand = exp(-pow((rDist - ringRadius) * 5.2, 2.0));
      float wave = sin((rDist - ringRadius) * 10.0) * ringBand * u_ripple;
      uv += rDir * wave * 0.04;

      // Multi-octave flowing silk wave distortion (scales dynamically in Kinetic mode)
      float warpAmp = mix(0.74, 1.12, u_mode);
      float n1 = vnoise(uv * 1.65 + vec2(t * 0.42, -t * 0.28 + scrollShift * 0.42));
      float n2 = vnoise(uv * 2.95 - vec2(t * 0.24, t * 0.46) + vec2(n1 * warpAmp, -n1 * (warpAmp * 0.82)));
      float silk = sin((uv.x * 2.15 + uv.y * 1.35 + n2 * mix(1.3, 1.75, u_mode) + t * 0.7) * 3.14159) * 0.5 + 0.5;
      silk = pow(max(silk, 0.0001), mix(2.15, 1.45, u_mode));

      vec3 obsidian = vec3(0.031, 0.035, 0.051);
      vec3 cobalt   = vec3(0.085, 0.210, 0.560);
      vec3 orange   = vec3(1.000, 0.333, 0.000);
      vec3 cyan     = vec3(0.133, 0.827, 0.933);

      vec2 mouseOffset = (normMouse - 0.5) * mix(0.44, 0.72, u_mode);
      vec2 kineticOrbit = vec2(sin(t * 1.15), cos(t * 0.9)) * (0.14 * u_mode);

      float dOrange = length(uv - vec2(-0.42, 0.28 - scrollShift * 0.28) - mouseOffset * 0.35 - kineticOrbit);
      float glowOrange = smoothstep(1.18, 0.08, dOrange) * (0.34 + u_mode * 0.16);

      float dCyan = length(uv - vec2(0.48, -0.24 + scrollShift * 0.26) + mouseOffset * 0.30 + kineticOrbit * 0.85);
      float glowCyan = smoothstep(1.14, 0.06, dCyan) * (0.31 + u_mode * 0.16);

      float dCobalt = length(uv - vec2(0.02, -0.40) - mouseOffset * 0.18 + vec2(-kineticOrbit.y, kineticOrbit.x) * 0.6);
      float glowCobalt = smoothstep(1.32, 0.15, dCobalt) * (0.28 + u_mode * 0.08);

      vec3 crest = mix(orange * 0.76, cyan * 0.82, smoothstep(-0.55, 0.55, uv.x + n1 * 0.35));

      vec3 col = obsidian;
      col += cobalt * glowCobalt * (0.65 + n1 * 0.35);
      col += orange * glowOrange * (0.55 + silk * 0.65);
      col += cyan   * glowCyan   * (0.55 + (1.0 - silk) * 0.55);
      col += crest  * (silk * (mix(0.14, 0.30, u_mode) + abs(wave) * 0.25));

      float vignette = smoothstep(1.65, 0.26, length(uv));
      col *= mix(0.68, 1.0, vignette);

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  function compileShader(type, source) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  const vs = compileShader(gl.VERTEX_SHADER, vsSource);
  const fs = compileShader(gl.FRAGMENT_SHADER, fsSource);
  if (!vs || !fs) return;

  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }

  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  const posLoc = gl.getAttribLocation(program, 'a_position');
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const uTime = gl.getUniformLocation(program, 'u_time');
  const uRes = gl.getUniformLocation(program, 'u_resolution');
  const uMouse = gl.getUniformLocation(program, 'u_mouse');
  const uScroll = gl.getUniformLocation(program, 'u_scroll');
  const uRipple = gl.getUniformLocation(program, 'u_ripple');
  const uRipplePos = gl.getUniformLocation(program, 'u_ripplePos');
  const uMode = gl.getUniformLocation(program, 'u_mode');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let targetMouseX = 0.5;
  let targetMouseY = 0.5;
  let curMouseX = 0.5;
  let curMouseY = 0.5;
  let scrollProgress = 0;
  let rippleStrength = 0;
  let rippleX = 0.5;
  let rippleY = 0.5;
  let targetMode = 0.0;
  let curMode = 0.0;
  let phase = 0.0;
  let lastNow = null;
  let rafId = null;

  function resize() {
    const scale = window.innerWidth <= 768 ? 0.65 : 0.75;
    const w = Math.max(1, Math.floor(window.innerWidth * scale));
    const h = Math.max(1, Math.floor(window.innerHeight * scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  function updateScroll() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollProgress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
  }

  window.addEventListener('resize', resize, { passive: true });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', resize, { passive: true });
  }
  window.addEventListener('scroll', updateScroll, { passive: true });
  window.addEventListener('pointermove', (e) => {
    targetMouseX = e.clientX / Math.max(1, window.innerWidth);
    targetMouseY = 1.0 - e.clientY / Math.max(1, window.innerHeight);
  }, { passive: true });

  window.addEventListener('pointerdown', (e) => {
    rippleX = e.clientX / Math.max(1, window.innerWidth);
    rippleY = 1.0 - e.clientY / Math.max(1, window.innerHeight);
    rippleStrength = 1.0;
  }, { passive: true });

  const modeBtn = document.getElementById('shader-mode-btn');
  if (modeBtn) {
    modeBtn.addEventListener('click', () => {
      targetMode = targetMode < 0.5 ? 1.0 : 0.0;
      const label = modeBtn.querySelector('[data-shader-label]');
      if (label) {
        label.textContent = targetMode > 0.5 ? 'WebGL · Kinetic' : 'WebGL · Calm';
      }
      modeBtn.setAttribute('aria-pressed', String(targetMode > 0.5));
      rippleX = 0.5;
      rippleY = 0.75;
      rippleStrength = 1.0;
      if (prefersReducedMotion) {
        curMode = targetMode;
        drawFrame(phase, 0);
      }
    });
  }

  resize();
  updateScroll();

  function drawFrame(timeSec, dt) {
    const mouseAlpha = dt > 0 ? 1 - Math.exp(-5.0 * dt) : 1;
    const modeAlpha = dt > 0 ? 1 - Math.exp(-3.6 * dt) : 1;
    curMouseX += (targetMouseX - curMouseX) * mouseAlpha;
    curMouseY += (targetMouseY - curMouseY) * mouseAlpha;
    curMode += (targetMode - curMode) * modeAlpha;
    if (dt > 0) {
      rippleStrength *= Math.exp(-4.0 * dt);
    } else {
      rippleStrength = 0;
    }
    if (rippleStrength < 0.005) rippleStrength = 0;

    gl.viewport(0, 0, canvas.width, canvas.height);
    if (uTime) gl.uniform1f(uTime, timeSec);
    if (uRes) gl.uniform2f(uRes, canvas.width, canvas.height);
    if (uMouse) gl.uniform2f(uMouse, curMouseX * canvas.width, curMouseY * canvas.height);
    if (uScroll) gl.uniform1f(uScroll, scrollProgress);
    if (uRipple) gl.uniform1f(uRipple, rippleStrength);
    if (uRipplePos) gl.uniform2f(uRipplePos, rippleX * canvas.width, rippleY * canvas.height);
    if (uMode) gl.uniform1f(uMode, curMode);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  if (prefersReducedMotion) {
    phase = 3.2;
    drawFrame(phase, 0);
    return;
  }

  function loop(now) {
    if (!document.hidden) {
      const dt = lastNow === null ? 0.016 : Math.min(0.05, Math.max(0, (now - lastNow) * 0.001));
      lastNow = now;
      const speed = 0.14 + curMode * 0.44;
      phase += dt * speed;
      drawFrame(phase, dt);
    }
    rafId = requestAnimationFrame(loop);
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && rafId === null) {
      lastNow = null;
      rafId = requestAnimationFrame(loop);
    } else if (document.hidden && rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
      lastNow = null;
    }
  });

  rafId = requestAnimationFrame(loop);
}
