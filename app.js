'use strict';
const WA_NUMBER = '6281331251011';
const PACKAGES = [
  {id:'paket-a', name:'Paket A · Nasi Kotak', contents:'nasi, lauk utama, sayur, sambal, kerupuk, buah (isi contoh)', unit:'box', price:25000, img:'img/nasikotak.jpg', alt:'Foto ilustrasi nasi kotak, isi contoh'},
  {id:'paket-b', name:'Paket B · Prasmanan', contents:'nasi, dua lauk, sayur, sambal, kerupuk, buah, air mineral (isi contoh)', unit:'tamu', price:45000, img:'img/prasmanan.jpg', alt:'Foto ilustrasi meja prasmanan, isi contoh'},
  {id:'paket-c', name:'Paket C · Tumpeng', contents:'nasi kuning dan lauk pendamping untuk syukuran (isi contoh)', unit:'tumpeng', price:350000, img:'img/tumpeng.jpg', alt:'Foto ilustrasi tumpeng, isi contoh'}
];
const state = {qty:{'paket-a':0,'paket-b':0,'paket-c':0}, guests:null, name:'', date:'', note:''};
const $ = s => document.querySelector(s);
const rp = n => 'Rp' + n.toLocaleString('id-ID');

function dishSVG(id){
  if(id==='paket-a') return `<svg viewBox="0 0 190 120" width="170" height="108" aria-hidden="true">
    <g><rect x="35" y="66" width="120" height="42" rx="8" fill="#c99a5b"/><rect x="35" y="66" width="120" height="14" rx="7" fill="#a97c3f"/>
    <rect x="48" y="34" width="94" height="36" rx="8" fill="#d9b078"/><rect x="48" y="34" width="94" height="12" rx="6" fill="#b98a4e"/>
    <path d="M70 34 Q95 8 120 34Z" fill="#1e6b3a"/><circle cx="95" cy="24" r="7" fill="#b3372a"/></g></svg>`;
  if(id==='paket-b') return `<svg viewBox="0 0 190 120" width="180" height="114" aria-hidden="true">
    <ellipse cx="95" cy="96" rx="86" ry="18" fill="#9aa0a5"/><ellipse cx="95" cy="90" rx="86" ry="18" fill="#c8ccd0"/>
    <path d="M30 88 Q95 30 160 88Z" fill="#f7ecd7"/>
    <g fill="#b3372a"><circle cx="62" cy="76" r="13"/><circle cx="128" cy="76" r="13"/><circle cx="95" cy="64" r="12"/></g>
    <g fill="#1e6b3a"><ellipse cx="46" cy="88" rx="18" ry="8"/><ellipse cx="144" cy="88" rx="18" ry="8"/></g>
    <g class="steam" fill="none" stroke="#fff8ea" stroke-width="6" stroke-linecap="round"><path d="M72 44 q-9 -15 0 -27"/><path d="M112 44 q-9 -15 0 -27"/></g></svg>`;
  return `<svg viewBox="0 0 190 120" width="180" height="114" aria-hidden="true">
    <ellipse cx="95" cy="100" rx="88" ry="17" fill="#c99a5b"/>
    <path d="M95 100 L62 26 Q95 12 128 26Z" fill="#e8a812"/>
    <g fill="#b3372a"><circle cx="48" cy="92" r="11"/><circle cx="142" cy="92" r="11"/><circle cx="72" cy="104" r="9"/><circle cx="118" cy="104" r="9"/></g>
    <g fill="#1e6b3a"><ellipse cx="34" cy="100" rx="17" ry="7"/><ellipse cx="156" cy="100" rx="17" ry="7"/></g>
    <circle cx="95" cy="20" r="8" fill="#b3372a"/></svg>`;
}

function subtotal(p){
  const q = state.qty[p.id];
  if(q===0) return 0;
  if(p.unit==='tamu') return state.guests ? p.price * state.guests : null;
  return p.price * q;
}
function totals(){
  let total = 0, pending = false, any = false;
  for(const p of PACKAGES){
    if(state.qty[p.id]>0){ any = true; const s = subtotal(p); if(s===null) pending = true; else total += s; }
  }
  return {total, pending, any};
}
function message(){
  const name = state.name.trim() || 'belum mengisi nama';
  let dateTxt = 'tanggal belum ditentukan';
  if(state.date){
    const d = new Date(state.date + 'T00:00:00');
    if(!isNaN(d)) dateTxt = d.toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  }
  const lines = PACKAGES.filter(p=>state.qty[p.id]>0).map(p=>{
    const s = subtotal(p);
    return `- ${p.name} (${p.contents}) x${state.qty[p.id]} ${p.unit}, contoh ${s===null?'belum dihitung (tamu belum diisi)':rp(s)}`;
  });
  const t = totals();
  const totalTxt = !t.any ? 'belum ada paket dipilih' : (t.pending ? rp(t.total) + ' + paket per tamu belum dihitung' : rp(t.total));
  return `Halo Nilakandi Catering, saya ${name}.
Saya ingin bertanya pesanan untuk acara ${dateTxt}.
Pilihan dari website:
${lines.length?lines.join('\n'):'- belum memilih paket, ingin bertanya dulu'}
Jumlah tamu: ${state.guests ?? 'belum diisi'}
Catatan: ${state.note.trim() || 'tidak ada'}
Estimasi contoh dari website: ${totalTxt}. Mohon info harga resmi, ketersediaan tanggal, dan detail menunya. Terima kasih.`;
}

function renderPackages(){
  $('#packages').innerHTML = PACKAGES.map(p=>`
    <article class="pkg">
      <figure><img src="${p.img}" alt="${p.alt}" loading="lazy"><figcaption>Foto ilustrasi</figcaption></figure>
      <h3>${p.name}</h3>
      <p class="contents">${p.contents}</p>
      <p class="price">${rp(p.price)} <span>/ ${p.unit}</span><small>harga contoh prototipe</small></p>
      <div class="qty-row">
        ${state.qty[p.id]>0?`<button type="button" class="minus-btn" data-minus="${p.id}" aria-label="Kurangi ${p.name}">−</button>
        <span class="qty-num" aria-label="Jumlah ${p.name}">${state.qty[p.id]}</span>`:''}
        <button type="button" class="add-btn" data-add="${p.id}" aria-label="Tambah ${p.name}">+</button>
        <span class="qty-label">${state.qty[p.id]>0?'di meja prasmanan':'taruh di meja'}</span>
      </div>
    </article>`).join('');
}
function dishHTML(p, removable){
  return `<div class="dish"><div class="plate">${dishSVG(p.id)}</div>
    <span class="badge" aria-label="Jumlah ${state.qty[p.id]}">${state.qty[p.id]}</span>
    ${removable?`<button type="button" class="remove" data-remove="${p.id}" aria-label="Hapus ${p.name} dari meja">×</button>`:''}
    <p>${p.name.replace('Paket ','').replace(' · ','<br>')}</p></div>`;
}
function render(){
  renderPackages();
  const chosen = PACKAGES.filter(p=>state.qty[p.id]>0);
  $('#table').innerHTML = chosen.length ? chosen.map(p=>dishHTML(p,true)).join('')
    : '<p class="table-empty">Meja sajinya masih kosong.<br>Pilih paket dari papan di atas, nampannya datang ke sini.</p>';
  $('#miniTable').innerHTML = chosen.map(p=>dishHTML(p,false)).join('');
  const t = totals();
  const totalTxt = !t.any ? 'Belum ada paket dipilih.'
    : t.pending ? `Estimasi contoh sementara ${rp(t.total)}, paket per tamu belum dihitung karena tamu belum diisi.`
    : `Estimasi contoh total: ${rp(t.total)}.`;
  $('#tableTotal').textContent = totalTxt;
  $('#guestBig').textContent = state.guests ?? 0;
  $('#estimate').innerHTML = state.guests
    ? `Untuk <strong>${state.guests} tamu</strong>, ${totalTxt.charAt(0).toLowerCase()+totalTxt.slice(1)}`
    : `Atur jumlah tamu, estimasi contohnya berubah langsung di sini. ${totalTxt}`;
  $('#receiptLines').innerHTML = chosen.length ? chosen.map(p=>{
    const s = subtotal(p);
    return `<div class="line"><span>${p.name}<small>${p.contents} · x${state.qty[p.id]} ${p.unit}</small></span><strong>${s===null?'belum dihitung':rp(s)}</strong></div>`;
  }).join('') : '<div class="line"><span>Belum ada paket dipilih<small>tetap boleh bertanya lewat WhatsApp</small></span><strong>—</strong></div>';
  $('#receiptTotal').textContent = t.any
    ? (t.pending ? `Estimasi contoh: ${rp(t.total)} + belum dihitung` : `Estimasi contoh: ${rp(t.total)}`)
    : 'Estimasi contoh: belum ada';
  const msg = message();
  $('#waPreview').value = msg;
  $('#waBtn').href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
}

document.addEventListener('click', e=>{
  const add = e.target.closest('[data-add]'), minus = e.target.closest('[data-minus]'), rem = e.target.closest('[data-remove]');
  if(add) state.qty[add.dataset.add]++;
  else if(minus) state.qty[minus.dataset.minus] = Math.max(0, state.qty[minus.dataset.minus]-1);
  else if(rem){ state.qty[rem.dataset.remove] = 0; render(); const b=document.querySelector(`[data-add="${rem.dataset.remove}"]`); if(b) b.focus(); return; }
  else return;
  render();
});
function setGuests(v){
  if(v===''||v===null||isNaN(v)){ state.guests = null; }
  else state.guests = Math.min(500, Math.max(0, Math.round(v))) || null;
  $('#guestRange').value = state.guests ?? 0;
  $('#guestInput').value = state.guests ?? '';
  render();
}
$('#guestRange').addEventListener('input', e=>setGuests(+e.target.value));
$('#guestInput').addEventListener('change', e=>setGuests(e.target.value===''?null:+e.target.value));
$('#guestMinus').addEventListener('click', ()=>setGuests((state.guests??0)-5));
$('#guestPlus').addEventListener('click', ()=>setGuests((state.guests??0)+5));
$('#custName').addEventListener('input', e=>{state.name=e.target.value;render();});
$('#note').addEventListener('input', e=>{state.note=e.target.value;render();});
$('#eventDate').addEventListener('change', e=>{
  const v = e.target.value;
  const today = new Date(); today.setHours(0,0,0,0);
  const bad = v && new Date(v+'T00:00:00') < today;
  $('#dateError').hidden = !bad;
  state.date = bad ? '' : v;
  render();
});
render();

/* Kamera pin/scrub: posisi kamera fungsi posisi scroll, maju-mundur */
const runway = $('.runway'), facade = $('#layerFacade'), interior = $('#layerInterior'),
      door = $('#layerDoor'), hero = $('#heroCopy'), caption = $('#caption');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
function fitScenes(){
  const portrait = innerWidth / innerHeight < 0.85;
  document.querySelectorAll('.scene-svg').forEach(s=>s.setAttribute('preserveAspectRatio', portrait ? 'xMidYMid meet' : 'xMidYMid slice'));
}
fitScenes(); addEventListener('resize', fitScenes);
const captions = [
  'Depan dapur Nilakandi. Gulir pelan, kameranya masuk.',
  'Lewat pintu dapur, baunya sudah sampai sini.',
  'Dapur sedang bekerja: panci beruap, tampah menunggu diisi.',
  'Sampai di papan paket. Pilih yang cocok untuk acaramu.'
];
let target = 0, current = 0;
function progress(){
  const r = runway.getBoundingClientRect();
  const total = runway.offsetHeight - innerHeight;
  return Math.min(1, Math.max(0, -r.top / total));
}
const clamp01 = v => Math.min(1, Math.max(0, v));
const seg = (p,a,b) => clamp01((p-a)/(b-a));
function applyCamera(p){
  const masuk = seg(p, 0.05, 0.55);       // fasad -> pintu
  const dalam = seg(p, 0.45, 0.85);       // pintu -> interior
  const geser = seg(p, 0.8, 1);           // tracking interior
  facade.style.transform = `scale(${1 + masuk*1.9}) translateY(${masuk*6}%)`;
  facade.style.opacity = 1 - seg(p, 0.38, 0.52);
  door.style.opacity = seg(p,0.3,0.45) * (1 - seg(p,0.62,0.8));
  door.style.transform = `scale(${0.7 + seg(p,0.3,0.8)*2.4})`;
  interior.style.opacity = seg(p, 0.38, 0.56);
  interior.style.transform = `scale(${1.8 - dalam*0.72}) translateX(${(0.5-geser)*3}%)`;
  hero.style.opacity = 1 - seg(p, 0.08, 0.3);
  hero.style.transform = `translateY(${-seg(p,0.08,0.3)*46}px)`;
  hero.style.pointerEvents = p > 0.18 ? 'none' : 'auto';
  const idx = p < 0.3 ? 0 : p < 0.58 ? 1 : p < 0.88 ? 2 : 3;
  if(caption.textContent !== captions[idx]) caption.textContent = captions[idx];
  document.querySelectorAll('.steps span').forEach((s,i)=>s.classList.toggle('on', i===Math.min(2,idx)));
}
if(!reduced){
  addEventListener('scroll', ()=>{ target = progress(); }, {passive:true});
  target = current = progress(); applyCamera(current);
  (function tick(){
    current += (target-current)*0.14;
    if(Math.abs(target-current) < 0.0004) current = target;
    applyCamera(current);
    requestAnimationFrame(tick);
  })();
} else {
  caption.textContent = captions[2];
}
