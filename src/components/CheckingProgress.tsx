import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileSearch, ScanText, Brain, GraduationCap, Globe, Building2, FileCheck2,
  BookOpen, FlaskConical, Microscope, Newspaper, Stethoscope, BookMarked,
  FileText, Archive, Library, Database, ShieldCheck, Check,
} from "lucide-react";

// ────────────────────────────────────────────────────────────────
// CheckingProgress — fayl yuklangandan keyin tekshiruv jarayonini
// premium, bosqichma-bosqich animatsiya bilan ko'rsatadigan overlay.
// Haqiqiy check-plagiarism chaqiruvi fonda ketadi; bu komponent
// jarayonni ishonchli va tushunarli qilib namoyish etadi.
//   - ready=false  → progress 0 dan ~92% gacha silliq o'sadi
//   - ready=true   → 100% ga yetkaziladi va onComplete chaqiriladi
// ────────────────────────────────────────────────────────────────

interface Stage {
  icon: typeof FileSearch;
  label: string;
  sub: string;
}

const STAGES: Stage[] = [
  { icon: FileSearch, label: "Hujjat tahlil qilinmoqda", sub: "Fayl strukturasi, formati va tili aniqlanmoqda" },
  { icon: ScanText, label: "Matn ajratib olinmoqda", sub: "Paragraflar, jadvallar va izohlar chiqarilmoqda" },
  { icon: Brain, label: "AI semantik tahlil qilmoqda", sub: "Jumlalar ma'no darajasida modellashtirilmoqda" },
  { icon: GraduationCap, label: "Ilmiy bazalar bilan solishtirilmoqda", sub: "Crossref · OpenAlex · arXiv · CORE · CyberLeninka" },
  { icon: Globe, label: "Internet manbalari tekshirilmoqda", sub: "Ochiq veb-sahifalar va indekslangan korpus" },
  { icon: Building2, label: "Universitetlar bazasi bilan taqqoslanmoqda", sub: "Ichki hujjat korpusi va OTM ilmiy ishlari" },
  { icon: FileCheck2, label: "Yakuniy hisobot tayyorlanmoqda", sub: "Foizlar, manbalar va sertifikat shakllantirilmoqda" },
];

// Har bir bosqich qaysi progress oralig'ida faol bo'ladi
const STAGE_BOUNDS = [0, 12, 26, 46, 66, 82, 93, 100];

const SOURCES = [
  { name: "Crossref", icon: GraduationCap },
  { name: "OpenAlex", icon: BookOpen },
  { name: "Semantic Scholar", icon: Brain },
  { name: "arXiv", icon: FlaskConical },
  { name: "CORE.ac.uk", icon: Microscope },
  { name: "CyberLeninka", icon: Newspaper },
  { name: "PubMed", icon: Stethoscope },
  { name: "DOAJ", icon: BookMarked },
  { name: "Wikipedia", icon: Globe },
  { name: "Google Books", icon: FileText },
  { name: "Internet Archive", icon: Archive },
  { name: "O'zbek manbalari", icon: Library },
  { name: "Ichki baza", icon: Database },
];

interface Props {
  fileName?: string;
  docTypeLabel?: string;
  /** Haqiqiy tekshiruv tugadimi — true bo'lsa 100% ga yetkaziladi */
  ready: boolean;
  onComplete: () => void;
}

const RING_R = 54;
const RING_C = 2 * Math.PI * RING_R;

const CheckingProgress = ({ fileName, docTypeLabel, ready, onComplete }: Props) => {
  const [progress, setProgress] = useState(0);
  const completedRef = useRef(false);

  // Faza 1: ready=false ekan — asimptotik ravishda ~92% gacha o'sadi.
  useEffect(() => {
    if (ready) return;
    const started = performance.now();
    const id = setInterval(() => {
      const elapsed = (performance.now() - started) / 1000;
      // 20s vaqt konstantasi bilan 92% ga sekinlashib yaqinlashadi
      const target = 92 * (1 - Math.exp(-elapsed / 20));
      setProgress((prev) => Math.max(prev, Math.min(92, target)));
    }, 140);
    return () => clearInterval(id);
  }, [ready]);

  // Faza 2: ready=true — tez 100% ga yetkazamiz.
  useEffect(() => {
    if (!ready) return;
    const id = setInterval(() => {
      setProgress((p) => {
        const np = p + Math.max(0.9, (100 - p) * 0.14);
        return np >= 100 ? 100 : np;
      });
    }, 55);
    return () => clearInterval(id);
  }, [ready]);

  // 100% ga yetganda — bir lahza kutib onComplete
  useEffect(() => {
    if (ready && progress >= 100 && !completedRef.current) {
      completedRef.current = true;
      const t = setTimeout(onComplete, 560);
      return () => clearTimeout(t);
    }
  }, [ready, progress, onComplete]);

  const pct = Math.round(progress);
  const stageIdx = useMemo(() => {
    for (let i = STAGES.length - 1; i >= 0; i--) {
      if (progress >= STAGE_BOUNDS[i]) return i;
    }
    return 0;
  }, [progress]);

  const finished = ready && progress >= 100;
  const ActiveIcon = finished ? ShieldCheck : STAGES[stageIdx].icon;
  const activeSources = Math.min(
    SOURCES.length,
    Math.max(2, Math.round((progress / 100) * SOURCES.length)),
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto p-3 sm:items-center"
      style={{
        background:
          "radial-gradient(1200px 600px at 50% -10%, rgba(37,99,235,0.10), transparent), rgba(248,250,252,0.86)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
      }}
    >
      {/* Dark rejimda ham chiroyli ko'rinishi uchun qorong'u qatlam */}
      <div className="absolute inset-0 -z-10 hidden dark:block" style={{ background: "rgba(10,15,28,0.9)", backdropFilter: "blur(14px)" }} />

      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 220, damping: 26 }}
        className="relative my-auto max-h-[94dvh] w-full max-w-md overflow-y-auto overflow-x-hidden rounded-2xl border border-slate-200/80 bg-white/95 shadow-2xl dark:border-white/10 dark:bg-slate-900/95"
      >
        {/* Yuqori aksent chiziq */}
        <div className="sticky top-0 z-10 h-1 w-full bg-gradient-to-r from-blue-500 via-indigo-500 to-sky-400" />

        <div className="px-5 pb-5 pt-5">
          {/* Sarlavha */}
          <div className="mb-4 flex items-center justify-center gap-2 text-center">
            <div className="flex h-7 items-center gap-1.5 rounded-full bg-blue-50 px-3 text-[11px] font-semibold uppercase tracking-wide text-blue-600 dark:bg-blue-500/10 dark:text-blue-300">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-500 opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-blue-500" />
              </span>
              Ilmiy tekshiruv jarayoni
            </div>
          </div>

          {/* Progress ring + markaz ikonka */}
          <div className="mb-4 flex flex-col items-center">
            <div className="relative h-28 w-28">
              <svg className="h-28 w-28 -rotate-90" viewBox="0 0 128 128">
                <circle cx="64" cy="64" r={RING_R} fill="none" strokeWidth="9" className="stroke-slate-100 dark:stroke-white/5" />
                <circle
                  cx="64" cy="64" r={RING_R} fill="none" strokeWidth="9" strokeLinecap="round"
                  stroke="url(#ringGrad)"
                  strokeDasharray={RING_C}
                  strokeDashoffset={RING_C * (1 - progress / 100)}
                  style={{ transition: "stroke-dashoffset 0.25s ease-out" }}
                />
                <defs>
                  <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" />
                    <stop offset="60%" stopColor="#6366f1" />
                    <stop offset="100%" stopColor="#38bdf8" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={finished ? "done" : stageIdx}
                    initial={{ opacity: 0, scale: 0.6, rotate: -12 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    exit={{ opacity: 0, scale: 0.6 }}
                    transition={{ duration: 0.3 }}
                    className={finished ? "text-green-500" : "text-blue-600 dark:text-blue-400"}
                  >
                    <ActiveIcon className="h-7 w-7" strokeWidth={2} />
                  </motion.div>
                </AnimatePresence>
                <div className="mt-1 text-2xl font-bold tabular-nums text-slate-800 dark:text-slate-100">{pct}%</div>
              </div>
            </div>

            {/* Faol bosqich matni */}
            <div className="mt-4 h-11 text-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={finished ? "done-label" : stageIdx}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.28 }}
                >
                  <p className="text-[15px] font-semibold text-slate-800 dark:text-slate-100">
                    {finished ? "Tekshiruv yakunlandi" : STAGES[stageIdx].label}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {finished ? "Natijalar sahifasi ochilmoqda…" : STAGES[stageIdx].sub}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Bosqichlar ro'yxati */}
          <div className="mb-4 space-y-1">
            {STAGES.map((s, i) => {
              const done = i < stageIdx || finished;
              const active = i === stageIdx && !finished;
              const Icon = s.icon;
              return (
                <div
                  key={i}
                  className={`flex items-center gap-3 rounded-lg px-2.5 py-1.5 transition-colors ${
                    active
                      ? "bg-blue-50 dark:bg-blue-500/10"
                      : "bg-transparent"
                  }`}
                >
                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                      done
                        ? "bg-green-500 text-white"
                        : active
                          ? "bg-blue-600 text-white"
                          : "bg-slate-100 text-slate-400 dark:bg-white/5 dark:text-slate-500"
                    }`}
                  >
                    {done ? (
                      <Check className="h-4 w-4" strokeWidth={2.5} />
                    ) : active ? (
                      <Icon className="h-4 w-4 animate-pulse" strokeWidth={2.2} />
                    ) : (
                      <Icon className="h-3.5 w-3.5" strokeWidth={2} />
                    )}
                  </div>
                  <span
                    className={`flex-1 truncate text-sm transition-colors ${
                      active
                        ? "font-semibold text-slate-800 dark:text-slate-100"
                        : done
                          ? "text-slate-500 dark:text-slate-400"
                          : "text-slate-400 dark:text-slate-500"
                    }`}
                  >
                    {s.label}
                  </span>
                  {active && (
                    <span className="flex gap-0.5">
                      {[0, 1, 2].map((d) => (
                        <motion.span
                          key={d}
                          className="h-1 w-1 rounded-full bg-blue-500"
                          animate={{ opacity: [0.3, 1, 0.3] }}
                          transition={{ duration: 1, repeat: Infinity, delay: d * 0.2 }}
                        />
                      ))}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Manbalar — animatsiyali chiplar */}
          <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-3.5 dark:border-white/5 dark:bg-white/[0.03]">
            <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Solishtirilayotgan manbalar
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SOURCES.map((src, i) => {
                const on = i < activeSources;
                const Icon = src.icon;
                return (
                  <motion.span
                    key={src.name}
                    initial={false}
                    animate={{
                      opacity: on ? 1 : 0.4,
                      scale: on ? 1 : 0.96,
                    }}
                    transition={{ duration: 0.3 }}
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[11px] font-medium transition-colors ${
                      on
                        ? "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300"
                        : "border-slate-200 bg-white text-slate-400 dark:border-white/10 dark:bg-transparent dark:text-slate-500"
                    }`}
                  >
                    <Icon className="h-3 w-3" />
                    {src.name}
                    {on && <Check className="h-2.5 w-2.5 text-green-500" strokeWidth={3} />}
                  </motion.span>
                );
              })}
            </div>
          </div>

          {/* Fayl footer */}
          {(fileName || docTypeLabel) && (
            <div className="mt-4 flex items-center justify-center gap-2 text-center text-[11px] text-slate-400">
              <FileText className="h-3 w-3" />
              <span className="truncate">{fileName}</span>
              {docTypeLabel && <span className="text-slate-300 dark:text-slate-600">· {docTypeLabel}</span>}
            </div>
          )}
          <p className="mt-1.5 text-center text-[11px] text-slate-400">
            Iltimos kuting — bu sahifani yopmang. Odatda 30–90 soniya.
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default CheckingProgress;
