import { useState, useRef, useEffect, useCallback } from "react";
import {
  Search, Plus, Trash2, CheckCircle, ArrowLeft, X, Camera,
  LogOut, BookOpen, Settings, Sun, Moon, Monitor, Flag, UserX,
  Star, MoreVertical, MessageCircle, ShieldCheck, Phone, Pencil, Users,
} from "lucide-react";
import { ImageWithFallback } from "@/app/components/figma/ImageWithFallback";
import tucanImg from "@/imports/WhatsApp_Image_2026-06-17_at_8.52.55_PM.jpeg";

// ─── Types ────────────────────────────────────────────────────────────────────

type Screen =
  | "welcome" | "login" | "register" | "forgotPassword"
  | "userApp" | "adminPanel"
  | "settings" | "privacy";

type ThemeMode = "light" | "dark" | "system";
type UserTab = "feed" | "messages";
type AdminTab = "publish" | "articles" | "users" | "reports";

interface User {
  name: string;
  lastName: string;
  matricula: string;
  phone: string;
  password: string;
  role: "student" | "teacher";
}

interface Rating {
  fromMatricula: string;
  toMatricula: string;
  stars: number;
}

interface Report {
  id: string;
  articleId: string;
  articleTitle: string;
  reason: string;
  fromMatricula: string;
  fromName: string;
  timestamp: number;
}

interface Article {
  id: string;
  title: string;
  description: string;
  category: string;
  condition: string;
  photo: string | null;
  exchanged: boolean;
  exchangedAt: number | null;
  createdAt: number;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const ADMIN_MATRICULA = "ADMIN001";
const ADMIN_PASSWORD  = "tucambia2026";
const ADMIN_WHATSAPP  = "529983485741";
const ADMIN_WHATSAPP2 = "529981185799";

const CATEGORIES = ["Todos", "Cuadernos", "Plumas y lápices", "Calculadoras", "Libros", "Arte", "Mochilas", "Electrónicos", "Otros"];
const CONDITIONS  = ["Nuevo", "Como nuevo", "Buen estado", "Regular", "Para partes"];

const REPORT_REASONS = [
  "Artículo falso o engañoso",
  "Contenido inapropiado",

  "Publicación duplicada",
  "Otro motivo",
];

// ─── Theme hook ───────────────────────────────────────────────────────────────

function useTheme() {
  const [mode, setMode] = useState<ThemeMode>(
    () => (localStorage.getItem("tc-theme") as ThemeMode) || "system"
  );
  useEffect(() => {
    const root = document.documentElement;
    const apply = (dark: boolean) => root.classList.toggle("dark", dark);
    if (mode === "light") { apply(false); }
    else if (mode === "dark") { apply(true); }
    else {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      apply(mq.matches);
      const h = (e: MediaQueryListEvent) => apply(e.matches);
      mq.addEventListener("change", h);
      return () => mq.removeEventListener("change", h);
    }
    localStorage.setItem("tc-theme", mode);
  }, [mode]);
  return { mode, setMode };
}

// ─── Shared ───────────────────────────────────────────────────────────────────

function TucanCircle({ size = 96 }: { size?: number }) {
  return (
    <div className="rounded-full overflow-hidden shrink-0" style={{ width: size, height: size }}>
      <ImageWithFallback src={tucanImg} alt="Tucán TuCambia" className="w-full h-full object-cover" />
    </div>
  );
}

function Input({ label, type = "text", value, onChange, placeholder, maxLength }: {
  label: string; type?: string; value: string; onChange: (v: string) => void;
  placeholder?: string; maxLength?: number;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-semibold text-foreground" style={{ fontFamily: "Nunito, sans-serif" }}>{label}</label>
      <input
        type={type} value={value} onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder} maxLength={maxLength}
        className="w-full px-4 py-3 rounded-xl border-2 border-border bg-card text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary transition-colors"
        style={{ fontFamily: "Nunito, sans-serif", fontSize: 15 }}
      />
    </div>
  );
}

function StarRating({ value, onChange, readonly = false, size = 20 }: {
  value: number; onChange?: (v: number) => void; readonly?: boolean; size?: number;
}) {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <button key={s} type="button" disabled={readonly}
          onClick={() => onChange?.(s)}
          onMouseEnter={() => !readonly && setHovered(s)}
          onMouseLeave={() => !readonly && setHovered(0)}
          className={`transition-transform ${!readonly ? "hover:scale-110 cursor-pointer" : "cursor-default"}`}
        >
          <Star size={size} className={`transition-colors ${(hovered || value) >= s ? "text-[#ff8f00] fill-[#ff8f00]" : "text-muted-foreground"}`} />
        </button>
      ))}
    </div>
  );
}

// ─── Rating modal ─────────────────────────────────────────────────────────────

function RatingModal({ ownerName, ownerMatricula, currentMatricula, ratings, onClose, onRate }: {
  ownerName: string; ownerMatricula: string; currentMatricula: string;
  ratings: Rating[]; onClose: () => void; onRate: (s: number) => void;
}) {
  const existing = ratings.find((r) => r.fromMatricula === currentMatricula && r.toMatricula === ownerMatricula);
  const [selected, setSelected] = useState(existing?.stars ?? 0);
  const [done, setDone] = useState(false);
  const avg = ratings.filter((r) => r.toMatricula === ownerMatricula);
  const avgScore = avg.length ? avg.reduce((s, r) => s + r.stars, 0) / avg.length : 0;
  const labels = ["", "Mala experiencia", "Regular", "Bien", "Muy bien", "¡Excelente!"];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 px-4 pb-6 sm:pb-0" onClick={onClose}>
      <div className="bg-card rounded-3xl shadow-2xl p-6 w-full max-w-sm flex flex-col gap-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-foreground text-lg" style={{ fontFamily: "Nunito, sans-serif" }}>Calificar publicación</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X size={20} /></button>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">{ownerName[0]}</div>
          <div>
            <p className="font-bold text-foreground" style={{ fontFamily: "Nunito, sans-serif" }}>{ownerName}</p>
            {avg.length > 0 && (
              <div className="flex items-center gap-1.5">
                <StarRating value={Math.round(avgScore)} readonly size={13} />
                <span className="text-xs text-muted-foreground" style={{ fontFamily: "Nunito, sans-serif" }}>{avgScore.toFixed(1)} · {avg.length} reseñas</span>
              </div>
            )}
          </div>
        </div>
        {done ? (
          <div className="flex flex-col items-center gap-3 py-4">
            <CheckCircle size={40} className="text-green-500" />
            <p className="font-bold text-green-600 text-center" style={{ fontFamily: "Nunito, sans-serif" }}>¡Calificación enviada!</p>
          </div>
        ) : (
          <>
            <div className="flex flex-col items-center gap-3 py-2">
              <p className="text-muted-foreground text-sm" style={{ fontFamily: "Nunito, sans-serif" }}>{existing ? "Actualiza tu calificación" : "¿Cómo calificas esta publicación?"}</p>
              <StarRating value={selected} onChange={setSelected} size={36} />
              <p className="text-sm font-semibold text-foreground h-5" style={{ fontFamily: "Nunito, sans-serif" }}>{labels[selected]}</p>
            </div>
            <button onClick={() => { if (!selected) return; onRate(selected); setDone(true); }} disabled={!selected}
              className="w-full py-3 rounded-2xl bg-[#ff8f00] text-white font-bold shadow hover:bg-[#f57c00] active:scale-95 transition-all disabled:opacity-40"
              style={{ fontFamily: "Nunito, sans-serif" }}>
              Enviar calificación
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Report modal ─────────────────────────────────────────────────────────────

function ReportModal({ articleTitle, onClose, onSubmit }: {
  articleTitle: string; onClose: () => void; onSubmit: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [done, setDone] = useState(false);
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 px-4 pb-6 sm:pb-0" onClick={onClose}>
      <div className="bg-card rounded-3xl shadow-2xl p-6 w-full max-w-sm flex flex-col gap-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-foreground text-lg" style={{ fontFamily: "Nunito, sans-serif" }}>Reportar publicación</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X size={20} /></button>
        </div>
        <p className="text-muted-foreground text-sm italic" style={{ fontFamily: "Nunito, sans-serif" }}>"{articleTitle}"</p>
        {done ? (
          <div className="flex flex-col items-center gap-3 py-4">
            <CheckCircle size={40} className="text-green-500" />
            <p className="font-bold text-green-600 text-center" style={{ fontFamily: "Nunito, sans-serif" }}>Reporte enviado. Lo revisaremos pronto.</p>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              {REPORT_REASONS.map((r) => (
                <button key={r} onClick={() => setReason(r)}
                  className={`w-full text-left px-4 py-3 rounded-xl border-2 text-sm font-semibold transition-all ${reason === r ? "border-red-400 bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300" : "border-border text-foreground hover:border-red-200"}`}
                  style={{ fontFamily: "Nunito, sans-serif" }}>{r}</button>
              ))}
            </div>
            <button onClick={() => { if (!reason) return; onSubmit(reason); setDone(true); setTimeout(onClose, 2000); }} disabled={!reason}
              className="w-full py-3 rounded-2xl bg-red-500 text-white font-bold shadow hover:bg-red-600 active:scale-95 transition-all disabled:opacity-40"
              style={{ fontFamily: "Nunito, sans-serif" }}>
              Enviar reporte
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Article card (user view) ─────────────────────────────────────────────────

function ArticleCard({ article, currentMatricula, ratings, blockedUsers, onReport, onBlock, onRate }: {
  article: Article; currentMatricula: string; ratings: Rating[]; blockedUsers: string[];
  onReport: () => void; onBlock: () => void; onRate: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const adminRatings = ratings.filter((r) => r.toMatricula === ADMIN_MATRICULA);
  const avgScore = adminRatings.length ? adminRatings.reduce((s, r) => s + r.stars, 0) / adminRatings.length : 0;

  function contactWhatsApp(number: string) {
    const msg = encodeURIComponent(`Hola! Vi el artículo "${article.title}" en TuCambia y me interesa intercambiarlo.`);
    window.open(`https://wa.me/${number}?text=${msg}`, "_blank");
  }

  return (
    <div className={`bg-card rounded-2xl shadow-md overflow-hidden border border-border transition-all hover:shadow-lg ${article.exchanged ? "opacity-60" : ""}`}>
      <div className="w-full h-44 bg-secondary flex items-center justify-center overflow-hidden">
        {article.photo
          ? <img src={article.photo} alt={article.title} className="w-full h-full object-cover" />
          : <div className="flex flex-col items-center gap-2 text-muted-foreground"><Camera size={40} /><span className="text-xs" style={{ fontFamily: "Nunito, sans-serif" }}>Sin foto</span></div>
        }
      </div>
      <div className="p-4 flex flex-col gap-2">
        <div className="flex gap-2 flex-wrap">
          <span className="px-2.5 py-0.5 rounded-full bg-secondary text-primary text-xs font-bold" style={{ fontFamily: "Nunito, sans-serif" }}>{article.category}</span>
          <span className="px-2.5 py-0.5 rounded-full bg-[#fff8e1] text-[#f57c00] text-xs font-bold dark:bg-[#f57c00]/20 dark:text-[#ffb74d]" style={{ fontFamily: "Nunito, sans-serif" }}>{article.condition}</span>
          {article.exchanged && <span className="px-2.5 py-0.5 rounded-full bg-green-100 text-green-700 text-xs font-bold dark:bg-green-900/40 dark:text-green-300" style={{ fontFamily: "Nunito, sans-serif" }}>Intercambiado</span>}
        </div>

        <h3 className="font-bold text-foreground text-base leading-tight" style={{ fontFamily: "Nunito, sans-serif" }}>{article.title}</h3>
        <p className="text-muted-foreground text-sm leading-snug" style={{ fontFamily: "Nunito, sans-serif" }}>{article.description}</p>

        {/* Admin badge */}
        <div className="flex items-center justify-between mt-1">
          <div className="flex items-center gap-1.5">
            <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
              <ShieldCheck size={13} />
            </div>
            <div>
              <span className="text-xs text-foreground font-bold" style={{ fontFamily: "Nunito, sans-serif" }}>Admin TuCambia</span>
              {adminRatings.length > 0 && (
                <div className="flex items-center gap-1">
                  <StarRating value={Math.round(avgScore)} readonly size={11} />
                  <span className="text-[10px] text-muted-foreground" style={{ fontFamily: "Nunito, sans-serif" }}>{avgScore.toFixed(1)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Context menu */}
          <div className="relative">
            <button onClick={() => setMenuOpen((v) => !v)} className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted transition-colors">
              <MoreVertical size={16} />
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 top-8 z-40 bg-card border border-border rounded-2xl shadow-xl overflow-hidden min-w-[190px]">
                  <button onClick={() => { setMenuOpen(false); onReport(); }} className="w-full flex items-center gap-2.5 px-4 py-3 text-sm font-semibold text-foreground hover:bg-muted transition-colors" style={{ fontFamily: "Nunito, sans-serif" }}>
                    <Flag size={15} className="text-red-500" /> Reportar publicación
                  </button>
                  <button onClick={() => { setMenuOpen(false); onBlock(); }} className="w-full flex items-center gap-2.5 px-4 py-3 text-sm font-semibold text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors border-t border-border" style={{ fontFamily: "Nunito, sans-serif" }}>
                    <UserX size={15} /> {blockedUsers.includes(ADMIN_MATRICULA) ? "Desbloquear" : "Bloquear"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {!article.exchanged && (
          <div className="mt-2 flex gap-2">
            <button onClick={() => contactWhatsApp(ADMIN_WHATSAPP)}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-green-500 text-white text-xs font-bold hover:bg-green-600 active:scale-95 transition-all"
              style={{ fontFamily: "Nunito, sans-serif" }}>
              <Phone size={13} /> 998 348 5741
            </button>
            <button onClick={() => contactWhatsApp(ADMIN_WHATSAPP2)}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-green-500 text-white text-xs font-bold hover:bg-green-600 active:scale-95 transition-all"
              style={{ fontFamily: "Nunito, sans-serif" }}>
              <Phone size={13} /> 998 118 5799
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── User: Feed ───────────────────────────────────────────────────────────────

function UserFeedScreen({ articles, currentMatricula, ratings, blockedUsers, onReport, onBlock, onRate }: {
  articles: Article[]; currentMatricula: string; ratings: Rating[]; blockedUsers: string[];
  onReport: (id: string) => void; onBlock: () => void; onRate: () => void;
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Todos");

  const filtered = articles.filter((a) => {
    const matchCat = category === "Todos" || a.category === category;
    const matchSearch = a.title.toLowerCase().includes(search.toLowerCase()) || a.description.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="relative">
        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar artículos..."
          className="w-full pl-10 pr-4 py-3 rounded-xl border-2 border-border bg-card text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary transition-colors"
          style={{ fontFamily: "Nunito, sans-serif", fontSize: 15 }} />
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        {CATEGORIES.map((cat) => (
          <button key={cat} onClick={() => setCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full text-sm font-bold whitespace-nowrap transition-all ${category === cat ? "bg-primary text-primary-foreground shadow" : "bg-card text-muted-foreground border-2 border-border hover:border-primary"}`}
            style={{ fontFamily: "Nunito, sans-serif" }}>{cat}</button>
        ))}
      </div>
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-muted-foreground">
          <BookOpen size={48} />
          <p className="font-semibold" style={{ fontFamily: "Nunito, sans-serif" }}>No hay artículos que coincidan</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((a) => (
            <ArticleCard key={a.id} article={a} currentMatricula={currentMatricula}
              ratings={ratings} blockedUsers={blockedUsers}
              onReport={() => onReport(a.id)} onBlock={onBlock} onRate={onRate} />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── User: Messages (WhatsApp to admin) ───────────────────────────────────────

function UserMessagesScreen() {
  function openWhatsApp(prefill: string, number: string = ADMIN_WHATSAPP) {
    const msg = encodeURIComponent(prefill);
    window.open(`https://wa.me/${number}?text=${msg}`, "_blank");
  }

  const quickMessages = [
    "Hola, tengo una consulta sobre un artículo publicado.",

    "Hola, quiero reportar un problema en la plataforma.",
    "Hola, necesito ayuda con mi cuenta.",
  ];

  return (
    <div className="flex flex-col gap-5">
      <h2 className="font-bold text-foreground text-xl" style={{ fontFamily: "Nunito, sans-serif" }}>Mensajes</h2>

      {/* Admin card */}
      <div className="bg-card border-2 border-primary/20 rounded-3xl p-5 flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center shadow-lg">
            <ShieldCheck size={28} className="text-primary-foreground" />
          </div>
          <div>
            <p className="font-bold text-foreground text-base" style={{ fontFamily: "Nunito, sans-serif" }}>Administrador TuCambia</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <div className="w-2 h-2 rounded-full bg-green-400" />
              <span className="text-xs text-green-600 font-semibold dark:text-green-400" style={{ fontFamily: "Nunito, sans-serif" }}>En línea</span>
            </div>
          </div>
        </div>

        <p className="text-sm text-muted-foreground" style={{ fontFamily: "Nunito, sans-serif" }}>
          Contáctanos directamente vía WhatsApp. Respondemos a la brevedad.
        </p>

        <div className="flex flex-col gap-3">
          {[
            { number: ADMIN_WHATSAPP, name: "Sebastián Marfil Guzmán", label: "998 348 5741" },
            { number: ADMIN_WHATSAPP2, name: "Astrid Abigail Buenfil Avila", label: "998 118 5799" },
          ].map(({ number, name, label }) => (
            <div key={number} className="flex flex-col gap-1">
              <p className="text-xs font-bold text-foreground pl-1" style={{ fontFamily: "Nunito, sans-serif" }}>{name}</p>
              <button
                onClick={() => openWhatsApp("Hola! Tengo una consulta sobre TuCambia.", number)}
                className="w-full flex items-center justify-center gap-2.5 py-3 rounded-2xl bg-green-500 text-white font-bold text-sm shadow hover:bg-green-600 active:scale-95 transition-all"
                style={{ fontFamily: "Nunito, sans-serif" }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                  <path d="M12 0C5.373 0 0 5.373 0 12c0 2.123.554 4.118 1.528 5.847L.057 23.943l6.265-1.445A11.942 11.942 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.88 0-3.648-.51-5.166-1.399l-.371-.22-3.719.858.883-3.614-.242-.384A10 10 0 012 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z"/>
                </svg>
                WhatsApp · {label}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Quick messages */}
      <div>
        <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3" style={{ fontFamily: "Nunito, sans-serif" }}>
          Mensajes rápidos
        </p>
        <div className="flex flex-col gap-2">
          {quickMessages.map((msg) => (
            <div key={msg} className="bg-card border-2 border-border rounded-xl overflow-hidden hover:border-green-400 transition-all">
              <p className="px-4 pt-3 pb-2 text-sm font-semibold text-foreground" style={{ fontFamily: "Nunito, sans-serif" }}>{msg}</p>
              <div className="flex border-t border-border">
                <button onClick={() => openWhatsApp(msg, ADMIN_WHATSAPP)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-bold text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors"
                  style={{ fontFamily: "Nunito, sans-serif" }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.123.554 4.118 1.528 5.847L.057 23.943l6.265-1.445A11.942 11.942 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.88 0-3.648-.51-5.166-1.399l-.371-.22-3.719.858.883-3.614-.242-.384A10 10 0 012 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z"/></svg>
                  Sebastián · 998 348 5741
                </button>
                <div className="w-px bg-border" />
                <button onClick={() => openWhatsApp(msg, ADMIN_WHATSAPP2)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-bold text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors"
                  style={{ fontFamily: "Nunito, sans-serif" }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.123.554 4.118 1.528 5.847L.057 23.943l6.265-1.445A11.942 11.942 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.88 0-3.648-.51-5.166-1.399l-.371-.22-3.719.858.883-3.614-.242-.384A10 10 0 012 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z"/></svg>
                  Astrid · 998 118 5799
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-secondary/50 rounded-2xl p-4 border border-border">
        <p className="text-xs text-muted-foreground text-center" style={{ fontFamily: "Nunito, sans-serif" }}>
          🔒 Solo puedes contactar al administrador. Los usuarios no pueden intercambiarse mensajes entre sí.
        </p>
      </div>
    </div>
  );
}

// ─── Admin: Publish ───────────────────────────────────────────────────────────

function AdminPublishScreen({ onPublish }: { onPublish: (a: Article) => void }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(CATEGORIES[1]);
  const [condition, setCondition] = useState(CONDITIONS[0]);
  const [photos, setPhotos] = useState<string[]>([]);
  const [success, setSuccess] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    const remaining = 3 - photos.length;
    const toRead = files.slice(0, remaining);
    toRead.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => setPhotos((p) => [...p, reader.result as string].slice(0, 3));
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  }

  function handlePublish() {
    if (!title || !description) return;
    onPublish({ id: Date.now().toString(), title, description, category, condition, photo: photos[0] ?? null, exchanged: false, exchangedAt: null, createdAt: Date.now() });
    setTitle(""); setDescription(""); setCategory(CATEGORIES[1]); setCondition(CONDITIONS[0]); setPhotos([]);
    setSuccess(true); setTimeout(() => setSuccess(false), 2500);
  }

  return (
    <div className="flex flex-col gap-5">
      <h2 className="font-bold text-foreground text-xl" style={{ fontFamily: "Nunito, sans-serif" }}>Nueva publicación</h2>
      {success && (
        <div className="flex items-center gap-3 bg-green-50 border-2 border-green-200 rounded-2xl px-4 py-3 dark:bg-green-900/30 dark:border-green-700">
          <CheckCircle className="text-green-500" size={22} />
          <span className="font-bold text-green-700 dark:text-green-300" style={{ fontFamily: "Nunito, sans-serif" }}>¡Artículo publicado exitosamente!</span>
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label className="text-sm font-semibold text-foreground" style={{ fontFamily: "Nunito, sans-serif" }}>Fotos del artículo</label>
          <span className="text-xs text-muted-foreground" style={{ fontFamily: "Nunito, sans-serif" }}>{photos.length}/3</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {photos.map((src, i) => (
            <div key={i} className="relative aspect-square rounded-xl overflow-hidden border-2 border-border">
              <img src={src} alt={`foto ${i + 1}`} className="w-full h-full object-cover" />
              <button
                onClick={() => setPhotos((p) => p.filter((_, idx) => idx !== i))}
                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-red-500 transition-colors">
                <X size={11} />
              </button>
            </div>
          ))}
          {photos.length < 3 && (
            <div
              className="aspect-square rounded-xl border-2 border-dashed border-border bg-secondary flex flex-col items-center justify-center gap-1 cursor-pointer hover:border-primary transition-colors"
              onClick={() => fileRef.current?.click()}>
              <Camera size={22} className="text-muted-foreground" />
              <span className="text-[10px] text-muted-foreground font-semibold" style={{ fontFamily: "Nunito, sans-serif" }}>Agregar</span>
            </div>
          )}
        </div>
        <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={handlePhoto} />
        {photos.length === 0 && (
          <p className="text-xs text-muted-foreground" style={{ fontFamily: "Nunito, sans-serif" }}>Puedes subir hasta 3 fotos.</p>
        )}
      </div>
      <Input label="Nombre del artículo" value={title} onChange={setTitle} placeholder="Ej. Calculadora científica TI-84" />
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-semibold text-foreground" style={{ fontFamily: "Nunito, sans-serif" }}>Descripción</label>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe el artículo y condiciones de intercambio..." rows={3}
          className="w-full px-4 py-3 rounded-xl border-2 border-border bg-card text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary transition-colors resize-none"
          style={{ fontFamily: "Nunito, sans-serif", fontSize: 15 }} />
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-semibold text-foreground" style={{ fontFamily: "Nunito, sans-serif" }}>Categoría</label>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.slice(1).map((cat) => (
            <button key={cat} onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-sm font-bold transition-all ${category === cat ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground border-2 border-border hover:border-primary"}`}
              style={{ fontFamily: "Nunito, sans-serif" }}>{cat}</button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-semibold text-foreground" style={{ fontFamily: "Nunito, sans-serif" }}>Estado del artículo</label>
        <div className="flex flex-wrap gap-2">
          {CONDITIONS.map((cond) => (
            <button key={cond} onClick={() => setCondition(cond)}
              className={`px-3 py-1.5 rounded-full text-sm font-bold transition-all ${condition === cond ? "bg-[#ff8f00] text-white" : "bg-card text-muted-foreground border-2 border-border hover:border-[#ff8f00]"}`}
              style={{ fontFamily: "Nunito, sans-serif" }}>{cond}</button>
          ))}
        </div>
      </div>
      <button onClick={handlePublish} disabled={!title || !description}
        className="w-full py-4 rounded-2xl bg-[#ff8f00] text-white font-bold text-base shadow hover:bg-[#f57c00] active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        style={{ fontFamily: "Nunito, sans-serif" }}>
        Publicar artículo
      </button>
    </div>
  );
}

// ─── Admin: Manage articles ───────────────────────────────────────────────────

// ─── Edit article modal ───────────────────────────────────────────────────────

function EditArticleModal({ article, onClose, onSave }: {
  article: Article; onClose: () => void; onSave: (updated: Article) => void;
}) {
  const [title, setTitle] = useState(article.title);
  const [description, setDescription] = useState(article.description);
  const [category, setCategory] = useState(article.category);
  const [condition, setCondition] = useState(article.condition);
  const [photo, setPhoto] = useState<string | null>(article.photo);
  const fileRef = useRef<HTMLInputElement>(null);

  function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhoto(reader.result as string);
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  function handleSave() {
    if (!title.trim() || !description.trim()) return;
    onSave({ ...article, title: title.trim(), description: description.trim(), category, condition, photo });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 px-4 pb-0 sm:pb-0" onClick={onClose}>
      <div
        className="bg-card rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-lg flex flex-col max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-border sticky top-0 bg-card rounded-t-3xl z-10">
          <h3 className="font-bold text-foreground text-lg" style={{ fontFamily: "Nunito, sans-serif" }}>Editar publicación</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors"><X size={22} /></button>
        </div>

        <div className="flex flex-col gap-4 px-6 py-5">
          {/* Photo */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-foreground" style={{ fontFamily: "Nunito, sans-serif" }}>Foto</label>
            <div
              className="w-full h-40 rounded-2xl border-2 border-dashed border-border bg-secondary flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-primary transition-colors overflow-hidden"
              onClick={() => fileRef.current?.click()}
            >
              {photo
                ? <img src={photo} alt="preview" className="w-full h-full object-cover" />
                : <><Camera size={30} className="text-muted-foreground" /><span className="text-xs text-muted-foreground font-semibold" style={{ fontFamily: "Nunito, sans-serif" }}>Toca para cambiar foto</span></>
              }
            </div>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
            {photo && (
              <button onClick={() => setPhoto(null)} className="self-start text-xs text-red-400 hover:text-red-600 font-semibold flex items-center gap-1" style={{ fontFamily: "Nunito, sans-serif" }}>
                <X size={12} /> Quitar foto
              </button>
            )}
          </div>

          <Input label="Nombre del artículo" value={title} onChange={setTitle} placeholder="Nombre del artículo" />

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-foreground" style={{ fontFamily: "Nunito, sans-serif" }}>Descripción</label>
            <textarea
              value={description} onChange={(e) => setDescription(e.target.value)}
              placeholder="Descripción del artículo..." rows={3}
              className="w-full px-4 py-3 rounded-xl border-2 border-border bg-card text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary transition-colors resize-none"
              style={{ fontFamily: "Nunito, sans-serif", fontSize: 15 }}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-foreground" style={{ fontFamily: "Nunito, sans-serif" }}>Categoría</label>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.slice(1).map((cat) => (
                <button key={cat} onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 rounded-full text-sm font-bold transition-all ${category === cat ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground border-2 border-border hover:border-primary"}`}
                  style={{ fontFamily: "Nunito, sans-serif" }}>{cat}</button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-foreground" style={{ fontFamily: "Nunito, sans-serif" }}>Estado</label>
            <div className="flex flex-wrap gap-2">
              {CONDITIONS.map((cond) => (
                <button key={cond} onClick={() => setCondition(cond)}
                  className={`px-3 py-1.5 rounded-full text-sm font-bold transition-all ${condition === cond ? "bg-[#ff8f00] text-white" : "bg-card text-muted-foreground border-2 border-border hover:border-[#ff8f00]"}`}
                  style={{ fontFamily: "Nunito, sans-serif" }}>{cond}</button>
              ))}
            </div>
          </div>

          <button onClick={handleSave} disabled={!title.trim() || !description.trim()}
            className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-bold shadow hover:opacity-90 active:scale-95 transition-all disabled:opacity-40 mt-1"
            style={{ fontFamily: "Nunito, sans-serif" }}>
            Guardar cambios
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Admin: Articles ──────────────────────────────────────────────────────────

function AdminArticlesScreen({ articles, onMarkExchanged, onDelete, onEdit }: {
  articles: Article[]; onMarkExchanged: (id: string) => void;
  onDelete: (id: string) => void; onEdit: (updated: Article) => void;
}) {
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-foreground text-xl" style={{ fontFamily: "Nunito, sans-serif" }}>Mis publicaciones</h2>
        <span className="text-sm text-muted-foreground font-semibold bg-muted px-3 py-1 rounded-full" style={{ fontFamily: "Nunito, sans-serif" }}>{articles.length} artículos</span>
      </div>

      {articles.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-muted-foreground">
          <BookOpen size={48} />
          <p className="font-semibold" style={{ fontFamily: "Nunito, sans-serif" }}>Aún no has publicado nada</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {articles.map((a) => (
            <div key={a.id} className={`bg-card rounded-2xl border border-border p-4 flex gap-3 ${a.exchanged ? "opacity-60" : ""}`}>
              {a.photo
                ? <img src={a.photo} alt={a.title} className="w-20 h-20 rounded-xl object-cover shrink-0" />
                : <div className="w-20 h-20 rounded-xl bg-secondary flex items-center justify-center shrink-0"><Camera size={24} className="text-muted-foreground" /></div>
              }
              <div className="flex-1 min-w-0 flex flex-col gap-1">
                <h3 className="font-bold text-foreground text-sm truncate" style={{ fontFamily: "Nunito, sans-serif" }}>{a.title}</h3>
                <div className="flex gap-1.5 flex-wrap">
                  <span className="px-2 py-0.5 rounded-full bg-secondary text-primary text-[11px] font-bold" style={{ fontFamily: "Nunito, sans-serif" }}>{a.category}</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#fff8e1] text-[#f57c00] text-[11px] font-bold dark:bg-[#f57c00]/20 dark:text-[#ffb74d]" style={{ fontFamily: "Nunito, sans-serif" }}>{a.condition}</span>
                  {a.exchanged && <span className="px-2 py-0.5 rounded-full bg-green-100 text-green-700 text-[11px] font-bold" style={{ fontFamily: "Nunito, sans-serif" }}>Intercambiado</span>}
                </div>
                <p className="text-muted-foreground text-xs line-clamp-2" style={{ fontFamily: "Nunito, sans-serif" }}>{a.description}</p>
                <div className="flex gap-2 mt-1 flex-wrap">
                  <button onClick={() => setEditingArticle(a)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg border-2 border-primary/30 text-primary text-xs font-bold hover:bg-primary/10 active:scale-95 transition-all"
                    style={{ fontFamily: "Nunito, sans-serif" }}>
                    <Pencil size={12} /> Editar
                  </button>
                  {!a.exchanged && (
                    <button onClick={() => onMarkExchanged(a.id)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-500 text-white text-xs font-bold hover:bg-green-600 active:scale-95 transition-all"
                      style={{ fontFamily: "Nunito, sans-serif" }}>
                      <CheckCircle size={12} /> Intercambiado
                    </button>
                  )}
                  <button onClick={() => onDelete(a.id)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg border-2 border-red-200 text-red-500 text-xs font-bold hover:bg-red-50 active:scale-95 transition-all"
                    style={{ fontFamily: "Nunito, sans-serif" }}>
                    <Trash2 size={12} /> Eliminar
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {editingArticle && (
        <EditArticleModal
          article={editingArticle}
          onClose={() => setEditingArticle(null)}
          onSave={(updated) => { onEdit(updated); setEditingArticle(null); }}
        />
      )}
    </div>
  );
}

// ─── Admin: Reports list ──────────────────────────────────────────────────────

function AdminReportsScreen({ reports, articles, onDismiss }: {
  reports: Report[]; articles: Article[]; onDismiss: (id: string) => void;
}) {
  const reasonColor = (r: string) => {
    if (r.includes("falso")) return "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300";
    if (r.includes("inapropiado")) return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300";
    if (r.includes("duplicada")) return "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300";
    return "bg-muted text-muted-foreground";
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-foreground text-xl" style={{ fontFamily: "Nunito, sans-serif" }}>Reportes</h2>
        <span className="text-sm text-muted-foreground font-semibold bg-muted px-3 py-1 rounded-full" style={{ fontFamily: "Nunito, sans-serif" }}>
          {reports.length} {reports.length === 1 ? "reporte" : "reportes"}
        </span>
      </div>

      {reports.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-muted-foreground">
          <Flag size={48} />
          <p className="font-semibold" style={{ fontFamily: "Nunito, sans-serif" }}>Sin reportes por el momento</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {[...reports].sort((a, b) => b.timestamp - a.timestamp).map((rep) => {
            const article = articles.find((a) => a.id === rep.articleId);
            return (
              <div key={rep.id} className="bg-card rounded-2xl border border-border p-4 flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-foreground text-sm truncate" style={{ fontFamily: "Nunito, sans-serif" }}>
                      {rep.articleTitle}
                    </p>
                    <p className="text-xs text-muted-foreground" style={{ fontFamily: "Nunito, sans-serif" }}>
                      Reportado por <span className="font-semibold text-foreground">{rep.fromName}</span> · {new Date(rep.timestamp).toLocaleDateString("es-MX", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                  <button onClick={() => onDismiss(rep.id)}
                    className="shrink-0 text-xs font-bold text-muted-foreground border border-border rounded-lg px-2.5 py-1 hover:bg-muted transition-colors"
                    style={{ fontFamily: "Nunito, sans-serif" }}>
                    Descartar
                  </button>
                </div>
                <span className={`self-start px-2.5 py-0.5 rounded-full text-xs font-bold ${reasonColor(rep.reason)}`} style={{ fontFamily: "Nunito, sans-serif" }}>
                  {rep.reason}
                </span>
                {!article && (
                  <p className="text-xs text-muted-foreground italic" style={{ fontFamily: "Nunito, sans-serif" }}>Publicación ya eliminada</p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Admin: Users list ────────────────────────────────────────────────────────

function AdminUsersScreen({ users, onDeleteUser }: {
  users: User[]; onDeleteUser: (matricula: string) => void;
}) {
  const [confirmTarget, setConfirmTarget] = useState<User | null>(null);

  const roleLabel = (r: User["role"]) => r === "student" ? "Estudiante" : "Docente";
  const roleStyle = (r: User["role"]) =>
    r === "student"
      ? "bg-secondary text-primary"
      : "bg-[#fff8e1] text-[#f57c00] dark:bg-[#f57c00]/20 dark:text-[#ffb74d]";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-foreground text-xl" style={{ fontFamily: "Nunito, sans-serif" }}>Usuarios registrados</h2>
        <span className="text-sm text-muted-foreground font-semibold bg-muted px-3 py-1 rounded-full" style={{ fontFamily: "Nunito, sans-serif" }}>
          {users.length} {users.length === 1 ? "usuario" : "usuarios"}
        </span>
      </div>

      {users.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-muted-foreground">
          <Users size={48} />
          <p className="font-semibold" style={{ fontFamily: "Nunito, sans-serif" }}>Aún no hay usuarios registrados</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {users.map((u) => (
            <div key={u.matricula} className="bg-card rounded-2xl border border-border p-4 flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-base shrink-0" style={{ fontFamily: "Nunito, sans-serif" }}>
                {u.name[0]}{u.lastName[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-foreground text-sm truncate" style={{ fontFamily: "Nunito, sans-serif" }}>{u.name} {u.lastName}</p>
                <p className="text-xs text-muted-foreground" style={{ fontFamily: "Nunito, sans-serif" }}>Matrícula: {u.matricula}</p>
                <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${roleStyle(u.role)}`} style={{ fontFamily: "Nunito, sans-serif" }}>
                  {roleLabel(u.role)}
                </span>
              </div>
              <button
                onClick={() => setConfirmTarget(u)}
                className="shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-lg border-2 border-red-200 text-red-500 text-xs font-bold hover:bg-red-50 dark:hover:bg-red-900/20 active:scale-95 transition-all"
                style={{ fontFamily: "Nunito, sans-serif" }}
              >
                <Trash2 size={12} /> Eliminar
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Confirm delete modal */}
      {confirmTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4" onClick={() => setConfirmTarget(null)}>
          <div className="bg-card rounded-3xl shadow-2xl p-6 w-full max-w-sm flex flex-col gap-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/40 flex items-center justify-center shrink-0">
                <Trash2 size={22} className="text-red-500" />
              </div>
              <div>
                <h3 className="font-bold text-foreground" style={{ fontFamily: "Nunito, sans-serif" }}>¿Eliminar cuenta?</h3>
                <p className="text-xs text-muted-foreground" style={{ fontFamily: "Nunito, sans-serif" }}>Esta acción es permanente e irreversible.</p>
              </div>
            </div>
            <div className="bg-muted rounded-xl px-4 py-3">
              <p className="font-bold text-foreground text-sm" style={{ fontFamily: "Nunito, sans-serif" }}>{confirmTarget.name} {confirmTarget.lastName}</p>
              <p className="text-xs text-muted-foreground" style={{ fontFamily: "Nunito, sans-serif" }}>
                Matrícula: {confirmTarget.matricula} · {roleLabel(confirmTarget.role)}
              </p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setConfirmTarget(null)}
                className="flex-1 py-3 rounded-2xl border-2 border-border text-foreground font-bold text-sm hover:bg-muted active:scale-95 transition-all"
                style={{ fontFamily: "Nunito, sans-serif" }}>
                Cancelar
              </button>
              <button onClick={() => { onDeleteUser(confirmTarget.matricula); setConfirmTarget(null); }}
                className="flex-1 py-3 rounded-2xl bg-red-500 text-white font-bold text-sm hover:bg-red-600 active:scale-95 transition-all"
                style={{ fontFamily: "Nunito, sans-serif" }}>
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Settings ─────────────────────────────────────────────────────────────────

function DeleteAccountModal({ currentUser, onClose, onConfirm }: {
  currentUser: User; onClose: () => void; onConfirm: () => void;
}) {
  type Step = "verify" | "code" | "done";
  const [step, setStep] = useState<Step>("verify");
  const [password, setPassword] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [generatedCode] = useState(() => Math.floor(100000 + Math.random() * 900000).toString());
  const [error, setError] = useState("");

  function handleVerify() {
    if (password !== currentUser.password) {
      setError("Contraseña incorrecta."); return;
    }
    setError(""); setStep("code");
  }

  function handleVerifyCode() {
    if (codeInput.trim() !== generatedCode) {
      setError("Código incorrecto."); return;
    }
    setError(""); setStep("done");
    setTimeout(onConfirm, 1500);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 px-4 pb-6 sm:pb-0" onClick={onClose}>
      <div className="bg-card rounded-3xl shadow-2xl p-6 w-full max-w-sm flex flex-col gap-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-red-600 text-lg" style={{ fontFamily: "Nunito, sans-serif" }}>Eliminar cuenta</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X size={20} /></button>
        </div>

        {step === "verify" && (
          <>
            <p className="text-sm text-muted-foreground" style={{ fontFamily: "Nunito, sans-serif" }}>
              Esta acción es <span className="font-bold text-red-500">permanente e irreversible</span>. Ingresa tu contraseña para continuar.
            </p>
            <Input label="Contraseña" type="password" value={password} onChange={(v) => { setPassword(v); setError(""); }} placeholder="••••••••" />
            {error && <p className="text-red-500 text-sm" style={{ fontFamily: "Nunito, sans-serif" }}>{error}</p>}
            <button onClick={handleVerify} disabled={!password}
              className="w-full py-3 rounded-2xl bg-red-500 text-white font-bold hover:bg-red-600 active:scale-95 transition-all disabled:opacity-40"
              style={{ fontFamily: "Nunito, sans-serif" }}>
              Continuar
            </button>
          </>
        )}

        {step === "code" && (
          <>
            <p className="text-sm text-muted-foreground" style={{ fontFamily: "Nunito, sans-serif" }}>
              Ingresa el código de verificación enviado a tu número de teléfono.
            </p>
            <div className="bg-[#fff8e1] dark:bg-[#f57c00]/20 border-2 border-[#ffcc02]/60 rounded-2xl px-4 py-3 flex flex-col gap-1">
              <p className="text-xs font-bold text-[#b45309] dark:text-[#fbbf24]" style={{ fontFamily: "Nunito, sans-serif" }}>⚠️ Modo demostración — Código:</p>
              <p className="text-2xl font-bold tracking-[0.3em] text-[#b45309] dark:text-[#fbbf24] text-center" style={{ fontFamily: "Nunito, sans-serif" }}>{generatedCode}</p>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-foreground" style={{ fontFamily: "Nunito, sans-serif" }}>Código de 6 dígitos</label>
              <input type="text" inputMode="numeric" maxLength={6} value={codeInput}
                onChange={(e) => { setCodeInput(e.target.value.replace(/\D/g, "").slice(0, 6)); setError(""); }}
                placeholder="000000" autoFocus
                className="w-full px-4 py-3 rounded-xl border-2 border-border bg-card text-foreground text-center text-xl font-bold tracking-[0.4em] placeholder-muted-foreground focus:outline-none focus:border-red-400 transition-colors"
                style={{ fontFamily: "Nunito, sans-serif" }} />
            </div>
            {error && <p className="text-red-500 text-sm" style={{ fontFamily: "Nunito, sans-serif" }}>{error}</p>}
            <button onClick={handleVerifyCode} disabled={codeInput.length < 6}
              className="w-full py-3 rounded-2xl bg-red-500 text-white font-bold hover:bg-red-600 active:scale-95 transition-all disabled:opacity-40"
              style={{ fontFamily: "Nunito, sans-serif" }}>
              Eliminar mi cuenta
            </button>
          </>
        )}

        {step === "done" && (
          <div className="flex flex-col items-center gap-3 py-4">
            <CheckCircle size={40} className="text-green-500" />
            <p className="font-bold text-foreground text-center" style={{ fontFamily: "Nunito, sans-serif" }}>Cuenta eliminada correctamente.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function SettingsScreen({ mode, setMode, onBack, onPrivacy, currentUser, onDeleteAccount }: {
  mode: ThemeMode; setMode: (m: ThemeMode) => void; onBack: () => void; onPrivacy: () => void;
  currentUser: User | null; onDeleteAccount: () => void;
}) {
  const [showDelete, setShowDelete] = useState(false);
  const options: { value: ThemeMode; label: string; icon: React.ReactNode; desc: string }[] = [
    { value: "light", label: "Modo claro", icon: <Sun size={22} />, desc: "Siempre fondo claro" },
    { value: "dark", label: "Modo oscuro", icon: <Moon size={22} />, desc: "Siempre fondo oscuro" },
    { value: "system", label: "Predeterminado del sistema", icon: <Monitor size={22} />, desc: "Sigue la preferencia de tu dispositivo" },
  ];
  return (
    <div className="min-h-screen bg-background flex flex-col px-6 py-10">
      <button onClick={onBack} className="flex items-center gap-2 text-primary mb-8 font-semibold" style={{ fontFamily: "Nunito, sans-serif" }}>
        <ArrowLeft size={20} /> Volver
      </button>
      <div className="flex items-center gap-3 mb-8">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center"><Settings size={24} className="text-primary" /></div>
        <h1 className="font-bold text-foreground text-2xl" style={{ fontFamily: "Nunito, sans-serif" }}>Configuración</h1>
      </div>
      <div className="bg-card rounded-3xl shadow-xl p-5 flex flex-col gap-3 max-w-sm mx-auto w-full mb-4">
        <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1" style={{ fontFamily: "Nunito, sans-serif" }}>Apariencia</p>
        {options.map((opt) => (
          <button key={opt.value} onClick={() => setMode(opt.value)}
            className={`flex items-center gap-4 px-4 py-4 rounded-2xl border-2 transition-all text-left ${mode === opt.value ? "border-primary bg-primary/10" : "border-border hover:border-primary/40 bg-background"}`}>
            <div className={mode === opt.value ? "text-primary" : "text-muted-foreground"}>{opt.icon}</div>
            <div className="flex-1">
              <p className={`font-bold text-sm ${mode === opt.value ? "text-primary" : "text-foreground"}`} style={{ fontFamily: "Nunito, sans-serif" }}>{opt.label}</p>
              <p className="text-xs text-muted-foreground" style={{ fontFamily: "Nunito, sans-serif" }}>{opt.desc}</p>
            </div>
            {mode === opt.value && <CheckCircle size={18} className="text-primary shrink-0" />}
          </button>
        ))}
      </div>
      <div className="max-w-sm mx-auto w-full flex flex-col gap-3">
        <button onClick={onPrivacy} className="w-full flex items-center gap-3 bg-card border border-border rounded-2xl px-5 py-4 hover:border-primary transition-all text-left">
          <ShieldCheck size={20} className="text-primary" />
          <span className="font-bold text-foreground text-sm" style={{ fontFamily: "Nunito, sans-serif" }}>Políticas de privacidad</span>
        </button>
        {currentUser && (
          <button onClick={() => setShowDelete(true)} className="w-full flex items-center gap-3 bg-card border border-red-200 dark:border-red-900 rounded-2xl px-5 py-4 hover:border-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all text-left">
            <UserX size={20} className="text-red-500" />
            <div>
              <span className="font-bold text-red-500 text-sm block" style={{ fontFamily: "Nunito, sans-serif" }}>Eliminar cuenta</span>
              <span className="text-xs text-muted-foreground" style={{ fontFamily: "Nunito, sans-serif" }}>Esta acción es permanente</span>
            </div>
          </button>
        )}
      </div>
      {showDelete && currentUser && (
        <DeleteAccountModal
          currentUser={currentUser}
          onClose={() => setShowDelete(false)}
          onConfirm={() => { setShowDelete(false); onDeleteAccount(); }}
        />
      )}
    </div>
  );
}

// ─── Privacy policy ───────────────────────────────────────────────────────────

function PrivacyScreen({ onBack }: { onBack: () => void }) {
  return (
    <div className="min-h-screen bg-background flex flex-col px-6 py-10">
      <button onClick={onBack} className="flex items-center gap-2 text-primary mb-8 font-semibold" style={{ fontFamily: "Nunito, sans-serif" }}>
        <ArrowLeft size={20} /> Volver
      </button>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center"><ShieldCheck size={24} className="text-primary" /></div>
        <h1 className="font-bold text-foreground text-2xl" style={{ fontFamily: "Nunito, sans-serif" }}>Políticas de privacidad</h1>
      </div>
      <div className="bg-card rounded-3xl shadow-xl p-6 flex flex-col gap-5 max-w-lg mx-auto w-full">
        <div className="flex items-center gap-3 pb-4 border-b border-border">
          <TucanCircle size={40} />
          <span style={{ fontFamily: "'Alfa Slab One', serif", fontSize: 20, color: "var(--primary)" }}>TuCambia</span>
        </div>
        {[
          "En TuCambia, respetamos la privacidad de nuestros usuarios. La información proporcionada, como nombre y número de teléfono, será utilizada únicamente para facilitar el intercambio o donativo de materiales escolares dentro de las instalaciones del Instituto Tecnológico de Cancún.",
          "No compartimos, vendemos ni comercializamos datos personales de nuestros usuarios.",
          "TuCambia es un proyecto educativo y social sin fines de lucro, cuyo objetivo es fomentar la reutilización de útiles escolares y apoyar a la comunidad estudiantil.",
          "Al utilizar nuestra plataforma, aceptas los términos de esta Política de Privacidad.",
        ].map((p, i) => (
          <p key={i} className="text-foreground leading-relaxed" style={{ fontFamily: "Nunito, sans-serif", fontSize: 15 }}>{p}</p>
        ))}
        <div className="pt-4 border-t border-border">
          <p className="text-xs text-muted-foreground text-center" style={{ fontFamily: "Nunito, sans-serif" }}>TuCambia · Instituto Tecnológico de Cancún · 2026</p>
        </div>
      </div>
    </div>
  );
}

// ─── Welcome ──────────────────────────────────────────────────────────────────

function WelcomeScreen({ onLogin, onRegister, onPrivacy }: {
  onLogin: () => void; onRegister: () => void; onPrivacy: () => void;
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-6 py-10">
      <style>{`@keyframes tucanFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-12px)}}`}</style>
      <div className="rounded-full overflow-hidden mb-8" style={{ width: 200, height: 200, animation: "tucanFloat 3s ease-in-out infinite", boxShadow: "0 12px 48px rgba(21,101,192,0.28)" }}>
        <ImageWithFallback src={tucanImg} alt="Tucán TuCambia" className="w-full h-full object-cover" />
      </div>
      <h1 className="text-center text-primary mb-2" style={{ fontFamily: "'Alfa Slab One', serif", fontSize: 48, lineHeight: 1.1 }}>TuCambia</h1>
      <p className="text-muted-foreground text-center mb-12" style={{ fontFamily: "Nunito, sans-serif", fontSize: 16, fontWeight: 500 }}>Intercambia. Reutiliza. Ayuda.</p>
      <div className="w-full max-w-xs flex flex-col gap-4">
        <button onClick={onLogin} className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-bold text-lg shadow-lg hover:opacity-90 active:scale-95 transition-all" style={{ fontFamily: "Nunito, sans-serif" }}>
          Iniciar sesión
        </button>
        <button onClick={onRegister} className="w-full py-4 rounded-2xl bg-card text-primary font-bold text-lg border-2 border-primary shadow hover:bg-secondary active:scale-95 transition-all" style={{ fontFamily: "Nunito, sans-serif" }}>
          Registrarse
        </button>
      </div>
      <button onClick={onPrivacy} className="mt-10 text-sm text-muted-foreground hover:text-primary transition-colors flex items-center gap-1.5" style={{ fontFamily: "Nunito, sans-serif" }}>
        <ShieldCheck size={14} /> Políticas de privacidad
      </button>
    </div>
  );
}

// ─── Login ────────────────────────────────────────────────────────────────────

function LoginScreen({ users, onBack, onUserLogin, onAdminLogin, onForgotPassword }: {
  users: User[]; onBack: () => void;
  onUserLogin: (u: User) => void; onAdminLogin: () => void; onForgotPassword: () => void;
}) {
  const [matricula, setMatricula] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function handleLogin() {
    if (matricula === ADMIN_MATRICULA && password === ADMIN_PASSWORD) { onAdminLogin(); return; }
    const found = users.find((u) => u.matricula === matricula && u.password === password);
    if (!found) { setError("Matrícula o contraseña incorrectos."); return; }
    setError(""); onUserLogin(found);
  }

  return (
    <div className="min-h-screen flex flex-col bg-background px-6 py-10">
      <button onClick={onBack} className="flex items-center gap-2 text-primary mb-8 font-semibold" style={{ fontFamily: "Nunito, sans-serif" }}>
        <ArrowLeft size={20} /> Volver
      </button>
      <div className="flex flex-col items-center mb-8"><TucanCircle size={96} />
        <h1 className="text-primary text-center mt-4" style={{ fontFamily: "'Alfa Slab One', serif", fontSize: 32 }}>TuCambia</h1>
      </div>
      <div className="bg-card rounded-3xl shadow-xl p-6 flex flex-col gap-5 max-w-sm mx-auto w-full">
        <h2 className="font-bold text-foreground text-xl" style={{ fontFamily: "Nunito, sans-serif" }}>Iniciar sesión</h2>
        <Input label="Matrícula" value={matricula} onChange={setMatricula} placeholder="Ej. 22530000" />
        <Input label="Contraseña" type="password" value={password} onChange={setPassword} placeholder="••••••••" />
        {error && <p className="text-red-500 text-sm" style={{ fontFamily: "Nunito, sans-serif" }}>{error}</p>}
        <button onClick={handleLogin} className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-bold shadow hover:opacity-90 active:scale-95 transition-all" style={{ fontFamily: "Nunito, sans-serif", fontSize: 16, fontWeight: 500 }}>
          Ingresar
        </button>
        <p onClick={onForgotPassword} className="text-center text-muted-foreground hover:text-primary cursor-pointer transition-colors" style={{ fontFamily: "Nunito, sans-serif", fontSize: 16, fontWeight: 500 }}>
          ¿Olvidaste tu contraseña?
        </p>
      </div>
    </div>
  );
}

// ─── Register ─────────────────────────────────────────────────────────────────

function RegisterScreen({ onBack, onSuccess, users }: {
  onBack: () => void; onSuccess: (u: User) => void; users: User[];
}) {
  const [name, setName] = useState(""); const [lastName, setLastName] = useState("");
  const [matricula, setMatricula] = useState(""); const [phone, setPhone] = useState("");
  const [password, setPassword] = useState(""); const [role, setRole] = useState<"student" | "teacher">("student");
  const [error, setError] = useState("");
  const maxLen = role === "student" ? 8 : 4;

  function handleRegister() {
    if (!name || !lastName || !matricula || !phone || !password) {
      setError("Por favor completa todos los campos."); return;
    }
    if (matricula.length !== maxLen) {
      setError(`La matrícula debe tener ${maxLen} dígitos numéricos.`); return;
    }
    if (/\D/.test(matricula)) {
      setError("La matrícula solo puede contener números."); return;
    }
    if (matricula === ADMIN_MATRICULA) {
      setError("Matrícula no disponible."); return;
    }
    // ── Seguridad: evitar duplicados ──
    if (users.some((u) => u.matricula === matricula)) {
      setError("Ya existe una cuenta con esa matrícula."); return;
    }
    if (users.some((u) => u.phone.replace(/\D/g, "") === phone.replace(/\D/g, ""))) {
      setError("Ya existe una cuenta registrada con ese número de teléfono."); return;
    }
    setError(""); onSuccess({ name, lastName, matricula, phone, password, role });
  }

  return (
    <div className="min-h-screen flex flex-col bg-background px-6 py-10">
      <button onClick={onBack} className="flex items-center gap-2 text-primary mb-6 font-semibold" style={{ fontFamily: "Nunito, sans-serif" }}>
        <ArrowLeft size={20} /> Volver
      </button>
      <div className="flex flex-col items-center mb-6"><TucanCircle size={80} />
        <h1 className="text-primary text-center mt-3" style={{ fontFamily: "'Alfa Slab One', serif", fontSize: 28 }}>TuCambia</h1>
      </div>
      <div className="bg-card rounded-3xl shadow-xl p-6 flex flex-col gap-4 max-w-sm mx-auto w-full">
        <h2 className="font-bold text-foreground text-xl" style={{ fontFamily: "Nunito, sans-serif" }}>Crear cuenta</h2>
        <Input label="Nombre(s)" value={name} onChange={setName} placeholder="Tu nombre" />
        <Input label="Apellidos" value={lastName} onChange={setLastName} placeholder="Tus apellidos" />
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-semibold text-foreground" style={{ fontFamily: "Nunito, sans-serif" }}>Tipo de matrícula</label>
          <div className="flex rounded-xl overflow-hidden border-2 border-border">
            {(["student", "teacher"] as const).map((r) => (
              <button key={r} onClick={() => { setRole(r); setMatricula(""); }}
                className={`flex-1 py-2.5 text-sm font-bold transition-colors ${role === r ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-secondary"}`}
                style={{ fontFamily: "Nunito, sans-serif" }}>
                {r === "student" ? "Estudiante (8)" : "Docente (4)"}
              </button>
            ))}
          </div>
        </div>
        <Input label={`Matrícula (${maxLen} dígitos)`} value={matricula} onChange={(v) => setMatricula(v.replace(/\D/g, "").slice(0, maxLen))} placeholder={role === "student" ? "Ej. 22530000" : "Ej. 2123"} maxLength={maxLen} />
        <Input label="Número de teléfono" type="tel" value={phone} onChange={setPhone} placeholder="55 1234 5678" maxLength={15} />
        <Input label="Contraseña" type="password" value={password} onChange={setPassword} placeholder="••••••••" />
        {error && <p className="text-red-500 text-sm" style={{ fontFamily: "Nunito, sans-serif" }}>{error}</p>}
        <button onClick={handleRegister} className="w-full py-4 rounded-2xl bg-[#ff8f00] text-white font-bold shadow hover:bg-[#f57c00] active:scale-95 transition-all" style={{ fontFamily: "Nunito, sans-serif" }}>
          Crear cuenta
        </button>
      </div>
    </div>
  );
}

// ─── Forgot password (3-step: phone → code → new password) ───────────────────

function ForgotPasswordScreen({ users, onBack, onSuccess }: {
  users: User[]; onBack: () => void; onSuccess: (u: User[]) => void;
}) {
  type Step = "verify" | "newPassword" | "done";
  const [step, setStep] = useState<Step>("verify");
  const [matricula, setMatricula] = useState("");
  const [phone, setPhone] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [matchedMatricula, setMatchedMatricula] = useState("");

  function normalize(p: string) { return p.replace(/\D/g, ""); }

  function handleVerify() {
    if (!matricula.trim()) { setError("Ingresa tu matrícula."); return; }
    if (normalize(phone).length < 8) { setError("Ingresa un número de teléfono válido."); return; }

    const found = users.find((u) => {
      const phoneMatch = normalize(u.phone) === normalize(phone) ||
                         normalize(u.phone).endsWith(normalize(phone)) ||
                         normalize(phone).endsWith(normalize(u.phone));
      return u.matricula === matricula.trim() && phoneMatch;
    });

    if (!found) {
      setError("La matrícula y el número de teléfono no coinciden con ninguna cuenta registrada.");
      return;
    }
    setMatchedMatricula(found.matricula);
    setError("");
    setStep("newPassword");
  }

  function handleReset() {
    if (!newPassword || newPassword.length < 6) { setError("Mínimo 6 caracteres."); return; }
    if (newPassword !== confirmPassword) { setError("Las contraseñas no coinciden."); return; }
    setError("");
    onSuccess(users.map((u) => u.matricula === matchedMatricula ? { ...u, password: newPassword } : u));
    setStep("done");
  }

  const stepIndex = { verify: 1, newPassword: 2, done: 2 }[step];

  return (
    <div className="min-h-screen flex flex-col bg-background px-6 py-10">
      <button onClick={onBack} className="flex items-center gap-2 text-primary mb-8 font-semibold" style={{ fontFamily: "Nunito, sans-serif" }}>
        <ArrowLeft size={20} /> Volver
      </button>
      <div className="flex flex-col items-center mb-6">
        <TucanCircle size={88} />
        <h1 className="text-primary text-center mt-3" style={{ fontFamily: "'Alfa Slab One', serif", fontSize: 30 }}>TuCambia</h1>
      </div>

      <div className="bg-card rounded-3xl shadow-xl p-6 flex flex-col gap-5 max-w-sm mx-auto w-full">
        {/* Step bar */}
        {step !== "done" && (
          <div className="flex items-center gap-1 mb-1">
            {[1, 2].map((s) => (
              <div key={s} className="flex items-center gap-1 flex-1">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-all ${stepIndex >= s ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
                  style={{ fontFamily: "Nunito, sans-serif" }}>
                  {stepIndex > s ? <CheckCircle size={13} /> : s}
                </div>
                {s < 2 && <div className={`flex-1 h-0.5 rounded-full ${stepIndex > s ? "bg-primary" : "bg-muted"}`} />}
              </div>
            ))}
          </div>
        )}

        {/* Step 1 — Verify identity */}
        {step === "verify" && (
          <>
            <div>
              <h2 className="font-bold text-foreground text-xl mb-1" style={{ fontFamily: "Nunito, sans-serif" }}>Recuperar contraseña</h2>
              <p className="text-muted-foreground text-sm" style={{ fontFamily: "Nunito, sans-serif" }}>
                Ingresa la matrícula y el número de teléfono con los que te registraste.
              </p>
            </div>
            <Input label="Matrícula" value={matricula} onChange={(v) => { setMatricula(v); setError(""); }} placeholder="Ej. A0123456" />
            <Input label="Número de teléfono" type="tel" value={phone} onChange={(v) => { setPhone(v); setError(""); }} placeholder="Ej. 5512345678" maxLength={15} />
            {error && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl px-4 py-3">
                <p className="text-red-600 dark:text-red-400 text-sm" style={{ fontFamily: "Nunito, sans-serif" }}>{error}</p>
              </div>
            )}
            <button onClick={handleVerify} disabled={!matricula.trim() || normalize(phone).length < 8}
              className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-bold shadow hover:opacity-90 active:scale-95 transition-all disabled:opacity-40"
              style={{ fontFamily: "Nunito, sans-serif", fontSize: 16 }}>
              Verificar identidad
            </button>
          </>
        )}

        {/* Step 2 — New password */}
        {step === "newPassword" && (
          <>
            <div>
              <h2 className="font-bold text-foreground text-xl mb-1" style={{ fontFamily: "Nunito, sans-serif" }}>Nueva contraseña</h2>
              <p className="text-muted-foreground text-sm" style={{ fontFamily: "Nunito, sans-serif" }}>Identidad verificada. Elige una nueva contraseña.</p>
            </div>
            <div className="flex items-center gap-2 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-700 rounded-xl px-3 py-3">
              <CheckCircle size={16} className="text-green-500 shrink-0" />
              <span className="text-xs font-semibold text-green-700 dark:text-green-300" style={{ fontFamily: "Nunito, sans-serif" }}>Identidad verificada correctamente</span>
            </div>
            <Input label="Nueva contraseña" type="password" value={newPassword} onChange={(v) => { setNewPassword(v); setError(""); }} placeholder="Mínimo 6 caracteres" />
            <Input label="Confirmar contraseña" type="password" value={confirmPassword} onChange={(v) => { setConfirmPassword(v); setError(""); }} placeholder="Repite tu contraseña" />
            {error && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl px-4 py-3">
                <p className="text-red-600 dark:text-red-400 text-sm" style={{ fontFamily: "Nunito, sans-serif" }}>{error}</p>
              </div>
            )}
            <button onClick={handleReset} disabled={!newPassword || !confirmPassword}
              className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-bold shadow hover:opacity-90 active:scale-95 transition-all disabled:opacity-40"
              style={{ fontFamily: "Nunito, sans-serif", fontSize: 16 }}>
              Guardar nueva contraseña
            </button>
          </>
        )}

        {/* Done */}
        {step === "done" && (
          <div className="flex flex-col items-center gap-4 py-4">
            <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/40 flex items-center justify-center">
              <CheckCircle size={36} className="text-green-500" />
            </div>
            <p className="font-bold text-green-700 dark:text-green-300 text-center" style={{ fontFamily: "Nunito, sans-serif" }}>¡Contraseña actualizada exitosamente!</p>
            <button onClick={onBack} className="w-full py-3 rounded-2xl bg-primary text-primary-foreground font-bold shadow hover:opacity-90 active:scale-95 transition-all" style={{ fontFamily: "Nunito, sans-serif" }}>
              Ir a iniciar sesión
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Sample articles ──────────────────────────────────────────────────────────

// ─── Persistence helpers ──────────────────────────────────────────────────────

function lsRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch { return fallback; }
}

function lsWrite<T>(key: string, value: T): void {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

/**
 * Like useState but writes to localStorage synchronously inside setState,
 * so the write is never skipped — even if the component unmounts mid-cycle.
 */
function usePersisted<T>(key: string, initial: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [value, setValueRaw] = useState<T>(() => lsRead(key, initial));

  const setValue: React.Dispatch<React.SetStateAction<T>> = useCallback(
    (action) => {
      setValueRaw((prev) => {
        const next = typeof action === "function"
          ? (action as (p: T) => T)(prev)
          : action;
        lsWrite(key, next);
        return next;
      });
    },
    [key]
  );

  return [value, setValue];
}

const SEED_KEY = "tc-seeded-v1";

const SAMPLE_ARTICLES: Article[] = [
  { id: "s1", title: "Calculadora Casio FX-991", description: "En perfecto estado. Disponible para intercambio.", category: "Calculadoras", condition: "Como nuevo", photo: null, exchanged: false, exchangedAt: null, createdAt: Date.now() - 3600000 },
  { id: "s2", title: "Juego de plumas Pilot G2", description: "Pack de 10 plumas negras. Cambio por cuadernos.", category: "Plumas y lápices", condition: "Buen estado", photo: null, exchanged: false, exchangedAt: null, createdAt: Date.now() - 7200000 },
  { id: "s3", title: "Mochila Jansport 25L", description: "Azul marino, un año de uso. Busco intercambio.", category: "Mochilas", condition: "Buen estado", photo: null, exchanged: false, exchangedAt: null, createdAt: Date.now() - 10800000 },
];

// ─── Root App ─────────────────────────────────────────────────────────────────

export default function App() {
  const [screen, setScreen] = useState<Screen>("welcome");
  const [prevScreen, setPrevScreen] = useState<Screen>("welcome");

  // ── Persistent state (sync writes inside setState — never lost) ───────────
  const [users, setUsers] = usePersisted<User[]>("tc-users", []);

  const [articles, setArticles] = usePersisted<Article[]>("tc-articles", (() => {
    // Seed sample articles only on first ever visit
    if (!localStorage.getItem(SEED_KEY)) {
      lsWrite(SEED_KEY, true);
      lsWrite("tc-articles", SAMPLE_ARTICLES);
    }
    return lsRead("tc-articles", SAMPLE_ARTICLES);
  })());

  const [ratings, setRatings]         = usePersisted<Rating[]>("tc-ratings", []);
  const [blockedUsers, setBlockedUsers] = usePersisted<string[]>("tc-blocked", []);
  const [reports, setReports]         = usePersisted<Report[]>("tc-reports", []);
  const [currentUser, setCurrentUser]  = useState<User | null>(null);

  // Restore auto-delete timers for exchanged articles after page reload
  useEffect(() => {
    const SIX_HOURS = 6 * 60 * 60 * 1000;
    const timers: ReturnType<typeof setTimeout>[] = [];
    articles.forEach((a) => {
      if (!a.exchanged || !a.exchangedAt) return;
      const remaining = SIX_HOURS - (Date.now() - a.exchangedAt);
      if (remaining <= 0) {
        setArticles((p) => p.filter((x) => x.id !== a.id));
      } else {
        timers.push(setTimeout(() => setArticles((p) => p.filter((x) => x.id !== a.id)), remaining));
      }
    });
    return () => timers.forEach(clearTimeout);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [userTab, setUserTab]       = useState<UserTab>("feed");
  const [adminTab, setAdminTab]     = useState<AdminTab>("publish");
  const [reportArticleId, setReportArticleId] = useState<string | null>(null);
  const [ratingTarget, setRatingTarget] = useState<{ name: string; matricula: string } | null>(null);
  const { mode, setMode } = useTheme();

  function go(s: Screen) { setPrevScreen(screen); setScreen(s); }

  function handlePublish(a: Article) { setArticles((p) => [{ ...a, exchangedAt: a.exchangedAt ?? null }, ...p]); }
  function handleMarkExchanged(id: string) {
    const now = Date.now();
    setArticles((p) => p.map((a) => a.id === id ? { ...a, exchanged: true, exchangedAt: now } : a));
    setTimeout(() => setArticles((p) => p.filter((a) => a.id !== id)), 6 * 60 * 60 * 1000);
  }
  function handleDelete(id: string) { setArticles((p) => p.filter((a) => a.id !== id)); }
  function handleEdit(updated: Article) { setArticles((p) => p.map((a) => a.id === updated.id ? updated : a)); }
  function handleLogout() { setCurrentUser(null); setScreen("welcome"); }
  function handleDeleteAccount() {
    if (!currentUser) return;
    setUsers((p) => p.filter((u) => u.matricula !== currentUser.matricula));
    setCurrentUser(null);
    setScreen("welcome");
  }
  function handleBlock() { setBlockedUsers((p) => p.includes(ADMIN_MATRICULA) ? p.filter((m) => m !== ADMIN_MATRICULA) : [...p, ADMIN_MATRICULA]); }
  function handleRate(stars: number) {
    if (!currentUser || !ratingTarget) return;
    setRatings((p) => [...p.filter((r) => !(r.fromMatricula === currentUser.matricula && r.toMatricula === ratingTarget.matricula)), { fromMatricula: currentUser.matricula, toMatricula: ratingTarget.matricula, stars }]);
  }

  // ── Auth screens ──
  if (screen === "welcome") return <WelcomeScreen onLogin={() => go("login")} onRegister={() => go("register")} onPrivacy={() => go("privacy")} />;
  if (screen === "login") return (
    <LoginScreen users={users} onBack={() => setScreen("welcome")}
      onUserLogin={(u) => { setCurrentUser(u); setUserTab("feed"); setScreen("userApp"); }}
      onAdminLogin={() => setScreen("adminPanel")}
      onForgotPassword={() => go("forgotPassword")} />
  );
  if (screen === "register") return <RegisterScreen users={users} onBack={() => setScreen("welcome")} onSuccess={(u) => { setUsers((p) => [...p, u]); setCurrentUser(u); setUserTab("feed"); setScreen("userApp"); }} />;
  if (screen === "forgotPassword") return <ForgotPasswordScreen users={users} onBack={() => setScreen("login")} onSuccess={(u) => { setUsers(u); setScreen("login"); }} />;
  if (screen === "settings") return <SettingsScreen mode={mode} setMode={setMode} onBack={() => setScreen(prevScreen === "settings" ? "userApp" : prevScreen)} onPrivacy={() => go("privacy")} currentUser={currentUser} onDeleteAccount={handleDeleteAccount} />;
  if (screen === "privacy") return <PrivacyScreen onBack={() => setScreen(prevScreen === "privacy" ? "welcome" : prevScreen)} />;

  // ── Admin panel ──────────────────────────────────────────────────────────────
  if (screen === "adminPanel") {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        {/* Admin header */}
        <header className="bg-[#1565c0] dark:bg-[#0d47a1] sticky top-0 z-20 px-4 py-3 flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full overflow-hidden shadow border-2 border-white/30">
              <ImageWithFallback src={tucanImg} alt="TuCambia" className="w-full h-full object-cover" />
            </div>
            <div>
              <span style={{ fontFamily: "'Alfa Slab One', serif", fontSize: 18, color: "white", lineHeight: 1.1 }}>TuCambia</span>
              <div className="flex items-center gap-1 mt-0.5">
                <ShieldCheck size={11} className="text-[#ffd54f]" />
                <span className="text-[10px] font-bold text-[#ffd54f]" style={{ fontFamily: "Nunito, sans-serif" }}>PANEL DE ADMINISTRADOR</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => { go("settings"); }} className="p-2 rounded-xl text-white/70 hover:text-white hover:bg-white/10 transition-colors">
              <Settings size={20} />
            </button>
            <button onClick={() => setScreen("welcome")} className="p-2 rounded-xl text-white/70 hover:text-red-300 hover:bg-white/10 transition-colors" title="Salir">
              <LogOut size={20} />
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 py-5 max-w-2xl mx-auto w-full pb-28">
          {adminTab === "publish" && <AdminPublishScreen onPublish={handlePublish} />}
          {adminTab === "articles" && <AdminArticlesScreen articles={articles} onMarkExchanged={handleMarkExchanged} onDelete={handleDelete} onEdit={handleEdit} />}
          {adminTab === "users" && <AdminUsersScreen users={users} onDeleteUser={(mat) => setUsers((p) => p.filter((u) => u.matricula !== mat))} />}
          {adminTab === "reports" && <AdminReportsScreen reports={reports} articles={articles} onDismiss={(id) => setReports((p) => p.filter((r) => r.id !== id))} />}
        </main>

        {/* Admin bottom nav */}
        <nav className="fixed bottom-0 left-0 right-0 bg-[#1565c0] dark:bg-[#0d47a1] flex z-20 border-t border-white/10">
          {([
            { key: "publish" as AdminTab, icon: <Plus size={22} />, label: "Publicar" },
            { key: "articles" as AdminTab, icon: <BookOpen size={22} />, label: "Artículos" },
            { key: "users" as AdminTab, icon: <Users size={22} />, label: "Usuarios" },
            { key: "reports" as AdminTab, icon: <Flag size={22} />, label: "Reportes" },
          ]).map(({ key, icon, label }) => (
            <button key={key} onClick={() => setAdminTab(key)}
              className={`flex-1 flex flex-col items-center gap-1 py-3 relative transition-colors ${adminTab === key ? "text-white" : "text-white/50 hover:text-white/80"}`}
              style={{ fontFamily: "Nunito, sans-serif" }}>
              {icon}
              <span className="text-xs font-bold">{label}</span>
              {adminTab === key && <div className="absolute bottom-0 w-12 h-0.5 bg-[#ffd54f] rounded-full" />}
            </button>
          ))}
        </nav>
      </div>
    );
  }

  // ── User app ─────────────────────────────────────────────────────────────────
  const reportArticle = articles.find((a) => a.id === reportArticleId);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="bg-card shadow-sm sticky top-0 z-20 px-4 py-3 flex items-center justify-between border-b border-border">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-full overflow-hidden shadow-sm">
            <ImageWithFallback src={tucanImg} alt="TuCambia" className="w-full h-full object-cover" />
          </div>
          <span style={{ fontFamily: "'Alfa Slab One', serif", fontSize: 22, color: "var(--primary)" }}>TuCambia</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => go("settings")} className="p-2 rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground transition-colors">
            <Settings size={20} />
          </button>
          <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold" style={{ fontFamily: "Nunito, sans-serif" }}>
            {currentUser!.name[0]}
          </div>
          <button onClick={handleLogout} className="p-1.5 text-muted-foreground hover:text-red-500 transition-colors">
            <LogOut size={20} />
          </button>
        </div>
      </header>

      <main className="flex-1 px-4 py-5 max-w-2xl mx-auto w-full pb-28">
        {userTab === "feed" && (
          <UserFeedScreen articles={articles} currentMatricula={currentUser!.matricula}
            ratings={ratings} blockedUsers={blockedUsers}
            onReport={(id) => setReportArticleId(id)}
            onBlock={handleBlock}
            onRate={() => setRatingTarget({ name: "Admin TuCambia", matricula: ADMIN_MATRICULA })} />
        )}
        {userTab === "messages" && <UserMessagesScreen />}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-card border-t-2 border-border flex z-20">
        {([
          { key: "feed" as UserTab, icon: <Search size={22} />, label: "Explorar" },
          { key: "messages" as UserTab, icon: <MessageCircle size={22} />, label: "Mensajes" },
        ]).map(({ key, icon, label }) => (
          <button key={key} onClick={() => setUserTab(key)}
            className={`flex-1 flex flex-col items-center gap-1 py-3 transition-colors relative ${userTab === key ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}
            style={{ fontFamily: "Nunito, sans-serif" }}>
            {icon}
            <span className="text-xs font-bold">{label}</span>
            {userTab === key && <div className="absolute bottom-0 w-12 h-0.5 bg-primary rounded-full" />}
          </button>
        ))}
      </nav>

      {reportArticleId && reportArticle && (
        <ReportModal
          articleTitle={reportArticle.title}
          onClose={() => setReportArticleId(null)}
          onSubmit={(reason) => {
            setReports((p) => [...p, {
              id: Date.now().toString(),
              articleId: reportArticle.id,
              articleTitle: reportArticle.title,
              reason,
              fromMatricula: currentUser!.matricula,
              fromName: `${currentUser!.name} ${currentUser!.lastName}`,
              timestamp: Date.now(),
            }]);
          }}
        />
      )}
      {ratingTarget && currentUser && (
        <RatingModal ownerName={ratingTarget.name} ownerMatricula={ratingTarget.matricula}
          currentMatricula={currentUser.matricula} ratings={ratings}
          onClose={() => setRatingTarget(null)}
          onRate={(s) => { handleRate(s); setTimeout(() => setRatingTarget(null), 1800); }} />
      )}

      <style>{`
        .scrollbar-hide::-webkit-scrollbar{display:none}
        .scrollbar-hide{-ms-overflow-style:none;scrollbar-width:none}
      `}</style>
    </div>
  );
}
