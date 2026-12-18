import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// CINEMATIC CLASSIC CHRISTMAS — high-detail Three.js scene
const canvas = document.getElementById('tree3d');
const popup = document.getElementById('wishPopup');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x06101d);
scene.fog = new THREE.FogExp2(0x07182a, 0.022);

const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
const target = new THREE.Vector3(0, 3.05, 0);
let userOrbit = 0, dragging = false, moved = false, lastX = 0, startX = 0, startY = 0;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.32;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

scene.add(new THREE.HemisphereLight(0xdceeff, 0x18351f, 1.75));
const moon = new THREE.DirectionalLight(0xb8d8ff, 2.1);
moon.position.set(-7, 11, -5); scene.add(moon);
const key = new THREE.DirectionalLight(0xffe3ad, 3.3);
key.position.set(-5, 10, 8); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -9; key.shadow.camera.right = 9;
key.shadow.camera.top = 10; key.shadow.camera.bottom = -4;
key.shadow.bias = -0.00025; scene.add(key);
const warmFill = new THREE.PointLight(0xffb94f, 65, 22); warmFill.position.set(-5, 3.5, 5); scene.add(warmFill);
const coolFill = new THREE.PointLight(0x4a9dff, 48, 22); coolFill.position.set(5, 5, -4); scene.add(coolFill);

const tree = new THREE.Group(); scene.add(tree); tree.position.y = -0.1;
const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5b321b, roughness: 0.92 });
const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.25, .43, 1.7, 20), trunkMat);
trunk.position.y = .83; trunk.castShadow = true; trunk.receiveShadow = true; tree.add(trunk);

const pineMats = [
  new THREE.MeshStandardMaterial({ color: 0x073f25, roughness: .86 }),
  new THREE.MeshStandardMaterial({ color: 0x0a552d, roughness: .82 }),
  new THREE.MeshStandardMaterial({ color: 0x0d6535, roughness: .8 }),
  new THREE.MeshStandardMaterial({ color: 0x174d2d, roughness: .9 })
];
const branchMat = new THREE.MeshStandardMaterial({ color: 0x49351e, roughness: .95 });
const gold = new THREE.MeshStandardMaterial({ color: 0xffc94f, metalness: .78, roughness: .2, emissive: 0x6d3900, emissiveIntensity: .3 });
const red = new THREE.MeshPhysicalMaterial({ color: 0xb90e2b, metalness: .42, roughness: .16, clearcoat: 1, clearcoatRoughness: .08 });
const blue = new THREE.MeshPhysicalMaterial({ color: 0x145c9c, metalness: .55, roughness: .14, clearcoat: 1 });
const silver = new THREE.MeshPhysicalMaterial({ color: 0xdcecff, metalness: .86, roughness: .13, clearcoat: 1 });
const greenOrn = new THREE.MeshPhysicalMaterial({ color: 0x167444, metalness: .45, roughness: .18, clearcoat: 1 });

function addMesh(geo, mat, parent = tree, shadow = true) {
  const m = new THREE.Mesh(geo, mat);
  if (shadow) { m.castShadow = true; m.receiveShadow = true; }
  parent.add(m); return m;
}
function cylinderBetween(a, b, r1, r2, material) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const m = addMesh(new THREE.CylinderGeometry(r2, r1, dir.length(), 7), material);
  m.position.copy(a).add(b).multiplyScalar(.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return m;
}

// Dense natural pine silhouette: overlapping dark inner tiers + thousands of instanced needles.
const tiers = [
  { y: .95, h: 2.8, r: 2.35 }, { y: 1.75, h: 2.65, r: 2.02 },
  { y: 2.55, h: 2.45, r: 1.7 }, { y: 3.32, h: 2.25, r: 1.37 },
  { y: 4.05, h: 2.0, r: 1.04 }, { y: 4.72, h: 1.7, r: .73 }
];
tiers.forEach((t, i) => {
  const core = addMesh(new THREE.ConeGeometry(t.r, t.h, 48, 5), pineMats[i % 2], tree, false);
  core.position.y = t.y + t.h * .5 - .2;
});

// Boughs and individual needle geometry are batched with InstancedMesh for performance.
const needleGeo = new THREE.ConeGeometry(.034, .34, 5, 1);
const needleBatches = pineMats.map(mat => {
  const inst = new THREE.InstancedMesh(needleGeo, mat, 9000);
  inst.castShadow = true; inst.receiveShadow = true; tree.add(inst); return inst;
});
const dummy = new THREE.Object3D();
let needleCounts = [0, 0, 0, 0];
const branchLevels = 13;
for (let level = 0; level < branchLevels; level++) {
  const y = 1.05 + level * .405;
  const radius = 2.28 * (1 - level / 15.1);
  const arms = Math.max(7, 13 - Math.floor(level * .35));
  for (let arm = 0; arm < arms; arm++) {
    const angle = arm / arms * Math.PI * 2 + level * .37;
    const radial = new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle));
    const start = new THREE.Vector3(radial.x * .13, y, radial.z * .13);
    const end = new THREE.Vector3(radial.x * radius, y - .28, radial.z * radius);
    cylinderBetween(start, end, .075 * (1 - level / 18), .012, branchMat);
    for (let n = 0; n < 27; n++) {
      const f = .12 + n / 27 * .88;
      const base = start.clone().lerp(end, f);
      for (let k = 0; k < 5; k++) {
        const tangent = (Math.random() - .5) * .25;
        const out = .18 + Math.random() * .22;
        const pos = base.clone().add(new THREE.Vector3(radial.x * out, -.04 - Math.random() * .18, radial.z * out));
        pos.x += Math.cos(angle) * tangent; pos.z += Math.sin(angle) * tangent;
        const direction = new THREE.Vector3(radial.x * (.45 + Math.random() * .4), -.72 - Math.random() * .35, radial.z * (.45 + Math.random() * .4));
        const idx = Math.random() < .14 ? 3 : Math.floor(Math.random() * 3);
        const batch = needleBatches[idx];
        if (needleCounts[idx] >= batch.count) continue;
        dummy.position.copy(pos);
        dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
        const s = .72 + Math.random() * .62;
        dummy.scale.set(s, s, s); dummy.updateMatrix();
        batch.setMatrixAt(needleCounts[idx]++, dummy.matrix);
      }
    }
  }
}
needleBatches.forEach((b, i) => { b.count = needleCounts[i]; b.instanceMatrix.needsUpdate = true; });

// Snow-covered circular pedestal and polished trim.
const snowMat = new THREE.MeshPhysicalMaterial({ color: 0xe5f5ff, roughness: .32, metalness: .08, clearcoat: .55 });
const pedestal = addMesh(new THREE.CylinderGeometry(2.25, 2.42, .22, 96), snowMat);
pedestal.position.y = .04;
const trim = addMesh(new THREE.TorusGeometry(2.12, .045, 12, 120), gold, tree, false);
trim.rotation.x = Math.PI / 2; trim.position.y = .17;

// Traditional red-gold baubles, caps and fine hanging threads.
const ornamentMats = [red, gold, blue, silver, greenOrn];
const ornamentTargets = [];
const rows = [
  { y: 1.25, r: 1.93, n: 12 }, { y: 1.92, r: 1.72, n: 11 },
  { y: 2.62, r: 1.48, n: 10 }, { y: 3.28, r: 1.24, n: 9 },
  { y: 3.92, r: 1.0, n: 8 }, { y: 4.52, r: .77, n: 7 }, { y: 5.08, r: .52, n: 5 }
];
rows.forEach((row, ri) => {
  for (let i = 0; i < row.n; i++) {
    const a = i / row.n * Math.PI * 2 + ri * .31;
    const x = Math.sin(a) * row.r, z = Math.cos(a) * row.r;
    const radius = .105 + (i % 3) * .018;
    const ball = addMesh(new THREE.SphereGeometry(radius, 24, 18), ornamentMats[(i + ri) % ornamentMats.length], tree, false);
    ball.position.set(x, row.y, z); ornamentTargets.push(ball);
    const cap = addMesh(new THREE.CylinderGeometry(.035, .045, .055, 12), gold, tree, false);
    cap.position.set(x, row.y + radius, z);
    const thread = addMesh(new THREE.CylinderGeometry(.006, .006, .12, 6), gold, tree, false);
    thread.position.set(x, row.y + radius + .075, z);
  }
});

// Star topper with warm glow.
const starShape = new THREE.Shape();
for (let i = 0; i < 10; i++) {
  const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 === 0 ? .55 : .245;
  const x = Math.cos(a) * r, y = Math.sin(a) * r;
  if (!i) starShape.moveTo(x, y); else starShape.lineTo(x, y);
}
starShape.closePath();
const star = addMesh(new THREE.ExtrudeGeometry(starShape, { depth: .12, bevelEnabled: true, bevelSegments: 4, steps: 1, bevelSize: .055, bevelThickness: .055 }), gold, tree, false);
star.position.set(0, 5.82, .02);
const starLight = new THREE.PointLight(0xffd36b, 32, 7); starLight.position.set(0, 6.05, .7); tree.add(starLight);

// Three elegant spiral garlands.
for (let j = 0; j < 3; j++) {
  const pts = [], turns = 2.05;
  for (let i = 0; i <= 260; i++) {
    const t = i / 260, a = t * Math.PI * 2 * turns + j * 2.05;
    const r = 2.12 * (1 - t) + .13;
    pts.push(new THREE.Vector3(Math.sin(a) * r, 1.12 + t * 4.48, Math.cos(a) * r));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const tube = addMesh(new THREE.TubeGeometry(curve, 420, j === 1 ? .027 : .018, 8, false), j === 1 ? gold : silver, tree, false);
  tube.material.emissive = new THREE.Color(j === 1 ? 0x704000 : 0x263e62);
  tube.material.emissiveIntensity = .28;
}

// Multicolour warm fairy lights, animated independently.
const bulbs = [];
const bulbGeo = new THREE.SphereGeometry(.047, 12, 10);
const bulbColors = [0xffd36a, 0xfff0c2, 0xff5268, 0x70cfff];
const bulbMats = bulbColors.map(c => new THREE.MeshBasicMaterial({ color: c }));
for (let i = 0; i < 220; i++) {
  const t = i / 220, a = t * Math.PI * 2 * 6.4, y = 1.08 + t * 4.52;
  const r = 2.15 * (1 - t) + .12;
  const bulb = new THREE.Mesh(bulbGeo, bulbMats[i % bulbMats.length]);
  bulb.position.set(Math.sin(a) * r, y, Math.cos(a) * r); tree.add(bulb); bulbs.push(bulb);
}

// Gift boxes beneath the tree.
function makeGift(x, z, color, scale = 1) {
  const group = new THREE.Group(); tree.add(group); group.position.set(x, .2, z); group.scale.setScalar(scale);
  const boxMat = new THREE.MeshPhysicalMaterial({ color, roughness: .25, metalness: .2, clearcoat: .8 });
  addMesh(new THREE.BoxGeometry(.72, .58, .62), boxMat, group);
  addMesh(new THREE.BoxGeometry(.105, .61, .64), gold, group, false);
  addMesh(new THREE.BoxGeometry(.74, .105, .64), gold, group, false);
  const bowA = addMesh(new THREE.TorusGeometry(.15, .04, 10, 24, Math.PI * 1.7), gold, group, false);
  bowA.position.y = .36; bowA.rotation.z = .72;
  const bowB = bowA.clone(); bowB.rotation.z = -.72; group.add(bowB);
}
makeGift(-1.48, .72, 0xb51232, 1.08); makeGift(1.4, .75, 0x174f9d, 1.12); makeGift(.02, 1.55, 0x17643b, .8);

// Deep winter sky with distant stars and cinematic snowfall.
const starPositions = new Float32Array(900 * 3);
for (let i = 0; i < 900; i++) {
  const radius = 18 + Math.random() * 24, a = Math.random() * Math.PI * 2;
  starPositions[i * 3] = Math.cos(a) * radius;
  starPositions[i * 3 + 1] = Math.random() * 20 - 2;
  starPositions[i * 3 + 2] = Math.sin(a) * radius - 7;
}
const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xbddcff, size: .035, transparent: true, opacity: .72, sizeAttenuation: true })));
const snowCount = 1800, snowPositions = new Float32Array(snowCount * 3), snowSpeeds = new Float32Array(snowCount);
for (let i = 0; i < snowCount; i++) {
  snowPositions[i * 3] = (Math.random() - .5) * 22;
  snowPositions[i * 3 + 1] = Math.random() * 13;
  snowPositions[i * 3 + 2] = (Math.random() - .5) * 16;
  snowSpeeds[i] = .006 + Math.random() * .014;
}
const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xeaf7ff, size: .055, transparent: true, opacity: .82, depthWrite: false })); scene.add(snow);

// User photo-wishes are retained as clickable ornaments, loaded from the existing Netlify function.
const photoMeshes = [], textureLoader = new THREE.TextureLoader(); textureLoader.setCrossOrigin('anonymous');
const wishMap = new Map();
function showPopup(w) {
  const photo = document.getElementById('popupPhoto');
  photo.src = w.image_url || '';
  document.getElementById('popupName').textContent = w.name || 'Қонақ';
  document.getElementById('popupWish').textContent = w.wish || '';
  popup.hidden = false; clearTimeout(window.__wishPopupTimer);
  window.__wishPopupTimer = setTimeout(() => popup.hidden = true, 8500);
}
function addPhoto(w, index) {
  const row = index % 6, y = 1.48 + row * .67;
  const radius = Math.max(.42, 1.88 - row * .27);
  const angle = ((Math.floor(index / 6) % 9) - 4) * .34;
  const x = Math.sin(angle) * radius, z = Math.cos(angle) * radius + .24;
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .22, metalness: .08, clearcoat: 1 });
  const sphere = addMesh(new THREE.SphereGeometry(.19, 32, 24), mat, tree, false);
  sphere.position.set(x, y, z); sphere.userData.wish = w; photoMeshes.push(sphere);
  const frame = addMesh(new THREE.TorusGeometry(.205, .018, 8, 36), gold, tree, false);
  frame.position.copy(sphere.position);
  if (w.image_url) textureLoader.load(w.image_url, tex => { tex.colorSpace = THREE.SRGBColorSpace; mat.map = tex; mat.needsUpdate = true; }, undefined, () => {});
}
async function loadWishes() {
  try {
    const response = await fetch('/.netlify/functions/approved-wishes', { cache: 'no-store' });
    if (!response.ok) return;
    const data = await response.json();
    (data.wishes || []).forEach(w => { if (!wishMap.has(w.id)) { wishMap.set(w.id, w); addPhoto(w, wishMap.size - 1); } });
  } catch (err) { console.warn('Тілектерді жүктеу қатесі', err); }
}
loadWishes(); setInterval(loadWishes, 5000);

const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();
canvas.addEventListener('pointerdown', e => { dragging = true; moved = false; lastX = e.clientX; startX = e.clientX; startY = e.clientY; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => {
  if (!dragging) return;
  const dx = e.clientX - lastX;
  if (Math.abs(e.clientX - startX) + Math.abs(e.clientY - startY) > 7) moved = true;
  userOrbit += dx * .006; lastX = e.clientX;
});
canvas.addEventListener('pointerup', e => {
  dragging = false; if (moved) return;
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(photoMeshes, false);
  if (hits.length && hits[0].object.userData.wish) showPopup(hits[0].object.userData.wish);
});
canvas.addEventListener('pointercancel', () => dragging = false);

function resize() {
  const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize); resize();

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();
  // Slow cinematic orbit with a gentle dolly; manual drag adds a persistent orbit offset.
  const angle = t * .105 + userOrbit;
  const radius = 13.6 + Math.sin(t * .19) * .48;
  camera.position.set(Math.sin(angle) * radius, 4.15 + Math.sin(t * .22) * .3, Math.cos(angle) * radius);
  camera.lookAt(target);
  star.rotation.y = Math.sin(t * .7) * .14;
  star.rotation.z = Math.sin(t * .48) * .035;
  starLight.intensity = 27 + Math.sin(t * 2.2) * 7;
  bulbs.forEach((b, i) => { const pulse = .72 + (Math.sin(t * 2.8 + i * .73) + 1) * .23; b.scale.setScalar(pulse); });
  const p = snow.geometry.attributes.position;
  for (let i = 0; i < snowCount; i++) {
    p.array[i * 3 + 1] -= snowSpeeds[i];
    p.array[i * 3] += Math.sin(t * .35 + i) * .0015;
    if (p.array[i * 3 + 1] < -1) { p.array[i * 3 + 1] = 13; p.array[i * 3] = (Math.random() - .5) * 22; }
  }
  p.needsUpdate = true;
  renderer.render(scene, camera);
}
animate();
