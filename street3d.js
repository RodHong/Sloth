// 首頁 3D 街景：低面數店面、街燈與行人（行人會走進、走出店家）
// 使用 three.js（vendor/three.module.min.js），透明背景，天空露出首頁海報。
import * as THREE from './vendor/three.module.min.js';

const canvas = document.getElementById('street3d');
if (canvas) start(canvas);

function start(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch (e) {
    canvas.style.display = 'none';           // 不支援 WebGL：保留原本海報即可
    return;
  }
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.add(new THREE.AmbientLight(0xffe9d2, 1.15));
  const sun = new THREE.DirectionalLight(0xfff1de, 1.7);
  sun.position.set(-7, 11, 9);
  scene.add(sun);

  const camera = new THREE.PerspectiveCamera(30, 4, 0.1, 120);

  const mat = (color, opts) => new THREE.MeshLambertMaterial(Object.assign({ color, flatShading: true }, opts));
  const basic = (color) => new THREE.MeshBasicMaterial({ color });
  const box = (w, h, d, m, x, y, z, parent) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    (parent || scene).add(mesh);
    return mesh;
  };

  // ---------- 地面：磚紋人行道 ----------
  (function ground() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#8a5a35'; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = '#6b4126'; g.lineWidth = 4;
    g.strokeRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(255,255,255,.04)'; g.fillRect(6, 6, 116, 116);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(40, 14);
    t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(90, 32), new THREE.MeshLambertMaterial({ map: t }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(0, 0, 8);
    scene.add(m);
  })();

  // ---------- 建築 ----------
  const FRONT = 2; // 店面前緣 z
  function windowsOn(parent, w, h, cols, rows, zFront, lit) {
    const gw = w / cols, gh = h / rows;
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        if (Math.random() > lit) continue;
        const wm = new THREE.Mesh(new THREE.PlaneGeometry(gw * 0.46, gh * 0.4), basic(Math.random() < 0.5 ? 0xf3b76a : 0xffd79a));
        wm.position.set(-w / 2 + gw * (i + 0.5), -h / 2 + gh * (j + 0.5), zFront + 0.01);
        parent.add(wm);
      }
    }
  }
  function building(x, z, w, h, d, color, cols, rows, lit) {
    const b = box(w, h, d, mat(color), x, h / 2, z);
    windowsOn(b, w, h * 0.92, cols, rows, d / 2, lit);
    return b;
  }
  // 兩側鄰棟、後方高樓
  building(-9.2, -1, 10, 8, 6, 0x5a3a24, 3, 3, 0.9);
  building(9.2, -1, 10, 5.6, 6, 0x6f4a2d, 4, 2, 0.8);
  building(-17, -3, 9, 11, 6, 0x42281a, 3, 4, 0.7);
  building(17.5, -3, 9, 9, 6, 0x4a2e1d, 3, 3, 0.7);
  building(-4.5, -8, 7, 9.5, 4, 0x35200f, 3, 4, 0.5);
  building(5.5, -8, 8, 8, 4, 0x3b2413, 3, 3, 0.5);

  // 店面主體
  const shop = box(7, 4, 4, mat(0x6a4429), 0, 2, 0);
  box(7.5, 0.4, 4.5, mat(0x2b1c14), 0, 4.2, 0);                       // 簷口
  // 招牌（文字用 canvas 畫）
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512; signCanvas.height = 128;
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  function drawSign() {
    const g = signCanvas.getContext('2d');
    g.fillStyle = '#2b1c14'; g.fillRect(0, 0, 512, 128);
    g.strokeStyle = '#fb7f33'; g.lineWidth = 6; g.strokeRect(8, 8, 496, 112);
    g.fillStyle = '#fb7f33'; g.font = '700 70px "Noto Serif TC", "PMingLiU", serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('金穗鍋貼', 256, 68);
    signTex.needsUpdate = true;
  }
  drawSign();
  if (document.fonts && document.fonts.load) {
    document.fonts.load('700 70px "Noto Serif TC"', '金穗鍋貼').then(drawSign).catch(function () {});
  }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.9), new THREE.MeshBasicMaterial({ map: signTex }));
  sign.position.set(0, 3.55, FRONT + 0.08);
  scene.add(sign);
  box(3.8, 1.05, 0.1, mat(0x1d120c), 0, 3.55, FRONT + 0.02);

  // 條紋遮陽棚
  const awnCanvas = document.createElement('canvas');
  awnCanvas.width = 256; awnCanvas.height = 32;
  const ag = awnCanvas.getContext('2d');
  for (let i = 0; i < 8; i++) { ag.fillStyle = i % 2 ? '#fff5e4' : '#f97316'; ag.fillRect(i * 32, 0, 32, 32); }
  const awnTex = new THREE.CanvasTexture(awnCanvas);
  awnTex.colorSpace = THREE.SRGBColorSpace;
  const awnSide = mat(0xf97316);
  const awning = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.12, 1.5),
    [awnSide, awnSide, new THREE.MeshLambertMaterial({ map: awnTex }), awnSide, awnSide, awnSide]);
  awning.position.set(0, 3.0, FRONT + 0.7);
  awning.rotation.x = 0.32;
  scene.add(awning);

  // 門與櫥窗（發光）
  const warm = basic(0xffdca8);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.3), warm);
  door.position.set(0, 1.15, FRONT + 0.06);
  scene.add(door);
  box(1.5, 2.45, 0.06, mat(0xf0a25c), 0, 1.22, FRONT);
  [-2.25, 2.25].forEach(function (x) {
    box(1.9, 1.5, 0.06, mat(0x8a5a35), x, 1.7, FRONT);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.3), basic(0xffe5bd));
    w.position.set(x, 1.7, FRONT + 0.06);
    scene.add(w);
    box(0.06, 1.3, 0.04, mat(0x8a5a35), x, 1.7, FRONT + 0.08);
  });

  // 街燈
  [-6.6, 6.6].forEach(function (x) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 4.4, 6), mat(0x1d120c));
    pole.position.set(x, 2.2, 3.4);
    scene.add(pole);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), basic(0xffdca3));
    lamp.scale.set(1, 0.82, 1);
    lamp.position.set(x, 4.6, 3.4);
    scene.add(lamp);
  });

  // ---------- 行人 ----------
  const SHIRTS = [0xf97316, 0xd9541b, 0x8b6b45, 0x6f8f4e, 0xffd9a0, 0xb4501e, 0xc79a6a];
  const PANTS = [0x2d3a45, 0x4a2e1d, 0x1d2a33, 0x5c3d2b];
  const SKINS = [0xe0a878, 0xc98d5f, 0xf0c49a, 0xa86f48];
  const HAIR = [0x2a170e, 0x1a0f09, 0x3b2314];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  function makePerson() {
    const g = new THREE.Group();
    const scale = 0.92 + Math.random() * 0.2;
    const shirt = mat(pick(SHIRTS)), pants = mat(pick(PANTS)), skin = mat(pick(SKINS)), hair = mat(pick(HAIR));
    // 腿（以髖部為軸）
    const legs = [-0.12, 0.12].map(function (x) {
      const p = new THREE.Group(); p.position.set(x, 0.86, 0);
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.86, 0.19), pants); l.position.y = -0.43; p.add(l);
      g.add(p); return p;
    });
    box(0.54, 0.66, 0.3, shirt, 0, 1.19, 0, g);                         // 軀幹
    const arms = [-0.37, 0.37].map(function (x) {
      const p = new THREE.Group(); p.position.set(x, 1.48, 0);
      const a = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.62, 0.15), shirt); a.position.y = -0.3; p.add(a);
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.14), skin); h.position.y = -0.66; p.add(h);
      g.add(p); return p;
    });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), skin);
    head.position.y = 1.68; g.add(head);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.205, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), hair);
    cap.position.y = 1.69; cap.rotation.x = -0.25; g.add(cap);
    g.scale.setScalar(scale);
    scene.add(g);
    return { g: g, legs: legs, arms: arms, head: head, phase: Math.random() * 6.28, hold: 0, path: null };
  }

  const PEOPLE = 11;
  const people = [];
  let halfW = 14;                                   // 目前可視半寬，隨畫面比例更新

  function makePath() {
    const edge = halfW + 2.5, lane = 4.4 + Math.random() * 2.6, r = Math.random();
    const side = Math.random() < 0.5 ? -1 : 1;
    if (r < 0.4) return { pts: [[-side * edge, lane], [side * edge, lane]], vanish: false };           // 路過
    if (r < 0.7) {                                                                                      // 走進店家
      const dx = (Math.random() - 0.5) * 0.6;
      return { pts: [[side * edge, lane], [dx, lane], [dx, FRONT + 0.25]], vanish: true };
    }
    const dx = (Math.random() - 0.5) * 0.6;                                                             // 走出店家
    return { pts: [[dx, FRONT + 0.25], [dx, lane], [side * edge, lane]], vanish: false, emerge: true };
  }
  function assign(p, spread) {
    const path = makePath();
    path.speed = 0.9 + Math.random() * 0.8;
    path.len = 0; path.seg = [];
    for (let i = 1; i < path.pts.length; i++) {
      const l = Math.hypot(path.pts[i][0] - path.pts[i - 1][0], path.pts[i][1] - path.pts[i - 1][1]);
      path.seg.push(l); path.len += l;
    }
    path.s = spread ? Math.random() * path.len * 0.85 : 0;
    p.path = path; p.hold = 0; p.g.visible = true;
    p.yaw = null;
  }

  function placeOnPath(p) {
    const path = p.path;
    let s = Math.min(path.s, path.len), i = 0;
    while (i < path.seg.length - 1 && s > path.seg[i]) { s -= path.seg[i]; i++; }
    const a = path.pts[i], b = path.pts[i + 1], t = path.seg[i] ? s / path.seg[i] : 0;
    p.g.position.set(a[0] + (b[0] - a[0]) * t, 0, a[1] + (b[1] - a[1]) * t);
    const target = Math.atan2(b[0] - a[0], b[1] - a[1]);
    if (p.yaw === null) p.yaw = target;
    let d = target - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    p.yaw += d * 0.12;
    p.g.rotation.y = p.yaw;
  }

  for (let i = 0; i < PEOPLE; i++) { const p = makePerson(); assign(p, true); people.push(p); }

  function updatePeople(dt) {
    people.forEach(function (p) {
      if (p.hold > 0) { p.hold -= dt; if (p.hold <= 0) assign(p, false); return; }
      const path = p.path;
      path.s += path.speed * dt;
      p.phase += dt * path.speed * 4.2;
      const sw = Math.sin(p.phase);
      p.legs[0].rotation.x = sw * 0.5;  p.legs[1].rotation.x = -sw * 0.5;
      p.arms[0].rotation.x = -sw * 0.4; p.arms[1].rotation.x = sw * 0.4;
      p.g.children[2].position.y = 1.19;                       // 軀幹固定
      const bob = Math.abs(sw) * 0.035;
      placeOnPath(p);
      p.g.position.y = bob;
      if (path.s >= path.len) {
        if (path.vanish) { p.g.visible = false; p.hold = 0.6 + Math.random() * 3; }   // 進門後消失
        else assign(p, false);
      }
    });
  }

  // ---------- 尺寸與鏡頭 ----------
  function resize() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    const aspect = w / h;
    camera.aspect = aspect;
    camera.fov = 32;
    // 讓店面約佔畫面 30%，窄螢幕時鏡頭拉近、寬螢幕時拉遠
    const wantHalfW = Math.min(15, Math.max(8, 5.2 * aspect));
    const dist = wantHalfW / (Math.tan((camera.fov * Math.PI) / 360) * aspect);
    camera.position.set(0, 1.55, 2 + dist);
    camera.lookAt(0, 1.75, 2);
    camera.updateProjectionMatrix();
    halfW = wantHalfW + 1;
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  // ---------- 迴圈（不可見或分頁隱藏時暫停） ----------
  let running = false, visible = true, last = 0, raf = 0;
  function frame(now) {
    raf = 0;
    if (!running) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    updatePeople(dt);
    // 鏡頭輕微左右飄移，增加立體感
    const t = now / 1000;
    camera.position.x = Math.sin(t * 0.18) * 0.7;
    camera.lookAt(0, 1.75, 2);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  function sync() {
    const should = visible && !document.hidden;
    if (should && !running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
    else if (!should) { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
  }
  new IntersectionObserver(function (es) { visible = es[0].isIntersecting; sync(); }).observe(canvas);
  document.addEventListener('visibilitychange', sync);
  sync();
  canvas.dataset.ready = '1';
}
