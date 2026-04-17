import { motion } from "framer-motion";
import { Database, BookOpen, Globe, FileText, Archive, GraduationCap } from "lucide-react";

const databases = [
  {
    icon: GraduationCap,
    name: "Crossref",
    desc: "Xalqaro ilmiy maqolalar bazasi",
    count: "130+ million",
    color: "text-blue-500",
    bg: "bg-blue-500/10",
  },
  {
    icon: BookOpen,
    name: "OpenAlex",
    desc: "Ochiq akademik tadqiqotlar grafi",
    count: "250+ million",
    color: "text-purple-500",
    bg: "bg-purple-500/10",
  },
  {
    icon: Globe,
    name: "Wikipedia",
    desc: "Ko'p tilli ensiklopediya (EN/RU/UZ)",
    count: "60+ million maqola",
    color: "text-emerald-500",
    bg: "bg-emerald-500/10",
  },
  {
    icon: FileText,
    name: "Google Books",
    desc: "Raqamli kitoblar va nashrlar",
    count: "40+ million kitob",
    color: "text-amber-500",
    bg: "bg-amber-500/10",
  },
  {
    icon: Archive,
    name: "Internet Archive",
    desc: "Tarixiy va arxiv hujjatlar",
    count: "35+ million",
    color: "text-rose-500",
    bg: "bg-rose-500/10",
  },
  {
    icon: Database,
    name: "O'zbek manbalari",
    desc: "ziyonet.uz, natlib.uz va universitet saytlari",
    count: "Doimiy yangilanadi",
    color: "text-primary",
    bg: "bg-primary/10",
  },
];

const SourcesSection = () => {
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
            Tekshiruv manbalari
          </div>
          <h2 className="text-3xl md:text-4xl font-bold mb-3">
            500+ million hujjatdan tekshiriladi
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Hujjatingiz xalqaro ilmiy bazalar, ensiklopediyalar va O'zbekiston ta'lim manbalaridan
            real vaqtda tekshiriladi. Hech qanday simulyatsiya — faqat haqiqiy manbalar.
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {databases.map((db, i) => (
            <motion.div
              key={db.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
              className="rounded-xl border border-border bg-card p-5 hover:border-primary/40 hover:shadow-md transition-all"
            >
              <div className={`inline-flex rounded-lg ${db.bg} p-2.5 mb-3`}>
                <db.icon className={`h-5 w-5 ${db.color}`} />
              </div>
              <h3 className="font-semibold mb-1">{db.name}</h3>
              <p className="text-sm text-muted-foreground mb-3">{db.desc}</p>
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-primary">{db.count}</span>
                <span className="text-muted-foreground">hujjat</span>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Algorithm explanation */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mt-12 rounded-2xl border border-border bg-secondary/30 p-6 md:p-8"
        >
          <h3 className="text-xl font-bold mb-4 text-center">Qanday tekshiriladi?</h3>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary text-primary-foreground font-bold mb-3">1</div>
              <h4 className="font-semibold mb-1">Matn ajratish</h4>
              <p className="text-sm text-muted-foreground">
                PDF/DOCX'dan har bir jumla ajratiladi va eng o'ziga xoslari qidiruv uchun tanlanadi
              </p>
            </div>
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary text-primary-foreground font-bold mb-3">2</div>
              <h4 className="font-semibold mb-1">N-gram qiyoslash</h4>
              <p className="text-sm text-muted-foreground">
                Manbalar bilan 3-5 so'zli ketma-ketliklar (shingling) orqali matematik o'xshashlik o'lchanadi
              </p>
            </div>
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary text-primary-foreground font-bold mb-3">3</div>
              <h4 className="font-semibold mb-1">AI aniqlash</h4>
              <p className="text-sm text-muted-foreground">
                Burstiness, so'z xilma-xilligi va tipik AI iboralar tahlili (GPTZero usuli)
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default SourcesSection;
