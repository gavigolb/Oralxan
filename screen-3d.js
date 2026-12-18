import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const canvas = document.getElementById('tree3d');
const popup = document.getElementById('wishPopup');
const popupPhoto = document.getElementById('popupPhoto');
const popupName = document.getElementById('popupName');
const popupWish = document.getElementById('popupWish');

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x08251d, 12, 30);
const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
camera.position.set(0, 4.4, 15.8);

const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;

scene.add(new THREE.HemisphereLight(0xc9f4ff, 0x17351e, 2.0));
const keyLight = new THREE.DirectionalLight(0xffe4ad, 3.1);
keyLight.position.set(-5, 10, 8); keyLight.castShadow = true; scene.add(keyLight);
const greenLight = new THREE.PointLight(0x38ff9a, 38, 18);
greenLight.position.set(5, 2, 4); scene.add(greenLight);
const goldLight = new THREE.PointLight(0xffbd55, 32, 15);
goldLight.position.set(-4, 1, 3); scene.add(goldLight);

const tree = new THREE.Group();
scene.add(tree);

// Ағаш діңі
const trunk = new THREE.Mesh(
  new THREE.CylinderGeometry(0.34, 0.48, 1.65, 16),
  new THREE.MeshStandardMaterial({color:0x80502b, roughness:0.88})
);
trunk.position.y = -3.25; trunk.castShadow = true; tree.add(trunk);

// Үш қабатты жұмсақ мультфильм шыршасы
const greens = [0x08743b, 0x0b8846, 0x086b39];
const tiers = [
  {r:1.45,h:2.8,y:-1.75},
  {r:1.95,h:3.1,y:-2.25},
  {r:2.48,h:3.35,y:-2.75}
];
tiers.forEach((t,i)=>{
  const mesh = new THREE.Mesh(
    new THREE.ConeGeometry(t.r,t.h,48,12),
    new THREE.MeshStandardMaterial({color:greens[i], roughness:0.78, metalness:0.02, flatShading:false})
  );
  mesh.position.y=t.y; mesh.castShadow=true; mesh.receiveShadow=true; tree.add(mesh);
});

// Бұтақ ұштарына ұқсас үлпілдек жасыл бүртіктер
const needleGeo = new THREE.SphereGeometry(0.12, 7, 6);
const needleMat = new THREE.MeshStandardMaterial({color:0x15934d, roughness:0.9});
const needles = new THREE.InstancedMesh(needleGeo, needleMat, 520);
const dummy = new THREE.Object3D();
let n=0;
for(let j=0;j<520;j++){
  const y=-3.35+Math.random()*5.7;
  const normalized=(y+3.35)/5.7;
  const maxR=2.35*(1-normalized)+0.12;
  const angle=Math.random()*Math.PI*2;
  const radius=maxR*(0.78+Math.random()*0.27);
  dummy.position.set(Math.cos(angle)*radius,y,Math.sin(angle)*radius);
  const s=0.55+Math.random()*0.75;
  dummy.scale.set(s,0.65+s*0.25,s);
  dummy.rotation.set(Math.random(),Math.random()*Math.PI,Math.random());
  dummy.updateMatrix(); needles.setMatrixAt(n++,dummy.matrix);
}
tree.add(needles);

// Жарық гирляндалары
const garlandMat = new THREE.MeshStandardMaterial({color:0xffd66e, emissive:0xffa51e, emissiveIntensity:1.1, metalness:0.45, roughness:0.3});
for(let row=0;row<4;row++){
  const pts=[];
  const yTop=1.0-row*1.15;
  for(let i=0;i<=100;i++){
    const a=i/100*Math.PI*2;
    const y=yTop-0.42*Math.sin(i/100*Math.PI*2+row*0.7);
    const r=(1.1+row*0.43)*(0.9+0.1*Math.cos(i/100*Math.PI*2));
    pts.push(new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r));
  }
  const curve=new THREE.CatmullRomCurve3(pts);
  tree.add(new THREE.Mesh(new THREE.TubeGeometry(curve,120,0.025,6,false),garlandMat));
  for(let i=0;i<22;i++){
    const a=i/22*Math.PI*2;
    const r=1.1+row*0.43;
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.075,10,8),
      new THREE.MeshStandardMaterial({color:[0xffdf72,0xff5268,0x65dfff,0xffffff][(i+row)%4],emissive:[0xffb52e,0x9d1020,0x087da0,0xaaaaaa][(i+row)%4],emissiveIntensity:1.4}));
    bulb.position.set(Math.cos(a)*r,yTop-0.42*Math.sin(a+row*0.7),Math.sin(a)*r);
    tree.add(bulb);
  }
}

// Үстіндегі алтын жұлдыз
const starShape=new THREE.Shape();
for(let i=0;i<10;i++){
  const a=Math.PI/2+i*Math.PI/5;
  const r=i%2===0?0.62:0.28;
  const x=Math.cos(a)*r, y=Math.sin(a)*r;
  if(i===0) starShape.moveTo(x,y); else starShape.lineTo(x,y);
}
starShape.closePath();
const star=new THREE.Mesh(new THREE.ExtrudeGeometry(starShape,{depth:0.16,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:0.06,bevelThickness:0.06}),
  new THREE.MeshStandardMaterial({color:0xffd65c,emissive:0xffa900,emissiveIntensity:1.25,metalness:0.65,roughness:0.22}));
star.position.set(-0.08,2.65,0); tree.add(star);
const starGlow=new THREE.PointLight(0xffd45c,15,5); starGlow.position.set(0,3,0); tree.add(starGlow);

// Түбіндегі сыйлықтар
for(let i=0;i<3;i++){
  const color=[0xb92e45,0xd6a43d,0x247b91][i];
  const box=new THREE.Mesh(new THREE.BoxGeometry(0.9,0.7,0.8),new THREE.MeshStandardMaterial({color,roughness:0.42,metalness:0.12}));
  const a=i/3*Math.PI*2;
  box.position.set(Math.cos(a)*2.45,-3.55,Math.sin(a)*2.15); box.rotation.y=-a; box.castShadow=true; tree.add(box);
  const ribbon=new THREE.Mesh(new THREE.BoxGeometry(0.13,0.73,0.84),new THREE.MeshStandardMaterial({color:0xffe3a0,metalness:0.55,roughness:0.3}));
  ribbon.position.copy(box.position); ribbon.rotation.y=box.rotation.y; tree.add(ribbon);
}

// Фотосурет шарлары
const ornamentsGroup=new THREE.Group(); tree.add(ornamentsGroup);
const photoMeshes=[];
const fallbackColors=[0xd83b46,0xe8b84b,0x4c9bd1,0xe9e2c8];
function addPhotoOrnament(w,index){
  const loader=new THREE.TextureLoader();
  loader.setCrossOrigin('anonymous');
  loader.load(w.image_url,(texture)=>{
    texture.colorSpace=THREE.SRGBColorSpace;
    const material=new THREE.MeshStandardMaterial({map:texture,roughness:0.27,metalness:0.08});
    const mesh=new THREE.Mesh(new THREE.SphereGeometry(0.38,32,24),material);
    const y=1.0-(index%5)*0.92;
    const level=(index%5);
    const maxR=2.0-level*0.34;
    const angle=index*2.399;
    mesh.position.set(Math.cos(angle)*maxR,y,Math.sin(angle)*maxR);
    mesh.castShadow=true; mesh.userData.wish=w;
    ornamentsGroup.add(mesh); photoMeshes.push(mesh);
    const cap=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.12,0.12,12),new THREE.MeshStandardMaterial({color:0xffd77a,metalness:0.8,roughness:0.22}));
    cap.position.set(mesh.position.x,y+0.39,mesh.position.z); ornamentsGroup.add(cap);
  },undefined,()=>{});
}

const raycaster=new THREE.Raycaster(), pointer=new THREE.Vector2();
let downX=0,downY=0,dragging=false,userRotating=false,lastTouch=0;
canvas.addEventListener('pointerdown',e=>{downX=e.clientX;downY=e.clientY;dragging=true;canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{
  if(!dragging)return;
  const dx=e.clientX-downX; tree.rotation.y+=dx*0.009; downX=e.clientX; userRotating=true; lastTouch=performance.now();
});
canvas.addEventListener('pointerup',e=>{
  dragging=false;
  if(Math.hypot(e.clientX-downX,e.clientY-downY)<8){
    const rect=canvas.getBoundingClientRect();
    pointer.x=((e.clientX-rect.left)/rect.width)*2-1;
    pointer.y=-((e.clientY-rect.top)/rect.height)*2+1;
    raycaster.setFromCamera(pointer,camera);
    const hits=raycaster.intersectObjects(photoMeshes,false);
    if(hits.length) showPopup(hits[0].object.userData.wish);
  }
});
function showPopup(w){
  popupPhoto.src=w.image_url; popupName.textContent=w.name||'Қонақ'; popupWish.textContent=w.wish||'';
  popup.hidden=false; clearTimeout(window.__wishPopupTimer);
  window.__wishPopupTimer=setTimeout(()=>popup.hidden=true,8500);
}
const known=new Set();
async function loadWishes(){
  try{
    const r=await fetch('/.netlify/functions/approved-wishes');
    if(!r.ok)return;
    const data=await r.json();
    (data.wishes||[]).forEach(w=>{
      if(!known.has(w.id)){known.add(w.id);addPhotoOrnament(w,known.size-1);}
    });
  }catch(e){console.warn('Тілектерді жүктеу қатесі',e);}
}
loadWishes(); setInterval(loadWishes,5000);

// Қар бөлшектері
const snowCount=650, snowPositions=new Float32Array(snowCount*3), snowSpeeds=[];
for(let i=0;i<snowCount;i++){
  snowPositions[i*3]=(Math.random()-0.5)*18;
  snowPositions[i*3+1]=Math.random()*13-5;
  snowPositions[i*3+2]=(Math.random()-0.5)*12;
  snowSpeeds.push(0.008+Math.random()*0.022);
}
const snowGeo=new THREE.BufferGeometry();
snowGeo.setAttribute('position',new THREE.BufferAttribute(snowPositions,3));
const snow=new THREE.Points(snowGeo,new THREE.PointsMaterial({color:0xffffff,size:0.055,transparent:true,opacity:0.85}));
scene.add(snow);

function resize(){
  const w=canvas.clientWidth||window.innerWidth,h=canvas.clientHeight||window.innerHeight;
  renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix();
}
window.addEventListener('resize',resize); resize();

function animate(t){
  requestAnimationFrame(animate);
  if(!dragging && performance.now()-lastTouch>2200) tree.rotation.y+=0.0018;
  tree.rotation.x=Math.sin(t*0.00035)*0.018;
  star.rotation.y=Math.sin(t*0.001)*0.22;
  star.scale.setScalar(1+Math.sin(t*0.003)*0.045);
  const p=snow.geometry.attributes.position.array;
  for(let i=0;i<snowCount;i++){
    p[i*3+1]-=snowSpeeds[i];
    p[i*3]+=Math.sin(t*0.0005+i)*0.0015;
    if(p[i*3+1]<-5){p[i*3+1]=8; p[i*3]=(Math.random()-0.5)*18;}
  }
  snow.geometry.attributes.position.needsUpdate=true;
  renderer.render(scene,camera);
}
requestAnimationFrame(animate);
