/* Procedural through-arch bridge for the m11 object screen.
   Stone pylons at both ends, a two-rib lattice arch, hangers and the deck.
   Drag to turn, wheel to zoom; tap a part to isolate it (others go dark) with a label + leader line. */
import * as THREE from './vendor/three.module.min.js';

const PARTS = {
  p1: 'Пилон-опора № 1', p2: 'Пилон-опора № 2', p3: 'Пилон-опора № 3', p4: 'Пилон-опора № 4',
  arch: 'Арочная ферма', hang: 'Подвески', deck: 'Пролётное строение',
};

function stoneTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#a9a49d'; g.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 512; y += 24) {
    const off = (y / 24) % 2 ? 32 : 0;
    for (let x = -64; x < 256; x += 64) {
      const v = 196 + Math.floor(Math.random() * 30);
      g.fillStyle = `rgb(${v},${v - 4},${v - 10})`;
      g.fillRect(x + off + 1, y + 1, 62, 22);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function mount(host) {
  const W0 = host.clientWidth || 800, H0 = host.clientHeight || 450;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setSize(W0, H0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, W0 / H0, 1, 2000);
  scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x1a1f5a, 1.4));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(60, 90, 70);
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0x7fb0ff, 1.1);
  rim.position.set(-80, 30, -60);
  scene.add(rim);

  const stone = stoneTexture();
  const M = {
    stone: new THREE.MeshStandardMaterial({ map: stone, roughness: 0.92 }),
    plinth: new THREE.MeshStandardMaterial({ color: 0x8d8a87, roughness: 0.95 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x79a3a6, metalness: 0.55, roughness: 0.42 }),
    asphalt: new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.85 }),
    rail: new THREE.MeshStandardMaterial({ color: 0xc9d3d6, metalness: 0.4, roughness: 0.5 }),
    glow: new THREE.MeshStandardMaterial({ color: 0xffe7b0, emissive: 0xffd58a, emissiveIntensity: 0.9 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x3a3d44, roughness: 0.8, metalness: 0.2 }),
  };

  const bridge = new THREE.Group();
  scene.add(bridge);
  const meshes = [];
  const add = (mesh, part) => { mesh.userData.part = part; mesh.userData.mat = mesh.material; bridge.add(mesh); meshes.push(mesh); return mesh; };
  const box = (w, h, d, mat, x, y, z, part) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return add(m, part); };

  // bars between points, batched as one InstancedMesh per call
  const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 6);
  function bars(list, r, mat, part) {
    const im = new THREE.InstancedMesh(unitCyl, mat, list.length);
    const up = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), mid = new THREE.Vector3();
    list.forEach(([a, b], i) => {
      const dir = new THREE.Vector3().subVectors(b, a);
      const len = dir.length();
      q.setFromUnitVectors(up, dir.normalize());
      mid.addVectors(a, b).multiplyScalar(0.5);
      s.set(r, len, r);
      im.setMatrixAt(i, m4.compose(mid, q, s));
    });
    im.computeBoundingSphere();
    return add(im, part);
  }

  /* dimensions (≈ metres) */
  const SPAN = 84, HALF = SPAN / 2, DECK_W = 13, END = 72, RISE = 37;
  const archY = (x) => -9 + RISE * (1 - (x / HALF) ** 2);

  // deck + edge girders + railings + lamps
  box(END * 2, 1.4, DECK_W, M.asphalt, 0, -0.7, 0, 'deck');
  for (let x = -END + 3; x < END - 3; x += 6) box(3, 0.04, 0.2, M.rail, x, 0.02, 0, 'deck');
  [-1, 1].forEach((sd) => {
    box(END * 2, 1.9, 0.9, M.steel, 0, -1.1, sd * (DECK_W / 2 + 0.2), 'deck');
    box(END * 2, 0.25, 0.25, M.rail, 0, 1.15, sd * (DECK_W / 2 - 0.1), 'deck');
    const posts = [];
    for (let x = -END + 2; x <= END - 2; x += 4) posts.push([new THREE.Vector3(x, 0, sd * (DECK_W / 2 - 0.1)), new THREE.Vector3(x, 1.15, sd * (DECK_W / 2 - 0.1))]);
    bars(posts, 0.07, M.rail, 'deck');
    const lamps = [];
    for (let x = -END + 8; x <= END - 8; x += 16) lamps.push([new THREE.Vector3(x, 0, sd * (DECK_W / 2 - 0.4)), new THREE.Vector3(x, 4.2, sd * (DECK_W / 2 - 0.4))]);
    bars(lamps, 0.12, M.rail, 'deck');
    lamps.forEach(([, top]) => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), M.glow); l.position.copy(top); add(l, 'deck'); });
  });

  // pylons: one each side at both ends of the arch
  const TW = 6.4, TH = 27, TB = -15;
  [[-1, -1, 'p1'], [-1, 1, 'p2'], [1, -1, 'p3'], [1, 1, 'p4']].forEach(([sx, sz, part]) => {
    const x = sx * (HALF + 3.2), z = sz * (DECK_W / 2 + TW / 2 + 0.4);
    box(TW + 1.6, 5, TW + 1.6, M.plinth, x, TB + 2.5, z, part);
    const body = box(TW, TH, TW, M.stone, x, TB + 5 + TH / 2, z, part);
    const uv = body.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * (TH / 12));
    box(TW + 1, 1.2, TW + 1, M.plinth, x, TB + 5 + TH + 0.6, z, part);
    box(TW - 1.2, 2.2, TW - 1.2, M.stone, x, TB + 5 + TH + 2.3, z, part);
    // lit window strip on the outer face + niche near the top
    box(0.9, TH * 0.55, 0.15, M.glow, x, TB + 5 + TH * 0.45, z + sz * (TW / 2 + 0.05), part);
    box(1.8, 3.2, 0.2, M.plinth, x, TB + 5 + TH * 0.82, z + sz * (TW / 2 + 0.06), part);
  });

  // two-rib lattice arch
  const N = 28;
  const ribs = [-1, 1].map((sz) => {
    const z = sz * (DECK_W / 2 - 0.6);
    const lo = [], hi = [];
    for (let i = 0; i <= N; i++) {
      const x = -HALF + (SPAN * i) / N;
      const y = archY(x);
      const slope = (-2 * RISE * x) / (HALF * HALF);
      const nl = Math.hypot(slope, 1);
      const d = 2.2 + 2.4 * (Math.abs(x) / HALF);
      lo.push(new THREE.Vector3(x, y, z));
      hi.push(new THREE.Vector3(x + (-slope / nl) * d, y + d / nl, z));
    }
    return { lo, hi };
  });
  const chords = [], lattice = [], brace = [];
  ribs.forEach(({ lo, hi }) => {
    for (let i = 0; i < N; i++) {
      chords.push([lo[i], lo[i + 1]], [hi[i], hi[i + 1]]);
      lattice.push([lo[i], hi[i]], i % 2 ? [lo[i], hi[i + 1]] : [hi[i], lo[i + 1]]);
    }
    lattice.push([lo[N], hi[N]]);
  });
  const [A, B] = ribs;
  for (let i = 0; i <= N; i++) {
    if (A.hi[i].y < 9) continue;
    brace.push([A.hi[i], B.hi[i]]);
    if (i < N && A.hi[i + 1].y >= 9) brace.push([A.hi[i], B.hi[i + 1]], [B.hi[i], A.hi[i + 1]]);
  }
  bars(chords, 0.55, M.steel, 'arch');
  bars(lattice, 0.22, M.steel, 'arch');
  bars(brace, 0.2, M.steel, 'arch');

  // hangers from the lower chord down to the deck
  const hang = [];
  ribs.forEach(({ lo }) => lo.forEach((p) => { if (p.y > 2.2) hang.push([p, new THREE.Vector3(p.x, 0.1, p.z)]); }));
  bars(hang, 0.12, M.rail, 'hang');

  /* label anchors per part */
  const anchors = {};
  const tmpBox = new THREE.Box3();
  Object.keys(PARTS).forEach((k) => {
    tmpBox.makeEmpty();
    meshes.filter((m) => m.userData.part === k && !m.isInstancedMesh).forEach((m) => tmpBox.expandByObject(m));
    const c = tmpBox.isEmpty() ? new THREE.Vector3() : tmpBox.getCenter(new THREE.Vector3());
    anchors[k] = k === 'deck' ? new THREE.Vector3(HALF + 16, 0.6, DECK_W / 2)
      : k === 'hang' ? new THREE.Vector3(HALF * 0.45, archY(HALF * 0.45) * 0.55, DECK_W / 2 - 0.6)
      : k === 'arch' ? new THREE.Vector3(0, archY(0) + 2.5, DECK_W / 2 - 0.6)
      : new THREE.Vector3(c.x, tmpBox.max.y, c.z);
  });

  /* selection: chosen part keeps its materials, the rest turns dark grey */
  let sel = null, hover = null;
  const hoverMats = new Map();
  const paint = () => meshes.forEach((m) => {
    const base = m.userData.mat;
    if (sel && m.userData.part !== sel) m.material = M.dark;
    else if (!sel && hover && m.userData.part === hover && base !== M.glow) {
      if (!hoverMats.has(base)) { const h = base.clone(); h.emissive = new THREE.Color(0x2a5cff); h.emissiveIntensity = 0.35; hoverMats.set(base, h); }
      m.material = hoverMats.get(base);
    } else m.material = base;
  });
  const setHover = (p) => {
    if (p === hover) return;
    hover = p;
    host.style.cursor = p ? 'pointer' : 'grab';
    paint();
  };

  const label = document.createElement('button');
  label.className = 'b3-label';
  label.innerHTML = '<span></span><i>+</i>';
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  line.setAttribute('class', 'b3-line');
  line.innerHTML = '<line/><circle r="4"/>';
  const hint = document.createElement('div');
  hint.className = 'b3-hint';
  hint.textContent = 'Потяните, чтобы повернуть · нажмите на элемент моста';
  host.append(line, label, hint);
  label.addEventListener('click', () => select(sel));

  function select(p) {
    sel = p && p !== sel ? p : null;
    hover = null;
    paint();
    host.classList.toggle('b3-sel', !!sel);
    if (sel) {
      label.querySelector('span').textContent = PARTS[sel];
      label.classList.remove('in'); void label.offsetWidth; label.classList.add('in');
    }
  }

  /* pointer: drag to turn, tap to pick */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const pick = (e) => {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(meshes, false)[0];
    return hit ? hit.object.userData.part : null;
  };
  const target = new THREE.Vector3(0, 3, 0);
  let yaw = -0.6, pitch = 0.26, dist = 150, yawGoal = yaw, pitchGoal = pitch, distGoal = dist;
  let drag = null, idleT = 0;
  const cv = renderer.domElement;
  cv.style.touchAction = 'none';
  host.style.cursor = 'grab';
  cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, moved: false }; cv.setPointerCapture(e.pointerId); idleT = performance.now(); });
  cv.addEventListener('pointermove', (e) => {
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
      if (drag.moved) { yawGoal -= dx * 0.006; pitchGoal = Math.min(1.1, Math.max(0.05, pitchGoal + dy * 0.004)); drag.x = e.clientX; drag.y = e.clientY; }
      idleT = performance.now();
    } else if (e.pointerType === 'mouse') setHover(pick(e));
  });
  cv.addEventListener('pointerup', (e) => { if (drag && !drag.moved) select(pick(e)); drag = null; });
  cv.addEventListener('pointerleave', () => setHover(null));
  cv.addEventListener('wheel', (e) => { e.preventDefault(); distGoal = Math.min(300, Math.max(95, distGoal + e.deltaY * 0.15)); idleT = performance.now(); }, { passive: false });

  const ro = new ResizeObserver(() => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  });
  ro.observe(host);

  /* loop: dolly-in intro, gentle sway when idle, damped camera, label follows its anchor */
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const v = new THREE.Vector3();
  const t0 = performance.now();
  let raf = 0, alive = true;
  function frame(t) {
    if (!alive) return;
    if (!host.isConnected) { destroy(); return; }
    raf = requestAnimationFrame(frame);
    if (!drag && t - idleT > 2500 && !RM) yawGoal += Math.sin((t - t0) / 4200) * 0.0009;
    yaw += (yawGoal - yaw) * 0.08;
    pitch += (pitchGoal - pitch) * 0.08;
    dist += (distGoal - dist) * 0.08;
    const q = RM ? 1 : Math.min(1, (t - t0) / 1700);
    const d = dist + (1 - q) ** 3 * 160;
    const ya = yaw - (1 - q) ** 3 * 0.9;
    camera.position.set(target.x + d * Math.sin(ya) * Math.cos(pitch), target.y + d * Math.sin(pitch), target.z + d * Math.cos(ya) * Math.cos(pitch));
    camera.lookAt(target);
    renderer.render(scene, camera);
    if (sel) {
      v.copy(anchors[sel]).project(camera);
      const w = host.clientWidth, h = host.clientHeight;
      const ax = (v.x * 0.5 + 0.5) * w, ay = (-v.y * 0.5 + 0.5) * h;
      const lx = Math.min(w - 130, Math.max(130, ax + w * 0.06)), ly = Math.max(70, ay - h * 0.3);
      label.style.transform = `translate(${lx}px, ${ly}px) translate(-50%, -100%)`;
      line.setAttribute('viewBox', `0 0 ${w} ${h}`);
      const ln = line.querySelector('line'), cc = line.querySelector('circle');
      ln.setAttribute('x1', lx); ln.setAttribute('y1', ly); ln.setAttribute('x2', ax); ln.setAttribute('y2', ay);
      cc.setAttribute('cx', ax); cc.setAttribute('cy', ay);
    }
  }
  raf = requestAnimationFrame(frame);

  function destroy() {
    if (!alive) return;
    alive = false;
    cancelAnimationFrame(raf);
    ro.disconnect();
    scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    Object.values(M).forEach((m) => m.dispose());
    hoverMats.forEach((m) => m.dispose());
    stone.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  host._b3 = { destroy, select };
  return host._b3;
}
