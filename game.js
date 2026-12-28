import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const mount=document.querySelector('#game');
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x9b9b9b);
scene.fog=new THREE.FogExp2(0xc5a58b,0.008);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,700);
camera.position.set(0,5,10);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
mount.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xb9d8ff,0x6a4b35,1.25));
const sun=new THREE.DirectionalLight(0xffc28a,3.0);sun.position.set(-35,55,25);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-90;sun.shadow.camera.right=90;sun.shadow.camera.top=90;sun.shadow.camera.bottom=-90;scene.add(sun);

// Procedural terrain shader: layered noise gives dirt variation instead of a flat material.
const terrainMat=new THREE.ShaderMaterial({
 uniforms:{uTime:{value:0}},
 vertexShader:`varying vec2 vUv; varying vec3 vWorld; void main(){vUv=uv; vec4 w=modelMatrix*vec4(position,1.);vWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`varying vec2 vUv;varying vec3 vWorld;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
 void main(){float n=noise(vWorld.xz*.19)*.55+noise(vWorld.xz*.73)*.25+noise(vWorld.xz*2.7)*.12;vec3 dirt=mix(vec3(.20,.17,.13),vec3(.43,.34,.23),n);float speck=step(.88,noise(vWorld.xz*9.));dirt+=speck*.055;gl_FragColor=vec4(dirt,1.);}`
});
const ground=new THREE.Mesh(new THREE.PlaneGeometry(500,500,1,1),terrainMat);ground.rotation.x=-Math.PI/2;ground.position.y=-.12;ground.receiveShadow=true;scene.add(ground);

// Road with procedural asphalt and a wet central strip. Roughness-like variation is simulated in shader.
const roadMat=new THREE.ShaderMaterial({
 vertexShader:`varying vec2 vUv;varying vec3 vPos;void main(){vUv=uv;vPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 vUv;varying vec3 vPos;float h(vec2 p){return fract(sin(dot(p,vec2(41.7,289.3)))*43758.5);}
 void main(){float grain=h(floor(vUv*vec2(260.,900.)));float wet=smoothstep(.15,.48,grain)*.22;vec3 dry=vec3(.105,.11,.115);vec3 puddle=vec3(.20,.23,.24);vec3 c=mix(dry,puddle,wet);c*=.85+grain*.25;gl_FragColor=vec4(c,1.);}`
});
const road=new THREE.Mesh(new THREE.PlaneGeometry(13,500),roadMat);road.rotation.x=-Math.PI/2;road.position.set(0,-.045,-110);road.receiveShadow=true;scene.add(road);
const lineMat=new THREE.MeshStandardMaterial({color:0xe9dfbd,roughness:.8});
for(let z=-350;z<100;z+=13){let l=new THREE.Mesh(new THREE.BoxGeometry(.16,.025,6),lineMat);l.position.set(0,.01,z);l.userData.roadMark=true;scene.add(l);}

// Rock formations and roadside hills
const rockMat=new THREE.MeshStandardMaterial({color:0x777064,roughness:1});
for(let i=0;i<95;i++){let x=(Math.random()<.5?-1:1)*(11+Math.random()*65),z=-Math.random()*420;
 let mesh=new THREE.Mesh(new THREE.DodecahedronGeometry(1+Math.random()*5,1),rockMat);
 mesh.position.set(x,Math.random()*1.5-0.1,z);mesh.scale.set(1+Math.random(),.7+Math.random()*1.8,1+Math.random()*1.6);mesh.rotation.set(Math.random(),Math.random(),Math.random());mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);}

// Car body, stylized classic Iranian Peykan silhouette. Detailed production mesh will replace this prototype.
const car=new THREE.Group();scene.add(car);
const blue=new THREE.MeshPhysicalMaterial({color:0x0755b9,metalness:.62,roughness:.24,clearcoat:1,clearcoatRoughness:.12});
const chrome=new THREE.MeshStandardMaterial({color:0xbfc7ca,metalness:.85,roughness:.22});
const glass=new THREE.MeshPhysicalMaterial({color:0x142a37,metalness:.25,roughness:.12,transmission:.12});
function box(parent,w,h,d,mat,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
box(car,2.05,.58,4.35,blue,0,.82,0);
box(car,1.8,.72,2.05,blue,0,1.43,-.35);
box(car,1.68,.54,1.65,glass,0,1.48,-.38);
box(car,1.9,.12,.16,chrome,0,.95,-2.2);box(car,1.9,.12,.16,chrome,0,.95,2.2);
for(const x of [-1,1])for(const z of [-1.42,1.42]){
 const tire=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.24,24),new THREE.MeshStandardMaterial({color:0x151515,roughness:1}));tire.rotation.z=Math.PI/2;tire.position.set(x, .48,z);tire.castShadow=true;car.add(tire);
 const hub=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.255,20),chrome);hub.rotation.z=Math.PI/2;hub.position.copy(tire.position);car.add(hub);
}
for(const x of [-.72,.72]){box(car,.35,.2,.08,new THREE.MeshStandardMaterial({color:0xffe6a3,emissive:0x332000}),x,.83,-2.2);box(car,.35,.2,.08,new THREE.MeshStandardMaterial({color:0xb51e15,emissive:0x330500}),x,.83,2.2);}
car.position.set(0,0,4);
// Simple pedestrian placeholder for the on-foot state (detailed character model comes later).
const pedestrian=new THREE.Group();scene.add(pedestrian);pedestrian.visible=false;
const personMat=new THREE.MeshStandardMaterial({color:0x263e58,roughness:.85});
const body=new THREE.Mesh(new THREE.CylinderGeometry(.23,.28,.95,10),personMat);body.position.y=.78;pedestrian.add(body);
const head=new THREE.Mesh(new THREE.SphereGeometry(.19,12,10),new THREE.MeshStandardMaterial({color:0xc58f6b}));head.position.y=1.42;pedestrian.add(head);


// A little service station / garage lobby beside the road
const station=new THREE.Group();station.position.set(18,0,-28);scene.add(station);
const concrete=new THREE.MeshStandardMaterial({color:0x777b7b,roughness:.9});
box(station,13,.35,9,concrete,0,.15,0);
const wall=new THREE.MeshStandardMaterial({color:0xe1d2b5,roughness:.9});
box(station,9,3.4,.35,wall,0,1.9,-4.2);
const roof=new THREE.MeshStandardMaterial({color:0x9d2720,roughness:.7});
box(station,10,.35,1.2,roof,0,3.75,-3.9);
const sign=new THREE.Mesh(new THREE.BoxGeometry(5,.8,.15),new THREE.MeshStandardMaterial({color:0x123e52,emissive:0x06121a}));sign.position.set(0,3,-4);station.add(sign);
const pumpMat=new THREE.MeshStandardMaterial({color:0xd9e1e3,metalness:.3,roughness:.4});
box(station,.8,1.8,.7,pumpMat,-3,1.1,1);
box(station,.52,.45,.12,new THREE.MeshStandardMaterial({color:0x1b252a,emissive:0x092b33}),-3,1.55,1.38);

let fuel=100,speed=0,steer=0,driving=true,keys={},last=performance.now(),distance=0;
const maxSpeed=125;
const ui={fuel:document.querySelector('#fueltext'),bar:document.querySelector('#fuelinner'),speed:document.querySelector('#speed')};
function setFuel(v){fuel=Math.max(0,Math.min(100,v));ui.fuel.textContent=Math.round(fuel)+'%';ui.bar.style.width=fuel+'%';ui.bar.style.background=fuel<20?'#ff5555':'#55d68b';}
function bindHold(id,key){const el=document.getElementById(id);el.addEventListener('pointerdown',e=>{e.preventDefault();keys[key]=true;});['pointerup','pointercancel','pointerleave'].forEach(ev=>el.addEventListener(ev,()=>keys[key]=false));}
bindHold('gas','gas');bindHold('brake','brake');bindHold('left','left');bindHold('right','right');
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key===' ')e.preventDefault();});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
document.querySelector('#start').onclick=()=>document.querySelector('#overlay').style.display='none';
document.querySelector('#exitBtn').onclick=()=>{
 if(driving){driving=false;pedestrian.position.set(car.position.x+2.2,0,car.position.z);pedestrian.visible=true;}
 else {driving=true;pedestrian.visible=false;}
 document.querySelector('#exitBtn').textContent=driving?'پیاده‌شدن':'سوارشدن';
};
document.querySelector('#garageBtn').onclick=()=>{document.querySelector('#garage').style.display='block';speed=0;};
document.querySelector('#closeGarage').onclick=()=>document.querySelector('#garage').style.display='none';
document.querySelector('#refuel').onclick=()=>{setFuel(100);document.querySelector('#garage').style.display='none';};
function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.04);last=now;
 if(!driving){
  const walk=3.2*dt;
  if(keys['w']||keys['arrowup'])pedestrian.position.z-=walk;
  if(keys['s']||keys['arrowdown'])pedestrian.position.z+=walk;
  if(keys['a']||keys['arrowleft'])pedestrian.position.x-=walk;
  if(keys['d']||keys['arrowright'])pedestrian.position.x+=walk;
  pedestrian.position.x=THREE.MathUtils.clamp(pedestrian.position.x,-30,30);
 }
 if(driving && fuel>0){
  if(keys.gas||keys['w']||keys['arrowup'])speed=Math.min(maxSpeed,speed+34*dt);
  else speed=Math.max(0,speed-9*dt);
  if(keys.brake||keys['s']||keys['arrowdown'])speed=Math.max(0,speed-65*dt);
  let turn=(keys.left||keys['a']||keys['arrowleft']?-1:0)+(keys.right||keys['d']||keys['arrowright']?1:0);
  steer=THREE.MathUtils.damp(steer,turn,.12,dt);
  car.rotation.y=-steer*.24;
  car.position.x=THREE.MathUtils.clamp(car.position.x+steer*speed*.009*dt,-5.1,5.1);
  distance+=speed*dt/3.6;
  fuel=Math.max(0,fuel-(.018+speed*.00045)*dt);
 } else if(fuel<=0){speed=0;}
 // road scroll creates forward motion illusion
 road.position.z=THREE.MathUtils.euclideanModulo(road.position.z+speed*dt/3.6,13)-110;
 scene.children.forEach(o=>{if(o.userData.roadMark){o.position.z+=speed*dt/3.6;if(o.position.z>12)o.position.z=-350;}});
 const focus=driving?car:pedestrian;
 const target=new THREE.Vector3(focus.position.x*.55,4.2,focus.position.z+8.8);camera.position.lerp(target,.08);camera.lookAt(focus.position.x*.3,1,focus.position.z-4);
 ui.speed.textContent=Math.round(speed);setFuel(fuel);
 renderer.render(scene,camera);
}
requestAnimationFrame(animate);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
