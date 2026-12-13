/* ============================================================================
   Journey — «Путь к Ёлке», the v6 world of «Театральная Ёлка 2027».
   A festive New Year's night. One fixed canvas (.world-canvas) sits behind the
   page; scroll flies the camera through six locations, one per DOM section:
     0 #hero     Заснеженный лес          3 #team     Фойе и гардероб
     1 #pushka   Театральная площадь      4 #partner  Зрительный зал
     2 #afisha   Улица пяти площадок      5 #contact  Сцена
   API   window.Journey = { ready: Promise, ok, progress (0..5), location (0..5) }
         window 'journey:location' {index, name} on every change
         listens to window 'te:venue' {index} (the street building lights up)
         <html> .journey-boot → .journey-on | .journey-off ; + .journey-still (reduced motion)
   Clicks: the glass bauble swings, the sky launches a firework, the stage bursts sparks.
   ========================================================================== */

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const LOCS = [
  { id: 'hero', name: 'Заснеженный лес' },
  { id: 'pushka', name: 'Театральная площадь' },
  { id: 'afisha', name: 'Улица пяти площадок' },
  { id: 'team', name: 'Фойе' },
  { id: 'partner', name: 'Зрительный зал' },
  { id: 'contact', name: 'Сцена' },
];
const root = document.documentElement;
const Journey = { ok: false, progress: 0, location: 0, ready: null, names: LOCS.map((l) => l.name) };
window.Journey = Journey;
root.classList.add('journey-boot');

/* ---- inertial smooth scroll (site-wide, also without WebGL). Native touch on phones. ---- */
const Smooth = { lenis: null, driven: 0 };
window.TESmooth = Smooth;
if (!reduce) {
  import('lenis').then(({ default: Lenis }) => {
    const lenis = new Lenis({ lerp: 0.08, wheelMultiplier: 0.9, smoothWheel: true, syncTouch: false, allowNestedScroll: true, autoRaf: false });
    Smooth.lenis = lenis; window.lenis = lenis;
    root.style.scrollBehavior = 'auto';                     // CSS smooth scroll would fight the per-frame updates
    const drive = (t) => { if (t - Smooth.driven > 40) lenis.raf(t); requestAnimationFrame(drive); };
    requestAnimationFrame(drive);
    // in-page anchors glide through Lenis, clearing the fixed header
    document.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = decodeURIComponent(a.getAttribute('href').slice(1));
      const el = id ? document.getElementById(id) : null;
      if (!el) return;
      e.preventDefault();
      const hdr = document.querySelector('header, .hdr');
      const hh = hdr && getComputedStyle(hdr).position === 'fixed' ? hdr.getBoundingClientRect().height : 0;
      const pad = parseFloat(getComputedStyle(el).paddingTop) || 0;
      const off = id === 'main' ? -9999 : -Math.max(0, hh - pad);
      lenis.scrollTo(id === 'main' ? 0 : el, { offset: off, duration: 1.4, easing: (t) => 1 - Math.pow(1 - t, 4) });
      history.pushState(null, '', '#' + id);
      if (!el.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) el.setAttribute('tabindex', '-1');
      setTimeout(() => el.focus({ preventScroll: true }), 1450);
    });
    // modals lock the page with overflow:hidden — pause the inertia while they are open
    const sync = () => {
      const lock = [root, document.body].some((n) => getComputedStyle(n).overflow === 'hidden' || getComputedStyle(n).overflowY === 'hidden');
      if (lock) lenis.stop(); else lenis.start();
    };
    const mo = new MutationObserver(sync);
    mo.observe(root, { attributes: true, attributeFilter: ['class', 'style'] });
    mo.observe(document.body, { attributes: true, attributeFilter: ['class', 'style'] });
  }).catch(() => {});
}

Journey.ready = start().catch((err) => {
  console.warn('[journey] static fallback:', (err && err.message) || err);
  Journey.ok = false;
}).then(() => {
  root.classList.remove('journey-boot');
  root.classList.add(Journey.ok ? 'journey-on' : 'journey-off');
  if (reduce) root.classList.add('journey-still');
  window.dispatchEvent(new CustomEvent('journey:ready', { detail: Journey }));
  return Journey;
});

function hasGL() {
  try { return !!(window.WebGL2RenderingContext && document.createElement('canvas').getContext('webgl2')); }
  catch { return false; }
}

async function start() {
  if (!hasGL()) return;
  const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error('three load timeout')), 15000));
  const mods = await Promise.race([Promise.all([
    import('three'),
    import('three/addons/postprocessing/EffectComposer.js'),
    import('three/addons/postprocessing/RenderPass.js'),
    import('three/addons/postprocessing/UnrealBloomPass.js'),
    import('three/addons/postprocessing/OutputPass.js'),
    import('three/addons/postprocessing/ShaderPass.js'),
    import('three/addons/utils/BufferGeometryUtils.js'),
    import('three/addons/geometries/RoundedBoxGeometry.js'),
  ]), timeout]);
  if (document.fonts && document.fonts.load) {
    await Promise.race([
      Promise.all([document.fonts.load('700 64px Unbounded', 'ТеатрЁлка'), document.fonts.load('400 64px Unbounded', 'ТеатрЁлка')]),
      new Promise((r) => setTimeout(r, 2500)),
    ]).catch(() => {});
  }
  Journey.timing = { mods: Math.round(performance.now()) };
  await World(...mods);
  Journey.ok = true;
}

/* ========================================================================== */
async function World(THREE, { EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }, { ShaderPass }, BGU, { RoundedBoxGeometry }) {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mulberry = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const R = mulberry(20270101);
  THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
    #ifdef FOG_EXP2
      float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
    #else
      float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
    #endif
    vec3 fogC = mix( fogColor * 0.72, fogColor * 1.38 + vec3( 0.010, 0.004, 0.028 ), smoothstep( 0.1, 0.95, fogFactor ) );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, fogC, fogFactor );
  #endif`;
  const rr = (a, b) => a + R() * (b - a);
  const FY = 1.2;                         // interior floor level (top of the theatre steps)
  const small = innerWidth < 760;
  const Q = { snow: small ? 3200 : 6500, bokeh: small ? 70 : 140, fw: small ? 2600 : 4200 };

  /* ---------------------------------------------------------------- renderer */
  const canvas = document.createElement('canvas');
  canvas.className = 'world-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setClearColor('#070B1F', 1);
  const SHADOWS = !coarse && !small;
  renderer.shadowMap.enabled = SHADOWS;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  let dprCap = 1.5;
  let dpr = Math.min(devicePixelRatio || 1, dprCap);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#121A40', 0.0105);
  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.05, 460);

  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: (coarse || small) ? 0 : 2 });
  const DOF_OK = !coarse && !small;
  if (DOF_OK) rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  if ('transmissionResolutionScale' in renderer) renderer.transmissionResolutionScale = 0.5;
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.8, 0.5, 0.85);
  // the stock blur truncates its Gaussian at 1 sigma, which turns bright points into boxes: use a true Gaussian
  for (const m of bloom.separableBlurMaterials) {
    const kr = m.defines.KERNEL_RADIUS, sg = kr / 2.6;
    m.uniforms.gaussianCoefficients.value = Array.from({ length: kr }, (_, i) => Math.exp(-0.5 * i * i / (sg * sg)));
  }
  composer.addPass(bloom);
  // shallow depth of field: depth-aware disc gather in linear HDR, so bright lights open into round bokeh
  const dof = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uFocus: { value: 10 }, uMax: { value: 4 }, uNear: { value: 0.05 }, uFar: { value: 460 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `#include <packing>
      uniform sampler2D tDiffuse, tDepth; uniform vec2 uRes; uniform float uFocus, uMax, uNear, uFar; varying vec2 vUv;
      float dist(vec2 uv){ return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, uNear, uFar); }
      float coc(float d){ return uMax * clamp(abs(1.0 - uFocus / max(d, 0.01)) * 1.25 - 0.08, 0.0, 1.0); }
      void main(){
        vec4 c0 = texture2D(tDiffuse, vUv);
        float r0 = coc(dist(vUv));
        if (r0 < 0.6) { gl_FragColor = c0; return; }
        vec3 acc = c0.rgb; float ws = 1.0;
        for (int i = 0; i < 18; i++) {
          float fi = float(i) + 0.5, rr = sqrt(fi / 18.0), a = fi * 2.39996;
          vec2 o = vec2(cos(a), sin(a)) * rr * r0 / uRes;
          vec3 sc = texture2D(tDiffuse, vUv + o).rgb;
          float rs = coc(dist(vUv + o));
          float w = smoothstep(rr * r0 - 1.5, rr * r0 + 0.5, max(rs, r0 * 0.6));
          w *= 1.0 + 2.5 * smoothstep(1.2, 5.0, dot(sc, vec3(0.3, 0.55, 0.15)));   // highlights bloom into discs
          acc += sc * w; ws += w;
        }
        gl_FragColor = vec4(acc / ws, c0.a);
      }`,
  });
  dof.material.depthTest = false; dof.material.depthWrite = false;
  { const base = dof.render.bind(dof); dof.render = (r, w, rb, dt, m) => { dof.uniforms.tDepth.value = rb.depthTexture; base(r, w, rb, dt, m); }; }
  dof.enabled = DOF_OK;
  if (DOF_OK) composer.addPass(dof);
  const outPass = new OutputPass();
  composer.addPass(outPass);
  const finish = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uVig: { value: 0.42 }, uGrain: { value: 0.035 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uVig, uGrain; uniform vec2 uRes; varying vec2 vUv;
      float h(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
      void main(){
        vec4 c = texture2D(tDiffuse, vUv);
        vec2 q = vUv - 0.5; q.x *= uRes.x / uRes.y;
        float v = smoothstep(1.15, 0.28, length(q));
        c.rgb *= mix(1.0 - uVig, 1.0, v);
        c.rgb += (h(vUv * uRes + fract(uTime * 7.31) * 311.0) - 0.5) * uGrain;
        gl_FragColor = c;
      }`,
  });
  composer.addPass(finish);

  /* shared uniforms */
  const U = {
    time: { value: 0 }, px: { value: 600 }, res: { value: new THREE.Vector2(1, 1) },
    fogColor: { value: scene.fog.color }, fogDensity: { value: scene.fog.density },
  };

  /* ---------------------------------------------------------------- lights */
  const hemi = new THREE.HemisphereLight('#3D4FA8', '#0E1432', 0.75);
  const MOON_DIR = new THREE.Vector3(-0.52, 0.34, -0.78).normalize();
  const moon = new THREE.DirectionalLight('#BCD0FF', 1.25);
  moon.target.position.set(52, 0, -62);
  moon.position.set(-0.42, 0.55, 0.72).normalize().multiplyScalar(190).add(moon.target.position);   // moonlight falls on the facades
  if (SHADOWS) {
    moon.castShadow = true;
    moon.shadow.mapSize.set(4096, 4096);
    Object.assign(moon.shadow.camera, { left: -128, right: 128, top: 110, bottom: -110, near: 20, far: 400 });
    moon.shadow.camera.updateProjectionMatrix();
    moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.08; moon.shadow.radius = 4;
  }
  scene.add(hemi, moon, moon.target);
  // rim light shared by every snowy material: moonlit edges outdoors, a warm whisper indoors
  const RIM = { uRim: { value: 0.5 }, uRimCol: { value: new THREE.Color('#9FB8FF') } };
  const pool = [];
  for (let i = 0; i < 4; i++) { const l = new THREE.PointLight('#FFB45A', 0, 0, 2); scene.add(l); pool.push(l); }
  const flash = new THREE.PointLight('#FFC94D', 0, 0, 1.6); scene.add(flash);   // firework flash
  const spot = new THREE.SpotLight('#FFF0DA', 0, 0, 0.14, 0.5, 0);
  spot.position.set(130, 17, -136); spot.target.position.set(130, 9.5, -182.8);
  scene.add(spot, spot.target);

  /* ---------------------------------------------------------------- GLSL bits */
  const NOISE = `
    float jh(vec3 p){ p = fract(p*0.3183099+.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    float jn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
      return mix(mix(mix(jh(i),jh(i+vec3(1,0,0)),f.x),mix(jh(i+vec3(0,1,0)),jh(i+vec3(1,1,0)),f.x),f.y),
                 mix(mix(jh(i+vec3(0,0,1)),jh(i+vec3(1,0,1)),f.x),mix(jh(i+vec3(0,1,1)),jh(i+vec3(1,1,1)),f.x),f.y),f.z); }
    float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
    vec3 glitter(vec3 wp, vec3 n, float dens){
      vec3 V = normalize(cameraPosition - wp);
      vec2 uv = abs(n.y) > 0.6 ? wp.xz : (abs(n.x) > abs(n.z) ? wp.zy : wp.xy);
      vec2 g = uv * dens; vec2 c = floor(g); vec2 f = fract(g) - 0.5;
      float h = h12(c);
      float tw = h12(c + floor(V.xz * 55.0 + V.y * 29.0));
      float s = step(0.972, h) * step(0.55, tw);
      float d = length(cameraPosition - wp);
      s *= smoothstep(0.22, 0.0, length(f)) * smoothstep(22.0, 2.0, d) * smoothstep(0.08, 0.35, abs(dot(n, V)));
      vec3 tint = mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.85, 0.7), h12(c + 7.1));
      return tint * s;
    }`;

  /* snow on any upward face + view-dependent glitter; needle/plaster variation */
  function snowify(mat, o = {}) {
    const u = {
      uSnowLo: { value: o.lo ?? 0.62 }, uSnowHi: { value: o.hi ?? 0.86 },
      uSnowCol: { value: new THREE.Color(o.snow || '#EEF3FF') },
      uGlit: { value: o.glit ?? 2.2 }, uDens: { value: o.dens ?? 9 }, uVar: { value: o.vary ?? 0.25 },
      uRim: RIM.uRim, uRimCol: RIM.uRimCol,
    };
    mat.userData.snow = u;
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = 'varying vec3 vWP; varying vec3 vWN;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        { vec4 w4 = vec4(transformed, 1.0); vec3 n3 = objectNormal;
          #ifdef USE_INSTANCING
            w4 = instanceMatrix * w4; n3 = mat3(instanceMatrix) * n3;
          #endif
          w4 = modelMatrix * w4; vWP = w4.xyz; vWN = normalize(mat3(modelMatrix) * n3); }`);
      sh.fragmentShader = 'varying vec3 vWP; varying vec3 vWN;\nuniform float uSnowLo, uSnowHi, uGlit, uDens, uVar, uRim; uniform vec3 uSnowCol, uRimCol;\n' + sh.fragmentShader
        .replace('#include <common>', '#include <common>\n' + NOISE)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float sn = jn(vWP * 2.1) * 0.6 + jn(vWP * 6.3) * 0.3 + jn(vWP * 17.0) * 0.1;
          vec3 wn = normalize(vWN);
          float sMask = smoothstep(uSnowLo, uSnowHi, wn.y + (sn - 0.5) * 0.45);
          diffuseColor.rgb *= 1.0 + (sn - 0.5) * uVar * 2.0;
          diffuseColor.rgb = mix(diffuseColor.rgb, uSnowCol, sMask);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance += glitter(vWP, wn, uDens) * uGlit * sMask;
          { vec3 Vv = normalize(cameraPosition - vWP); float rim = pow(1.0 - clamp(abs(dot(wn, Vv)), 0.0, 1.0), 3.0);
            totalEmissiveRadiance += uRimCol * rim * uRim * (0.25 + 0.75 * sMask) * (0.35 + 0.65 * clamp(wn.y * 0.5 + 0.5, 0.0, 1.0)); }`);
    };
    mat.customProgramCacheKey = () => 'snowify2';
    return mat;
  }

  /* string-light / glow points (additive, travelling twinkle waves) */
  const LIGHT_VS = `
    attribute vec3 color; attribute float aPh;
    uniform float uTime, uPx, uSize, uTw, uWave, uMinPx, fogDensity, uFogK;
    varying vec3 vC; varying float vFog;
    void main(){
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * mv;
      float d = max(-mv.z, 0.1);
      vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz;
      float wave = 0.5 + 0.5 * sin(uTime * 2.4 - (wp.x * 0.42 + wp.z * 0.31 + wp.y * 0.55) + aPh * 0.5);
      float tw = 0.5 + 0.5 * sin(uTime * (1.7 + fract(aPh * 3.7) * 3.1) + aPh * 9.0);
      float b = mix(1.0, 0.18 + 1.05 * wave * wave, uWave) * (1.0 - uTw * 0.55 * tw);
      b += uTw * 1.4 * step(0.965, fract(aPh * 17.13 + floor(uTime * 2.5 + aPh) * 0.618));
      vC = color * b;
      gl_PointSize = clamp(uSize * uPx / d, uMinPx, 96.0);
      float fd = fogDensity * uFogK * d; vFog = exp(-fd * fd);
    }`;
  const LIGHT_FS = `
    uniform float uCore, uHalo, uGain; varying vec3 vC; varying float vFog;
    void main(){
      vec2 c = gl_PointCoord - 0.5; float r = length(c) * 2.0; if (r > 1.0) discard;
      float core = smoothstep(0.45, 0.0, r); float halo = exp(-r * r * 4.5);
      vec3 col = vC * (core * uCore * 1.3 + halo * uHalo * 0.8) * uGain * vFog;
      gl_FragColor = vec4(min(col, vec3(2.2)), 1.0);
    }`;
  function lightPoints(pos, col, o = {}) {
    const n = pos.length / 3;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const ph = new Float32Array(n); for (let i = 0; i < n; i++) ph[i] = R() * 100;
    g.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: {
        uTime: U.time, uPx: U.px, fogDensity: U.fogDensity,
        uSize: { value: o.size ?? 0.2 }, uTw: { value: o.tw ?? 0.35 }, uWave: { value: o.wave ?? 1 },
        uMinPx: { value: o.minPx ?? 2.2 }, uCore: { value: o.core ?? 1 }, uHalo: { value: o.halo ?? 0.95 },
        uGain: { value: o.gain ?? 1 }, uFogK: { value: o.fogK ?? 0.75 },
      },
      vertexShader: LIGHT_VS, fragmentShader: LIGHT_FS,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const p = new THREE.Points(g, m);
    p.renderOrder = 5;
    return p;
  }
  /* festive bulb palette (linear, HDR) */
  const FEST = [
    [3.2, 0.32, 0.42],   // red #E8384F
    [0.25, 2.6, 1.05],   // emerald #1FA36B
    [3.4, 2.2, 0.55],    // gold #FFC94D
    [3.2, 2.6, 1.6],     // warm white #FFE7B0
    [0.5, 1.2, 3.6],     // blue
  ];
  const WARM = [[3.4, 2.3, 0.9], [3.2, 2.6, 1.6], [3.6, 1.9, 0.55]];
  const pick = (pal, i) => pal[i % pal.length];
  function pushCol(arr, c, k = 1) { arr.push(c[0] * k, c[1] * k, c[2] * k); }

  /* catenary garland between a and b: bulbs + dark wire; pal = palette or 'fest' */
  const wires = [];
  function garland(a, b, sag, step, P, C, pal = FEST, offset = 0) {
    const len = a.distanceTo(b);
    const n = Math.max(2, Math.round(len / step));
    for (let i = 1; i < 8; i++) { const t = i / 8; if (!clearOfPath(lerp(a.x, b.x, t), lerp(a.y, b.y, t) - sag * 4 * t * (1 - t) - 0.3, lerp(a.z, b.z, t), 0.6, () => 0.3)) return; }
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = lerp(a.x, b.x, t), y = lerp(a.y, b.y, t) - sag * 4 * t * (1 - t), z = lerp(a.z, b.z, t);
      pts.push(new THREE.Vector3(x, y, z));
      if (i > 0 && i < n) { P.push(x, y - 0.06, z); pushCol(C, pick(pal, i + offset)); }
    }
    wires.push(pts);
  }

  /* ---------------------------------------------------------------- textures */
  function canvasTex(w, h, draw, o = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); draw(g, w, h);
    const t = new THREE.CanvasTexture(c);
    if (o.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(o.repeat[0], o.repeat[1]); }
    return t;
  }
  function windowTex(kind) {
    const H = kind === 'wide' ? 80 : 192;
    return canvasTex(128, H, (g, w, h) => {
      g.fillStyle = '#120d12'; g.fillRect(0, 0, w, h);
      const pad = 9;
      g.save(); g.beginPath();
      if (kind === 'arch') { g.moveTo(pad, h - pad); g.lineTo(pad, w / 2); g.arc(w / 2, w / 2, w / 2 - pad, Math.PI, 0); g.lineTo(w - pad, h - pad); g.closePath(); }
      else if (kind === 'round') g.arc(w / 2, h / 2, w / 2 - pad, 0, Math.PI * 2);
      else g.rect(pad, pad, w - 2 * pad, h - 2 * pad);
      g.clip();
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#ffc77c'); gr.addColorStop(0.55, '#ffa94e'); gr.addColorStop(1, '#ff8a3a');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const rg = g.createRadialGradient(w / 2, h * 0.72, 4, w / 2, h * 0.72, h * 0.7);
      rg.addColorStop(0, 'rgba(255,244,214,.95)'); rg.addColorStop(1, 'rgba(255,244,214,0)');
      g.fillStyle = rg; g.fillRect(0, 0, w, h);
      const cg = g.createLinearGradient(0, 0, w, 0);
      cg.addColorStop(0, 'rgba(110,18,22,.85)'); cg.addColorStop(0.2, 'rgba(110,18,22,0)');
      cg.addColorStop(0.8, 'rgba(110,18,22,0)'); cg.addColorStop(1, 'rgba(110,18,22,.85)');
      g.fillStyle = cg; g.fillRect(0, 0, w, h);
      g.fillStyle = '#24160f';
      if (kind === 'wide') { for (let i = 1; i < 4; i++) g.fillRect(i * w / 4 - 2, 0, 4, h); }
      else { g.fillRect(w / 2 - 3, 0, 6, h); g.fillRect(0, h * 0.4, w, 5); }
      g.restore();
    });
  }
  function textTex(text, o = {}) {
    const w = o.w || 1024, h = o.h || 192;
    return canvasTex(w, h, (g) => {
      const fam = o.font || 'Unbounded';
      let size = Math.round(h * (o.size || 0.56));
      g.font = `${o.weight || 600} ${size}px ${fam}, system-ui, sans-serif`;
      const mw = g.measureText(text).width;
      if (mw > w * 0.92) { size = Math.floor(size * (w * 0.92) / mw); g.font = `${o.weight || 600} ${size}px ${fam}, system-ui, sans-serif`; }
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = o.glow || 'rgba(255,190,110,.95)'; g.shadowBlur = h * 0.14;
      g.fillStyle = o.color || '#FFE9C4';
      g.fillText(text, w / 2, h / 2 + size * 0.04);
      g.shadowBlur = 0; g.fillText(text, w / 2, h / 2 + size * 0.04);
    });
  }
  const radialTex = canvasTex(128, 128, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, w);
  });

  /* ---------------------------------------------------------------- materials */
  const M = {};
  M.ground = snowify(new THREE.MeshStandardMaterial({ color: '#F2F5FF', roughness: 0.86 }), { lo: -3, hi: -2, glit: 3.2, dens: 8.5, vary: 0.06 });
  M.needle = snowify(new THREE.MeshStandardMaterial({ color: '#1C3A35', roughness: 0.95 }), { lo: 0.5, hi: 0.82, glit: 1.6, dens: 14, vary: 0.45 });
  M.gold = new THREE.MeshStandardMaterial({ color: '#E2B566', metalness: 1, roughness: 0.28 });
  M.brass = new THREE.MeshStandardMaterial({ color: '#C99A52', metalness: 1, roughness: 0.22 });
  M.iron = new THREE.MeshStandardMaterial({ color: '#1A1D2B', metalness: 0.7, roughness: 0.45 });
  M.wire = new THREE.MeshBasicMaterial({ color: '#05070d' });
  M.velvet = new THREE.MeshPhysicalMaterial({ color: '#7A0B1E', roughness: 0.78, sheen: 1, sheenColor: new THREE.Color('#FF5C6F'), sheenRoughness: 0.35 });
  M.wood = new THREE.MeshStandardMaterial({ color: '#4A2716', roughness: 0.5 });
  M.darkWall = new THREE.MeshStandardMaterial({ color: '#4A0F1A', roughness: 0.9 });
  M.black = new THREE.MeshStandardMaterial({ color: '#0B0A10', roughness: 0.95 });
  const plasterCache = new Map();
  function plaster(color, snow = true) {
    const k = color + snow;
    if (!plasterCache.has(k)) {
      const m = new THREE.MeshStandardMaterial({ color, roughness: 0.82 });
      plasterCache.set(k, snow ? snowify(m, { lo: 0.78, hi: 0.92, glit: 1.6, vary: 0.12 }) : m);
    }
    return plasterCache.get(k);
  }
  const glowBasic = (hex, k) => { const m = new THREE.MeshBasicMaterial({ color: hex }); m.color.multiplyScalar(k); return m; };

  /* ---------------------------------------------------------------- geometry helpers */
  const dummy = new THREE.Object3D();
  const tmpC = new THREE.Color();
  function box(w, h, d, mat, x, y, z, parent) {
    const mn = Math.min(w, h, d), r = Math.min(0.14, mn * 0.18);
    const m = new THREE.Mesh(mn > 0.25 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y + h / 2, z); parent.add(m); return m;
  }
  function instanced(geo, mat, list, parent, colorFn) {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((t, i) => {
      dummy.position.set(t.x, t.y, t.z);
      dummy.rotation.set(t.rx || 0, t.ry || 0, t.rz || 0);
      dummy.scale.set(t.sx ?? t.s ?? 1, t.sy ?? t.s ?? 1, t.sz ?? t.sx ?? t.s ?? 1);
      dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
      if (colorFn) im.setColorAt(i, colorFn(t, i, tmpC));
    });
    im.computeBoundingSphere();
    parent.add(im); return im;
  }

  /* soft stylised spruce: drooping lathe tiers, welded & smoothed; normalised to height 1 */
  function spruceGeo(seed, seg, tiers, fine = 0) {
    const rnd = mulberry(seed);
    const parts = [];
    for (let k = 0; k < tiers; k++) {
      const t = k / tiers;
      const y0 = 0.08 + 0.8 * Math.pow(t, 0.9);
      const r = 0.3 * Math.pow(1 - t, 1.08) + 0.03;
      const h = 0.25 - 0.08 * t;
      const prof = [[0.001, 0.2 * h], [0.25 * r, 0.12 * h], [0.6 * r, -0.03 * h], [0.93 * r, -0.13 * h], [r, -0.05 * h], [0.86 * r, 0.1 * h], [0.55 * r, 0.42 * h], [0.22 * r, 0.8 * h], [0.001, h]];
      const g = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), seg);
      const pos = g.attributes.position;
      const ph = rnd() * 6.283, ph2 = rnd() * 6.283, ph3 = rnd() * 6.283, lobes = (fine ? 15 : 9) + Math.floor(rnd() * (fine ? 6 : 4));
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const rad = Math.hypot(x, z);
        if (rad > 1e-4) {
          const a = Math.atan2(z, x), e = rad / r;
          const w = 0.5 + 0.5 * Math.sin(a * lobes + ph);
          const tip = Math.pow(Math.abs(Math.sin(a * lobes * 0.5 + ph)), 6);
          let f = 1 + (0.16 * w + 0.12 * tip + 0.05 * Math.sin(a * 19 + ph2) - 0.1) * e;
          let dy = 0.3 * h * e * e * (0.55 + 0.45 * w);
          if (fine) {
            // second octave of branchlets and ragged needle tips, tips droop further
            const w2 = 0.5 + 0.5 * Math.sin(a * lobes * 2.3 + ph3), j = Math.sin(a * 53 + ph2 * 3.0) * Math.sin(a * 31 + ph);
            f += (0.06 * w2 + 0.01 * j) * e * e;
            dy += 0.12 * h * e * e * e * (w2 + tip);
          }
          x *= f; z *= f; y -= dy;
        }
        pos.setXYZ(i, x, y + y0, z);
      }
      g.deleteAttribute('uv');
      parts.push(g);
    }
    const trunk = new THREE.CylinderGeometry(0.025, 0.045, 0.16, 7, 1, true); trunk.translate(0, 0.08, 0); trunk.deleteAttribute('uv');
    parts.push(trunk);
    const merged = BGU.mergeVertices(BGU.mergeGeometries(parts.map((p) => p.index ? p : BGU.mergeVertices(p))), 1e-4);
    merged.computeVertexNormals();
    return merged;
  }
  const TREE_HI = [spruceGeo(11, 40, 9), spruceGeo(23, 36, 8), spruceGeo(37, 36, 8)];
  const TREE_LO = spruceGeo(51, 14, 6);
  const TREE_NEAR = spruceGeo(71, 88, 15, 1);   // close-up firs that frame the hero: many tiers, fine branchlets
  const treeRadius = (yn) => (yn < 0.06 || yn > 1) ? 0 : 0.33 * Math.pow(Math.max(0, 1 - yn), 1.05) + 0.015;

  function columnGeo(r, h) {
    const g = new THREE.CylinderGeometry(r * 0.9, r, h, 40, 1, false);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), rad = Math.hypot(x, z);
      if (rad > r * 0.5) {
        const k = 1 - 0.07 * (0.5 + 0.5 * Math.cos(Math.atan2(z, x) * 20));
        p.setX(i, x * k); p.setZ(i, z * k);
      }
    }
    g.computeVertexNormals(); g.translate(0, h / 2, 0);
    const base = new THREE.BoxGeometry(r * 2.6, r * 0.6, r * 2.6); base.translate(0, r * 0.3, 0);
    const cap = new THREE.BoxGeometry(r * 2.7, r * 0.5, r * 2.7); cap.translate(0, h - r * 0.25, 0);
    const neck = new THREE.CylinderGeometry(r * 1.15, r * 0.95, r * 0.5, 24); neck.translate(0, h - r * 0.75, 0);
    return BGU.mergeGeometries([g.toNonIndexed(), base.toNonIndexed(), cap.toNonIndexed(), neck.toNonIndexed()]);
  }

  /* ---------------------------------------------------------------- ground */
  function hash2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
  function vnoise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1, y * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3) * 0.15;
  const pathX = (z) => 0.9 * Math.sin(z * 0.055);
  const rectMask = (x, z, x0, x1, z0, z1, soft) => 1 - smooth(0, soft, Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)));
  function flatness(x, z) {
    let f = 0;
    if (z > -72) f = Math.max(f, 1 - smooth(2.2, 5, Math.abs(x - pathX(z))));
    f = Math.max(f, rectMask(x, z, -36, 36, -112, -64, 6));
    f = Math.max(f, rectMask(x, z, -30, 30, -70, -14, 9));   // the plaza in front of the theatre (hero)
    f = Math.max(f, rectMask(x, z, 18, 160, -101, -56, 5));
    f = Math.max(f, rectMask(x, z, 100, 165, -220, -96, 1));
    return f;
  }
  function groundY(x, z) {
    const f = flatness(x, z);
    const h = (fbm(x * 0.045 + 3.1, z * 0.045 - 1.7) - 0.33) * 2.4;
    let berm = 0;
    if (z > -14) { const d = Math.abs(x - pathX(z)); berm = smooth(2.2, 3.6, d) * (1 - smooth(3.6, 7, d)) * 0.6; }
    return h * (1 - f) + berm + vnoise(x * 0.6, z * 0.6) * 0.07 * f;
  }

  /* ---------------------------------------------------------------- groups */
  const G = {
    outdoor: new THREE.Group(), foyer: new THREE.Group(), hall: new THREE.Group(), stage: new THREE.Group(),
  };
  Object.values(G).forEach((g) => scene.add(g));
  const flares = [];          // street buildings: { mat, base, v, until }
  const LP = [], LC = [];     // outdoor string lights
  const HP = [], HC = [];     // outdoor lamp halos
  let starBurst = null;       // soft starburst behind the city-tree star

  /* ---- sky (night gradient, violet horizon, stars, moon + halo) ---- */
  const SKY_FS = `
    varying vec3 vDir; uniform float uTime; uniform vec3 uMoon;
    float hs(vec3 p){ p = fract(p*0.3183099+.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    void main(){
      vec3 d = normalize(vDir); float y = d.y;
      vec3 top = vec3(0.0024, 0.0037, 0.0137), mid = vec3(0.0070, 0.0116, 0.0595), hor = vec3(0.0232, 0.0130, 0.1070);
      vec3 col = mix(hor, mid, smoothstep(-0.02, 0.22, y));
      col = mix(col, top, smoothstep(0.2, 0.75, y));
      float city = pow(max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(0.3, 0.0, -1.0))), 0.0), 3.0);
      col += vec3(0.06, 0.028, 0.05) * city * (1.0 - smoothstep(-0.02, 0.18, y));
      col = mix(col, hor * 0.7, smoothstep(0.0, -0.12, y));
      // stars
      for (int k = 0; k < 2; k++){
        float sc = k == 0 ? 180.0 : 330.0;
        vec3 sp = d * sc; vec3 cell = floor(sp); float s = hs(cell + float(k) * 13.0);
        float th = k == 0 ? 0.9935 : 0.986;
        float st = step(th, s) * smoothstep(0.03, 0.3, y) * smoothstep(0.42, 0.0, length(fract(sp) - 0.5));
        float tw = 0.55 + 0.45 * sin(uTime * (1.5 + s * 3.0) + s * 60.0);
        col += vec3(0.9, 0.93, 1.0) * st * tw * (k == 0 ? 1.6 : 0.55);
      }
      // moon: disc, soft halo, wide glow
      float m = dot(d, uMoon);
      float disc = smoothstep(0.99955, 0.99975, m);
      float mot = 0.85 + 0.15 * sin(d.x * 900.0) * sin(d.y * 700.0);
      col = mix(col, vec3(2.2, 2.15, 1.95) * mot, disc);
      col += vec3(0.35, 0.4, 0.6) * pow(max(m, 0.0), 900.0) * 0.9;
      col += vec3(0.05, 0.06, 0.12) * pow(max(m, 0.0), 40.0);
      gl_FragColor = vec4(col, 1.0);
    }`;
  const skyMat = new THREE.ShaderMaterial({
    uniforms: { uTime: U.time, uMoon: { value: MOON_DIR } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), skyMat);
  sky.renderOrder = -10; sky.frustumCulled = false;
  G.outdoor.add(sky);

  /* ---- ground ---- */
  {
    const W = 270, D = 210;
    const g = new THREE.PlaneGeometry(W, D, 270, 210);
    g.rotateX(-Math.PI / 2); g.translate(45, 0, -70);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, groundY(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, M.ground);
    G.outdoor.add(mesh);
  }

  /* ---------------------------------------------------------------- camera path */
  const KEYS = [
    // [pos], [target], portrait-dolly
    [[0, 2.0, -33], [0, 26.5, -89], 1.3],                  // 0 hero: wide, low, centred on the giant tree before the facade
    [[2, 2.3, -44], [0, 15, -96], 0.85],
    [[4, 2.5, -59], [-1, 11, -102], 0.95],
    [[20, 2.6, -70], [-2, 9.5, -106], 1.0],               // 1 square (pushka) - beside the afisha column, looking back across the tree
    [[22, 3.0, -67], [56, 6.2, -102], 1.0],
    [[24, 3.4, -63], [90, 6.0, -93], 1.0],                 // 2 street
    [[84, 3.0, -76], [128, 4.6, -98], 1.05],
    [[125, 2.6, -85], [130, 3.4, -100], 1.0],
    [[130, 2.6, -94], [130, 2.9, -112], 1.0],
    [[129.4, 2.8, -100.6], [131, 3.0, -118], 1.0],
    [[123, 3.0, -104], [136, 3.4, -121], 1.15],             // 3 foyer
    [[128.5, 3.0, -118], [130, 3.6, -140], 1.0],
    [[130, 3.6, -126.6], [130, 5.2, -170], 1.0],
    [[130, 8.4, -137], [130, 7.8, -182], 1.1],              // 4 hall
    [[130, 7.6, -150], [130, 8.8, -190], 1.05],
    [[130, 6.4, -166], [130, 8.4, -194], 1.12],             // 5 stage
  ];
  const LOC_IDX = [0, 3, 5, 10, 13, 15];
  /* clearance: nothing may stand within CLEAR units of the camera at any scroll position.
     The path is sampled for both landscape and portrait framings, plus the hero intro pull-back. */
  const CLEAR = 3;
  const PATH_SAMPLES = (() => {
    const out = [];
    for (const por of [0, 1]) {
      const P = KEYS.map(([p, t, k]) => { const vp = new THREE.Vector3(...p), vt = new THREE.Vector3(...t); const y = vp.y; const o = vt.clone().add(vp.sub(vt).multiplyScalar(1 + (k - 1) * por)); o.y = y; return o; });
      const c = new THREE.CatmullRomCurve3(P, false, 'centripetal');
      for (let i = 0; i <= 400; i++) out.push(c.getPoint(i / 400));
      const t0 = new THREE.Vector3(...KEYS[0][1]), d = t0.clone().sub(P[0]).normalize();
      for (let i = 0; i <= 10; i++) out.push(P[0].clone().addScaledVector(d, -9.5 * i / 10).add(new THREE.Vector3(0, 2.3 * i / 10, 0)));
    }
    return out;
  })();
  function clearOfPath(x, y, z, h, rAt) {
    for (const p of PATH_SAMPLES) {
      const dy = p.y - y; if (dy < -CLEAR || dy > h + CLEAR) continue;
      const dx = p.x - x, dz = p.z - z; if (Math.abs(dx) > 40 || Math.abs(dz) > 40) continue;
      if (Math.hypot(dx, dz) - rAt(clamp(dy / h, 0, 1)) < CLEAR) return false;
    }
    return true;
  }
  const treeClear = (t) => clearOfPath(t.x, t.y, t.z, t.s, (yn) => treeRadius(yn) * t.s * t.f);
  let culledTrees = 0;

  /* ---- trees (instanced) ---- */
  const treeList = [[], [], []], treeLo = [], treeNear = [];
  function addTree(x, z, h, opts = {}) {
    const f = opts.sx ?? rr(0.85, 1.15);
    const t = { x, y: groundY(x, z) - 0.15, z, s: h, f, sx: h * f, sy: h, sz: h * f, ry: R() * 6.28, rx: rr(-0.03, 0.03), rz: rr(-0.03, 0.03) };
    if (opts.lo) treeLo.push(t); else if (opts.near) treeNear.push(t); else treeList[Math.floor(R() * 3)].push(t);
    return t;
  }
  const inSquare = (x, z) => x > -40 && x < 40 && z < -60 && z > -116;
  const inStreet = (x, z) => x > 14 && x < 165 && z < -52 && z > -104;
  // hero framing trees
  const N1 = { near: 1 };
  addTree(-10.6, -1.5, 18, { near: 1, sx: 1.0 }); addTree(11.0, -3, 16, N1); addTree(-10.2, -10, 16, N1); addTree(10.4, -15, 17, N1);
  for (let i = 0; i < 150; i++) {
    const side = R() < 0.5 ? -1 : 1;
    const z = rr(-66, 22);
    const x = pathX(z) + side * (9 + Math.pow(R(), 1.3) * 40);
    if (inSquare(x, z) || (x > 12 && z < -46) || (z < -16 && Math.abs(x) < 34)) continue;
    addTree(x, z, rr(8, 17));
  }
  for (let i = 0; i < 26; i++) { const side = R() < 0.5 ? -1 : 1; const z = rr(-15, 14); addTree(pathX(z) + side * rr(4.2, 6.5), z, rr(1.6, 3.6)); }
  // square edges and behind the facade
  for (let i = 0; i < 34; i++) { const side = R() < 0.6 ? -1 : 1, x = side * rr(40, 64), z = rr(-62, -120); if (!inStreet(x, z) && !(x > 0 && z > -66)) addTree(x, z, rr(10, 18)); }
  for (let i = 0; i < 70; i++) addTree(rr(-70, 24), rr(-122, -175), rr(12, 22), { lo: true });
  // behind the street, beyond the far end
  // behind the street facades, but never inside the theatre's foyer/hall volume (x 100..162, z < -96)
  for (let i = 0; i < 70; i++) { const x = rr(24, 175), z = rr(-114, -165); if (x > 100 && x < 162) continue; addTree(x, z, rr(12, 22), { lo: true }); }
  for (let i = 0; i < 20; i++) addTree(rr(160, 190), rr(-50, -110), rr(10, 18), { lo: true });
  const needleTint = (t, i, c) => c.setRGB(rr(0.78, 1.1), rr(0.85, 1.12), rr(0.85, 1.08));
  function flushTrees() {
    for (const L of [...treeList, treeNear, treeLo]) {
      for (let i = L.length - 1; i >= 0; i--) if (!treeClear(L[i])) { L.splice(i, 1); culledTrees++; }
    }
    treeList.forEach((list, k) => { if (list.length) instanced(TREE_HI[k], M.needle, list, G.outdoor, needleTint); });
    if (treeNear.length) instanced(TREE_NEAR, M.needle, treeNear, G.outdoor, (t, i, c) => c.setRGB(rr(0.5, 0.62), rr(0.58, 0.7), rr(0.62, 0.74)));
    instanced(TREE_LO, M.needle, treeLo, G.outdoor, needleTint);
  }

  /* light up a tree: bulbs on the outer envelope + spiral strings; returns nothing (fills P/C) */
  function treeBulbs(t, n, P, C, pal, spirals = 0) {
    const H = t.s, sx = t.f || 1;
    for (let i = 0; i < n; i++) {
      const yn = 0.1 + Math.pow(R(), 0.85) * 0.84;
      const a = R() * 6.283;
      const r = treeRadius(yn) * H * sx * rr(0.84, 1.0);
      P.push(t.x + Math.cos(a) * r, t.y + yn * H - 0.06 * H * (r / H), t.z + Math.sin(a) * r);
      pushCol(C, pick(pal, Math.floor(R() * 1000)));
    }
    for (let s = 0; s < spirals; s++) {
      const off = s * 6.283 / spirals, turns = 6, m = Math.floor(n * 0.5);
      for (let i = 0; i < m; i++) {
        const u = i / m, yn = 0.12 + u * 0.8, a = off + u * turns * 6.283;
        const r = treeRadius(yn) * H * sx * 0.98;
        P.push(t.x + Math.cos(a) * r, t.y + yn * H - 0.03 * H, t.z + Math.sin(a) * r);
        pushCol(C, WARM[1], 0.9);
      }
    }
  }
  /* glossy baubles on a tree */
  const baubleGeo = new THREE.SphereGeometry(1, 20, 14);
  const baubleMat = new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 0.85, roughness: 0.16 });
  const BAUBLE_COLS = ['#B0122B', '#D9A441', '#0F7A4E', '#E8D2A6', '#2A4FB8', '#B0122B'];
  function treeBaubles(t, n, parent, size) {
    const list = [];
    for (let i = 0; i < n; i++) {
      const yn = 0.12 + R() * 0.78, a = R() * 6.283;
      const r = treeRadius(yn) * t.s * (t.f || 1) * 0.9;
      list.push({ x: t.x + Math.cos(a) * r, y: t.y + yn * t.s - 0.05 * t.s * (r / t.s) - size, z: t.z + Math.sin(a) * r, s: size * rr(0.75, 1.2) });
    }
    instanced(baubleGeo, baubleMat, list, parent, (o, i, c) => c.set(BAUBLE_COLS[i % BAUBLE_COLS.length]));
  }
  function starMesh(size) {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.42 : 1; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y); }
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 2 });
    g.center();
    const m = new THREE.MeshStandardMaterial({ color: '#FFD27A', metalness: 0.6, roughness: 0.25, emissive: '#FFB43C', emissiveIntensity: 4 });
    const mesh = new THREE.Mesh(g, m); mesh.scale.setScalar(size); return mesh;
  }

  /* ---- lamps (instanced posts + lantern glass + halos + ground pools) ---- */
  const lampList = [];
  function lamp(x, z, h = 4.2, yaw = 0) { const y = groundY(x, z); if (!clearOfPath(x, y, z, h + 0.6, () => 0.7)) return; lampList.push({ x, y, z, h, yaw }); }
  // forest path lanterns (leading lines toward the theatre)
  [[-2.9, -9]].forEach(([dx, z]) => lamp(pathX(z) + dx, z, 3.0));
  // plaza: symmetric people-height lamps leading to the tree
  [[-8, -48], [8, -48], [-8.5, -61], [8.5, -61]].forEach(([x, z]) => lamp(x, z, 4.2));
  // square
  [[-9, -74], [9, -74], [-19, -86], [19, -86], [-9, -97], [9, -97], [-28, -76], [28, -76]].forEach(([x, z]) => lamp(x, z, 4.6));
  // street, both sides
  for (let x = 30; x <= 150; x += 22) { lamp(x + 11, -94.5, 4.6); if (x > 40) lamp(x, -68, 4.6); }

  /* ---------------------------------------------------------------- LOCATION 1: square */
  const theatre = new THREE.Group(); G.outdoor.add(theatre);
  function windowsMesh(tex, list, parent, gain = 2.6) {
    const mat = new THREE.MeshBasicMaterial({ map: tex });
    mat.color.setScalar(gain);
    instanced(new THREE.PlaneGeometry(1, 1), mat, list, parent, (w, i, c) => c.setScalar(w.b ?? rr(0.45, 1.1)));
    return mat;
  }
  const TEX = { rect: windowTex('rect'), arch: windowTex('arch'), round: windowTex('round'), wide: windowTex('wide') };

  /* classical facade with portico (square theatre and the БДТ on the street) */
  function classical(o) {
    const g = new THREE.Group(); o.parent.add(g);
    const { cx, zf, w, h, depth } = o;
    const wall = plaster(o.color), trim = plaster(o.trim || '#F3EEE6');
    if (o.door) {
      // shell with a real door opening (we walk through it)
      const dw = o.door.w, dh = o.door.h, base = FY;
      box((w - dw) / 2, h, 0.6, wall, cx - dw / 2 - (w - dw) / 4, 0, zf - 0.3, g);
      box((w - dw) / 2, h, 0.6, wall, cx + dw / 2 + (w - dw) / 4, 0, zf - 0.3, g);
      box(dw, h - base - dh, 0.6, wall, cx, base + dh, zf - 0.3, g);
      box(dw, base, 0.6, wall, cx, 0, zf - 0.3, g);
      box(0.6, h, depth, wall, cx - w / 2 + 0.3, 0, zf - depth / 2, g);
      box(0.6, h, depth, wall, cx + w / 2 - 0.3, 0, zf - depth / 2, g);
      box(w, 0.6, depth, wall, cx, h - 0.6, zf - depth / 2, g);
      // door frame glow + open leaves
      const leafMat = M.wood;
      const l1 = box(dw / 2, dh, 0.12, leafMat, 0, 0, 0, g), l2 = box(dw / 2, dh, 0.12, leafMat, 0, 0, 0, g);
      l1.geometry.translate(dw / 4, 0, 0); l2.geometry.translate(-dw / 4, 0, 0);
      l1.position.set(cx - dw / 2, base + dh / 2, zf - 0.6); l2.position.set(cx + dw / 2, base + dh / 2, zf - 0.6);
      l1.rotation.y = 1.25; l2.rotation.y = -1.25;
      box(dw + 0.5, 0.35, 0.3, M.gold, cx, base + dh, zf + 0.05, g);
    } else {
      box(w, h, depth, wall, cx, 0, zf - depth / 2, g);
    }
    box(w + 0.8, 1.1, depth + 0.8, plaster(o.plinth || '#6E6A78', false), cx, 0, zf - depth / 2, g);
    box(w + 1.4, 0.7, depth + 1.0, trim, cx, h, zf - depth / 2, g);
    box(w + 0.6, 0.35, depth + 0.4, trim, cx, h - 1.6, zf - depth / 2, g);
    // windows (two floors), skipping the portico core
    const wl = [];
    const cols = o.cols, gap = w / cols;
    for (let r = 0; r < 2; r++) for (let c = 0; c < cols; c++) {
      const x = cx - w / 2 + gap * (c + 0.5);
      if (o.door && Math.abs(x - cx) < o.door.w * 0.75 && r === 0) continue;
      wl.push({ x, y: r ? h * 0.66 : h * 0.3, z: zf + 0.03, sx: gap * 0.42, sy: r ? h * 0.2 : h * 0.24, b: rr(0.5, 1.15) });
      box(gap * 0.56, 0.18, 0.5, trim, x, (r ? h * 0.66 : h * 0.3) - (r ? h * 0.1 : h * 0.12) - 0.18, zf + 0.12, g);
    }
    const winMat = windowsMesh(o.arch ? TEX.arch : TEX.rect, wl, g);
    // portico
    const pc = o.portico, colH = pc.h, colR = pc.r;
    const stepsD = pc.depth + 1.5;
    for (let s = 0; s < 4; s++) box(pc.w + 2 - s * 0.6, (FY / 4) * (s + 1), stepsD - s * 0.55, plaster('#D9D3CC'), cx, 0, zf + stepsD / 2 - s * 0.27, g);
    const colList = pc.xs.map((dx) => ({ x: cx + dx, y: FY, z: zf + pc.depth - 1.2, s: 1 }));
    instanced(columnGeo(colR, colH), trim, colList, g);
    const ent = box(pc.w + 1.2, 1.5, pc.depth + 0.4, trim, cx, FY + colH, zf + pc.depth / 2 - 0.4, g);
    // pediment
    const s = new THREE.Shape(); const pw = pc.w + 1.6, ph = pc.ped;
    s.moveTo(-pw / 2, 0); s.lineTo(pw / 2, 0); s.lineTo(0, ph); s.closePath();
    const pg = new THREE.ExtrudeGeometry(s, { depth: pc.depth + 0.6, bevelEnabled: false });
    const ped = new THREE.Mesh(pg, trim); ped.position.set(cx, FY + colH + 1.5, zf - 0.6 - 0.2); g.add(ped);
    // frieze sign
    if (o.sign) {
      const t = textTex(o.sign, { w: 1024, h: 128, weight: 600, size: 0.58 });
      const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }); m.color.setScalar(2.4);
      const p = new THREE.Mesh(new THREE.PlaneGeometry(pc.w * 0.86, pc.w * 0.86 / 8), m);
      p.position.set(cx, FY + colH + 0.75, zf + pc.depth - 0.18); g.add(p);
    }
    // doors glow behind the colonnade
    if (!o.door) {
      const dm = glowBasic('#FFB060', 2.0);
      for (const dx of [-pc.w * 0.24, 0, pc.w * 0.24]) {
        const d = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 4.6), dm); d.position.set(cx + dx, FY + 2.3, zf + 0.04); g.add(d);
      }
    }
    // garland swags between columns along the entablature + cornice edge
    const ey = FY + colH - 0.2, ez = zf + pc.depth - 0.1;
    for (let i = 0; i < pc.xs.length - 1; i++) garland(new THREE.Vector3(cx + pc.xs[i], ey, ez), new THREE.Vector3(cx + pc.xs[i + 1], ey, ez), 1.0, 0.32, LP, LC, FEST, i);
    garland(new THREE.Vector3(cx - w / 2 - 0.6, h + 0.75, zf + 0.6), new THREE.Vector3(cx + w / 2 + 0.6, h + 0.75, zf + 0.6), 0.0, 0.45, LP, LC, FEST, 2);
    // pediment outline
    const a = new THREE.Vector3(cx - pw / 2, FY + colH + 1.55, zf + pc.depth + 0.05), b = new THREE.Vector3(cx, FY + colH + 1.55 + ph, zf + pc.depth + 0.05), c2 = new THREE.Vector3(cx + pw / 2, FY + colH + 1.55, zf + pc.depth + 0.05);
    garland(a, b, 0, 0.4, LP, LC, WARM); garland(b, c2, 0, 0.4, LP, LC, WARM);
    // window spill on the snow
    return { group: g, winMat };
  }
  const sq = classical({
    parent: theatre, cx: 0, zf: -108, w: 50, h: 15.5, depth: 16, cols: 14, trim: '#F4EFE7',
    portico: { w: 22, depth: 5.2, h: 11.6, r: 0.62, ped: 4.2, xs: [-10, -7.1, -4.25, -1.45, 1.45, 4.25, 7.1, 10] }, color: '#EFE4D6',
    sign: 'ТЕАТРАЛЬНАЯ ЁЛКА',
  });
  // giant city tree on the square
  const cityTree = { x: 0, y: 0, z: -89, s: 26, f: 1.2 };
  {
    const im = new THREE.InstancedMesh(TREE_NEAR, M.needle, 1);
    dummy.position.set(cityTree.x, 0, cityTree.z); dummy.rotation.set(0, 0.4, 0); dummy.scale.set(26 * 1.2, 26, 26 * 1.2); dummy.updateMatrix();
    im.setMatrixAt(0, dummy.matrix); im.setColorAt(0, tmpC.setRGB(0.9, 1, 0.95)); G.outdoor.add(im);
    treeBulbs(cityTree, small ? 900 : 1300, LP, LC, WARM, 3);   // hundreds of warm bulbs + three gold strings
    treeBulbs(cityTree, small ? 260 : 460, LP, LC, FEST, 0);    // and coloured ones
    treeBaubles(cityTree, small ? 100 : 150, G.outdoor, 0.42);
    const st = starMesh(1.9); st.position.set(cityTree.x, 26.7, cityTree.z); G.outdoor.add(st);
    HP.push(cityTree.x, 26.7, cityTree.z); pushCol(HC, [1.6, 1.1, 0.4]);
    // soft starburst behind the star
    const burstTex = canvasTex(256, 256, (c, w, h) => {
      const g2 = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g2.addColorStop(0, 'rgba(255,236,190,1)'); g2.addColorStop(0.1, 'rgba(255,205,120,0.5)'); g2.addColorStop(0.4, 'rgba(255,170,80,0.1)'); g2.addColorStop(1, 'rgba(255,160,60,0)');
      c.fillStyle = g2; c.fillRect(0, 0, w, h);
      c.translate(w / 2, h / 2); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 12; i++) {
        c.rotate(Math.PI / 6); const L = i % 3 === 0 ? w * 0.5 : w * 0.28;
        const gr = c.createLinearGradient(0, 0, L, 0); gr.addColorStop(0, 'rgba(255,230,170,0.75)'); gr.addColorStop(1, 'rgba(255,200,120,0)');
        c.fillStyle = gr; c.beginPath(); c.moveTo(0, -2.4); c.lineTo(L, 0); c.lineTo(0, 2.4); c.fill();
      }
    });
    starBurst = new THREE.Sprite(new THREE.SpriteMaterial({ map: burstTex, color: new THREE.Color(2.0, 1.7, 1.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    starBurst.scale.set(10, 10, 1); starBurst.position.set(cityTree.x, 26.7, cityTree.z + 0.8); G.outdoor.add(starBurst);
    // the tree's warm light spilling on the snow
    const poolTex = canvasTex(256, 256, (c, w, h) => { const g2 = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g2.addColorStop(0, 'rgba(255,190,110,0.75)'); g2.addColorStop(0.45, 'rgba(255,160,80,0.25)'); g2.addColorStop(1, 'rgba(255,150,70,0)'); c.fillStyle = g2; c.fillRect(0, 0, w, h); });
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(46, 46).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    pool.position.set(cityTree.x, 0.12, cityTree.z + 7); pool.renderOrder = 2; G.outdoor.add(pool);
    // garland canopy: strands radiate from the crown out to the frame edges and over the viewer
    const canopy = [[-4, 11, -27], [4, 11, -27], [-11, 10.5, -29], [11, 10.5, -29], [-19, 10, -32], [19, 10, -32],
      [-30, 9.5, -40], [30, 9.5, -40], [-40, 9, -54], [40, 9, -54], [-44, 9, -72], [44, 9, -72]];
    canopy.forEach(([x, y, z], i) => garland(new THREE.Vector3(cityTree.x + Math.sign(x) * 0.7, 23 - (i % 3) * 0.6, cityTree.z + 2), new THREE.Vector3(x, y, z), 2.2 + (i % 3) * 0.6, 0.55, LP, LC, FEST, i * 7));
    // fence ring of light at the base
    for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; LP.push(cityTree.x + Math.cos(a) * 7.2, 0.9, cityTree.z + Math.sin(a) * 7.2); pushCol(LC, pick(FEST, i)); }
  }
  // afisha column with a glowing poster
  {
    const g = new THREE.Group(); g.position.set(13, 0, -84); G.outdoor.add(g);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.35, 0.8, 32), plaster('#1E3B33', false)); body.position.y = 0.4; g.add(body);
    const posterTex = canvasTex(1024, 512, (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0f1640'); gr.addColorStop(1, '#2a1e5c');
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,${200 + Math.random() * 55},${120 + Math.random() * 100},${Math.random() * 0.8})`; c.beginPath(); c.arc(Math.random() * w, Math.random() * h, Math.random() * 3 + 0.5, 0, 7); c.fill(); }
      c.textAlign = 'center'; c.fillStyle = '#FFE7B0';
      c.font = '300 58px Unbounded, sans-serif'; c.fillText('Театральная', w / 4, 170);
      c.font = '800 128px Unbounded, sans-serif'; c.fillText('Ёлка', w / 4, 300);
      c.font = '400 60px Unbounded, sans-serif'; c.fillStyle = '#FFC94D'; c.fillText('2027', w / 4, 390);
      c.fillStyle = '#FFE7B0'; c.font = '300 58px Unbounded, sans-serif'; c.fillText('Театральная', w * 0.75, 170);
      c.font = '800 128px Unbounded, sans-serif'; c.fillText('Ёлка', w * 0.75, 300);
      c.font = '400 60px Unbounded, sans-serif'; c.fillStyle = '#FFC94D'; c.fillText('2027', w * 0.75, 390);
    });
    const pm = new THREE.MeshStandardMaterial({ map: posterTex, emissiveMap: posterTex, emissive: '#ffffff', emissiveIntensity: 1.25, roughness: 0.6 });
    const poster = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 3.4, 48, 1, true), pm);
    poster.position.y = 2.5; poster.rotation.y = -Math.PI * 0.5; g.add(poster);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.25, 0.35, 32), plaster('#1E3B33', false)); ring.position.y = 4.35; g.add(ring);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.25, 32, 12, 0, 6.283, 0, Math.PI / 2), plaster('#1E3B33')); dome.position.y = 4.5; dome.scale.y = 0.6; g.add(dome);
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), M.gold); fin.position.y = 5.35; g.add(fin);
    for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; LP.push(13 + Math.cos(a) * 1.36, 4.2, -84 + Math.sin(a) * 1.36); pushCol(LC, pick(FEST, i)); }
  }
  // strings from the facade cornice to the square lamps (canopy of lights)
  for (const [x, z] of [[-9, -74], [9, -74], [-19, -86], [19, -86], [-28, -76], [28, -76]]) {
    garland(new THREE.Vector3(Math.sign(x) * 12, 15.6, -107.4), new THREE.Vector3(x, 4.6, z), 1.6, 0.55, LP, LC, FEST, Math.abs(x));
  }
  // forest: strings across the path between trees + a few lit trees by the path
  for (let z = -6; z > -16; z -= 9) {
    const xc = pathX(z);
    garland(new THREE.Vector3(xc - 6.2, 5.6, z), new THREE.Vector3(xc + 6.2, 6.0, z - 3), 1.4, 0.36, LP, LC, FEST, Math.round(-z));
  }
  [[-8.2, -8, 16], [8.4, -13, 17]].forEach(([x, z, h]) => {
    treeBulbs({ x, y: groundY(x, z) - 0.15, z, s: h, f: 1 }, 90, LP, LC, WARM, 0);
  });

  /* ---------------------------------------------------------------- LOCATION 2: street of five venues */
  const street = new THREE.Group(); G.outdoor.add(street);
  const ZF = -98;
  function signPlate(text, x, y, z, w, parent, o = {}) {
    const t = textTex(text, { w: 1024, h: 160, weight: o.weight || 600, size: 0.55, color: o.color, glow: o.glow });
    const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }); m.color.setScalar(o.gain || 1.5);
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 160 / 1024), m);
    plane.position.set(x, y, z + 0.08); parent.add(plane);
    if (o.plaque !== false) box(w * 1.04, w * 160 / 1024 * 1.1, 0.14, M.black, x, y - w * 160 / 1024 * 0.55, z, parent);
    return plane;
  }
  function simpleBuilding(o) {
    const g = new THREE.Group(); street.add(g);
    const { cx, w, h, depth = 12 } = o;
    const wall = plaster(o.color), trim = plaster(o.trim || '#EFE9E1');
    box(w, h, depth, wall, cx, 0, ZF - depth / 2, g);
    box(w + 0.6, 1.0, depth + 0.6, plaster('#4E4A58', false), cx, 0, ZF - depth / 2, g);
    box(w + 1.0, 0.6, depth + 1.0, trim, cx, h, ZF - depth / 2, g);
    const wl = [];
    for (let r = 0; r < o.rows; r++) for (let c = 0; c < o.cols; c++) {
      const x = cx - w / 2 + (w / o.cols) * (c + 0.5), y = 2.6 + r * o.rowH + (o.winY || 0);
      if (o.skip && o.skip(r, c)) continue;
      wl.push({ x, y, z: ZF + 0.03, sx: o.winW, sy: o.winH, b: rr(0.45, 1.15) });
      box(o.winW + 0.4, 0.16, 0.45, trim, x, y - o.winH / 2 - 0.16, ZF + 0.1, g);
    }
    const mat = windowsMesh(TEX[o.kind || 'rect'], wl, g);
    // entrance
    const dm = glowBasic('#FFB060', 1.8);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.2), dm); door.position.set(cx, 1.6 + 0.4, ZF + 0.04); g.add(door);
    box(4.4, 0.25, 1.8, trim, cx, 3.8, ZF + 0.9, g);
    // cornice lights
    garland(new THREE.Vector3(cx - w / 2 - 0.5, h + 0.65, ZF + 0.55), new THREE.Vector3(cx + w / 2 + 0.5, h + 0.65, ZF + 0.55), 0, 0.42, LP, LC, FEST, Math.round(cx));
    flares[o.index] = { mat, base: 2.6, v: 0, until: 0 };
    return g;
  }
  // index 4 · Тобольский драматический (brick, stepped gable)
  {
    const g = simpleBuilding({ index: 4, cx: 38, w: 18, h: 13, color: '#8E4436', trim: '#F0E6DA', rows: 2, cols: 5, rowH: 4.6, winW: 1.5, winH: 2.6, kind: 'arch' });
    const s = new THREE.Shape(); s.moveTo(-6, 0); s.lineTo(-6, 1.2); s.lineTo(-3.5, 1.2); s.lineTo(-3.5, 2.6); s.lineTo(-1.2, 2.6); s.lineTo(-1.2, 3.8); s.lineTo(1.2, 3.8); s.lineTo(1.2, 2.6); s.lineTo(3.5, 2.6); s.lineTo(3.5, 1.2); s.lineTo(6, 1.2); s.lineTo(6, 0); s.closePath();
    const gab = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }), plaster('#8E4436'));
    gab.position.set(38, 13.6, ZF - 1); g.add(gab);
    signPlate('Тобольский драматический', 38, 11.4, ZF + 0.02, 12, g);
  }
  // index 3 · ДК «Нефтяник» (modernist ribbon glazing, roof letters)
  {
    const g = simpleBuilding({ index: 3, cx: 63, w: 22, h: 12, color: '#C9C2B8', trim: '#E9E4DC', rows: 2, cols: 4, rowH: 4.4, winW: 4.4, winH: 2.6, kind: 'wide' });
    for (const x of [55, 59, 67, 71]) box(0.5, 3.6, 0.5, plaster('#E9E4DC'), x, 0, ZF + 3.6, g);
    box(18, 0.4, 4.4, plaster('#E9E4DC'), 63, 3.6, ZF + 2.0, g);
    signPlate('ДК «Нефтяник»', 63, 13.6, ZF - 2, 14, g, { plaque: false, gain: 1.8, weight: 700 });
  }
  // index 2 · Театр кукол (dusty pink, turret with a cone roof, round windows)
  {
    const g = simpleBuilding({ index: 2, cx: 87, w: 16, h: 11, color: '#C99596', trim: '#F4E7E2', rows: 2, cols: 4, rowH: 4.0, winW: 1.7, winH: 1.7, kind: 'round' });
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 6, 32), plaster('#C99596')); tower.position.set(92.5, 14, ZF - 1.5); g.add(tower);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.8, 5, 32), plaster('#2F5E63')); cone.position.set(92.5, 19.5, ZF - 1.5); g.add(cone);
    const tw = windowsMesh(TEX.round, [{ x: 92.5, y: 14.5, z: ZF + 0.72, sx: 1.6, sy: 1.6, b: 1.1 }], g);
    for (let i = 0; i < 26; i++) { const t = i / 25; LP.push(92.5 + Math.cos(t * 6.283 * 2) * (2.8 * (1 - t) + 0.1), 17.2 + t * 4.9, ZF - 1.5 + Math.sin(t * 6.283 * 2) * (2.8 * (1 - t) + 0.1)); pushCol(LC, pick(FEST, i)); }
    signPlate('Театр кукол', 85, 9.6, ZF + 0.02, 9, g);
    flares[2].extra = tw;
  }
  // index 1 · Филармония (tall, arched windows, attic)
  {
    const g = simpleBuilding({ index: 1, cx: 108, w: 18, h: 17, color: '#D9BE8C', trim: '#F4EEE2', rows: 3, cols: 5, rowH: 4.6, winW: 1.6, winH: 3.0, kind: 'arch' });
    box(10, 2.2, 10, plaster('#F4EEE2'), 108, 17.6, ZF - 6, g);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(3, 32, 12, 0, 6.283, 0, Math.PI / 2), plaster('#3E6670')); dome.position.set(108, 19.8, ZF - 6); dome.scale.y = 0.7; g.add(dome);
    signPlate('Филармония', 108, 15.6, ZF + 0.02, 10, g);
  }
  // index 0 · Большой драматический (classical, the door we enter)
  const bdt = classical({
    parent: street, cx: 130, zf: ZF, w: 30, h: 15, depth: 30, cols: 10, color: '#D7DCCD', trim: '#F4F0E8',
    portico: { w: 20, depth: 4.6, h: 10.4, r: 0.55, ped: 3.6, xs: [-9.2, -6.2, -3.3, 3.3, 6.2, 9.2] },
    door: { w: 5, h: 5.6 }, sign: 'БОЛЬШОЙ ДРАМАТИЧЕСКИЙ',
  });
  flares[0] = { mat: bdt.winMat, base: 2.6, v: 0, until: 0 };
  // garlands across the street, from the facades to the near lamps
  for (let x = 30, i = 0; x <= 150; x += 22, i++) {
    if (x > 40) garland(new THREE.Vector3(x + 11, 9.5, ZF + 0.6), new THREE.Vector3(x, 4.7, -68), 2.0, 0.5, LP, LC, FEST, i * 3);
    if (x > 40 && x < 150) garland(new THREE.Vector3(x, 4.7, -68), new THREE.Vector3(x + 22, 4.7, -68), 1.0, 0.5, LP, LC, FEST, i);
  }
  // small lit trees in the gaps between buildings
  [[50.5, -93], [75.5, -93], [97.5, -93], [117.5, -93]].forEach(([x, z]) => {
    const t = addTree(x, z, 5.5, { sx: 1 });
    treeBulbs(t, 70, LP, LC, FEST, 0);
  });
  flushTrees();

  /* ---- lamps: build instanced meshes now that all lamps exist ---- */
  {
    const post = new THREE.CylinderGeometry(0.06, 0.085, 1, 10); post.translate(0, 0.5, 0);
    instanced(post, M.iron, lampList.map((l) => ({ x: l.x, y: l.y, z: l.z, sx: 1, sy: l.h, sz: 1 })), G.outdoor);
    const foot = new THREE.CylinderGeometry(0.15, 0.22, 0.55, 12); foot.translate(0, 0.27, 0);
    instanced(foot, M.iron, lampList.map((l) => ({ x: l.x, y: l.y, z: l.z, s: 1 })), G.outdoor);
    const head = new THREE.CylinderGeometry(0.26, 0.18, 0.55, 6);
    const heads = lampList.map((l) => ({ x: l.x, y: l.y + l.h + 0.3, z: l.z, s: 1 }));
    instanced(head, glowBasic('#FFC27A', 1.7), heads, G.outdoor);
    const caps = lampList.map((l) => ({ x: l.x, y: l.y + l.h + 0.62, z: l.z, s: 1 }));
    instanced(new THREE.ConeGeometry(0.36, 0.3, 6), plaster('#1A1D2B'), caps, G.outdoor);
    lampList.forEach((l) => { HP.push(l.x, l.y + l.h + 0.3, l.z); pushCol(HC, [0.7, 0.45, 0.2]); });
    // warm pools on the snow under every lamp and in front of the theatres
    const decalMat = new THREE.MeshBasicMaterial({ map: radialTex, color: new THREE.Color('#FFB45A').multiplyScalar(0.55), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const dl = lampList.map((l) => ({ x: l.x, y: l.y + 0.06, z: l.z, rx: -Math.PI / 2, sx: 7, sy: 7, sz: 1 }));
    dl.push({ x: 0, y: FY + 0.03, z: -100, rx: -Math.PI / 2, sx: 26, sy: 9, sz: 1 }, { x: 130, y: FY + 0.03, z: -94, rx: -Math.PI / 2, sx: 18, sy: 7, sz: 1 });
    dl.push({ x: cityTree.x, y: 0.08, z: cityTree.z, rx: -Math.PI / 2, sx: 22, sy: 22, sz: 1 });
    instanced(new THREE.PlaneGeometry(1, 1), decalMat, dl, G.outdoor);
  }

  /* ---------------------------------------------------------------- LOCATION 3: foyer & garderobe */
  const FP = [], FC = [];
  {
    const g = G.foyer;
    const x0 = 115.5, x1 = 144.5, z0 = -98.6, z1 = -127, H = 8.6;
    const damask = canvasTex(256, 256, (c, w) => {
      c.fillStyle = '#5E1E22'; c.fillRect(0, 0, w, w);
      c.strokeStyle = 'rgba(214,160,92,.28)'; c.lineWidth = 3;
      for (const [x, y] of [[0, 0], [w, 0], [0, w], [w, w], [w / 2, w / 2]]) {
        c.beginPath(); c.ellipse(x, y, w * 0.18, w * 0.3, 0, 0, 7); c.stroke();
        c.beginPath(); c.ellipse(x, y, w * 0.07, w * 0.14, 0, 0, 7); c.stroke();
      }
    }, { repeat: [10, 4] });
    const cream = new THREE.MeshStandardMaterial({ color: '#ffffff', map: damask, roughness: 0.85 });
    const creamLite = new THREE.MeshStandardMaterial({ color: '#D9C2A0', roughness: 0.6 });
    // parquet
    const parquet = canvasTex(512, 512, (c, w) => {
      c.fillStyle = '#5a3418'; c.fillRect(0, 0, w, w);
      const sw = 32, sl = 128;
      for (let y = -sl; y < w + sl; y += sw) for (let x = -sl; x < w + sl; x += sl) {
        for (const flip of [0, 1]) {
          c.save(); c.translate(x + (flip ? sl / 2 : 0), y); c.rotate(flip ? -Math.PI / 4 : Math.PI / 4);
          const l = 34 + Math.random() * 16; c.fillStyle = `hsl(${24 + Math.random() * 8},${45 + Math.random() * 15}%,${l * 0.55}%)`;
          c.fillRect(0, 0, sl * 0.7, sw * 0.5); c.strokeStyle = 'rgba(20,8,2,.55)'; c.lineWidth = 1.5; c.strokeRect(0, 0, sl * 0.7, sw * 0.5); c.restore();
        }
      }
    }, { repeat: [14, 14] });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z0 - z1), new THREE.MeshStandardMaterial({ map: parquet, color: '#9a7a66', roughness: 0.26, metalness: 0.0, envMapIntensity: 1.6 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(130, FY + 0.005, (z0 + z1) / 2); g.add(floor);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z0 - z1), new THREE.MeshStandardMaterial({ color: '#4A2A1A', roughness: 0.9 }));
    ceil.rotation.x = Math.PI / 2; ceil.position.set(130, FY + H, (z0 + z1) / 2); g.add(ceil);
    // walls (front wall has the street door, back wall the hall door)
    box(130 - 2.5 - x0, H, 0.4, cream, (x0 + 127.5) / 2, FY, z0 - 0.2, g);
    box(x1 - 132.5, H, 0.4, cream, (132.5 + x1) / 2, FY, z0 - 0.2, g);
    box(5, H - 5.6, 0.4, cream, 130, FY + 5.6, z0 - 0.2, g);
    box(0.4, H, z0 - z1, cream, x0 - 0.2, FY, (z0 + z1) / 2, g);
    box(0.4, H, z0 - z1, cream, x1 + 0.2, FY, (z0 + z1) / 2, g);
    const backMats = [cream, cream, cream, cream, cream, M.darkWall];
    const bw = (a, b, y, h) => { const m = new THREE.Mesh(new THREE.BoxGeometry(b - a, h, 0.6), [M.darkWall, M.darkWall, M.darkWall, M.darkWall, cream, M.darkWall]); m.position.set((a + b) / 2, y + h / 2, z1 - 0.3); g.add(m); };
    bw(108, 127.8, FY - 1.2, H + 1.2 + 9); bw(132.2, 152, FY - 1.2, H + 1.2 + 9); bw(127.8, 132.2, FY + 4.8, H + 4.2);
    void backMats;
    // pilasters, wainscot, gilded cornice
    for (let z = -101; z > -126; z -= 4.6) {
      for (const x of [x0 + 0.25, x1 - 0.25]) { box(0.5, H, 0.9, creamLite, x, FY, z, g); box(0.62, 0.4, 1.05, M.gold, x, FY + H - 1.1, z, g); }
    }
    box(0.3, 1.2, z0 - z1, M.wood, x0 + 0.15, FY, (z0 + z1) / 2, g);
    box(x1 - x0, 0.35, 0.5, M.gold, 130, FY + H - 0.5, z1 + 0.25, g);
    box(0.5, 0.35, z0 - z1, M.gold, x0 + 0.25, FY + H - 0.5, (z0 + z1) / 2, g);
    box(0.5, 0.35, z0 - z1, M.gold, x1 - 0.25, FY + H - 0.5, (z0 + z1) / 2, g);
    // red runner from door to door
    const runner = canvasTex(64, 512, (c, w, h) => { c.fillStyle = '#4a0a14'; c.fillRect(0, 0, w, h); c.fillStyle = '#c99a52'; c.fillRect(4, 0, 4, h); c.fillRect(w - 8, 0, 4, h); });
    const rm = new THREE.Mesh(new THREE.PlaneGeometry(3.6, z0 - z1), new THREE.MeshStandardMaterial({ map: runner, roughness: 0.95 }));
    rm.rotation.x = -Math.PI / 2; rm.position.set(130, FY + 0.012, (z0 + z1) / 2); g.add(rm);
    // chandelier
    const ch = new THREE.Group(); ch.position.set(130, FY + 6.4, -112.5); g.add(ch);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4), M.gold); rod.position.y = 1.2; ch.add(rod);
    for (const [r, y, n] of [[1.7, 0, 16], [1.15, 0.55, 12], [0.6, 1.05, 8]]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.05, 8, 48), M.gold); ring.rotation.x = Math.PI / 2; ring.position.y = y; ch.add(ring);
      for (let i = 0; i < n; i++) { const a = i / n * 6.283; FP.push(130 + Math.cos(a) * r, FY + 6.4 + y + 0.2, -112.5 + Math.sin(a) * r); pushCol(FC, WARM[1], 1.2); }
    }
    const drops = [];
    for (let i = 0; i < 140; i++) { const a = R() * 6.283, t = R(); const r = 1.8 * (1 - t * 0.75); drops.push({ x: 130 + Math.cos(a) * r, y: FY + 6.4 - 0.2 - R() * 0.9 + t * 1.2, z: -112.5 + Math.sin(a) * r, s: rr(0.05, 0.09), sy: rr(0.1, 0.16) }); }
    const crystal = new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 0.2, roughness: 0.02, emissive: '#FFD9A0', emissiveIntensity: 0.6 });
    instanced(new THREE.OctahedronGeometry(1, 0), crystal, drops, g);
    // garderobe: counter, coats, номерки, sign
    box(1.1, 1.15, 19, M.wood, 141.1, FY, -113.5, g);
    box(1.3, 0.08, 19.2, M.brass, 141.1, FY + 1.15, -113.5, g);
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 18.4), M.brass); rail.rotation.x = Math.PI / 2; rail.position.set(143.4, FY + 2.55, -113.5); g.add(rail);
    const coatGeo = new THREE.LatheGeometry([[0.0, -1.05], [0.3, -1.05], [0.27, -0.6], [0.22, -0.2], [0.25, 0.05], [0.22, 0.13], [0.1, 0.19], [0.0, 0.2]].map(([x, y]) => new THREE.Vector2(x, y)), 18);
    coatGeo.scale(1, 1, 0.42);
    const coatCols = ['#2a2a33', '#3b2a22', '#5b3a26', '#1f2740', '#4a1820', '#6b5a48', '#262626', '#2f3b33'];
    const coats = [], tags = [];
    for (let i = 0; i < 32; i++) {
      const z = -104.6 + -i * 0.57;
      coats.push({ x: 143.4, y: FY + 2.35, z, ry: Math.PI / 2 + rr(-0.15, 0.15), sx: rr(0.92, 1.08), sy: rr(0.9, 1.1), sz: 1, c: coatCols[Math.floor(R() * coatCols.length)] });
      tags.push({ x: 142.95, y: FY + 2.45, z: z + 0.25, rz: Math.PI / 2, s: 1 });
    }
    instanced(coatGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 }), coats, g, (t, i, c) => c.set(t.c));
    // the board of номерки behind the counter
    for (let r = 0; r < 4; r++) for (let c = 0; c < 14; c++) tags.push({ x: 144.2, y: FY + 3.9 + r * 0.42, z: -106 - c * 0.5, rz: Math.PI / 2, s: 1 });
    instanced(new THREE.CylinderGeometry(0.11, 0.11, 0.015, 18), M.brass, tags, g);
    box(0.12, 2.0, 8, M.wood, 144.3, FY + 3.6, -109.3, g);
    signPlate('Гардероб', 144.25, FY + 6.4, 0, 4.4, (() => { const s = new THREE.Group(); s.position.set(144.25, 0, -113); s.rotation.y = -Math.PI / 2; g.add(s); return { add: (o) => { o.position.x -= 144.25; o.position.z += 0; s.add(o); } }; })(), { plaque: false, gain: 1.25 });
    // foyer tree by the hall doors
    const ft = { x: 123.4, y: FY, z: -123.2, s: 6.2, f: 1 };
    const fim = new THREE.InstancedMesh(TREE_HI[1], snowify(new THREE.MeshStandardMaterial({ color: '#2C5244', roughness: 0.9 }), { lo: 2, hi: 3, vary: 0.4 }), 1);
    dummy.position.set(ft.x, ft.y, ft.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(6.2, 6.2, 6.2); dummy.updateMatrix(); fim.setMatrixAt(0, dummy.matrix); g.add(fim);
    treeBulbs(ft, 220, FP, FC, FEST, 2);
    treeBaubles(ft, 30, g, 0.13);
    const fst = starMesh(0.36); fst.position.set(ft.x, FY + 6.5, ft.z); g.add(fst);
    // garland swags along the walls
    for (let z = -101; z > -122; z -= 4.6) {
      garland(new THREE.Vector3(x0 + 0.6, FY + H - 1.3, z), new THREE.Vector3(x0 + 0.6, FY + H - 1.3, z - 4.6), 0.8, 0.3, FP, FC, FEST, Math.round(-z));
      garland(new THREE.Vector3(x1 - 0.6, FY + H - 1.3, z), new THREE.Vector3(x1 - 0.6, FY + H - 1.3, z - 4.6), 0.8, 0.3, FP, FC, FEST, Math.round(-z) + 1);
    }
    garland(new THREE.Vector3(127.6, FY + 5.0, z1 + 0.5), new THREE.Vector3(132.4, FY + 5.0, z1 + 0.5), 0.5, 0.25, FP, FC, WARM);
    for (const x of [126.4, 133.6]) { FP.push(x, FY + 3.4, z1 + 0.45); pushCol(FC, [3.4, 2.2, 1.0], 1.4); box(0.3, 0.6, 0.2, M.brass, x, FY + 2.9, z1 + 0.35, g); }
    for (const side of [-1, 1]) { const pc = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 4.8, 24, 1), M.velvet); const pp = pc.geometry.attributes.position; for (let i = 0; i < pp.count; i++) pp.setZ(i, Math.sin(pp.getX(i) * 9) * 0.08); pc.geometry.computeVertexNormals(); pc.position.set(130 + side * 1.55, FY + 2.4, z1 + 0.25); g.add(pc); }
    for (let z = -102; z > -125; z -= 4.6) for (const x of [x0 + 0.6, x1 - 0.6]) { FP.push(x, FY + 3.6, z - 2.3); pushCol(FC, [3.4, 2.2, 1.0], 0.9); }
    // velvet banquettes
    for (const z of [-106, -112.5, -119]) { const b = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.5, 3.2, 3, 0.18), M.velvet); b.position.set(x0 + 1.1, FY + 0.35, z); g.add(b); }
    g.add(lightPoints(FP, FC, { size: 0.11, tw: 0.3, fogK: 0.4 }));
  }

  /* ---------------------------------------------------------------- LOCATION 4: auditorium */
  const HLP = [], HLC = [];
  let curtainL, curtainR;
  {
    const g = G.hall;
    const x0 = 107.6, x1 = 152.4, zb = -127.6, zp = -182, H = 19;
    const red = new THREE.MeshStandardMaterial({ color: '#5A1220', roughness: 0.92 });
    box(0.5, H, zb - zp, red, x0 - 0.25, 0, (zb + zp) / 2, g);
    box(0.5, H, zb - zp, red, x1 + 0.25, 0, (zb + zp) / 2, g);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, zb - zp), new THREE.MeshStandardMaterial({ color: '#3a1018', roughness: 0.9 }));
    ceil.rotation.x = Math.PI / 2; ceil.position.set(130, H, (zb + zp) / 2); g.add(ceil);
    { const fl = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, zb - zp), new THREE.MeshStandardMaterial({ color: '#2a0c10', roughness: 0.95 })); fl.rotation.x = -Math.PI / 2; fl.position.set(130, FY - 0.01, (zb + zp) / 2); g.add(fl); }   // carpet under the stalls
    // stepped rows
    const rows = 18, step = 2.1, rise = 4.2;
    const plats = [], seats = [], arms = [];
    for (let r = 0; r < rows; r++) {
      const z = -171.5 + r * step, y = FY + (r / (rows - 1)) * rise;
      plats.push({ x: 130, y: y / 2, z, sx: x1 - x0, sy: y, sz: step });
      for (let x = 109.2; x < 151; x += 1.08) {
        if (Math.abs(x - 130) < 1.6) continue;
        seats.push({ x, y, z, s: 1 }); arms.push({ x: x + 0.52, y, z, s: 1 });
      }
    }
    plats.push({ x: 130, y: (FY + rise + 0.2) / 2, z: -131.5, sx: x1 - x0, sy: FY + rise + 0.2, sz: 7.8 });
    instanced(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#2a0a10', roughness: 0.95 }), plats, g);
    const seatGeo = BGU.mergeGeometries([
      (() => { const b = new RoundedBoxGeometry(0.92, 0.2, 0.78, 2, 0.08); b.translate(0, 0.48, -0.05); return b; })(),
      (() => { const b = new RoundedBoxGeometry(0.92, 1.0, 0.18, 2, 0.08); b.rotateX(-0.12); b.translate(0, 0.98, 0.38); return b; })(),
    ]);
    instanced(seatGeo, M.velvet, seats, g);
    const armGeo = new THREE.BoxGeometry(0.1, 0.62, 0.72); armGeo.translate(0, 0.31, 0);
    instanced(armGeo, M.wood, arms, g);
    // aisle runner lights (step lights)
    for (let r = 0; r < rows; r++) { const z = -171.5 + r * 2.1, y = FY + (r / 17) * 4.2 + 0.05; for (const dx of [-1.5, 1.5]) { HLP.push(130 + dx, y, z + 0.9); pushCol(HLC, WARM[0], 0.35); } }
    // balconies (two tiers, U-shaped) with gilded parapets and garlands
    function ribbon(pts, y0, h, mat) {
      const pos = [], idx = [];
      pts.forEach((p, i) => { pos.push(p.x, y0, p.z, p.x, y0 + h, p.z); if (i) { const a = i * 2 - 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat); m.material.side = THREE.DoubleSide; g.add(m); return m;
    }
    const gilt = new THREE.MeshStandardMaterial({ color: '#B98C4C', metalness: 0.75, roughness: 0.35 });
    for (const [y0, inset] of [[FY + 7.2, 3.2], [FY + 11.6, 3.8]]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x0 + inset, 0, -176), new THREE.Vector3(x0 + inset, 0, -150), new THREE.Vector3(x0 + inset + 1.5, 0, -133.5),
        new THREE.Vector3(130, 0, -131.2), new THREE.Vector3(x1 - inset - 1.5, 0, -133.5), new THREE.Vector3(x1 - inset, 0, -150), new THREE.Vector3(x1 - inset, 0, -176),
      ]);
      const pts = curve.getPoints(90);
      ribbon(pts, y0, 1.25, gilt);
      // floor slab of the balcony (between wall and parapet)
      const slab = [];
      pts.forEach((p) => slab.push(p));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p.x, y0 + 1.3, p.z))), 120, 0.08, 6), M.gold); g.add(tube);
      const cp = curve.getSpacedPoints(70);
      cp.forEach((p, i) => { HLP.push(p.x, y0 + 1.42, p.z); pushCol(HLC, pick(FEST, i)); });
      for (let i = 0; i < cp.length - 1; i += 2) garland(new THREE.Vector3(cp[i].x, y0 + 1.1, cp[i].z), new THREE.Vector3(cp[i + 2] ? cp[i + 2].x : cp[i + 1].x, y0 + 1.1, cp[i + 2] ? cp[i + 2].z : cp[i + 1].z), 0.5, 0.35, HLP, HLC, WARM, i);
      // underside darkness so the wall reads behind the parapet
      const under = ribbon(pts.map((p) => p), y0 - 0.2, 0.2, M.black); void under;
    }
    // proscenium
    const px0 = 115, px1 = 145, stY = FY + 1.3, top = 18.4;
    box(px0 - x0, H, 1.2, red, (x0 + px0) / 2, 0, zp + 0.6, g);
    box(x1 - px1, H, 1.2, red, (px1 + x1) / 2, 0, zp + 0.6, g);
    box(px1 - px0, H - top, 1.2, red, 130, top, zp + 0.6, g);
    box(1.6, top + 1.4, 1.5, gilt, px0 - 0.8, 0, zp + 0.9, g);
    box(1.6, top + 1.4, 1.5, gilt, px1 + 0.8, 0, zp + 0.9, g);
    box(px1 - px0 + 3.2, 1.4, 1.5, gilt, 130, top, zp + 0.9, g);
    const cart = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.22, 10, 32), M.gold); cart.position.set(130, top + 0.7, zp + 1.7); g.add(cart);
    // stage apron
    box(px1 - px0 + 4, stY, 3, new THREE.MeshStandardMaterial({ color: '#1a0c08', roughness: 0.6 }), 130, 0, zp - 0.2, g);
    for (let x = px0 + 0.6; x < px1; x += 0.55) { HLP.push(x, stY + 0.08, zp + 1.2); pushCol(HLC, WARM[1], 0.8); }
    // hall chandelier (dim ring)
    for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283; HLP.push(130 + Math.cos(a) * 3.4, H - 1.8, -152 + Math.sin(a) * 3.4); pushCol(HLC, WARM[1], 0.8); }
    const hring = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.09, 8, 64), M.gold); hring.rotation.x = Math.PI / 2; hring.position.set(130, H - 1.9, -152); g.add(hring);
    // garlands strung across the hall ceiling
    for (let z = -140, i = 0; z > -178; z -= 7, i++) garland(new THREE.Vector3(x0 + 0.5, H - 2.5, z), new THREE.Vector3(x1 - 0.5, H - 2.5, z - 3.5), 2.4, 0.5, HLP, HLC, FEST, i * 5);
    // curtain halves (velvet folds; opened by gathering towards the sides)
    function curtainHalf(side) {
      const W = 15.4, Hh = top - stY;
      const geo = new THREE.PlaneGeometry(W, Hh, 140, 8);
      const base = geo.attributes.position.array.slice();
      const mesh = new THREE.Mesh(geo, M.velvet);
      mesh.position.set(130 + side * W / 2, stY + Hh / 2, zp - 0.8 + (side < 0 ? 0.12 : 0));
      mesh.userData = { base, side, W, open: -1 };
      g.add(mesh); return mesh;
    }
    curtainL = curtainHalf(-1); curtainR = curtainHalf(1);
    // valance
    const vg = new THREE.PlaneGeometry(px1 - px0 + 1, 2.2, 160, 4);
    const vp = vg.attributes.position;
    for (let i = 0; i < vp.count; i++) { const x = vp.getX(i), y = vp.getY(i); const sw = 0.5 + 0.5 * Math.cos(x * 0.82); vp.setZ(i, Math.sin(x * 6.0) * 0.08 + sw * 0.3); if (y < -0.9) vp.setY(i, y - sw * 0.5); }
    vg.computeVertexNormals();
    const val = new THREE.Mesh(vg, M.velvet); val.position.set(130, top - 1.0, zp - 0.3); g.add(val);
    // follow-spot beam (visible cone)
    const beamLen = spot.position.distanceTo(spot.target.position);
    const bg = new THREE.ConeGeometry(Math.tan(0.13) * beamLen * 1.05, beamLen, 40, 1, true);
    bg.translate(0, -beamLen / 2, 0);
    const beam = new THREE.Mesh(bg, new THREE.ShaderMaterial({
      uniforms: { uK: { value: 0 } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); vY = position.y; gl_Position = projectionMatrix*mv; }',
      fragmentShader: 'uniform float uK; varying vec3 vN; varying vec3 vV; varying float vY; void main(){ float f = pow(abs(dot(vN, vV)), 2.5); float a = f * uK * (0.35 + 0.65 * smoothstep(0.0, -12.0, vY)); gl_FragColor = vec4(vec3(1.0, 0.92, 0.8) * a, 1.0); }',
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    }));
    beam.position.copy(spot.position);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), spot.target.position.clone().sub(spot.position).normalize());
    g.add(beam); G.hall.userData.beam = beam;
    g.add(lightPoints(HLP, HLC, { size: 0.12, tw: 0.3, fogK: 0.3 }));
  }
  function setCurtain(o) {
    for (const m of [curtainL, curtainR]) {
      const u = m.userData; if (Math.abs(u.open - o) < 0.0015) continue; u.open = o;
      const p = m.geometry.attributes.position, b = u.base, W = u.W;
      const keep = 1 - o * 0.86;
      for (let i = 0; i < p.count; i++) {
        const bx = b[i * 3], by = b[i * 3 + 1];
        const fromCenter = (bx * u.side + W / 2) / W;               // 0 at the centre seam, 1 at the side
        const nx = (W / 2) - (1 - fromCenter) * (W * keep + 0.9 * (1 - o)); // closed halves overlap 0.9 past the seam
        const x = u.side * nx;
        const amp = 0.22 + 0.5 * o;
        const z = Math.sin(fromCenter * W * (2.2 / Math.max(keep, 0.2))) * amp + Math.sin(fromCenter * 47.0) * 0.04;
        p.setXYZ(i, x, by, z);
      }
      p.needsUpdate = true; m.geometry.computeVertexNormals();
    }
  }
  setCurtain(0);

  /* ---------------------------------------------------------------- LOCATION 5: stage with the huge tree */
  const SP = [], SC = [];
  const stageTree = { x: 130, y: FY + 1.3, z: -195, s: 15.2, f: 1.08 };
  {
    const g = G.stage;
    const stY = FY + 1.3;
    box(36, stY, 26, new THREE.MeshStandardMaterial({ color: '#22140c', roughness: 0.55 }), 130, 0, -195, g);
    // painted backdrop: a festive night with the theatre square in silhouette
    const bt = canvasTex(1536, 896, (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#060a1c'); gr.addColorStop(0.6, '#121a44'); gr.addColorStop(1, '#2a1e5c');
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 420; i++) { c.fillStyle = `rgba(255,255,255,${Math.random() * 0.8})`; c.fillRect(Math.random() * w, Math.random() * h * 0.7, 2, 2); }
      const burst = (x, y, r, col) => { const cg2 = c.createRadialGradient(x, y, 0, x, y, r * 0.4); cg2.addColorStop(0, col); cg2.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 0.5; c.fillStyle = cg2; c.beginPath(); c.arc(x, y, r * 0.4, 0, 7); c.fill(); c.globalAlpha = 1; for (let i = 0; i < 80; i++) { const a = i / 80 * 6.283, rr2 = r * (0.7 + Math.random() * 0.3); c.strokeStyle = col; c.globalAlpha = 0.65; c.lineWidth = 2; c.beginPath(); c.moveTo(x + Math.cos(a) * rr2 * 0.25, y + Math.sin(a) * rr2 * 0.25); c.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); c.stroke(); } c.globalAlpha = 1; };
      burst(260, 220, 130, '#FFC94D'); burst(1220, 180, 150, '#E8384F'); burst(760, 120, 90, '#1FA36B'); burst(1000, 330, 80, '#FFE7B0');
      c.fillStyle = '#05060f';
      for (let i = 0; i < 26; i++) { const x = i * 62 - 20, hh = 160 + Math.random() * 180; c.beginPath(); c.moveTo(x - 46, h); c.lineTo(x, h - hh); c.lineTo(x + 46, h); c.fill(); }
    });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(38, 22), new THREE.MeshStandardMaterial({ map: bt, emissiveMap: bt, emissive: '#ffffff', emissiveIntensity: 0.9, roughness: 1 }));
    back.position.set(130, stY + 11, -207.5); g.add(back);
    for (const x of [112.5, 147.5]) box(0.6, 24, 26, M.black, x, 0, -195, g);
    box(36, 0.6, 26, M.black, 130, 24, -195, g);
    // wings (flats) with lights
    for (const [x, z] of [[115.5, -186], [144.5, -186], [114.5, -192], [145.5, -192], [115, -199], [145, -199]]) box(2.2, 17, 0.4, new THREE.MeshStandardMaterial({ color: '#160a10', roughness: 0.9 }), x, stY, z, g);
    // the tree
    const im = new THREE.InstancedMesh(TREE_HI[2], snowify(new THREE.MeshStandardMaterial({ color: '#235A3E', roughness: 0.8 }), { lo: 0.86, hi: 1.12, glit: 1.6, vary: 0.4 }), 1);
    dummy.position.set(stageTree.x, stageTree.y, stageTree.z); dummy.rotation.set(0, 1.1, 0); dummy.scale.set(stageTree.s * stageTree.f, stageTree.s, stageTree.s * stageTree.f); dummy.updateMatrix();
    im.setMatrixAt(0, dummy.matrix); g.add(im);
    treeBulbs(stageTree, small ? 1000 : 1600, SP, SC, FEST, 0);
    { // two thin golden strings spiralling down instead of white rings
      for (let s2 = 0; s2 < 2; s2++) for (let i = 0; i < 260; i++) { const u = i / 260, yn = 0.12 + u * 0.8, a = s2 * 3.14 + u * 5 * 6.283; const r = treeRadius(yn) * stageTree.s * stageTree.f; SP.push(130 + Math.cos(a) * r, stageTree.y + yn * stageTree.s - 0.4, -195 + Math.sin(a) * r); pushCol(SC, [3.4, 2.2, 0.55], 0.7); }
    }
    treeBaubles(stageTree, 120, g, 0.24);
    const st = starMesh(0.95); st.position.set(130, stY + stageTree.s + 0.3, -195); g.add(st); G.stage.userData.star = st;
    // gifts
    const giftCols = ['#8E1B2B', '#E8D2A6', '#0F5E3E', '#C9963E', '#2A3F8F'];
    for (let i = 0; i < 9; i++) {
      const a = -1.2 + i * 0.3, r = rr(4.2, 5.6), s = rr(0.7, 1.3);
      const b = new THREE.Mesh(new RoundedBoxGeometry(s, s * rr(0.7, 1.1), s, 2, 0.06), new THREE.MeshStandardMaterial({ color: giftCols[i % 5], roughness: 0.35, metalness: 0.15 }));
      b.position.set(130 + Math.sin(a) * r, stY + s * 0.45, -195 + Math.cos(a) * r); b.rotation.y = R() * 3; g.add(b);
      const rib = new THREE.Mesh(new THREE.BoxGeometry(s * 1.02, s * 1.0, s * 0.16), M.gold); rib.position.copy(b.position); rib.rotation.y = b.rotation.y; g.add(rib);
    }
    // border lights above the stage and garland across the proscenium inside
    for (let x = 114; x < 146; x += 0.5) { SP.push(x, 17.6, -184); pushCol(SC, pick(FEST, Math.floor(x * 2))); }
    for (let i = 0; i < 4; i++) garland(new THREE.Vector3(114, 16.5 - i * 0.2, -188 - i * 4), new THREE.Vector3(146, 16.5 - i * 0.2, -188 - i * 4), 2.4, 0.45, SP, SC, FEST, i * 3);
    // serpentine: curly ribbons hanging from the flies
    const serpCols = ['#E8384F', '#1FA36B', '#FFC94D', '#5AA8FF', '#FFE7B0'];
    for (let i = 0; i < 12; i++) {
      const x = i < 6 ? rr(116, 123) : rr(137, 144), z = rr(-200, -185), y1 = rr(15, 18), len = rr(5, 10), rad = rr(0.18, 0.32), turns = rr(6, 11);
      const pts = []; for (let k = 0; k <= 80; k++) { const t = k / 80, a = t * turns * 6.283; pts.push(new THREE.Vector3(x + Math.cos(a) * rad * (0.6 + t), y1 - t * len, z + Math.sin(a) * rad * (0.6 + t))); }
      const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.025, 4);
      tg.scale(1, 1, 1);
      const m = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ color: serpCols[i % 5], roughness: 0.4, metalness: 0.3, emissive: serpCols[i % 5], emissiveIntensity: 0.25 }));
      g.add(m);
    }
    g.add(lightPoints(SP, SC, { size: 0.13, tw: 0.45, fogK: 0.2 }));
  }

  /* ---- outdoor string lights & halos, garland wires ---- */
  {
    const w = []; const all = wires.splice(0);
    for (const pts of all) w.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(4, pts.length * 2), 0.022, 3).toNonIndexed());
    // split wires per group by location of their first point
    const by = { outdoor: [], foyer: [], hall: [], stage: [] };
    all.forEach((pts, i) => {
      const p = pts[0];
      const k = p.z < -181.5 && p.x > 100 ? 'stage' : (p.x > 106 && p.z < -127.2 ? 'hall' : (p.x > 114 && p.x < 146 && p.z < -98.7 && p.y > FY + 3 && p.z > -127.5 ? 'foyer' : 'outdoor'));
      by[k].push(w[i]);
    });
    for (const k in by) if (by[k].length) G[k].add(new THREE.Mesh(BGU.mergeGeometries(by[k]), M.wire));
    G.outdoor.add(lightPoints(LP, LC, { size: 0.24, tw: 0.35, fogK: 0.55 }));
    G.outdoor.add(lightPoints(HP, HC, { size: 1.5, tw: 0.0, wave: 0, core: 0, halo: 0.55, minPx: 3, fogK: 0.8 }));
  }

  /* ---------------------------------------------------------------- environment maps */
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envOut = (() => {
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMat));
    const wm = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FFB060').multiplyScalar(3), side: THREE.DoubleSide });
    for (let i = 0; i < 14; i++) { const a = -1.6 + i * 0.25; const p = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.4), wm); p.position.set(Math.sin(a) * 30, 1.5 + (i % 3), -Math.cos(a) * 30); p.lookAt(0, 0, 0); s.add(p); }
    for (const [c, a] of [['#E8384F', 0.6], ['#1FA36B', -0.4], ['#FFC94D', 1.4], ['#5AA8FF', 2.6]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(4) })); m.position.set(Math.sin(a) * 28, 6, -Math.cos(a) * 28); s.add(m); }
    s.add(new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2).translate(0, -2, 0), new THREE.MeshBasicMaterial({ color: '#1a2350' })));
    return pmrem.fromScene(s, 0.02).texture;
  })();
  scene.environment = envOut;
  scene.environmentIntensity = 1.0;

  /* ---------------------------------------------------------------- snow (GPU, three layers) */
  const SNOW_BOX = new THREE.Vector3(38, 24, 38);
  const snowU = {
    uTime: U.time, uPx: U.px, uRes: U.res, uAmount: { value: 1 }, uCam: { value: new THREE.Vector3() }, uBox: { value: SNOW_BOX },
    uVel: { value: new THREE.Vector3() }, uWind: { value: new THREE.Vector2(0.5, 0.12) }, uColor: { value: new THREE.Color(0.78, 0.84, 1.0) },
    uFar: { value: 19 }, uScale: { value: 1 },
  };
  const snow = (() => {
    const n = Q.snow, a = new Float32Array(n * 4);
    for (let i = 0; i < n * 4; i++) a[i] = Math.random();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(a, 4));
    const m = new THREE.ShaderMaterial({
      uniforms: snowU, transparent: true, depthWrite: false,
      vertexShader: `
        attribute vec4 aSeed;
        uniform float uTime, uPx, uAmount, uFar, uScale; uniform vec3 uCam, uBox, uVel; uniform vec2 uWind, uRes;
        varying float vA; varying vec2 vDir; varying float vStr; varying float vTw;
        void main(){
          float layer = aSeed.w;
          float spd = mix(0.5, 1.3, fract(layer * 13.7));
          vec3 p = aSeed.xyz * uBox;
          float gust = 0.6 + 0.4 * sin(uTime * 0.23) + 0.3 * sin(uTime * 0.71 + 1.3);
          p.y -= uTime * spd;
          p.x += uTime * uWind.x * (0.5 + layer) * gust + sin(uTime * 0.8 + aSeed.x * 40.0) * 0.4 + sin(uTime * 0.37 + aSeed.z * 25.0) * 0.25;
          p.z += uTime * uWind.y + cos(uTime * 0.6 + aSeed.y * 30.0) * 0.3;
          p = mod(p - uCam + uBox * 0.5, uBox) - uBox * 0.5 + uCam;
          vec4 mv = viewMatrix * vec4(p, 1.0);
          vec4 c0 = projectionMatrix * mv;
          gl_Position = c0;
          float d = max(-mv.z, 0.05);
          float size = mix(0.022, 0.08, layer * layer) * uScale;
          float px = size * uPx / d;
          vec4 c1 = projectionMatrix * (viewMatrix * vec4(p + uVel, 1.0));
          vec2 dp = vec2(0.0);
          if (c1.w > 0.1 && c0.w > 0.1) dp = (c0.xy / c0.w - c1.xy / c1.w) * 0.5 * uRes;
          float L = min(length(dp), 70.0);
          vDir = L > 0.5 ? dp / max(length(dp), 1e-4) : vec2(1.0, 0.0);
          float tot = px + L;
          vStr = tot / max(px, 0.5);
          gl_PointSize = clamp(tot, 1.0, 110.0);
          vA = smoothstep(0.3, 1.6, d) * (1.0 - smoothstep(uFar * 0.6, uFar, d));
          vA *= step(fract(aSeed.x * 91.7 + aSeed.z * 13.1 + aSeed.y * 7.3), uAmount);
          vA *= clamp(px / 1.6, 0.3, 1.0);
          vTw = step(0.88, fract(aSeed.y * 57.3)) * (0.5 + 0.5 * sin(uTime * 7.0 + aSeed.x * 90.0));
        }`,
      fragmentShader: `
        uniform vec3 uColor; varying float vA; varying vec2 vDir; varying float vStr; varying float vTw;
        void main(){
          vec2 c = gl_PointCoord - 0.5; c.y = -c.y;
          float a = dot(c, vDir), b = dot(c, vec2(-vDir.y, vDir.x));
          float d = length(vec2(a, b * vStr)) * 2.0;
          float al = smoothstep(1.0, 0.15, d) * vA / mix(1.0, vStr, 0.35);
          if (al < 0.003) discard;
          gl_FragColor = vec4(uColor * (1.0 + vTw * 2.2), al * 0.9);
        }`,
    });
    const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 8; scene.add(p);
    return p;
  })();
  /* stage snow from the fly tower */
  const stageSnow = (() => {
    const n = small ? 500 : 900, a = new Float32Array(n * 4);
    for (let i = 0; i < n * 4; i++) a[i] = Math.random();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(a, 4));
    const m = snow.material.clone();
    m.uniforms = { ...snowU, uCam: { value: new THREE.Vector3(130, FY + 1.3 + 9, -193) }, uBox: { value: new THREE.Vector3(30, 18, 16) }, uAmount: { value: 0 }, uVel: { value: new THREE.Vector3() }, uWind: { value: new THREE.Vector2(0.08, 0.02) }, uColor: { value: new THREE.Color(1.0, 0.95, 0.88) }, uFar: { value: 90 }, uScale: { value: 2.0 } };
    const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 8; G.stage.add(p);
    return p;
  })();

  /* ---------------------------------------------------------------- bokeh orbs */
  const bokehU = { uTime: U.time, uPx: U.px, uCam: snowU.uCam, uAmount: { value: 1 }, uWarm: { value: 0 } };
  {
    const n = Q.bokeh, a = new Float32Array(n * 4), c = new Float32Array(n * 3);
    const pal = [[1.0, 0.62, 0.18], [1.0, 0.18, 0.26], [0.12, 0.8, 0.42], [1.0, 0.78, 0.4], [0.3, 0.5, 1.0], [1.0, 0.62, 0.18]];
    for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) a[i * 4 + k] = Math.random(); const p = pal[i % pal.length]; c.set(p, i * 3); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(a, 4));
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const m = new THREE.ShaderMaterial({
      uniforms: bokehU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute vec4 aSeed; attribute vec3 color; uniform float uTime, uPx, uAmount, uWarm; uniform vec3 uCam;
        varying vec3 vC; varying float vA;
        void main(){
          vec3 box = vec3(30.0, 14.0, 30.0);
          vec3 p = aSeed.xyz * box + vec3(sin(uTime * 0.11 + aSeed.w * 30.0) * 2.0, sin(uTime * 0.17 + aSeed.x * 20.0) * 1.2 + uTime * 0.12, cos(uTime * 0.09 + aSeed.y * 25.0) * 2.0);
          p = mod(p - uCam + box * 0.5, box) - box * 0.5 + uCam;
          vec4 mv = viewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float d = max(-mv.z, 0.1);
          gl_PointSize = clamp(mix(0.25, 0.75, aSeed.w) * uPx / d, 2.0, 180.0);
          vA = smoothstep(1.5, 5.0, d) * (1.0 - smoothstep(10.0, 15.0, d)) * step(aSeed.w * 0.999, uAmount);
          vA *= 0.6 + 0.4 * sin(uTime * (0.5 + aSeed.z) + aSeed.x * 40.0);
          vC = mix(color, vec3(1.0, 0.72, 0.35), uWarm * 0.7);
        }`,
      fragmentShader: `
        varying vec3 vC; varying float vA;
        void main(){
          float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard;
          float disk = smoothstep(1.0, 0.86, r); float rim = smoothstep(0.7, 0.95, r) * disk;
          gl_FragColor = vec4(vC * (disk * 0.075 + rim * 0.07) * vA, 1.0);
        }`,
    });
    const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 9; scene.add(p);
  }

  /* ---------------------------------------------------------------- fireworks & sparks (CPU pool) */
  const FW = (() => {
    const N = Q.fw;
    const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), col = new Float32Array(N * 3), base = new Float32Array(N * 3);
    const life = new Float32Array(N), max = new Float32Array(N), kind = new Uint8Array(N), size = new Float32Array(N), drag = new Float32Array(N), grav = new Float32Array(N);
    let head = 0;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage));
    const pm = new THREE.ShaderMaterial({
      uniforms: { uPx: U.px },
      vertexShader: 'attribute vec3 color; attribute float aSize; uniform float uPx; varying vec3 vC; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mv; vC = color; gl_PointSize = aSize > 0.0 ? clamp(aSize*uPx/max(-mv.z,0.1), 1.5, 40.0) : 0.0; }',
      fragmentShader: 'varying vec3 vC; void main(){ float r = length(gl_PointCoord-0.5)*2.0; if(r>1.0) discard; gl_FragColor = vec4(min(vC*(smoothstep(0.5,0.0,r)*1.2+exp(-r*r*4.0)*0.5), vec3(2.6)),1.0); }',
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const pts = new THREE.Points(g, pm); pts.frustumCulled = false; pts.renderOrder = 7; scene.add(pts);
    const lpos = new Float32Array(N * 6), lcol = new Float32Array(N * 6);
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.BufferAttribute(lpos, 3).setUsage(THREE.DynamicDrawUsage));
    lg.setAttribute('color', new THREE.BufferAttribute(lcol, 3).setUsage(THREE.DynamicDrawUsage));
    const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    lines.frustumCulled = false; lines.renderOrder = 7; scene.add(lines);
    const rockets = [];
    function spawn(x, y, z, vx, vy, vz, c, l, k, s, dr, gr) {
      const i = head; head = (head + 1) % N;
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz;
      base[i * 3] = c[0]; base[i * 3 + 1] = c[1]; base[i * 3 + 2] = c[2];
      life[i] = l; max[i] = l; kind[i] = k; size[i] = s; drag[i] = dr; grav[i] = gr;
    }
    const PAL = [[[3.6, 2.4, 0.6], [3.2, 2.6, 1.4]], [[3.6, 0.35, 0.45], [3.4, 1.6, 0.5]], [[0.3, 3.0, 1.2], [1.6, 3.0, 1.0]], [[3.4, 2.8, 1.8], [3.6, 2.2, 0.6]], [[0.7, 1.3, 3.8], [3.0, 3.0, 3.4]]];
    function burst(x, y, z, scale = 1, palIdx = -1, shape = -1) {
      const pal = PAL[palIdx >= 0 ? palIdx : Math.floor(Math.random() * PAL.length)];
      const sh = shape >= 0 ? shape : (Math.random() < 0.65 ? 0 : 2);
      const n = Math.round((sh === 2 ? 150 : 190) * (scale < 0.5 ? 0.45 : (scale > 1.9 ? 1.7 : 1)));
      const sp = (sh === 2 ? 9 : 13) * scale;
      for (let i = 0; i < n; i++) {
        let dx, dy, dz;
        if (sh === 1) { const a = i / n * 6.283; dx = Math.cos(a); dy = Math.sin(a) * 0.9; dz = Math.sin(a * 3) * 0.12; }
        else { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, s = Math.sqrt(1 - u * u); dx = s * Math.cos(a); dy = u; dz = s * Math.sin(a); }
        const v = sp * (sh === 1 ? 1 : (0.75 + Math.random() * 0.25));
        const c = pal[i % 2];
        spawn(x, y, z, dx * v, dy * v, dz * v, c, (sh === 2 ? 2.6 : 1.7) + Math.random() * 0.6, sh === 2 ? 3 : 1, 0.16 * Math.max(scale, 0.5), sh === 2 ? 1.6 : 1.15, sh === 2 ? 3.2 : 4.5);
      }
      if (sh === 0 && scale > 1.2 && Math.random() < 0.5) crackle.push({ x, y, z, t: 0.9 + Math.random() * 0.4, r: sp * 0.7 });
      if (scale >= 0.5) { flash.position.set(x, y, z); flash.color.setRGB(pal[0][0] / 3.6, pal[0][1] / 3.6, pal[0][2] / 3.6); flash.userData.k = 1; }
    }
    function launch(x, z, y = 40, sc = 1.3) {
      rockets.push({ x, y: Math.max(0, groundY(x, z)), z, vy: 30 + Math.random() * 6, ty: y + Math.random() * 10, t: 0, wob: Math.random() * 6, sc });
    }
    function sparkler(x, y, z, k = 1) {
      for (let i = 0; i < 5 * k; i++) {
        const u = Math.random() * 2 - 1, a = Math.random() * 6.283, s = Math.sqrt(1 - u * u), v = 2.5 + Math.random() * 3.5;
        spawn(x, y, z, s * Math.cos(a) * v, u * v + 1, s * Math.sin(a) * v, Math.random() < 0.5 ? [3.6, 3.0, 1.8] : [3.6, 2.0, 0.6], 0.25 + Math.random() * 0.35, 2, 0.035, 2.5, 6);
      }
    }
    const crackle = [];
    function update(dt) {
      for (let c = crackle.length - 1; c >= 0; c--) {
        const k = crackle[c]; k.t -= dt;
        if (k.t <= 0) {
          for (let i = 0; i < 46; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, s = Math.sqrt(1 - u * u), r = k.r * (0.6 + Math.random() * 0.5);
            spawn(k.x + s * Math.cos(a) * r, k.y + u * r - 2, k.z + s * Math.sin(a) * r, 0, -0.6, 0, [3.8, 3.4, 2.4], 0.12 + Math.random() * 0.2, 2, 0.09, 1, 1); }
          crackle.splice(c, 1);
        }
      }
      for (let r = rockets.length - 1; r >= 0; r--) {
        const k = rockets[r]; k.t += dt;
        k.y += k.vy * dt; k.vy -= 6 * dt;
        const x = k.x + Math.sin(k.t * 9 + k.wob) * 0.08;
        spawn(x, k.y, k.z, (Math.random() - 0.5) * 0.6, -2 - Math.random() * 2, (Math.random() - 0.5) * 0.6, [3.4, 2.2, 0.8], 0.45 + Math.random() * 0.3, 2, 0.07, 2, 2);
        if (k.y >= k.ty || k.vy < 4) { burst(x, k.y, k.z, k.sc); rockets.splice(r, 1); }
      }
      let alive = 0;
      for (let i = 0; i < N; i++) {
        if (life[i] <= 0) { size[i] = 0; lcol.fill(0, i * 6, i * 6 + 6); continue; }
        alive++;
        life[i] -= dt;
        const t = 1 - life[i] / max[i];
        const dg = Math.exp(-drag[i] * dt);
        vel[i * 3] *= dg; vel[i * 3 + 1] = vel[i * 3 + 1] * dg - grav[i] * dt; vel[i * 3 + 2] *= dg;
        pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        let b = Math.pow(1 - t, 1.6);
        if (kind[i] === 1 && t > 0.62) {                    // crackle near the end
          b *= Math.random() < 0.5 ? 2.2 : 0.1;
          if (Math.random() < 0.012) spawn(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, [3.6, 3.4, 2.8], 0.18, 2, 0.06, 1, 1);
        }
        if (kind[i] === 3) b = Math.pow(1 - t, 0.8);       // willow: long golden fade
        if (life[i] <= 0) b = 0;
        col[i * 3] = base[i * 3] * b; col[i * 3 + 1] = base[i * 3 + 1] * b; col[i * 3 + 2] = base[i * 3 + 2] * b;
        const tl = kind[i] === 2 ? 0.02 : (kind[i] === 3 ? 0.16 : 0.07);
        lpos[i * 6] = pos[i * 3]; lpos[i * 6 + 1] = pos[i * 3 + 1]; lpos[i * 6 + 2] = pos[i * 3 + 2];
        lpos[i * 6 + 3] = pos[i * 3] - vel[i * 3] * tl; lpos[i * 6 + 4] = pos[i * 3 + 1] - vel[i * 3 + 1] * tl; lpos[i * 6 + 5] = pos[i * 3 + 2] - vel[i * 3 + 2] * tl;
        lcol[i * 6] = col[i * 3] * 0.8; lcol[i * 6 + 1] = col[i * 3 + 1] * 0.8; lcol[i * 6 + 2] = col[i * 3 + 2] * 0.8;
        lcol[i * 6 + 3] = 0; lcol[i * 6 + 4] = 0; lcol[i * 6 + 5] = 0;
      }
      g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; g.attributes.aSize.needsUpdate = true;
      lg.attributes.position.needsUpdate = true; lg.attributes.color.needsUpdate = true;
      const fk = flash.userData.k || 0;
      flash.intensity = fk * fk * 9000; flash.userData.k = Math.max(0, fk - dt * 2.2);
      pts.visible = lines.visible = alive > 0 || rockets.length > 0;
      return alive;
    }
    return { burst, launch, sparkler, update, rockets };
  })();

  /* ---------------------------------------------------------------- confetti (hero gold air + stage finale) */
  function makeConfetti(o) {
    const n = o.n;
    const geo = new THREE.PlaneGeometry(o.w || 0.16, o.h || 0.09);
    const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, metalness: 0.6, side: THREE.DoubleSide, emissive: o.glow || '#ffffff', emissiveIntensity: o.emi ?? 0.08 });
    const im = new THREE.InstancedMesh(geo, mat, n);
    const [x0, x1, y0, y1, z0, z1] = o.box, floor = o.floor ?? y0;
    const st = [];
    for (let i = 0; i < n; i++) {
      st.push({ x: rr(x0, x1), y: rr(y0, y1), z: rr(z0, z1), vy: rr(0.45, 1.2) * (o.fall || 1), ph: R() * 6.28, sp: rr(1.5, 4), ax: R() * 6.28 });
      im.setColorAt(i, tmpC.set(o.cols[i % o.cols.length]));
    }
    im.frustumCulled = false; o.parent.add(im);
    function update(dt, time, on) {
      im.visible = on; if (!on) return;
      for (let i = 0; i < n; i++) {
        const s = st[i];
        s.y -= s.vy * dt; if (s.y < floor) { s.y = rr(y1 - 2, y1); s.x = rr(x0, x1); }
        dummy.position.set(s.x + Math.sin(time * 0.8 + s.ph) * 0.6, s.y, s.z + Math.cos(time * 0.6 + s.ph) * 0.4);
        dummy.rotation.set(time * s.sp + s.ph, time * s.sp * 0.7 + s.ax, time * 0.5);
        dummy.scale.setScalar(1); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
    }
    return { update };
  }
  const confetti = makeConfetti({ n: small ? 260 : 480, box: [115, 145, 3, 20, -201, -184], floor: FY + 1.35, parent: G.stage,
    cols: ['#E8384F', '#1FA36B', '#FFC94D', '#FFE7B0', '#5AA8FF', '#FF7AA8'] });
  // gold confetti drifting near the hero camera; DOF turns the closest into bokeh
  const heroConfetti = makeConfetti({ n: small ? 120 : 220, box: [-11, 11, 0.3, 11, -52, -38], parent: G.outdoor, fall: 0.6, w: 0.13, h: 0.08,
    glow: '#FFC266', emi: 0.9, cols: ['#FFD27A', '#F4B640', '#FFE9B8', '#E8A030', '#FFF2D0', '#D9A441'] });
  /* sparklers stuck in snow drifts at the stage edge */
  const sparkPts = [[124.5, FY + 1.3 + 1.1, -184.8], [135.5, FY + 1.3 + 1.1, -184.8], [120.5, FY + 1.3 + 1.0, -189.5], [139.5, FY + 1.3 + 1.0, -189.5]];
  {
    const drift = snowify(new THREE.MeshStandardMaterial({ color: '#EEF3FF', roughness: 0.9 }), { lo: -3, hi: -2, glit: 3 });
    for (const [x, y, z] of sparkPts) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.7, 20, 12, 0, 6.283, 0, Math.PI / 2), drift); d.scale.set(1.3, 0.55, 1); d.position.set(x, FY + 1.3, z); G.stage.add(d);
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.1), M.iron); stick.position.set(x, y - 0.55, z); stick.rotation.z = 0.12; G.stage.add(stick);
    }
  }

  /* ---------------------------------------------------------------- hero glass bauble */
  const bauble = (() => {
    const g = new THREE.Group(); G.outdoor.add(g); g.visible = false;   // retired with the forest hero; kept for a later stop
    const Rb = 0.36;
    const glass = new THREE.MeshPhysicalMaterial({
      color: '#ffffff', metalness: 0, roughness: 0.03, transmission: 1, thickness: 0.42, ior: 1.42,
      iridescence: 0.85, iridescenceIOR: 1.32, iridescenceThicknessRange: [180, 640],
      clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 3.2, specularIntensity: 1,
      attenuationColor: new THREE.Color('#f2ecff'), attenuationDistance: 3, dispersion: 2.5,
    });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(Rb, 64, 48), glass);
    const swing = new THREE.Group(); g.add(swing);
    ball.position.y = -0.62 - Rb; swing.add(ball);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.11, 24), M.gold); cap.position.y = -0.62 - 0.02; swing.add(cap);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.009, 8, 20), M.gold); ring.position.y = -0.62 + 0.06; swing.add(ring);
    const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.58), new THREE.MeshStandardMaterial({ color: '#d8c7a0', metalness: 0.6, roughness: 0.4 }));
    thread.position.y = -0.31; swing.add(thread);
    // a small lit glow inside the bauble's cap (bloom catches)
    const glow = lightPoints([0, -0.62 - Rb, 0], [0.5, 0.34, 0.16], { size: 1.9, tw: 0, wave: 0, core: 0, halo: 0.35, minPx: 4, fogK: 0 });
    swing.add(glow);
    // the spruce bough it hangs from: a sideways spruce, flattened
    const bg = TREE_NEAR.clone(); bg.rotateZ(-Math.PI / 2); bg.scale(3.2, 0.75, 1.5);
    const bough = new THREE.Mesh(bg, M.needle); g.add(bough);
    const st = { ax: 0.12, az: 0, vx: 0, vz: 0 };
    return { g, swing, ball, bough, st, Rb };
  })();

  let posCurve, tgtCurve;
  let portrait = 0;
  function buildCurves() {
    const P = [], T = [];
    for (const [p, t, k] of KEYS) {
      const vp = new THREE.Vector3(...p), vt = new THREE.Vector3(...t);
      const f = 1 + (k - 1) * portrait;
      const y = vp.y, o = vt.clone().add(vp.sub(vt).multiplyScalar(f)); o.y = y;   // dolly in plan only: never below the snow
      P.push(o); T.push(vt);
    }
    posCurve = new THREE.CatmullRomCurve3(P, false, 'centripetal');
    tgtCurve = new THREE.CatmullRomCurve3(T, false, 'centripetal');
  }
  const camP = new THREE.Vector3(), camT = new THREE.Vector3();
  function poseAt(p, outP, outT) {
    p = clamp(p, 0, 5);
    const i = Math.min(4, Math.floor(p)), f = p - i;
    const u = (LOC_IDX[i] + f * (LOC_IDX[i + 1] - LOC_IDX[i])) / (KEYS.length - 1);
    posCurve.getPoint(u, outP); tgtCurve.getPoint(u, outT);
  }

  /* ---------------------------------------------------------------- per-location atmosphere */
  const ENV = [
    { sky: '#3D4FA8', gnd: '#141A3A', hemi: 0.75, moon: 1.15, fog: '#16183F', den: 0.0062, bloom: 0.85, exp: 1.05, snow: 1, warm: 0, vig: 0.4 },
    { sky: '#3D4FA8', gnd: '#141A3A', hemi: 0.75, moon: 1.15, fog: '#151C44', den: 0.0072, bloom: 0.75, exp: 1.0, snow: 1, warm: 0, vig: 0.42 },
    { sky: '#3D4FA8', gnd: '#141A3A', hemi: 0.75, moon: 1.15, fog: '#151C44', den: 0.0078, bloom: 0.7, exp: 0.95, snow: 1, warm: 0, vig: 0.42 },
    { sky: '#FFC890', gnd: '#3A1A10', hemi: 0.34, moon: 0, fog: '#1E0F0A', den: 0.007, bloom: 0.75, exp: 0.95, snow: 0, warm: 1, vig: 0.5 },
    { sky: '#6A2A38', gnd: '#1A080B', hemi: 0.3, moon: 0, fog: '#12070A', den: 0.004, bloom: 0.9, exp: 1.0, snow: 0, warm: 1, vig: 0.5 },
    { sky: '#FFD9B0', gnd: '#3A1A18', hemi: 0.5, moon: 0, fog: '#140C18', den: 0.0025, bloom: 1.12, exp: 1.06, snow: 0, warm: 0.6, vig: 0.36 },
  ].map((e) => ({ ...e, sky: new THREE.Color(e.sky), gnd: new THREE.Color(e.gnd), fog: new THREE.Color(e.fog) }));
  const DOF_F = [[56, 3.8], [38, 4.0], [46, 3.4], [15, 4.6], [44, 4.0], [29, 3.6]];
  const SEG_WIN = [[0, 1], [0, 1], [0.62, 0.8], [0.45, 0.75], [0.3, 0.9]];
  // three point lights per location, two banks (even/odd) cross-fade seamlessly
  const BANK = [
    [[0, 11, -80, 160, '#FFC27A'], [0, 3.5, -48, 30, '#FFB45A'], [0, 7, -100, 30, '#FFB060']],
    [[0, 11, -80, 140, '#FFC27A'], [14, 5.2, -80, 20, '#FFB45A'], [0, 4, -99, 40, '#FFB060']],
    [[63, 5.2, -86, 14, '#FFB45A'], [96, 5.2, -86, 14, '#FFB45A'], [108, 5.2, -90, 12, '#FFB45A']],
    [[130, FY + 5.6, -112.5, 62, '#FFC98A'], [140, FY + 4.5, -113, 16, '#FFB060'], [125, FY + 3, -121, 12, '#FFB45A']],
    [[130, 16, -152, 50, '#FFB878'], [111, 10, -160, 18, '#FF9A6A'], [149, 10, -160, 18, '#FF9A6A']],
    [[130, 12, -183, 150, '#FFD6A8'], [119, 7, -190, 55, '#FFB45A'], [141, 7, -190, 55, '#FFB45A']],
  ];
  function applyEnv(p) {
    const i = Math.min(4, Math.floor(p)), f = p - i, [a, b] = SEG_WIN[i];
    const t = smooth(a, b, f), A = ENV[i], B = ENV[i + 1];
    hemi.color.copy(A.sky).lerp(B.sky, t); hemi.groundColor.copy(A.gnd).lerp(B.gnd, t);
    hemi.intensity = lerp(A.hemi, B.hemi, t);
    moon.intensity = lerp(A.moon, B.moon, t);
    scene.fog.color.copy(A.fog).lerp(B.fog, t);
    scene.fog.density = U.fogDensity.value = lerp(A.den, B.den, t);
    bloom.strength = lerp(A.bloom, B.bloom, t); bloom.enabled = true;   // the glow is the festive look: never dropped
    dof.enabled = DOF_OK && quality === 0;
    { const ow = 1 - smooth(2.3, 3.0, p); RIM.uRim.value = lerp(0.14, 0.5, ow); RIM.uRimCol.value.setRGB(lerp(1.0, 0.62, ow), lerp(0.66, 0.72, ow), lerp(0.4, 1.0, ow)); }
    { // focus onto each stop's subject: bauble, facade, street, garderobe, curtain, tree
      const i2 = Math.min(4, Math.floor(p)), f2 = smooth(0, 1, p - i2), F = DOF_F[i2], G2 = DOF_F[i2 + 1];
      dof.uniforms.uFocus.value = lerp(F[0], G2[0], f2); dof.uniforms.uMax.value = lerp(F[1], G2[1], f2) * dpr;
    }
    renderer.toneMappingExposure = lerp(A.exp, B.exp, t);
    finish.uniforms.uVig.value = lerp(A.vig, B.vig, t);
    snowU.uAmount.value = lerp(A.snow, B.snow, t) * (quality > 1 ? 0.5 : 1);
    bokehU.uWarm.value = lerp(A.warm, B.warm, t);
    scene.environment = (p > 2.82) ? envIn : envOut;
    // light banks
    for (let bank = 0; bank < 2; bank++) {
      let L = Math.round((p - bank) / 2) * 2 + bank; L = clamp(L, bank, bank === 0 ? 4 : 5);
      const w = smooth(0, 1, clamp(1 - Math.abs(p - L), 0, 1));
      BANK[L].slice(0, 2).forEach(([x, y, z, I, c], k) => { const l = pool[bank * 2 + k]; l.position.set(x, y, z); l.color.set(c); l.intensity = I * w; });
    }
  }

  /* ---------------------------------------------------------------- interior env (captured once) */
  let envIn = envOut;
  function captureInterior() {
    const crt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType });
    const cc = new THREE.CubeCamera(0.1, 120, crt);
    cc.position.set(130, FY + 2.6, -113);
    const vis = Object.fromEntries(Object.entries(G).map(([k, v]) => [k, v.visible]));
    G.outdoor.visible = false; G.foyer.visible = true; G.hall.visible = true; G.stage.visible = false;
    snow.visible = false;
    applyEnv(3);
    cc.update(renderer, scene);
    envIn = pmrem.fromCubemap(crt.texture).texture;
    crt.dispose();
    Object.entries(vis).forEach(([k, v]) => { G[k].visible = v; });
    snow.visible = true;
  }

  /* ---------------------------------------------------------------- sizing */
  let vw = innerWidth, vh = innerHeight;
  let quality = 0;
  function resize() {
    vw = innerWidth; vh = innerHeight;
    const aspect = vw / vh;
    portrait = clamp((1.15 - aspect) / 0.7, 0, 1);
    camera.aspect = aspect;
    camera.fov = lerp(50, 70, portrait);
    camera.updateProjectionMatrix();
    dprCap = (coarse || vw < 760) ? 1.5 : 1.5;
    dpr = Math.min(devicePixelRatio || 1, dprCap, quality > 0 ? 1.25 : 9, quality > 1 ? 1 : 9);
    renderer.setPixelRatio(dpr); renderer.setSize(vw, vh, false);
    composer.setPixelRatio(dpr); composer.setSize(vw, vh);
    const bh = vh * dpr;
    U.px.value = bh / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    U.res.value.set(vw * dpr, vh * dpr);
    finish.uniforms.uRes.value.set(vw * dpr, vh * dpr);
    dof.uniforms.uRes.value.set(vw * dpr, vh * dpr); dof.uniforms.uNear.value = camera.near; dof.uniforms.uFar.value = camera.far;
    buildCurves();
    placeBauble();
    measure();
  }
  /* the bauble hangs at a fixed screen spot of the opening frame, a world-fixed object */
  function placeBauble() {
    const c = camera.clone();
    poseAt(0, camP, camT); c.position.copy(camP); c.lookAt(camT); c.updateMatrixWorld(); c.updateProjectionMatrix();
    const nx = lerp(0.5, 0.34, portrait), ny = lerp(0.2, 0.46, portrait), D = lerp(4.0, 4.4, portrait);
    const dir = new THREE.Vector3(nx, ny, 0.5).unproject(c).sub(c.position).normalize();
    const center = c.position.clone().addScaledVector(dir, D);
    const up = new THREE.Vector3(0, 1, 0);
    bauble.g.position.copy(center).addScaledVector(up, 0.62 + bauble.Rb);
    // bough base off-screen up/right, tip right above the pivot
    const right = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 0);
    const fwd = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 2).negate();
    const dB = right.clone().multiplyScalar(0.82).addScaledVector(up, 0.4).addScaledVector(fwd, 0.25).normalize();
    bauble.bough.position.copy(dB).multiplyScalar(3.3).add(new THREE.Vector3(0, 0.1, 0));
    bauble.bough.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dB.clone().negate());
    bauble.bough.position.sub(dB.clone().multiplyScalar(0.15));
  }

  /* ---------------------------------------------------------------- scroll anchors */
  let anchors = [0, 1, 2, 3, 4, 5];
  function measure() {
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const a = LOCS.map((l, i) => {
      const el = document.getElementById(l.id);
      const y = i === 0 ? 0 : (el ? el.getBoundingClientRect().top + scrollY : max * i / 5);
      return Math.min(y, max);
    });
    a[5] = Math.min(Math.max(a[5] - innerHeight * 0.55, a[4] + innerHeight * 0.6), max);
    for (let i = 1; i < 6; i++) if (a[i] <= a[i - 1]) a[i] = a[i - 1] + 1;
    anchors = a;
  }
  function rawProgress() {
    const y = scrollY;
    // hold each stop while its section scrolls (a long afisha keeps one steady view, «Показать ещё» can't jump it),
    // and travel to the next stop only over the last ~1.1 screens before the next section
    for (let i = 0; i < 5; i++) if (y < anchors[i + 1]) {
      const seg = anchors[i + 1] - anchors[i], T = Math.min(seg * 0.8, innerHeight * 1.1);
      return i + smooth(0, 1, (y - (anchors[i + 1] - T)) / T);
    }
    return 5;
  }
  function stillLocation() {
    const y = scrollY + innerHeight * 0.45;
    let L = 0; for (let i = 0; i < 6; i++) if (y >= anchors[i]) L = i;
    if (scrollY >= anchors[5] - 2) L = 5;
    return L;
  }

  /* ---------------------------------------------------------------- input */
  const ptr = { x: 0, y: 0, sx: 0, sy: 0, vx: 0, px: 0, t: 0 };
  addEventListener('pointermove', (e) => {
    const nx = (e.clientX / vw) * 2 - 1, ny = (e.clientY / vh) * 2 - 1;
    const now = performance.now(), dt = Math.max(8, now - ptr.t) / 1000;
    ptr.vx = ptr.vx * 0.6 + ((nx - ptr.x) / dt) * 0.4;
    ptr.x = nx; ptr.y = ny; ptr.t = now;
  }, { passive: true });
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const IGNORE = 'a,button,input,select,textarea,label,summary,.ice,[data-world-ignore],[contenteditable]';
  addEventListener('pointerdown', (e) => {
    if (e.button > 0 || (e.target.closest && e.target.closest(IGNORE))) return;
    ndc.set((e.clientX / vw) * 2 - 1, -(e.clientY / vh) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (bauble.g.visible && cur < 0.7 && ray.intersectObject(bauble.ball, false).length) {
      bauble.st.vx += (ndc.x > 0.42 ? -1 : 1) * 2.4; bauble.st.vz += (Math.random() - 0.5) * 1.6;
      return;
    }
    if (cur > 4.55) {   // stage: burst of sparks where you click
      const t = (-191 - ray.ray.origin.z) / ray.ray.direction.z;
      if (t > 0) { const p = ray.ray.at(t, new THREE.Vector3()); FW.burst(clamp(p.x, 117, 143), clamp(p.y, FY + 3, 17), -191, 0.32, -1, 0); }
      return;
    }
    if (cur < 2.6) {    // outdoors: launch a firework towards the click
      const t = 110;
      const p = ray.ray.at(t, new THREE.Vector3());
      FW.launch(p.x, p.z, clamp(p.y, 24, 60));
    }
  }, { passive: true });
  addEventListener('te:venue', (e) => {
    const i = e.detail && Number(e.detail.index);
    const f = flares[i]; if (!f) return;
    f.until = performance.now() + 1500;
  }, true);

  /* ---------------------------------------------------------------- loop */
  let cur = reduce ? stillLocation() : rawProgress();
  let lastLoc = -1, running = false, raf = 0, last = 0, time = 0;
  let fpsAcc = 0, fpsN = 0, warm = 0, nextAuto = 4.5, heroSide = 1;
  // opening salute: big bursts right over the theatre in the first seconds
  const introQ = [[1.2, -30, -122, 48, 2.2], [2.3, 32, -124, 52, 2.2], [3.6, -2, -128, 60, 2.6]];
  // the page loader covers everything until 'te:loaded': the salute and the camera's settle-in start then
  let introAt = null, introCam = reduce ? 0 : 1;
  addEventListener('te:loaded', () => { if (introAt == null) introAt = time; }, { once: true });
  setTimeout(() => { if (introAt == null) introAt = time; }, 16000);
  let firstFrameDone = null; const firstFrame = new Promise((r) => { firstFrameDone = r; });
  const prevCam = new THREE.Vector3(), vel = new THREE.Vector3(), tmpV = new THREE.Vector3(), right = new THREE.Vector3(), upv = new THREE.Vector3();
  let renderedOnce = false, stillDirty = true, forced = null, shadowDone = false;
  const AUTO_SPOTS = [[[-50, 50], [-126, -118]], [[-30, 26], [-136, -124]], [[50, 140], [-140, -124]]];

  // camera dynamics: progress follows the (already inertial) scroll through a critically damped spring;
  // the look-at runs on its own, slower spring so the view leads gently into turns
  let curV = 0, curT = cur, curTV = 0, roll = 0, idleW = 0, idleT = 0, fx = 1, lastRaw = cur;
  const W_POS = 5.2, W_TGT = 3.4;
  const spring = (x, v, target, w, dt) => {          // exact critically damped step
    const d = x - target, e = Math.exp(-w * dt), nx = target + (d + (v + w * d) * dt) * e;
    const nv = (v - (v + w * d) * w * dt) * e; return [nx, nv];
  };
  const prevDir = new THREE.Vector3(0, 0, -1), dirV = new THREE.Vector3(), lookV = new THREE.Vector3();
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (Smooth.lenis) { Smooth.driven = now; Smooth.lenis.raf(now); }
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
    if (reduce) {
      const L = stillLocation();
      if (L !== cur) { cur = L; stillDirty = true; }
      if (!stillDirty) return;
      stillDirty = false;
    } else {
      const target = forced != null ? forced : rawProgress();
      const sv = Math.abs(target - lastRaw) / Math.max(dt, 1e-3); lastRaw = target;
      // effects (twinkle, snow, bokeh) run a little faster while the page moves, easing back
      fx += (1 + Math.min(sv * 0.9, 1.4) - fx) * (1 - Math.exp(-dt * 2.2));
      time += dt * fx;
      [cur, curV] = spring(cur, curV, target, W_POS, dt);
      [curT, curTV] = spring(curT, curTV, target, W_TGT, dt);
      if (Math.abs(target - cur) < 1e-5 && Math.abs(curV) < 1e-5) { cur = target; curV = 0; }
      cur = clamp(cur, 0, 5); curT = clamp(curT, 0, 5);
      // idle breathing after ~1.4 s without scrolling
      idleT = (sv > 0.01 || Math.abs(curV) > 0.02) ? 0 : idleT + dt;
      idleW += ((idleT > 1.4 ? 1 : 0) - idleW) * (1 - Math.exp(-dt * 0.8));
    }
    U.time.value = time;
    finish.uniforms.uTime.value = time;
    Journey.progress = cur;

    // camera
    poseAt(cur, camP, camT);
    if (!reduce) { poseAt(curT, tmpV, lookV); camT.copy(lookV); }
    const k = 1 - Math.exp(-dt * 3.0);
    ptr.sx += (ptr.x - ptr.sx) * k; ptr.sy += (ptr.y - ptr.sy) * k;
    camera.position.copy(camP);
    if (!reduce) {
      const tt = performance.now() / 1000;
      camera.position.x += Math.sin(tt * 0.21) * 0.22 * idleW;
      camera.position.y += Math.sin(tt * 0.35) * 0.03 + Math.sin(tt * 0.17 + 1.3) * 0.1 * idleW;
      camT.x += Math.sin(tt * 0.13 + 0.6) * 0.35 * idleW;
    }
    if (introCam > 0) {
      if (introAt != null) introCam = Math.max(0, introCam - dt / 3.6);
      const e = Math.pow(introCam, 2.2), k = e * (1 - smooth(0.3, 0.9, cur));
      dirV.copy(camT).sub(camera.position).normalize();
      camera.position.addScaledVector(dirV, -9 * k); camera.position.y += 2.2 * k;
    }
    camera.lookAt(camT);
    if (!reduce) {
      // bank into turns: roll from the yaw rate of the view direction
      dirV.copy(camT).sub(camera.position).setY(0).normalize();
      const yawRate = dt > 0 ? Math.atan2(prevDir.x * dirV.z - prevDir.z * dirV.x, prevDir.dot(dirV)) / dt : 0;
      prevDir.copy(dirV);
      roll += (clamp(-yawRate * 0.09, -0.05, 0.05) - roll) * (1 - Math.exp(-dt * 2.5));
      if (!coarse) { camera.rotateY(-ptr.sx * 0.052); camera.rotateX(-ptr.sy * 0.035); }   // ±3° / ±2° parallax
      camera.rotateZ(roll);
    }
    camera.updateMatrixWorld();
    vel.copy(camera.position).sub(prevCam).multiplyScalar(dt > 0 ? 1 / (dt * 60) : 0);
    if (vel.lengthSq() > 400) vel.set(0, 0, 0);
    prevCam.copy(camera.position);
    snowU.uCam.value.copy(camera.position);
    snowU.uVel.value.copy(vel).multiplyScalar(1.6);
    sky.position.copy(camera.position);

    // what exists right now
    G.outdoor.visible = cur < 2.86;
    G.foyer.visible = cur > 2.3 && cur < 3.95;
    G.hall.visible = cur > 2.75;
    G.stage.visible = cur > 4.22;
    snow.visible = cur < 3.0;
    if (SHADOWS && G.outdoor.visible && !shadowDone) { renderer.shadowMap.needsUpdate = true; shadowDone = true; }
    applyEnv(cur);

    // hall: follow spot + curtain
    const hallW = smooth(3.3, 3.9, cur) * (1 - smooth(4.3, 4.6, cur));
    if (cur > 4.6) {
      spot.position.set(130, 21, -170); spot.target.position.set(130, FY + 8, -195);
      spot.angle = 0.42; spot.penumbra = 0.8; spot.color.set('#FFD9A8');
      spot.intensity = smooth(4.6, 4.95, cur) * 6;
    } else {
      spot.position.set(130, 17, -136); spot.target.position.set(130, 9.5, -182.8);
      spot.angle = 0.14; spot.penumbra = 0.5; spot.color.set('#FFF0DA');
      spot.intensity = hallW * 9;
    }
    G.hall.userData.beam.material.uniforms.uK.value = hallW * 0.11;
    const open = smooth(4.25, 4.85, cur);
    setCurtain(open);
    const stageOn = cur > 4.3;
    stageSnow.material.uniforms.uAmount.value = smooth(4.4, 4.9, cur);
    if (G.stage.userData.star) G.stage.userData.star.rotation.y = time * 0.4;
    if (starBurst && G.outdoor.visible) { starBurst.material.rotation = time * 0.05; const b = 10 * (1 + Math.sin(time * 1.3) * 0.05); starBurst.scale.set(b, b, 1); }

    // bauble pendulum
    if (bauble.g.visible && G.outdoor.visible && cur < 1.2 && !reduce) {
      const s = bauble.st;
      s.vx += (-9.8 / 0.8 * Math.sin(s.ax) - 0.9 * s.vx + ptr.vx * 0.9 * (Math.abs(ptr.x - 0.4) < 0.5 ? 1 : 0.3)) * dt;
      s.vz += (-9.8 / 0.8 * Math.sin(s.az) - 0.9 * s.vz + Math.sin(time * 0.7) * 0.15) * dt;
      ptr.vx *= Math.pow(0.02, dt);
      s.ax += s.vx * dt; s.az += s.vz * dt;
      bauble.swing.rotation.set(s.az, 0, s.ax);
      bauble.ball.rotation.y = time * 0.25;
    }

    // street flares
    const nowMs = performance.now();
    for (const f of flares) {
      if (!f) continue;
      const tgt = nowMs < f.until ? 1 : 0;
      f.v += (tgt - f.v) * (1 - Math.pow(tgt ? 0.001 : 0.08, dt));
      f.mat.color.setScalar(f.base * (1 + f.v * 1.9));
      if (f.extra) f.extra.color.setScalar(f.base * (1 + f.v * 1.9));
    }

    // fireworks
    if (!reduce) {
      if (introAt != null && introQ.length && cur < 1 && time - introAt > introQ[0][0]) { const [, x, z, y, sc] = introQ.shift(); FW.launch(x, z, y, sc); }
      if (cur < 2.6) {
        if (introAt != null) nextAuto -= dt;
        if (nextAuto <= 0) {
          const L = clamp(Math.round(cur), 0, 2), [xr, zr] = AUTO_SPOTS[L];
          if (cur < 0.6) {   // hero: bursts flank the title lockup over the roof, alternating sides
            heroSide = -heroSide; const x = heroSide * rr(18, 48);
            FW.launch(x, rr(zr[0], zr[1]), rr(36, 54), 1.9);
            if (Math.random() < 0.25) FW.launch(-x * rr(0.6, 1), rr(zr[0], zr[1]), rr(44, 60), 1.5);
            nextAuto = rr(1.5, 3.0);
          } else {
            FW.launch(rr(xr[0], xr[1]), rr(zr[0], zr[1]), rr(32, 50), 1.3);
            if (Math.random() < 0.3) FW.launch(rr(xr[0], xr[1]), rr(zr[0], zr[1]), rr(30, 46));
            nextAuto = rr(1.3, 2.8);
          }
        }
      }
      if (stageOn) for (const [x, y, z] of sparkPts) { FW.sparkler(x, y, z, quality > 1 ? 0.5 : 1); }
      FW.update(dt);
      confetti.update(dt, time, cur > 4.4);
      heroConfetti.update(dt, time, G.outdoor.visible && cur < 1.3);
    } else if (cur === 5 && !renderedOnce) {
      // reduced motion: a single still set of bursts would mislead; keep it calm
    }

    const tR = performance.now();
    composer.render(dt);
    if (firstFrameDone) { Journey.timing.firstFrame = Math.round(performance.now() - tR); firstFrameDone(); firstFrameDone = null; }
    renderedOnce = true;

    // location event
    const loc = clamp(Math.round(cur), 0, 5);
    if (loc !== lastLoc) {
      lastLoc = loc; Journey.location = loc;
      root.dataset.loc = String(loc);
      window.dispatchEvent(new CustomEvent('journey:location', { detail: { index: loc, name: LOCS[loc].name } }));
    }

    // auto quality: step down if the frame rate stays under 45
    if (!reduce) {
      warm += dt;
      if (warm > 2.5) {
        fpsAcc += dt; fpsN++;
        if (fpsN >= 90) {
          const fps = fpsN / fpsAcc; Journey.fps = Math.round(fps);
          if (fps < 40 && quality < 2) { quality++; resize(); }
          fpsAcc = 0; fpsN = 0;
        }
      }
    }
  }
  function play() { if (running) return; running = true; last = 0; raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : play()));
  addEventListener('resize', () => { resize(); stillDirty = true; });
  if ('ResizeObserver' in window) new ResizeObserver(() => { measure(); stillDirty = true; }).observe(document.body);
  addEventListener('load', measure);

  resize();
  cur = reduce ? stillLocation() : rawProgress();
  /* contact shadows / baked AO and warm window bounce on the snow (cheap decals) */
  {
    const aoTex = canvasTex(128, 128, (c, w, h) => { const g2 = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(0.45, 'rgba(0,0,0,0.6)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g2; c.fillRect(0, 0, w, h); });
    const aoMat = new THREE.MeshBasicMaterial({ map: aoTex, color: '#000000', transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const quad = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const all = [...treeList.flat(), ...treeNear, ...treeLo, { ...cityTree, f: cityTree.f, y: groundY(cityTree.x, cityTree.z) }];
    const ao = new THREE.InstancedMesh(quad, aoMat, all.length);
    all.forEach((t, i) => { const r = 0.33 * t.s * (t.f || 1) * 2.3; dummy.position.set(t.x, groundY(t.x, t.z) + 0.05, t.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(r, 1, r); dummy.updateMatrix(); ao.setMatrixAt(i, dummy.matrix); });
    ao.renderOrder = 1; G.outdoor.add(ao);
    // darkening along the base of the facades
    const stripTex = canvasTex(16, 128, (c, w, h) => { const g2 = c.createLinearGradient(0, 0, 0, h); g2.addColorStop(0, 'rgba(0,0,0,0.9)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g2; c.fillRect(0, 0, w, h); });
    const stripMat = new THREE.MeshBasicMaterial({ map: stripTex, color: '#000000', transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    for (const [x0, x1, zf] of [[-26, 26, -108], [28, 146, -98]]) {
      const m = new THREE.Mesh(quad, stripMat); m.scale.set(x1 - x0, 1, 3.2); m.position.set((x0 + x1) / 2, groundY((x0 + x1) / 2, zf + 1.6) + 0.06, zf + 1.6); m.renderOrder = 1; G.outdoor.add(m);
    }
    // warm light spilling from the windows onto the snow
    const bounceTex = canvasTex(1024, 128, (c, w, h) => {
      for (let i = 0; i < 46; i++) { const x = (i + 0.5) / 46 * w + (Math.random() - 0.5) * 8, rx = 14 + Math.random() * 8; const g2 = c.createRadialGradient(x, 0, 0, x, 0, rx * 4.5); g2.addColorStop(0, 'rgba(255,190,110,0.55)'); g2.addColorStop(1, 'rgba(255,170,90,0)'); c.fillStyle = g2; c.fillRect(x - rx * 5, 0, rx * 10, h); }
      const fade = c.createLinearGradient(0, 0, 0, h); fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,1)'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = fade; c.fillRect(0, 0, w, h);
    });
    const bounceMat = new THREE.MeshBasicMaterial({ map: bounceTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(0.9, 0.62, 0.36), polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    for (const [x0, x1, zf] of [[-25, 25, -108], [30, 145, -98]]) {
      const m = new THREE.Mesh(quad, bounceMat); m.scale.set(x1 - x0, 1, 9); m.position.set((x0 + x1) / 2, groundY((x0 + x1) / 2, zf + 4.5) + 0.08, zf + 4.5); m.renderOrder = 2; G.outdoor.add(m);
    }
  }
  if (SHADOWS) {
    G.outdoor.traverse((o) => {
      if (!o.isMesh || o.material.transparent || o.material.blending === THREE.AdditiveBlending || o.material.isShaderMaterial) return;
      o.castShadow = o.material !== M.ground; o.receiveShadow = true;
    });
  }
  Journey.timing.built = Math.round(performance.now());
  captureInterior();
  // compile everything up-front so the flight never hitches
  const vis = Object.values(G).map((g) => g.visible);
  Object.values(G).forEach((g) => { g.visible = true; });
  // both environment maps change the shader defines: compile each variant now, not mid-flight
  const envNow = scene.environment;
  // compile against the HDR target the scene really renders into (no tone mapping, linear output);
  // compiling against the screen would produce variants the first frame throws away and rebuilds synchronously
  renderer.setRenderTarget(composer.readBuffer);
  for (const env of [envOut, envIn]) { scene.environment = env; try { await renderer.compileAsync(scene, camera); } catch { /* compile lazily */ } }
  scene.environment = envNow;
  // post-processing and shadow-depth programs are not covered by compileAsync(scene): warm them off the main thread too
  {
    const tmp = new THREE.Scene(), cam2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2), q = new THREE.PlaneGeometry(2, 2);
    const mats = [bloom.materialHighPassFilter, ...bloom.separableBlurMaterials, bloom.compositeMaterial, bloom.blendMaterial, bloom.basic, outPass.material, dof.material].filter(Boolean);
    for (const m of mats) { const me = new THREE.Mesh(q, m); me.frustumCulled = false; tmp.add(me); }
    if (SHADOWS) {
      const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
      const a = new THREE.Mesh(q, dm), b = new THREE.InstancedMesh(q, dm, 1);
      a.frustumCulled = b.frustumCulled = false; tmp.add(a, b);
    }
    renderer.setRenderTarget(composer.readBuffer);
    try { await renderer.compileAsync(tmp, cam2); } catch { /* compile lazily */ }
    renderer.setRenderTarget(null);
    const tmp2 = new THREE.Scene(), fm = new THREE.Mesh(q, finish.material); fm.frustumCulled = false; tmp2.add(fm);   // the last pass draws to the screen
    try { await renderer.compileAsync(tmp2, cam2); } catch { /* compile lazily */ }
  }
  Journey.timing.compiled = Math.round(performance.now());
  scene.traverse((o) => { for (const m of [].concat(o.material || [])) for (const k of ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'alphaMap', 'bumpMap']) if (m[k]) renderer.initTexture(m[k]); });
  Object.values(G).forEach((g, i) => { g.visible = vis[i]; });
  Journey.goTo = (i, snap) => { forced = i == null ? null : clamp(i, 0, 5); if (snap && forced != null) { cur = curT = forced; curV = curTV = 0; } stillDirty = true; };   // preview helper
  Journey.burst = () => FW.launch(rr(-20, 20), -140, 42);
  if (!document.hidden) { play(); await Promise.race([firstFrame, new Promise((r) => setTimeout(r, 3000))]); }
}
