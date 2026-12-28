/**
 * SPORT SAVAR M – Upgraded Professional Build
 * Three.js mobile-first Iranian car simulator
 * Cars: individual procedural models (Peykan, Pride, 405, Samand, Tiba)
 * Fixes: pedestrian independence, iPhone Safari touch, reverse, suspension, wet road
 */

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

/* ------------------------------------------------------------------ */
/*  Global safety – kill text selection / context menu on iOS Safari  */
/* ------------------------------------------------------------------ */
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('selectstart', e => e.preventDefault());
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('gesturechange', e => e.preventDefault());
document.addEventListener('gestureend', e => e.preventDefault());

/* ------------------------------------------------------------------ */
/*  Renderer / Scene / Camera                                          */
/* ------------------------------------------------------------------ */
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb89a78);
scene.fog = new THREE.FogExp2(0xb89a78, 0.0058);

const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 700);
camera.position.set(0, 5.5, 14);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
  alpha: false
});
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.querySelector('#game').appendChild(renderer.domElement);

/* ------------------------------------------------------------------ */
/*  Lighting – low sunset                                              */
/* ------------------------------------------------------------------ */
const hemi = new THREE.HemisphereLight(0xd4e4f7, 0x6b4e35, 1.05);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xffb67a, 2.4);
sun.position.set(-38, 42, 28);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.near = 5;
sun.shadow.camera.far = 180;
sun.shadow.camera.left = -40;
sun.shadow.camera.right = 40;
sun.shadow.camera.top = 40;
sun.shadow.camera.bottom = -40;
sun.shadow.bias = -0.0004;
scene.add(sun);

const fill = new THREE.DirectionalLight(0x8eb4d8, 0.35);
fill.position.set(20, 15, -30);
scene.add(fill);

/* ------------------------------------------------------------------ */
/*  Procedural textures                                                */
/* ------------------------------------------------------------------ */
function makeNoiseTexture(baseHex, speckHex, density, size = 512) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const hex = baseHex.replace('#', '');
  const br = parseInt(hex.slice(0, 2), 16);
  const bg = parseInt(hex.slice(2, 4), 16);
  const bb = parseInt(hex.slice(4, 6), 16);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const broad = Math.sin(x * 0.032 + Math.sin(y * 0.019) * 2.2) * 6 +
                    Math.cos(y * 0.027 + x * 0.011) * 4.5;
      const mid = Math.sin(x * 0.17 + y * 0.12) * 3.2 + Math.cos(y * 0.21 - x * 0.09) * 2.1;
      const fine = (Math.random() - 0.5) * 22;
      const v = broad + mid + fine;
      img.data[i]     = Math.max(0, Math.min(255, br + v));
      img.data[i + 1] = Math.max(0, Math.min(255, bg + v));
      img.data[i + 2] = Math.max(0, Math.min(255, bb + v));
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  for (let i = 0; i < density; i++) {
    ctx.globalAlpha = 0.07 + Math.random() * 0.15;
    ctx.fillStyle = speckHex;
    ctx.beginPath();
    ctx.ellipse(
      Math.random() * size, Math.random() * size,
      Math.random() * 2.4 + 0.3, Math.random() * 1.6 + 0.25,
      Math.random() * Math.PI, 0, Math.PI * 2
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const dirtTex = makeNoiseTexture('#675744', '#c2a77e', 22000);
dirtTex.repeat.set(30, 60);

const asphaltTex = makeNoiseTexture('#2a2c2e', '#8a8a82', 28000);
asphaltTex.repeat.set(2.2, 80);

const wetAsphaltTex = makeNoiseTexture('#1e2022', '#6a6a65', 18000);
wetAsphaltTex.repeat.set(2.2, 80);

/* ------------------------------------------------------------------ */
/*  Ground / Road / Markings                                           */
/* ------------------------------------------------------------------ */
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(520, 760),
  new THREE.MeshStandardMaterial({
    map: dirtTex,
    bumpMap: dirtTex,
    bumpScale: 0.28,
    roughness: 1.0,
    metalness: 0.0
  })
);
ground.rotation.x = -Math.PI / 2;
ground.position.set(0, -0.18, -280);
ground.receiveShadow = true;
scene.add(ground);

const road = new THREE.Mesh(
  new THREE.PlaneGeometry(13.5, 760),
  new THREE.MeshStandardMaterial({
    map: asphaltTex,
    bumpMap: asphaltTex,
    bumpScale: 0.09,
    roughness: 0.92,
    metalness: 0.05
  })
);
road.rotation.x = -Math.PI / 2;
road.position.set(0, -0.08, -280);
road.receiveShadow = true;
scene.add(road);

/* Wet patches */
const wetPatches = [];
for (let i = 0; i < 7; i++) {
  const z = -80 - i * 95 + (Math.random() - 0.5) * 30;
  const patch = new THREE.Mesh(
    new THREE.PlaneGeometry(11 + Math.random() * 2, 18 + Math.random() * 12),
    new THREE.MeshPhysicalMaterial({
      map: wetAsphaltTex,
      roughness: 0.22,
      metalness: 0.35,
      clearcoat: 0.6,
      clearcoatRoughness: 0.15,
      transparent: true,
      opacity: 0.82
    })
  );
  patch.rotation.x = -Math.PI / 2;
  patch.position.set((Math.random() - 0.5) * 1.5, -0.05, z);
  patch.receiveShadow = true;
  scene.add(patch);
  wetPatches.push(patch);
}

/* Center dashed line */
const dashes = [];
for (let z = -640; z < 90; z += 16) {
  const d = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.04, 7),
    new THREE.MeshStandardMaterial({ color: 0xe8dfc0, roughness: 0.85 })
  );
  d.position.set(0, 0.02, z);
  scene.add(d);
  dashes.push(d);
}

/* Side white lines */
for (const x of [-6.4, 6.4]) {
  const line = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.03, 760),
    new THREE.MeshStandardMaterial({ color: 0xd8d0b8 })
  );
  line.position.set(x, 0.01, -280);
  scene.add(line);
}

/* ------------------------------------------------------------------ */
/*  Rocks & simple mountain silhouettes                                */
/* ------------------------------------------------------------------ */
const rockMat = new THREE.MeshStandardMaterial({
  color: 0x7a6a55,
  roughness: 0.95,
  metalness: 0.05
});
const rocks = [];
for (let i = 0; i < 85; i++) {
  const geo = new THREE.DodecahedronGeometry(0.9 + Math.random() * 3.8, 1);
  const r = new THREE.Mesh(geo, rockMat);
  const side = Math.random() < 0.5 ? -1 : 1;
  r.position.set(
    side * (11 + Math.random() * 55),
    Math.random() * 0.7,
    -Math.random() * 680
  );
  r.scale.set(
    1 + Math.random() * 1.6,
    0.65 + Math.random() * 1.9,
    1 + Math.random() * 2.1
  );
  r.rotation.set(Math.random() * 2, Math.random() * 2, Math.random() * 2);
  r.castShadow = true;
  r.receiveShadow = true;
  scene.add(r);
  rocks.push(r);
}

/* Distant mountain silhouettes */
const mountainMat = new THREE.MeshStandardMaterial({
  color: 0x5c4e3f,
  roughness: 1,
  flatShading: true
});
for (let i = 0; i < 14; i++) {
  const h = 18 + Math.random() * 32;
  const w = 28 + Math.random() * 40;
  const m = new THREE.Mesh(
    new THREE.ConeGeometry(w * 0.55, h, 5 + Math.floor(Math.random() * 3)),
    mountainMat
  );
  const side = i % 2 === 0 ? -1 : 1;
  m.position.set(side * (70 + Math.random() * 90), h * 0.42, -120 - i * 45);
  m.rotation.y = Math.random() * Math.PI;
  scene.add(m);
}

/* ------------------------------------------------------------------ */
/*  Workshop / Showroom environment                                    */
/* ------------------------------------------------------------------ */
const showroom = new THREE.Group();
scene.add(showroom);

const garageMetal = new THREE.MeshStandardMaterial({ color: 0x4e5d6d, metalness: 0.5, roughness: 0.5 });
const garageYellow = new THREE.MeshStandardMaterial({ color: 0xd4a73a, metalness: 0.2, roughness: 0.6 });
const garageFloorMat = new THREE.MeshStandardMaterial({ color: 0x2e353c, roughness: 0.8 });
const garageWallMat = new THREE.MeshStandardMaterial({ color: 0x1e2a35, roughness: 0.9 });

/* Floor */
const gFloor = new THREE.Mesh(new THREE.PlaneGeometry(28, 32), garageFloorMat);
gFloor.rotation.x = -Math.PI / 2;
gFloor.position.set(0, -0.1, 2);
showroom.add(gFloor);

/* Walls */
const backW = new THREE.Mesh(new THREE.BoxGeometry(28, 9, 0.4), garageWallMat);
backW.position.set(0, 4.2, -13);
showroom.add(backW);
for (const gx of [-14, 14]) {
  const side = new THREE.Mesh(new THREE.BoxGeometry(0.4, 9, 32), garageWallMat);
  side.position.set(gx, 4.2, 2);
  showroom.add(side);
}

/* Ceiling + lights */
const ceil = new THREE.Mesh(
  new THREE.BoxGeometry(28, 0.35, 32),
  new THREE.MeshStandardMaterial({ color: 0x15202a, roughness: 0.9 })
);
ceil.position.set(0, 8.5, 2);
showroom.add(ceil);

for (const x of [-7, 0, 7]) {
  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.1, 0.5),
    new THREE.MeshStandardMaterial({ color: 0xe8f4ff, emissive: 0x8ecfff, emissiveIntensity: 1.8 })
  );
  strip.position.set(x, 8.3, -1);
  showroom.add(strip);
  const pl = new THREE.PointLight(0xb5dbff, 18, 20);
  pl.position.set(x, 7.2, -1);
  showroom.add(pl);
}

/* Lift posts + cabinets */
for (const x of [-9.2, 9.2]) {
  const lift = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.2, 9), garageYellow);
  lift.position.set(x, 0.05, 1);
  showroom.add(lift);
  for (const z of [-2.5, 4]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.5, 0.4), garageMetal);
    post.position.set(x, 0.8, z);
    showroom.add(post);
  }
}
for (const x of [-7.5, 7.5]) {
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.6, 0.9), garageMetal);
  cab.position.set(x, 1.3, -9);
  showroom.add(cab);
}

/* Service bay outside (visible on road) */
const service = new THREE.Group();
service.position.set(18, 0, -42);
scene.add(service);
const wallMat = new THREE.MeshStandardMaterial({ color: 0xd4c4a8, roughness: 0.9 });
const redMat = new THREE.MeshStandardMaterial({ color: 0x9a2e24 });
function boxMesh(parent, w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
boxMesh(service, 14, 0.3, 10, new THREE.MeshStandardMaterial({ color: 0x6a7070 }), 0, 0.15, 0);
boxMesh(service, 10, 3.4, 0.4, wallMat, 0, 1.9, -4.5);
boxMesh(service, 11, 0.35, 1.3, redMat, 0, 3.7, -4.3);

/* ------------------------------------------------------------------ */
/*  Vehicle factory – unique procedural models                         */
/* ------------------------------------------------------------------ */
const chromeMat = new THREE.MeshStandardMaterial({ color: 0xc5ced2, metalness: 0.9, roughness: 0.18 });
const rubberMat = new THREE.MeshStandardMaterial({ color: 0x141618, roughness: 1 });
const glassMat = new THREE.MeshPhysicalMaterial({
  color: 0x1a2e3d,
  metalness: 0.15,
  roughness: 0.1,
  transmission: 0.15,
  transparent: true,
  opacity: 0.75
});
const lampMat = new THREE.MeshStandardMaterial({ color: 0xffe8b0, emissive: 0x665020, emissiveIntensity: 0.6 });
const tailMat = new THREE.MeshStandardMaterial({ color: 0xb01e18, emissive: 0x3a0805, emissiveIntensity: 0.5 });

function createWheel() {
  const g = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.24, 28), rubberMat);
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  g.add(tire);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.26, 18), chromeMat);
  hub.rotation.z = Math.PI / 2;
  g.add(hub);
  // Simple rim spokes
  for (let i = 0; i < 5; i++) {
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.18, 0.03),
      chromeMat
    );
    spoke.position.set(0, 0, 0);
    spoke.rotation.z = (i / 5) * Math.PI * 2;
    hub.add(spoke);
  }
  return g;
}

/**
 * Build a more distinctive body for each Iranian car.
 * Returns { group, wheels[], paintMat }
 */
function buildCar(type) {
  const group = new THREE.Group();
  const wheels = [];
  let paintMat, bodyW, bodyH, bodyL, cabinH, cabinL, cabinZ, wheelBase, wheelY;

  switch (type) {
    case 'peykan': // classic tall boxy sedan
      paintMat = new THREE.MeshPhysicalMaterial({
        color: 0x0752b6, metalness: 0.65, roughness: 0.28,
        clearcoat: 0.9, clearcoatRoughness: 0.15
      });
      bodyW = 2.05; bodyH = 0.58; bodyL = 4.6;
      cabinH = 0.72; cabinL = 2.15; cabinZ = -0.15;
      wheelBase = 1.52; wheelY = 0.46;
      break;
    case 'pride': // small compact sedan
      paintMat = new THREE.MeshPhysicalMaterial({
        color: 0xc8ccd1, metalness: 0.55, roughness: 0.35,
        clearcoat: 0.7, clearcoatRoughness: 0.2
      });
      bodyW = 1.88; bodyH = 0.52; bodyL = 4.15;
      cabinH = 0.68; cabinL = 1.95; cabinZ = -0.1;
      wheelBase = 1.38; wheelY = 0.42;
      break;
    case '405': // longer family sedan
      paintMat = new THREE.MeshPhysicalMaterial({
        color: 0x7a8790, metalness: 0.6, roughness: 0.3,
        clearcoat: 0.85, clearcoatRoughness: 0.18
      });
      bodyW = 2.12; bodyH = 0.55; bodyL = 4.85;
      cabinH = 0.7; cabinL = 2.25; cabinZ = -0.2;
      wheelBase = 1.58; wheelY = 0.45;
      break;
    case 'samand': // modern national sedan – longer & lower
      paintMat = new THREE.MeshPhysicalMaterial({
        color: 0x182b48, metalness: 0.7, roughness: 0.25,
        clearcoat: 1.0, clearcoatRoughness: 0.12
      });
      bodyW = 2.15; bodyH = 0.54; bodyL = 4.95;
      cabinH = 0.68; cabinL = 2.3; cabinZ = -0.18;
      wheelBase = 1.62; wheelY = 0.44;
      break;
    case 'tiba': // hatchback – shorter rear
      paintMat = new THREE.MeshPhysicalMaterial({
        color: 0x9b3430, metalness: 0.58, roughness: 0.32,
        clearcoat: 0.8, clearcoatRoughness: 0.18
      });
      bodyW = 1.92; bodyH = 0.53; bodyL = 4.05;
      cabinH = 0.7; cabinL = 2.05; cabinZ = 0.05;
      wheelBase = 1.4; wheelY = 0.43;
      break;
    default:
      paintMat = new THREE.MeshPhysicalMaterial({ color: 0x333, metalness: 0.5, roughness: 0.4 });
      bodyW = 2; bodyH = 0.55; bodyL = 4.5;
      cabinH = 0.7; cabinL = 2.1; cabinZ = -0.1;
      wheelBase = 1.5; wheelY = 0.45;
  }

  // Main body
  boxMesh(group, bodyW, bodyH, bodyL, paintMat, 0, 0.78, 0);
  // Front & rear overhangs (hood / trunk)
  boxMesh(group, bodyW * 0.98, bodyH * 0.28, bodyL * 0.24, paintMat, 0, 1.0, -bodyL * 0.38);
  boxMesh(group, bodyW * 0.96, bodyH * 0.26, bodyL * 0.22, paintMat, 0, 0.98, bodyL * 0.38);
  // Cabin
  boxMesh(group, bodyW * 0.88, cabinH * 0.55, cabinL, paintMat, 0, 1.15 + cabinH * 0.2, cabinZ);

  // Pillars
  for (const x of [-bodyW * 0.42, bodyW * 0.42]) {
    boxMesh(group, 0.1, cabinH * 0.75, 0.12, paintMat, x, 1.35, cabinZ - cabinL * 0.35);
    boxMesh(group, 0.1, cabinH * 0.75, 0.12, paintMat, x, 1.35, cabinZ + cabinL * 0.32);
  }

  // Windows
  boxMesh(group, bodyW * 0.78, cabinH * 0.48, 0.04, glassMat, 0, 1.42, cabinZ - cabinL * 0.38); // front
  boxMesh(group, bodyW * 0.78, cabinH * 0.48, 0.04, glassMat, 0, 1.42, cabinZ + cabinL * 0.35); // rear
  for (const x of [-bodyW * 0.44, bodyW * 0.44]) {
    boxMesh(group, 0.04, cabinH * 0.45, cabinL * 0.7, glassMat, x, 1.4, cabinZ);
  }

  // Bumpers
  boxMesh(group, bodyW * 0.96, 0.14, 0.14, chromeMat, 0, 0.65, -bodyL * 0.51);
  boxMesh(group, bodyW * 0.96, 0.14, 0.14, chromeMat, 0, 0.65, bodyL * 0.51);

  // Grille detail (front)
  boxMesh(group, bodyW * 0.42, 0.22, 0.06, chromeMat, 0, 0.82, -bodyL * 0.515);

  // Headlights
  for (const x of [-bodyW * 0.36, bodyW * 0.36]) {
    boxMesh(group, 0.36, 0.22, 0.08, lampMat, x, 0.88, -bodyL * 0.515);
  }
  // Taillights
  for (const x of [-bodyW * 0.34, bodyW * 0.34]) {
    boxMesh(group, 0.34, 0.2, 0.08, tailMat, x, 0.86, bodyL * 0.515);
  }

  // Side mirrors
  for (const x of [-bodyW * 0.52, bodyW * 0.52]) {
    boxMesh(group, 0.16, 0.1, 0.2, chromeMat, x, 1.35, cabinZ - cabinL * 0.25);
  }

  // Wheels
  for (const x of [-bodyW * 0.52, bodyW * 0.52]) {
    for (const z of [-wheelBase, wheelBase]) {
      const w = createWheel();
      w.position.set(x, wheelY, z);
      group.add(w);
      wheels.push(w);
    }
  }

  // Exhaust (simple)
  boxMesh(group, 0.08, 0.08, 0.25, chromeMat, bodyW * 0.3, 0.28, bodyL * 0.48);

  group.userData = { type, paintMat, wheels };
  return group;
}

/* Vehicle catalog */
const VEHICLE_DEFS = [
  {
    id: 'peykan',
    name: 'پیکان',
    info: 'ایران | سدان کلاسیک',
    power: '۱.۶ لیتر',
    fuel: 'متوسط',
    year: '۱۳۴۶–۱۳۸۳',
    color: 0x0752b6
  },
  {
    id: 'pride',
    name: 'سایپا پراید ۱۳۱',
    info: 'سایپا | سدان شهری',
    power: '۱.۳ لیتر',
    fuel: 'کم‌مصرف',
    year: '۱۳۷۲–اکنون',
    color: 0xc8ccd1
  },
  {
    id: '405',
    name: 'پژو ۴۰۵',
    info: 'پژو | سدان خانوادگی',
    power: '۱.۸ لیتر',
    fuel: 'متوسط',
    year: '۱۳۶۸–اکنون',
    color: 0x7a8790
  },
  {
    id: 'samand',
    name: 'سمند LX',
    info: 'ایران‌خودرو | سدان ملی',
    power: '۱.۸ لیتر',
    fuel: 'متوسط',
    year: '۱۳۸۱–اکنون',
    color: 0x182b48
  },
  {
    id: 'tiba',
    name: 'تیبا ۲',
    info: 'سایپا | هاچ‌بک شهری',
    power: '۱.۵ لیتر',
    fuel: 'کم‌مصرف',
    year: '۱۳۸۷–اکنون',
    color: 0x9b3430
  }
];

const carInstances = VEHICLE_DEFS.map(d => {
  const c = buildCar(d.id);
  c.visible = false;
  scene.add(c);
  return c;
});

let selectedIndex = 0;
let activeCar = carInstances[0];
activeCar.visible = true;
activeCar.position.set(0, 0, 4);

/* ------------------------------------------------------------------ */
/*  Pedestrian – fully independent object                              */
/* ------------------------------------------------------------------ */
const person = new THREE.Group();
scene.add(person);

const skinMat = new THREE.MeshStandardMaterial({ color: 0xc58e68 });
const shirtMat = new THREE.MeshStandardMaterial({ color: 0x263e59 });
const pantsMat = new THREE.MeshStandardMaterial({ color: 0x252a30 });
const shoeMat = new THREE.MeshStandardMaterial({ color: 0x17191c });

function sphere(parent, r, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  parent.add(m);
  return m;
}

sphere(person, 0.17, skinMat, 0, 1.55, 0); // head
const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.46, 4, 8), shirtMat);
torso.position.y = 1.05;
person.add(torso);

const legs = [];
for (const x of [-0.11, 0.11]) {
  const legG = new THREE.Group();
  legG.position.set(x, 0.78, 0);
  person.add(legG);
  const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.42, 3, 8), pantsMat);
  leg.position.y = -0.22;
  legG.add(leg);
  boxMesh(person, 0.16, 0.08, 0.28, shoeMat, x, 0.1, -0.03);
  legs.push(legG);
}
for (const s of [-1, 1]) {
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.36, 3, 8), shirtMat);
  arm.position.set(s * 0.27, 1.0, 0);
  arm.rotation.z = s * 0.2;
  person.add(arm);
  sphere(person, 0.06, skinMat, s * 0.29, 0.76, 0);
}

person.visible = false;
person.position.set(2.4, 0, 4);

/* ------------------------------------------------------------------ */
/*  State                                                              */
/* ------------------------------------------------------------------ */
let gameStarted = false;
let driving = true;
let fuel = 100;
let speed = 0;          // km/h
let steer = 0;
let walkSpeed = 0;
let walkPhase = 0;
let inspectYaw = 0;
let cameraZoom = 12.5;
let soundEnabled = true;
let shadowsEnabled = true;
let quality = 'medium';

const keys = {};

/* ------------------------------------------------------------------ */
/*  DOM helpers                                                        */
/* ------------------------------------------------------------------ */
const $ = id => document.getElementById(id);
const fuelText = $('fueltext');
const fuelInner = $('fuelinner');
const speedText = $('speedtext');
const exitBtn = $('exitBtn');
const toast = $('toast');
const hud = $('hud');

function showToast(msg, ms = 2000) {
  toast.textContent = msg;
  toast.style.display = 'block';
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => { toast.style.display = 'none'; }, ms);
}

function setFuel(v) {
  fuel = Math.max(0, Math.min(100, v));
  fuelText.textContent = Math.round(fuel) + '%';
  fuelInner.style.width = fuel + '%';
  fuelInner.style.background = fuel < 18 ? '#f55' : fuel < 40 ? '#e0b040' : '#55d68b';
}

function updateVehicleUI() {
  const d = VEHICLE_DEFS[selectedIndex];
  $('vehicleName').textContent = d.name;
  $('vehicleInfo').textContent = d.info;
  $('specPower').textContent = 'قدرت: ' + d.power;
  $('specFuel').textContent = 'مصرف: ' + d.fuel;
  $('specYear').textContent = 'سال: ' + d.year;
}

/* ------------------------------------------------------------------ */
/*  Pointer-safe hold buttons (iPhone Safari fix)                      */
/* ------------------------------------------------------------------ */
function bindHold(id, key) {
  const el = $(id);
  if (!el) return;

  const down = e => {
    e.preventDefault();
    e.stopPropagation();
    keys[key] = true;
    try { el.setPointerCapture(e.pointerId); } catch (_) {}
  };
  const up = e => {
    e.preventDefault();
    e.stopPropagation();
    keys[key] = false;
    try { el.releasePointerCapture(e.pointerId); } catch (_) {}
  };

  el.addEventListener('pointerdown', down, { passive: false });
  ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave'].forEach(ev => {
    el.addEventListener(ev, up, { passive: false });
  });
  el.addEventListener('contextmenu', e => e.preventDefault());
}

bindHold('gas', 'gas');
bindHold('brake', 'brake');
bindHold('left', 'left');
bindHold('right', 'right');

/* Keyboard fallback */
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) {
    e.preventDefault();
  }
  keys[k] = true;
}, { passive: false });
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

/* ------------------------------------------------------------------ */
/*  Inspection drag / pinch zoom                                       */
/* ------------------------------------------------------------------ */
let inspectPointer = null;
let lastPinchDist = 0;

renderer.domElement.addEventListener('pointerdown', e => {
  if (gameStarted) return;
  if (e.pointerType === 'touch' && e.isPrimary === false) return;
  inspectPointer = { x: e.clientX, y: e.clientY, id: e.pointerId };
  try { renderer.domElement.setPointerCapture(e.pointerId); } catch (_) {}
}, { passive: false });

renderer.domElement.addEventListener('pointermove', e => {
  if (gameStarted || !inspectPointer || e.pointerId !== inspectPointer.id) return;
  const dx = e.clientX - inspectPointer.x;
  inspectYaw += dx * 0.008;
  activeCar.rotation.y = inspectYaw;
  inspectPointer.x = e.clientX;
  inspectPointer.y = e.clientY;
}, { passive: false });

renderer.domElement.addEventListener('pointerup', e => {
  if (inspectPointer && e.pointerId === inspectPointer.id) {
    inspectPointer = null;
    try { renderer.domElement.releasePointerCapture(e.pointerId); } catch (_) {}
  }
});
renderer.domElement.addEventListener('pointercancel', () => { inspectPointer = null; });

/* Simple pinch zoom for inspection */
renderer.domElement.addEventListener('touchstart', e => {
  if (gameStarted || e.touches.length !== 2) return;
  const dx = e.touches[0].clientX - e.touches[1].clientX;
  const dy = e.touches[0].clientY - e.touches[1].clientY;
  lastPinchDist = Math.hypot(dx, dy);
}, { passive: false });

renderer.domElement.addEventListener('touchmove', e => {
  if (gameStarted || e.touches.length !== 2) return;
  e.preventDefault();
  const dx = e.touches[0].clientX - e.touches[1].clientX;
  const dy = e.touches[0].clientY - e.touches[1].clientY;
  const dist = Math.hypot(dx, dy);
  if (lastPinchDist > 0) {
    const delta = (lastPinchDist - dist) * 0.02;
    cameraZoom = THREE.MathUtils.clamp(cameraZoom + delta, 7, 18);
  }
  lastPinchDist = dist;
}, { passive: false });

/* ------------------------------------------------------------------ */
/*  Screen management                                                  */
/* ------------------------------------------------------------------ */
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const el = $(id);
  if (el) el.classList.add('active');
}

function enterGarageMode() {
  gameStarted = false;
  driving = true;
  showroom.visible = true;
  ground.visible = false;
  road.visible = false;
  service.visible = false;
  wetPatches.forEach(p => p.visible = false);
  rocks.forEach(r => r.visible = false);
  person.visible = false;
  activeCar.visible = true;
  activeCar.position.set(0, 0, 4);
  activeCar.rotation.y = inspectYaw;
  hud.classList.remove('visible');
  showScreen('garageScreen');
  updateVehicleUI();
}

function startDriving() {
  gameStarted = true;
  driving = true;
  showroom.visible = false;
  ground.visible = true;
  road.visible = true;
  service.visible = true;
  wetPatches.forEach(p => p.visible = true);
  rocks.forEach(r => r.visible = true);
  person.visible = false;
  activeCar.position.set(0, 0, 4);
  activeCar.rotation.y = 0;
  inspectYaw = 0;
  speed = 0;
  steer = 0;
  setFuel(100);
  showScreen(null);
  hud.classList.add('visible');
  camera.position.set(0, 5, 13);
  showToast('سفر شروع شد! 🚗');
}

/* ------------------------------------------------------------------ */
/*  Enter / Exit vehicle – critical independence fix                   */
/* ------------------------------------------------------------------ */
function getOut() {
  if (!driving) return;
  speed = 0;
  driving = false;

  // Freeze car exactly where it is – no parenting, no shared transform
  const cx = activeCar.position.x;
  const cz = activeCar.position.z;
  const cy = activeCar.position.y;

  person.visible = true;
  person.position.set(cx + 2.35, 0, cz + 0.2);
  person.rotation.y = Math.PI / 2;
  walkSpeed = 0;
  walkPhase = 0;

  exitBtn.textContent = 'سوارشدن';
  showToast('پیاده شدی. با گاز راه برو، با ◀ ▶ جهت عوض کن');
}

function getIn() {
  if (driving) return;
  const dist = Math.hypot(
    person.position.x - activeCar.position.x,
    person.position.z - activeCar.position.z
  );
  if (dist > 5.5) {
    showToast('برای سوار شدن نزدیک‌تر شو');
    return;
  }
  driving = true;
  person.visible = false;
  speed = 0;
  walkSpeed = 0;
  exitBtn.textContent = 'پیاده‌شدن';
  showToast('سوار شدی');
}

exitBtn.addEventListener('click', e => {
  e.preventDefault();
  if (driving) getOut();
  else getIn();
});

/* ------------------------------------------------------------------ */
/*  Garage / Repair                                                    */
/* ------------------------------------------------------------------ */
$('garageBtn').addEventListener('click', e => {
  e.preventDefault();
  speed = 0;
  $('condText').textContent = fuel > 30 ? 'سالم' : 'نیاز به رسیدگی';
  $('repairFuel').textContent = Math.round(fuel) + '%';
  showScreen('repairModal');
});

$('closeRepair').addEventListener('click', () => {
  showScreen(null);
  hud.classList.add('visible');
});

$('refuelBtn').addEventListener('click', () => {
  setFuel(100);
  showScreen(null);
  hud.classList.add('visible');
  showToast('باک پر و ماشین تعمیر شد ✓');
});

$('changeCarBtn').addEventListener('click', () => {
  enterGarageMode();
});

/* ------------------------------------------------------------------ */
/*  Main menu & garage navigation                                      */
/* ------------------------------------------------------------------ */
$('btnStart').addEventListener('click', () => enterGarageMode());
$('btnGarage').addEventListener('click', () => enterGarageMode());
$('btnBackMenu').addEventListener('click', () => {
  showScreen('mainMenu');
  showroom.visible = true;
  ground.visible = false;
  road.visible = false;
});
$('btnDrive').addEventListener('click', () => startDriving());

$('prevCar').addEventListener('click', () => chooseVehicle(selectedIndex - 1));
$('nextCar').addEventListener('click', () => chooseVehicle(selectedIndex + 1));
$('rotateLeft').addEventListener('click', () => {
  inspectYaw -= 0.5;
  activeCar.rotation.y = inspectYaw;
});
$('rotateRight').addEventListener('click', () => {
  inspectYaw += 0.5;
  activeCar.rotation.y = inspectYaw;
});
$('zoomIn').addEventListener('click', () => { cameraZoom = Math.max(7, cameraZoom - 1.2); });
$('zoomOut').addEventListener('click', () => { cameraZoom = Math.min(18, cameraZoom + 1.2); });

function chooseVehicle(i) {
  carInstances[selectedIndex].visible = false;
  selectedIndex = (i + VEHICLE_DEFS.length) % VEHICLE_DEFS.length;
  activeCar = carInstances[selectedIndex];
  activeCar.visible = true;
  activeCar.position.set(0, 0, 4);
  activeCar.rotation.y = inspectYaw;
  updateVehicleUI();
}
updateVehicleUI();

/* Settings */
$('btnSettings').addEventListener('click', () => {
  $('settingsModal').classList.add('open');
});
$('closeSettings').addEventListener('click', () => {
  $('settingsModal').classList.remove('open');
});

$('toggleSound').addEventListener('click', function () {
  soundEnabled = !soundEnabled;
  this.classList.toggle('on', soundEnabled);
  $('btnSoundToggle').textContent = 'صدا: ' + (soundEnabled ? 'روشن' : 'خاموش');
});
$('btnSoundToggle').addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  $('toggleSound').classList.toggle('on', soundEnabled);
  $('btnSoundToggle').textContent = 'صدا: ' + (soundEnabled ? 'روشن' : 'خاموش');
});

$('toggleShadows').addEventListener('click', function () {
  shadowsEnabled = !shadowsEnabled;
  this.classList.toggle('on', shadowsEnabled);
  renderer.shadowMap.enabled = shadowsEnabled;
  sun.castShadow = shadowsEnabled;
});

$('qualitySelect').addEventListener('change', e => {
  quality = e.target.value;
  if (quality === 'low') {
    renderer.setPixelRatio(1);
    sun.shadow.mapSize.set(512, 512);
  } else if (quality === 'medium') {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    sun.shadow.mapSize.set(1024, 1024);
  } else {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    sun.shadow.mapSize.set(1536, 1536);
  }
});

/* ------------------------------------------------------------------ */
/*  Simple engine sound (Web Audio oscillator – no external file)      */
/* ------------------------------------------------------------------ */
let audioCtx = null;
let engineOsc = null;
let engineGain = null;

function initAudio() {
  if (audioCtx) return;
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = audioCtx.createOscillator();
    engineGain = audioCtx.createGain();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 45;
    engineGain.gain.value = 0;
    engineOsc.connect(engineGain);
    engineGain.connect(audioCtx.destination);
    engineOsc.start();
  } catch (_) {}
}

function updateEngineSound() {
  if (!soundEnabled || !engineOsc || !engineGain) return;
  if (driving && speed > 1) {
    engineGain.gain.setTargetAtTime(0.04 + speed * 0.0008, audioCtx.currentTime, 0.08);
    engineOsc.frequency.setTargetAtTime(40 + speed * 1.8, audioCtx.currentTime, 0.08);
  } else {
    engineGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.12);
  }
}

/* Resume audio on first user gesture */
['pointerdown', 'touchstart', 'click'].forEach(ev => {
  document.addEventListener(ev, () => { initAudio(); }, { once: true });
});

/* ------------------------------------------------------------------ */
/*  Main loop                                                          */
/* ------------------------------------------------------------------ */
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.045);

  const gas = keys.gas || keys.w || keys.arrowup || keys[' '];
  const brake = keys.brake || keys.s || keys.arrowdown;
  const left = keys.left || keys.a || keys.arrowleft;
  const right = keys.right || keys.d || keys.arrowright;

  if (gameStarted && driving) {
    if (fuel > 0) {
      // Acceleration / braking / reverse
      if (gas) {
        if (speed >= -2) speed = Math.min(118, speed + 32 * dt);
        else speed += 45 * dt; // accelerate out of reverse
      } else {
        // natural drag
        if (speed > 0) speed = Math.max(0, speed - 9 * dt);
        else if (speed < 0) speed = Math.min(0, speed + 12 * dt);
      }
      if (brake) {
        if (speed > 0.5) speed = Math.max(0, speed - 58 * dt);
        else if (speed < -0.5) speed = Math.min(0, speed + 50 * dt);
        else {
          // hold brake from standstill → reverse
          speed = Math.max(-32, speed - 28 * dt);
        }
      }

      // Steering – stronger at low speed
      const turnInput = (left ? -1 : 0) + (right ? 1 : 0);
      const steerFactor = THREE.MathUtils.clamp(1.15 - Math.abs(speed) / 140, 0.35, 1.15);
      steer = THREE.MathUtils.damp(steer, turnInput * steerFactor, 6, dt);

      activeCar.rotation.y = -steer * 0.28;
      const moveX = steer * (Math.abs(speed) * 0.014 + 0.55) * dt * Math.sign(speed || 1);
      activeCar.position.x = THREE.MathUtils.clamp(activeCar.position.x + moveX, -5.2, 5.2);

      // Forward movement along local -Z of the road (simplified for infinite road)
      // We keep the world mostly static and scroll the dashes + relative feel
      // Real position Z advances for camera/person distance checks
      const travelZ = (speed * dt) / 3.6; // m/s approx
      activeCar.position.z -= travelZ * 0.15; // slow world advance so open world feels longer

      // Wheel spin
      const spin = speed * dt * 0.038;
      activeCar.userData.wheels.forEach(w => { w.rotation.x -= spin; });

      // Simple suspension bob
      const bob = Math.sin(performance.now() * 0.008 + speed * 0.02) * Math.min(speed * 0.0012, 0.04);
      activeCar.position.y = bob;

      // Fuel
      fuel = Math.max(0, fuel - (0.011 + Math.abs(speed) * 0.00042) * dt);
      if (fuel <= 0) {
        speed = 0;
        showToast('بنزین تمام شد! به تعمیرگاه برو');
      }
    } else {
      speed = 0;
    }
  } else if (gameStarted && !driving) {
    // Pedestrian – completely independent
    speed = 0;
    const forward = gas ? 1 : brake ? -1 : 0;
    walkSpeed = THREE.MathUtils.damp(walkSpeed, forward * 3.4, 8, dt);

    const turn = (left ? -1 : 0) + (right ? 1 : 0);
    if (turn) {
      person.rotation.y = THREE.MathUtils.damp(
        person.rotation.y,
        turn < 0 ? Math.PI / 2 : -Math.PI / 2,
        9, dt
      );
    }

    const dir = new THREE.Vector3(
      Math.sin(person.rotation.y),
      0,
      -Math.cos(person.rotation.y)
    );
    person.position.addScaledVector(dir, walkSpeed * dt);
    if (turn) person.position.x += turn * 2.0 * dt;

    // Clamp to playable area
    person.position.x = THREE.MathUtils.clamp(person.position.x, -9, 9);
    person.position.z = THREE.MathUtils.clamp(person.position.z, -650, 40);

    // Walk cycle
    walkPhase += dt * (Math.abs(walkSpeed) > 0.25 ? 9 : 1.2);
    legs[0].rotation.x = Math.sin(walkPhase) * 0.55;
    legs[1].rotation.x = -Math.sin(walkPhase) * 0.55;

    const distToCar = Math.hypot(
      person.position.x - activeCar.position.x,
      person.position.z - activeCar.position.z
    );
    exitBtn.textContent = distToCar < 5.5 ? 'سوارشدن' : 'نزدیک ماشین شو';
  }

  // Scroll road dashes
  const travel = (driving ? speed : 0) * dt / 3.6;
  for (const d of dashes) {
    d.position.z += travel * 0.85;
    if (d.position.z > 20) d.position.z -= 720;
  }

  // Camera
  if (!gameStarted) {
    // Inspection camera
    const target = new THREE.Vector3(
      Math.sin(inspectYaw * 0.3) * 1.5,
      4.8,
      cameraZoom
    );
    camera.position.lerp(target, 0.08);
    camera.lookAt(activeCar.position.x, 1.1, activeCar.position.z);
  } else {
    const targetObj = driving ? activeCar : person;
    const offset = driving
      ? new THREE.Vector3(0, 4.0, 9.8)
      : new THREE.Vector3(0, 3.4, 6.2);
    const desired = targetObj.position.clone().add(offset);
    camera.position.lerp(desired, 0.1);
    camera.lookAt(
      targetObj.position.x,
      targetObj.position.y + 1.05,
      targetObj.position.z - 3.5
    );
  }

  speedText.textContent = Math.round(driving ? Math.abs(speed) : Math.abs(walkSpeed) * 3.6);
  setFuel(fuel);
  updateEngineSound();

  renderer.render(scene, camera);
}

animate();

/* Resize */
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

/* Initial visibility */
showroom.visible = true;
ground.visible = false;
road.visible = false;
service.visible = false;
wetPatches.forEach(p => p.visible = false);
rocks.forEach(r => r.visible = false);
