import { motion } from "framer-motion";
import {
  Database, BookOpen, Globe, FileText, Archive, GraduationCap,
  Microscope, FlaskConical, Stethoscope, BookMarked, Library,
  Quote, ScrollText, Brain, Sparkles, Languages, Network, Newspaper,
} from "lucide-react";

const modules = [
  // Xalqaro ilmiy bazalar
  {
    icon: GraduationCap,
    name: "Crossref",
    desc: "Xalqaro ilmiy maqolalar metadatasi",
    count: "130M+",
    category: "Ilmiy",
    color: "text-blue-500",
    bg: "bg-blue-500/10",
  },
  {
    icon: BookOpen,
    name: "OpenAlex",
    desc: "Ochiq akademik tadqiqotlar grafi",
    count: "250M+",
    category: "Ilmiy",
    color: "text-purple-500",
    bg: "bg-purple-500/10",
  },
  {
    icon: Brain,
    name: "Semantic Scholar",
    desc: "AI-asoslangan ilmiy bazasi (Allen AI)",
    count: "200M+",
    category: "Ilmiy",
    color: "text-indigo-500",
    bg: "bg-indigo-500/10",
  },
  {
    icon: FlaskConical,
    name: "arXiv",
    desc: "Fizika, matematika, IT preprintlari",
    count: "2.4M+",
    category: "Ilmiy",
    color: "text-cyan-500",
    bg: "bg-cyan-500/10",
  },
  {
    icon: Microscope,
    name: "CORE.ac.uk",
    desc: "Eng katta ochiq kirish bazasi — to'liq matn",
    count: "250M+",
    category: "Ilmiy",
    color: "text-teal-500",
    bg: "bg-teal-500/10",
  },
  {
    icon: Newspaper,
    name: "CyberLeninka",
    desc: "Rus ilmiy kutubxonasi — to'liq matn (talabalar #1 ko'chirma manbasi)",
    count: "3M+",
    category: "Ilmiy",
    color: "text-red-500",
    bg: "bg-red-500/10",
  },
  // Tibbiyot
  {
    icon: Stethoscope,
    name: "PubMed",
    desc: "Tibbiyot va biologiya (NIH/NLM)",
    count: "37M+",
    category: "Tibbiyot",
    color: "text-rose-500",
    bg: "bg-rose-500/10",
  },
  {
    icon: Stethoscope,
    name: "EuropePMC",
    desc: "Yevropa biotibbiyot tadqiqotlari",
    count: "40M+",
    category: "Tibbiyot",
    color: "text-pink-500",
    bg: "bg-pink-500/10",
  },
  // Ochiq jurnallar
  {
    icon: BookMarked,
    name: "DOAJ",
    desc: "Directory of Open Access Journals",
    count: "20K+ jurnal",
    category: "Jurnallar",
    color: "text-emerald-500",
    bg: "bg-emerald-500/10",
  },
  // Ensiklopediya
  {
    icon: Globe,
    name: "Wikipedia EN/RU/UZ",
    desc: "Uch tilli ensiklopediya bazasi",
    count: "60M+",
    category: "Umumiy",
    color: "text-amber-500",
    bg: "bg-amber-500/10",
  },
  // Kitoblar
  {
    icon: FileText,
    name: "Google Books",
    desc: "Raqamli kitoblar va nashrlar",
    count: "40M+",
    category: "Kitoblar",
    color: "text-orange-500",
    bg: "bg-orange-500/10",
  },
  {
    icon: Archive,
    name: "Internet Archive",
    desc: "Tarixiy va arxiv hujjatlar",
    count: "35M+",
    category: "Arxiv",
    color: "text-yellow-600",
    bg: "bg-yellow-600/10",
  },
  // O'zbek manbalari
  {
    icon: Library,
    name: "O'zbek manbalari",
    desc: "ziyonet.uz, natlib.uz, lex.uz va OTM saytlari",
    count: "Doimiy yangilanadi",
    category: "Mahalliy",
    color: "text-green-600",
    bg: "bg-green-600/10",
  },
  // Ichki baza (raqobatchida yo'q — bizning ustunligimiz)
  {
    icon: Database,
    name: "Ichki hujjat bazasi",
    desc: "Oldin tekshirilgan talaba ishlari — talaba↔talaba ko'chirma aniqlanadi",
    count: "Doimiy o'sadi",
    category: "Ichki baza",
    color: "text-blue-600",
    bg: "bg-blue-600/10",
  },
  {
    icon: Network,
    name: "Doimiy veb-korpus",
    desc: "Tekshirilgan veb-sahifalar doimiy saqlanadi — indeks faqat o'sadi",
    count: "Doimiy o'sadi",
    category: "Ichki baza",
    color: "text-sky-500",
    bg: "bg-sky-500/10",
  },
  // Maxsus modullar
  {
    icon: Languages,
    name: "Tarjima plagiati",
    desc: "Cross-language: UZ↔RU↔EN tarjima orqali ko'chirilgan matn aniqlanadi",
    count: "3 til",
    category: "Maxsus",
    color: "text-purple-600",
    bg: "bg-purple-600/10",
  },
  {
    icon: ScrollText,
    name: "Shablon iboralar",
    desc: "Universitet, kirish so'zlari, akademik shablonlar",
    count: "500+ shablon",
    category: "Maxsus",
    color: "text-slate-500",
    bg: "bg-slate-500/10",
  },
  {
    icon: Quote,
    name: "Iqtibos aniqlash",
    desc: `"...", [1], (Smith, 2020) ko'rinishidagi to'g'ri iqtiboslar`,
    count: "APA, GOST, MLA",
    category: "Maxsus",
    color: "text-violet-500",
    bg: "bg-violet-500/10",
  },
  {
    icon: Sparkles,
    name: "AI matn aniqlash",
    desc: "GPTZero usuli: burstiness, TTR, AI iboralar",
    count: "ChatGPT, Gemini, Claude",
    category: "Maxsus",
    color: "text-fuchsia-500",
    bg: "bg-fuchsia-500/10",
  },
];

const categories = ["Hammasi", "Ilmiy", "Tibbiyot", "Jurnallar", "Umumiy", "Kitoblar", "Arxiv", "Mahalliy", "Ichki baza", "Maxsus"];

import { useI18n } from "@/i18n/I18nProvider";

const SourcesSection = () => {
  const { t } = useI18n();
  return (
    <section id="manbalar" className="py-20 border-t border-border">
      <div className="container max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary mb-4">
            <Database className="h-4 w-4" />
            {t("src.badge")}
          </div>
          <h2 className="text-3xl md:text-4xl font-bold mb-3">
            {t("src.title")}
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Hujjatingiz xalqaro ilmiy bazalar, tibbiyot kutubxonalari, ensiklopediyalar
            va O'zbekiston manbalaridan <strong>real vaqtda</strong> tekshiriladi.
            Yuqori aniqlikdagi professional algoritm.
          </p>
        </motion.div>

        {/* Kategoriya badgelari */}
        <div className="flex flex-wrap justify-center gap-2 mb-8">
          {categories.map((cat) => (
            <span
              key={cat}
              className="text-xs px-3 py-1 rounded-full bg-secondary text-secondary-foreground border border-border"
            >
              {cat}
            </span>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {modules.map((db, i) => (
            <motion.div
              key={db.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.03 }}
              className="rounded-xl border border-border bg-card p-5 hover:border-primary/40 hover:shadow-md transition-all"
            >
              <div className="flex items-start justify-between mb-3">
                <div className={`inline-flex rounded-lg ${db.bg} p-2.5`}>
                  <db.icon className={`h-5 w-5 ${db.color}`} />
                </div>
                <span className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">
                  {db.category}
                </span>
              </div>
              <h3 className="font-semibold mb-1">{db.name}</h3>
              <p className="text-sm text-muted-foreground mb-3 min-h-[2.5rem]">{db.desc}</p>
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-primary">{db.count}</span>
                <span className="text-muted-foreground">hujjat</span>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Raqobatchi bilan taqqoslash */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mt-12 rounded-2xl border-2 border-primary/30 bg-gradient-to-br from-primary/5 to-primary/10 p-6 md:p-8"
        >
          <h3 className="text-xl font-bold mb-2 text-center">Nega bizniki kuchli?</h3>
          <p className="text-sm text-muted-foreground text-center mb-6 max-w-2xl mx-auto">
            Boshqa O'zbek antiplagiat tizimlari asosan rus segmentini tekshiradi.
            Biz <strong>xalqaro ilmiy bazalar</strong>, <strong>CyberLeninka to'liq matni</strong>,
            <strong> tarjima plagiati</strong> (UZ↔RU↔EN) va o'sib boruvchi
            <strong> ichki hujjat bazasini</strong> ham qo'shdik — bu StrikePlagiarism
            darajasidagi aniqlikni beradi.
          </p>
          <div className="grid md:grid-cols-3 gap-4 text-sm">
            <div className="rounded-lg bg-background/60 p-4 text-center">
              <div className="text-2xl font-bold text-primary mb-1">19+</div>
              <div className="text-muted-foreground">Tekshiruv moduli</div>
            </div>
            <div className="rounded-lg bg-background/60 p-4 text-center">
              <div className="text-2xl font-bold text-primary mb-1">3 til</div>
              <div className="text-muted-foreground">EN, RU, UZ — avtomatik aniqlash</div>
            </div>
            <div className="rounded-lg bg-background/60 p-4 text-center">
              <div className="text-2xl font-bold text-primary mb-1">1B+</div>
              <div className="text-muted-foreground">Hujjatlar bazasi</div>
            </div>
          </div>
        </motion.div>

        {/* Algorithm explanation */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-8 rounded-2xl border border-border bg-secondary/30 p-6 md:p-8"
        >
          <h3 className="text-xl font-bold mb-4 text-center">Qanday tekshiriladi?</h3>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary text-primary-foreground font-bold mb-3">1</div>
              <h4 className="font-semibold mb-1">Matn ajratish</h4>
              <p className="text-sm text-muted-foreground">
                PDF/DOCX'dan jumlalar ajratiladi, til avtomatik aniqlanadi (UZ/RU/EN)
              </p>
            </div>
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary text-primary-foreground font-bold mb-3">2</div>
              <h4 className="font-semibold mb-1">N-gram qiyoslash</h4>
              <p className="text-sm text-muted-foreground">
                3-5 so'zli ketma-ketliklar (shingling) orqali Jaccard/Containment koeffitsienti
              </p>
            </div>
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary text-primary-foreground font-bold mb-3">3</div>
              <h4 className="font-semibold mb-1">AI + Modullar</h4>
              <p className="text-sm text-muted-foreground">
                Burstiness, shablon va iqtibos modullari natijani aniqlashtiradi
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default SourcesSection;
