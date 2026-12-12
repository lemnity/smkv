// Hero: a night winter road in the headlights. Scrolling speeds the car up,
// then lifts the camera straight up until the road becomes a line on the network map.

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const canvas = document.getElementById("road");

function webglOK() {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); }
  catch { return false; }
}

if (!reduced && canvas && webglOK()) {
  // load after first paint so the H1 stays the LCP element
  requestAnimationFrame(() => setTimeout(start, 60));
}

async function start() {
  const THREE = await import("./vendor/three.module.min.js");
  const mobile = matchMedia("(max-width: 900px)").matches;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, alpha: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  document.documentElement.classList.add("gl");
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 400);
  camera.rotation.order = "YXZ";

  /* ---- road surface: one shader does snow, tracks, markings, headlights, fog ---- */
  const uniforms = {
    uOffset: { value: 0 },
    uLight: { value: 0 },
    uSteer: { value: 0 },
    uRise: { value: 0 },
    uCamZ: { value: 0 },
  };
  const roadMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */`
      varying vec3 vW;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */`
      precision highp float;
      varying vec3 vW;
      uniform float uOffset, uLight, uSteer, uRise, uCamZ;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {
        float x = vW.x;
        float z = vW.z + uOffset;
        float ax = abs(x);

        // packed snow with dark wheel tracks: a winter road
        float n = noise(vec2(x * 3.0, z * 0.6)) * 0.6 + noise(vec2(x * 14.0, z * 4.0)) * 0.4;
        vec3 snow = vec3(0.70, 0.77, 0.86) * (0.82 + 0.18 * n);
        float tracks = smoothstep(0.55, 0.0, abs(ax - 1.6)) * 0.55;
        vec3 surface = mix(snow, vec3(0.10, 0.12, 0.15), tracks * (0.6 + 0.4 * n));
        float bank = smoothstep(4.4, 5.4, ax);
        surface = mix(surface, vec3(0.80, 0.86, 0.95) * (0.85 + 0.15 * n), bank);

        // dashed centre line and edge posts
        float dash = step(ax, 0.07) * step(fract(z / 7.0), 0.42);
        float post = step(abs(ax - 4.9), 0.07) * step(fract(z / 18.0), 0.04);
        float mark = max(dash, post);

        // headlights follow the steering
        float d = -vW.z + uCamZ;
        float spread = 0.9 + d * 0.34;
        float cx = uSteer * d * 0.12;
        float cone = exp(-pow((x - cx) / spread, 2.0) * 1.6) * smoothstep(0.0, 4.0, d) * exp(-d * 0.028);
        float light = 0.035 + cone * 1.55 * uLight;

        vec3 col = surface * light;
        col += vec3(1.0, 0.97, 0.88) * mark * (0.25 + cone * 2.2 * uLight);
        col += vec3(0.42, 0.75, 0.27) * post * cone * 2.0 * uLight;

        // polar-night fog, lifting as the camera rises
        float fog = smoothstep(18.0, 150.0, d) * (1.0 - uRise * 0.85);
        col = mix(col, vec3(0.027, 0.043, 0.07), fog);
        // seen from above, the road is a bright line on dark ground
        col = mix(col, mix(vec3(0.03, 0.045, 0.07), vec3(0.9, 0.93, 0.95), step(ax, 4.2)), uRise * 0.9);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(220, 900, 1, 1), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.z = -400;
  scene.add(road);

  /* ---- snow ---- */
  const N = mobile ? 500 : 1500;
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 34;
    pos[i * 3 + 1] = Math.random() * 12;
    pos[i * 3 + 2] = -Math.random() * 70 + 4;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const baseSize = mobile ? 0.07 : 0.055;
  // round soft flakes
  const dot = document.createElement("canvas"); dot.width = dot.height = 32;
  const g2 = dot.getContext("2d"), grd = g2.createRadialGradient(16, 16, 0, 16, 16, 16);
  grd.addColorStop(0, "rgba(255,255,255,1)"); grd.addColorStop(0.45, "rgba(255,255,255,.8)"); grd.addColorStop(1, "rgba(255,255,255,0)");
  g2.fillStyle = grd; g2.fillRect(0, 0, 32, 32);
  const snowMat = new THREE.PointsMaterial({ color: 0xe8edf1, size: baseSize * 1.8, map: new THREE.CanvasTexture(dot), transparent: true, opacity: 0.85, depthWrite: false });
  const snow = new THREE.Points(snowGeo, snowMat);
  scene.add(snow);

  /* ---- sizing ---- */
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1 : 1.5));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  size();
  addEventListener("resize", size);

  /* ---- steering ---- */
  let steerTarget = 0, steer = 0;
  if (!mobile) addEventListener("pointermove", (e) => { steerTarget = (e.clientX / innerWidth) * 2 - 1; }, { passive: true });

  /* ---- render only while visible ---- */
  let visible = true, raf = 0;
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible && !raf) loop(); }).observe(canvas);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && visible && !raf) loop(); });

  const t0 = performance.now();
  let last = t0, slow = 0, halved = false;
  const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

  function headlights(t) {
    // ignition flicker: off, 0.6, 0.3, then up to full
    if (t < 0.5) return 0;
    if (t < 0.62) return 0.6;
    if (t < 0.78) return 0.3;
    return Math.min(1, 0.3 + (t - 0.78) * 1.6);
  }

  function loop() {
    raf = 0;
    if (!visible || document.hidden) return;
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    if (now - last > 24) slow++; else slow = Math.max(0, slow - 1);
    if (slow > 3 && !halved) { snowGeo.setDrawRange(0, N >> 1); halved = true; }
    last = now;

    const t = (now - t0) / 1000;
    const p = window.__heroP || 0;
    const speed = 9 + smooth(0, 0.5, p) * 55;
    uniforms.uOffset.value -= speed * dt;
    uniforms.uLight.value = headlights(t) * (1 - smooth(0.55, 0.8, p) * 0.7);
    steer += (steerTarget - steer) * 0.08;
    uniforms.uSteer.value = steer;

    // driver's eye → straight down from high above
    const rise = smooth(0.48, 0.95, p);
    uniforms.uRise.value = rise;
    camera.position.set(steer * 0.25 * (1 - rise), 1.25 + rise * rise * 140, 0);
    camera.rotation.set(-0.06 - rise * (Math.PI / 2 - 0.06), -steer * 0.07 * (1 - rise), 0);
    uniforms.uCamZ.value = camera.position.z;

    const a = snowGeo.attributes.position.array;
    for (let i = 0; i < N; i++) {
      a[i * 3 + 2] += speed * dt * 0.9;
      a[i * 3 + 1] -= dt * 1.2;
      a[i * 3] += Math.sin(t + i) * dt * 0.3;
      if (a[i * 3 + 2] > 4 || a[i * 3 + 1] < 0) {
        a[i * 3] = (Math.random() - 0.5) * 34;
        a[i * 3 + 1] = Math.random() * 12;
        a[i * 3 + 2] = -60 - Math.random() * 10;
      }
    }
    snowGeo.attributes.position.needsUpdate = true;
    snowMat.size = baseSize * 1.8 * (1 + smooth(0, 0.5, p) * 1.4);
    snowMat.opacity = 0.85 * (1 - rise);

    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  }
  loop();
}
