import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight, CalendarDays, Check, ChevronDown, Clock3, Instagram, MapPin,
  Menu, MessageCircle, Scissors, ShieldCheck, Sparkles, UserRound, X,
  Search, LogOut, Plus, Pencil, Trash2, Image as ImageIcon, LayoutDashboard,
  CalendarCheck, Settings, Phone, RefreshCw
} from "lucide-react";
import { supabase, isSupabaseConfigured, money, waLink, normalizePhone } from "./lib/supabase";

const fallbackServices = [
  { id: "s1", name: "Classic Cut", description: "Potongan klasik yang bersih dan mudah dirawat.", price: 45000, duration_minutes: 30, image_url: "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=900&q=85", is_active: true },
  { id: "s2", name: "Fade Cut", description: "Gradasi halus dengan detail yang presisi.", price: 55000, duration_minutes: 45, image_url: "https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=900&q=85", is_active: true },
  { id: "s3", name: "Hair & Beard", description: "Paket haircut dan perapian beard.", price: 70000, duration_minutes: 50, image_url: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=900&q=85", is_active: true }
];
const fallbackBarbers = [
  { id: "b1", name: "Raka", specialty: "Classic · Taper", image_url: "https://images.unsplash.com/photo-1582893561942-d61adcb2e534?auto=format&fit=crop&w=600&q=85", is_active: true },
  { id: "b2", name: "Dimas", specialty: "Fade · Textured", image_url: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=600&q=85", is_active: true }
];
const defaultSettings = {
  store_name: "BARBERLY", tagline: "A BETTER CUT. A BETTER DAY.",
  hero_title: "Good hair days\nstart here.", hero_description: "Potongan rapi, suasana nyaman, dan waktu booking yang bisa kamu atur sendiri.",
  hero_image: "https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=1800&q=90",
  whatsapp_number: import.meta.env.VITE_WHATSAPP_NUMBER || "6281234567890",
  address: import.meta.env.VITE_STORE_ADDRESS || "Alamat barber shop kamu",
  opening_note: "Setiap hari · 10.00–21.00"
};

function App() {
  const [services, setServices] = useState(fallbackServices);
  const [barbers, setBarbers] = useState(fallbackBarbers);
  const [settings, setSettings] = useState(defaultSettings);
  const [slots, setSlots] = useState([]);
  const [page, setPage] = useState("home");
  const [bookingOpen, setBookingOpen] = useState(false);
  const [lookupOpen, setLookupOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [session, setSession] = useState(null);

  useEffect(() => {
    loadPublic();
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => listener.subscription.unsubscribe();
  }, []);

  async function loadPublic() {
    if (!supabase) return;
    const [s, b, st, sl] = await Promise.all([
      supabase.from("services").select("*").order("sort_order"),
      supabase.from("barbers").select("*").order("name"),
      supabase.from("site_settings").select("*").eq("id", 1).maybeSingle(),
      supabase.from("availability_slots").select("*").eq("is_available", true).gte("slot_date", new Date().toISOString().slice(0,10)).order("slot_date").order("start_time")
    ]);
    if (!s.error && s.data?.length) setServices(s.data.filter(x => x.is_active));
    if (!b.error && b.data?.length) setBarbers(b.data.filter(x => x.is_active));
    if (!st.error && st.data) setSettings({ ...defaultSettings, ...st.data });
    if (!sl.error && sl.data) setSlots(sl.data);
  }

  const activeServices = services.filter(s => s.is_active !== false);
  const activeBarbers = barbers.filter(b => b.is_active !== false);
  const whatsapp = settings.whatsapp_number || defaultSettings.whatsapp_number;

  return <div className="app-shell">
    <header className="navbar">
      <a className="brand" href="#home" onClick={() => setPage("home")}><span className="brand-mark"><Scissors size={19}/></span>{settings.store_name || "BARBERLY"}<i>.</i></a>
      <nav className={mobileMenu ? "nav-links open" : "nav-links"}>
        <a href="#services" onClick={() => { setPage("home"); setMobileMenu(false); }}>Layanan</a>
        <a href="#barbers" onClick={() => { setPage("home"); setMobileMenu(false); }}>Barber</a>
        <a href="#about" onClick={() => { setPage("home"); setMobileMenu(false); }}>Tentang</a>
        <button className="nav-text" onClick={() => { setLookupOpen(true); setMobileMenu(false); }}>Cek booking</button>
      </nav>
      <div className="nav-actions">
        <button className="button button-dark button-small" onClick={() => setBookingOpen(true)}>Booking sekarang <ArrowRight size={15}/></button>
        <button className="icon-button mobile-toggle" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Menu">{mobileMenu ? <X/> : <Menu/>}</button>
      </div>
    </header>

    <main>
      <section className="hero" id="home">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-line"/>{settings.tagline}</div>
          <h1>{(settings.hero_title || defaultSettings.hero_title).split("\n").map((line, i) => <React.Fragment key={i}>{line}{i === 0 && <br/>}</React.Fragment>)}</h1>
          <p>{settings.hero_description}</p>
          <div className="hero-buttons">
            <button className="button button-dark" onClick={() => setBookingOpen(true)}>Pilih jadwal <ArrowRight size={16}/></button>
            <a className="text-link" href="#services">Lihat layanan <ArrowRight size={15}/></a>
          </div>
          <div className="hero-meta"><div className="avatar-stack"><span>R</span><span>D</span><span>A</span></div><div><strong>Good people. Good cuts.</strong><small>Datang sesuai waktu pilihanmu.</small></div></div>
        </div>
        <div className="hero-visual">
          <img src={settings.hero_image || defaultSettings.hero_image} alt="Barber sedang bekerja" />
          <div className="hero-note"><span className="note-icon"><Sparkles size={17}/></span><div><strong>Made for your style</strong><small>Detail kecil, hasil berbeda.</small></div></div>
          <div className="hero-index">01 <span>/</span> 03</div>
        </div>
      </section>

      <section className="trust-strip">
        <div><Scissors/><span>Potongan personal</span></div><div><Clock3/><span>Booking sesuai waktumu</span></div><div><ShieldCheck/><span>Barber berpengalaman</span></div>
      </section>

      <section className="section services-section" id="services">
        <div className="section-heading"><div><div className="eyebrow">WHAT WE DO</div><h2>Find your <em>fresh look.</em></h2></div><p>Mulai dari potongan simpel sampai detail yang lebih personal. Pilih layanan yang paling cocok.</p></div>
        <div className="service-grid">
          {activeServices.map((s, i) => <article className="service-card" key={s.id}>
            <div className="service-image"><img src={s.image_url || fallbackServices[i % fallbackServices.length].image_url} alt={s.name}/><span className="service-number">0{i+1}</span></div>
            <div className="service-info"><div><h3>{s.name}</h3><p>{s.description}</p></div><div className="service-bottom"><strong>{money(s.price)}</strong><span><Clock3 size={14}/> {s.duration_minutes} min</span></div><button className="service-book" onClick={() => setBookingOpen(true)}>Booking layanan <ArrowRight size={15}/></button></div>
          </article>)}
        </div>
      </section>

      <section className="barber-section" id="barbers">
        <div className="section barber-inner">
          <div className="section-heading"><div><div className="eyebrow">THE PEOPLE BEHIND THE CUT</div><h2>Meet your <em>barber.</em></h2></div><p>Orang yang memperhatikan detail, mendengarkan maumu, dan membantu menemukan gaya yang pas.</p></div>
          <div className="barber-grid">{activeBarbers.map((b, i) => <div className="barber-card" key={b.id}><div className="barber-photo"><img src={b.image_url || fallbackBarbers[i % fallbackBarbers.length].image_url} alt={b.name}/></div><div className="barber-detail"><div><h3>{b.name}</h3><p>{b.specialty}</p></div><button className="round-arrow" onClick={() => setBookingOpen(true)} aria-label={`Booking dengan ${b.name}`}><ArrowRight size={17}/></button></div></div>)}</div>
        </div>
      </section>

      <section className="about-section section" id="about">
        <div className="about-image"><img src="https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1200&q=85" alt="Interior barber shop"/></div>
        <div className="about-copy"><div className="eyebrow">A LITTLE ABOUT US</div><h2>More than a haircut. <em>It's your time.</em></h2><p>Kami percaya potongan yang baik dimulai dari obrolan yang baik. Datang dengan referensi atau ide sendiri — barber kami siap membantu.</p><div className="about-line"><span>01</span><div><strong>Take your time</strong><small>Pilih jadwal tanpa perlu antre panjang.</small></div></div><div className="about-line"><span>02</span><div><strong>Leave feeling fresh</strong><small>Detail dan kenyamanan jadi prioritas.</small></div></div><button className="button button-outline" onClick={() => setBookingOpen(true)}>Book an appointment <ArrowRight size={16}/></button></div>
      </section>

      <section className="visit-section">
        <div className="visit-inner section"><div><div className="eyebrow">COME SAY HELLO</div><h2>Your chair is <em>waiting.</em></h2><p>{settings.address}</p><span className="visit-hours"><Clock3 size={15}/> {settings.opening_note}</span></div><div className="visit-actions"><a className="button button-light" href={waLink(whatsapp, "Halo BARBERLY, saya ingin bertanya tentang booking.")} target="_blank" rel="noreferrer"><MessageCircle size={16}/> Chat WhatsApp</a><button className="visit-link" onClick={() => setBookingOpen(true)}>Book your visit <ArrowRight size={16}/></button></div></div>
      </section>
    </main>

    <footer className="footer">
      <div className="footer-top"><a className="brand" href="#home"><span className="brand-mark"><Scissors size={19}/></span>{settings.store_name || "BARBERLY"}<i>.</i></a><p>Good hair days start here.</p><div className="footer-social"><a href={waLink(whatsapp)} target="_blank" rel="noreferrer"><MessageCircle/></a><a href="#home"><Instagram/></a></div></div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} {settings.store_name || "BARBERLY"}. Made with care.</span><div><button onClick={() => setLookupOpen(true)}>Cek booking</button><button onClick={() => setAdminOpen(true)}>Admin login</button></div></div>
    </footer>

    {bookingOpen && <BookingModal services={activeServices} barbers={activeBarbers} slots={slots} onClose={() => setBookingOpen(false)} settings={settings} onRefresh={loadPublic}/>}
    {lookupOpen && <LookupModal onClose={() => setLookupOpen(false)} whatsapp={whatsapp}/>}
    {adminOpen && <AdminModal session={session} setSession={setSession} onClose={() => setAdminOpen(false)} services={services} setServices={setServices} barbers={barbers} setBarbers={setBarbers} settings={settings} setSettings={setSettings} slots={slots} setSlots={setSlots} onRefresh={loadPublic}/>}
    {notice && <div className="toast">{notice}<button onClick={() => setNotice("")}><X size={15}/></button></div>}
    {!isSupabaseConfigured && <div className="setup-banner">Mode preview aktif — hubungkan Supabase untuk menyimpan booking dan mengaktifkan dashboard admin.</div>}
  </div>;
}

function BookingModal({ services, barbers, slots, onClose, settings, onRefresh }) {
  const [form, setForm] = useState({ name:"", phone:"", service:"", barber:"", date:"", slot:"", note:"" });
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [created, setCreated] = useState(null);
  const [proofFiles, setProofFiles] = useState([]);
  const [proofMessage, setProofMessage] = useState("");
  const [error, setError] = useState("");
  const service = services.find(s => s.id === form.service);
  const availableSlots = slots.filter(s => s.slot_date === form.date && (!form.barber || !s.barber_id || s.barber_id === form.barber));
  const update = (key, value) => setForm(old => ({...old, [key]:value}));

  async function submitBooking() {
    if (!supabase) { setError("Hubungkan Supabase terlebih dahulu. Lihat README.md."); return; }
    if (!service) { setError("Pilih layanan terlebih dahulu."); return; }
    setBusy(true); setError("");
    const code = "BRB-" + Math.random().toString(36).slice(2,8).toUpperCase();
    const bookingId = crypto.randomUUID();
    const slot = slots.find(s => s.id === form.slot);
    const payload = {
      id: bookingId, booking_code: code, customer_name: form.name.trim(), customer_phone: normalizePhone(form.phone),
      service_id: service.id, barber_id: form.barber || slot?.barber_id || null, slot_id: form.slot || null,
      booking_date: form.date, start_time: slot?.start_time || "10:00",
      service_name: service.name, amount: Number(service.price), amount_received: 0, status: "pending",
      payment_status: "unpaid", customer_note: form.note
    };
    const { error: insertError } = await supabase.from("bookings").insert(payload);
    if (insertError) { setError(insertError.message.includes("slot") ? "Jadwal baru saja diambil customer lain. Pilih jam lain." : insertError.message); setBusy(false); return; }
    setCreated(payload);
    setStep(4);
    setBusy(false);
    onRefresh?.();
  }

  async function uploadProofs() {
    if (!created || !proofFiles.length) { setProofMessage("Pilih minimal satu foto bukti pembayaran."); return; }
    setUploadBusy(true); setProofMessage("");
    let uploaded = 0;
    for (const file of proofFiles) {
      if (!file.type.startsWith("image/")) { setProofMessage("Hanya file gambar yang diperbolehkan."); continue; }
      if (file.size > 5 * 1024 * 1024) { setProofMessage(`${file.name}: ukuran maksimal 5 MB.`); continue; }
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const storagePath = `${created.id}/${crypto.randomUUID()}-${safeName}`;
      const { error: storageError } = await supabase.storage.from("payment-proofs").upload(storagePath, file, { contentType:file.type, upsert:false });
      if (storageError) { setProofMessage(`Upload ${file.name} gagal: ${storageError.message}`); continue; }
      const { error: rowError } = await supabase.from("payment_proofs").insert({ booking_id:created.id, customer_phone:created.customer_phone, storage_path:storagePath, original_name:file.name });
      if (rowError) {
        await supabase.storage.from("payment-proofs").remove([storagePath]);
        setProofMessage(`Bukti ${file.name} gagal disimpan: ${rowError.message}`);
        continue;
      }
      uploaded++;
    }
    if (uploaded) { setProofFiles([]); setProofMessage(`${uploaded} bukti pembayaran berhasil dikirim. Admin akan memeriksa pembayaran.`); }
    setUploadBusy(false);
  }

  const next = () => {
    setError("");
    if (step === 1 && !form.service) return setError("Pilih layanan terlebih dahulu.");
    if (step === 2 && (!form.date || !form.slot)) return setError("Pilih tanggal dan jam yang tersedia.");
    if (step === 3 && (!form.name.trim() || normalizePhone(form.phone).length < 9)) return setError("Isi nama dan nomor WhatsApp yang valid.");
    setStep(step + 1);
  };

  return <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}><div className="modal booking-modal">
    <div className="modal-head"><div><div className="eyebrow">MAKE AN APPOINTMENT</div><h2>{created ? "Booking dibuat." : "Book your visit."}</h2></div><button className="icon-button" onClick={onClose}><X/></button></div>
    {!created && <div className="step-progress">{[1,2,3].map(n => <span className={step >= n ? "active" : ""} key={n}/>)}</div>}
    {!created && <>
      {step === 1 && <div className="form-section"><label className="field-label">Pilih layanan</label><div className="choice-list">{services.map(s => <button className={`choice-card ${form.service === s.id ? "selected" : ""}`} key={s.id} onClick={() => update("service",s.id)}><div><strong>{s.name}</strong><small>{s.duration_minutes} menit · {s.description}</small></div><b>{money(s.price)}</b>{form.service === s.id && <Check size={17}/>}</button>)}</div></div>}
      {step === 2 && <div className="form-section"><label className="field-label">Pilih barber (opsional)</label><select value={form.barber} onChange={e => update("barber",e.target.value)}><option value="">Barber tersedia siapa saja</option>{barbers.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select><label className="field-label">Tanggal</label><input type="date" min={new Date().toISOString().slice(0,10)} value={form.date} onChange={e => {update("date",e.target.value);update("slot","");}}/><label className="field-label">Jam tersedia</label>{!form.date ? <p className="muted-box">Pilih tanggal untuk melihat slot yang tersedia.</p> : availableSlots.length ? <div className="time-grid">{availableSlots.map(s => <button key={s.id} className={form.slot === s.id ? "time-option selected" : "time-option"} onClick={() => update("slot",s.id)}>{String(s.start_time).slice(0,5)}</button>)}</div> : <p className="muted-box">Belum ada slot tersedia pada tanggal ini. Silakan hubungi kami melalui WhatsApp.</p>}</div>}
      {step === 3 && <div className="form-section"><label className="field-label">Nama lengkap</label><input value={form.name} onChange={e => update("name",e.target.value)} placeholder="Nama kamu"/><label className="field-label">Nomor WhatsApp</label><input value={form.phone} onChange={e => update("phone",e.target.value)} placeholder="08xxxxxxxxxx" inputMode="tel"/><label className="field-label">Catatan (opsional)</label><textarea value={form.note} onChange={e => update("note",e.target.value)} placeholder="Contoh: ingin low taper, bagian atas jangan terlalu pendek." rows="3"/></div>}
      {error && <div className="error-text">{error}</div>}
      <div className="modal-actions">{step > 1 && <button className="button button-outline" onClick={() => setStep(step-1)}>Kembali</button>}{step < 3 ? <button className="button button-dark" onClick={next}>Lanjutkan <ArrowRight size={16}/></button> : <button className="button button-dark" disabled={busy} onClick={submitBooking}>{busy ? "Memproses..." : "Buat booking & lanjut bayar"} <ArrowRight size={16}/></button>}</div>
      {step === 3 && <p className="tiny-note">Setelah booking dibuat, QRIS akan ditampilkan untuk pembayaran manual.</p>}
    </>}
    {created && <div className="success-panel"><div className="success-icon"><Check/></div><h3>Booking kamu tercatat.</h3><p>Bayar sesuai total tagihan, lalu unggah bukti pembayaran di bawah.</p><div className="booking-code"><small>KODE BOOKING</small><strong>{created.booking_code}</strong></div><div className="summary-row"><span>Layanan</span><strong>{created.service_name}</strong></div><div className="summary-row"><span>Jadwal</span><strong>{created.booking_date} · {String(created.start_time).slice(0,5)}</strong></div><div className="summary-row total"><span>Total pembayaran</span><strong>{money(created.amount)}</strong></div>
      <div className="qris-payment"><h3>Scan QRIS untuk membayar</h3><img src="/qris-barberly.jpg" alt="QRIS BARBERLY"/><p>Masukkan nominal <strong>{money(created.amount)}</strong> pada aplikasi pembayaran. Pastikan nama merchant sesuai sebelum membayar.</p></div>
      <div className="proof-upload"><label className="field-label">Upload bukti pembayaran (bisa lebih dari satu foto)</label><input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e=>setProofFiles(Array.from(e.target.files || []))}/>{proofFiles.length>0&&<p className="tiny-note">{proofFiles.length} foto dipilih.</p>}<button className="button button-dark full" disabled={uploadBusy || !proofFiles.length} onClick={uploadProofs}>{uploadBusy ? "Mengunggah..." : "Kirim bukti pembayaran"} <ArrowRight size={16}/></button>{proofMessage&&<p className="tiny-note">{proofMessage}</p>}</div>
      <a className="button button-outline full" href={waLink(settings.whatsapp_number,`Halo, saya ${created.customer_name}. Kode booking ${created.booking_code}. Saya sudah mengirim bukti pembayaran.`)} target="_blank" rel="noreferrer"><MessageCircle size={16}/> Hubungi barber via WhatsApp</a><p className="tiny-note">Booking belum dikonfirmasi sampai admin memeriksa pembayaran dan menekan ACC.</p></div>}
  </div></div>;
}

function LookupModal({ onClose, whatsapp }) {
  const [code,setCode] = useState(new URLSearchParams(location.search).get("booking") || "");
  const [phone,setPhone] = useState("");
  const [result,setResult] = useState(null);
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  async function lookup(e) {
    e?.preventDefault(); setBusy(true); setError(""); setResult(null);
    if (!supabase) { setError("Supabase belum dikonfigurasi."); setBusy(false); return; }
    const { data, error: err } = await supabase.rpc("lookup_booking",{p_code:code.trim(),p_phone:phone.trim()});
    if (err || !data?.length) setError("Booking tidak ditemukan. Periksa kode booking dan nomor WhatsApp.");
    else setResult(data[0]);
    setBusy(false);
  }
  return <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}><div className="modal small-modal"><div className="modal-head"><div><div className="eyebrow">YOUR APPOINTMENT</div><h2>Cek booking.</h2></div><button className="icon-button" onClick={onClose}><X/></button></div><form onSubmit={lookup} className="form-section"><label className="field-label">Kode booking</label><input value={code} onChange={e=>setCode(e.target.value)} placeholder="Contoh: BRB-ABC123" required/><label className="field-label">Nomor WhatsApp</label><input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Nomor saat booking" required/><button className="button button-dark full" disabled={busy}>{busy ? "Mencari..." : "Cari booking"} <Search size={16}/></button></form>{error && <p className="error-text">{error}</p>}{result && <div className="lookup-result"><div className="summary-row"><span>Kode</span><strong>{result.booking_code}</strong></div><div className="summary-row"><span>Nama</span><strong>{result.customer_name}</strong></div><div className="summary-row"><span>Layanan</span><strong>{result.service_name}</strong></div><div className="summary-row"><span>Jadwal</span><strong>{result.booking_date} · {String(result.start_time).slice(0,5)}</strong></div><div className="summary-row"><span>Booking</span><b className={`status ${result.status}`}>{result.status}</b></div><div className="summary-row"><span>Pembayaran</span><b className={`status ${result.payment_status}`}>{result.payment_status}</b></div><div className="summary-row total"><span>Total</span><strong>{money(result.amount)}</strong></div><a className="button button-outline full" href={waLink(whatsapp,`Halo, saya ingin bertanya tentang booking ${result.booking_code}.`)} target="_blank" rel="noreferrer"><MessageCircle size={16}/> Hubungi barber</a></div>}</div></div>;
}

function AdminModal({ session, setSession, onClose, services, setServices, barbers, setBarbers, settings, setSettings, slots, setSlots, onRefresh }) {
  const [email,setEmail] = useState(""); const [password,setPassword] = useState("");
  const [tab,setTab] = useState("bookings"); const [bookings,setBookings] = useState([]);
  const [error,setError] = useState(""); const [busy,setBusy] = useState(false);
  const [editing,setEditing] = useState(null);
  const [slotForm,setSlotForm] = useState({barber_id:"",slot_date:"",start_time:"10:00",end_time:"10:30"});
  const [settingsForm,setSettingsForm] = useState(settings);

  useEffect(()=>{ if(session) loadBookings(); },[session]);
  async function login(e) { e.preventDefault(); setBusy(true); setError(""); const {data,error:err}=await supabase.auth.signInWithPassword({email,password}); if(err)setError(err.message); else setSession(data.session); setBusy(false); }
  async function loadBookings() {
    if(!supabase)return;
    const {data,error:err}=await supabase.from("bookings").select("*").order("created_at",{ascending:false}).limit(150);
    if(err){setError(err.message);return;}
    setBookings(data||[]);
    setReceivedInputs(Object.fromEntries((data||[]).map(b=>[b.id,String(b.amount_received||0)])));
    const {data:proofRows,error:proofErr}=await supabase.from("payment_proofs").select("*").order("created_at",{ascending:false});
    if(proofErr){setError(proofErr.message);return;}
    const withUrls=await Promise.all((proofRows||[]).map(async proof=>{
      const {data:urlData}=await supabase.storage.from("payment-proofs").createSignedUrl(proof.storage_path,3600);
      return {...proof,signed_url:urlData?.signedUrl||""};
    }));
    setProofs(withUrls);
  }
  async function updateBooking(id, patch) {
    const booking=bookings.find(b=>b.id===id);
    if(patch.status==="confirmed" && booking?.payment_status!=="paid"){setError("Booking hanya bisa di-ACC setelah pembayaran tercatat lunas.");return;}
    const {error:err}=await supabase.from("bookings").update(patch).eq("id",id);
    if(err)setError(err.message); else loadBookings();
  }
  async function recordPayment(booking) {
    const received=Math.max(0,Math.floor(Number(receivedInputs[booking.id]||0)));
    const payment_status=received>=Number(booking.amount)?"paid":received>0?"partial":"unpaid";
    const {error:err}=await supabase.from("bookings").update({amount_received:received,payment_status}).eq("id",booking.id);
    if(err)setError(err.message); else {setError("");loadBookings();}
  }
  async function saveService(item) { const payload={name:item.name,description:item.description,price:Number(item.price),duration_minutes:Number(item.duration_minutes),image_url:item.image_url,is_active:item.is_active!==false,sort_order:Number(item.sort_order||0)}; const q=item.id && !String(item.id).startsWith("s") ? supabase.from("services").update(payload).eq("id",item.id) : supabase.from("services").insert(payload); const {error:err}=await q; if(err)setError(err.message); else {setEditing(null); const {data}=await supabase.from("services").select("*").order("sort_order");setServices(data||[]);} }
  async function deleteService(id) { if(!confirm("Hapus layanan ini?"))return; const {error:err}=await supabase.from("services").delete().eq("id",id); if(err)setError(err.message); else setServices(old=>old.filter(x=>x.id!==id)); }
  async function saveBarber(item) { const payload={name:item.name,specialty:item.specialty,image_url:item.image_url,is_active:item.is_active!==false}; const q=item.id && !String(item.id).startsWith("b") ? supabase.from("barbers").update(payload).eq("id",item.id) : supabase.from("barbers").insert(payload); const {error:err}=await q; if(err)setError(err.message); else {setEditing(null); const {data}=await supabase.from("barbers").select("*");setBarbers(data||[]);} }
  async function addSlot(e) { e.preventDefault(); const {data,error:err}=await supabase.from("availability_slots").insert({...slotForm,is_available:true}).select().single(); if(err)setError(err.message); else {setSlots(old=>[...old,data]);setSlotForm({...slotForm,start_time:"10:00",end_time:"10:30"});} }
  async function saveSettings(e) { e.preventDefault(); const {error:err}=await supabase.from("site_settings").upsert({...settingsForm,id:1}); if(err)setError(err.message); else setSettings(settingsForm); }

  if(!isSupabaseConfigured) return <div className="modal-backdrop"><div className="modal small-modal"><div className="modal-head"><h2>Admin setup</h2><button className="icon-button" onClick={onClose}><X/></button></div><p>Isi kredensial Supabase di file <code>.env</code>, jalankan SQL dari <code>supabase/schema.sql</code>, lalu buat akun admin melalui Supabase Authentication.</p></div></div>;
  if(!session) return <div className="modal-backdrop"><div className="modal small-modal"><div className="modal-head"><div><div className="eyebrow">RESTRICTED AREA</div><h2>Admin login.</h2></div><button className="icon-button" onClick={onClose}><X/></button></div><form className="form-section" onSubmit={login}><label className="field-label">Email admin</label><input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/><label className="field-label">Password</label><input type="password" value={password} onChange={e=>setPassword(e.target.value)} required/><button className="button button-dark full" disabled={busy}>{busy?"Memproses...":"Masuk dashboard"} <ArrowRight size={16}/></button></form>{error&&<p className="error-text">{error}</p>}<p className="tiny-note">Akun admin dibuat dari Supabase Authentication, bukan dari halaman publik.</p></div></div>;

  return <div className="modal-backdrop admin-backdrop"><div className="admin-modal">
    <aside className="admin-sidebar"><div className="admin-brand"><Scissors size={18}/> BARBERLY<span>.</span></div><small>MANAGEMENT</small>{[{id:"bookings",label:"Bookings",icon:CalendarCheck},{id:"services",label:"Layanan",icon:Scissors},{id:"barbers",label:"Barber",icon:UserRound},{id:"slots",label:"Jam tersedia",icon:Clock3},{id:"settings",label:"Pengaturan",icon:Settings}].map(t=><button className={tab===t.id?"active":""} key={t.id} onClick={()=>{setTab(t.id);setEditing(null);}}><t.icon size={17}/>{t.label}</button>)}<div className="admin-side-bottom"><button onClick={()=>supabase.auth.signOut()}><LogOut size={17}/> Keluar</button></div></aside>
    <div className="admin-content"><div className="admin-top"><div><div className="eyebrow">OVERVIEW / MANAGEMENT</div><h2>{({bookings:"Booking",services:"Layanan",barbers:"Barber",slots:"Jam tersedia",settings:"Pengaturan website"})[tab]}</h2></div><button className="icon-button" onClick={onClose}><X/></button></div>
      {error&&<div className="error-text">{error}</div>}
      {tab==="bookings"&&<><div className="admin-stats"><div><small>Total booking</small><strong>{bookings.length}</strong></div><div><small>Menunggu verifikasi</small><strong>{bookings.filter(x=>x.payment_status!=="paid").length}</strong></div><div><small>Terkonfirmasi</small><strong>{bookings.filter(x=>x.status==="confirmed").length}</strong></div></div><div className="payment-booking-list">{bookings.map(b=><article className="payment-booking" key={b.id}><div className="payment-booking-head"><div><strong>{b.customer_name}</strong><small>{b.customer_phone} · {b.booking_code}</small></div><span className={`status ${b.status}`}>{b.status}</span></div><div className="payment-booking-grid"><span>Jadwal<strong>{b.booking_date} · {String(b.start_time).slice(0,5)}</strong></span><span>Layanan<strong>{b.service_name}</strong></span><span>Total tagihan<strong>{money(b.amount)}</strong></span><span>Sudah diterima<strong>{money(b.amount_received||0)}</strong></span><span>Kekurangan<strong className={(b.amount-(b.amount_received||0))>0?"amount-due":""}>{money(Math.max(0,b.amount-(b.amount_received||0)))}</strong></span><span>Pembayaran<strong>{b.payment_status}</strong></span></div><div className="proof-admin"><b>Bukti pembayaran</b>{proofs.filter(p=>p.booking_id===b.id).length? <div className="proof-admin-list">{proofs.filter(p=>p.booking_id===b.id).map(p=><a key={p.id} href={p.signed_url} target="_blank" rel="noreferrer"><img src={p.signed_url} alt={p.original_name}/><span>{p.original_name}</span></a>)}</div>:<small>Belum ada bukti yang diunggah.</small>}</div><div className="payment-admin-actions"><label>Nominal yang benar-benar diterima (Rp)<input type="number" min="0" value={receivedInputs[b.id]??String(b.amount_received||0)} onChange={e=>setReceivedInputs(old=>({...old,[b.id]:e.target.value}))}/></label><button className="button button-outline" onClick={()=>recordPayment(b)}>Simpan pembayaran</button><a className="button button-outline" href={waLink(b.customer_phone,`Halo ${b.customer_name}, pembayaran booking ${b.booking_code} baru tercatat ${money(b.amount_received||0)} dari total ${money(b.amount)}. Mohon lunasi kekurangan ${money(Math.max(0,b.amount-(b.amount_received||0)))}. Terima kasih.`)} target="_blank" rel="noreferrer"><MessageCircle size={15}/> Tagih via WhatsApp</a><button className="button button-dark" disabled={b.payment_status!=="paid"||b.status==="confirmed"} onClick={()=>updateBooking(b.id,{status:"confirmed"})}>{b.status==="confirmed"?"Sudah di-ACC":"ACC booking"} <Check size={15}/></button><button className="button button-outline" onClick={()=>updateBooking(b.id,{status:"cancelled"})}>Tolak booking</button></div></article>)}</div><button className="button button-outline" onClick={loadBookings}><RefreshCw size={15}/> Refresh data</button></>}
      {tab==="services"&&<><button className="button button-dark admin-add" onClick={()=>setEditing({name:"",description:"",price:45000,duration_minutes:30,image_url:"",is_active:true})}><Plus size={16}/> Tambah layanan</button><div className="admin-item-list">{services.map(s=><div className="admin-item" key={s.id}><img src={s.image_url} alt=""/><div><strong>{s.name}</strong><small>{money(s.price)} · {s.duration_minutes} menit</small></div><button className="icon-button" onClick={()=>setEditing(s)}><Pencil size={16}/></button><button className="icon-button danger" onClick={()=>deleteService(s.id)}><Trash2 size={16}/></button></div>)}</div>{editing&&<Editor title="Edit layanan" item={editing} fields={["name","description","price","duration_minutes","image_url"]} onCancel={()=>setEditing(null)} onSave={saveService}/>}</>}
      {tab==="barbers"&&<><button className="button button-dark admin-add" onClick={()=>setEditing({name:"",specialty:"",image_url:"",is_active:true})}><Plus size={16}/> Tambah barber</button><div className="admin-item-list">{barbers.map(b=><div className="admin-item" key={b.id}><img src={b.image_url} alt=""/><div><strong>{b.name}</strong><small>{b.specialty}</small></div><button className="icon-button" onClick={()=>setEditing(b)}><Pencil size={16}/></button></div>)}</div>{editing&&<Editor title="Edit barber" item={editing} fields={["name","specialty","image_url"]} onCancel={()=>setEditing(null)} onSave={saveBarber}/>}</>}
      {tab==="slots"&&<><form className="slot-form" onSubmit={addSlot}><label>Barber<select value={slotForm.barber_id} onChange={e=>setSlotForm({...slotForm,barber_id:e.target.value})}><option value="">Semua barber</option>{barbers.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label><label>Tanggal<input type="date" required value={slotForm.slot_date} onChange={e=>setSlotForm({...slotForm,slot_date:e.target.value})}/></label><label>Mulai<input type="time" value={slotForm.start_time} onChange={e=>setSlotForm({...slotForm,start_time:e.target.value})}/></label><label>Selesai<input type="time" value={slotForm.end_time} onChange={e=>setSlotForm({...slotForm,end_time:e.target.value})}/></label><button className="button button-dark">Tambah slot</button></form><div className="table-wrap"><table><thead><tr><th>Tanggal</th><th>Jam</th><th>Barber</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{slots.map(s=><tr key={s.id}><td>{s.slot_date}</td><td>{String(s.start_time).slice(0,5)}–{String(s.end_time).slice(0,5)}</td><td>{barbers.find(b=>b.id===s.barber_id)?.name||"Semua"}</td><td>{s.is_available?"Tersedia":"Terisi"}</td><td><button className="icon-button danger" onClick={async()=>{await supabase.from("availability_slots").delete().eq("id",s.id);setSlots(old=>old.filter(x=>x.id!==s.id));}}><Trash2 size={16}/></button></td></tr>)}</tbody></table></div></>}
      {tab==="settings"&&<form className="settings-form" onSubmit={saveSettings}><label>Nama barber shop<input value={settingsForm.store_name||""} onChange={e=>setSettingsForm({...settingsForm,store_name:e.target.value})}/></label><label>Tagline<input value={settingsForm.tagline||""} onChange={e=>setSettingsForm({...settingsForm,tagline:e.target.value})}/></label><label>Judul hero<textarea rows="2" value={settingsForm.hero_title||""} onChange={e=>setSettingsForm({...settingsForm,hero_title:e.target.value})}/></label><label>Deskripsi hero<textarea rows="3" value={settingsForm.hero_description||""} onChange={e=>setSettingsForm({...settingsForm,hero_description:e.target.value})}/></label><label>URL gambar hero<input value={settingsForm.hero_image||""} onChange={e=>setSettingsForm({...settingsForm,hero_image:e.target.value})}/><small>Masukkan URL gambar publik. Upload storage bisa ditambahkan kemudian.</small></label><label>Nomor WhatsApp<input value={settingsForm.whatsapp_number||""} onChange={e=>setSettingsForm({...settingsForm,whatsapp_number:e.target.value})}/></label><label>Alamat<input value={settingsForm.address||""} onChange={e=>setSettingsForm({...settingsForm,address:e.target.value})}/></label><label>Jam operasional<input value={settingsForm.opening_note||""} onChange={e=>setSettingsForm({...settingsForm,opening_note:e.target.value})}/></label><button className="button button-dark">Simpan pengaturan <Check size={16}/></button></form>}
    </div>
  </div></div>;
}

function Editor({title,item,fields,onCancel,onSave}) {
  const [value,setValue]=useState(item);
  return <div className="editor-panel"><h3>{title}</h3>{fields.map(f=><label key={f}>{({name:"Nama",description:"Deskripsi",price:"Harga (Rp)",duration_minutes:"Durasi (menit)",image_url:"URL gambar",specialty:"Spesialisasi"})[f]}{f==="description"?<textarea rows="2" value={value[f]||""} onChange={e=>setValue({...value,[f]:e.target.value})}/>:<input type={["price","duration_minutes"].includes(f)?"number":"text"} value={value[f]??""} onChange={e=>setValue({...value,[f]:e.target.value})}/>}</label>)}<div className="modal-actions"><button className="button button-outline" onClick={onCancel}>Batal</button><button className="button button-dark" onClick={()=>onSave(value)}>Simpan</button></div></div>;
}

export default App;
