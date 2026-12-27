const $ = id => document.getElementById(id);
const FILES = window.FILES || {};
const art = name => FILES[name + '.jpg'] || `assets/art/${name}.jpg`;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);

$('works').innerHTML = WORKS.map((w, i) => `
  <article id="work-${i}"><div>
    <div class="flat">${w.parts.map(p => `<img src="${art(p.img)}" alt="" loading="lazy">`).join('')}</div>
    <div class="text">
      <h2 data-en="${w.nameEn}">${w.name}</h2>
      <p data-en="${w.textEn}">${w.text}</p>
      <button class="btn" data-open="${i}" data-en="See it up close">شاهدها عن قرب</button>
    </div>
  </div></article>`).join('');
$('rail').innerHTML = WORKS.map((w, i) => `<button data-go="${i}" aria-label="${w.name}" data-en-label="${w.nameEn}"><i></i></button>`).join('');

const articles = [...document.querySelectorAll('#works article')];
const railButtons = [...$('rail').children];
railButtons.forEach((b, i) => b.onclick = () => articles[i].scrollIntoView());

let english = false;
const words = [];
document.querySelectorAll('[data-en]').forEach(el => words.push([el, 'textContent', el.textContent, el.dataset.en]));
document.querySelectorAll('[data-en-alt]').forEach(el => words.push([el, 'alt', el.alt, el.dataset.enAlt]));
document.querySelectorAll('[data-en-label]').forEach(el => words.push([el, 'ariaLabel', el.ariaLabel, el.dataset.enLabel]));
const arabicTitle = document.title;

function setLanguage(en) {
  english = en;
  const root = document.documentElement;
  root.lang = en ? 'en' : 'ar';
  root.dir = en ? 'ltr' : 'rtl';
  document.title = en ? 'ONS | Handmade textured wall art' : arabicTitle;
  words.forEach(([el, prop, ar, eng]) => el[prop] = en ? eng : ar);
  $('lang').lang = en ? 'ar' : 'en';
  $('lang').ariaLabel = en ? 'التحويل إلى العربية' : 'Switch to English';
  $('lang').innerHTML = en ? '<b>عربي</b>' : '<b>English</b>';
  $('strip').scrollLeft = 0;
  dispatchEvent(new Event('resize'));
}
$('lang').onclick = () => {
  setLanguage(!english);
  try { localStorage.setItem('ons-lang', english ? 'en' : 'ar'); } catch {}
};
let saved = '';
try { saved = localStorage.getItem('ons-lang'); } catch {}
setLanguage(location.hash === '#en' || (location.hash !== '#ar' && saved === 'en'));
addEventListener('hashchange', () => {
  if (location.hash === '#en' || location.hash === '#ar') setLanguage(location.hash === '#en');
});

const strip = $('strip');
const slide = dir => strip.scrollBy({ left: dir * strip.clientWidth * .7, behavior: calm ? 'auto' : 'smooth' });
$('stripNext').onclick = () => slide(english ? 1 : -1);
$('stripPrev').onclick = () => slide(english ? -1 : 1);
strip.onkeydown = e => {
  if (e.key === 'ArrowLeft') { slide(-1); e.preventDefault(); }
  if (e.key === 'ArrowRight') { slide(1); e.preventDefault(); }
};

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $('scene'), antialias: true });
} catch {
  document.documentElement.classList.add('no3d');
}
if (renderer) startGallery();

function startGallery() {
  const GAP = 11.5;
  const FLOOR = -3;
  const FOV = 35;
  const HALF = Math.tan(FOV * Math.PI / 360);

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#35091a');
  scene.fog = new THREE.Fog('#35091a', 16, 46);
  const camera = new THREE.PerspectiveCamera(FOV, 1, .1, 80);

  const room = new THREE.Scene();
  const lamp = (color, power, x, y, z, w, h) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  room.background = new THREE.Color('#4a1624');
  lamp('#fff0d8', 7, 0, 6, 3, 7, 2);
  lamp('#ffd9a0', 4, -6, 1, 4, 2, 5);
  lamp('#ffe9e0', 3, 6, 2, 5, 2, 6);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envMap = pmrem.fromScene(room, .03).texture;

  const paint = (color, roughness = .9) => new THREE.MeshStandardMaterial({ color, roughness });
  const gold = new THREE.MeshStandardMaterial({ color: '#e9c46f', metalness: 1, roughness: .24, envMap, envMapIntensity: 1.1 });

  scene.add(new THREE.HemisphereLight('#fff4ec', '#8a5560', 1.25));
  const key = new THREE.SpotLight('#fff8ef', 2.45, 0, .62, .9, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 2;
  key.shadow.camera.far = 24;
  key.shadow.radius = 6;
  key.shadow.bias = -.0006;
  scene.add(key, key.target);
  const torch = new THREE.PointLight('#ffe2b0', 5, 9, 1.4);
  scene.add(torch);

  const width = GAP * (WORKS.length + 2) + 30;
  const middle = -GAP * WORKS.length / 2;
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(width, 26), paint('#6b1d30'));
  wall.position.set(middle, 5, 0);
  wall.receiveShadow = true;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(width, 24), new THREE.MeshStandardMaterial({ color: '#4a1322', roughness: .85, envMap, envMapIntensity: .18 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(middle, FLOOR, 12);
  floor.receiveShadow = true;
  const skirting = new THREE.Mesh(new THREE.BoxGeometry(width, .28, .14), paint('#4a1322'));
  skirting.position.set(middle, FLOOR + .14, .07);
  scene.add(wall, floor, skirting);

  function starShape(points, outer, inner) {
    const s = new THREE.Shape();
    for (let i = 0; i < points * 2; i++) {
      const a = Math.PI / 2 + i * Math.PI / points;
      const r = i % 2 ? inner : outer;
      s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    return s;
  }
  const solid = (shape, depth, bevel) => new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 40
  });

  const logo = new THREE.Group();
  logo.position.z = .05;
  const face = paint('#fff1e6', .55);
  const side = paint('#a8626e', .7);
  const letters = LOGO.map(({ p, h }) => {
    const shape = new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y)));
    shape.holes = h.map(o => new THREE.Path(o.map(([x, y]) => new THREE.Vector2(x, y))));
    const m = new THREE.Mesh(solid(shape, .6, .025), [face, side]);
    m.castShadow = m.receiveShadow = true;
    logo.add(m);
    return m;
  });
  const spark = new THREE.Mesh(solid(starShape(4, .56, .07), .05, .04), gold);
  spark.geometry.translate(0, 0, -.025);
  spark.position.set(1.215, .125, .95);
  spark.castShadow = true;
  logo.add(spark);
  scene.add(logo);

  const five = solid(starShape(5, .17, .075), .04, .015);
  const spots = [];
  for (let r = -4; r < 9; r++) for (let c = -9; c < 13; c++) {
    const x = c * 1.05 + (r % 2 ? .52 : 0);
    const y = r * .82 + .2;
    const d = Math.hypot(x / 3.1, y / 2.3);
    if (y > FLOOR + .5 && x > -4.6 && d > .8) spots.push([x, y, clamp((d - .7) * 1.3, .25, 1)]);
  }
  const stars = new THREE.InstancedMesh(five, new THREE.MeshStandardMaterial({ color: '#efe0a6', roughness: .5 }), spots.length);
  const spin = new Float32Array(spots.length);
  scene.add(stars);

  const loader = new THREE.TextureLoader();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const load = (name, colour) => {
    const t = loader.load(art(name));
    if (colour) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, maxAniso);
    return t;
  };
  const cloth = paint('#efe6d8');
  const wood = paint('#b98a5a', .75);
  const box = (w, h, d, mat, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    return m;
  };

  function canvasModel({ img, w, h, relief }) {
    const g = new THREE.Group();
    const front = new THREE.MeshStandardMaterial({ map: load(img, true), normalMap: load(img + '-n'), roughness: .72 });
    front.normalScale.setScalar(relief);
    const T = .16;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, .05), [cloth, cloth, cloth, cloth, front, cloth]);
    body.position.z = T / 2 - .025;
    body.castShadow = body.receiveShadow = true;
    const b = .16;
    g.add(body,
      box(w, b, .11, wood, 0, h / 2 - b / 2, -.025), box(w, b, .11, wood, 0, -h / 2 + b / 2, -.025),
      box(b, h - 2 * b, .11, wood, w / 2 - b / 2, 0, -.025), box(b, h - 2 * b, .11, wood, -w / 2 + b / 2, 0, -.025),
      box(w > h ? b : w - 2 * b, w > h ? h - 2 * b : b, .08, wood, 0, 0, -.03));
    return g;
  }

  const bays = WORKS.map((work, i) => {
    const x = -GAP * (i + 1);
    const space = .22;
    const w = work.parts.reduce((s, p) => s + p.w, 0) + space * (work.parts.length - 1);
    const h = Math.max(...work.parts.map(p => p.h));
    const y = .35;

    const r = w / 2 + .75;
    const spring = Math.max(y + h / 2 - r * .45, FLOOR + 1);
    const arch = new THREE.Shape();
    arch.moveTo(-r, FLOOR);
    arch.lineTo(-r, spring);
    arch.absarc(0, spring, r, Math.PI, 0, true);
    arch.lineTo(r, FLOOR);
    const panel = new THREE.Mesh(solid(arch, .16, .03), paint(work.wall));
    panel.position.x = x;
    panel.castShadow = panel.receiveShadow = true;
    scene.add(panel);

    const group = new THREE.Group();
    let left = -w / 2;
    for (const p of work.parts) {
      const m = canvasModel(p);
      m.position.x = left + p.w / 2;
      left += p.w + space;
      group.add(m);
    }
    group.position.set(x, y, .32);
    group.userData.index = i;
    scene.add(group);
    return { x, y, w, h, group };
  });

  const seats = [];
  const seat = new THREE.LatheGeometry([[0, 0], [.72, 0], [.86, .1], [.9, .32], [.86, .56], [.7, .68], [0, .72]].map(p => new THREE.Vector2(...p)), 48);
  [[1, 2.9, '#c98f86'], [3, -2.6, '#b98a5a'], [4, 3.1, '#8c3a4c'], [6, -2.8, '#e6cfae']].forEach(([n, dx, c]) => {
    const m = new THREE.Mesh(seat, paint(c, .95));
    m.position.set(-GAP * n + dx, FLOOR, 1.7);
    m.castShadow = m.receiveShadow = true;
    seats.push(m);
    scene.add(m);
  });

  const hanging = [];
  const thread = new THREE.MeshBasicMaterial({ color: '#c9a24b' });
  const big = solid(starShape(5, .4, .17), .07, .035);
  big.translate(0, 0, -.035);
  for (let i = 0; i <= WORKS.length; i++) for (let k = 0; k < 3; k++) {
    const g = new THREE.Group();
    const m = new THREE.Mesh(big, gold);
    m.scale.setScalar(.55 + k * .22);
    const line = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, 12), thread);
    line.position.y = 6;
    g.add(m, line);
    g.position.set(-GAP * (i + .5) + [-2.5, -1.7, -.9][k], [2.35, 1.95, 2.5][k], [1.4, 2.4, 1.9][k]);
    m.castShadow = true;
    hanging.push(m);
    scene.add(g);
  }

  const veil = new THREE.Mesh(new THREE.PlaneGeometry(80, 60), new THREE.MeshBasicMaterial({ color: '#22050f', transparent: true, opacity: 0, fog: false }));
  veil.visible = false;
  scene.add(veil);

  let W, H, poses, endPose;
  function pose(x, y, w, h, fitW, fitH, nx, ny) {
    const a = W / H;
    const z = Math.max(h / (fitH * 2 * HALF), w / (fitW * 2 * HALF * a));
    return { x: x - nx * z * HALF * a, y: y - ny * z * HALF, z: z + .3, focus: x };
  }
  function resize() {
    W = innerWidth;
    H = innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, W < 700 ? 1.6 : 1.75));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    const wide = W / H > 1.05;
    const side = english ? -1 : 1;
    poses = [pose(0, 0, 5, 3.7, wide ? .7 : .84, .56, 0, wide ? .14 : .16)]
      .concat(bays.map(b => wide ? pose(b.x, b.y, b.w, b.h, .47, .64, -.26 * side, .02) : pose(b.x, b.y, b.w, b.h, .8, .42, 0, .3)));
    endPose = wide ? pose(0, 0, 5, 3.7, .44, .6, -.4 * side, 0) : pose(0, 0, 5, 3.7, .74, .34, 0, .48);
  }
  addEventListener('resize', resize);
  resize();

  const top = el => el.getBoundingClientRect().top;
  function progress() {
    const starts = articles.map(top);
    if (starts[0] > 0) return clamp(1 - starts[0] / innerHeight, 0, 1);
    for (let i = articles.length - 1; i >= 0; i--) {
      if (starts[i] > 0) continue;
      if (i === articles.length - 1) return i + 1;
      const dwell = starts[i + 1] - starts[i] - innerHeight;
      return i + 1 + clamp((-starts[i] - dwell) / innerHeight, 0, 1);
    }
    return 0;
  }

  const pointer = { x: 0, y: 0, used: 0 };
  addEventListener('pointermove', e => {
    pointer.x = e.clientX / innerWidth * 2 - 1;
    pointer.y = 1 - e.clientY / innerHeight * 2;
    pointer.used = performance.now();
  });

  const view = { index: -1, t: 0, open: false, yaw: 0, pitch: 0, toYaw: 0, toPitch: 0, zoom: 1, toZoom: 1 };
  const viewer = $('viewer');
  function openWork(i) {
    if (view.t > .02 && view.index !== i) return;
    Object.assign(view, { index: i, open: true, yaw: 0, pitch: 0, toYaw: -.45, toPitch: .12, zoom: 1, toZoom: 1 });
    $('viewerName').textContent = english ? WORKS[i].nameEn : WORKS[i].name;
    document.documentElement.classList.add('viewing');
    viewer.showModal();
  }
  viewer.onclose = () => {
    view.open = false;
    view.toYaw = Math.round(view.yaw / (Math.PI * 2)) * Math.PI * 2;
    view.toPitch = 0;
    document.documentElement.classList.remove('viewing');
  };
  $('close').onclick = () => viewer.close();
  const zoom = f => view.toZoom = clamp(view.toZoom * f, .7, 2.6);
  $('zoomIn').onclick = () => zoom(1.3);
  $('zoomOut').onclick = () => zoom(1 / 1.3);
  $('flip').onclick = () => view.toYaw += Math.PI;
  viewer.onkeydown = e => {
    const turn = { ArrowLeft: [-.25, 0], ArrowRight: [.25, 0], ArrowUp: [0, -.15], ArrowDown: [0, .15] }[e.key];
    if (!turn) return;
    view.toYaw += turn[0];
    view.toPitch = clamp(view.toPitch + turn[1], -.9, .9);
    e.preventDefault();
  };
  const fingers = new Map();
  const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  $('drag').onpointerdown = e => {
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    e.target.setPointerCapture(e.pointerId);
  };
  $('drag').onpointermove = e => {
    const last = fingers.get(e.pointerId);
    if (!last) return;
    const before = fingers.size === 2 ? spread() : 0;
    const dx = e.clientX - last.x, dy = e.clientY - last.y;
    last.x = e.clientX;
    last.y = e.clientY;
    if (before) return zoom(spread() / before);
    view.toYaw += dx * .008;
    view.toPitch = clamp(view.toPitch + dy * .006, -.9, .9);
  };
  $('drag').onpointerup = $('drag').onpointercancel = e => fingers.delete(e.pointerId);
  $('drag').addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.08 : 1 / 1.08); }, { passive: false });
  $('works').addEventListener('click', e => {
    const b = e.target.closest('[data-open]');
    if (b) return openWork(+b.dataset.open);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera);
    let hit = ray.intersectObjects(bays.map(b => b.group))[0]?.object;
    while (hit && hit.userData.index === undefined) hit = hit.parent;
    if (hit) openWork(hit.userData.index);
  });

  const cam = { ...poses[0] };
  const look = { x: 0, y: 0 };
  const dummy = new THREE.Object3D();
  const intro = calm ? -10 : performance.now() / 1000;
  let last = performance.now(), atEnd = false, currentRail = -2;

  function setRail(n) {
    if (n === currentRail) return;
    currentRail = n;
    $('rail').classList.toggle('on', n >= 0);
    railButtons.forEach((el, k) => k === n ? el.setAttribute('aria-current', 'true') : el.removeAttribute('aria-current'));
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, .05);
    last = now;
    const inGallery = top($('about')) > 0;
    const inContact = top($('contact')) < innerHeight;
    document.querySelector('nav').classList.toggle('solid', top($('about')) < 60 && top($('contact')) > 0);
    if (!inGallery) setRail(-1);
    if (!inGallery && !inContact) return;
    const ease = k => calm ? 1 : 1 - Math.exp(-dt * k);
    const t = now / 1000;

    const s = progress();
    const i = Math.min(Math.floor(s), poses.length - 1);
    const f = calm ? Math.round(s - i) : smooth(s - i);
    const a = poses[i], b = poses[Math.min(i + 1, poses.length - 1)];
    const arc = Math.sin(f * Math.PI);
    const goal = inContact ? endPose : { x: mix(a.x, b.x, f), y: mix(a.y, b.y, f), z: mix(a.z, b.z, f) + arc * 1.4, focus: mix(a.focus, b.focus, f) };
    const jump = inContact !== atEnd;
    atEnd = inContact;
    for (const k in goal) cam[k] = jump ? goal[k] : mix(cam[k], goal[k], ease(7));

    const active = Math.round(s) - 1;
    const rail = inGallery && active >= 0 && top($('about')) > innerHeight * .6 ? active : -1;
    setRail(rail);

    view.t = mix(view.t, view.open ? 1 : 0, ease(5));
    if (!view.open && view.t < .001) view.t = 0;
    const v = view.t;

    const idle = now - pointer.used > 4000 || !pointer.used;
    const px = idle && !calm ? Math.sin(t * .5) * .7 : pointer.x;
    const py = idle && !calm ? Math.cos(t * .7) * .4 : pointer.y;
    look.x = mix(look.x, calm ? 0 : px, ease(3));
    look.y = mix(look.y, calm ? 0 : py, ease(3));

    const away = 1 - v;
    camera.position.set(cam.x + look.x * .55 * away, cam.y + look.y * .25 * away, cam.z);
    camera.rotation.set(-look.y * .02 * away, look.x * .045 * away + (inContact ? 0 : arc * .1), 0);

    key.position.set(cam.focus - 3.2, 6.5, 7.5);
    key.target.position.set(cam.focus, .1, 0);

    const lightZ = v > .01 ? cam.z - 2.6 : 2.1;
    const reach = (camera.position.z - lightZ) * HALF;
    torch.position.set(camera.position.x + look.x * reach * camera.aspect, camera.position.y + look.y * reach, lightZ);
    torch.intensity = mix(5, 4, v);

    letters.forEach((m, n) => {
      const k = clamp(t - intro - .15 - n * .16, 0, 1.1) / 1.1;
      m.scale.z = Math.max(.03, 1 - Math.pow(1 - k, 4));
    });
    const drop = clamp(t - intro - 1, 0, 1.2) / 1.2;
    const land = 1 - Math.pow(1 - drop, 3);
    spark.scale.setScalar(Math.max(.001, land) * (1 + (calm ? 0 : Math.sin(t * 2.2) * .05)));
    spark.rotation.y = (1 - land) * 9 + (calm ? 0 : Math.sin(t * .9) * .55);
    logo.rotation.y = look.x * .16;
    logo.rotation.x = -look.y * .09;

    if (inContact || s < 1.2) {
      const sweep = (t * 5) % 34 - 14;
      spots.forEach(([x, y, size], n) => {
        const near = Math.hypot(x - torch.position.x, y - torch.position.y) < 1.5;
        const wave = Math.abs(x + y * .5 - sweep) < .9;
        if (!calm && (near || wave) && spin[n] <= 0) spin[n] = 1;
        spin[n] = Math.max(0, spin[n] - dt * .7);
        const turn = smooth(spin[n]);
        dummy.position.set(x, y, .03 + Math.sin(turn * Math.PI) * .25);
        dummy.rotation.set(0, turn * Math.PI * 2, 0);
        dummy.scale.setScalar(x < 3 && !inContact ? Math.max(.001, size * clamp(1.3 - s * 1.5, 0, 1)) : size);
        dummy.updateMatrix();
        stars.setMatrixAt(n, dummy.matrix);
      });
      stars.instanceMatrix.needsUpdate = true;
    }
    hanging.forEach((m, n) => {
      m.rotation.y = calm ? .5 : t * (.35 + n % 3 * .12) + n;
      m.parent.rotation.z = calm ? 0 : Math.sin(t * .8 + n) * .015;
      m.parent.visible = v < .5;
    });

    seats.forEach(m => m.visible = v < .3);

    if (view.index >= 0) {
      const bay = bays[view.index];
      view.yaw = mix(view.yaw, view.toYaw, ease(8));
      view.pitch = mix(view.pitch, view.toPitch, ease(8));
      view.zoom = mix(view.zoom, view.toZoom, ease(8));
      const need = Math.max(bay.h / (.62 * 2 * HALF), bay.w / (.76 * 2 * HALF * camera.aspect)) / view.zoom;
      bay.group.position.set(mix(bay.x, camera.position.x, v), mix(bay.y, camera.position.y, v), mix(.32, Math.max(cam.z - need, 2), v));
      if (cam.z - need < 2) bay.group.scale.setScalar(mix(1, (cam.z - 2) / need, v));
      else bay.group.scale.setScalar(1);
      bay.group.rotation.set(view.pitch, view.yaw, 0);
      veil.visible = v > .01;
      veil.material.opacity = v * .82;
      veil.position.set(camera.position.x, camera.position.y, Math.max(1, bay.group.position.z - 3));
      if (v === 0) view.index = -1;
    }

    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
}
