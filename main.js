import * as THREE from 'three';

/* Nilakandi Dapur Prasmanan — rombak mirip video: hero warung 3D di bawah
   langit luas, dolly masuk interior, dinding belakang merah, lalu cut ke
   papan menu foto, meja top-down piring mendarat, panel struk merah. */

const WA_NUMBER = '6281331251011';
const ITEMS = [
  {id:'paket-b', cat:'paket', name:'Prasmanan Syukuran', desc:'Nasi, dua lauk, sayur, sambal, kerupuk, buah, air mineral', contents:'nasi, dua lauk, sayur, sambal, kerupuk, buah, air mineral (isi contoh)', unit:'tamu', price:45000, img:'img/prasmanan.jpg', pos:'50% 42%', alt:'Foto ilustrasi meja prasmanan, isi contoh'},
  {id:'paket-a', cat:'paket', name:'Nasi Kotak Ayam', desc:'Nasi, ayam bumbu, sayur, sambal, kerupuk, buah', contents:'nasi, lauk utama, sayur, sambal, kerupuk, buah (isi contoh)', unit:'box', price:25000, img:'img/nasikotak.jpg', pos:'38% 50%', alt:'Foto ilustrasi nasi kotak, isi contoh'},
  {id:'paket-c', cat:'paket', name:'Tumpeng Kuning', desc:'Nasi kuning kerucut dan lauk pendamping syukuran', contents:'nasi kuning dan lauk pendamping untuk syukuran (isi contoh)', unit:'tampah', price:350000, img:'img/tumpeng.jpg', pos:'50% 48%', alt:'Foto ilustrasi tumpeng, isi contoh'},
  {id:'rendang', cat:'lauk', name:'Rendang Sapi', desc:'Daging empuk bumbu pekat, cabai merah segar', contents:'rendang sapi satu nampan (isi contoh)', unit:'nampan', price:185000, img:'img/prasmanan.jpg', pos:'14% 30%', zoom:1.75, alt:'Foto ilustrasi rendang sapi, isi contoh'},
  {id:'ayam', cat:'lauk', name:'Ayam Bumbu Kuning', desc:'Ayam kampung kuah kuning gurih rempah', contents:'ayam bumbu kuning satu nampan (isi contoh)', unit:'nampan', price:165000, img:'img/prasmanan.jpg', pos:'30% 28%', zoom:1.75, alt:'Foto ilustrasi ayam bumbu kuning, isi contoh'},
  {id:'sate', cat:'lauk', name:'Sate Ayam Kacang', desc:'Sate bakar bumbu kacang, alas daun pisang', contents:'sate ayam bumbu kacang satu nampan (isi contoh)', unit:'nampan', price:150000, img:'img/prasmanan.jpg', pos:'87% 34%', zoom:1.75, alt:'Foto ilustrasi sate ayam, isi contoh'},
  {id:'sambal', cat:'pelengkap', name:'Sambal & Lalapan', desc:'Sambal segar, kerupuk, acar timun wortel', contents:'sambal, kerupuk, dan acar satu set (isi contoh)', unit:'set', price:45000, img:'img/prasmanan.jpg', pos:'20% 52%', zoom:1.75, alt:'Foto ilustrasi sambal dan lalapan, isi contoh'},
  {id:'buah', cat:'pelengkap', name:'Buah & Puding', desc:'Penutup manis segar untuk tamu acara', contents:'buah dan puding penutup satu nampan (isi contoh)', unit:'nampan', price:65000, img:'img/prasmanan.jpg', pos:'80% 70%', zoom:1.75, alt:'Foto ilustrasi buah dan puding, isi contoh'}
];
const CATS = [
  {id:'semua', label:'Semua'}, {id:'paket', label:'Paket'},
  {id:'lauk', label:'Lauk'}, {id:'pelengkap', label:'Pelengkap'}
];
const state = {qty:{}, guests:null, name:'', date:'', note:'', cat:'semua'};
ITEMS.forEach(i => state.qty[i.id] = 0);
const $ = s => document.querySelector(s);
const rp = n => 'Rp' + n.toLocaleString('id-ID');
const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
let reduced = mqReduce.matches;
const params = new URLSearchParams(location.search);

/* palet persis pecahan video */
const C = {
  hijau:0x0B3D2E, mustard:0xF2B705, merah:0xB3231B, merahTua:0x8E1F1F,
  krem:0xFFF3D6, terra:0xD96C33, langit:0xBFE3EA, kayu:0x8A5A33,
  kayuGelap:0x5d3a1f, daun:0x2e7d46, metal:0xc8ccd2
};
const mat = (color, opts={}) => new THREE.MeshStandardMaterial({color, roughness:.82, metalness:0, ...opts});

function canvasTex(w,h,draw,repeat){
  const c=document.createElement('canvas'); c.width=w; c.height=h;
  draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4;
  if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(repeat[0],repeat[1]);}
  return t;
}
const floorTex = canvasTex(256,256,(g)=>{
  const s=128;
  for(let y=0;y<2;y++)for(let x=0;x<2;x++){
    g.fillStyle=(x+y)%2?'#7c1d24':'#FFF3D6'; g.fillRect(x*s,y*s,s,s);
    g.fillStyle=(x+y)%2?'#FFF3D6':'#B3231B';
    [[0,0],[s,0],[0,s],[s,s]].forEach(p=>{
      g.beginPath(); g.moveTo(x*s+p[0],y*s+p[1]-14); g.lineTo(x*s+p[0]+14,y*s+p[1]);
      g.lineTo(x*s+p[0],y*s+p[1]+14); g.lineTo(x*s+p[0]-14,y*s+p[1]); g.fill();
    });
  }
},[5,7]);
const clothTex = canvasTex(256,256,(g)=>{
  const s=64;
  for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.fillStyle=(x+y)%2?'#B3231B':'#FFF3D6';g.fillRect(x*s,y*s,s,s);}
},[3,3]);
const wainscotTex = canvasTex(256,128,(g,w,h)=>{
  g.fillStyle='#0B3D2E'; g.fillRect(0,0,w,h);
  g.fillStyle='#F2B705';
  for(let x=0;x<8;x++){
    g.beginPath(); g.moveTo(x*32+4,h-14); g.lineTo(x*32+16,26); g.lineTo(x*32+28,h-14); g.fill();
  }
  g.fillRect(0,8,w,7);
},[6,1]);
const woodTex = canvasTex(256,256,(g,w,h)=>{
  g.fillStyle='#8A5A33'; g.fillRect(0,0,w,h);
  for(let i=0;i<46;i++){
    g.strokeStyle=`rgba(93,58,31,${.14+Math.random()*.25})`; g.lineWidth=1+Math.random()*2.4;
    g.beginPath(); const y=Math.random()*h; g.moveTo(0,y);
    g.bezierCurveTo(w*.3,y+Math.random()*8-4,w*.7,y+Math.random()*8-4,w,y); g.stroke();
  }
  for(let x=0;x<=4;x++){g.fillStyle='rgba(93,58,31,.55)';g.fillRect(x*64-2,0,4,h);}
},[3,3]);
const roofTex = canvasTex(256,256,(g,w,h)=>{
  g.fillStyle='#D96C33'; g.fillRect(0,0,w,h);
  for(let y=0;y<6;y++){
    g.fillStyle=y%2?'#c75f2a':'#e07a3e'; g.fillRect(0,y*43,w,40);
    g.fillStyle='rgba(142,31,31,.5)'; g.fillRect(0,y*43+38,w,5);
    for(let x=0;x<8;x++){g.fillStyle='rgba(142,31,31,.35)';g.fillRect(x*32+((y%2)*16),y*43,3,40);}
  }
},[5,2]);
const curtainTex = canvasTex(256,256,(g,w,h)=>{
  for(let i=0;i<10;i++){g.fillStyle=i%2?'#F2B705':'#D96C33';g.fillRect(i*26,0,26,h);}
  const gr=g.createLinearGradient(0,0,w,0);
  gr.addColorStop(0,'rgba(0,0,0,.28)');gr.addColorStop(.5,'rgba(255,243,214,.12)');gr.addColorStop(1,'rgba(0,0,0,.28)');
  g.fillStyle=gr;g.fillRect(0,0,w,h);
},[1,1]);
const signTex = canvasTex(640,300,(g,w,h)=>{
  g.fillStyle='#0B3D2E'; g.fillRect(0,0,w,h);
  g.strokeStyle='#F2B705'; g.lineWidth=10; g.strokeRect(18,18,w-36,h-36);
  g.textAlign='center'; g.fillStyle='#FFF3D6'; g.font='700 108px Georgia,serif';
  g.fillText('Nilakandi',w/2,142);
  g.fillStyle='#F2B705'; g.font='italic 54px Georgia,serif';
  g.fillText('dapur prasmanan',w/2,228);
});
const menuBoardTex = canvasTex(720,520,(g,w,h)=>{
  g.fillStyle='#0B3D2E'; g.fillRect(0,0,w,h);
  g.strokeStyle='#F2B705'; g.lineWidth=8; g.strokeRect(20,20,w-40,h-40);
  g.textAlign='center'; g.fillStyle='#F2B705'; g.font='700 74px Georgia,serif';
  g.fillText('Papan Menu',w/2,108);
  g.fillStyle='#B3231B'; g.fillRect(150,136,w-300,10);
  const rows=[['Prasmanan','Rp45 rb/tamu'],['Nasi Kotak Ayam','Rp25 rb/box'],
    ['Tumpeng Kuning','Rp350 rb'],['Rendang Sapi','Rp185 rb'],['Sate Ayam','Rp120 rb']];
  g.font='700 44px Georgia,serif';
  rows.forEach((r,i)=>{const y=216+i*62;
    g.textAlign='left'; g.fillStyle='#FFF3D6'; g.fillText(r[0],64,y);
    g.textAlign='right'; g.fillStyle='#F2B705'; g.fillText(r[1],w-64,y);});
});
const glowTex = canvasTex(128,128,(g)=>{
  const gr=g.createRadialGradient(64,64,2,64,64,62);
  gr.addColorStop(0,'rgba(255,214,120,.95)');gr.addColorStop(.4,'rgba(242,183,5,.42)');gr.addColorStop(1,'rgba(242,183,5,0)');
  g.fillStyle=gr;g.fillRect(0,0,128,128);
});

let renderer=null, scene=null, camera=null, glOK=false;
try{
  renderer=new THREE.WebGLRenderer({canvas:$('#gl'),antialias:true,powerPreference:'high-performance'});
  glOK=true;
}catch(e){ glOK=false; }
if(!glOK){
  document.body.classList.add('fallback');
  $('#fallbackNote').hidden=false;
  $('#loading').hidden=true;
}
const steamSprites=[], floaters=[];
let catTail=null;

function box(parent,w,h,d,color,x=0,y=0,z=0,opts={}){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),opts.material||mat(color,opts.matOpts));
  m.position.set(x,y,z);
  if(opts.ry)m.rotation.y=opts.ry; if(opts.rx)m.rotation.x=opts.rx; if(opts.rz)m.rotation.z=opts.rz;
  m.castShadow=!!opts.shadow; m.receiveShadow=true; parent.add(m); return m;
}
function cyl(parent,rt,rb,h,color,x=0,y=0,z=0,opts={}){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,opts.seg||20),opts.material||mat(color,opts.matOpts));
  m.position.set(x,y,z);
  if(opts.ry)m.rotation.y=opts.ry; if(opts.rx)m.rotation.x=opts.rx; if(opts.rz)m.rotation.z=opts.rz;
  m.castShadow=!!opts.shadow; m.receiveShadow=true; parent.add(m); return m;
}
function sph(parent,r,color,x=0,y=0,z=0,opts={}){
  const m=new THREE.Mesh(new THREE.SphereGeometry(r,opts.seg||20,Math.max(10,(opts.seg||20)*.72|0)),opts.material||mat(color,opts.matOpts));
  m.position.set(x,y,z); if(opts.scale)m.scale.set(...opts.scale);
  m.castShadow=!!opts.shadow; parent.add(m); return m;
}
function cone(parent,r,h,color,x=0,y=0,z=0,opts={}){
  const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,opts.seg||20),opts.material||mat(color,opts.matOpts));
  m.position.set(x,y,z);
  if(opts.ry)m.rotation.y=opts.ry; if(opts.rx)m.rotation.x=opts.rx; if(opts.rz)m.rotation.z=opts.rz;
  m.castShadow=!!opts.shadow; parent.add(m); return m;
}
function plane(parent,w,h,material,x=0,y=0,z=0,opts={}){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);
  m.position.set(x,y,z);
  if(opts.ry)m.rotation.y=opts.ry; if(opts.rx)m.rotation.x=opts.rx; if(opts.rz)m.rotation.z=opts.rz;
  m.receiveShadow=true; parent.add(m); return m;
}
function addSteam(parent,x,y,z,count=6,spread=.4){
  const tex=canvasTex(64,64,(g)=>{const gr=g.createRadialGradient(32,32,2,32,32,30);
    gr.addColorStop(0,'rgba(255,243,214,.85)');gr.addColorStop(1,'rgba(255,243,214,0)');
    g.fillStyle=gr;g.fillRect(0,0,64,64);});
  for(let i=0;i<count;i++){
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,opacity:.5,depthWrite:false}));
    s.position.set(x+(Math.random()-.5)*spread,y,z+(Math.random()-.5)*spread);
    s.scale.set(.4,.4,1); parent.add(s);
    steamSprites.push({s,baseY:y,x:s.position.x,off:Math.random()});
  }
}
function tree(parent,x,z,s=1){
  const t=new THREE.Group(); t.position.set(x,0,z); t.scale.setScalar(s); parent.add(t);
  cyl(t,.16,.26,2.2,C.kayuGelap,0,1.1,0,{seg:8,shadow:true});
  const leaf=(r,px,py,pz,c)=>sph(t,r,c,px,py,pz,{seg:10,shadow:true,matOpts:{flatShading:true}});
  leaf(1.25,0,3.1,0,C.hijau); leaf(.9,.85,2.55,.2,0x14532d); leaf(.85,-.8,2.65,-.15,C.daun); leaf(.7,.1,3.85,0,0x14532d);
  return t;
}
function chair(parent,x,z,ry){
  const c=new THREE.Group(); c.position.set(x,0,z); c.rotation.y=ry; parent.add(c);
  const wood=new THREE.MeshStandardMaterial({map:woodTex,roughness:.85});
  box(c,.58,.07,.54,0,0,.55,0,{material:wood,shadow:true});
  [[-.24,-.22],[.24,-.22],[-.24,.22],[.24,.22]].forEach(l=>box(c,.07,.55,.07,C.kayuGelap,l[0],.27,l[1]));
  box(c,.07,.92,.07,C.kayuGelap,-.24,1.0,-.24); box(c,.07,.92,.07,C.kayuGelap,.24,1.0,-.24);
  [.78,1.02,1.26].forEach(y=>box(c,.55,.11,.05,0,0,y,-.24,{material:wood}));
  return c;
}
function diningTable(parent,x,z){
  const t=new THREE.Group(); t.position.set(x,0,z); parent.add(t);
  const cloth=new THREE.MeshStandardMaterial({map:clothTex,roughness:.95});
  box(t,1.7,.09,1.25,0,0,1.0,0,{material:cloth,shadow:true});
  box(t,1.74,.34,1.29,0,0,.8,0,{material:cloth});
  [[-.74,-.5],[.74,-.5],[-.74,.5],[.74,.5]].forEach(l=>box(t,.09,.78,.09,C.kayuGelap,l[0],.39,l[1]));
  cyl(t,.3,.25,.05,C.krem,-.42,1.08,.18,{seg:18}); cyl(t,.3,.25,.05,C.krem,.45,1.08,-.2,{seg:18});
  sph(t,.17,C.terra,-.42,1.13,.18,{scale:[1,.45,1]}); sph(t,.17,C.mustard,.45,1.13,-.2,{scale:[1,.45,1]});
  cyl(t,.08,.06,.22,0xffffff,.02,1.16,.4,{seg:12,material:mat(0xdff2f7,{transparent:true,opacity:.55,roughness:.15})});
  cone(t,.24,.36,C.daun,0,1.24,-.05,{seg:10});
  chair(t,0,1.02,Math.PI); chair(t,0,-1.02,0); chair(t,1.22,0,-Math.PI/2); chair(t,-1.22,0,Math.PI/2);
  return t;
}
function lamp(parent,x,z,withLight){
  cyl(parent,.025,.025,1.15,C.hijau,x,4.15,z,{seg:6});
  cone(parent,.5,.48,C.hijau,x,3.52,z,{seg:20,shadow:true});
  sph(parent,.16,0xffe1a0,x,3.32,z,{matOpts:{emissive:0xffc65e,emissiveIntensity:2.2}});
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,transparent:true,opacity:.85,depthWrite:false}));
  glow.position.set(x,3.3,z); glow.scale.set(1.9,1.9,1); parent.add(glow);
  if(withLight){
    const p=new THREE.PointLight(0xffb45e,20,13,1.9); p.position.set(x,3.15,z); parent.add(p);
  }
}
function buildCat(parent,x,z){
  const cat=new THREE.Group(); cat.position.set(x,0,z); cat.rotation.y=-.55; parent.add(cat);
  const fur=0x211d1c;
  sph(cat,.3,fur,0,.3,0,{scale:[1,1.08,.9],shadow:true});
  sph(cat,.22,fur,0,.74,.05,{shadow:true});
  cone(cat,.09,.2,fur,-.13,.97,.05,{seg:8}); cone(cat,.09,.2,fur,.13,.97,.05,{seg:8});
  sph(cat,.04,C.mustard,-.08,.77,.25,{matOpts:{emissive:0xF2B705,emissiveIntensity:.8}});
  sph(cat,.04,C.mustard,.08,.77,.25,{matOpts:{emissive:0xF2B705,emissiveIntensity:.8}});
  cyl(cat,.08,.1,.38,fur,-.16,.19,.27,{seg:8}); cyl(cat,.08,.1,.38,fur,.16,.19,.27,{seg:8});
  catTail=new THREE.Group(); catTail.position.set(.27,.16,-.2); cat.add(catTail);
  cyl(catTail,.05,.065,.66,fur,.15,.27,0,{rz:-.65,seg:8});
}

function buildWorld(){
  scene=new THREE.Scene();
  scene.background=new THREE.Color(C.langit);
  scene.fog=new THREE.Fog(C.langit,34,78);
  camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.1,140);

  scene.add(new THREE.HemisphereLight(0xfff3d6,0x3a5a3a,.95));
  const sun=new THREE.DirectionalLight(0xffe3ae,2.0);
  sun.position.set(11,17,15); sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.camera.left=-17;sun.shadow.camera.right=17;sun.shadow.camera.top=17;sun.shadow.camera.bottom=-17;
  sun.shadow.camera.far=55; sun.shadow.bias=-0.0006; scene.add(sun);

  const W=new THREE.Group(); scene.add(W);
  const woodMat=new THREE.MeshStandardMaterial({map:woodTex,roughness:.85});

  /* ===== EKSTERIOR: warung krem, atap genteng, langit luas ===== */
  plane(W,80,34,mat(0x4c7a45),0,-.03,20,{rx:-Math.PI/2});
  plane(W,80,5,mat(0x4a423c),0,.0,12.5,{rx:-Math.PI/2});
  for(let i=-7;i<=7;i++) box(W,1.7,.02,.24,C.krem,i*3.6,.02,12.5);
  plane(W,15,7,new THREE.MeshStandardMaterial({map:floorTex,roughness:.9}),0,.015,3.6,{rx:-Math.PI/2});
  for(let i=0;i<4;i++) cyl(W,.55,.62,.09,0xc99a5b,0,.05,8.2-i*1.1,{seg:10});

  const house=new THREE.Group(); W.add(house);
  /* dinding krem dengan lubang pintu tengah, rangka kayu gelap */
  box(house,4.7,3.9,.42,C.krem,-3.35,1.95,0,{shadow:true});
  box(house,4.7,3.9,.42,C.krem, 3.35,1.95,0,{shadow:true});
  box(house,2.0,1.05,.42,C.krem,0,3.38,0);
  [-5.65,-1.05,1.05,5.65].forEach(x=>box(house,.3,3.95,.5,C.kayuGelap,x,1.97,.02));
  box(house,11.7,.34,.54,C.kayuGelap,0,3.98,.02);
  box(house,11.7,.3,.54,C.hijau,0,.15,.02);
  /* sisi bangunan */
  box(house,.42,3.9,7,C.krem,-5.65,1.95,-3.5,{shadow:true});
  box(house,.42,3.9,7,C.krem, 5.65,1.95,-3.5,{shadow:true});
  /* atap genteng terracotta berbaris ridge */
  const roofMat=new THREE.MeshStandardMaterial({map:roofTex,roughness:.9});
  box(house,12.9,.16,4.9,0,0,5.02,1.02,{material:roofMat,rx:.55,shadow:true});
  box(house,12.9,.16,4.9,0,0,5.02,-3.42,{material:roofMat,rx:-.55,shadow:true});
  cyl(house,.24,.24,13.0,C.terra,0,6.28,-1.2,{rz:Math.PI/2,seg:14,shadow:true});
  for(let i=0;i<13;i++) sph(house,.25,i%2?C.terra:0xc75f2a,-6+i,6.34,-1.2,{scale:[1,.72,1]});
  box(house,12.9,.3,.34,C.kayuGelap,0,4.02,2.62);
  /* segitiga gable krem */
  const gableShape=new THREE.Shape();
  gableShape.moveTo(-5.7,0); gableShape.lineTo(5.7,0); gableShape.lineTo(0,2.2); gableShape.closePath();
  const gable=new THREE.Mesh(new THREE.ExtrudeGeometry(gableShape,{depth:.3,bevelEnabled:false}),mat(C.krem));
  gable.position.set(0,4.05,-.15); gable.castShadow=true; house.add(gable);
  cyl(house,.42,.42,.16,C.mustard,0,4.95,.24,{rx:Math.PI/2,seg:22});
  cyl(house,.3,.3,.18,C.hijau,0,4.95,.25,{rx:Math.PI/2,seg:22});
  /* jendela menyala rangka gelap + tirai merah */
  [-3.35,3.35].forEach(x=>{
    box(house,1.9,2.3,.2,C.kayuGelap,x,2.05,.24);
    plane(house,1.62,2.02,mat(0xffd98a,{emissive:0xf2a81e,emissiveIntensity:.8}),x,2.05,.36);
    box(house,.09,2.02,.06,C.kayuGelap,x,2.05,.4);
    box(house,1.62,.09,.06,C.kayuGelap,x,2.05,.4);
    box(house,.4,1.55,.05,C.merah,x-.58,2.42,.43);
    box(house,.4,1.55,.05,C.merah,x+.58,2.42,.43);
    box(house,2.1,.16,.55,0, x,.8,.38,{material:woodMat});
    [-.6,0,.6].forEach(dx=>{sph(house,.17,C.daun,x+dx,1.02,.42);sph(house,.1,C.terra,x+dx+.08,1.13,.48);});
  });
  /* pintu kayu terbuka, cahaya hangat dari dalam */
  box(house,.24,3.0,.34,C.kayuGelap,-1.02,1.5,0);
  box(house,.24,3.0,.34,C.kayuGelap, 1.02,1.5,0);
  box(house,2.28,.26,.34,C.kayuGelap,0,2.98,0);
  const doorL=box(house,.92,2.82,.09,0,-1.3,1.44,.4,{material:woodMat,ry:1.0,shadow:true});
  const doorR=box(house,.92,2.82,.09,0, 1.3,1.44,.4,{material:woodMat,ry:-1.0,shadow:true});
  [doorL,doorR].forEach(d=>sph(d,.06,C.mustard,.34,0,.09));
  plane(house,1.9,2.85,mat(0xffc65e,{emissive:0xf2a81e,emissiveIntensity:.55,transparent:true,opacity:.32}),0,1.45,-.32);
  box(house,2.7,.16,1.0,0xc99a5b,0,.08,.62);
  /* papan nama di fasad, tidak kepotong */
  box(house,2.55,1.18,.14,C.hijau,0,3.52,.34,{shadow:true});
  plane(house,2.43,1.08,new THREE.MeshStandardMaterial({map:signTex,roughness:.8}),0,3.52,.42);
  /* pot, pohon sisi, lampu, pagar rendah */
  [-5.0,-2.1,2.1,5.0].forEach((x,i)=>{
    cyl(house,.4,.29,.6,C.terra,x,.3,1.2,{seg:12,shadow:true});
    sph(house,.52,i%2?C.daun:C.hijau,x,1.0,1.2,{seg:12,shadow:true,matOpts:{flatShading:true}});
  });
  tree(W,-8.6,2.2,1.15); tree(W,8.8,2.0,1.3); tree(W,-11.5,-1,.95); tree(W,11.8,-1.5,1.0);
  [-7.2,7.2].forEach(x=>{
    cyl(W,.06,.08,3.5,C.hijau,x,1.75,6.8,{seg:8});
    sph(W,.23,0xffe1a0,x,3.62,6.8,{matOpts:{emissive:0xf2a81e,emissiveIntensity:1.5}});
    cone(W,.42,.34,C.hijau,x,3.92,6.8,{seg:14});
  });
  for(let i=-8;i<=8;i++){ if(Math.abs(i)<2)continue; box(W,.13,.92,.08,C.kayu,i*1.02,.46,7.8); }
  box(W,6.6,.11,.07,C.kayu,-5.1,.8,7.8); box(W,6.6,.11,.07,C.kayu,5.1,.8,7.8);
  /* awan datar putih + matahari lembut */
  [[-11,13,-14],[9,14.5,-18],[-2,15.5,-24],[15,12,-8]].forEach(p=>{
    const cl=new THREE.Group(); cl.position.set(...p); W.add(cl);
    const cm=new THREE.MeshBasicMaterial({color:0xffffff});
    const a=sph(cl,1.5,0xffffff,0,0,0,{scale:[1.7,.55,.8]}); a.material=cm;
    const b=sph(cl,1.05,0xffffff,1.6,.28,0,{scale:[1.35,.55,.8]}); b.material=cm;
    const c2=sph(cl,.95,0xffffff,-1.5,.2,0,{scale:[1.25,.5,.8]}); c2.material=cm;
  });
  const sunBall=sph(W,1.2,C.mustard,15,13,-16,{matOpts:{emissive:0xF2B705,emissiveIntensity:1.1}});
  sunBall.castShadow=false;

  /* ===== INTERIOR ===== */
  const room=new THREE.Group(); W.add(room);
  plane(room,11.4,15.5,new THREE.MeshStandardMaterial({map:floorTex,roughness:.85}),0,0,-7.9,{rx:-Math.PI/2});
  const wainscotMat=new THREE.MeshStandardMaterial({map:wainscotTex,roughness:.9});
  /* dinding sisi: krem atas, wainscot hijau segitiga emas bawah */
  [-5.65,5.65].forEach(x=>{
    const ry=x<0?Math.PI/2:-Math.PI/2;
    const g=new THREE.Group(); g.position.set(x,0,-7.9); g.rotation.y=ry; room.add(g);
    box(g,15.5,2.3,.3,C.krem,0,3.55,0);
    const w=box(g,15.5,1.55,.32,0,0,.78,.01,{material:wainscotMat});
    box(g,15.5,.14,.38,C.kayu,0,1.62,.01);
    box(g,15.5,.85,.3,C.merah,0,2.02,0);
  });
  /* dinding belakang merah penuh + wainscot */
  const back=new THREE.Group(); back.position.set(0,0,-15.6); room.add(back);
  box(back,11.4,3.15,.3,C.merah,0,3.12,0);
  box(back,11.4,1.55,.34,0,0,.78,.02,{material:wainscotMat});
  box(back,11.4,.14,.4,C.kayu,0,1.62,.02);
  /* plafon papan kayu + balok */
  plane(room,11.4,15.5,new THREE.MeshStandardMaterial({map:woodTex,roughness:.9,side:THREE.DoubleSide}),0,4.72,-7.9,{rx:Math.PI/2});
  for(let i=0;i<5;i++) box(room,11.4,.24,.32,C.kayuGelap,0,4.5,-1.6-i*3.3);
  /* pintu tirai garis oranye-kuning di dinding belakang */
  const curtain=new THREE.Group(); curtain.position.set(2.4,0,-15.38); room.add(curtain);
  box(curtain,2.1,3.3,.18,C.kayuGelap,0,1.65,-.06);
  plane(curtain,1.82,3.05,new THREE.MeshStandardMaterial({map:curtainTex,roughness:.95,side:THREE.DoubleSide}),0,1.56,.06);
  box(curtain,2.3,.2,.3,C.kayuGelap,0,3.36,.02);
  sph(curtain,.09,C.mustard,-.95,3.36,.12); sph(curtain,.09,C.mustard,.95,3.36,.12);
  /* jam bundar dinding belakang */
  const clock=new THREE.Group(); clock.position.set(-2.9,3.55,-15.38); room.add(clock);
  cyl(clock,.56,.56,.1,C.kayuGelap,0,0,0,{rx:Math.PI/2,seg:26});
  cyl(clock,.47,.47,.11,C.krem,0,0,.01,{rx:Math.PI/2,seg:26});
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2;box(clock,.045,.1,.03,C.hijau,Math.sin(a)*.38,Math.cos(a)*.38,.08,{rz:-a});}
  box(clock,.05,.36,.03,C.merahTua,0,.13,.09); box(clock,.3,.05,.03,C.hijau,.1,-.05,.09,{rz:-.5});
  sph(clock,.06,C.mustard,0,0,.1);
  /* bingkai foto makanan */
  const texLoader=new THREE.TextureLoader();
  [['img/prasmanan.jpg',-5.42,3.35,-5.2,Math.PI/2],['img/tumpeng.jpg',5.42,3.35,-6.4,-Math.PI/2],
   ['img/nasikotak.jpg',-4.9,3.4,-15.4,0],['img/prasmanan.jpg',5.42,3.35,-11.4,-Math.PI/2]].forEach(f=>{
    const g=new THREE.Group(); g.position.set(f[1],f[2],f[3]); g.rotation.y=f[4]; room.add(g);
    box(g,1.55,1.16,.09,C.kayuGelap,0,0,0);
    const t=texLoader.load(f[0]); t.colorSpace=THREE.SRGBColorSpace;
    plane(g,1.37,.98,new THREE.MeshStandardMaterial({map:t,roughness:.9}),0,0,.06);
  });
  /* papan menu gelap di dinding belakang, tujuan akhir kamera */
  const board=new THREE.Group(); board.position.set(-.15,3.02,-15.4); room.add(board);
  box(board,2.86,2.14,.12,C.kayuGelap,0,0,0,{shadow:true});
  plane(board,2.66,1.94,new THREE.MeshStandardMaterial({map:menuBoardTex,roughness:.85}),0,0,.08);
  /* lampu enamel hijau menyala */
  lamp(room,-2.5,-4.2,true); lamp(room,2.5,-4.2,false);
  lamp(room,-2.5,-8.6,false); lamp(room,2.5,-8.6,true);
  lamp(room,0,-12.6,true);
  /* deretan meja taplak kotak + kursi ladder-back */
  diningTable(room,-2.9,-4.4); diningTable(room,2.9,-4.4);
  diningTable(room,-2.9,-8.8); diningTable(room,2.9,-8.8);
  diningTable(room,-3.1,-12.9);
  /* counter dapur sisi kiri belakang + panci beruap + rak toples */
  const kitchen=new THREE.Group(); kitchen.position.set(-4.85,0,-12.6); room.add(kitchen);
  box(kitchen,1.35,1.0,4.6,C.hijau,0,.5,0,{shadow:true});
  box(kitchen,1.5,.1,4.8,0,0,1.05,0,{material:woodMat});
  const pot=new THREE.Group(); pot.position.set(0,1.1,-1.1); kitchen.add(pot);
  cyl(pot,.48,.4,.58,C.metal,0,.29,0,{seg:20,shadow:true,matOpts:{metalness:.55,roughness:.35}});
  cyl(pot,.46,.46,.06,C.krem,0,.59,0,{seg:20});
  addSteam(pot,0,.68,0,7,.45);
  cyl(kitchen,.36,.27,.13,0x2b2320,0,1.16,.35,{seg:18});
  for(let i=0;i<3;i++) box(kitchen,.66,.28,.66,i%2?0xc99a5b:0xd9b078,0,1.24+i*.29,1.55,{ry:i*.13,shadow:true});
  [2.0,2.65].forEach(y=>box(kitchen,.44,.07,3.2,0,-.5,y,-.4,{material:woodMat}));
  [C.mustard,C.terra,C.krem,C.daun,C.merah,0xf2c14e].forEach((c,i)=>{
    cyl(kitchen,.14,.14,.4,c,-.5,2.24,-1.7+i*.52,{seg:10});
    cyl(kitchen,.12,.12,.34,[C.terra,C.krem,C.daun,C.mustard,0xf2c14e,C.merah][i],-.5,2.86,-1.55+i*.5,{seg:10});
  });
  /* tanaman pot + botol di sudut */
  [[-4.9,-2.2],[4.9,-2.4],[4.9,-13.8]].forEach(p=>{
    cyl(room,.4,.29,.58,C.terra,p[0],.29,p[1],{seg:12,shadow:true});
    sph(room,.55,C.daun,p[0],1.02,p[1],{seg:12,shadow:true,matOpts:{flatShading:true}});
    sph(room,.38,C.hijau,p[0]+.34,1.3,p[1]+.1,{seg:10,matOpts:{flatShading:true}});
  });
  [[4.7,-10.6,C.merah],[5.05,-10.25,C.mustard],[4.75,-9.95,C.hijau]].forEach(b=>{
    cyl(room,.13,.15,.62,b[2],b[0],.31,b[1],{seg:12});
    cyl(room,.05,.09,.26,b[2],b[0],.75,b[1],{seg:10});
  });
  buildCat(room,1.9,-11.2);
  /* cabai + daun melayang kecil */
  const chili=new THREE.Group(); chili.position.set(-4.2,2.3,-10.8); room.add(chili);
  cone(chili,.12,.58,C.merah,0,0,0,{rz:2.4,seg:10}); cyl(chili,.04,.05,.18,C.daun,-.24,.17,0,{rz:.7,seg:8});
  floaters.push({obj:chili,base:2.3,phase:0});
  const leaf=new THREE.Group(); leaf.position.set(4.3,2.45,-7.4); room.add(leaf);
  sph(leaf,.4,C.daun,0,0,0,{scale:[1.5,.16,.55]});
  floaters.push({obj:leaf,base:2.45,phase:2});

  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.1;
  resize();
  let tri=0; scene.traverse(o=>{if(o.geometry){const g=o.geometry;
    tri+=(g.index?g.index.count:g.attributes.position.count)/3;}});
  window.__triangles=Math.round(tri);
  $('#loading').hidden=true;
}

/* kamera scrub: timeline keyframe 5 beat — hero jauh punch-in fasad, pintu,
   interior wide, dinding belakang, pan kanan. Tiap segmen easeInOut lalu tahan
   singkat; pose adalah fungsi murni dari p sehingga scrub maju-mundur simetris. */
const easeInOutCubic = t => t<.5 ? 4*t*t*t : 1-Math.pow(-2*t+2,3)/2;
const clamp01 = v => Math.min(1,Math.max(0,v));
const v3 = (x,y,z) => new THREE.Vector3(x,y,z);
const CAM_POSES = [
  {pos:v3(0,2.05,26),     look:v3(0,4.5,0)},        // awal: hero jauh, fasad utuh
  {pos:v3(0,2.15,16.2),   look:v3(0,3.45,.3)},      // beat 0: punch-in fasad
  {pos:v3(0,1.92,5.0),    look:v3(0,2.05,.6)},      // beat 1: pintu
  {pos:v3(0,3.05,-.9),    look:v3(0,1.55,-9)},      // beat 2: interior wide
  {pos:v3(-1.35,2.8,-8.9),look:v3(.9,2.45,-15.5)},  // beat 3: dinding belakang
  {pos:v3(-2.1,2.62,-9.9),look:v3(-.12,2.95,-15.4)} // beat 4: menghadap papan menu
];
const CAM_BEATS = [
  {dur:1.45, hold:.32, caption:'Depan dapur Nilakandi. Gulir pelan, kameranya masuk.'},
  {dur:1.30, hold:.26, caption:'Mendekat ke pintu, papan namanya terbaca.'},
  {dur:1.50, hold:.30, caption:'Lewat kusen pintu, ruang makannya terbuka lebar.'},
  {dur:1.35, hold:.28, caption:'Menyusuri ruangan ke dinding belakang.'},
  {dur:1.25, hold:.34, caption:'Sampai di papan menu. Gulir lagi, pilih hidangannya.'}
];
const CAM_TOTAL = CAM_BEATS.reduce((s,b)=>s+b.dur+b.hold,0);
const _pos=new THREE.Vector3(),_look=new THREE.Vector3();
function cameraAt(p){
  let t=p*CAM_TOTAL,i=0;
  while(i<CAM_BEATS.length-1 && t>CAM_BEATS[i].dur+CAM_BEATS[i].hold){
    t-=CAM_BEATS[i].dur+CAM_BEATS[i].hold; i++;
  }
  const b=CAM_BEATS[i];
  const k=easeInOutCubic(clamp01(t/b.dur));
  _pos.lerpVectors(CAM_POSES[i].pos,CAM_POSES[i+1].pos,k);
  _look.lerpVectors(CAM_POSES[i].look,CAM_POSES[i+1].look,k);
  return {beat:i,k,holding:t>=b.dur};
}
function runwayProgress(){
  if(params.has('p')) return Math.min(1,Math.max(0,parseFloat(params.get('p'))||0));
  const runway=document.querySelector('.runway');
  const total=runway.offsetHeight-innerHeight;
  return Math.min(1,Math.max(0,scrollY/Math.max(1,total)));
}
let currentP=0,lastCaption=-1;
function applyCamera(p){
  const hero=$('#heroCopy'), cap=$('#caption');
  const fade=easeInOutCubic(clamp01((p-.045)/.13));
  hero.style.opacity=1-fade;
  hero.style.transform=`translateY(${-fade*46}px)`;
  const cam=cameraAt(p);
  if(cam.beat!==lastCaption){
    cap.textContent=CAM_BEATS[cam.beat].caption;
    if(lastCaption>=0){cap.classList.remove('swap');void cap.offsetWidth;cap.classList.add('swap');}
    lastCaption=cam.beat;
  }
  document.querySelectorAll('.steps span').forEach((s,i)=>s.classList.toggle('on',i===Math.min(2,cam.beat>>1)));
  window.__cam={p,beat:cam.beat,k:cam.k,holding:cam.holding,pos:_pos.toArray(),look:_look.toArray()};
  if(!glOK)return;
  /* portrait: mundur sedikit saat di luar supaya bangunan utuh tidak kepotong */
  if(camera.aspect<.8 && _pos.z>4.5) _pos.z+=clamp01((_pos.z-4.5)/14)*2.4;
  camera.position.copy(_pos); camera.lookAt(_look);
}
function resize(){
  if(!glOK)return;
  const mobile=innerWidth<700;
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,mobile?1:1.5));
  renderer.setSize(innerWidth,innerHeight,false); /* CSS canvas 100lvh, tidak ada sisa biru */
  camera.aspect=innerWidth/innerHeight;
  camera.fov=camera.aspect<.8?64:55;
  camera.updateProjectionMatrix();
}
addEventListener('resize',resize);

let frames=0,fpsT=performance.now();
window.__fps=0; window.__triangles=0;
function tick(now){
  requestAnimationFrame(tick);
  const target=runwayProgress();
  if(reduced||params.has('p')) currentP=target;
  else{
    currentP+=(target-currentP)*.16;
    if(Math.abs(target-currentP)<.0004)currentP=target;
  }
  applyCamera(currentP);
  if(!glOK||document.hidden)return;
  if(!reduced){
    const t=now/1000;
    for(const st of steamSprites){
      const cyc=(t*.22+st.off)%1;
      st.s.position.y=st.baseY+cyc*1.1;
      st.s.position.x=st.x+Math.sin(t*1.6+st.off*9)*.08*cyc;
      st.s.material.opacity=.5*(1-cyc);
      const sc=.34+cyc*.52; st.s.scale.set(sc,sc,1);
    }
    for(const f of floaters){
      f.obj.position.y=f.base+Math.sin(t*1.3+f.phase)*.12;
      f.obj.rotation.y+=.004;
    }
    if(catTail)catTail.rotation.z=Math.sin(t*2.2)*.28;
  }
  renderer.render(scene,camera);
  frames++;
  if(now-fpsT>=1000){window.__fps=frames;frames=0;fpsT=now;}
}

/* ---------- state, menu, meja, struk ---------- */
function subtotal(item){
  const q=state.qty[item.id]; if(q===0)return 0;
  if(item.unit==='tamu')return state.guests?item.price*state.guests:null;
  return item.price*q;
}
function totals(){
  let total=0,pending=false,any=false,count=0;
  for(const item of ITEMS) if(state.qty[item.id]>0){
    any=true; count+=state.qty[item.id];
    const s=subtotal(item);
    if(s===null)pending=true; else total+=s;
  }
  return{total,pending,any,count};
}
function totalText(t){
  if(!t.any)return 'Belum ada yang dipilih.';
  return t.pending?`${rp(t.total)} + belum dihitung` : rp(t.total);
}
function message(){
  const name=state.name.trim()||'belum mengisi nama';
  let dateTxt='tanggal belum ditentukan';
  if(state.date){const d=new Date(state.date+'T00:00:00');
    if(!isNaN(d))dateTxt=d.toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'});}
  const lines=ITEMS.filter(i=>state.qty[i.id]>0).map(i=>{
    const s=subtotal(i);
    return `- ${i.name} (${i.contents}) x${state.qty[i.id]} ${i.unit}, contoh ${s===null?'belum dihitung (tamu belum diisi)':rp(s)}`;
  });
  const t=totals();
  const totalTxt=!t.any?'belum ada paket dipilih':(t.pending?rp(t.total)+' + paket per tamu belum dihitung':rp(t.total));
  return `Halo Nilakandi Catering, saya ${name}.\nSaya ingin bertanya pesanan untuk acara ${dateTxt}.\nPilihan dari website:\n${lines.length?lines.join('\n'):'- belum memilih paket, ingin bertanya dulu'}\nJumlah tamu: ${state.guests??'belum diisi'}\nCatatan: ${state.note.trim()||'tidak ada'}\nEstimasi contoh dari website: ${totalTxt}. Mohon info harga resmi, ketersediaan tanggal, dan detail menunya. Terima kasih.`;
}
function renderPills(){
  $('#pills').innerHTML=CATS.map(c=>
    `<button type="button" role="tab" class="pill${state.cat===c.id?' on':''}" data-cat="${c.id}" aria-selected="${state.cat===c.id}">${c.label}</button>`
  ).join('');
}
let menuRevealed=false;
function renderMenu(){
  const list=ITEMS.filter(i=>state.cat==='semua'||i.cat===state.cat);
  $('#menuGrid').innerHTML=list.map((i,idx)=>{
    const q=state.qty[i.id];
    const control=q===0
      ? `<button type="button" class="add-sticker" data-add="${i.id}" aria-label="Tambah ${i.name} ke meja">+</button>`
      : `<div class="qty-sticker">
           <button type="button" data-minus="${i.id}" aria-label="Kurangi ${i.name}">−</button>
           <span class="qty-num" aria-label="Jumlah ${i.name}">${q}</span>
           <button type="button" data-add="${i.id}" aria-label="Tambah ${i.name}">+</button>
         </div>`;
    return `<article class="dish${menuRevealed||reduced?' in':''}" style="--d:${idx*80}ms">
      <img src="${i.img}" alt="${i.alt}" loading="lazy" style="object-position:${i.pos}${i.zoom?`;transform:scale(${i.zoom})`:``}">
      <div class="scrim"></div>
      <span class="tag">contoh · ilustrasi</span>
      <div class="dish-body">
        <h3>${i.name}</h3>
        <p class="desc">${i.desc}</p>
        <p class="price">${rp(i.price)} <span>/ ${i.unit}</span></p>
      </div>
      ${control}
    </article>`;
  }).join('');
}
let platesRevealed=false,justLanded=null;
function renderPlates(){
  const chosen=ITEMS.filter(i=>state.qty[i.id]>0);
  $('#tableEmpty').hidden=chosen.length>0;
  $('#plates').innerHTML=chosen.map((i,idx)=>`
    <div class="plate${platesRevealed&&i.id!==justLanded?' settled':''}" style="animation-delay:${i.id===justLanded?0:idx*0.09}s">
      <span class="leaf" aria-hidden="true"></span>
      <span class="cutlery" aria-hidden="true"></span>
      <div class="dish-ring"><img src="${i.img}" alt="${i.alt}" style="object-position:${i.pos}${i.zoom?`;transform:scale(${i.zoom})`:``}"></div>
      <button type="button" class="remove" data-remove="${i.id}" aria-label="Hapus ${i.name} dari meja">×</button>
      <span class="count" aria-label="Jumlah ${state.qty[i.id]}">${state.qty[i.id]}</span>
      <span class="plate-name">${i.name}</span>
    </div>`).join('');
  const t=totals();
  $('#tableTotal').textContent=!t.any
    ? 'Piring yang kamu pilih mendarat di meja ini, lengkap dengan jumlahnya.'
    : t.pending
      ? `Estimasi contoh sementara ${rp(t.total)}. Paket per tamu belum dihitung karena tamu belum diisi di struk.`
      : `Estimasi contoh di meja ini: ${rp(t.total)}${state.guests?` untuk ${state.guests} tamu`:''}.`;
}
function renderReceipt(){
  const chosen=ITEMS.filter(i=>state.qty[i.id]>0);
  $('#receiptLines').innerHTML=chosen.length?chosen.map(i=>{
    const s=subtotal(i);
    return `<div class="line">
      <div class="line-main"><strong>${i.name}</strong>
        <small>${rp(i.price)} / ${i.unit} · harga contoh</small></div>
      <div class="stepper">
        <button type="button" data-minus="${i.id}" aria-label="Kurangi ${i.name}">−</button>
        <span class="qty-num">${state.qty[i.id]}</span>
        <button type="button" data-add="${i.id}" aria-label="Tambah ${i.name}">+</button>
      </div>
      <span class="line-sub">${s===null?'belum dihitung':rp(s)}</span>
    </div>`;
  }).join('')
    : '<p class="line-empty">Belum ada yang dipilih. Tetap boleh bertanya lewat WhatsApp, atau balik ke papan menu dan ketuk tombol kuningnya.</p>';
  const t=totals();
  $('#receiptTotal').textContent=t.any?`Estimasi contoh: ${totalText(t)}`:'Estimasi contoh: belum ada';
  $('#guestBig').textContent=state.guests??0;
  const msg=message();
  $('#waPreview').value=msg;
  $('#waBtn').href=`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
  animateTotal(t);
  const badge=$('#mejaBadge');
  if(badge){badge.hidden=!t.any;badge.textContent=t.count;}
  $('#totalBarSub').textContent=t.any
    ? `${t.count} pilihan${state.guests?` · ${state.guests} tamu`:''}${t.pending?' · tamu belum diisi':''}`
    : 'belum ada pilihan';
}
let shownTotal=0,totalAnim=null;
function animateTotal(t){
  const el=$('#totalBarValue');
  const target=t.any?t.total:0;
  const suffix=t.any&&t.pending?' + belum dihitung':'';
  if(reduced||shownTotal===target){shownTotal=target;el.textContent=t.any?totalText(t):'Rp0';return;}
  cancelAnimationFrame(totalAnim);
  const from=shownTotal,start=performance.now(),dur=550;
  el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump');
  const step=now=>{
    const k=Math.min(1,(now-start)/dur),e=1-Math.pow(1-k,3);
    shownTotal=Math.round(from+(target-from)*e);
    el.textContent=rp(shownTotal)+suffix;
    if(k<1)totalAnim=requestAnimationFrame(step);
    else{shownTotal=target;el.textContent=t.any?totalText(t):'Rp0';}
  };
  totalAnim=requestAnimationFrame(step);
}
function flyToMeja(fromEl,item){
  if(reduced||!fromEl)return;
  const r=fromEl.getBoundingClientRect();
  const table=$('#tabletop').getBoundingClientRect();
  const tableVisible=table.top<innerHeight&&table.bottom>0;
  const dest=tableVisible
    ? {x:table.left+table.width/2,y:table.top+table.height/2}
    : (()=>{const b=$('#navMeja').getBoundingClientRect();return{x:b.left+b.width/2,y:b.top+b.height/2};})();
  const img=document.createElement('img');
  img.src=item.img;img.className='fly-plate';img.alt='';
  const size=76;
  img.style.cssText=`left:${r.left+r.width/2-size/2}px;top:${r.top+r.height/2-size/2}px;width:${size}px;height:${size}px`;
  document.body.appendChild(img);
  const dx=dest.x-(r.left+r.width/2),dy=dest.y-(r.top+r.height/2);
  img.animate([
    {transform:'translate(0,0) scale(.55) rotate(-8deg)',opacity:1},
    {transform:`translate(${dx*.55}px,${dy*.55-70}px) scale(1.05) rotate(4deg)`,opacity:1,offset:.55},
    {transform:`translate(${dx}px,${dy}px) scale(.32) rotate(0deg)`,opacity:.25}
  ],{duration:680,easing:'cubic-bezier(.2,1.2,.35,1)'}).onfinish=()=>img.remove();
  setTimeout(()=>img.remove(),900);
}
function render(){ renderPills(); renderMenu(); renderPlates(); renderReceipt(); }

let toastTimer=null;
function toast(text){
  const el=$('#toast'); el.textContent=text; el.hidden=false;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>{el.hidden=true;},2200);
}
document.addEventListener('click',e=>{
  const add=e.target.closest('[data-add]'),minus=e.target.closest('[data-minus]'),
        rem=e.target.closest('[data-remove]'),cat=e.target.closest('[data-cat]'),
        chip=e.target.closest('[data-guests]');
  if(cat){state.cat=cat.dataset.cat;renderPills();renderMenu();return;}
  if(chip){setGuests(+chip.dataset.guests);return;}
  if(add){
    const item=ITEMS.find(i=>i.id===add.dataset.add);
    add.classList.add('pressed');
    flyToMeja(add,item);
    state.qty[add.dataset.add]++;
    justLanded=add.dataset.add;
    render();
    const badge=$('#mejaBadge');
    if(badge){badge.classList.remove('pulse');void badge.offsetWidth;badge.classList.add('pulse');}
    toast(`${item.name} mendarat di meja.`);
    setTimeout(()=>{justLanded=null;},1400);
  }
  else if(minus){state.qty[minus.dataset.minus]=Math.max(0,state.qty[minus.dataset.minus]-1);render();}
  else if(rem){
    state.qty[rem.dataset.remove]=0; render();
    const b=document.querySelector(`[data-add="${rem.dataset.remove}"]`);
    if(b)b.focus({preventScroll:true});
  }
});
function setGuests(v){
  if(v===''||v===null||isNaN(v))state.guests=null;
  else state.guests=Math.min(500,Math.max(0,Math.round(v)))||null;
  $('#guestRange').value=state.guests??0;
  $('#guestInput').value=state.guests??'';
  renderReceipt(); renderPlates();
}
$('#guestRange').addEventListener('input',e=>setGuests(+e.target.value));
$('#guestInput').addEventListener('change',e=>setGuests(e.target.value===''?null:+e.target.value));
$('#custName').addEventListener('input',e=>{state.name=e.target.value;renderReceipt();});
$('#note').addEventListener('input',e=>{state.note=e.target.value;renderReceipt();});
$('#eventDate').addEventListener('change',e=>{
  const v=e.target.value,today=new Date();today.setHours(0,0,0,0);
  const bad=v&&new Date(v+'T00:00:00')<today;
  $('#dateError').hidden=!bad; state.date=bad?'':v; renderReceipt();
});
$('#copyBtn').addEventListener('click',async()=>{
  try{ await navigator.clipboard.writeText($('#waPreview').value); toast('Pesan tersalin.'); }
  catch(e){ $('#waPreview').closest('details').open=true; $('#waPreview').select(); toast('Pratinjau dibuka, salin manual ya.'); }
});

/* bar total muncul sesudah papan menu, piring mendarat saat meja terlihat */
function showTotalBar(){
  const bar=$('#totalBar');
  if(bar.hidden){bar.hidden=false;requestAnimationFrame(()=>requestAnimationFrame(()=>bar.classList.add('show')));}
  else bar.classList.add('show');
}
const barObserver=new IntersectionObserver(entries=>{
  for(const en of entries) if(en.isIntersecting)showTotalBar();
},{threshold:.08});
barObserver.observe($('#papan'));
if(scrollY>innerHeight)showTotalBar();
const menuObserver=new IntersectionObserver(entries=>{
  for(const en of entries) if(en.isIntersecting){
    menuRevealed=true;
    document.querySelectorAll('.dish').forEach(d=>d.classList.add('in'));
  }
},{threshold:.12});
menuObserver.observe($('#menuGrid'));
const plateObserver=new IntersectionObserver(entries=>{
  for(const en of entries) if(en.isIntersecting){
    $('#plates').classList.add('landed');
    setTimeout(()=>{platesRevealed=true;},1600);
  }
},{threshold:.25});
plateObserver.observe($('#tabletop'));
const receiptObserver=new IntersectionObserver(entries=>{
  for(const en of entries) if(en.isIntersecting){
    $('#receiptForm').classList.add('in');
    document.querySelector('.struk-head').classList.add('in');
    showTotalBar();
  }
},{threshold:.04,rootMargin:'0px 0px -8% 0px'});
receiptObserver.observe($('#receiptForm'));

/* preset QA */
if(params.get('state')==='demo'){
  state.qty['paket-b']=1; state.qty['paket-a']=20; state.qty['paket-c']=1;
  state.qty['rendang']=2; state.qty['sate']=1; state.qty['buah']=1;
  state.guests=50; state.name='Bu Rina'; state.note='Sambal dipisah';
  $('#guestRange').value=50; $('#guestInput').value=50;
  $('#custName').value=state.name; $('#note').value=state.note;
  showTotalBar();
  $('#plates').classList.add('landed');platesRevealed=true;menuRevealed=true;
  $('#receiptForm').classList.add('in');document.querySelector('.struk-head').classList.add('in');
}
mqReduce.addEventListener?.('change',e=>{reduced=e.matches;if(reduced){document.querySelectorAll('.dish').forEach(d=>d.classList.add('in'));$('#receiptForm').classList.add('in');}});
if(glOK) buildWorld();
render();
if(params.has('p')){
  const p=Math.min(1,Math.max(0,parseFloat(params.get('p'))||0));
  const runway=document.querySelector('.runway');
  scrollTo(0,p*(runway.offsetHeight-innerHeight));
}
requestAnimationFrame(tick);
