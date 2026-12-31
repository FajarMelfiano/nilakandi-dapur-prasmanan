import * as THREE from 'three';

/* Nilakandi Dapur Prasmanan — environment 3D sungguhan (Three.js WebGL).
   Kamera scrub mengikuti posisi scroll: fasad -> pintu -> interior dapur ->
   papan paket -> meja prasmanan -> struk. Semua geometri dibangun di kode. */

const WA_NUMBER = '6281331251011';
const PACKAGES = [
  {id:'paket-a', name:'Paket A · Nasi Kotak', contents:'nasi, lauk utama, sayur, sambal, kerupuk, buah (isi contoh)', unit:'box', price:25000, img:'img/nasikotak.jpg', alt:'Foto ilustrasi nasi kotak, isi contoh'},
  {id:'paket-b', name:'Paket B · Prasmanan', contents:'nasi, dua lauk, sayur, sambal, kerupuk, buah, air mineral (isi contoh)', unit:'tamu', price:45000, img:'img/prasmanan.jpg', alt:'Foto ilustrasi meja prasmanan, isi contoh'},
  {id:'paket-c', name:'Paket C · Tumpeng', contents:'nasi kuning dan lauk pendamping untuk syukuran (isi contoh)', unit:'tumpeng', price:350000, img:'img/tumpeng.jpg', alt:'Foto ilustrasi tumpeng, isi contoh'}
];
const state = {qty:{'paket-a':0,'paket-b':0,'paket-c':0}, guests:null, name:'', date:'', note:''};
const $ = s => document.querySelector(s);
const rp = n => 'Rp' + n.toLocaleString('id-ID');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const params = new URLSearchParams(location.search);

/* ---------- palet ---------- */
const C = {
  hijauTua:0x14532d, hijau:0x1e6b3a, hijauMuda:0x2e8b4f, merah:0xb3372a, merahHangat:0xcf4a32,
  krem:0xf7ecd7, kertas:0xfff8ea, kuning:0xe8a812, kuningMuda:0xf2c14e, kayu:0x6b4226,
  kayuGelap:0x54331d, arang:0x201914, metal:0xb9bec4, metalGelap:0x8a8f94, bambu:0xc99a5b,
  daun:0x2f7d3a, langit:0x9fd3e8
};
const mat = (color, opts={}) => new THREE.MeshStandardMaterial({color, roughness:.85, metalness:0, flatShading:true, ...opts});

/* ---------- tekstur canvas ---------- */
function canvasTex(w,h,draw,repeat){
  const c=document.createElement('canvas'); c.width=w; c.height=h;
  draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4;
  if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(repeat[0],repeat[1]);}
  return t;
}
const checkerTex=(a,b,n=8)=>canvasTex(256,256,(g)=>{const s=256/n;for(let y=0;y<n;y++)for(let x=0;x<n;x++){g.fillStyle=(x+y)%2?a:b;g.fillRect(x*s,y*s,s,s);}},[6,6]);
const stripeTex=(a,b)=>canvasTex(256,128,(g)=>{for(let i=0;i<8;i++){g.fillStyle=i%2?a:b;g.fillRect(i*32,0,32,128);}},[2,1]);
const signTex=canvasTex(512,256,(g,w,h)=>{
  g.fillStyle='#201914';g.fillRect(0,0,w,h);
  g.strokeStyle='#e8a812';g.lineWidth=8;g.strokeRect(14,14,w-28,h-28);
  g.fillStyle='#f7ecd7';g.textAlign='center';g.font='700 84px Georgia,serif';
  g.fillText('Nilakandi',w/2,118);
  g.fillStyle='#e8a812';g.font='italic 44px Georgia,serif';
  g.fillText('dapur prasmanan',w/2,188);
});
const boardTex=canvasTex(640,800,(g,w,h)=>{
  g.fillStyle='#241c15';g.fillRect(0,0,w,h);
  g.fillStyle='rgba(247,236,215,.06)';
  for(let i=0;i<260;i++)g.fillRect(Math.random()*w,Math.random()*h,2,2);
  g.textAlign='center';g.fillStyle='#f7ecd7';g.font='700 52px Georgia,serif';
  g.fillText('Papan Paket',w/2,84);
  g.fillStyle='#e8a812';g.font='italic 30px Georgia,serif';
  g.fillText('harga contoh prototipe',w/2,132);
  const rows=[['Nasi Kotak','Rp25rb / box'],['Prasmanan','Rp45rb / tamu'],['Tumpeng','Rp350rb']];
  rows.forEach((r,i)=>{const y=250+i*180;
    g.fillStyle='#f7ecd7';g.font='700 56px Georgia,serif';g.fillText(r[0],w/2,y);
    g.fillStyle='#e8a812';g.font='700 46px Georgia,serif';g.fillText(r[1],w/2,y+64);
    g.strokeStyle='rgba(247,236,215,.35)';g.lineWidth=3;g.beginPath();
    g.moveTo(90,y+96);g.lineTo(w-90,y+96);g.stroke();});
});
const glowTex=canvasTex(128,256,(g,w,h)=>{
  const gr=g.createLinearGradient(0,0,0,h);
  gr.addColorStop(0,'#ffe9b0');gr.addColorStop(.55,'#f6b73c');gr.addColorStop(1,'#d98a1f');
  g.fillStyle=gr;g.fillRect(0,0,w,h);
});

/* ---------- renderer / scene ---------- */
let renderer=null, scene=null, camera=null, glOK=false;
const canvas=$('#gl');
try{
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  glOK=true;
}catch(e){ glOK=false; }
if(!glOK){
  document.body.classList.add('fallback');
  $('#fallbackNote').hidden=false;
  $('#loading').hidden=true;
}

const steamSprites=[], floaters=[], dynamicItems={}, popAnims={};
let catTail=null, lampLights=[];

function box(parent,w,h,d,color,x=0,y=0,z=0,opts={}){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),opts.material||mat(color,opts.matOpts));
  m.position.set(x,y,z); if(opts.ry)m.rotation.y=opts.ry; if(opts.rx)m.rotation.x=opts.rx; if(opts.rz)m.rotation.z=opts.rz;
  m.castShadow=!!opts.shadow; m.receiveShadow=true; parent.add(m); return m;
}
function cyl(parent,rt,rb,h,color,x=0,y=0,z=0,opts={}){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,opts.seg||18),opts.material||mat(color,opts.matOpts));
  m.position.set(x,y,z); if(opts.ry)m.rotation.y=opts.ry; if(opts.rx)m.rotation.x=opts.rx; if(opts.rz)m.rotation.z=opts.rz;
  m.castShadow=!!opts.shadow; m.receiveShadow=true; parent.add(m); return m;
}
function sph(parent,r,color,x=0,y=0,z=0,opts={}){
  const m=new THREE.Mesh(new THREE.SphereGeometry(r,opts.seg||14,Math.max(8,(opts.seg||14)*.7|0)),opts.material||mat(color,opts.matOpts));
  m.position.set(x,y,z); if(opts.scale)m.scale.set(...opts.scale);
  m.castShadow=!!opts.shadow; parent.add(m); return m;
}
function cone(parent,r,h,color,x=0,y=0,z=0,opts={}){
  const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,opts.seg||18),opts.material||mat(color,opts.matOpts));
  m.position.set(x,y,z); if(opts.ry)m.rotation.y=opts.ry; if(opts.rx)m.rotation.x=opts.rx; if(opts.rz)m.rotation.z=opts.rz;
  m.castShadow=!!opts.shadow; parent.add(m); return m;
}
function plane(parent,w,h,material,x=0,y=0,z=0,opts={}){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);
  m.position.set(x,y,z); if(opts.ry)m.rotation.y=opts.ry; if(opts.rx)m.rotation.x=opts.rx; if(opts.rz)m.rotation.z=opts.rz;
  m.receiveShadow=true; parent.add(m); return m;
}

function buildWorld(){
  scene=new THREE.Scene();
  scene.background=new THREE.Color(C.langit);
  scene.fog=new THREE.Fog(C.langit,26,60);
  camera=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.1,120);

  scene.add(new THREE.HemisphereLight(0xfff3d6,0x3a5a3a,.95));
  const sun=new THREE.DirectionalLight(0xffe3ae,2.1);
  sun.position.set(10,16,14); sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.camera.left=-16;sun.shadow.camera.right=16;sun.shadow.camera.top=16;sun.shadow.camera.bottom=-16;
  sun.shadow.camera.far=50; scene.add(sun);
  const warm1=new THREE.PointLight(0xffb45e,26,17,1.8); warm1.position.set(0,3.4,-6); scene.add(warm1);
  const warm2=new THREE.PointLight(0xffa64d,20,15,1.8); warm2.position.set(0,3.2,-12); scene.add(warm2);
  lampLights=[warm1,warm2];

  const W=new THREE.Group(); scene.add(W);

  /* ===== EKSTERIOR ===== */
  const ground=new THREE.Group(); W.add(ground);
  plane(ground,60,22,mat(0x4c7a45),0,-.02,15,{rx:-Math.PI/2});                       // rumput
  plane(ground,60,7,mat(0x3d3a38),0,.01,13.5,{rx:-Math.PI/2});                    // jalan
  for(let i=-6;i<=6;i++) box(ground,1.6,.02,.22,C.krem,i*3.4,.03,13.5);          // marka jalan
  const terraceTex=checkerTex('#f7ecd7','#14532d');
  plane(ground,17,6.4,new THREE.MeshStandardMaterial({map:terraceTex,roughness:.9}),0,.02,3.4,{rx:-Math.PI/2});
  for(let i=0;i<4;i++) cyl(ground,.55,.62,.09,C.bambu,0,.05,7.6-i*1.05,{seg:10}); // batu pijakan

  const house=new THREE.Group(); W.add(house);
  // dinding depan dengan lubang pintu (tiga potong) dan jendela menyala
  box(house,5.6,4.6,.4,C.hijau,-3.9,2.3,0,{shadow:true});
  box(house,5.6,4.6,.4,C.hijau, 3.9,2.3,0,{shadow:true});
  box(house,2.2,1.5,.4,C.hijau,0,3.85,0);
  box(house,13.4,.5,.55,C.hijauTua,0,4.85,0);
  // atap genteng prisma
  const roofMat=mat(0x8a4a2b);
  const roofF=box(house,14.8,.18,4.4,0,0,5.95,.75,{material:roofMat,rx:.58,shadow:true});
  const roofB=box(house,14.8,.18,4.4,0,0,5.95,-2.55,{material:roofMat,rx:-.58,shadow:true});
  box(house,14.9,.3,.4,C.kayuGelap,0,7.12,-.9);
  for(let i=0;i<7;i++) box(house,14.85,.07,.16,0x6b3419,0,5.28+i*.27,1.72-i*.42,{rx:.58});
  box(house,14.8,.28,.5,C.kayuGelap,0,5.12,1.55);
  // awning garis merah putih di atas pintu+jendela
  const awnMat=new THREE.MeshStandardMaterial({map:stripeTex('#b3372a','#f7ecd7'),roughness:.9,side:THREE.DoubleSide});
  const awn=box(house,8.6,.1,1.9,0,0,3.62,1.05,{material:awnMat,rx:.42,shadow:true});
  awn.material.side=THREE.DoubleSide;
  // jendela lengkung menyala + kusen + tirai
  [-3.9,3.9].forEach(x=>{
    box(house,1.7,2.5,.18,C.kayu,x,2.05,.24);
    plane(house,1.42,2.24,mat(C.kuningMuda,{emissive:0xf2a81e,emissiveIntensity:.85}),x,2.05,.35);
    cyl(house,.71,.71,.16,C.kayu,x,3.3,.24,{rx:Math.PI/2,seg:18});
    box(house,.09,2.24,.06,C.kayu,x,2.05,.4);
    box(house,1.42,.09,.06,C.kayu,x,2.05,.4);
    box(house,.34,1.5,.05,C.merah,x-.52,2.5,.42);
    box(house,.34,1.5,.05,C.merah,x+.52,2.5,.42);
    box(house,1.9,.16,.5,C.kayu,x,.72,.35); // ambang + pot bunga
    [-.55,0,.55].forEach(dx=>{sph(house,.17,C.hijauMuda,x+dx,.95,.4);sph(house,.1,C.merahHangat,x+dx+.08,1.06,.46);});
  });
  // pintu terbuka + cahaya hangat dari dalam
  box(house,.22,3.3,.3,C.kayuGelap,-1.06,1.65,0);
  box(house,.22,3.3,.3,C.kayuGelap, 1.06,1.65,0);
  box(house,2.34,.24,.3,C.kayuGelap,0,3.28,0);
  const doorL=box(house,.95,3.05,.09,C.kayu,-1.28,1.55,.42,{ry:.95,shadow:true});
  const doorR=box(house,.95,3.05,.09,C.kayu, 1.28,1.55,.42,{ry:-.95,shadow:true});
  [doorL,doorR].forEach(d=>{const k=sph(d,.06,C.kuning,.34,0,.09);k.castShadow=false;});
  box(house,2.6,.18,.9,C.bambu,0,.09,.55); // keset/undakan
  // papan nama gantung
  const sign=new THREE.Group(); sign.position.set(5.1,0,1.7); house.add(sign);
  cyl(sign,.07,.09,4.4,C.kayuGelap,0,2.2,0);
  box(sign,2.5,.14,.14,C.kayuGelap,-.7,4.32,0);
  cyl(sign,.025,.025,.7,C.arang,-1.55,3.95,0); cyl(sign,.025,.025,.7,C.arang,.15,3.95,0);
  const signBoard=box(sign,2.3,1.15,.1,C.arang,-.7,3.05,0,{shadow:true});
  plane(sign,2.2,1.05,new THREE.MeshStandardMaterial({map:signTex,roughness:.8}),-.7,3.05,.06);
  plane(sign,2.2,1.05,new THREE.MeshStandardMaterial({map:signTex,roughness:.8}),-.7,3.05,-.06,{ry:Math.PI});
  // pot tanaman, pohon, lampu jalan, pagar
  [-5.9,-2.2,2.2,6.1].forEach((x,i)=>{
    cyl(house,.42,.3,.62,C.merah,x,.31,1.15,{seg:12,shadow:true});
    sph(house,.55,i%2?C.hijauMuda:C.hijau,x,1.05,1.15,{scale:[1,1.25,1],shadow:true});
    sph(house,.36,C.hijauMuda,x+.34,1.32,1.2);
  });
  [-9.5,9.8].forEach(x=>{
    cyl(W,.24,.34,3.4,C.kayuGelap,x,1.7,2.5,{seg:8,shadow:true});
    sph(W,1.7,C.hijau,x,4.5,2.5,{shadow:true}); sph(W,1.2,C.hijauMuda,x+1,3.8,2.7); sph(W,1.1,C.hijau,x-1,3.9,2.3);
  });
  [-6.8,6.8].forEach(x=>{
    cyl(W,.06,.08,3.6,C.arang,x,1.8,6.4,{seg:8});
    sph(W,.24,C.kuningMuda,x,3.75,6.4,{matOpts:{emissive:0xf2a81e,emissiveIntensity:1.4}});
    cone(W,.42,.34,C.hijauTua,x,4.05,6.4,{seg:12});
  });
  for(let i=-8;i<=8;i++){ if(Math.abs(i)<2)continue; box(W,.14,1,.08,C.kayu,i*1.05,.5,7.4); }
  box(W,7.4,.12,.07,C.kayu,-5.6,.86,7.4); box(W,7.4,.12,.07,C.kayu,5.6,.86,7.4);
  // awan + matahari
  [[-10,12,-8],[8,13,-12],[-2,14,-18]].forEach(p=>{
    const cl=new THREE.Group(); cl.position.set(...p); W.add(cl);
    sph(cl,1.5,0xffffff,0,0,0,{scale:[1.6,.72,1]}); sph(cl,1.1,0xffffff,1.5,.3,0,{scale:[1.3,.7,1]}); sph(cl,1,0xffffff,-1.4,.22,0,{scale:[1.2,.65,1]});
    cl.traverse(o=>{if(o.material)o.material=new THREE.MeshBasicMaterial({color:0xffffff});});
  });
  sph(W,1.15,C.kuning,13,11,-8,{matOpts:{emissive:0xe8a812,emissiveIntensity:1.2}});

  /* ===== INTERIOR ===== */
  const room=new THREE.Group(); W.add(room);
  const floorTex=checkerTex('#f7ecd7','#cf4a32');
  plane(room,13,16.5,new THREE.MeshStandardMaterial({map:floorTex,roughness:.85}),0,0,-8.1,{rx:-Math.PI/2});
  // dinding: merah atas, hijau bawah
  const wall=(w,x,z,ry)=>{
    const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=ry; room.add(g);
    box(g,w,2.5,.3,C.merah,0,3.35,0); box(g,w,2.1,.3,C.hijauTua,0,1.05,0);
    box(g,w,.16,.36,C.kayu,0,2.14,0);
    return g;
  };
  wall(13,0,-16.2,0); wall(16.5,-6.5,-8.1,Math.PI/2); wall(16.5,6.5,-8.1,-Math.PI/2);
  box(room,13.4,.3,16.9,C.kayuGelap,0,4.75,-8.1); // plafon
  for(let i=0;i<5;i++) box(room,13,.22,.3,C.kayu,0,4.52,-2-i*3.2); // balok
  // jendela interior kiri + tirai garis
  [-4.5,-9.5].forEach(z=>{
    const g=new THREE.Group(); g.position.set(-6.28,2.7,z); g.rotation.y=Math.PI/2; room.add(g);
    box(g,1.8,2,.14,C.kayu,0,0,0);
    plane(g,1.55,1.78,mat(0xbfe0ea,{emissive:0x9fd3e8,emissiveIntensity:.55}),0,0,.09);
    box(g,.08,1.78,.05,C.kayu,0,0,.13); box(g,1.55,.08,.05,C.kayu,0,0,.13);
    const cur=new THREE.MeshStandardMaterial({map:stripeTex('#b3372a','#f7ecd7'),roughness:.95,side:THREE.DoubleSide});
    plane(g,.42,1.9,cur,-.68,.02,.16); plane(g,.42,1.9,cur,.68,.02,.16);
  });
  // lampu gantung hijau
  [[-2.6,-4.5],[2.6,-4.5],[-2.6,-9],[2.6,-9],[0,-13]].forEach(p=>{
    cyl(room,.03,.03,1.1,C.arang,p[0],4.05,p[1],{seg:6});
    cone(room,.52,.5,C.hijau,p[0],3.42,p[1],{seg:16});
    sph(room,.17,C.kuningMuda,p[0],3.22,p[1],{matOpts:{emissive:0xffc65e,emissiveIntensity:1.8}});
  });
  // jam dinding + bingkai foto makanan (ilustrasi)
  const clock=new THREE.Group(); clock.position.set(-3.4,3.5,-15.98); room.add(clock);
  cyl(clock,.52,.52,.09,C.kayu,0,0,0,{rx:Math.PI/2,seg:24});
  cyl(clock,.44,.44,.1,C.krem,0,0,.01,{rx:Math.PI/2,seg:24});
  box(clock,.05,.34,.03,C.arang,0,.12,.08); box(clock,.3,.05,.03,C.arang,.1,-.04,.08,{rz:-.5});
  const texLoader=new THREE.TextureLoader();
  [['img/prasmanan.jpg',3.6,3.3,-15.98,0],['img/tumpeng.jpg',-6.28,3.2,-12.6,Math.PI/2],['img/nasikotak.jpg',6.28,3.3,-4.2,-Math.PI/2]].forEach(f=>{
    const g=new THREE.Group(); g.position.set(f[1],f[2],f[3]); g.rotation.y=f[4]; room.add(g);
    box(g,1.5,1.12,.09,C.kayu,0,0,0);
    const t=texLoader.load(f[0]); t.colorSpace=THREE.SRGBColorSpace;
    plane(g,1.32,.94,new THREE.MeshStandardMaterial({map:t,roughness:.9}),0,0,.06);
  });

  /* dapur kiri: counter, kompor, panci beruap, rak bumbu, panci gantung */
  const kitchen=new THREE.Group(); room.add(kitchen);
  box(kitchen,1.5,1.02,6.4,C.hijauTua,-5.55,.51,-6.2,{shadow:true});
  box(kitchen,1.66,.1,6.6,C.kayu,-5.55,1.07,-6.2);
  for(let i=0;i<4;i++){ box(kitchen,.06,.72,1.3,C.hijau,-4.78,.52,-8.6+i*1.6); sph(kitchen,.05,C.kuning,-4.72,.52,-8.6+i*1.6); }
  // kompor + panci besar
  box(kitchen,1.3,.14,1.5,C.arang,-5.55,1.18,-4.4);
  [[-.32,-.36],[.32,-.36],[-.32,.36],[.32,.36]].forEach(o=>cyl(kitchen,.2,.2,.05,C.merahHangat,-5.55+o[0],1.27,-4.4+o[1],{seg:14}));
  const pot=new THREE.Group(); pot.position.set(-5.55,1.28,-4.55); kitchen.add(pot);
  cyl(pot,.52,.44,.62,C.metal,0,.31,0,{seg:20,shadow:true,matOpts:{metalness:.55,roughness:.35}});
  cyl(pot,.5,.5,.06,C.krem,0,.63,0,{seg:20});
  sph(pot,.09,C.arang,0,.72,0);
  cyl(pot,.3,.26,.42,C.metalGelap,.1,.21,.95,{seg:16,matOpts:{metalness:.5,roughness:.4}});
  addSteam(pot,0,.72,0,7,.5);
  // wajan + centong
  cyl(kitchen,.4,.3,.14,C.arang,-5.45,1.34,-6.1,{seg:18});
  box(kitchen,.09,.05,.7,C.kayu,-5.45,1.42,-6.65,{rx:.25});
  // rak bumbu
  [2.15,2.85].forEach(y=>box(kitchen,.5,.08,3.4,C.kayu,-6.15,y,-6.4));
  const jarCols=[C.kuning,C.merahHangat,C.krem,C.hijauMuda,C.kayu,C.kuningMuda];
  jarCols.forEach((c,i)=>{
    cyl(kitchen,.15,.15,.42,c,-6.15,2.4,-7.8+i*.55,{seg:10});
    cyl(kitchen,.13,.13,.36,jarCols[(i+3)%6],-6.15,3.07,-7.65+i*.52,{seg:10});
  });
  // panci & wajan gantung di dinding kiri
  [-3.2,-2.45,-1.7].forEach((z,i)=>{
    cyl(kitchen,.025,.025,.55,C.arang,-6.2,3.55,z,{seg:6});
    cyl(kitchen,.34-i*.04,.34-i*.04,.07,C.metal,-6.2,3.12,z,{rz:Math.PI/2,seg:18,matOpts:{metalness:.6,roughness:.35}});
  });
  // tumpukan kotak + kerupuk di counter belakang
  for(let i=0;i<3;i++) box(kitchen,.72,.3,.72,i%2?C.bambu:0xd9b078,-5.55,1.28+i*.31,-8.9,{ry:i*.14,shadow:true});
  cyl(kitchen,.34,.34,.8,mat(0xffffff,{transparent:true,opacity:.45,roughness:.2}),-5.55,1.52,-7.9,{seg:14,material:mat(0xffffff,{transparent:true,opacity:.4,roughness:.2})});
  for(let i=0;i<5;i++) sph(kitchen,.17,C.kuningMuda,-5.62+ (i%2)*.16,1.3+i*.13,-7.9,{scale:[1,.55,1]});

  /* meja makan + kursi */
  const clothMat=new THREE.MeshStandardMaterial({map:checkerTex('#b3372a','#f7ecd7',6),roughness:.95});
  [[-2.7,-4.6],[2.7,-4.6],[-2.7,-8.6]].forEach(p=>{
    const t=new THREE.Group(); t.position.set(p[0],0,p[1]); room.add(t);
    cyl(t,1.05,1.12,.12,0,0,1.02,0,{material:clothMat,seg:22,shadow:true});
    cyl(t,.13,.18,.96,C.kayuGelap,0,.48,0,{seg:10});
    cyl(t,.5,.58,.08,C.kayuGelap,0,.04,0,{seg:14});
    cyl(t,.34,.3,.05,C.kertas,-.35,1.11,.2,{seg:16}); cyl(t,.34,.3,.05,C.kertas,.42,1.11,-.25,{seg:16});
    sph(t,.2,C.merahHangat,-.35,1.17,.2,{scale:[1,.45,1]}); sph(t,.2,C.kuningMuda,.42,1.17,-.25,{scale:[1,.45,1]});
    cyl(t,.09,.07,.24,0xffffff,.05,1.2,.48,{seg:10,material:mat(0xdff2f7,{transparent:true,opacity:.55,roughness:.15})});
    cone(t,.3,.42,C.hijauMuda,0,1.3,-.05,{seg:10}); // daun pisang hias tengah
    [[1.45,0,-Math.PI/2],[-1.45,0,Math.PI/2],[0,1.45,Math.PI],[0,-1.45,0]].forEach(ch=>{
      const c=new THREE.Group(); c.position.set(ch[0],0,ch[1]); c.rotation.y=ch[2]; t.add(c);
      box(c,.62,.09,.58,C.kayu,0,.56,0,{shadow:true});
      box(c,.62,.85,.09,C.kayu,0,1.05,-.27);
      [[-.26,-.23],[.26,-.23],[-.26,.23],[.26,.23]].forEach(l=>box(c,.08,.56,.08,C.kayuGelap,l[0],.28,l[1]));
    });
  });

  /* papan paket 3D di dinding kanan */
  const board=new THREE.Group(); board.position.set(6.28,2.35,-9.6); board.rotation.y=-Math.PI/2; room.add(board);
  box(board,3.1,3.9,.16,C.kayu,0,0,0,{shadow:true});
  plane(board,2.84,3.64,new THREE.MeshStandardMaterial({map:boardTex,roughness:.92}),0,0,.1);
  box(board,3.3,.18,.3,C.kayuGelap,0,2.02,.05);
  [-1.2,1.2].forEach(x=>{cyl(board,.03,.03,.5,C.arang,x,2.3,0,{seg:6});});

  /* meja prasmanan panjang di belakang */
  const table=new THREE.Group(); table.position.set(0,0,-13.6); room.add(table);
  box(table,9.6,.16,1.9,C.kayu,0,1.02,0,{shadow:true});
  const cloth=box(table,9.8,.1,2.05,0,0,1.13,0,{material:clothMat});
  box(table,9.8,.62,.08,0,0,.82,1.0,{material:clothMat});
  [[-4.5,-.8],[4.5,-.8],[-4.5,.8],[4.5,.8]].forEach(l=>box(table,.18,1,.18,C.kayuGelap,l[0],.5,l[1]));
  // alas daun pisang memanjang
  for(let i=0;i<7;i++) box(table,1.25,.035,.8,C.daun,-3.9+i*1.3,1.2,0,{ry:(i%2?.06:-.06)});
  // peralatan saji tetap: piring tumpuk, gelas, centong
  for(let i=0;i<5;i++) cyl(table,.34,.28,.045,C.kertas,4.25,1.21+i*.05,.55,{seg:16});
  for(let i=0;i<4;i++) cyl(table,.09,.07,.26,0xffffff,3.55+i*.3,1.31,-.62,{seg:10,material:mat(0xdff2f7,{transparent:true,opacity:.55,roughness:.15})});
  const centong=new THREE.Group(); centong.position.set(-4.35,1.24,.55); centong.rotation.z=.5; table.add(centong);
  sph(centong,.17,C.metal,0,0,0,{scale:[1,.45,1],matOpts:{metalness:.6,roughness:.3}});
  cyl(centong,.03,.03,.62,C.kayu,.3,.16,0,{rz:1.1,seg:8});
  buildDynamicItems(table);
  // kucing dapur versi sendiri duduk dekat meja
  buildCat(room,3.4,0,-11.7);
  // cabai + daun melayang kecil dekat meja (hidup tanpa interaksi)
  const chili=new THREE.Group(); chili.position.set(-3.6,2.2,-12.4); room.add(chili);
  cone(chili,.13,.62,C.merah,0,0,0,{rz:2.4,seg:10}); cyl(chili,.04,.05,.2,C.hijau,-.26,.18,0,{rz:.7,seg:8});
  floaters.push({obj:chili,base:2.2,phase:0,spin:.7});
  const leaf=new THREE.Group(); leaf.position.set(3.9,2.35,-12.6); room.add(leaf);
  sph(leaf,.42,C.daun,0,0,0,{scale:[1.5,.16,.55]});
  floaters.push({obj:leaf,base:2.35,phase:2,spin:-.5});
  const spoon=new THREE.Group(); spoon.position.set(-4.9,2.5,-11.9); room.add(spoon);
  sph(spoon,.17,C.bambu,0,0,0,{scale:[1,.4,1.3]}); cyl(spoon,.035,.035,.7,C.kayu,.12,.3,0,{rz:-.5,seg:8});
  floaters.push({obj:spoon,base:2.5,phase:4,spin:.45});

  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  resize();
  let tri=0; scene.traverse(o=>{if(o.geometry){const g=o.geometry;
    tri+=(g.index?g.index.count:g.attributes.position.count)/3;}});
  window.__triangles=Math.round(tri);
  $('#loading').hidden=true;
}

function addSteam(parent,x,y,z,count=6,spread=.4){
  const tex=canvasTex(64,64,(g)=>{const gr=g.createRadialGradient(32,32,2,32,32,30);
    gr.addColorStop(0,'rgba(255,248,234,.85)');gr.addColorStop(1,'rgba(255,248,234,0)');
    g.fillStyle=gr;g.fillRect(0,0,64,64);});
  for(let i=0;i<count;i++){
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,opacity:.5,depthWrite:false}));
    s.position.set(x+(Math.random()-.5)*spread,y,z+(Math.random()-.5)*spread);
    s.scale.set(.42,.42,1); parent.add(s);
    steamSprites.push({s,baseY:y,x:s.position.x,z:s.position.z,off:Math.random()});
  }
}

function chafingDish(){
  const g=new THREE.Group();
  box(g,1.5,.34,1.0,C.metal,0,.17,0,{shadow:true,matOpts:{metalness:.55,roughness:.35}});
  box(g,1.34,.1,.86,C.krem,0,.38,0);
  sph(g,.42,C.merahHangat,-.36,.46,0,{scale:[1.15,.5,1]});
  sph(g,.4,C.kuningMuda,.38,.46,.08,{scale:[1.15,.5,1]});
  sph(g,.3,C.hijauMuda,0,.48,-.24,{scale:[1.2,.45,1]});
  const dome=sph(g,.72,C.metal,0,.4,-.72,{scale:[1.05,.62,.8],matOpts:{metalness:.65,roughness:.28}});
  dome.rotation.x=-.9;
  [[-.6,-.4],[.6,-.4],[-.6,.4],[.6,.4]].forEach(l=>cyl(g,.045,.045,.2,C.metalGelap,l[0],-.05,l[1],{seg:8}));
  addSteam(g,0,.62,0,5,.7);
  return g;
}
function tumpengDish(){
  const g=new THREE.Group();
  cyl(g,.95,1.02,.1,C.bambu,0,.05,0,{seg:22,shadow:true});
  cyl(g,.8,.86,.06,C.daun,0,.12,0,{seg:22});
  cone(g,.52,1.05,C.kuning,0,.66,0,{seg:20,shadow:true});
  sph(g,.11,C.merah,0,1.24,0);
  cone(g,.12,.3,C.daun,0,1.38,0,{seg:8});
  for(let i=0;i<7;i++){const a=i/7*Math.PI*2;
    sph(g,.16,i%2?C.merahHangat:C.hijauMuda,Math.cos(a)*.68,.22,Math.sin(a)*.68,{scale:[1,.6,1]});}
  addSteam(g,0,1.3,0,4,.3);
  return g;
}
function boxStack(n){
  const g=new THREE.Group();
  const show=Math.min(5,Math.max(1,n));
  for(let i=0;i<show;i++){
    box(g,.86,.34,.86,i%2?0xd9b078:C.bambu,(i%2?.05:-.04),.17+i*.35,0,{ry:i*.12,shadow:true});
    box(g,.9,.09,.9,C.kayu,(i%2?.05:-.04),.36+i*.35,0,{ry:i*.12});
  }
  cone(g,.2,.3,C.daun,0,.62+show*.35,0,{seg:8});
  sph(g,.09,C.merah,0,.82+show*.35,0);
  return g;
}
function buildDynamicItems(table){
  const spots={'paket-a':[-3.1,0],'paket-b':[-.2,0],'paket-c':[2.75,0]};
  for(const p of PACKAGES){
    const holder=new THREE.Group();
    holder.position.set(spots[p.id][0],1.18,spots[p.id][1]);
    holder.visible=false; table.add(holder);
    dynamicItems[p.id]={holder,builtQty:-1};
  }
}
function refreshDynamicItems(popId){
  if(!glOK)return;
  for(const p of PACKAGES){
    const d=dynamicItems[p.id]; if(!d)continue;
    const q=state.qty[p.id];
    if(d.builtQty!==q){
      while(d.holder.children.length)d.holder.remove(d.holder.children[0]);
      // uap lama dari holder ini dibersihkan dari daftar
      for(let i=steamSprites.length-1;i>=0;i--) if(!steamSprites[i].s.parent) steamSprites.splice(i,1);
      if(q>0){
        if(p.id==='paket-a') d.holder.add(boxStack(q));
        else if(p.id==='paket-b'){ const n=Math.min(2,q); for(let i=0;i<n;i++){const c=chafingDish();c.position.x=(i-(n-1)/2)*1.75;d.holder.add(c);} }
        else { const n=Math.min(2,q); for(let i=0;i<n;i++){const t=tumpengDish();t.position.x=(i-(n-1)/2)*1.9;t.scale.setScalar(.92);d.holder.add(t);} }
      }
      d.builtQty=q;
    }
    d.holder.visible=q>0;
    if(popId===p.id&&q>0&&!reduced) popAnims[p.id]=performance.now();
  }
}
function buildCat(parent,x,y,z){
  const cat=new THREE.Group(); cat.position.set(x,y,z); cat.rotation.y=-.6; parent.add(cat);
  const fur=0x3a3230;
  sph(cat,.34,fur,0,.34,0,{scale:[1,1.1,.9],shadow:true});
  sph(cat,.25,fur,0,.82,.05,{shadow:true});
  cone(cat,.1,.22,fur,-.15,1.08,.05,{seg:8}); cone(cat,.1,.22,fur,.15,1.08,.05,{seg:8});
  sph(cat,.045,C.kuningMuda,-.09,.86,.28,{matOpts:{emissive:0xf2c14e,emissiveIntensity:.7}});
  sph(cat,.045,C.kuningMuda,.09,.86,.28,{matOpts:{emissive:0xf2c14e,emissiveIntensity:.7}});
  sph(cat,.05,C.merahHangat,0,.78,.3);
  cyl(cat,.09,.11,.42,fur,-.18,.21,.3,{seg:8}); cyl(cat,.09,.11,.42,fur,.18,.21,.3,{seg:8});
  catTail=new THREE.Group(); catTail.position.set(.3,.18,-.22); cat.add(catTail);
  cyl(catTail,.055,.07,.72,fur,.16,.3,0,{rz:-.65,seg:8});
}

/* ---------- kamera scrub ---------- */
const camPos=new THREE.CatmullRomCurve3([
  new THREE.Vector3(0,3.0,18.5), new THREE.Vector3(0,2.4,10.5), new THREE.Vector3(0,2.05,5),
  new THREE.Vector3(0,1.95,1.2), new THREE.Vector3(0,2.1,-2.6), new THREE.Vector3(-2.5,2.25,-5.2),
  new THREE.Vector3(.4,2.1,-5.9), new THREE.Vector3(2.3,2.05,-7.1), new THREE.Vector3(2.9,3.1,-8.7),
  new THREE.Vector3(0,3.7,-9.7), new THREE.Vector3(-2.7,2.7,-10.1), new THREE.Vector3(-1.6,2.5,-10.6)
]);
const camLook=new THREE.CatmullRomCurve3([
  new THREE.Vector3(0,2.7,0), new THREE.Vector3(0,2.1,0), new THREE.Vector3(0,1.85,-2),
  new THREE.Vector3(0,1.8,-6), new THREE.Vector3(-2.2,1.5,-9), new THREE.Vector3(2.5,1.8,-10),
  new THREE.Vector3(6.2,2.3,-9.6), new THREE.Vector3(6.2,2.3,-9.6), new THREE.Vector3(.5,1.15,-13.6),
  new THREE.Vector3(0,1.1,-13.8), new THREE.Vector3(.4,1.2,-13.6), new THREE.Vector3(.6,1.25,-13.6)
]);
const captions=[
  'Depan dapur Nilakandi. Gulir pelan, kameranya masuk.',
  'Mendekat ke pintu, papan namanya terbaca.',
  'Lewat kusen pintu, baunya sudah sampai sini.',
  'Dapur sedang bekerja: panci beruap, meja makan menunggu.',
  'Menyusuri dapur menuju papan paket di dinding.',
  'Sampai di papan paket. Pilih yang cocok untuk acaramu.'
];
function anchors(){
  const y=id=>{const el=document.getElementById(id);return el?el.offsetTop:0;};
  const runwayH=document.querySelector('.runway').offsetHeight-innerHeight;
  return [
    {scroll:0,p:0},{scroll:runwayH,p:.62},
    {scroll:y('papan'),p:.7},{scroll:y('meja'),p:.84},
    {scroll:y('tamu'),p:.92},{scroll:y('struk'),p:1}
  ];
}
function scrollProgress(){
  if(params.has('p')) return Math.min(1,Math.max(0,parseFloat(params.get('p'))||0));
  const a=anchors(), s=scrollY;
  for(let i=1;i<a.length;i++){
    if(s<=a[i].scroll){
      const t=(s-a[i-1].scroll)/Math.max(1,a[i].scroll-a[i-1].scroll);
      return a[i-1].p+(a[i].p-a[i-1].p)*Math.min(1,Math.max(0,t));
    }
  }
  return 1;
}
let targetP=0,currentP=0;
const _pos=new THREE.Vector3(),_look=new THREE.Vector3();
function applyCamera(p){
  if(!glOK)return;
  camPos.getPoint(p,_pos); camLook.getPoint(p,_look);
  camera.position.copy(_pos); camera.lookAt(_look);
  const hero=$('#heroCopy'), cap=$('#caption');
  const fade=Math.min(1,Math.max(0,(p-.1)/.12));
  hero.style.opacity=1-fade;
  hero.style.transform=`translateY(${-fade*40}px)`;
  hero.style.pointerEvents=fade>.6?'none':'auto';
  const idx=p<.1?0:p<.24?1:p<.38?2:p<.52?3:p<.63?4:5;
  if(cap.textContent!==captions[idx])cap.textContent=captions[idx];
  cap.style.opacity=p>.66?0:1;
  document.querySelectorAll('.steps span').forEach((s,i)=>s.classList.toggle('on',i===Math.min(3,idx>>1)));
}
function resize(){
  if(!glOK)return;
  const mobile=innerWidth<700;
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,mobile?1:1.5));
  renderer.setSize(innerWidth,innerHeight);
  camera.aspect=innerWidth/innerHeight;
  camera.fov=innerWidth/innerHeight<.8?70:55;
  camera.updateProjectionMatrix();
}
addEventListener('resize',resize);

let frames=0,fpsT=performance.now();
window.__fps=0; window.__triangles=0;
function tick(now){
  requestAnimationFrame(tick);
  if(!glOK||document.hidden)return;
  targetP=scrollProgress();
  if(reduced||params.has('p')) currentP=targetP;
  else{
    currentP+=(targetP-currentP)*.085;
    if(Math.abs(targetP-currentP)<.0004)currentP=targetP;
  }
  applyCamera(currentP);
  if(!reduced){
    const t=now/1000;
    for(const st of steamSprites){
      const cyc=(t*.22+st.off)%1;
      st.s.position.y=st.baseY+cyc*1.15;
      st.s.position.x=st.x+Math.sin(t*1.6+st.off*9)*.09*cyc;
      st.s.material.opacity=.5*(1-cyc);
      const sc=.36+cyc*.55; st.s.scale.set(sc,sc,1);
    }
    for(const f of floaters){
      f.obj.position.y=f.base+Math.sin(t*1.3+f.phase)*.13;
      f.obj.rotation.y+=.0035*f.spin*3;
    }
    if(catTail)catTail.rotation.z=Math.sin(t*2.2)*.28;
    for(const id in popAnims){
      const k=(now-popAnims[id])/450;
      const d=dynamicItems[id];
      if(k>=1){d.holder.scale.setScalar(1);delete popAnims[id];}
      else{const e=1-Math.pow(1-k,3);d.holder.scale.setScalar(.55+.45*e+Math.sin(k*Math.PI)*.07);}
    }
  }
  renderer.render(scene,camera);
  frames++;
  if(now-fpsT>=1000){window.__fps=frames;frames=0;fpsT=now;
}
}

/* ---------- state, papan, meja, struk ---------- */
function subtotal(p){
  const q=state.qty[p.id]; if(q===0)return 0;
  if(p.unit==='tamu')return state.guests?p.price*state.guests:null;
  return p.price*q;
}
function totals(){
  let total=0,pending=false,any=false;
  for(const p of PACKAGES) if(state.qty[p.id]>0){any=true;const s=subtotal(p);
    if(s===null)pending=true;else total+=s;}
  return{total,pending,any};
}
function message(){
  const name=state.name.trim()||'belum mengisi nama';
  let dateTxt='tanggal belum ditentukan';
  if(state.date){const d=new Date(state.date+'T00:00:00');
    if(!isNaN(d))dateTxt=d.toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'});}
  const lines=PACKAGES.filter(p=>state.qty[p.id]>0).map(p=>{
    const s=subtotal(p);
    return `- ${p.name} (${p.contents}) x${state.qty[p.id]} ${p.unit}, contoh ${s===null?'belum dihitung (tamu belum diisi)':rp(s)}`;
  });
  const t=totals();
  const totalTxt=!t.any?'belum ada paket dipilih':(t.pending?rp(t.total)+' + paket per tamu belum dihitung':rp(t.total));
  return `Halo Nilakandi Catering, saya ${name}.
Saya ingin bertanya pesanan untuk acara ${dateTxt}.
Pilihan dari website:
${lines.length?lines.join('\n'):'- belum memilih paket, ingin bertanya dulu'}
Jumlah tamu: ${state.guests??'belum diisi'}
Catatan: ${state.note.trim()||'tidak ada'}
Estimasi contoh dari website: ${totalTxt}. Mohon info harga resmi, ketersediaan tanggal, dan detail menunya. Terima kasih.`;
}
function renderPackages(){
  $('#packages').innerHTML=PACKAGES.map(p=>`
    <article class="pkg">
      <figure><img src="${p.img}" alt="${p.alt}" loading="lazy"><figcaption>Foto ilustrasi</figcaption></figure>
      <div>
        <h3>${p.name}</h3>
        <p class="contents">${p.contents}</p>
        <p class="price">${rp(p.price)} <span>/ ${p.unit}</span><small>harga contoh prototipe</small></p>
        <div class="qty-row">
          ${state.qty[p.id]>0?`<button type="button" class="minus-btn" data-minus="${p.id}" aria-label="Kurangi ${p.name}">−</button>
          <span class="qty-num" aria-label="Jumlah ${p.name}">${state.qty[p.id]}</span>`:''}
          <button type="button" class="add-btn" data-add="${p.id}" aria-label="Tambah ${p.name}">+</button>
          <span class="qty-label">${state.qty[p.id]>0?'sudah di meja prasmanan':'taruh di meja'}</span>
        </div>
      </div>
    </article>`).join('');
}
function render(popId){
  renderPackages();
  const chosen=PACKAGES.filter(p=>state.qty[p.id]>0);
  $('#tableList').innerHTML=chosen.length?chosen.map(p=>`
    <div class="dish-row"><span class="badge" aria-label="Jumlah ${state.qty[p.id]}">${state.qty[p.id]}</span>
    <p><strong>${p.name}</strong></p>
    <button type="button" class="remove" data-remove="${p.id}" aria-label="Hapus ${p.name} dari meja">×</button></div>`).join('')
    :'<p class="table-empty">Meja sajinya masih kosong. Pilih paket dari papan, nampannya datang ke meja 3D ini.</p>';
  const t=totals();
  const totalTxt=!t.any?'Belum ada paket dipilih.'
    :t.pending?`Estimasi contoh sementara ${rp(t.total)}, paket per tamu belum dihitung karena tamu belum diisi.`
    :`Estimasi contoh total: ${rp(t.total)}.`;
  $('#tableTotal').textContent=totalTxt;
  $('#guestBig').textContent=state.guests??0;
  $('#estimate').innerHTML=state.guests
    ?`Untuk <strong>${state.guests} tamu</strong>, ${totalTxt.charAt(0).toLowerCase()+totalTxt.slice(1)}`
    :`Atur jumlah tamu, estimasi contohnya berubah langsung di sini. ${totalTxt}`;
  $('#receiptLines').innerHTML=chosen.length?chosen.map(p=>{
    const s=subtotal(p);
    return `<div class="line"><span>${p.name}<small>${p.contents} · x${state.qty[p.id]} ${p.unit}</small></span><strong>${s===null?'belum dihitung':rp(s)}</strong></div>`;
  }).join(''):'<div class="line"><span>Belum ada paket dipilih<small>tetap boleh bertanya lewat WhatsApp</small></span><strong>—</strong></div>';
  $('#receiptTotal').textContent=t.any
    ?(t.pending?`Estimasi contoh: ${rp(t.total)} + belum dihitung`:`Estimasi contoh: ${rp(t.total)}`)
    :'Estimasi contoh: belum ada';
  const msg=message();
  $('#waPreview').value=msg;
  $('#waBtn').href=`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
  refreshDynamicItems(popId);
}
document.addEventListener('click',e=>{
  const add=e.target.closest('[data-add]'),minus=e.target.closest('[data-minus]'),rem=e.target.closest('[data-remove]');
  if(add){state.qty[add.dataset.add]++;render(add.dataset.add);}
  else if(minus){state.qty[minus.dataset.minus]=Math.max(0,state.qty[minus.dataset.minus]-1);render();}
  else if(rem){const id=rem.dataset.remove;state.qty[id]=0;render();
    const b=document.querySelector(`[data-add="${id}"]`);if(b)b.focus();}
});
function setGuests(v){
  if(v===''||v===null||isNaN(v))state.guests=null;
  else state.guests=Math.min(500,Math.max(0,Math.round(v)))||null;
  $('#guestRange').value=state.guests??0;
  $('#guestInput').value=state.guests??'';
  render();
}
$('#guestRange').addEventListener('input',e=>setGuests(+e.target.value));
$('#guestInput').addEventListener('change',e=>setGuests(e.target.value===''?null:+e.target.value));
$('#guestMinus').addEventListener('click',()=>setGuests((state.guests??0)-5));
$('#guestPlus').addEventListener('click',()=>setGuests((state.guests??0)+5));
$('#custName').addEventListener('input',e=>{state.name=e.target.value;render();});
$('#note').addEventListener('input',e=>{state.note=e.target.value;render();});
$('#eventDate').addEventListener('change',e=>{
  const v=e.target.value,today=new Date();today.setHours(0,0,0,0);
  const bad=v&&new Date(v+'T00:00:00')<today;
  $('#dateError').hidden=!bad; state.date=bad?'':v; render();
});

/* preset QA: ?state=demo mengisi contoh pesanan untuk screenshot */
if(params.get('state')==='demo'){
  state.qty['paket-b']=1; state.qty['paket-a']=20; state.qty['paket-c']=1;
  state.guests=50; state.name='Bu Rina'; state.note='Sambal dipisah';
  $('#guestRange').value=50; $('#guestInput').value=50;
  $('#custName').value=state.name; $('#note').value=state.note;
}
if(glOK) buildWorld();
render();
if(params.has('p')){
  const p=parseFloat(params.get('p'))||0;
  const runwayH=document.querySelector('.runway').offsetHeight-innerHeight;
  scrollTo(0,Math.min(1,Math.max(0,p/.62))*runwayH);
}
requestAnimationFrame(tick);
