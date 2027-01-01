import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowRight, ArrowUpRight, CalendarDays, Check, ChevronDown, Clock3, Menu, Scissors, Search, X } from 'lucide-react';
import { supabase } from './supabase';
import './style.css';

const SERVICES = [
  { id:'6446a54e-cba9-4de0-b566-94440a7c98ec', name:'Classic Cut', desc:'Potongan klasik yang bersih dan mudah dirawat.', price:45000, duration:30, image:'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=900&q=85' },
  { id:'761e4fcf-4e48-461a-ad0e-8c4ed5d3f6b4', name:'Fade Cut', desc:'Gradasi halus dengan detail yang presisi.', price:55000, duration:45, image:'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=900&q=85' },
  { id:'0f278802-ebf6-40a3-b733-d9d14bb1af2e', name:'Hair & Beard', desc:'Paket haircut dan perapian beard.', price:70000, duration:50, image:'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=900&q=85' }
];
const BARBERS = ['Dimas'];
const DEFAULT_HOMEPAGE = {
  hero: {
    eyebrow: 'GRAND MACHO BARBERSHOP · WONOSARI',
    title: 'Tampil rapi.\nLebih percaya diri.',
    description: 'Temukan gaya rambut yang cocok dengan karaktermu. Pilih layanan dan jadwalkan kunjunganmu dengan mudah.',
    image: 'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=1800&q=90'
  },
  services: SERVICES.map(s => ({
    id: s.id,
    name: s.name,
    description: s.desc,
    image: s.image
  })),
  barbers: [
    {
      name: 'Dimas',
      specialty: 'Hair Styling',
      image: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=600&q=85'
    }
  ],
  about: {
    title: 'Lebih dari sekadar potong rambut.',
    description: 'Grand Macho Barbershop Wonosari hadir untuk membantu kamu mendapatkan potongan rambut yang rapi dan sesuai gaya.',
    image: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1200&q=85'
  },
  contact: {
    title: 'Saatnya tampil lebih rapi.',
    address: 'Jl. Wonosari No. 2, Pokoh I, Pandanan, Wonosari, Klaten, Jawa Tengah 57473',
    hours: 'Jam operasional dapat dikonfirmasi melalui WhatsApp.',
    whatsapp: '6285725000097'
  },
  operatingHours: { open: '15:00', close: '22:00' },
  extraSections: []
};
function buildOperatingSlots(hours = {}) {
  const open = hours.open || '15:00';
  const close = hours.close || '22:00';

  const validTime = value => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

  if (!validTime(open) || !validTime(close)) return [];

  const [openHour, openMinute] = open.split(':').map(Number);
  const [closeHour, closeMinute] = close.split(':').map(Number);

  const start = openHour * 60 + openMinute;
  const end = closeHour * 60 + closeMinute;

  if (end <= start) return [];

  const slots = [];

  for (let time = start; time + 60 <= end; time += 60) {
    const hour = Math.floor(time / 60);
    const minute = time % 60;

    slots.push(
      `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
    );
  }

  return slots;
}
const money = n =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(n);
const cleanPhone = value => {
  let digits = String(value || '').replace(/\D/g,'');
  if (digits.startsWith('0062')) digits = digits.slice(2);
  if (digits.startsWith('62')) digits = '0' + digits.slice(2);
  if (digits.startsWith('8')) digits = '0' + digits;
  return digits;
};
const validPhone = value => /^08\d{8,12}$/.test(value);
const localKey = 'barberly_bookings_v2';
const activePhoneKey = 'barberly_active_customer_phone_v2';
const readLocal = () => {
  try {
    return JSON.parse(localStorage.getItem(localKey) || '[]');
  } catch {
    return [];
  }
};
const writeLocal = rows => localStorage.setItem(localKey,JSON.stringify(rows));
const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

function App(){
 const [homepageContent,setHomepageContent]=useState(DEFAULT_HOMEPAGE);
 const [editorDraft,setEditorDraft]=useState(DEFAULT_HOMEPAGE);
 const [editorBusy,setEditorBusy]=useState(false);
 const [homepageLoaded,setHomepageLoaded]=useState(false);
 const [services,setServices]=useState([]);
 const [servicesLoaded,setServicesLoaded]=useState(false);
 const [view,setView]=useState('home'); const [mobile,setMobile]=useState(false);
 const [service,setService]=useState(SERVICES[0]); const [barber,setBarber]=useState(''); const [date,setDate]=useState(today()); const [time,setTime]=useState('');
 const [name,setName]=useState(''); const [phone,setPhone]=useState(''); const [note,setNote]=useState(''); const [myBookings,setMyBookings]=useState(readLocal());
 const [remoteBookings,setRemoteBookings]=useState(()=>{const p=localStorage.getItem(activePhoneKey);return p?readLocal().filter(b=>b.customer_phone===p):[];}); const [activeCustomerPhone,setActiveCustomerPhone]=useState(()=>localStorage.getItem(activePhoneKey)||''); const [searchPhone,setSearchPhone]=useState(''); const [notice,setNotice]=useState(''); const [busy,setBusy]=useState(false);
 const [closedSlots,setClosedSlots]=useState([]); const [bookedSlots,setBookedSlots]=useState([]); const [adminMode,setAdminMode]=useState(false);
 const [adminSession,setAdminSession]=useState(null); const [adminEmail,setAdminEmail]=useState(''); const [adminPassword,setAdminPassword]=useState(''); const [adminBusy,setAdminBusy]=useState(false);
 const phoneNormalized=cleanPhone(phone); const searchNormalized=cleanPhone(searchPhone);
 const [adminPhone,setAdminPhone]=useState(''); const [createdBooking,setCreatedBooking]=useState(null); const [proofFiles,setProofFiles]=useState([]); const [proofMessage,setProofMessage]=useState(''); const [adminBookings,setAdminBookings]=useState([]); const [adminProofs,setAdminProofs]=useState([]); const [receivedAmounts,setReceivedAmounts]=useState({});
 const HOURS = buildOperatingSlots(homepageContent.operatingHours);
 const available = HOURS.filter(h=>!closedSlots.includes(`${date}|${h}`));
 const scrollTo = id => {setView('home');setMobile(false);setTimeout(()=>document.getElementById(id)?.scrollIntoView({behavior:'smooth'}),50);};
 async function loadServices(){
  if(!supabase){
   setServicesLoaded(true);
   return;
  }

  const {data,error}=await supabase
   .from('services')
   .select('*')
   .order('sort_order',{ascending:true});

  if(error){
   console.error('Gagal memuat layanan:',error);
   setNotice('Gagal memuat layanan: '+error.message);
   setServicesLoaded(true);
   return;
  }

  const rows=(data||[]).map((item,index)=>({
   id:item.id,
   name:item.name,
   desc:item.description||'',
   price:Number(item.price),
   duration:Number(item.duration_minutes),
   image:item.image_url||SERVICES[index%SERVICES.length].image
  }));

  setServices(rows);
  setServicesLoaded(true);

  if(rows.length){
   setService(current=>
    rows.find(item=>item.id===current?.id)||rows[0]
   );
  }
 }

 useEffect(()=>{
  loadServices();
 },[adminSession]);
 useEffect(()=>{
  if(!supabase){setHomepageLoaded(true);return;}
  let alive=true;

  async function loadHomepageContent(){
    const {data,error}=await supabase
      .from('site_content')
      .select('content')
      .eq('id','homepage')
      .maybeSingle();

    if(!alive)return;

    if(error){
      console.error('Gagal memuat konten homepage:',error);
      setHomepageLoaded(true);
      return;
    }

    if(data?.content && Object.keys(data.content).length){
      const merged={
        ...DEFAULT_HOMEPAGE,
        ...data.content,
        hero:{...DEFAULT_HOMEPAGE.hero,...data.content.hero},
        about:{...DEFAULT_HOMEPAGE.about,...data.content.about},
        contact:{...DEFAULT_HOMEPAGE.contact,...data.content.contact},
        operatingHours:{...DEFAULT_HOMEPAGE.operatingHours,...data.content.operatingHours},
        services:Array.isArray(data.content.services)?data.content.services:DEFAULT_HOMEPAGE.services,
        barbers:DEFAULT_HOMEPAGE.barbers,
        extraSections:Array.isArray(data.content.extraSections)?data.content.extraSections:[]
      };
      if(/^Good hair days/i.test(String(merged.hero.title||''))) merged.hero.title=DEFAULT_HOMEPAGE.hero.title;
      if(/A BETTER CUT/i.test(String(merged.hero.eyebrow||''))) merged.hero.eyebrow=DEFAULT_HOMEPAGE.hero.eyebrow;
      if(/alamat barber shop kamu/i.test(String(merged.contact.address||''))) merged.contact.address=DEFAULT_HOMEPAGE.contact.address;
      if(!merged.contact.whatsapp || merged.contact.whatsapp==='6281234567890') merged.contact.whatsapp=DEFAULT_HOMEPAGE.contact.whatsapp;
      setHomepageContent(merged);
      setEditorDraft(merged);
    }

    setHomepageLoaded(true);
  }

  loadHomepageContent();
  return ()=>{alive=false;};
},[]);
useEffect(()=>{
  if(!supabase)return;
  if(view!=='book')return;

  let alive=true;

  async function loadAvailability(){
    const [closedResult,bookedResult]=await Promise.all([
      supabase.from('closed_slots').select('booking_date,slot_time').eq('booking_date',date),
      supabase.rpc('get_confirmed_booking_slots',{p_date:date})
    ]);

    if(!alive)return;

    if(closedResult.error)console.error('Gagal memuat closed slots:',closedResult.error);
    if(bookedResult.error)console.error('Gagal memuat booked slots:',bookedResult.error);

    setClosedSlots((closedResult.data||[]).map(x=>`${x.booking_date}|${String(x.slot_time).slice(0,5)}`));
    setBookedSlots((bookedResult.data||[]).map(x=>String(x.slot_time).slice(0,5)));
  }

  loadAvailability();
  const timer=setInterval(loadAvailability,10000);

  return ()=>{
    alive=false;
    clearInterval(timer);
  };
},[date,view]);
 useEffect(()=>{
   if(!supabase)return;
   let alive=true;
   supabase.auth.getSession().then(({data})=>{if(alive)setAdminSession(data.session);});
   const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{setAdminSession(session);});
   return ()=>{alive=false;subscription.unsubscribe();};
 },[]);
 async function adminLogin(e){
   e.preventDefault();
   if(!supabase){setNotice('Supabase belum dikonfigurasi.');return;}
   setAdminBusy(true);setNotice('');
   const {data,error}=await supabase.auth.signInWithPassword({email:adminEmail.trim(),password:adminPassword});
   if(error){setNotice('Login gagal: '+error.message);setAdminBusy(false);return;}
   setAdminPassword('');
   const {data:allowed,error:checkError}=await supabase.from('admin_users').select('user_id').eq('user_id',data.user.id).maybeSingle();
   if(checkError||!allowed){await supabase.auth.signOut();setAdminSession(null);setNotice('Akun ini belum terdaftar sebagai admin.');setAdminBusy(false);return;}
   setAdminSession(data.session);

   setNotice('');
   setAdminBusy(false);
 }
 
 useEffect(()=>{
   if(view==='admin' && adminSession){
     loadAdminPayments(adminSession);
   }
 },[adminSession,view]);
 async function adminLogout(){if(supabase)await supabase.auth.signOut();setAdminSession(null);setView('home');setNotice('');}
 async function verifyAdmin(sessionOverride=adminSession){
   if(!supabase||!sessionOverride?.user?.id)return false;
   const {data,error}=await supabase.from('admin_users').select('user_id').eq('user_id',sessionOverride.user.id).maybeSingle();
   if(error||!data){setNotice('Akun ini tidak memiliki akses admin.');return false;}
   return true;
 }
 useEffect(()=>{setTime('');},[date]);
 async function syncLocalBookings(){
   if(!supabase)return;
   const local=readLocal();
   const ids=local.map(b=>b.id).filter(Boolean);
   if(!ids.length)return;
   const {data,error}=await supabase.rpc('get_booking_statuses',{p_booking_ids:ids});
   if(error){console.error('Gagal sinkronisasi status booking:',error);return;}
   const statusMap=new Map((data||[]).map(row=>[row.id,row]));
   const updated=local.map(b=>{
     const latest=statusMap.get(b.id);
     return latest?{...b,status:latest.status,payment_status:latest.payment_status}:b;
   });
   writeLocal(updated);
   setMyBookings(updated);
   setRemoteBookings(prev=>prev.length?prev.map(b=>{
     const latest=statusMap.get(b.id);
     return latest?{...b,status:latest.status,payment_status:latest.payment_status}:b;
   }):prev);
 }

 useEffect(()=>{
   if(view!=='mine')return;
   syncLocalBookings();
   const timer=setInterval(()=>syncLocalBookings(),10000);
   return ()=>clearInterval(timer);
 },[view]);

 async function loadMyBookings(number){
   if(!validPhone(number)){setNotice('Masukkan nomor WhatsApp yang valid. Contoh: 081234567890');return;}
   const normalized=cleanPhone(number);
   const local=readLocal().filter(b=>cleanPhone(b.customer_phone)===normalized);
   localStorage.setItem(activePhoneKey,normalized);
   setActiveCustomerPhone(normalized);
   setRemoteBookings(local);
   setMyBookings(readLocal());
   setNotice(local.length?'Booking untuk nomor ini ditemukan di browser ini. Status sedang disinkronkan.':'Tidak ada booking untuk nomor ini di browser ini.');
   syncLocalBookings();
 } async function submitBooking(e){
   e.preventDefault();setNotice('');
   if(!name.trim()||!validPhone(phoneNormalized)||!date||!time){setNotice('Lengkapi nama, nomor WhatsApp, tanggal, dan jam yang valid.');return;}
  if(!HOURS.includes(time)){setNotice('Jam booking berada di luar jam operasional. Silakan pilih jam yang tersedia.');return;}
   if(!supabase){setNotice('Supabase belum dikonfigurasi.');return;}
   setBusy(true);const code='BRB-'+Math.random().toString(36).slice(2,8).toUpperCase();
   const row={booking_code:code,customer_name:name.trim(),customer_phone:phoneNormalized,service_id:service.id,barber_id:null,slot_id:null,booking_date:date,start_time:time,service_name:service.name,amount:service.price,amount_received:0,status:'pending',payment_status:'unpaid',customer_note:note.trim(),barber:barber||'Barber tersedia siapa saja'};
   const {data,error}=await supabase.from('bookings').insert(row).select().single();
   if(error){setNotice('Booking gagal disimpan: '+error.message);setBusy(false);return;}
   const saved={...data,barber:row.barber};setCreatedBooking(saved);setProofFiles([]);setProofMessage('');
   const next=[saved,...readLocal()];writeLocal(next);setMyBookings(next);setRemoteBookings([saved]);localStorage.setItem(activePhoneKey,phoneNormalized);setActiveCustomerPhone(phoneNormalized);setSearchPhone(phoneNormalized);setBusy(false);setView('payment');
 }
 async function uploadProofs(){
   if(!createdBooking||!proofFiles.length){setProofMessage('Pilih minimal satu foto bukti pembayaran.');return;}
   setBusy(true);let uploaded=0;const errors=[];
   for(const file of proofFiles){
     if(!['image/jpeg','image/png','image/webp'].includes(file.type)){errors.push(file.name+': format harus JPG, PNG, atau WEBP.');continue;}
     if(file.size>5*1024*1024){errors.push(file.name+': maksimal 5 MB.');continue;}
     const path=`${createdBooking.id}/${createdBooking.customer_phone}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`;
     const {error:upErr}=await supabase.storage.from('payment-proofs').upload(path,file,{contentType:file.type,upsert:false});
     if(upErr){errors.push(file.name+': '+upErr.message);continue;}
     const {error:rowErr}=await supabase.from('payment_proofs').insert({booking_id:createdBooking.id,customer_phone:createdBooking.customer_phone,storage_path:path,original_name:file.name});
     if(rowErr){await supabase.storage.from('payment-proofs').remove([path]);errors.push(file.name+': '+rowErr.message);continue;}uploaded++;
   }
   setProofFiles([]);setProofMessage((uploaded?`${uploaded} bukti berhasil dikirim. `:'')+(errors.join(' ')||'Admin akan memeriksa pembayaran.'));setBusy(false);
 }
 async function cancelBooking(b){
  if(b.status!=='pending'){
    setNotice('Hanya booking pending yang bisa dibatalkan.');
    return;
  }

  const confirmed=window.confirm('Yakin ingin membatalkan booking ini?');
  if(!confirmed)return;

  setBusy(true);

  const {data,error}=await supabase.rpc('cancel_customer_booking',{
    p_booking_id:b.id,
    p_customer_phone:cleanPhone(b.customer_phone)
  });

  if(error){
    setNotice('Gagal membatalkan booking: '+error.message);
    setBusy(false);
    return;
  }

  if(!data){
    setNotice('Booking tidak ditemukan atau sudah tidak bisa dibatalkan.');
    setBusy(false);
    return;
  }

  const updated=readLocal().map(row=>
    row.id===b.id?{...row,status:'cancelled'}:row
  );

  writeLocal(updated);
  setMyBookings(updated);

  setRemoteBookings(old=>old.map(row=>
    row.id===b.id?{...row,status:'cancelled'}:row
  ));

  setNotice('Booking berhasil dibatalkan.');
  setBusy(false);
}
async function loadAdminPayments(sessionOverride=adminSession){
  setNotice('Memuat data dashboard...');
  if(!await verifyAdmin(sessionOverride))return;

  const {data:rows,error}=await supabase
    .from('bookings')
    .select('*')
    .order('created_at',{ascending:false})
    .limit(100);

  if(error){
    setNotice('Gagal memuat booking: '+error.message);
    return;
  }

  setAdminBookings(rows||[]);
  setReceivedAmounts(Object.fromEntries(
    (rows||[]).map(b=>[b.id,String(b.amount_received||0)])
  ));

  const {data:proofs,error:proofErr}=await supabase
    .from('payment_proofs')
    .select('*')
    .order('created_at',{ascending:false});

  if(proofErr){
    setNotice('Gagal memuat bukti: '+proofErr.message);
    return;
  }

  const signed=await Promise.all((proofs||[]).map(async p=>{
    const {data}=await supabase.storage
      .from('payment-proofs')
      .createSignedUrl(p.storage_path,3600);

    return {...p,url:data?.signedUrl||''};
  }));

  setAdminProofs(signed);
  setNotice('');
}
 async function saveReceived(b){
  if(!await verifyAdmin())return;

  const amount=Math.max(0,Number(receivedAmounts[b.id]||0));
  const payment_status=amount>=Number(b.amount)
    ?'paid'
    :amount>0?'partial':'unpaid';

  const {error}=await supabase
    .from('bookings')
    .update({amount_received:amount,payment_status})
    .eq('id',b.id);

  if(error){
    setNotice('Gagal menyimpan pembayaran: '+error.message);
    return;
  }

  setAdminBookings(old=>old.map(row=>
    row.id===b.id
      ?{...row,amount_received:amount,payment_status}
      :row
  ));

  setNotice('Jumlah pembayaran diperbarui.');
}
 async function confirmBooking(b){
  if(!await verifyAdmin())return;

  if(b.payment_status!=='paid'){
    setNotice('Booking hanya bisa di-ACC setelah pembayaran lunas.');
    return;
  }

  const {error}=await supabase
    .from('bookings')
    .update({status:'confirmed'})
    .eq('id',b.id);

  if(error){
    setNotice('Gagal ACC booking: '+error.message);
    return;
  }

  setAdminBookings(old=>old.map(row=>
    row.id===b.id
      ?{...row,status:'confirmed'}
      :row
  ));

  setNotice('Booking berhasil di-ACC.');
}
 const todayBookings = adminBookings
  .filter(b => b.status === 'confirmed' && b.booking_date === today())
  .sort((a,b) => String(a.start_time).localeCompare(String(b.start_time)));

 const awaitingApproval = adminBookings
  .filter(b => b.payment_status === 'paid' && b.status === 'pending');

 const activeBookings = adminBookings
  .filter(b =>
    b.status !== 'cancelled' &&
    b.status !== 'completed' &&
    !(b.payment_status === 'paid' && b.status === 'pending')
  );

 const archivedBookings = adminBookings
  .filter(b => b.status === 'cancelled' || b.status === 'completed');
 const confirmedBookings = adminBookings
  .filter(b => b.status === 'confirmed')
  .sort((a,b) => String(a.booking_date).localeCompare(String(b.booking_date)) || String(a.start_time).localeCompare(String(b.start_time)));

 const unpaidBookings = adminBookings
  .filter(b => b.status === 'pending' && b.payment_status !== 'paid');

 const renderAdminBooking = b => (
  <details className="admin-booking-row" key={b.id}>
   <summary className="admin-booking-summary">
    <div className="admin-row-main">
     <strong>{b.customer_name}</strong>
     <small>{b.booking_code} Â· {b.service_name}</small>
    </div>
    <div className="admin-row-meta">
     <span>{b.booking_date} Â· {String(b.start_time || '').slice(0,5)}</span>
     <span className={`status status-${b.status || 'pending'}`}>{b.status}</span>
    </div>
    <span className="admin-chevron"><ChevronDown size={17}/></span>
   </summary>

   <div className="admin-booking-expanded">
    <p><b>Nomor WhatsApp:</b> {b.customer_phone}</p>
    <p><b>Barber:</b> {b.barber || 'Barber sesuai pilihan'}</p>
    <p><b>Layanan:</b> {b.service_name}</p>
    <p><b>Total:</b> {money(b.amount)}</p>
    <p><b>Status pembayaran:</b> {b.payment_status}</p>

    <div className="admin-proof-grid">
     {adminProofs.filter(p => p.booking_id === b.id).map(p => (
      <a key={p.id} href={p.url} target="_blank" rel="noreferrer">
       <img src={p.url} alt={p.original_name}/>
       <small>{p.original_name}</small>
      </a>
     ))}
    </div>

    <label>Jumlah uang diterima (Rp)</label>
    <input
     type="number"
     min="0"
     value={receivedAmounts[b.id] ?? '0'}
     onChange={e => setReceivedAmounts(old => ({...old,[b.id]:e.target.value}))}
    />
    <button className="dark submit" onClick={() => saveReceived(b)}>
     Simpan pembayaran
    </button>
    <button
     className="light submit"
     disabled={b.payment_status !== 'paid' || b.status !== 'pending'}
     onClick={() => confirmBooking(b)}
    >
     ACC booking (harus lunas)
    </button>
   </div>
  </details>
 );

 async function toggleSlot(h){
   if(!await verifyAdmin())return;
   const key=`${date}|${h}`; const isClosed=closedSlots.includes(key);
   if(supabase){
     if(isClosed){const {error}=await supabase.from('closed_slots').delete().eq('booking_date',date).eq('slot_time',h);if(error){setNotice('Gagal membuka slot: '+error.message);return;}}
     else {const {error}=await supabase.from('closed_slots').insert({booking_date:date,slot_time:h});if(error){setNotice('Gagal menutup slot: '+error.message);return;}}
   }
   setClosedSlots(old=>isClosed?old.filter(x=>x!==key):[...old,key]);
 }
 function openHomepageEditor(){
   if(!adminSession){
     setNotice('Login admin diperlukan.');
     return;
   }
   setEditorDraft(JSON.parse(JSON.stringify(homepageContent)));
   setNotice('');
   setView('editor');
 }

 function updateEditorField(section,field,value){
   setEditorDraft(old=>({
     ...old,
     [section]:{
       ...old[section],
       [field]:value
     }
   }));
 }

 function updateEditorItem(section,index,field,value){
   setEditorDraft(old=>({
     ...old,
     [section]:old[section].map((item,i)=>
       i===index?{...item,[field]:value}:item
     )
   }));
 }

 async function uploadHomepageImage(file,onUploaded){
   if(!file)return;
   if(!await verifyAdmin())return;

   const allowedTypes=['image/jpeg','image/png','image/webp'];
   if(!allowedTypes.includes(file.type)){
     setNotice('Format gambar harus JPG, PNG, atau WEBP.');
     return;
   }
   if(file.size>5*1024*1024){
     setNotice('Ukuran gambar maksimal 5 MB.');
     return;
   }
   if(!supabase){
     setNotice('Supabase belum dikonfigurasi.');
     return;
   }

   setEditorBusy(true);
   setNotice('Mengunggah gambar...');

   try{
     const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,'_');
     const filePath=`homepage/${Date.now()}-${Math.random().toString(36).slice(2)}-${safeName}`;

     const {error:uploadError}=await supabase.storage
       .from('site-media')
       .upload(filePath,file,{
         cacheControl:'3600',
         upsert:false
       });

     if(uploadError)throw uploadError;

     const {data}=supabase.storage
       .from('site-media')
       .getPublicUrl(filePath);

     if(!data?.publicUrl)throw new Error('URL gambar gagal dibuat.');

     onUploaded(data.publicUrl);
     setNotice('Gambar berhasil diunggah. Simpan perubahan untuk menerbitkannya.');
   }catch(error){
     setNotice('Gagal mengunggah gambar: '+error.message);
   }finally{
     setEditorBusy(false);
   }
 }

 async function saveHomepageContent(){
   if(!await verifyAdmin())return;
   if(!supabase){
     setNotice('Supabase belum dikonfigurasi.');
     return;
   }

   const operatingSlots = buildOperatingSlots(editorDraft.operatingHours);
   if(!operatingSlots.length){
     setNotice('Jam operasional tidak valid. Pastikan jam buka lebih awal dari jam tutup dan gunakan kelipatan satu jam.');
     return;
   }

   setEditorBusy(true);
   setNotice('Menyimpan perubahan...');

   try{
     const {error}=await supabase
       .from('site_content')
       .upsert({
         id:'homepage',
         content:editorDraft,
         updated_at:new Date().toISOString()
       },{onConflict:'id'});

     if(error)throw error;

     setHomepageContent(JSON.parse(JSON.stringify(editorDraft)));
     setNotice('Tampilan homepage berhasil disimpan.');
   }catch(error){
     setNotice('Gagal menyimpan homepage: '+error.message);
   }finally{
     setEditorBusy(false);
   }
 }
 const bookings = remoteBookings;
 const displayServices = services.length ? services : SERVICES;
 const displayBarbers=(homepageContent.barbers?.length?homepageContent.barbers:DEFAULT_HOMEPAGE.barbers).slice(0,1);
 const contactWhatsApp=String(homepageContent.contact.whatsapp||'').replace(/\D/g,'').replace(/^0/,'62');
 const nav=<><button onClick={()=>scrollTo('services')}>Layanan</button><button onClick={()=>scrollTo('barbers')}>Barber</button><button onClick={()=>scrollTo('about')}>Tentang</button><button onClick={()=>setView('mine')}>Cek booking</button></>;
 return <><header className="top"><a className="brand" onClick={()=>setView('home')}>GRAND MACHO<span>.</span></a><nav>{nav}</nav><button className="dark small" onClick={()=>{setView('book');setTime('');}}>Booking sekarang <ArrowUpRight size={14}/></button><button className="hamb" onClick={()=>setMobile(!mobile)}><Menu/></button></header>
 {mobile&&<div className="mobile-nav">{nav}</div>}
 {view==='home'&&<><main className="editorial-home">

<section className="editorial-hero" id="home">
  <div className="editorial-hero-top">
    <span>GRAND MACHO BARBERSHOP</span>
    <span>WONOSARI · KLATEN</span>
  </div>

  <div className="editorial-hero-content">
    <div className="editorial-hero-copy">
      <div className="editorial-eyebrow">
        <span className="editorial-line"></span>
        {homepageContent.hero.eyebrow}
      </div>

      <h1>{homepageContent.hero.title}</h1>

      <p>{homepageContent.hero.description}</p>

      <div className="editorial-actions">
        <button className="editorial-primary" onClick={()=>setView('book')}>
          BOOK YOUR VISIT <ArrowUpRight size={17}/>
        </button>
        <button className="editorial-secondary" onClick={()=>scrollTo('services')}>
          EXPLORE SERVICES <ArrowRight size={16}/>
        </button>
      </div>

      <div className="editorial-hero-foot">
        <span>01 / GRAND MACHO EXPERIENCE</span>
        <span>RAPI. TEGAS. BERKARAKTER.</span>
      </div>
    </div>

    <div className="editorial-hero-visual">
      <img src={homepageContent.hero.image || SERVICES[0].image} onError={e=>{e.currentTarget.onerror=null;e.currentTarget.src=SERVICES[0].image;}} alt="Grand Macho Barbershop Wonosari"/>
      <div className="editorial-image-index">B / 01</div>
      <div className="editorial-image-caption">
        <span>THE GRAND MACHO EXPERIENCE</span>
        <span>MADE FOR YOUR STYLE</span>
      </div>
    </div>
  </div>

  <div className="editorial-hero-bottom">
    <span>CRAFTED WITH ATTENTION.</span>
    <span>DESIGNED AROUND YOU.</span>
    <span>SCROLL TO DISCOVER ↓</span>
  </div>
</section>

<section className="editorial-services" id="services">
  <div className="editorial-section-heading">
    <div>
      <span className="editorial-label">02 — THE MENU</span>
      <h2>Good hair starts<br/>with the <i>right cut.</i></h2>
    </div>
    <p>Setiap detail punya peran. Temukan layanan yang sesuai dengan gaya dan kebutuhanmu.</p>
  </div>

  <div className="editorial-service-list">
    {displayServices.map((s,i)=><article className="editorial-service-row" key={s.id}>
      <span className="editorial-service-number">0{i+1}</span>
      <div className="editorial-service-photo">
        <img src={s.image || SERVICES[i%SERVICES.length].image} onError={e=>{e.currentTarget.onerror=null;e.currentTarget.src=SERVICES[i%SERVICES.length].image;}} alt={s.name}/>
      </div>
      <div className="editorial-service-description">
        <h3>{s.name}</h3>
        <p>{s.desc}</p>
        <span>{s.duration} MINUTES</span>
      </div>
      <div className="editorial-service-action">
        <strong>{money(s.price)}</strong>
        <button onClick={()=>{setService(s);setView('book');}}>
          BOOK THIS SERVICE <ArrowUpRight size={16}/>
        </button>
      </div>
    </article>)}
  </div>
</section>

<section className="editorial-barbers" id="barbers">
  <div className="editorial-barbers-heading">
    <span className="editorial-label">03 — THE PEOPLE</span>
    <h2>Behind every<br/><i>good cut.</i></h2>
    <p>Orang yang memperhatikan detail, mendengarkan maumu, dan membantu menemukan gaya yang pas.</p>
  </div>

  <div className="editorial-barber-list">
    {displayBarbers.map((b,i)=><article className={`editorial-barber editorial-barber-${i%2}`} key={i}>
      <div className="editorial-barber-photo">
        <img src={b.image || SERVICES[0].image} onError={e=>{e.currentTarget.onerror=null;e.currentTarget.src=SERVICES[0].image;}} alt={b.name}/>
        <span>GRAND MACHO / 0{i+1}</span>
      </div>
      <div className="editorial-barber-info">
        <span>YOUR BARBER</span>
        <h3>{b.name}</h3>
        <p>{b.specialty}</p>
      </div>
    </article>)}
  </div>
</section>

<section className="editorial-about" id="about">
  <div className="editorial-about-image">
    <img src={homepageContent.about.image || SERVICES[2].image} onError={e=>{e.currentTarget.onerror=null;e.currentTarget.src=SERVICES[2].image;}} alt="Tentang Grand Macho Barbershop"/>
    <span>04 — OUR APPROACH</span>
  </div>
  <div className="editorial-about-copy">
    <span className="editorial-label">A LITTLE ABOUT US</span>
    <h2>{homepageContent.about.title}</h2>
    <p>{homepageContent.about.description}</p>
    <button className="editorial-primary" onClick={()=>setView('book')}>
      FIND YOUR TIME <ArrowUpRight size={17}/>
    </button>
    <span className="editorial-about-note">GRAND MACHO BARBERSHOP · WONOSARI</span>
  </div>
</section>

<section className="editorial-contact">
  <div className="editorial-contact-top">
    <span className="editorial-label">05 — COME THROUGH</span>
    <span>WE'RE READY WHEN YOU ARE.</span>
  </div>

  <h2>{homepageContent.contact.title}</h2>

  <div className="editorial-contact-bottom">
    <div>
      <span>FIND US</span>
      <p>{homepageContent.contact.address}</p>
      <small>SETIAP HARI · {homepageContent.operatingHours.open.replace(':','.')}–{homepageContent.operatingHours.close.replace(':','.')}</small>
    </div>
    <a href={`https://wa.me/${contactWhatsApp}?text=Halo%20Grand%20Macho%20Barbershop%2C%20saya%20ingin%20bertanya%20tentang%20booking.`} target="_blank" rel="noreferrer">
      TALK TO US <ArrowUpRight size={19}/>
    </a>
  </div>
</section>

</main>

<footer className="editorial-footer">
  <div className="editorial-footer-brand">
    <a className="brand">GRAND MACHO<span>.</span></a>
    <p>Good hair days start here.</p>
  </div>
  <div className="editorial-footer-links">
    <button onClick={()=>setView('mine')}>CEK BOOKING</button>
    <button onClick={()=>{setView("admin");setNotice("");}}>ADMIN LOGIN</button>
  </div>
  <small>© 2027 GRAND MACHO BARBERSHOP WONOSARI.</small>
</footer></>}
 {view==='book'&&<main className="flow-page"><button className="back" onClick={()=>setView('home')}>← Kembali</button><div className="flow-title"><div className="section-kicker">MAKE AN APPOINTMENT</div><h1>Book your visit.</h1><p>Pilih layanan, barber, tanggal, dan jam yang tersedia.</p></div><form className="booking-layout" onSubmit={submitBooking}><div className="panel"><label>Layanan</label><div className="choice-list">{displayServices.map(s=><button type="button" className={`choice ${service.id===s.id?'selected':''}`} onClick={()=>setService(s)} key={s.id}><span><b>{s.name}</b><small>{s.duration} menit</small></span><strong>{money(s.price)}</strong></button>)}</div><label>Nama customer</label><input value={name} onChange={e=>setName(e.target.value)} placeholder="Nama lengkap" required/><label>Nomor WhatsApp</label><input inputMode="tel" value={phone} onChange={e=>setPhone(e.target.value)} onBlur={()=>setPhone(phoneNormalized)} placeholder="081234567890" required/><small className="hint">Nomor otomatis dirapikan menjadi format 08xxxxxxxxxx.</small><label>Pilih barber (opsional)</label><select value={barber} onChange={e=>setBarber(e.target.value)}><option value="">Barber tersedia siapa saja</option>{displayBarbers.map(b=><option key={b.name}>{b.name}</option>)}</select><label>Catatan (opsional)</label><textarea value={note} onChange={e=>setNote(e.target.value)} placeholder="Contoh: ingin low taper"/></div><div className="panel"><label>Tanggal</label><input type="date" min={today()} value={date} onChange={e=>setDate(e.target.value)} required/><label>Jam tersedia <span className="muted">({homepageContent.operatingHours.open.replace(':','.')}–{homepageContent.operatingHours.close.replace(':','.')})</span></label><div className="slots">{HOURS.map(h=>{
  const manuallyClosed=closedSlots.includes(`${date}|${h}`);
  const booked=bookedSlots.includes(h);
  const closed=manuallyClosed||booked;
  return <button type="button" key={h} disabled={closed} className={`slot ${time===h?'active':''}`} onClick={()=>setTime(h)}>
    {h}{closed&&<small>{booked?'Terisi':'Tutup'}</small>}
  </button>;
})}</div><div className="slot-info"><span className="green-dot"/> Jam tersedia otomatis setiap hari. Slot yang ditutup admin tidak bisa dipilih.</div><div className="total"><span>Total</span><b>{money(service.price)}</b></div><button className="dark submit" disabled={busy}>{busy?'Memproses…':'Konfirmasi booking'} <ArrowRight size={16}/></button>{notice&&<p className="notice">{notice}</p>}</div></form></main>}
 {view==='payment'&&createdBooking&&<main className="flow-page"><button className="back" onClick={()=>setView('mine')}>← Booking saya</button><div className="flow-title"><div className="section-kicker">PAYMENT</div><h1>Selesaikan <i>pembayaran.</i></h1><p>Bayar melalui QRIS, lalu kirim bukti pembayaran untuk diperiksa admin.</p></div><div className="panel payment-panel"><div className="booking-code"><small>KODE BOOKING</small><strong>{createdBooking.booking_code}</strong></div><div className="total"><span>Total pembayaran</span><b>{money(createdBooking.amount)}</b></div><div className="qris-payment"><h3>Scan QRIS</h3><img src="/qris-barberly.jpg" alt="QRIS"/><p>Bayar tepat sebesar <b>{money(createdBooking.amount)}</b>. Pastikan nama merchant sesuai.</p></div><label>Upload bukti pembayaran (bisa lebih dari satu foto)</label><input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e=>setProofFiles(Array.from(e.target.files||[]))}/>{proofFiles.length>0&&<p className="hint">{proofFiles.length} foto dipilih.</p>}<button className="dark submit" disabled={busy||!proofFiles.length} onClick={uploadProofs}>{busy?'Mengunggah…':'Kirim bukti pembayaran'} <ArrowRight size={16}/></button>{proofMessage&&<p className="notice">{proofMessage}</p>}<p className="hint">Booking belum dikonfirmasi sampai admin memeriksa pembayaran dan menekan ACC.</p></div></main>}
 {view==='mine'&&<main className="flow-page"><button className="back" onClick={()=>setView('home')}>← Kembali</button><div className="flow-title"><div className="section-kicker">YOUR APPOINTMENTS</div><h1>Booking <i>kamu.</i></h1><p>Booking di browser ini tampil otomatis. Kamu bisa memfilter booking berdasarkan nomor WhatsApp di browser ini.</p></div><div className="lookup"><div><label>Filter booking di browser ini berdasarkan nomor WhatsApp</label><div className="search-row"><input inputMode="tel" value={searchPhone} onChange={e=>setSearchPhone(e.target.value)} onBlur={()=>setSearchPhone(searchNormalized)} placeholder="081234567890"/><button className="dark" onClick={()=>loadMyBookings(searchNormalized)} disabled={busy}><Search size={16}/> Cari</button></div></div><p className="hint">Hanya booking yang tersimpan di browser ini yang akan ditampilkan.</p></div>{notice&&<p className="notice">{notice}</p>}<div className="booking-list">{bookings.length===0?<div className="empty"><CalendarDays size={28}/><h3>Belum ada booking</h3><p>Booking yang kamu buat akan muncul di sini.</p><button className="dark" onClick={()=>setView('book')}>Buat booking <ArrowRight size={15}/></button></div>:bookings.map((b,i)=><article className="booking-card" key={b.id||i}><div className="booking-icon"><Scissors/></div><div className="booking-detail"><div className="booking-top"><b>{b.service_name}</b><span className={`status status-${b.status||'pending'}`}>{b.status||'Menunggu konfirmasi'}</span></div><p>{b.customer_name} · {b.customer_phone}</p><div className="booking-facts"><span><CalendarDays size={14}/>{b.booking_date}</span><span><Clock3 size={14}/>{String(b.start_time||b.slot_time||'').slice(0,5)}</span><span>{b.barber||'Barber sesuai pilihan'}</span></div></div><strong>{money(b.amount??b.price)}</strong>{b.status==='pending'&&<button className="cancel-booking" disabled={busy} onClick={()=>cancelBooking(b)}>Batalkan Booking</button>}</article>)}</div></main>}
 {view==='admin'&&<main className="flow-page"><button className="back" onClick={()=>setView('home')}>← Kembali</button><div className="flow-title"><div className="section-kicker">ADMIN</div><h1>Kelola <i>barbershop.</i></h1><p>Masuk untuk mengelola booking, pembayaran, dan jadwal Grand Macho Barbershop.</p></div>{!adminSession?<form className="panel admin-login" onSubmit={adminLogin}><label>Email admin</label><input type="email" autoComplete="username" value={adminEmail} onChange={e=>setAdminEmail(e.target.value)} placeholder="admin@email.com" required/><label>Password</label><input type="password" autoComplete="current-password" value={adminPassword} onChange={e=>setAdminPassword(e.target.value)} placeholder="Password admin" required/><button className="dark submit" disabled={adminBusy}>{adminBusy?'Memeriksa…':'Login admin'} <ArrowRight size={16}/></button>{notice&&<p className="notice">{notice}</p>}</form>:<><div className="admin-toolbar">
 <span>Login sebagai <b>{adminSession.user.email}</b></span>
 <button className="dark" onClick={openHomepageEditor}>Edit Tampilan Utama</button>
 <button className="light" onClick={adminLogout}>Keluar</button>
</div>
<div className="admin-dashboard-intro">
 <div><span className="admin-overline">GRAND MACHO · PANEL ADMIN</span><h2>Ringkasan operasional</h2><p>Kelola booking pelanggan dan ketersediaan jadwal dari satu tempat.</p></div>
 <div className="admin-live-label"><span></span> Panel aktif</div>
</div>
<div className="admin-dashboard-stats">
 <div className="admin-dashboard-stat"><span>Jadwal hari ini</span><strong>{todayBookings.length}</strong><small>Booking terkonfirmasi</small></div>
 <div className="admin-dashboard-stat"><span>Perlu diperiksa</span><strong>{awaitingApproval.length}</strong><small>Menunggu persetujuan</small></div>
 <div className="admin-dashboard-stat"><span>Belum lunas</span><strong>{unpaidBookings.length}</strong><small>Menunggu pembayaran</small></div>
 <div className="admin-dashboard-stat"><span>Booking terkonfirmasi</span><strong>{confirmedBookings.length}</strong><small>Total dalam daftar aktif</small></div>
</div>
<div className="admin-dashboard-grid">
 <section className="panel admin-panel admin-today-panel">
  <div className="admin-payments-head"><div><span className="admin-card-kicker">AGENDA</span><h2>Jadwal hari ini</h2></div><button className="light" onClick={()=>loadAdminPayments()}>Muat ulang</button></div>
  <p className="hint">{todayBookings.length} booking terkonfirmasi hari ini.</p>
  {todayBookings.length === 0 ? <div className="admin-empty-state"><CalendarDays size={23}/><p>Belum ada jadwal terkonfirmasi untuk hari ini.</p></div> : todayBookings.map(b => (<div className="admin-today-row" key={b.id}><div className="admin-today-info"><strong>{b.customer_name}</strong><span>{b.service_name}</span><small>WA: {b.customer_phone}</small></div><strong className="admin-today-time">{String(b.start_time||'').slice(0,5)}</strong></div>))}
 </section>
 <section className="panel admin-panel admin-slot-panel">
  <div className="admin-payments-head"><div><span className="admin-card-kicker">KETERSEDIAAN</span><h2>Atur slot booking</h2></div></div>
  <label>Tanggal</label><input type="date" min={today()} value={date} onChange={e=>setDate(e.target.value)}/>
  <div className="slots admin-slots">{HOURS.map(h=>{const closed=closedSlots.includes(`${date}|${h}`);return <button type="button" className={`slot ${closed?'closed':''}`} key={h} onClick={()=>toggleSlot(h)}>{h}<small>{closed?'Ditutup':'Tersedia'}</small></button>})}</div>
  <p className="hint">Pilih slot untuk membuka atau menutup jadwal pada tanggal tersebut.</p>
  {notice&&<p className="notice">{notice}</p>}
 </section>
</div>
<div className="admin-booking-groups">
 <details className="panel admin-panel admin-collapsible" open>
  <summary className="admin-section-summary"><div><span className="admin-card-kicker">PEMBAYARAN</span><h2>Sudah dibayar</h2></div><span className="admin-section-count">{awaitingApproval.length}</span><span className="admin-chevron"><ChevronDown size={17}/></span></summary>
  <div className="admin-section-content">{awaitingApproval.length===0?<p className="hint">Tidak ada booking yang menunggu persetujuan.</p>:awaitingApproval.map(renderAdminBooking)}</div>
 </details>
 <details className="panel admin-panel admin-collapsible">
  <summary className="admin-section-summary"><div><span className="admin-card-kicker">BOOKING</span><h2>Terkonfirmasi</h2></div><span className="admin-section-count">{confirmedBookings.length}</span><span className="admin-chevron"><ChevronDown size={17}/></span></summary>
  <div className="admin-section-content">{confirmedBookings.length===0?<p className="hint">Belum ada booking terkonfirmasi.</p>:confirmedBookings.map(renderAdminBooking)}</div>
 </details>
 <details className="panel admin-panel admin-collapsible">
  <summary className="admin-section-summary"><div><span className="admin-card-kicker">TAGIHAN</span><h2>Belum lunas</h2></div><span className="admin-section-count">{unpaidBookings.length}</span><span className="admin-chevron"><ChevronDown size={17}/></span></summary>
  <div className="admin-section-content">{unpaidBookings.length===0?<p className="hint">Tidak ada booking yang belum lunas.</p>:unpaidBookings.map(renderAdminBooking)}</div>
 </details>
 <details className="panel admin-panel admin-collapsible">
  <summary className="admin-section-summary"><div><span className="admin-card-kicker">RIWAYAT</span><h2>Arsip booking</h2></div><span className="admin-section-count">{archivedBookings.length}</span><span className="admin-chevron"><ChevronDown size={17}/></span></summary>
  <div className="admin-section-content">{archivedBookings.length===0?<p className="hint">Arsip masih kosong.</p>:archivedBookings.map(renderAdminBooking)}</div>
 </details>
</div></>}</main>}
 {view==='editor'&&adminSession&&<main className="flow-page">
  <button className="back" onClick={()=>setView('admin')}>Kembali ke dashboard</button>

  <div className="flow-title">
   <div className="section-kicker">HOMEPAGE EDITOR</div>
   <h1>Edit <i>tampilan utama.</i></h1>
   <p>Atur teks dan foto homepage Grand Macho Barbershop. Perubahan tampil setelah disimpan.</p>
  </div>

  <div className="panel admin-panel editor-section">
   <h2>01. Hero</h2>
   <p className="hint">Bagian pembuka homepage.</p>
   <label>Tagline kecil</label>
   <input value={editorDraft.hero.eyebrow} onChange={e=>updateEditorField('hero','eyebrow',e.target.value)}/>
   <label>Judul utama</label>
   <textarea value={editorDraft.hero.title} onChange={e=>updateEditorField('hero','title',e.target.value)}/>
   <label>Deskripsi</label>
   <textarea value={editorDraft.hero.description} onChange={e=>updateEditorField('hero','description',e.target.value)}/>
   <label>Foto Hero</label>
   <div className="editor-photo-frame editor-photo-hero">
    {editorDraft.hero.image&&<img src={editorDraft.hero.image} alt="Preview Hero"/>}
   </div>
   <input type="file" accept="image/jpeg,image/png,image/webp" disabled={editorBusy} onChange={e=>uploadHomepageImage(e.target.files?.[0],url=>updateEditorField('hero','image',url))}/>
   <small className="hint">Ukuran tampilan terkunci. Foto otomatis menyesuaikan frame.</small>
  </div>

  <div className="panel admin-panel editor-section">
   <h2>02. Pilihan Layanan</h2>
   <p className="hint">Nama, deskripsi, dan foto bisa diedit. Harga serta durasi tetap mengikuti data booking.</p>
   {editorDraft.services.map((item,index)=><div className="editor-item" key={item.id}>
    <h3>Layanan {index+1}</h3>
    <label>Nama layanan</label>
    <input value={item.name} onChange={e=>updateEditorItem('services',index,'name',e.target.value)}/>
    <label>Deskripsi</label>
    <textarea value={item.description} onChange={e=>updateEditorItem('services',index,'description',e.target.value)}/>
    <label>Foto layanan</label>
    <div className="editor-photo-frame editor-photo-service">
     {item.image&&<img src={item.image} alt={`Preview ${item.name}`}/>}
    </div>
    <input type="file" accept="image/jpeg,image/png,image/webp" disabled={editorBusy} onChange={e=>uploadHomepageImage(e.target.files?.[0],url=>updateEditorItem('services',index,'image',url))}/>
    <small className="hint">ID layanan, harga, dan durasi tidak diubah.</small>
   </div>)}
  </div>

  <div className="panel admin-panel editor-section">
   <h2>03. Barber</h2>
   <p className="hint">Atur identitas dan foto barber yang tampil di homepage.</p>
   {editorDraft.barbers.map((item,index)=><div className="editor-item" key={index}>
    <h3>Barber {index+1}</h3>
    <label>Nama barber</label>
    <input value={item.name} onChange={e=>updateEditorItem('barbers',index,'name',e.target.value)}/>
    <label>Spesialisasi</label>
    <input value={item.specialty} onChange={e=>updateEditorItem('barbers',index,'specialty',e.target.value)}/>
    <label>Foto barber</label>
    <div className="editor-photo-frame editor-photo-barber">
     {item.image&&<img src={item.image} alt={`Preview ${item.name}`}/>}
    </div>
    <input type="file" accept="image/jpeg,image/png,image/webp" disabled={editorBusy} onChange={e=>uploadHomepageImage(e.target.files?.[0],url=>updateEditorItem('barbers',index,'image',url))}/>
   </div>)}
  </div>

  <div className="panel admin-panel editor-section">
   <h2>04. Tentang Kami</h2>
   <label>Judul</label>
   <input value={editorDraft.about.title} onChange={e=>updateEditorField('about','title',e.target.value)}/>
   <label>Deskripsi</label>
   <textarea value={editorDraft.about.description} onChange={e=>updateEditorField('about','description',e.target.value)}/>
   <label>Foto Tentang Kami</label>
   <div className="editor-photo-frame editor-photo-about">
    {editorDraft.about.image&&<img src={editorDraft.about.image} alt="Preview Tentang Kami"/>}
   </div>
   <input type="file" accept="image/jpeg,image/png,image/webp" disabled={editorBusy} onChange={e=>uploadHomepageImage(e.target.files?.[0],url=>updateEditorField('about','image',url))}/>
  </div>

  <div className="panel admin-panel editor-section">
   <h2>Informasi Kontak</h2>
   <label>Judul kontak</label>
   <input value={editorDraft.contact.title} onChange={e=>updateEditorField('contact','title',e.target.value)}/>
   <label>Alamat</label>
   <textarea value={editorDraft.contact.address} onChange={e=>updateEditorField('contact','address',e.target.value)}/>

   <label>Nomor WhatsApp (format 62)</label>
   <input value={editorDraft.contact.whatsapp} onChange={e=>updateEditorField('contact','whatsapp',e.target.value)}/>
  </div>

  <div className="panel admin-panel editor-section">
   <h2>05. Jam Operasional</h2>
   <p className="hint">Atur jam buka dan tutup Grand Macho Barbershop. Pengaturan ini berlaku setiap hari dan otomatis digunakan untuk semua tanggal booking.</p>
   <label>Jam buka</label>
   <input type="time" step="3600" value={editorDraft.operatingHours.open} onChange={e=>updateEditorField('operatingHours','open',e.target.value)}/>
   <label>Jam tutup</label>
   <input type="time" step="3600" value={editorDraft.operatingHours.close} onChange={e=>updateEditorField('operatingHours','close',e.target.value)}/>
   <small className="hint">Slot booking dibuat setiap satu jam. Jam tutup tidak menjadi slot booking.</small>
  </div>
  {notice&&<p className="notice">{notice}</p>}
  <button className="dark submit" disabled={editorBusy} onClick={saveHomepageContent}>
   {editorBusy?'Memproses...':'Simpan perubahan homepage'}
  </button>
 </main>} </>;
}

createRoot(document.getElementById('root')).render(<App/>);
