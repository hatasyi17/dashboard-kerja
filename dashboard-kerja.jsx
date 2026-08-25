import React, { useState, useEffect, useRef } from "react";

/* ============================================================
   PENYIMPANAN
   Di Claude        -> window.storage (permanen)
   Setelah hosting  -> otomatis localStorage browser
   ============================================================ */
const store = {
  async get(key) {
    if (typeof window !== "undefined" && window.storage) {
      try { const r = await window.storage.get(key); return r ? r.value : null; } catch (e) { return null; }
    }
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  },
  async set(key, value) {
    if (typeof window !== "undefined" && window.storage) {
      try { await window.storage.set(key, value); return true; } catch (e) { return false; }
    }
    try { window.localStorage.setItem(key, value); return true; } catch (e) { return false; }
  },
};

/* ---------------- TOKEN ---------------- */
const C = {
  bg: "#FAF6EC", ink: "#15140F", soft: "#6B6759", line: "#E4DDCB", card: "#FFFFFF",
  pink: "#F6C9DF", butter: "#F2DE8B", sage: "#C8DAA6", lilac: "#D2C7F2", sky: "#BBD8EE", red: "#D0342C",
};
const TAGS = [
  { id: "kerja", label: "Kerja", color: C.butter },
  { id: "rapat", label: "Rapat", color: C.pink },
  { id: "pribadi", label: "Pribadi", color: C.sage },
  { id: "belajar", label: "Belajar", color: C.lilac },
];
const tagOf = (id) => TAGS.find((t) => t.id === id) || TAGS[0];

const DAY_START = 7, DAY_END = 21;
const pad = (n) => String(n).padStart(2, "0");
const dKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const BULAN = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
const toMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + (m || 0); };
const rupiah = (n) => "Rp " + new Intl.NumberFormat("id-ID").format(Math.round(n || 0));
const uid = () => Date.now() + Math.floor(Math.random() * 999);

const MENU = [
  { id: "dashboard", label: "Dashboard", icon: "◧" },
  { id: "jadwal", label: "Jadwal", icon: "◷" },
  { id: "klien", label: "Klien", icon: "◍" },
  { id: "keuangan", label: "Keuangan", icon: "◈" },
  { id: "target", label: "Target", icon: "◎" },
  { id: "pengingat", label: "Pengingat", icon: "◔" },
];

const SEED = {
  tasks: [
    { id: 1, text: "Balas email prioritas", tag: "kerja", done: false, date: dKey() },
    { id: 2, text: "Review laporan mingguan", tag: "kerja", done: false, date: dKey() },
  ],
  events: [
    { id: 1, title: "Rapat tim", start: "09:30", end: "10:30", place: "Ruang 2", tag: "rapat", date: dKey(), clientId: null },
    { id: 2, title: "Waktu fokus", start: "13:00", end: "15:00", place: "Meja sendiri", tag: "kerja", date: dKey(), clientId: null },
  ],
  clients: [], invoices: [], goals: [], reminders: [], notes: "", history: {},
};

export default function App() {
  const [ready, setReady] = useState(false);
  const [page, setPage] = useState("dashboard");
  const [d, setD] = useState(SEED);
  const [now, setNow] = useState(new Date());
  const [saving, setSaving] = useState("");
  const [toast, setToast] = useState(null);
  const first = useRef(true);

  useEffect(() => {
    (async () => {
      const raw = await store.get("kerja:v2");
      if (raw) { try { setD({ ...SEED, ...JSON.parse(raw) }); } catch (e) {} }
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (first.current) { first.current = false; return; }
    setSaving("Menyimpan…");
    const t = setTimeout(async () => {
      const ok = await store.set("kerja:v2", JSON.stringify(d));
      setSaving(ok ? "Tersimpan" : "Gagal menyimpan");
      setTimeout(() => setSaving(""), 1500);
    }, 400);
    return () => clearTimeout(t);
  }, [d, ready]);

  /* jam + mesin pengingat */
  useEffect(() => {
    const t = setInterval(() => {
      const n = new Date();
      setNow(n);
      const due = d.reminders.filter((r) => !r.fired && new Date(r.at) <= n);
      if (due.length) {
        due.forEach((r) => {
          setToast(`Pengingat: ${r.text}`);
          if (typeof Notification !== "undefined" && Notification.permission === "granted") {
            try { new Notification("Pengingat", { body: r.text }); } catch (e) {}
          }
        });
        setD((p) => ({ ...p, reminders: p.reminders.map((r) => (due.find((x) => x.id === r.id) ? { ...r, fired: true } : r)) }));
      }
    }, 20000);
    return () => clearInterval(t);
  }, [d.reminders]);

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 6000); return () => clearTimeout(t); } }, [toast]);

  const up = (patch) => setD((p) => ({ ...p, ...patch }));

  if (!ready)
    return <div className="flex items-center justify-center min-h-screen" style={{ background: C.bg, color: C.soft }}>Memuat…</div>;

  const P = { d, up, now, setPage, setToast };

  return (
    <div className="min-h-screen w-full flex" style={{ background: C.bg, color: C.ink, fontFamily: "'Inter',system-ui,sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500&display=swap');
        .disp{font-family:'Bricolage Grotesque',system-ui;letter-spacing:-.02em}
        .mono{font-family:'JetBrains Mono',monospace}
        input,textarea,select,button{outline:none;font-family:inherit}
        input:focus-visible,textarea:focus-visible,button:focus-visible,select:focus-visible{outline:2px solid ${C.ink};outline-offset:2px}
        .row:hover .del{opacity:1}
        .fin{animation:fin .35s ease}
        @keyframes fin{from{transform:translateY(6px);opacity:0}to{transform:none;opacity:1}}
        @media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
      `}</style>

      {/* SIDEBAR */}
      <aside className="hidden md:flex flex-col gap-1 m-4 p-4 rounded-3xl shrink-0" style={{ background: C.ink, width: 210, position: "sticky", top: 16, height: "calc(100vh - 32px)" }}>
        <p className="disp text-xl font-bold mb-6 px-2" style={{ color: C.bg }}>Ruang Kerja</p>
        {MENU.map((m) => (
          <button key={m.id} onClick={() => setPage(m.id)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-left"
            style={{ background: page === m.id ? "rgba(250,246,236,.14)" : "transparent", color: page === m.id ? C.bg : "rgba(250,246,236,.6)", fontWeight: page === m.id ? 600 : 400 }}>
            <span>{m.icon}</span>{m.label}
          </button>
        ))}
        <span className="mono mt-auto px-3" style={{ fontSize: 10, color: saving ? C.sage : "rgba(250,246,236,.35)" }}>{saving || "Data tersimpan lokal"}</span>
      </aside>

      <main className="flex-1 min-w-0 p-3 md:p-6 md:pl-0 pb-24 md:pb-6">
        {page === "dashboard" && <Dashboard {...P} />}
        {page === "jadwal" && <Jadwal {...P} />}
        {page === "klien" && <Klien {...P} />}
        {page === "keuangan" && <Keuangan {...P} />}
        {page === "target" && <Target {...P} />}
        {page === "pengingat" && <Pengingat {...P} />}
      </main>

      {/* NAV BAWAH (HP) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 flex justify-around px-2 py-2" style={{ background: C.ink, borderTopLeftRadius: 20, borderTopRightRadius: 20 }}>
        {MENU.map((m) => (
          <button key={m.id} onClick={() => setPage(m.id)} className="flex flex-col items-center gap-0.5 px-2 py-1 rounded-xl"
            style={{ color: page === m.id ? C.bg : "rgba(250,246,236,.5)" }}>
            <span style={{ fontSize: 16 }}>{m.icon}</span>
            <span style={{ fontSize: 9 }}>{m.label}</span>
          </button>
        ))}
      </nav>

      {toast && (
        <div className="fin fixed z-50 px-4 py-3 rounded-2xl text-sm shadow-lg" style={{ bottom: 90, left: 16, right: 16, maxWidth: 380, margin: "0 auto", background: C.ink, color: C.bg }}>
          {toast}
        </div>
      )}
    </div>
  );
}

/* ---------------- KOMPONEN DASAR ---------------- */
const Card = ({ children, bg = C.card, className = "", style = {} }) => (
  <div className={`rounded-3xl p-5 ${className}`} style={{ background: bg, border: `1px solid ${C.line}`, ...style }}>{children}</div>
);
const Title = ({ children, sub }) => (
  <div className="mb-4">
    <h1 className="disp text-3xl font-bold">{children}</h1>
    {sub && <p className="text-sm mt-1" style={{ color: C.soft }}>{sub}</p>}
  </div>
);
const Input = (p) => <input {...p} className={`text-sm px-3 py-2 rounded-xl w-full ${p.className || ""}`} style={{ background: C.bg, border: `1px solid ${C.line}`, ...p.style }} />;
const Btn = ({ children, ...p }) => <button {...p} className={`text-sm px-4 py-2 rounded-xl font-semibold ${p.className || ""}`} style={{ background: C.ink, color: C.bg, ...p.style }}>{children}</button>;
const Empty = ({ children }) => <p className="text-sm py-8 text-center" style={{ color: C.soft }}>{children}</p>;

/* ---------------- 1. DASHBOARD ---------------- */
function Dashboard({ d, up, now, setPage }) {
  const key = dKey(now);
  const tasks = d.tasks.filter((t) => t.date === key);
  const events = d.events.filter((e) => e.date === key);
  const done = tasks.filter((t) => t.done).length;
  const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const next = [...events].sort((a, b) => toMin(a.start) - toMin(b.start)).find((e) => toMin(e.start) > nowMin);
  const belum = d.invoices.filter((i) => i.status !== "paid");
  const piutang = belum.reduce((s, i) => s + Number(i.amount || 0), 0);
  const masuk = d.invoices.filter((i) => i.status === "paid").reduce((s, i) => s + Number(i.amount || 0), 0);
  const salam = now.getHours() < 11 ? "Selamat pagi" : now.getHours() < 15 ? "Selamat siang" : now.getHours() < 18 ? "Selamat sore" : "Selamat malam";
  const week = [...Array(7)].map((_, i) => {
    const x = new Date(); x.setDate(x.getDate() - (6 - i));
    return { l: HARI[x.getDay()][0], v: d.history[dKey(x)] || 0, t: i === 6 };
  });
  const maxW = Math.max(3, ...week.map((w) => w.v));

  const toggle = (id) => {
    let delta = 0;
    const tasksNext = d.tasks.map((t) => { if (t.id !== id) return t; delta = t.done ? -1 : 1; return { ...t, done: !t.done }; });
    up({ tasks: tasksNext, history: { ...d.history, [key]: Math.max(0, (d.history[key] || 0) + delta) } });
  };

  return (
    <div className="flex flex-col gap-4 max-w-6xl">
      <div>
        <p className="mono text-xs uppercase tracking-widest" style={{ color: C.soft }}>
          {HARI[now.getDay()]}, {now.getDate()} {BULAN[now.getMonth()]} {now.getFullYear()}
        </p>
        <h1 className="disp text-3xl md:text-4xl font-bold mt-1">{salam}</h1>
        <p className="text-sm mt-1" style={{ color: C.soft }}>
          {tasks.length - done > 0 ? `${tasks.length - done} tugas menunggu. ` : "Semua tugas beres. "}
          {next ? `Berikutnya ${next.title} pukul ${next.start}.` : "Tidak ada jadwal lagi hari ini."}
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card bg={C.butter}>
          <p className="text-xs font-medium">Tugas selesai</p>
          <p className="disp text-4xl font-bold mt-2">{done}<span className="text-xl" style={{ color: C.soft }}>/{tasks.length}</span></p>
          <div className="h-2 rounded-full mt-3 overflow-hidden" style={{ background: "rgba(0,0,0,.12)" }}>
            <div className="h-full rounded-full" style={{ width: `${pct}%`, background: C.ink, transition: "width .4s" }} />
          </div>
        </Card>
        <Card bg={C.sage}>
          <p className="text-xs font-medium">Uang masuk</p>
          <p className="disp text-2xl font-bold mt-2">{rupiah(masuk)}</p>
          <p className="text-xs mt-3" style={{ color: C.soft }}>{d.invoices.filter((i) => i.status === "paid").length} tagihan lunas</p>
        </Card>
        <Card bg={C.pink}>
          <p className="text-xs font-medium">Belum dibayar</p>
          <p className="disp text-2xl font-bold mt-2">{rupiah(piutang)}</p>
          <p className="text-xs mt-3" style={{ color: C.soft }}>{belum.length} tagihan menunggu</p>
        </Card>
        <Card bg={C.lilac}>
          <p className="text-xs font-medium mb-2">7 hari terakhir</p>
          <div className="flex items-end gap-1.5" style={{ height: 56 }}>
            {week.map((w, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full rounded-md" style={{ height: `${Math.max(6, (w.v / maxW) * 44)}px`, background: w.t ? C.ink : "rgba(0,0,0,.25)" }} />
                <span className="mono" style={{ fontSize: 9, color: C.soft }}>{w.l}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <div className="flex justify-between items-center mb-3">
            <h2 className="disp text-xl font-bold">Tugas hari ini</h2>
            <button onClick={() => setPage("jadwal")} className="text-xs" style={{ color: C.soft }}>Kelola →</button>
          </div>
          <div className="flex flex-col gap-2">
            {tasks.length === 0 && <Empty>Belum ada tugas hari ini.</Empty>}
            {tasks.map((t) => (
              <div key={t.id} className="flex items-center gap-3 px-3 py-2.5 rounded-2xl" style={{ background: t.done ? C.bg : tagOf(t.tag).color }}>
                <button onClick={() => toggle(t.id)} aria-label="Tandai selesai" className="shrink-0 rounded-full flex items-center justify-center"
                  style={{ width: 20, height: 20, border: `2px solid ${C.ink}`, background: t.done ? C.ink : "transparent", color: C.bg, fontSize: 11 }}>
                  {t.done ? "✓" : ""}
                </button>
                <span className="text-sm flex-1" style={{ textDecoration: t.done ? "line-through" : "none", color: t.done ? C.soft : C.ink }}>{t.text}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="disp text-xl font-bold mb-3">Catatan cepat</h2>
          <textarea value={d.notes} onChange={(e) => up({ notes: e.target.value })} rows={9}
            placeholder="Ide, nomor telepon, apa pun yang perlu diingat…"
            className="w-full text-sm p-3 rounded-2xl resize-none" style={{ background: C.bg, border: `1px solid ${C.line}` }} />
        </Card>
      </div>
    </div>
  );
}

/* ---------------- 2. JADWAL + TUGAS ---------------- */
function Jadwal({ d, up, now }) {
  const [date, setDate] = useState(dKey(now));
  const [text, setText] = useState("");
  const [tag, setTag] = useState("kerja");
  const [form, setForm] = useState(false);
  const [ev, setEv] = useState({ title: "", start: "09:00", end: "10:00", place: "", clientId: "" });

  const tasks = d.tasks.filter((t) => t.date === date);
  const events = d.events.filter((e) => e.date === date);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const isToday = date === dKey(now);
  const nowPct = ((nowMin - DAY_START * 60) / ((DAY_END - DAY_START) * 60)) * 100;

  const addTask = () => { if (!text.trim()) return; up({ tasks: [...d.tasks, { id: uid(), text: text.trim(), tag, done: false, date }] }); setText(""); };
  const toggle = (id) => {
    let delta = 0;
    const next = d.tasks.map((t) => { if (t.id !== id) return t; delta = t.done ? -1 : 1; return { ...t, done: !t.done }; });
    up({ tasks: next, history: { ...d.history, [date]: Math.max(0, (d.history[date] || 0) + delta) } });
  };
  const addEv = () => {
    if (!ev.title.trim()) return;
    up({ events: [...d.events, { id: uid(), ...ev, title: ev.title.trim(), tag, date, clientId: ev.clientId || null }] });
    setEv({ title: "", start: "09:00", end: "10:00", place: "", clientId: "" }); setForm(false);
  };

  return (
    <div className="max-w-6xl">
      <Title sub="Atur tugas dan agenda per tanggal.">Jadwal</Title>
      <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mono mb-4" style={{ maxWidth: 200 }} />

      <div className="grid lg:grid-cols-5 gap-4">
        <div className="lg:col-span-2">
          <Card>
            <h2 className="disp text-xl font-bold mb-3">Tugas</h2>
            <div className="flex gap-2 mb-3">
              <Input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addTask()} placeholder="Tulis tugas, lalu Enter" />
              <Btn onClick={addTask}>Tambah</Btn>
            </div>
            <div className="flex gap-1.5 mb-4 flex-wrap">
              {TAGS.map((t) => (
                <button key={t.id} onClick={() => setTag(t.id)} className="text-xs px-3 py-1 rounded-full font-medium"
                  style={{ background: tag === t.id ? t.color : "transparent", border: `1px solid ${tag === t.id ? t.color : C.line}` }}>{t.label}</button>
              ))}
            </div>
            <div className="flex flex-col gap-2">
              {tasks.length === 0 && <Empty>Belum ada tugas untuk tanggal ini.</Empty>}
              {tasks.map((t) => (
                <div key={t.id} className="row flex items-center gap-3 px-3 py-2.5 rounded-2xl" style={{ background: t.done ? C.bg : tagOf(t.tag).color }}>
                  <button onClick={() => toggle(t.id)} aria-label="Tandai selesai" className="shrink-0 rounded-full flex items-center justify-center"
                    style={{ width: 20, height: 20, border: `2px solid ${C.ink}`, background: t.done ? C.ink : "transparent", color: C.bg, fontSize: 11 }}>{t.done ? "✓" : ""}</button>
                  <span className="text-sm flex-1" style={{ textDecoration: t.done ? "line-through" : "none", color: t.done ? C.soft : C.ink }}>{t.text}</span>
                  <button onClick={() => up({ tasks: d.tasks.filter((x) => x.id !== t.id) })} className="del text-xs opacity-0 transition-opacity" style={{ color: C.soft }}>Hapus</button>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="lg:col-span-3">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="disp text-xl font-bold">Agenda</h2>
              <Btn onClick={() => setForm(!form)}>{form ? "Tutup" : "Tambah agenda"}</Btn>
            </div>
            {form && (
              <div className="p-3 rounded-2xl mb-4 flex flex-col gap-2" style={{ background: C.bg, border: `1px solid ${C.line}` }}>
                <Input value={ev.title} onChange={(e) => setEv({ ...ev, title: e.target.value })} placeholder="Nama agenda" style={{ background: C.card }} />
                <div className="flex gap-2">
                  <Input type="time" value={ev.start} onChange={(e) => setEv({ ...ev, start: e.target.value })} className="mono" style={{ background: C.card }} />
                  <Input type="time" value={ev.end} onChange={(e) => setEv({ ...ev, end: e.target.value })} className="mono" style={{ background: C.card }} />
                </div>
                <Input value={ev.place} onChange={(e) => setEv({ ...ev, place: e.target.value })} placeholder="Lokasi (opsional)" style={{ background: C.card }} />
                <select value={ev.clientId} onChange={(e) => setEv({ ...ev, clientId: e.target.value })} className="text-sm px-3 py-2 rounded-xl" style={{ background: C.card, border: `1px solid ${C.line}` }}>
                  <option value="">Tanpa klien</option>
                  {d.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <Btn onClick={addEv}>Simpan agenda</Btn>
              </div>
            )}

            <div className="relative" style={{ height: 520 }}>
              {[...Array(DAY_END - DAY_START + 1)].map((_, i) => (
                <div key={i} className="absolute left-0 right-0 flex items-center gap-2" style={{ top: `${(i / (DAY_END - DAY_START)) * 100}%` }}>
                  <span className="mono shrink-0" style={{ fontSize: 10, color: C.soft, width: 34 }}>{pad(DAY_START + i)}:00</span>
                  <div className="flex-1 h-px" style={{ background: C.line }} />
                </div>
              ))}
              <div className="absolute" style={{ left: 42, right: 0, top: 0, bottom: 0 }}>
                {events.map((e) => {
                  const top = ((toMin(e.start) - DAY_START * 60) / ((DAY_END - DAY_START) * 60)) * 100;
                  const h = ((toMin(e.end) - toMin(e.start)) / ((DAY_END - DAY_START) * 60)) * 100;
                  if (top < -5 || top > 100) return null;
                  const cl = d.clients.find((c) => String(c.id) === String(e.clientId));
                  return (
                    <div key={e.id} className="row absolute rounded-2xl p-2.5 overflow-hidden"
                      style={{ top: `${top}%`, height: `${Math.max(h, 6)}%`, left: 0, right: 8, background: tagOf(e.tag).color, border: `1px solid ${C.line}` }}>
                      <div className="flex justify-between items-start gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{e.title}</p>
                          <p className="mono truncate" style={{ fontSize: 10, color: C.soft }}>
                            {e.start}–{e.end}{e.place ? ` · ${e.place}` : ""}{cl ? ` · ${cl.name}` : ""}
                          </p>
                        </div>
                        <button onClick={() => up({ events: d.events.filter((x) => x.id !== e.id) })} className="del text-xs opacity-0 transition-opacity shrink-0" style={{ color: C.soft }}>✕</button>
                      </div>
                    </div>
                  );
                })}
                {isToday && nowPct >= 0 && nowPct <= 100 && (
                  <div className="absolute flex items-center" style={{ top: `${nowPct}%`, left: -8, right: 8, pointerEvents: "none" }}>
                    <span className="rounded-full" style={{ width: 8, height: 8, background: C.red }} />
                    <div className="flex-1 h-px" style={{ background: C.red }} />
                    <span className="mono px-1.5 rounded" style={{ fontSize: 9, background: C.red, color: "#fff" }}>{pad(now.getHours())}:{pad(now.getMinutes())}</span>
                  </div>
                )}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

/* ---------------- 3. KLIEN ---------------- */
function Klien({ d, up, now }) {
  const [f, setF] = useState({ name: "", phone: "", company: "", note: "" });
  const [q, setQ] = useState("");
  const add = () => { if (!f.name.trim()) return; up({ clients: [...d.clients, { id: uid(), ...f, name: f.name.trim() }] }); setF({ name: "", phone: "", company: "", note: "" }); };
  const list = d.clients.filter((c) => (c.name + c.company).toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="max-w-6xl">
      <Title sub={`${d.clients.length} klien tersimpan.`}>Klien</Title>
      <div className="grid lg:grid-cols-3 gap-4">
        <Card>
          <h2 className="disp text-lg font-bold mb-3">Tambah klien</h2>
          <div className="flex flex-col gap-2">
            <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Nama" />
            <Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="Nomor telepon" />
            <Input value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} placeholder="Perusahaan" />
            <Input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Catatan" />
            <Btn onClick={add}>Simpan klien</Btn>
          </div>
        </Card>

        <div className="lg:col-span-2 flex flex-col gap-3">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari klien…" style={{ background: C.card }} />
          {list.length === 0 && <Card><Empty>Belum ada klien yang cocok.</Empty></Card>}
          <div className="grid sm:grid-cols-2 gap-3">
            {list.map((c, i) => {
              const bg = [C.pink, C.butter, C.sage, C.lilac][i % 4];
              const jml = d.invoices.filter((v) => String(v.clientId) === String(c.id)).reduce((s, v) => s + Number(v.amount || 0), 0);
              const agenda = d.events.filter((e) => String(e.clientId) === String(c.id) && e.date >= dKey(now)).sort((a, b) => a.date.localeCompare(b.date))[0];
              return (
                <div key={c.id} className="row rounded-3xl p-4" style={{ background: bg, border: `1px solid ${C.line}` }}>
                  <div className="flex justify-between items-start">
                    <div className="min-w-0">
                      <p className="disp text-lg font-bold truncate">{c.name}</p>
                      {c.company && <p className="text-xs" style={{ color: C.soft }}>{c.company}</p>}
                    </div>
                    <button onClick={() => up({ clients: d.clients.filter((x) => x.id !== c.id) })} className="del text-xs opacity-0 transition-opacity" style={{ color: C.soft }}>Hapus</button>
                  </div>
                  {c.phone && <p className="mono text-xs mt-2">{c.phone}</p>}
                  {c.note && <p className="text-xs mt-1" style={{ color: C.soft }}>{c.note}</p>}
                  <div className="flex gap-3 mt-3 pt-3" style={{ borderTop: `1px solid rgba(0,0,0,.1)` }}>
                    <span className="text-xs">Nilai: <b>{rupiah(jml)}</b></span>
                    {agenda && <span className="text-xs" style={{ color: C.soft }}>Agenda: {agenda.date} {agenda.start}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- 4. KEUANGAN ---------------- */
function Keuangan({ d, up, now }) {
  const [f, setF] = useState({ clientId: "", label: "", amount: "", due: dKey(now) });
  const add = () => {
    if (!f.label.trim() || !f.amount) return;
    up({ invoices: [...d.invoices, { id: uid(), ...f, label: f.label.trim(), amount: Number(f.amount), status: "unpaid" }] });
    setF({ clientId: "", label: "", amount: "", due: dKey(now) });
  };
  const toggle = (id) => up({ invoices: d.invoices.map((i) => (i.id === id ? { ...i, status: i.status === "paid" ? "unpaid" : "paid" } : i)) });

  const lunas = d.invoices.filter((i) => i.status === "paid").reduce((s, i) => s + Number(i.amount), 0);
  const belum = d.invoices.filter((i) => i.status !== "paid").reduce((s, i) => s + Number(i.amount), 0);
  const total = lunas + belum;
  const pct = total ? lunas / total : 0;
  const R = 52, KEL = 2 * Math.PI * R;

  return (
    <div className="max-w-6xl">
      <Title sub="Catat tagihan dan pantau pemasukan.">Keuangan</Title>

      <div className="grid lg:grid-cols-3 gap-4 mb-4">
        <Card className="flex items-center gap-5">
          <svg width="130" height="130" viewBox="0 0 130 130" style={{ transform: "rotate(-90deg)" }}>
            <circle cx="65" cy="65" r={R} fill="none" stroke={C.pink} strokeWidth="20" />
            <circle cx="65" cy="65" r={R} fill="none" stroke={C.sage} strokeWidth="20" strokeLinecap="round"
              strokeDasharray={`${KEL * pct} ${KEL}`} style={{ transition: "stroke-dasharray .5s" }} />
          </svg>
          <div>
            <p className="text-xs" style={{ color: C.soft }}>Total tercatat</p>
            <p className="disp text-2xl font-bold">{rupiah(total)}</p>
            <p className="text-xs mt-2">{Math.round(pct * 100)}% sudah dibayar</p>
          </div>
        </Card>
        <Card bg={C.sage}>
          <p className="text-xs font-medium">Sudah dibayar</p>
          <p className="disp text-3xl font-bold mt-2">{rupiah(lunas)}</p>
        </Card>
        <Card bg={C.pink}>
          <p className="text-xs font-medium">Belum dibayar</p>
          <p className="disp text-3xl font-bold mt-2">{rupiah(belum)}</p>
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Card>
          <h2 className="disp text-lg font-bold mb-3">Tagihan baru</h2>
          <div className="flex flex-col gap-2">
            <Input value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} placeholder="Keterangan" />
            <Input type="number" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} placeholder="Jumlah (angka saja)" className="mono" />
            <select value={f.clientId} onChange={(e) => setF({ ...f, clientId: e.target.value })} className="text-sm px-3 py-2 rounded-xl" style={{ background: C.bg, border: `1px solid ${C.line}` }}>
              <option value="">Tanpa klien</option>
              {d.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <Input type="date" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} className="mono" />
            <Btn onClick={add}>Simpan tagihan</Btn>
          </div>
        </Card>

        <div className="lg:col-span-2">
          <Card>
            <h2 className="disp text-lg font-bold mb-3">Daftar tagihan</h2>
            {d.invoices.length === 0 && <Empty>Belum ada tagihan tercatat.</Empty>}
            <div className="flex flex-col gap-2">
              {[...d.invoices].sort((a, b) => a.due.localeCompare(b.due)).map((i) => {
                const cl = d.clients.find((c) => String(c.id) === String(i.clientId));
                const telat = i.status !== "paid" && i.due < dKey(now);
                return (
                  <div key={i.id} className="row flex items-center gap-3 px-3 py-3 rounded-2xl" style={{ background: C.bg, border: `1px solid ${C.line}` }}>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold truncate">{i.label}</p>
                      <p className="mono" style={{ fontSize: 10, color: telat ? C.red : C.soft }}>
                        {cl ? cl.name + " · " : ""}jatuh tempo {i.due}{telat ? " · terlambat" : ""}
                      </p>
                    </div>
                    <span className="mono text-sm shrink-0">{rupiah(i.amount)}</span>
                    <button onClick={() => toggle(i.id)} className="text-xs px-3 py-1 rounded-full font-semibold shrink-0"
                      style={{ background: i.status === "paid" ? C.sage : C.butter }}>
                      {i.status === "paid" ? "Lunas" : "Tandai lunas"}
                    </button>
                    <button onClick={() => up({ invoices: d.invoices.filter((x) => x.id !== i.id) })} className="del text-xs opacity-0 transition-opacity shrink-0" style={{ color: C.soft }}>✕</button>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

/* ---------------- 5. TARGET ---------------- */
function Target({ d, up }) {
  const [f, setF] = useState({ title: "", target: "", unit: "", period: "Mingguan" });
  const add = () => {
    if (!f.title.trim() || !f.target) return;
    up({ goals: [...d.goals, { id: uid(), ...f, title: f.title.trim(), target: Number(f.target), current: 0 }] });
    setF({ title: "", target: "", unit: "", period: "Mingguan" });
  };
  const step = (id, n) => up({ goals: d.goals.map((g) => (g.id === id ? { ...g, current: Math.max(0, g.current + n) } : g)) });

  return (
    <div className="max-w-6xl">
      <Title sub="Target mingguan dan bulanan beserta progresnya.">Target</Title>
      <div className="grid lg:grid-cols-3 gap-4">
        <Card>
          <h2 className="disp text-lg font-bold mb-3">Target baru</h2>
          <div className="flex flex-col gap-2">
            <Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Nama target" />
            <div className="flex gap-2">
              <Input type="number" value={f.target} onChange={(e) => setF({ ...f, target: e.target.value })} placeholder="Jumlah" className="mono" />
              <Input value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })} placeholder="Satuan" />
            </div>
            <select value={f.period} onChange={(e) => setF({ ...f, period: e.target.value })} className="text-sm px-3 py-2 rounded-xl" style={{ background: C.bg, border: `1px solid ${C.line}` }}>
              <option>Mingguan</option><option>Bulanan</option><option>Tahunan</option>
            </select>
            <Btn onClick={add}>Simpan target</Btn>
          </div>
        </Card>

        <div className="lg:col-span-2 grid sm:grid-cols-2 gap-3">
          {d.goals.length === 0 && <Card className="sm:col-span-2"><Empty>Belum ada target. Buat yang pertama.</Empty></Card>}
          {d.goals.map((g, i) => {
            const bg = [C.butter, C.lilac, C.sky, C.sage][i % 4];
            const p = Math.min(100, Math.round((g.current / g.target) * 100));
            return (
              <div key={g.id} className="row rounded-3xl p-4" style={{ background: bg, border: `1px solid ${C.line}` }}>
                <div className="flex justify-between items-start">
                  <div className="min-w-0">
                    <p className="mono text-xs uppercase" style={{ color: C.soft }}>{g.period}</p>
                    <p className="disp text-lg font-bold truncate">{g.title}</p>
                  </div>
                  <button onClick={() => up({ goals: d.goals.filter((x) => x.id !== g.id) })} className="del text-xs opacity-0 transition-opacity" style={{ color: C.soft }}>Hapus</button>
                </div>
                <p className="disp text-3xl font-bold mt-2">{g.current}<span className="text-lg" style={{ color: C.soft }}>/{g.target} {g.unit}</span></p>
                <div className="h-2 rounded-full mt-3 overflow-hidden" style={{ background: "rgba(0,0,0,.12)" }}>
                  <div className="h-full rounded-full" style={{ width: `${p}%`, background: C.ink, transition: "width .4s" }} />
                </div>
                <div className="flex gap-2 mt-3">
                  <button onClick={() => step(g.id, -1)} className="flex-1 py-1.5 rounded-xl text-sm font-semibold" style={{ background: "rgba(0,0,0,.08)" }}>−1</button>
                  <button onClick={() => step(g.id, 1)} className="flex-1 py-1.5 rounded-xl text-sm font-semibold" style={{ background: C.ink, color: C.bg }}>+1</button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ---------------- 6. PENGINGAT ---------------- */
function Pengingat({ d, up, now, setToast }) {
  const [text, setText] = useState("");
  const [at, setAt] = useState("");
  const [izin, setIzin] = useState(typeof Notification !== "undefined" ? Notification.permission : "unsupported");

  const minta = async () => {
    if (typeof Notification === "undefined") { setToast("Browser ini tidak mendukung notifikasi."); return; }
    const p = await Notification.requestPermission();
    setIzin(p);
    setToast(p === "granted" ? "Notifikasi aktif." : "Notifikasi ditolak. Pengingat tetap muncul di dalam aplikasi.");
  };
  const add = () => {
    if (!text.trim() || !at) return;
    up({ reminders: [...d.reminders, { id: uid(), text: text.trim(), at, fired: new Date(at) <= now }] });
    setText(""); setAt("");
  };

  const aktif = d.reminders.filter((r) => !r.fired).sort((a, b) => a.at.localeCompare(b.at));
  const lewat = d.reminders.filter((r) => r.fired);

  return (
    <div className="max-w-4xl">
      <Title sub="Aplikasi harus terbuka agar pengingat berbunyi.">Pengingat</Title>

      {izin !== "granted" && (
        <Card bg={C.butter} className="mb-4">
          <p className="text-sm font-semibold">Aktifkan notifikasi browser</p>
          <p className="text-xs mt-1 mb-3" style={{ color: C.soft }}>Tanpa ini, pengingat hanya muncul sebagai pesan di dalam aplikasi.</p>
          <Btn onClick={minta}>Izinkan notifikasi</Btn>
        </Card>
      )}

      <Card className="mb-4">
        <h2 className="disp text-lg font-bold mb-3">Pengingat baru</h2>
        <div className="flex flex-col sm:flex-row gap-2">
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ingatkan aku untuk…" />
          <Input type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} className="mono" style={{ maxWidth: 220 }} />
          <Btn onClick={add}>Simpan</Btn>
        </div>
      </Card>

      <Card>
        <h2 className="disp text-lg font-bold mb-3">Menunggu</h2>
        {aktif.length === 0 && <Empty>Tidak ada pengingat aktif.</Empty>}
        <div className="flex flex-col gap-2">
          {aktif.map((r) => (
            <div key={r.id} className="row flex items-center gap-3 px-3 py-3 rounded-2xl" style={{ background: C.lilac }}>
              <span className="text-sm flex-1">{r.text}</span>
              <span className="mono text-xs" style={{ color: C.soft }}>{r.at.replace("T", " ")}</span>
              <button onClick={() => up({ reminders: d.reminders.filter((x) => x.id !== r.id) })} className="del text-xs opacity-0 transition-opacity" style={{ color: C.soft }}>✕</button>
            </div>
          ))}
        </div>

        {lewat.length > 0 && (
          <>
            <h3 className="mono text-xs uppercase tracking-widest mt-6 mb-2" style={{ color: C.soft }}>Sudah lewat</h3>
            <div className="flex flex-col gap-2">
              {lewat.map((r) => (
                <div key={r.id} className="row flex items-center gap-3 px-3 py-2.5 rounded-2xl" style={{ background: C.bg }}>
                  <span className="text-sm flex-1" style={{ color: C.soft }}>{r.text}</span>
                  <button onClick={() => up({ reminders: d.reminders.filter((x) => x.id !== r.id) })} className="del text-xs opacity-0 transition-opacity" style={{ color: C.soft }}>✕</button>
                </div>
              ))}
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
