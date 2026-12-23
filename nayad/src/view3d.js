import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createSky } from '../../shared/engine/sky.js';
import { canvasTexture } from '../../shared/engine/textures.js';
import { loadCharacter } from '../../shared/engine/detail.js';
import { Crowd } from '../../shared/engine/people.js';
import { el, button, clamp, speed } from './kit.js';

// A small 3D view inside a card: its own canvas and scene, a loop, tweens, buttons that stick to points in the world, and
// taps on objects. Used by the runs, the wheel change, the crawl and the drive.

export const ease = (t) => t * t * (3 - 2 * t);

/**
 * parent: where the canvas goes (its size is the size of the box). options: { sky, fov, shadow: size of the shadow area or 0,
 * people }. Call dispose() when the screen closes.
 */
export function mountView(parent, { sky: time = 'day', fov = 50, shadow = 7, people = false, near = 0.05, far = 700, exposure = 1 } = {}) {
  const box = el('div', 'ny-view');
  const canvas = document.createElement('canvas');
  const layer = el('div', 'ny-layer');
  box.append(canvas, layer);
  parent.append(box);

  const touch = window.matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, touch ? 1.6 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, near, far);
  const sky = time ? createSky(scene, { setPower() {} }) : null;
  sky?.setTime(time);
  let sun = null;
  scene.traverse((o) => {
    if (o.isDirectionalLight) sun = o;
  });
  function castFrom(light, size) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    light.castShadow = true;
    light.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048);
    Object.assign(light.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 220 });
    light.shadow.bias = -0.0006;
    light.shadow.normalBias = 0.02;
  }
  if (shadow && sun) castFrom(sun, shadow);
  const crowd = people ? new Crowd(scene) : null;
  if (crowd) loadCharacter().then((model) => alive && model && crowd.enableDetail(model, { size: touch ? 8 : 14, range: 14 }));

  let alive = true;
  const hooks = new Set();
  const spots = new Set();
  const v = new THREE.Vector3();
  let W = 1;
  let H = 1;

  function resize() {
    W = Math.max(1, box.clientWidth);
    H = Math.max(1, box.clientHeight);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.fov = api.fitFov ? api.fitFov(camera.aspect) : fov;
    camera.updateProjectionMatrix();
  }

  let last = performance.now();
  let raf = 0;
  function frame() {
    if (!alive) return;
    raf = window.requestAnimationFrame(frame);
    const now = performance.now();
    let dt = clamp((now - last) / 1000, 0, 0.25) * speed();
    last = now;
    const total = dt;
    // Long frames (a busy computer, a fast test) are cut into small steps, so the physics stays the same.
    while (dt > 0 && alive) {
      const step = Math.min(dt, 0.05);
      dt -= step;
      for (const hook of [...hooks]) hook(step);
    }
    if (!alive) return;
    if (box.clientWidth !== W || box.clientHeight !== H) resize();
    if (crowd) {
      crowd.update(Math.min(0.12, total), camera);
      if (shadow) for (const mesh of crowd.batches.values()) mesh.castShadow = true;
    }
    sky?.update(camera);
    renderer.render(scene, camera);
    api.after?.();
    placeSpots();
  }

  function placeSpots() {
    for (const s of spots) {
      const at = typeof s.at === 'function' ? s.at() : s.at;
      if (!at) {
        s.node.style.visibility = 'hidden';
        continue;
      }
      v.copy(at).project(camera);
      const behind = v.z > 1;
      s.node.style.visibility = behind ? 'hidden' : '';
      const half = s.node.offsetWidth / 2 + 4;
      const x = clamp(((v.x + 1) / 2) * W, half, Math.max(half, W - half));
      const y = clamp(((1 - v.y) / 2) * H, 18, H - 18);
      s.node.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
    }
  }

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  const api = {
    box,
    canvas,
    layer,
    scene,
    camera,
    renderer,
    sky,
    sun,
    crowd,
    touch,
    castFrom,
    fitFov: null,
    after: null, // extra drawing on top of the frame (the rear camera of the drive)
    get size() {
      return [W, H];
    },
    get aspect() {
      return camera.aspect;
    },
    resize,
    /** Runs every step with dt in seconds; returns the remover. */
    onFrame(fn) {
      hooks.add(fn);
      return () => hooks.delete(fn);
    },
    /** fn(k 0..1 eased) over `seconds`; resolves at the end. */
    tween(seconds, fn, curve = ease) {
      return new Promise((resolve) => {
        let t = 0;
        const off = api.onFrame((dt) => {
          t += dt;
          const k = clamp(t / seconds, 0, 1);
          fn(curve(k), k);
          if (k >= 1) {
            off();
            resolve();
          }
        });
      });
    },
    /** A pause on the clock of the view. */
    pause: (seconds) => api.tween(seconds, () => {}),
    /** A DOM label or button that follows a point of the world. */
    spot({ at, label = '', className = '', onClick = null, title = '' }) {
      const node = onClick ? button(label, `ny-spot ${className}`) : el('div', `ny-spot ny-label ${className}`, label);
      if (title) node.setAttribute('aria-label', title);
      if (onClick) node.addEventListener('click', onClick);
      layer.append(node);
      const s = { node, at };
      spots.add(s);
      s.remove = () => {
        spots.delete(s);
        node.remove();
      };
      return s;
    },
    /** The first object of `list` under a point of the screen (client coordinates), or null. */
    hit(clientX, clientY, list) {
      const r = canvas.getBoundingClientRect();
      ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      return ray.intersectObjects(list, true)[0] ?? null;
    },
    /** tap(event) for a short press, drag(dx, dy) while moving. */
    pointer({ tap = null, drag = null }) {
      let from = null;
      canvas.style.touchAction = 'none';
      canvas.addEventListener('pointerdown', (e) => {
        from = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
      });
      canvas.addEventListener('pointermove', (e) => {
        if (!from) return;
        if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 9) from.moved = true;
        if (from.moved) drag?.(e.clientX - from.lx, e.clientY - from.ly);
        from.lx = e.clientX;
        from.ly = e.clientY;
      });
      const end = (e) => {
        if (from && !from.moved && e.type === 'pointerup') tap?.(e);
        from = null;
      };
      canvas.addEventListener('pointerup', end);
      canvas.addEventListener('pointercancel', end);
      canvas.addEventListener('pointerleave', end);
    },
    dispose() {
      if (!alive) return;
      alive = false;
      window.cancelAnimationFrame(raf);
      hooks.clear();
      spots.clear();
      renderer.dispose();
      renderer.forceContextLoss();
      box.remove();
    },
  };
  resize();
  raf = window.requestAnimationFrame(frame);
  return api;
}

/** Moves the camera to { pos, look } over `seconds`. The view keeps `look` in camera.userData. */
export function moveCamera(view, { pos, look }, seconds = 1) {
  const { camera } = view;
  const p0 = camera.position.clone();
  const l0 = (camera.userData.look ?? new THREE.Vector3()).clone();
  const p1 = new THREE.Vector3(...pos);
  const l1 = new THREE.Vector3(...look);
  const at = l0.clone();
  const set = (k) => {
    camera.position.lerpVectors(p0, p1, k);
    at.lerpVectors(l0, l1, k);
    camera.userData.look = at.clone();
    camera.lookAt(at);
  };
  if (!seconds) {
    set(1);
    return Promise.resolve();
  }
  return view.tween(seconds, set);
}

/** Joins the still meshes of a group that share a material (parts and moving things are marked with userData.keep). */
export function bake(group) {
  group.updateMatrixWorld(true);
  const inverse = group.matrixWorld.clone().invert();
  const buckets = new Map();
  const visit = (node) => {
    if (node.userData.keep && node !== group) return;
    if (node.isMesh && !Array.isArray(node.material)) {
      const key = `${node.material.uuid}|${node.castShadow}`;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(node);
    }
    node.children.forEach(visit);
  };
  visit(group);
  for (const meshes of buckets.values()) {
    if (meshes.length < 2) continue;
    const list = meshes.map((mesh) => {
      const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
      return g.applyMatrix4(mesh.matrixWorld.clone().premultiply(inverse));
    });
    const merged = mergeGeometries(list);
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, meshes[0].material);
    mesh.castShadow = meshes[0].castShadow;
    mesh.receiveShadow = meshes[0].receiveShadow;
    group.add(mesh);
    for (const old of meshes) old.removeFromParent();
  }
  return group;
}

// ---------- Places ----------

export function sandTexture(base = '#cdb083', repeat = 14) {
  const tex = canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const light = Math.random() < 0.5;
      ctx.fillStyle = light ? `rgba(255, 240, 205, ${Math.random() * 0.16})` : `rgba(92, 66, 34, ${Math.random() * 0.14})`;
      const s = Math.random() * 3 + 0.6;
      ctx.fillRect(Math.random() * w, Math.random() * h, s, s);
    }
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = `rgba(110, 88, 58, ${0.15 + Math.random() * 0.25})`;
      ctx.beginPath();
      ctx.ellipse(Math.random() * w, Math.random() * h, 2 + Math.random() * 5, 1.5 + Math.random() * 3, Math.random() * 3, 0, 7);
      ctx.fill();
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}

/** The yard: sand, a fence, a shed and a few eucalyptus-like trees in the back. */
export function buildYard(scene) {
  const yard = new THREE.Group();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ map: sandTexture('#cdb083', 40), roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  yard.add(ground);

  const back = new THREE.Group();
  const post = new THREE.MeshStandardMaterial({ color: '#6d6a5c', roughness: 0.9 });
  for (let i = -14; i <= 14; i++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.9, 0.09), post);
    p.position.set(i * 2.4, 0.95, -17);
    back.add(p);
  }
  for (const y of [0.5, 1.1, 1.75]) {
    const wire = new THREE.Mesh(new THREE.BoxGeometry(68, 0.025, 0.025), post);
    wire.position.set(0, y, -17);
    back.add(wire);
  }
  const wall = new THREE.MeshStandardMaterial({ color: '#b9b08f', roughness: 0.95 });
  const roof = new THREE.MeshStandardMaterial({ color: '#7b5a45', roughness: 0.9 });
  const dark = new THREE.MeshStandardMaterial({ color: '#4c4a3f', roughness: 0.9 });
  const shed = new THREE.Mesh(new THREE.BoxGeometry(13, 3.4, 5), wall);
  shed.position.set(-11, 1.7, -23);
  const top = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.25, 5.6), roof);
  top.position.set(-11, 3.5, -23);
  back.add(shed, top);
  for (const x of [-14.6, -11, -7.4]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 0.1), dark);
    door.position.set(x, 1.3, -20.46);
    back.add(door);
  }
  const trunk = new THREE.MeshStandardMaterial({ color: '#8c7a62', roughness: 1 });
  const leaf = new THREE.MeshStandardMaterial({ color: '#65744a', roughness: 1 });
  for (const [x, z, s] of [[7, -21, 1.1], [12, -24, 1.4], [18, -21.5, 1], [-22, -22, 1.2], [-26, -30, 1.3]]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.24 * s, 4.4 * s, 7), trunk);
    t.position.set(x, 2.2 * s, z);
    back.add(t);
    for (const [dx, dy, dz, r] of [[0, 5, 0, 1.5], [0.9, 4.2, 0.3, 1.1], [-0.9, 4.4, -0.2, 1.15], [0.1, 6, 0.1, 1]]) {
      const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(r * s, 1), leaf);
      ball.position.set(x + dx * s, dy * s, z + dz * s);
      ball.scale.y = 0.85;
      back.add(ball);
    }
  }
  const hill = new THREE.MeshStandardMaterial({ color: '#c0a578', roughness: 1 });
  for (const [x, z, r] of [[-40, -62, 26], [10, -70, 30], [48, -60, 24]]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 12), hill);
    m.scale.y = 0.24;
    m.position.set(x, -1, z);
    back.add(m);
  }
  bake(back);
  yard.add(back);
  scene.add(yard);
  return yard;
}

export { THREE };
