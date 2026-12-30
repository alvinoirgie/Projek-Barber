import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowRight, ArrowUpRight, CalendarDays, Check, ChevronDown, Clock3, Menu, Scissors, Search, X } from 'lucide-react';
import { supabase } from './supabase';
import './style.css';

const SERVICES = [
  { id:'classic', name:'Classic Cut', desc:'Potongan klasik yang bersih dan mudah dirawat.', price:45000, duration:30, image:'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=900&q=85' },
  { id:'fade', name:'Fade Cut', desc:'Gradasi halus dengan detail yang presisi.', price:55000, duration:45, image:'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=900&q=85' },
  { id:'beard', name:'Hair & Beard', desc:'Paket haircut dan perapian beard.', price:70000, duration:50, image:'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=900&q=85' }
];
const BARBERS = ['Raka','Dimas'];
const HOURS = Array.from({length:7},(_,i)=>`${String(i+15).padStart(2,'0')}:00`);
const money = n => new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(n);
const cleanPhone = value => {
  let digits = String(value || '').replace(/\D/g,'');
  if (digits.startsWith('0062')) digits = digits.slice(2);
  if (digits.startsWith('62')) digits = '0' + digits.slice(2);
  if (digits.startsWith('8')) digits = '0' + digits;
  return digits;
};
const validPhone = value => /^08\d{8,12}$/.test(value);
const localKey = 'barberly_bookings_v2';
const readLocal = () => { try { return JSON.parse(localStorage.getItem(localKey) || '[]'); } catch { return []; } };
const writeLocal = rows => localStorage.setItem(localKey,JSON.stringify(rows));
const today = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };

function App(){
 const [view,setView]=useState('home'); const [mobile,setMobile]=useState(false);
 const [service,setService]=useState(SERVICES[0]); const [barber,setBarber]=useState(''); const [date,setDate]=useState(today()); const [time,setTime]=useState('');
 const [name,setName]=useState(''); const [phone,setPhone]=useState(''); const [note,setNote]=useState(''); const [myBookings,setMyBookings]=useState(readLocal());
 const [remoteBookings,setRemoteBookings]=useState([]); const [searchPhone,setSearchPhone]=useState(''); const [notice,setNotice]=useState(''); const [busy,setBusy]=useState(false);
 const [closedSlots,setClosedSlots]=useState([]); const [adminMode,setAdminMode]=useState(false);
 const phoneNormalized=cleanPhone(phone); const searchNormalized=cleanPhone(searchPhone);
 const [adminPhone,setAdminPhone]=useState('');
 const available = HOURS.filter(h=>!closedSlots.includes(`${date}|${h}`));
 const scrollTo = id => {setView('home');setMobile(false);setTimeout(()=>document.getElementById(id)?.scrollIntoView({behavior:'smooth'}),50);};
 useEffect(()=>{ if(!supabase)return; supabase.from('closed_slots').select('booking_date,slot_time').then(({data})=>{if(data)setClosedSlots(data.map(x=>`${x.booking_date}|${x.slot_time.slice(0,5)}`));}); },[]);
 useEffect(()=>{setTime('');},[date]);
 async function loadMyBookings(number){
   if(!validPhone(number)){setNotice('Masukkan nomor WhatsApp yang valid. Contoh: 081234567890');return;}
   setBusy(true);setNotice('');
   if(supabase){const {data,error}=await supabase.from('bookings').select('*').eq('customer_phone',number).order('booking_date',{ascending:false});if(error)setNotice('Pencarian gagal. Periksa konfigurasi Supabase dan kebijakan akses database.');else setRemoteBookings(data||[]);}
   else {setRemoteBookings(readLocal().filter(b=>b.customer_phone===number));setNotice('Mode preview: pencarian hanya membaca booking di browser ini. Hubungkan Supabase untuk pencarian lintas perangkat.');}
   setBusy(false);
 }
 async function submitBooking(e){
   e.preventDefault();setNotice('');
   if(!name.trim()||!validPhone(phoneNormalized)||!date||!time){setNotice('Lengkapi nama, nomor WhatsApp, tanggal, dan jam yang valid.');return;}
   setBusy(true);
   const row={customer_name:name.trim(),customer_phone:phoneNormalized,service_id:service.id,service_name:service.name,price:service.price,barber:barber||'Barber tersedia siapa saja',booking_date:date,slot_time:time,note:note.trim(),status:'Menunggu konfirmasi'};
   if(supabase){
     const {data,error}=await supabase.from('bookings').insert(row).select().single();
     if(error){setNotice(error.code==='23505'?'Jam ini baru saja dipesan. Silakan pilih jam lain.':'Booking gagal disimpan. Pastikan tabel dan policy Supabase sudah dipasang.');setBusy(false);return;}
     const next=[data,...readLocal()];writeLocal(next);setMyBookings(next);setNotice('Booking berhasil dikirim.');
   } else {const data={...row,id:crypto.randomUUID(),created_at:new Date().toISOString()};const next=[data,...readLocal()];writeLocal(next);setMyBookings(next);setNotice('Booking tersimpan di browser ini (mode preview). Hubungkan Supabase agar bisa dibuka dari perangkat lain.');}
   setRemoteBookings([]);setBusy(false);setView('mine');setSearchPhone(phoneNormalized);
 }
 async function toggleSlot(h){
   const key=`${date}|${h}`; const isClosed=closedSlots.includes(key);
   if(supabase){if(isClosed){const {error}=await supabase.from('closed_slots').delete().eq('booking_date',date).eq('slot_time',h);if(error){setNotice('Gagal membuka slot. Periksa policy admin.');return;}}else{const {error}=await supabase.from('closed_slots').insert({booking_date:date,slot_time:h});if(error){setNotice('Gagal menutup slot. Periksa policy admin.');return;}}}
   setClosedSlots(old=>isClosed?old.filter(x=>x!==key):[...old,key]);
 }
 const bookings = remoteBookings.length ? remoteBookings : myBookings;
 const nav=<><button onClick={()=>scrollTo('services')}>Layanan</button><button onClick={()=>scrollTo('barbers')}>Barber</button><button onClick={()=>scrollTo('about')}>Tentang</button><button onClick={()=>setView('mine')}>Cek booking</button></>;
 return <><header className="top"><a className="brand" onClick={()=>setView('home')}>BARBERLY<span>.</span></a><nav>{nav}</nav><button className="dark small" onClick={()=>{setView('book');setTime('');}}>Booking sekarang <ArrowUpRight size={14}/></button><button className="hamb" onClick={()=>setMobile(!mobile)}><Menu/></button></header>
 {mobile&&<div className="mobile-nav">{nav}</div>}
 {view==='home'&&<><main>
  <section className="hero" id="home"><div className="hero-copy"><div className="eyebrow">A BETTER CUT. A BETTER DAY.</div><h1>Good hair days<br/>start here.</h1><p>Potongan rapi, suasana nyaman, dan waktu booking yang bisa kamu atur sendiri.</p><div className="actions"><button className="dark" onClick={()=>setView('book')}>Pilih jadwal <ArrowRight size={16}/></button><button className="light" onClick={()=>scrollTo('services')}>Lihat layanan <ArrowRight size={16}/></button></div><div className="proof"><span className="dots">● ● ●</span><b>Good people. Good cuts.</b><small>Datang sesuai waktu pilihanmu.</small></div></div><div className="hero-image"><img src="https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=1800&q=90"/><div className="image-note"><Scissors size={16}/> Made for your style</div></div></section>
  <section className="services section" id="services"><div className="section-kicker">WHAT WE DO</div><div className="section-head"><h2>Find your <i>fresh look.</i></h2><p>Mulai dari potongan simpel sampai detail yang lebih personal. Pilih layanan yang paling cocok.</p></div><div className="service-grid">{SERVICES.map((s,i)=><article className="service" key={s.id}><div className="service-img"><img src={s.image}/><span>0{i+1}</span></div><h3>{s.name}</h3><p>{s.desc}</p><div className="service-meta"><b>{money(s.price)}</b><span><Clock3 size={14}/>{s.duration} min</span></div><button className="text-button" onClick={()=>{setService(s);setView('book');}}>Booking layanan <ArrowRight size={15}/></button></article>)}</div></section>
  <section className="barbers section" id="barbers"><div className="section-kicker">THE PEOPLE BEHIND THE CUT</div><h2>Meet your <i>barber.</i></h2><p className="intro">Orang yang memperhatikan detail, mendengarkan maumu, dan membantu menemukan gaya yang pas.</p><div className="barber-grid"><div><img src="https://images.unsplash.com/photo-1582893561942-d61adcb2e534?auto=format&fit=crop&w=600&q=85"/><h3>Raka</h3><p>Classic · Taper</p></div><div><img src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=600&q=85"/><h3>Dimas</h3><p>Fade · Textured</p></div></div></section>
  <section className="about section" id="about"><div><div className="section-kicker">A LITTLE ABOUT US</div><h2>More than a haircut.<br/><i>It's your time.</i></h2><p>Kami percaya potongan yang baik dimulai dari obrolan yang baik. Datang dengan referensi atau ide sendiri — barber kami siap membantu.</p><button className="dark" onClick={()=>setView('book')}>Book an appointment <ArrowRight size={16}/></button></div><img src="https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1200&q=85"/></section>
  <section className="contact"><div><div className="section-kicker">COME SAY HELLO</div><h2>Your chair is <i>waiting.</i></h2><p>Alamat barber shop kamu</p><small>Setiap hari · 15.00–22.00</small></div><a className="dark" href="https://wa.me/6281234567890?text=Halo%20BARBERLY%2C%20saya%20ingin%20bertanya%20tentang%20booking." target="_blank">Chat WhatsApp <ArrowUpRight size={16}/></a></section>
 </main><footer><div><a className="brand">BARBERLY<span>.</span></a><p>Good hair days start here.</p></div><div><button onClick={()=>setView('mine')}>Cek booking</button><button onClick={()=>setAdminMode(!adminMode)}>Admin login</button></div><small>© 2026 BARBERLY. Made with care.</small>{adminMode&&<div className="admin-mini"><b>Admin preview</b><p>Pengaturan slot ada di halaman admin setelah Supabase dan autentikasi admin dikonfigurasi.</p><button onClick={()=>setView('admin')}>Buka pengaturan slot</button></div>}</footer></>}
 {view==='book'&&<main className="flow-page"><button className="back" onClick={()=>setView('home')}>← Kembali</button><div className="flow-title"><div className="section-kicker">MAKE AN APPOINTMENT</div><h1>Book your visit.</h1><p>Pilih layanan, barber, tanggal, dan jam yang tersedia.</p></div><form className="booking-layout" onSubmit={submitBooking}><div className="panel"><label>Layanan</label><div className="choice-list">{SERVICES.map(s=><button type="button" className={`choice ${service.id===s.id?'selected':''}`} onClick={()=>setService(s)} key={s.id}><span><b>{s.name}</b><small>{s.duration} menit</small></span><strong>{money(s.price)}</strong></button>)}</div><label>Nama customer</label><input value={name} onChange={e=>setName(e.target.value)} placeholder="Nama lengkap" required/><label>Nomor WhatsApp</label><input inputMode="tel" value={phone} onChange={e=>setPhone(e.target.value)} onBlur={()=>setPhone(phoneNormalized)} placeholder="081234567890" required/><small className="hint">Nomor otomatis dirapikan menjadi format 08xxxxxxxxxx.</small><label>Pilih barber (opsional)</label><select value={barber} onChange={e=>setBarber(e.target.value)}><option value="">Barber tersedia siapa saja</option>{BARBERS.map(b=><option key={b}>{b}</option>)}</select><label>Catatan (opsional)</label><textarea value={note} onChange={e=>setNote(e.target.value)} placeholder="Contoh: ingin low taper"/></div><div className="panel"><label>Tanggal</label><input type="date" min={today()} value={date} onChange={e=>setDate(e.target.value)} required/><label>Jam tersedia <span className="muted">(15.00–22.00)</span></label><div className="slots">{HOURS.map(h=>{const closed=closedSlots.includes(`${date}|${h}`);return <button type="button" key={h} disabled={closed} className={`slot ${time===h?'active':''}`} onClick={()=>setTime(h)}>{h}{closed&&<small>Tutup</small>}</button>})}</div><div className="slot-info"><span className="green-dot"/> Jam tersedia otomatis setiap hari. Slot yang ditutup admin tidak bisa dipilih.</div><div className="total"><span>Total</span><b>{money(service.price)}</b></div><button className="dark submit" disabled={busy}>{busy?'Memproses…':'Konfirmasi booking'} <ArrowRight size={16}/></button>{notice&&<p className="notice">{notice}</p>}</div></form></main>}
 {view==='mine'&&<main className="flow-page"><button className="back" onClick={()=>setView('home')}>← Kembali</button><div className="flow-title"><div className="section-kicker">YOUR APPOINTMENTS</div><h1>Booking <i>kamu.</i></h1><p>Booking di browser ini tampil otomatis. Cari booking dari perangkat lain menggunakan nomor WhatsApp.</p></div><div className="lookup"><div><label>Cari booking dengan nomor WhatsApp</label><div className="search-row"><input inputMode="tel" value={searchPhone} onChange={e=>setSearchPhone(e.target.value)} onBlur={()=>setSearchPhone(searchNormalized)} placeholder="081234567890"/><button className="dark" onClick={()=>loadMyBookings(searchNormalized)} disabled={busy}><Search size={16}/> Cari</button></div></div><p className="hint">Gunakan nomor yang sama dengan saat membuat booking.</p></div>{notice&&<p className="notice">{notice}</p>}<div className="booking-list">{bookings.length===0?<div className="empty"><CalendarDays size={28}/><h3>Belum ada booking</h3><p>Booking yang kamu buat akan muncul di sini.</p><button className="dark" onClick={()=>setView('book')}>Buat booking <ArrowRight size={15}/></button></div>:bookings.map((b,i)=><article className="booking-card" key={b.id||i}><div className="booking-icon"><Scissors/></div><div className="booking-detail"><div className="booking-top"><b>{b.service_name}</b><span className="status">{b.status||'Menunggu konfirmasi'}</span></div><p>{b.customer_name} · {b.customer_phone}</p><div className="booking-facts"><span><CalendarDays size={14}/>{b.booking_date}</span><span><Clock3 size={14}/>{String(b.slot_time).slice(0,5)}</span><span>{b.barber}</span></div></div><strong>{money(b.price)}</strong></article>)}</div></main>}
 {view==='admin'&&<main className="flow-page"><button className="back" onClick={()=>setView('home')}>← Kembali</button><div className="flow-title"><div className="section-kicker">ADMIN</div><h1>Atur <i>jam booking.</i></h1><p>Pilih tanggal, lalu klik jam untuk menutup atau membuka slot. Pengaturan lintas perangkat membutuhkan Supabase.</p></div><div className="panel admin-panel"><label>Tanggal</label><input type="date" min={today()} value={date} onChange={e=>setDate(e.target.value)}/><div className="slots admin-slots">{HOURS.map(h=>{const closed=closedSlots.includes(`${date}|${h}`);return <button className={`slot ${closed?'closed':''}`} key={h} onClick={()=>toggleSlot(h)}>{h}<small>{closed?'Ditutup':'Tersedia'}</small></button>})}</div><p className="hint">Jam operasional default 15.00–22.00. Untuk penggunaan publik, halaman admin harus dilindungi autentikasi dan policy database.</p></div></main>}
 </>;
}

createRoot(document.getElementById('root')).render(<App/>);
