/* ==========================================================================
   QVINTO — hero light layer (award build)
   A single fullscreen WebGL pass over the hero photograph. The photo is the
   material; the shader only lets light move through it: a slow refraction
   shimmer, gold caustic filaments gated to the already-lit stone, a faint
   emerald answer in the shadow foliage, and fine grain. No geometry, no
   spectacle. Degrades to the static <img> when WebGL or motion is unwelcome.
   ========================================================================== */
(function () {
  'use strict';

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var canvas = document.querySelector('.qhero__gl');
  var hero = document.querySelector('.qhero');
  var img = document.querySelector('.qhero__img');
  if (!canvas || !hero || !img) return;

  var gl = null;
  try {
    gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' })
      || canvas.getContext('experimental-webgl', { alpha: false, antialias: false });
  } catch (e) { /* leave the photograph */ }
  if (!gl) return;

  var VERT = [
    'attribute vec2 aPos;',
    'void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }'
  ].join('\n');

  var FRAG = [
    'precision mediump float;',
    'uniform sampler2D uTex;',
    'uniform vec2 uRes;',
    'uniform vec2 uTexRes;',
    'uniform float uTime;',
    'uniform vec2 uMouse;',
    'uniform float uFade;',

    'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }',

    'float vnoise(vec2 p){',
    '  vec2 i = floor(p); vec2 f = fract(p);',
    '  vec2 u = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),',
    '             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);',
    '}',

    /* classic iterative caustic — thin wandering filaments of light.
       p is pushed away from the origin (as in the canonical version) and
       the result clamped so mediump can never blow out to white. */
    'float caustic(vec2 p, float t){',
    '  p = mod(p * 6.28318, 6.28318) - 250.0;',
    '  vec2 i = p; float c = 1.0; float inten = 0.005;',
    '  for (int n = 0; n < 3; n++) {',
    '    float tt = t * (1.0 - (3.5 / float(n + 1)));',
    '    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));',
    '    c += 1.0 / max(length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten))), 0.001);',
    '  }',
    '  c /= 3.0; c = 1.17 - pow(c, 1.4);',
    '  return clamp(pow(abs(c), 8.0), 0.0, 1.0);',
    '}',

    'void main(){',
    '  vec2 frag = gl_FragCoord.xy;',
    /* object-fit: cover; object-position: 62% center — match the CSS img */
    '  float s = max(uRes.x / uTexRes.x, uRes.y / uTexRes.y);',
    '  vec2 disp = uTexRes * s;',
    '  vec2 off = (uRes - disp) * vec2(0.62, 0.5);',
    '  vec2 uv = (frag - off) / disp;',

    '  float t = uTime * 0.001;',

    /* breathing refraction — barely-there, like warm air over stone */
    '  vec2 wob = vec2(vnoise(uv * 3.0 + vec2(t * 0.05, 0.0)) - 0.5,',
    '                  vnoise(uv * 3.0 + vec2(7.3, t * 0.045)) - 0.5) * 0.0035;',
    '  vec2 drift = uMouse * 0.006;',
    '  vec3 col = texture2D(uTex, clamp(uv + wob + drift, 0.001, 0.999)).rgb;',

    '  float lum = dot(col, vec3(0.299, 0.587, 0.114));',

    /* gold caustics live where the scene is already lit; emerald in the shade */
    '  float ca = caustic(uv * 3.4, t * 0.32) * 0.6 + caustic(uv * 5.6 + 3.1, -t * 0.24) * 0.4;',
    '  float lit = smoothstep(0.16, 0.58, lum);',
    '  vec3 gold = vec3(1.0, 0.84, 0.52);',
    '  vec3 emerald = vec3(0.32, 0.92, 0.68);',
    '  col += ca * lit * gold * 0.14;',
    '  col += ca * (1.0 - lit) * emerald * 0.035;',

    /* one slow shaft of light crossing the arch */
    '  vec2 dir = normalize(vec2(0.55, 1.0));',
    '  float band = dot(uv - vec2(0.30 + 0.08 * sin(t * 0.10), 0.0), dir);',
    '  float shaft = smoothstep(0.26, 0.0, abs(band - 0.12)) * (0.5 + 0.5 * sin(t * 0.07));',
    '  col += shaft * gold * lit * 0.045;',

    /* fine moving grain */
    '  col += (hash(frag + fract(t) * 61.0) - 0.5) * 0.028;',

    '  col = mix(texture2D(uTex, clamp(uv, 0.001, 0.999)).rgb, col, uFade);',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join('\n');

  function compile(type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return null;
    return sh;
  }

  var vs = compile(gl.VERTEX_SHADER, VERT);
  var fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return;
  var prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);

  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  var U = {
    tex: gl.getUniformLocation(prog, 'uTex'),
    res: gl.getUniformLocation(prog, 'uRes'),
    texRes: gl.getUniformLocation(prog, 'uTexRes'),
    time: gl.getUniformLocation(prog, 'uTime'),
    mouse: gl.getUniformLocation(prog, 'uMouse'),
    fade: gl.getUniformLocation(prog, 'uFade')
  };

  var DPR = Math.min(window.devicePixelRatio || 1, 1.5) * 0.85;
  var texW = 0, texH = 0, ready = false;
  var mx = 0, my = 0, cmx = 0, cmy = 0;
  var fade = 0;
  var inView = true, hidden = false, raf = null, retired = false;

  /* When the hero video actually plays, this layer's work is done —
     stop burning GPU underneath it. If the video never plays, we stay. */
  var heroVideo = document.querySelector('.qhero__video');
  if (heroVideo) {
    heroVideo.addEventListener('playing', function () {
      retired = true;
      canvas.classList.remove('is-live');
    }, { once: true });
  }

  function resize() {
    var r = hero.getBoundingClientRect();
    var w = Math.max(1, Math.round(r.width * DPR));
    var h = Math.max(1, Math.round(r.height * DPR));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w; canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  }

  var tex = gl.createTexture();
  var image = new Image();
  image.onload = function () {
    texW = image.naturalWidth; texH = image.naturalHeight;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    ready = true;
    canvas.classList.add('is-live');
    kick();
  };
  image.src = img.currentSrc || img.src;

  if (window.matchMedia('(pointer: fine)').matches) {
    window.addEventListener('mousemove', function (e) {
      mx = (e.clientX / window.innerWidth - 0.5) * 2;
      my = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
  }

  function frame(ts) {
    raf = null;
    if (!ready || !inView || hidden || retired) return;
    resize();
    cmx += (mx - cmx) * 0.045;
    cmy += (my - cmy) * 0.045;
    if (fade < 1) fade = Math.min(1, fade + 0.012);
    gl.uniform1i(U.tex, 0);
    gl.uniform2f(U.res, canvas.width, canvas.height);
    gl.uniform2f(U.texRes, texW, texH);
    gl.uniform1f(U.time, ts);
    gl.uniform2f(U.mouse, cmx, -cmy);
    gl.uniform1f(U.fade, fade);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    raf = requestAnimationFrame(frame);
  }
  function kick() { if (raf == null) raf = requestAnimationFrame(frame); }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      if (inView) kick();
    }, { rootMargin: '10%' }).observe(hero);
  }
  document.addEventListener('visibilitychange', function () {
    hidden = document.hidden;
    if (!hidden) kick();
  });
  window.addEventListener('resize', function () { kick(); }, { passive: true });

  canvas.addEventListener('webglcontextlost', function (e) {
    e.preventDefault();
    canvas.classList.remove('is-live'); /* the photograph is still underneath */
  });
})();

