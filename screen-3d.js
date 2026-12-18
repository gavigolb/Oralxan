import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const $=id=>document.getElementById(id);
const canvas=$('tree3d'),popup=$('wishPopup');
const rnd=(()=>{let s=20261231;return()=>{s=(s*16807)%2147483647;return(s-1)/2147483646}})();
const TAU=Math.PI*2, ADD=THREE.AdditiveBlending;

/* ================= renderer / camera / post ================= */
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
const scene=new THREE.Scene();scene.fog=new THREE.Fog(0x22356a,30,85);
const camera=new THREE.PerspectiveCamera(40,1,.1,200);
const env=new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.04).texture;

const rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4});
const composer=new EffectComposer(renderer,rt);
composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(4,4),.4,.55,.86);
composer.addPass(bloom);composer.addPass(new OutputPass());

/* ================= helpers ================= */
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
const glowTex=canvasTex(128,128,(x,w)=>{const g=x.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,w)});
const raysTex=canvasTex(256,256,(x,w)=>{x.translate(w/2,w/2);for(let i=0;i<8;i++){x.save();x.rotate(i*Math.PI/4);const L=i%2?w*.3:w*.5;const g=x.createLinearGradient(0,0,L,0);g.addColorStop(0,'rgba(255,240,190,.9)');g.addColorStop(1,'rgba(255,210,120,0)');x.fillStyle=g;x.beginPath();x.moveTo(0,-5);x.lineTo(L,0);x.lineTo(0,5);x.fill();x.restore()}});
function sprite(tex,color,scale,op=1){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color,blending:ADD,transparent:true,depthWrite:false,opacity:op,fog:false}));m.scale.setScalar(scale);return m}
const metal=(color,r=.25,ei=1.3,em=0,eI=0)=>new THREE.MeshStandardMaterial({color,metalness:1,roughness:r,envMap:env,envMapIntensity:ei,emissive:em,emissiveIntensity:eI});
const gold=metal(0xffc547,.22,1.5,0x6a3a00,.35), silver=metal(0xe4f0ff,.18,1.4);

/* ================= background: aurora, moon, stars ================= */
const bg=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
 depthTest:false,depthWrite:false,fog:false,uniforms:{uTime:{value:0},uAsp:{value:1.78}},
 vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,1.,1.);}',
 fragmentShader:`varying vec2 vU;uniform float uTime,uAsp;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
 void main(){vec2 u=vU;float y=u.y;
  vec3 c=mix(vec3(.17,.27,.52),vec3(.035,.085,.21),smoothstep(.25,.6,y));c=mix(c,vec3(.01,.022,.07),smoothstep(.55,1.,y));
  for(int k=0;k<3;k++){float fk=float(k);
   float f=fbm(vec2(u.x*uAsp*1.4+uTime*.035+fk*9.,fk*3.));
   float cy=.66+.07*fk+.09*sin(u.x*uAsp*2.2+uTime*.18+fk*2.1)+(f-.5)*.2;
   float band=exp(-pow((y-cy)/(.08+.03*fk),2.));
   float st=.55+.45*n(vec2(u.x*uAsp*55.,uTime*.15+fk*5.));
   float fl=.5+.7*fbm(vec2(u.x*uAsp*4.+uTime*.1,y*3.+fk));
   vec3 ac=mix(vec3(.1,1.,.6),vec3(.5,.3,1.),clamp(fk*.5+(y-.6)*3.,0.,1.));
   c+=ac*band*st*fl*.33;}
  vec2 g=vec2(u.x*uAsp,u.y)*105.;vec2 id=floor(g),fr=fract(g)-.5;float r=h(id);vec2 o=(vec2(h(id+3.1),h(id+7.7))-.5)*.6;
  float s=step(.955,r)*smoothstep(.16,.0,length(fr-o))*(.45+.55*sin(uTime*(1.+r*3.)+r*60.));
  c+=vec3(.85,.93,1.)*s*smoothstep(.32,.62,y)*1.6;
  vec2 mp=(u-vec2(.87,.8))*vec2(uAsp,1.);float md=length(mp);
  c+=vec3(1.,.97,.88)*smoothstep(.028,.025,md)*1.6+vec3(.3,.45,.8)*exp(-md*9.)*.6+vec3(.1,.18,.4)*exp(-md*3.)*.35;
  gl_FragColor=vec4(c,1.);}`}));
bg.renderOrder=-10;bg.frustumCulled=false;scene.add(bg);

/* ================= ground, hills, forest ================= */
const snowMat=new THREE.MeshStandardMaterial({color:0xb4c9e6,roughness:.95,emissive:0x0a1836,emissiveIntensity:.8});
const ground=new THREE.Mesh(new THREE.CircleGeometry(90,64),snowMat);ground.rotation.x=-Math.PI/2;scene.add(ground);
[[-34,-2.2,-38,34,6],[22,-2.6,-42,40,7],[-6,-3,-52,50,8],[52,-2,-30,26,5]].forEach(([x,y,z,sx,sy])=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1,40,20),snowMat);m.position.set(x,y,z);m.scale.set(sx,sy,sx*.5);scene.add(m)});
const forest=new THREE.InstancedMesh(new THREE.ConeGeometry(1,1,7),new THREE.MeshStandardMaterial({color:0x1a4a60,roughness:1}),150);
{const d=new THREE.Object3D();for(let i=0;i<150;i++){const x=(rnd()-.5)*110,z=-26-rnd()*22,h=4+rnd()*7;d.position.set(x,h/2-.4,z);d.scale.set(h*.33,h,h*.33);d.updateMatrix();forest.setMatrixAt(i,d.matrix)}scene.add(forest)}
const pool=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:glowTex,color:0xff9a3c,transparent:true,opacity:.5,blending:ADD,depthWrite:false,fog:false}));
pool.rotation.x=-Math.PI/2;pool.position.y=.03;pool.scale.setScalar(15);scene.add(pool);

/* ================= lights ================= */
scene.add(new THREE.HemisphereLight(0x8fb0f0,0x1a2a48,1.1));
const moon=new THREE.DirectionalLight(0xb4ceff,2.2);moon.position.set(8,12,10);scene.add(moon);
const warm=new THREE.PointLight(0xffa24d,16,0,2);warm.position.set(0,3.6,1.5);scene.add(warm);
const warm2=new THREE.PointLight(0xffc27a,9,0,2);warm2.position.set(0,6.4,2);scene.add(warm2);

/* ================= the tree ================= */
const tree=new THREE.Group();scene.add(tree);
const Y0=.85,H=7.6,R=y=>3.3*Math.pow(Math.max(0,1-(y-Y0)/H),.9)+.12;
const TOP=Y0+H;

const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.3,.5,1.6,16),new THREE.MeshStandardMaterial({color:0x4a2d18,roughness:.9}));trunk.position.y=.7;tree.add(trunk);
const core=new THREE.Mesh(new THREE.ConeGeometry(2.15,H+.4,28,1,true),new THREE.MeshStandardMaterial({color:0x07311d,roughness:1,side:THREE.DoubleSide}));core.position.y=Y0+(H+.4)/2-.1;tree.add(core);

const frondTex=canvasTex(512,256,(x)=>{let s=11;const r=()=>{s=(s*16807)%2147483647;return(s-1)/2147483646};
 x.translate(0,128);x.lineCap='round';x.strokeStyle='#3b2514';x.lineWidth=5;x.beginPath();x.moveTo(0,0);x.lineTo(505,0);x.stroke();
 for(let px=12;px<498;px+=2.5){const t=px/500,len=118*(1-t*.8)*(.8+r()*.4);
  for(const sd of[-1,1]){const a=sd*(.95-.45*t+(r()-.5)*.25),ex=px+Math.cos(a)*len*.62,ey=Math.sin(a)*len,hue=126+r()*24,l=13+t*8+r()*13;
   x.strokeStyle=`hsl(${hue},60%,${l}%)`;x.lineWidth=2.2+r()*.9;x.beginPath();x.moveTo(px,0);x.quadraticCurveTo(px+Math.cos(a)*len*.3,Math.sin(a)*len*.45,ex,ey);x.stroke();
   if(r()<.55){x.strokeStyle=`hsl(${hue+8},64%,${l+15}%)`;x.lineWidth=1.2;x.beginPath();x.moveTo(px+Math.cos(a)*len*.35,Math.sin(a)*len*.45);x.lineTo(ex,ey);x.stroke()}
   if(r()<.06){x.fillStyle='rgba(235,246,255,.9)';x.beginPath();x.ellipse(ex,ey,5,2.5,a,0,7);x.fill()}}}});
const frondGeo=new THREE.PlaneGeometry(1,.5);frondGeo.rotateX(-Math.PI/2);frondGeo.translate(.5,0,0);
const frondMat=new THREE.MeshStandardMaterial({map:frondTex,alphaTest:.45,side:THREE.DoubleSide,roughness:.85,metalness:0});

const dm=new THREE.Object3D();dm.rotation.order='YZX';
const mats=[],cols=[],ends=[];const tmp=new THREE.Vector3();
function addFrond(x,y,z,a,droop,roll,len,tint,keepEnd,f){
 dm.position.set(x,y,z);dm.rotation.set(roll,a-Math.PI/2,-droop);dm.scale.set(len,1,len*.95);dm.updateMatrix();
 mats.push(dm.matrix.clone());const g=tint;cols.push(new THREE.Color(g*.9,g,g*.9));
 if(keepEnd){tmp.set(.92,0,0).applyMatrix4(dm.matrix);const q=tmp.clone();tmp.set(.55,0,0).applyMatrix4(dm.matrix);ends.push({p:q,m:tmp.clone(),f,y})}}
const LAY=15;
for(let k=0;k<LAY;k++){const f=k/(LAY-1);
 for(let sub=0;sub<2;sub++){const y=Y0+.15+f*(H-.55)+sub*.3*(1-f*.5),Rr=R(y),n=Math.round(7+Rr*8.5);
  for(let j=0;j<n;j++){const a=(j+sub*.5)/n*TAU+(rnd()-.5)*.5,len=Rr+.55+rnd()*.35,droop=.14+.4*(1-f)+rnd()*.2-(f>.9?.2:0),tint=.7+rnd()*.45;
   addFrond(Math.sin(a)*.12,y,Math.cos(a)*.12,a,droop,(rnd()-.5)*.35,len,tint,true,f);
   addFrond(Math.sin(a)*.12,y+.03,Math.cos(a)*.12,a+(rnd()-.5)*.15,droop+.05,(rnd()<.5?-1:1)*(.9+rnd()*.4),len*.97,tint*.95,false,f)}}}
for(let i=0;i<18;i++){const a=rnd()*TAU;addFrond(0,TOP-.75,0,a,-(.9+rnd()*.4),(rnd()-.5)*.5,.9+rnd()*.35,.9+rnd()*.3,false,1)}
const fronds=new THREE.InstancedMesh(frondGeo,frondMat,mats.length);
mats.forEach((m,i)=>{fronds.setMatrixAt(i,m);fronds.setColorAt(i,cols[i])});tree.add(fronds);

/* --- fairy lights (glowing sprites) --- */
const pal=[[1,.82,.5],[1,.82,.5],[1,.9,.7],[1,.78,.35],[1,.45,.6],[.45,.85,1],[1,.4,.3],[.7,.55,1]];
const LP=[],LC=[],LPh=[],LS=[];
function addLight(v){const c=pal[Math.floor(rnd()*pal.length)];LP.push(v.x,v.y,v.z);LC.push(c[0],c[1],c[2]);LPh.push(rnd());LS.push(.13+rnd()*.12)}
ends.forEach(e=>{if(rnd()<.75)addLight(e.p);if(rnd()<.4)addLight(e.m)});
for(let i=0;i<260;i++){const t=i/260,y=Y0+.5+t*(H-.9),a=t*TAU*11,r=R(y)*.85;addLight(tmp.set(Math.sin(a)*r,y,Math.cos(a)*r))}
const lg=new THREE.BufferGeometry();
lg.setAttribute('position',new THREE.Float32BufferAttribute(LP,3));lg.setAttribute('aCol',new THREE.Float32BufferAttribute(LC,3));
lg.setAttribute('aPh',new THREE.Float32BufferAttribute(LPh,1));lg.setAttribute('aSz',new THREE.Float32BufferAttribute(LS,1));
const U={uTime:{value:0},uScale:{value:800},uIntro:{value:0}};
const lightMat=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:ADD,
 vertexShader:`attribute float aPh,aSz;attribute vec3 aCol;uniform float uTime,uScale,uIntro;varying vec3 vC;varying float vA;
 void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;float tw=.55+.45*sin(uTime*(1.4+aPh*2.6)+aPh*40.);
 float on=smoothstep(aPh*.7,aPh*.7+.3,uIntro);vC=aCol*(.8+.9*tw);vA=on;gl_PointSize=aSz*uScale*(.65+.55*tw)*on/-mv.z;}`,
 fragmentShader:`varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float c=clamp(1.-d,0.,1.);gl_FragColor=vec4(vC*(1.+pow(c,5.)*2.),c*c*vA);}`});
tree.add(new THREE.Points(lg,lightMat));

/* --- baubles --- */
const bcols=[0xd8153a,0xf2b630,0x2aa7ff,0xe8f1ff,0x8b4dff,0x14d0b4,0xff5fa2];
const bp=[];ends.forEach((e,i)=>{if(e.f<.88&&i%7===3)bp.push(e)});
const bauble=new THREE.InstancedMesh(new THREE.SphereGeometry(1,28,20),new THREE.MeshPhysicalMaterial({color:0xffffff,metalness:.95,roughness:.1,clearcoat:1,envMap:env,envMapIntensity:1.5}),bp.length);
const caps=new THREE.InstancedMesh(new THREE.CylinderGeometry(.045,.045,.07,10),gold,bp.length);
{const d=new THREE.Object3D();bp.forEach((e,i)=>{const s=.13+(1-e.f)*.09+rnd()*.03;d.position.set(e.p.x,e.p.y-.12-s,e.p.z);d.scale.setScalar(s);d.updateMatrix();bauble.setMatrixAt(i,d.matrix);bauble.setColorAt(i,new THREE.Color(bcols[i%bcols.length]));
 d.scale.setScalar(1);d.position.y+=s+.03;d.updateMatrix();caps.setMatrixAt(i,d.matrix)});tree.add(bauble,caps)}

/* --- garlands --- */
function garland(turns,ph,mat){const pts=[];for(let i=0;i<=420;i++){const t=i/420,y=Y0+.7+t*(H-1.3),a=t*TAU*turns+ph,r=R(y)*.8+.2+Math.sin(t*TAU*turns*3)*.05;pts.push(new THREE.Vector3(Math.sin(a)*r,y-Math.abs(Math.sin(t*TAU*turns*2))*.12,Math.cos(a)*r))}
 tree.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),900,.038,6),mat))}
garland(6.5,0,gold);garland(7.5,2.4,silver);

/* --- star topper --- */
const sh=new THREE.Shape();for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?.27:.62;i?sh.lineTo(Math.cos(a)*r,Math.sin(a)*r):sh.moveTo(Math.cos(a)*r,Math.sin(a)*r)}
const star=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.16,bevelEnabled:true,bevelSegments:3,bevelSize:.07,bevelThickness:.07}),new THREE.MeshStandardMaterial({color:0xffd24a,metalness:.8,roughness:.25,emissive:0xffaa00,emissiveIntensity:1.6,envMap:env}));
star.geometry.translate(0,0,-.08);star.position.set(0,TOP+.35,0);scene.add(star);
const starGlow=sprite(glowTex,0xffc860,4.2,.9),starRays=sprite(raysTex,0xffe2a0,7,.7);
starGlow.position.copy(star.position);starRays.position.copy(star.position);scene.add(starGlow,starRays);

/* ================= gifts ================= */
function gift(x,z,ry,col,s){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;g.scale.setScalar(s);
 const box=new THREE.Mesh(new THREE.BoxGeometry(1,.85,.9),new THREE.MeshPhysicalMaterial({color:col,roughness:.35,clearcoat:.8,envMap:env,envMapIntensity:.7}));box.position.y=.425;g.add(box);
 const r1=new THREE.Mesh(new THREE.BoxGeometry(.16,.87,.92),gold),r2=new THREE.Mesh(new THREE.BoxGeometry(1.02,.87,.16),gold);r1.position.y=r2.position.y=.43;g.add(r1,r2);
 for(const s of[-1,1]){const b=new THREE.Mesh(new THREE.SphereGeometry(1,16,10),gold);b.scale.set(.24,.09,.13);b.position.set(s*.2,.92,0);b.rotation.z=s*.45;g.add(b)}
 const kn=new THREE.Mesh(new THREE.SphereGeometry(.09,12,8),gold);kn.position.y=.9;g.add(kn);
 scene.add(g)}
[[-3,3.1,.3,0xd9264a,1.25],[3.3,2.8,-.4,0x1670d8,1.35],[.6,3.9,.1,0x12a15a,.9],[-4.6,1.1,.6,0x8a43e0,1.1],[4.9,.8,-.2,0xe8a11c,1],[-1.7,4.2,-.3,0x16b8c8,.8]].forEach(a=>gift(...a));

/* ================= snow ================= */
const SN=2400,sp=new Float32Array(SN*3),sz=new Float32Array(SN),ss=new Float32Array(SN);
for(let i=0;i<SN;i++){sp.set([(rnd()-.5)*40,rnd()*18,-14+rnd()*24],i*3);sz[i]=.05+rnd()*.09;ss[i]=.5+rnd()*1.1}
const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));sg.setAttribute('aSz',new THREE.BufferAttribute(sz,1));sg.setAttribute('aSp',new THREE.BufferAttribute(ss,1));
scene.add(Object.assign(new THREE.Points(sg,new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:ADD,
 vertexShader:`attribute float aSz,aSp;uniform float uTime,uScale;varying float vA;void main(){vec3 p=position;p.y=mod(p.y-uTime*aSp,18.);p.x+=sin(uTime*.5+position.x*3.)*.5;p.z+=cos(uTime*.4+position.y)*.4;
 vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=aSz*uScale/-mv.z;vA=smoothstep(0.,1.5,p.y)*.8;}`,
 fragmentShader:`varying float vA;void main(){float c=clamp(1.-length(gl_PointCoord-.5)*2.,0.,1.);gl_FragColor=vec4(vec3(.7,.82,1.),c*c*vA);}`})),{frustumCulled:false}));

/* ================= sparks / fireworks ================= */
const FW=3000,fp=new Float32Array(FW*3),fv=new Float32Array(FW*3),fc=new Float32Array(FW*3),fs=new Float32Array(FW),fa=new Float32Array(FW),fl=new Float32Array(FW),fm=new Float32Array(FW),fgv=new Float32Array(FW);let fi=0;
const fg=new THREE.BufferGeometry();[['position',fp,3],['aCol',fc,3],['aSz',fs,1],['aA',fa,1]].forEach(([n,a,k])=>{const b=new THREE.BufferAttribute(a,k);b.setUsage(THREE.DynamicDrawUsage);fg.setAttribute(n,b)});
scene.add(Object.assign(new THREE.Points(fg,new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:ADD,
 vertexShader:`attribute float aSz,aA;attribute vec3 aCol;uniform float uScale;varying vec3 vC;varying float vA;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=aSz*aA*uScale/-mv.z;vC=aCol;vA=aA;}`,
 fragmentShader:`varying vec3 vC;varying float vA;void main(){float c=clamp(1.-length(gl_PointCoord-.5)*2.,0.,1.);gl_FragColor=vec4(vC*(1.+pow(c,4.)*2.),c*c*clamp(vA*1.5,0.,1.));}`})),{frustumCulled:false}));
const FWP=[[1,.62,.15],[1,.2,.4],[.2,.7,1],[.35,1,.45],[.7,.35,1],[1,.85,.4]];
function spark(x,y,z,vx,vy,vz,c,size,life,g){const i=fi;fi=(fi+1)%FW;fp.set([x,y,z],i*3);fv.set([vx,vy,vz],i*3);fc.set(c,i*3);fs[i]=size;fl[i]=fm[i]=life;fgv[i]=g}
function burst(x,y,z,c,n,spd,life,g=-2.4,size=.34){for(let k=0;k<n;k++){const u=rnd()*2-1,a=rnd()*TAU,q=Math.sqrt(1-u*u),s=spd*(.35+.65*rnd());spark(x,y,z,q*Math.cos(a)*s,u*s,q*Math.sin(a)*s,c,size*(.6+rnd()*.6),life*(.6+rnd()*.6),g)}}
function show(n=10){for(let i=0;i<n;i++)setTimeout(()=>{const c=FWP[Math.floor(rnd()*FWP.length)];burst((rnd()-.5)*18,7+rnd()*6,-8+rnd()*4,c,150,7,2.2)},i*450)}
function stepSparks(dt){for(let i=0;i<FW;i++){if(fl[i]<=0){fa[i]=0;continue}fl[i]-=dt;const k=i*3;fv[k+1]+=fgv[i]*dt;const d=1-1.1*dt;fv[k]*=d;fv[k+1]*=d;fv[k+2]*=d;fp[k]+=fv[k]*dt;fp[k+1]+=fv[k+1]*dt;fp[k+2]+=fv[k+2]*dt;fa[i]=Math.max(0,fl[i]/fm[i])}
 for(const n of['position','aA','aSz','aCol'])fg.attributes[n].needsUpdate=true}

/* ================= photo medallions ================= */
const meds=new Map(),discs=[],loader=new THREE.TextureLoader().setCrossOrigin('anonymous');
function slot(i){const y=2.2+((i*.61803)%1)*5,a=i*2.39996;return{y,a,r:R(y)*.8+.45}}
function loadPhoto(url,mat){if(!url)return;loader.load(url,tex=>{tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;const im=tex.image,as=im.width/im.height;
 if(as>1){tex.repeat.x=1/as;tex.offset.x=(1-1/as)/2}else{tex.repeat.y=as;tex.offset.y=(1-as)/2}mat.map=tex;mat.color.set(0xffffff);mat.needsUpdate=true},undefined,()=>{})}
function addMedallion(w,index,delay){const s=slot(index),rad=.3+.12*Math.min(1,R(s.y)/3.4);const g=new THREE.Group();g.rotation.order='YXZ';
 const mat=new THREE.MeshBasicMaterial({color:0xf2c14e}),disc=new THREE.Mesh(new THREE.CircleGeometry(rad,48),mat);disc.position.z=.035;disc.userData.wish=w;discs.push(disc);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(rad+.03,.05,14,56),gold),back=new THREE.Mesh(new THREE.CircleGeometry(rad,32),metal(0x8a5a10,.4));back.rotation.y=Math.PI;back.position.z=-.03;
 const cap=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.1,10),gold);cap.position.y=rad+.1;
 const halo=sprite(glowTex,0xffd27a,rad*6,0);halo.position.z=-.06;g.add(disc,ring,back,cap,halo);
 g.position.set(Math.sin(s.a)*s.r,s.y,Math.cos(s.a)*s.r);g.rotation.set(.1,s.a,0);g.scale.setScalar(.001);tree.add(g);
 loadPhoto(w.image_url,mat);meds.set(w.id,{g,halo,a:s.a,born:performance.now()/1000+delay,active:0,w})}

/* ================= wishes / UI ================= */
let first=true,busy=false,focus=null,sparkT=0;const queue=[];
function showPopup(w,ms=8500){const ph=$('popupPhoto');if(w.image_url){ph.src=w.image_url;ph.style.display=''}else ph.style.display='none';
 $('popupName').textContent=w.name||'Қонақ';$('popupWish').textContent=w.wish||'';popup.hidden=false;
 const b=$('popupBar');b.classList.remove('run');void b.offsetWidth;b.style.animationDuration=ms+'ms';b.classList.add('run')}
function next(){if(busy||!queue.length)return;const w=queue.shift(),m=meds.get(w.id);busy=true;
 if(m){focus={target:-m.a,t:0,m};m.active=1;setTimeout(()=>{if(m){const v=new THREE.Vector3();m.g.getWorldPosition(v);burst(v.x,v.y,v.z+.4,[1,.85,.45],110,2.6,1.4,-.8,.16)}},1300)}
 showPopup(w);setTimeout(()=>{popup.hidden=true;busy=false;if(focus)focus.m.active=0;focus=null;next()},8600)}
function updateTicker(list){const tr=$('tickerTrack');tr.textContent='';const items=list.length?list.slice(-14).reverse():[{name:'Жаңа жыл құтты болсын!',wish:'Ақ тілектеріңіз қабыл болсын'}];
 const mk=()=>items.forEach(w=>{const s=document.createElement('span');s.className='ticker-item';const e=document.createElement('em');e.textContent='✦';const b=document.createElement('b');b.textContent=w.name;const t=document.createElement('span');t.textContent=w.wish;s.append(e,b,t);tr.append(s)});
 mk();mk();let ch=0;items.forEach(w=>ch+=(w.name+w.wish).length+8);tr.style.animationDuration=Math.max(30,ch*.32)+'s'}
async function loadWishes(){try{const r=await fetch('/.netlify/functions/approved-wishes',{cache:'no-store'});if(!r.ok)return;const d=await r.json(),list=d.wishes||[];let added=0;
 list.forEach(w=>{if(meds.has(w.id))return;addMedallion(w,meds.size,first?added*.09:0);added++;if(!first)queue.push(w)});
 if(added){$('counter').hidden=false;$('counterNum').textContent=meds.size;updateTicker(list);next()}else if(first)updateTicker([]);first=false}catch(e){console.warn('Тілектерді жүктеу қатесі',e)}}
loadWishes();setInterval(loadWishes,6000);

/* ================= interaction ================= */
const ray=new THREE.Raycaster(),ptr=new THREE.Vector2();let dragging=false,moved=false,lx=0,sx=0,sy=0;
canvas.addEventListener('pointerdown',e=>{dragging=true;moved=false;lx=sx=e.clientX;sy=e.clientY;canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!dragging)return;if(Math.abs(e.clientX-sx)+Math.abs(e.clientY-sy)>7)moved=true;tree.rotation.y+=(e.clientX-lx)*.006;lx=e.clientX});
canvas.addEventListener('pointerup',e=>{dragging=false;if(moved)return;ptr.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);ray.setFromCamera(ptr,camera);
 const h=ray.intersectObjects(discs,false);if(h.length){queue.unshift(h[0].object.userData.wish);next()}});
addEventListener('keydown',e=>{if(e.key==='f'||e.key==='F'||e.key==='а'||e.key==='А')show(12)});
const NY=new Date(new Date().getFullYear()+1,0,1).getTime();let fired=false;
setInterval(()=>{if(!fired&&Date.now()>=NY&&Date.now()<NY+36e5){fired=true;show(60)}},1000);

function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();
 U.uScale.value=h*renderer.getPixelRatio()/(2*Math.tan(camera.fov*Math.PI/360));bg.material.uniforms.uAsp.value=w/h}
addEventListener('resize',resize);resize();

/* ================= loop ================= */
const t0=performance.now();let last=t0;const wv=new THREE.Vector3();
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;const t=(now-t0)/1000;
 const ip=Math.min(1,t/5),ie=ip*ip*(3-2*ip);U.uTime.value=t;U.uIntro.value=ie;bg.material.uniforms.uTime.value=t;
 camera.position.set(Math.sin(t*.07)*1.6,4.4+(1-ie)*1.8,19.2+(1-ie)*5);camera.lookAt(0,5.2,0);
 if(focus){const d=((focus.target-tree.rotation.y+Math.PI)%TAU+TAU)%TAU-Math.PI;tree.rotation.y+=d*Math.min(1,dt*2.4);focus.t+=dt;sparkT-=dt;
  if(sparkT<=0&&focus.t<3){sparkT=.09;focus.m.g.getWorldPosition(wv);burst(wv.x,wv.y,wv.z+.4,[1,.85,.45],5,1.4,.9,-.5,.14)}}
 else if(!dragging)tree.rotation.y+=dt*.085;
 star.rotation.y=Math.sin(t*.9)*.4;starRays.material.rotation=t*.12;const sg2=1+Math.sin(t*2.2)*.08;starGlow.scale.setScalar(4.2*sg2*(.3+.7*ie));starRays.scale.setScalar(7*(.3+.7*ie)*(1+Math.sin(t*1.3)*.06));
 warm.intensity=16*ie*(.92+.08*Math.sin(t*2.3));warm2.intensity=9*ie;pool.material.opacity=.32*ie;bloom.strength=.28+.14*ie;
 meds.forEach(m=>{const k=Math.max(0,Math.min(1,(now/1000-m.born)/1.2));const e=k<1?1-Math.pow(1-k,3)*Math.cos(k*9):1;m.g.scale.setScalar(Math.max(.001,k>0?e:0));
  m.halo.material.opacity+=((m.active?.55+.25*Math.sin(t*5):.12)-m.halo.material.opacity)*Math.min(1,dt*6)});
 if(Math.random()<dt*14){const a=rnd()*TAU,y=1.5+rnd()*6,r=R(y)+.6;burst(Math.sin(a)*r,y,Math.cos(a)*r,[1,.8,.4],1,.15,2.4,.5,.1)}
 stepSparks(dt);composer.render()}
requestAnimationFrame(frame);
