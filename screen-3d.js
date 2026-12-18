import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const canvas = document.getElementById('tree3d');
const popup = document.getElementById('wishPopup');
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x07172f, 13, 34);

const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
camera.position.set(0, 4.1, 12.8);
camera.lookAt(0, 2.35, 0);

const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

scene.add(new THREE.HemisphereLight(0xcceaff, 0x17351c, 2.0));
const keyLight = new THREE.DirectionalLight(0xfff0ce, 3.2);
keyLight.position.set(-5, 9, 8); keyLight.castShadow = true; scene.add(keyLight);
const blueLight = new THREE.PointLight(0x3c9dff, 38, 18); blueLight.position.set(5,4,3); scene.add(blueLight);
const warmLight = new THREE.PointLight(0xffb94f, 32, 16); warmLight.position.set(-4,2,2); scene.add(warmLight);

const tree = new THREE.Group();
scene.add(tree);
tree.scale.setScalar(1.16);
tree.position.y = -0.12;

const greenMats = [
  new THREE.MeshStandardMaterial({color:0x087a3b,roughness:.78,metalness:.02}),
  new THREE.MeshStandardMaterial({color:0x0b9148,roughness:.72,metalness:.02}),
  new THREE.MeshStandardMaterial({color:0x05652f,roughness:.8,metalness:.01})
];
const darkGreen = new THREE.MeshStandardMaterial({color:0x064b2b,roughness:.9});
const gold = new THREE.MeshStandardMaterial({color:0xffc847,metalness:.72,roughness:.23,emissive:0x5b3000,emissiveIntensity:.22});
const red = new THREE.MeshStandardMaterial({color:0xe32645,metalness:.42,roughness:.24});
const blue = new THREE.MeshStandardMaterial({color:0x32bfff,metalness:.55,roughness:.2});
const silver = new THREE.MeshStandardMaterial({color:0xe7f5ff,metalness:.78,roughness:.18});

function mesh(geo,mat,parent=tree){const m=new THREE.Mesh(geo,mat);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}

// Warm wooden trunk
const trunk=mesh(new THREE.CylinderGeometry(.34,.48,1.55,24),new THREE.MeshStandardMaterial({color:0x70401f,roughness:.8}));
trunk.position.y=.75;

// Broad layered, rounded cartoon foliage
const tiers=[
 {y:1.0,h:2.65,r:2.15,mat:0},
 {y:2.0,h:2.55,r:1.82,mat:1},
 {y:3.0,h:2.35,r:1.48,mat:0},
 {y:3.9,h:2.1,r:1.12,mat:1},
 {y:4.65,h:1.75,r:.78,mat:0}
];
tiers.forEach((t,idx)=>{
  const cone=mesh(new THREE.ConeGeometry(t.r,t.h,64,5),greenMats[t.mat]);
  cone.position.y=t.y+t.h/2-.28;
  // Rounded overlapping branch puffs around each tier
  const ringCount=idx===0?18:idx===1?16:idx===2?14:12;
  for(let i=0;i<ringCount;i++){
    const a=(i/ringCount)*Math.PI*2;
    const yy=t.y + (i%3)*.12;
    const radius=t.r*(.78-(i%3)*.06);
    const puff=mesh(new THREE.SphereGeometry(.31-(idx*.025),16,12),greenMats[(i+idx)%3]);
    puff.scale.set(1.25,.62,.88);
    puff.position.set(Math.cos(a)*radius,yy,Math.sin(a)*radius);
  }
  // Small bright branch tips for a playful 3D cartoon silhouette
  for(let i=0;i<ringCount;i++){
    const a=(i/ringCount)*Math.PI*2;
    const yy=t.y + .18 + (i%2)*.22;
    const radius=t.r*.83;
    const tip=mesh(new THREE.SphereGeometry(.17,12,10),greenMats[(idx+1)%3]);
    tip.scale.set(1.25,.72,.9);
    tip.position.set(Math.cos(a)*radius,yy,Math.sin(a)*radius);
  }
});

// Ground snow platform
const snowMat=new THREE.MeshStandardMaterial({color:0xdaf3ff,roughness:.48,metalness:.08});
const base=mesh(new THREE.CylinderGeometry(2.05,2.25,.18,64),snowMat);
base.position.y=.05;
const baseRing=mesh(new THREE.TorusGeometry(1.9,.055,12,80),gold);
baseRing.rotation.x=Math.PI/2;baseRing.position.y=.16;

// Tree-top golden star
const starShape=new THREE.Shape();
for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5;const r=i%2===0?.58:.25;const x=Math.cos(a)*r,y=Math.sin(a)*r;if(i===0)starShape.moveTo(x,y);else starShape.lineTo(x,y);}
starShape.closePath();
const star=mesh(new THREE.ExtrudeGeometry(starShape,{depth:.13,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.06,bevelThickness:.06}),gold);
star.position.set(0,5.9,.05);
const starGlow=new THREE.PointLight(0xffd66b,22,5);starGlow.position.set(0,6.15,.7);tree.add(starGlow);

// Decorative baubles positioned on the front surface
const baubleMats=[red,gold,blue,silver];
const baubles=[];
const rows=[
 {y:1.25,r:1.72,n:9},{y:2.0,r:1.48,n:8},{y:2.75,r:1.22,n:7},
 {y:3.45,r:.98,n:6},{y:4.15,r:.73,n:5},{y:4.85,r:.48,n:4}
];
rows.forEach((row,ri)=>{for(let i=0;i<row.n;i++){
  const a=(i/row.n)*Math.PI*2 + (ri%2)*.22;
  const x=Math.sin(a)*row.r, z=Math.cos(a)*row.r;
  const b=mesh(new THREE.SphereGeometry(.13+(i%3)*.018,24,18),baubleMats[(i+ri)%4]);
  b.position.set(x,row.y,z+.08); b.userData.bauble=true; baubles.push(b);
  const cap=mesh(new THREE.CylinderGeometry(.055,.055,.07,12),gold);
  cap.position.set(x,row.y+.14,z+.08);
}});

// Spiral garland
for(let j=0;j<3;j++){
 const pts=[];const turns=1.45;const y0=1.15+j*.05;const y1=5.55-j*.1;
 for(let i=0;i<=180;i++){const t=i/180;const a=t*Math.PI*2*turns;const r=1.88*(1-t)+.18;pts.push(new THREE.Vector3(Math.sin(a)*r,y0+(y1-y0)*t,Math.cos(a)*r));}
 const curve=new THREE.CatmullRomCurve3(pts);
 const line=mesh(new THREE.TubeGeometry(curve,240,.025,8,false),j===1?gold:silver);
 line.material.emissive=new THREE.Color(j===1?0x8a4c00:0x254b70);
 line.material.emissiveIntensity=.4;
}

// Twinkling fairy lights
const lightGroup=new THREE.Group();tree.add(lightGroup);
const bulbGeo=new THREE.SphereGeometry(.055,12,10);
const bulbMats=[0xffd35a,0x8eeaff,0xff7895,0xffffff].map(c=>new THREE.MeshBasicMaterial({color:c}));
const bulbs=[];
for(let i=0;i<85;i++){
 const t=i/85, a=t*Math.PI*2*4.2, y=1.05+t*4.55, r=1.95*(1-t)+.12;
 const bulb=new THREE.Mesh(bulbGeo,bulbMats[i%4]);
 bulb.position.set(Math.sin(a)*r,y,Math.cos(a)*r);
 lightGroup.add(bulb);bulbs.push(bulb);
}

// Snow particles around the tree
const snowGeo=new THREE.BufferGeometry();const snowCount=650;const positions=new Float32Array(snowCount*3);
for(let i=0;i<snowCount;i++){positions[i*3]=(Math.random()-.5)*15;positions[i*3+1]=Math.random()*9;positions[i*3+2]=(Math.random()-.5)*8;}
snowGeo.setAttribute('position',new THREE.BufferAttribute(positions,3));
const snow=new THREE.Points(snowGeo,new THREE.PointsMaterial({color:0xdff6ff,size:.045,transparent:true,opacity:.8}));
scene.add(snow);

// Gift boxes
function gift(x,z,color,scale=1){
 const g=new THREE.Group();tree.add(g);g.position.set(x,.18,z);g.scale.setScalar(scale);
 const box=mesh(new THREE.BoxGeometry(.75,.62,.65),new THREE.MeshStandardMaterial({color,roughness:.34,metalness:.12}),g);
 const ribbonMat=gold;
 const r1=mesh(new THREE.BoxGeometry(.12,.66,.68),ribbonMat,g);
 const r2=mesh(new THREE.BoxGeometry(.78,.12,.68),ribbonMat,g);
 const bow1=mesh(new THREE.TorusGeometry(.16,.045,8,20,Math.PI*1.6),gold,g);bow1.position.y=.37;bow1.rotation.z=.7;
 const bow2=bow1.clone();bow2.rotation.z=-.7;g.add(bow2);
}
gift(-1.45,.65,0xd92d4c,1.05);gift(1.35,.72,0x176bd1,1.12);gift(.05,1.45,0x13894a,.78);

// Photo ornaments appear on the front face of the tree
const photoMeshes=[];
const textureLoader=new THREE.TextureLoader();textureLoader.setCrossOrigin('anonymous');
const wishMap=new Map();
function showPopup(w){
 const photo=document.getElementById('popupPhoto');
 photo.src=w.image_url || '';
 document.getElementById('popupName').textContent=w.name || 'Қонақ';
 document.getElementById('popupWish').textContent=w.wish || '';
 popup.hidden=false;clearTimeout(window.__wishPopupTimer);
 window.__wishPopupTimer=setTimeout(()=>popup.hidden=true,8500);
}
function addPhoto(w,index){
 const row=index%5;
 const y=1.55+row*.78;
 const radius=Math.max(.35,1.72-row*.29);
 const angle=((Math.floor(index/5)%7)-3)*.36;
 const x=Math.sin(angle)*radius;
 const z=Math.cos(angle)*radius+.18;
 const mat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.3,metalness:.08});
 const sphere=mesh(new THREE.SphereGeometry(.19,28,22),mat);
 sphere.position.set(x,y,z);sphere.userData.wish=w;
 photoMeshes.push(sphere);
 if(w.image_url){
   textureLoader.load(w.image_url,tex=>{tex.colorSpace=THREE.SRGBColorSpace;mat.map=tex;mat.needsUpdate=true;},undefined,()=>{});
 }
}
async function loadWishes(){
 try{
  const response=await fetch('/.netlify/functions/approved-wishes',{cache:'no-store'});
  if(!response.ok)return;
  const data=await response.json();
  (data.wishes||[]).forEach(w=>{if(!wishMap.has(w.id)){wishMap.set(w.id,w);addPhoto(w,wishMap.size-1);}});
 }catch(err){console.warn('Тілектерді жүктеу қатесі',err);}
}
loadWishes();setInterval(loadWishes,5000);

// Mouse/touch interaction: rotate tree and open a photo wish
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
let dragging=false,lastX=0,startX=0,startY=0,moved=false;
canvas.addEventListener('pointerdown',e=>{dragging=true;moved=false;lastX=e.clientX;startX=e.clientX;startY=e.clientY;canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(!dragging)return;const dx=e.clientX-lastX;if(Math.abs(e.clientX-startX)+Math.abs(e.clientY-startY)>7)moved=true;tree.rotation.y+=dx*.006;lastX=e.clientX;});
canvas.addEventListener('pointerup',e=>{
 dragging=false;if(moved)return;
 const rect=canvas.getBoundingClientRect();pointer.x=((e.clientX-rect.left)/rect.width)*2-1;pointer.y=-((e.clientY-rect.top)/rect.height)*2+1;
 raycaster.setFromCamera(pointer,camera);
 const hits=raycaster.intersectObjects(photoMeshes,false);
 if(hits.length&&hits[0].object.userData.wish)showPopup(hits[0].object.userData.wish);
});

function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight;
 renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
}
window.addEventListener('resize',resize);resize();

const clock=new THREE.Clock();
function animate(){
 requestAnimationFrame(animate);
 const t=clock.getElapsedTime();
 if(!dragging)tree.rotation.y=Math.sin(t*.12)*.09;
 star.rotation.y=Math.sin(t*.8)*.16;
 star.rotation.z=Math.sin(t*.55)*.035;
 bulbs.forEach((b,i)=>{const s=.8+Math.sin(t*3+i)*.25;b.scale.setScalar(s);});
 const p=snow.geometry.attributes.position;
 for(let i=0;i<snowCount;i++){p.array[i*3+1]-=.012+(i%4)*.002;if(p.array[i*3+1]<0)p.array[i*3+1]=9;}
 p.needsUpdate=true;
 renderer.render(scene,camera);
}
animate();
