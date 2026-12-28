import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('selectstart',e=>e.preventDefault());
document.addEventListener('gesturestart',e=>e.preventDefault());
const scene=new THREE.Scene();scene.background=new THREE.Color(0xc5b5a2);scene.fog=new THREE.FogExp2(0xc5b5a2,.006);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,650);camera.position.set(0,5,12);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;document.querySelector('#game').appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xc6ddf2,0x6a503b,1.2));const sun=new THREE.DirectionalLight(0xffc28e,2.7);sun.position.set(-32,48,25);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);scene.add(sun);
function tex(base,speck,n){
 const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');
 const img=x.createImageData(512,512);const hex=base.replace('#','');
 const br=parseInt(hex.slice(0,2),16),bg=parseInt(hex.slice(2,4),16),bb=parseInt(hex.slice(4,6),16);
 // Multi-frequency procedural grain: broad mottling plus fine asphalt/soil aggregate.
 for(let y=0;y<512;y++)for(let xx=0;xx<512;xx++){
  const i=(y*512+xx)*4;
  const broad=Math.sin(xx*.035+Math.sin(y*.021)*2.1)*5+Math.cos(y*.029+xx*.009)*4;
  const medium=Math.sin(xx*.19+y*.13)*3+Math.cos(y*.23-xx*.11)*2;
  const fine=(Math.random()-.5)*24;
  const v=broad+medium+fine;
  img.data[i]=Math.max(0,Math.min(255,br+v));img.data[i+1]=Math.max(0,Math.min(255,bg+v));img.data[i+2]=Math.max(0,Math.min(255,bb+v));img.data[i+3]=255;
 }
 x.putImageData(img,0,0);
 // Aggregate flecks and small stones on top of the layered noise.
 for(let i=0;i<n;i++){x.globalAlpha=.08+Math.random()*.16;x.fillStyle=speck;x.beginPath();x.ellipse(Math.random()*512,Math.random()*512,Math.random()*2.2+.4,Math.random()*1.5+.3,Math.random()*3,0,Math.PI*2);x.fill()}
 x.globalAlpha=1;const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t
}
const dirt=tex('#675744','#c2a77e',24000);dirt.repeat.set(28,55);const asphalt=tex('#292b2d','#8b8b83',32000);asphalt.repeat.set(2,70);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(500,700),new THREE.MeshStandardMaterial({map:dirt,bumpMap:dirt,bumpScale:.22,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.set(0,-.15,-270);ground.receiveShadow=true;scene.add(ground);
const road=new THREE.Mesh(new THREE.PlaneGeometry(12,700),new THREE.MeshStandardMaterial({map:asphalt,bumpMap:asphalt,bumpScale:.075,roughness:.96}));road.rotation.x=-Math.PI/2;road.position.set(0,-.06,-270);road.receiveShadow=true;scene.add(road);
const dashes=[];for(let z=-610;z<80;z+=15){const d=new THREE.Mesh(new THREE.BoxGeometry(.13,.035,6),new THREE.MeshStandardMaterial({color:0xe9dfc8}));d.position.set(0,.015,z);scene.add(d);dashes.push(d)}
const rockMat=new THREE.MeshStandardMaterial({color:0x887563,roughness:1});for(let i=0;i<110;i++){const r=new THREE.Mesh(new THREE.DodecahedronGeometry(1+Math.random()*4,2),rockMat);r.position.set((Math.random()<.5?-1:1)*(10+Math.random()*48),Math.random()*.8,-Math.random()*620);r.scale.set(1+Math.random()*1.7,.7+Math.random()*1.8,1+Math.random()*2);r.rotation.set(Math.random(),Math.random(),Math.random());r.castShadow=true;scene.add(r)}
function box(p,w,h,d,m,x,y,z){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o}
const service=new THREE.Group();service.position.set(16,0,-38);scene.add(service);const wall=new THREE.MeshStandardMaterial({color:0xd9c8a9,roughness:.9}),red=new THREE.MeshStandardMaterial({color:0x9c3025});box(service,12,.25,9,new THREE.MeshStandardMaterial({color:0x777d7d}),0,.12,0);box(service,9,3.2,.35,wall,0,1.8,-4.2);box(service,10,.3,1.2,red,0,3.55,-4);
// Detailed procedural Peykan, facing -Z
// Showroom garage: visible before the player starts the road trip.

const showroom=new THREE.Group();scene.add(showroom);
// Workshop details: inspection bay, ceiling beams, tool cabinets and service lights.
const garageMetal=new THREE.MeshStandardMaterial({color:0x566575,metalness:.55,roughness:.55});
const garageYellow=new THREE.MeshStandardMaterial({color:0xe1ad42,metalness:.15,roughness:.65});
for(const x of [-8.7,8.7]){
 const lift=new THREE.Mesh(new THREE.BoxGeometry(.42,.18,8),garageYellow);lift.position.set(x,.04,1);showroom.add(lift);
 for(const z of [-2.2,3.8]){const post=new THREE.Mesh(new THREE.BoxGeometry(.38,1.35,.38),garageMetal);post.position.set(x,.72,z);showroom.add(post)}
}
for(let z=-9;z<=8;z+=4){const line=new THREE.Mesh(new THREE.BoxGeometry(15,.025,.055),garageYellow);line.position.set(0,.015,z);showroom.add(line)}
for(const x of [-7,7]){const cabinet=new THREE.Mesh(new THREE.BoxGeometry(2.2,2.4,.8),garageMetal);cabinet.position.set(x,1.2,-8);showroom.add(cabinet);for(let y=.55;y<2.1;y+=.65){const drawer=new THREE.Mesh(new THREE.BoxGeometry(2.22,.045,.84),garageYellow);drawer.position.set(x,y,-7.56);showroom.add(drawer)}}
const ceiling=new THREE.Mesh(new THREE.BoxGeometry(24,.3,28),new THREE.MeshStandardMaterial({color:0x1b2731,roughness:.9}));ceiling.position.set(0,8,1);showroom.add(ceiling);
for(const x of [-6,0,6]){const strip=new THREE.Mesh(new THREE.BoxGeometry(3,.08,.42),new THREE.MeshStandardMaterial({color:0xe6f4ff,emissive:0x9bcfff,emissiveIntensity:1.6}));strip.position.set(x,7.78,-1);showroom.add(strip);const light=new THREE.PointLight(0xb9ddff,22,18);light.position.set(x,7,-1);showroom.add(light)}

const garageFloor=new THREE.Mesh(new THREE.PlaneGeometry(24,28),new THREE.MeshStandardMaterial({color:0x343b42,roughness:.82}));
garageFloor.rotation.x=-Math.PI/2;garageFloor.position.set(0,-.12,1);showroom.add(garageFloor);
const garageWallMat=new THREE.MeshStandardMaterial({color:0x263542,roughness:.9});
const backWall=new THREE.Mesh(new THREE.BoxGeometry(24,8,.35),garageWallMat);backWall.position.set(0,3.8,-12);showroom.add(backWall);
for(const gx of [-12,12]){const side=new THREE.Mesh(new THREE.BoxGeometry(.35,8,28),garageWallMat);side.position.set(gx,3.8,1);showroom.add(side)}
const garageStrip=new THREE.Mesh(new THREE.BoxGeometry(15,.12,.35),new THREE.MeshStandardMaterial({color:0x8bd5ff,emissive:0x234d69}));garageStrip.position.set(0,7.2,-4);showroom.add(garageStrip);
const car=new THREE.Group();scene.add(car);const paint=new THREE.MeshPhysicalMaterial({color:0x0752b6,metalness:.68,roughness:.23,clearcoat:1,clearcoatRoughness:.12}),chrome=new THREE.MeshStandardMaterial({color:0xc8d0d2,metalness:.88,roughness:.2}),rubber=new THREE.MeshStandardMaterial({color:0x171819,roughness:1}),glass=new THREE.MeshPhysicalMaterial({color:0x182e3d,metalness:.22,roughness:.12}),lamp=new THREE.MeshStandardMaterial({color:0xffe6a8,emissive:0x665022}),tail=new THREE.MeshStandardMaterial({color:0xb51e17,emissive:0x3c0805});
box(car,2.08,.56,4.55,paint,0,.78,0);box(car,2.02,.16,1.12,paint,0,1.02,-1.7);box(car,1.98,.16,1.05,paint,0,1.02,1.72);box(car,1.78,.16,1.95,paint,0,1.78,-.18);
for(const x of [-.84,.84]){box(car,.11,.82,.12,paint,x,1.43,-1.02);box(car,.11,.82,.12,paint,x,1.43,.78);box(car,.11,.78,.12,paint,x,1.43,-.12)}
box(car,1.56,.54,.045,glass,0,1.47,-1.03);box(car,1.56,.54,.045,glass,0,1.47,.79);for(const x of [-.895,.895])box(car,.035,.5,1.55,glass,x,1.47,-.12);
box(car,1.95,.13,.13,chrome,0,.66,-2.31);box(car,1.95,.13,.13,chrome,0,.66,2.31);box(car,.85,.25,.055,chrome,0,.83,-2.32);
for(let i=0;i<5;i++)box(car,.035,.18,.025,chrome,-.32+i*.16,.83,-2.355);
const wheels=[];for(const x of [-1.04,1.04])for(const z of [-1.48,1.48]){const wg=new THREE.Group();wg.position.set(x,.47,z);car.add(wg);const tire=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.25,32),rubber);tire.rotation.z=Math.PI/2;tire.castShadow=true;wg.add(tire);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.235,.235,.265,24),chrome);hub.rotation.z=Math.PI/2;wg.add(hub);wheels.push(wg)}
for(const x of [-.78,.78]){box(car,.38,.25,.08,lamp,x,.88,-2.32);box(car,.36,.22,.08,tail,x,.86,2.32);box(car,.18,.13,.22,chrome,x*1.18,1.42,-.8);box(car,.18,.045,.035,chrome,x*1.02,1.25,.1)}
car.position.set(0,0,4);
const vehicleOptions=[
 {name:'پیکان',info:'ایران | سدان کلاسیک',color:0x0752b6,scale:[1,1,1]},
 {name:'سایپا پراید ۱۳۱',info:'سایپا | سدان شهری',color:0xc9cdd2,scale:[.91,.91,.91]},
 {name:'پژو ۴۰۵',info:'پژو | سدان خانوادگی',color:0x7d8992,scale:[1.04,1.02,1.05]},
 {name:'سمند LX',info:'ایران‌خودرو | سدان ملی',color:0x182b48,scale:[1.08,1.05,1.1]},
 {name:'تیبا ۲',info:'سایپا | هاچ‌بک شهری',color:0x9b3430,scale:[.94,.93,.95]}
];
let selectedVehicle=0,gameStarted=false,inspectYaw=0;
function chooseVehicle(i){
 selectedVehicle=(i+vehicleOptions.length)%vehicleOptions.length;
 const v=vehicleOptions[selectedVehicle];
 paint.color.setHex(v.color);car.scale.set(...v.scale);car.rotation.y=0;inspectYaw=0;
 document.querySelector('#vehicleName').textContent=v.name;
 document.querySelector('#vehicleInfo').textContent=v.info;
}
chooseVehicle(0);
document.querySelector('#prevCar').onclick=()=>chooseVehicle(selectedVehicle-1);
document.querySelector('#nextCar').onclick=()=>chooseVehicle(selectedVehicle+1);
document.querySelector('#rotateLeft').onclick=()=>{car.rotation.y-=.45;inspectYaw=car.rotation.y};
document.querySelector('#rotateRight').onclick=()=>{car.rotation.y+=.45;inspectYaw=car.rotation.y};
let inspectTouchX=null;
renderer.domElement.addEventListener('pointerdown',e=>{inspectTouchX=e.clientX});
renderer.domElement.addEventListener('pointerup',e=>{
 if(!gameStarted && inspectTouchX!==null){
  const dx=e.clientX-inspectTouchX;
  if(Math.abs(dx)>12){car.rotation.y+=dx*.012;inspectYaw=car.rotation.y}
 }
 inspectTouchX=null;
});

// Independent pedestrian model, separate from car group.
const person=new THREE.Group();scene.add(person);const skin=new THREE.MeshStandardMaterial({color:0xc58e68}),shirt=new THREE.MeshStandardMaterial({color:0x263e59}),pants=new THREE.MeshStandardMaterial({color:0x252a30}),shoe=new THREE.MeshStandardMaterial({color:0x17191c});
function ball(p,r,m,x,y,z){const o=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),m);o.position.set(x,y,z);o.castShadow=true;p.add(o);return o}
ball(person,.18,skin,0,1.58,0);const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.22,.48,4,8),shirt);torso.position.y=1.08;person.add(torso);
const legs=[];for(const x of [-.12,.12]){const g=new THREE.Group();g.position.set(x,.82,0);person.add(g);const l=new THREE.Mesh(new THREE.CapsuleGeometry(.075,.43,3,8),pants);l.position.y=-.24;g.add(l);box(person,.18,.09,.3,shoe,x,.12,-.04);legs.push(g)}
for(const s of [-1,1]){const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.055,.38,3,8),shirt);arm.position.set(s*.28,1.02,0);arm.rotation.z=s*.18;person.add(arm);ball(person,.065,skin,s*.3,.79,0)}
person.visible=false;person.position.set(2,0,4);ground.visible=false;road.visible=false;service.visible=false;showroom.visible=true;
let fuel=100,speed=0,driving=true,walkSpeed=0,steer=0,keys={},phase=0;const fuelText=document.querySelector('#fueltext'),fuelInner=document.querySelector('#fuelinner'),speedText=document.querySelector('#speedtext'),exitBtn=document.querySelector('#exitBtn'),toast=document.querySelector('#toast');
function msg(t){toast.textContent=t;toast.style.display='block';clearTimeout(msg.t);msg.t=setTimeout(()=>toast.style.display='none',1900)}
function setFuel(v){fuel=Math.max(0,Math.min(100,v));fuelText.textContent=Math.round(fuel)+'%';fuelInner.style.width=fuel+'%';fuelInner.style.background=fuel<20?'#f55':'#55d68b'}
function hold(id,k){const el=document.getElementById(id);const down=e=>{e.preventDefault();keys[k]=true;try{el.setPointerCapture(e.pointerId)}catch(_){}};const up=e=>{e.preventDefault();keys[k]=false};el.addEventListener('pointerdown',down,{passive:false});['pointerup','pointercancel','lostpointercapture'].forEach(v=>el.addEventListener(v,up,{passive:false}));el.addEventListener('contextmenu',e=>e.preventDefault())}
hold('gas','gas');hold('brake','brake');hold('left','left');hold('right','right');
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();keys[k]=true},{passive:false});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
document.querySelector('#start').onclick=()=>{
 gameStarted=true;document.querySelector('#overlay').style.display='none';document.querySelector('#hud').classList.remove('prestart');
 showroom.visible=false;ground.visible=true;road.visible=true;car.position.set(0,0,4);
 camera.position.set(0,5,12);camera.lookAt(0,1,0);
 msg('سفر شروع شد!'); 
};
function getIn(){driving=true;person.visible=false;speed=0;exitBtn.textContent='پیاده‌شدن';msg('سوار پیکان شدی')}
function getOut(){speed=0;driving=false;person.visible=true;person.position.set(car.position.x+2.25,0,car.position.z+.15);person.rotation.y=Math.PI/2;exitBtn.textContent='سوارشدن';msg('پیاده شدی؛ با گاز راه برو و با ◀ ▶ جهت را عوض کن')}
exitBtn.onclick=()=>{if(driving)getOut();else if(Math.hypot(person.position.x-car.position.x,person.position.z-car.position.z)<5)getIn();else msg('برای سوارشدن به ماشین نزدیک شو')};
document.querySelector('#garageBtn').onclick=()=>{speed=0;document.querySelector('#garage').style.display='flex'};document.querySelector('#closeGarage').onclick=()=>document.querySelector('#garage').style.display='none';document.querySelector('#refuel').onclick=()=>{setFuel(100);document.querySelector('#garage').style.display='none';msg('باک پر شد')};
const clock=new THREE.Clock();function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04),f=keys.gas||keys.w||keys.arrowup,b=keys.brake||keys.s||keys.arrowdown,L=keys.left||keys.a||keys.arrowleft,R=keys.right||keys.d||keys.arrowright;
if(gameStarted && driving){if(fuel>0){if(f)speed=Math.min(105,speed+27*dt);else speed=Math.max(0,speed-8*dt);if(b)speed=Math.max(0,speed-55*dt);const t=(L?-1:0)+(R?1:0);steer=THREE.MathUtils.damp(steer,t,5,dt);car.rotation.y=-steer*.22;car.position.x=THREE.MathUtils.clamp(car.position.x+steer*(speed*.012+.4)*dt,-4.3,4.3);wheels.forEach(w=>w.rotation.x-=speed*dt*.035);fuel=Math.max(0,fuel-(.012+speed*.00038)*dt);if(fuel===0){speed=0;msg('بنزین تمام شد؛ به تعمیرگاه برو')}}else speed=0}
else if(gameStarted){speed=0;const v=f?1:b?-1:0;walkSpeed=THREE.MathUtils.damp(walkSpeed,v*3.2,7,dt);const t=(L?-1:0)+(R?1:0);if(t)person.rotation.y=THREE.MathUtils.damp(person.rotation.y,t<0?Math.PI/2:-Math.PI/2,8,dt);const dir=new THREE.Vector3(Math.sin(person.rotation.y),0,-Math.cos(person.rotation.y));if(t)person.position.x+=t*2.2*dt;person.position.addScaledVector(dir,walkSpeed*dt);person.position.x=THREE.MathUtils.clamp(person.position.x,-8,8);person.position.z=THREE.MathUtils.clamp(person.position.z,-620,35);phase+=dt*(Math.abs(walkSpeed)>.2?8:1);legs[0].rotation.x=Math.sin(phase)*.55;legs[1].rotation.x=-Math.sin(phase)*.55;exitBtn.textContent=Math.hypot(person.position.x-car.position.x,person.position.z-car.position.z)<5?'سوارشدن':'نزدیک ماشین شو'}
const travel=driving?speed*dt/3.6:0;for(const d of dashes){d.position.z+=travel;if(d.position.z>12)d.position.z-=690}
if(!gameStarted){
 camera.position.lerp(new THREE.Vector3(0,5.2,12.5),.08);
 camera.lookAt(car.position.x,1.05,car.position.z-.2);
}else{
 const target=driving?car:person,offset=driving?new THREE.Vector3(0,4.1,9.5):new THREE.Vector3(0,3.5,6.5);
 camera.position.lerp(target.position.clone().add(offset),.09);
 camera.lookAt(target.position.x,target.position.y+1,target.position.z-4);
}speedText.textContent=Math.round(driving?speed:Math.abs(walkSpeed)*3.6);setFuel(fuel);renderer.render(scene,camera)}
animate();addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
