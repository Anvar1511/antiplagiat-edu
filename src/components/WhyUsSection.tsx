import { motion } from "framer-motion";
import { Check, X } from "lucide-react";

const rows = [
  { feature: "Plagiat tekshiruvi", us: true, others: true },
  { feature: "AI matn aniqlash (ChatGPT, Gemini, Claude)", us: true, others: false },
  { feature: "Birinchi AI tekshiruv — BEPUL", us: true, others: false },
  { feature: "QR-kodli rasmiy PDF sertifikat", us: true, others: true },
  { feature: "Batafsil hisobot — qaysi gap qaysi manbadan", us: true, others: false },
  { feature: "O'zbek tilidagi interfeys va manbalar", us: true, others: false },
  { feature: "Payme va Click orqali to'lov", us: true, others: false },
  { feature: "Telegram bot orqali tekshirish", us: true, others: false },
  { feature: "2 daqiqada natija", us: true, others: false },
];

const WhyUsSection = () => {
  return (
    <section id="why-us" className="py-20 bg-secondary/30">
      <div className="container">
        <div className="mb-14 text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
            Nima uchun biz?
          </div>
          <h2 className="mb-3 text-3xl font-bold md:text-4xl">
            Boshqalardan farqimiz
          </h2>
          <p className="text-muted-foreground">
            antiplagiat-edu.uz — O'zbekistondagi yagona platforma plagiat va AI'ni bir joyda aniqlaydi
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mx-auto max-w-3xl overflow-hidden rounded-2xl border border-border bg-background shadow-sm"
        >
          {/* Header */}
          <div className="grid grid-cols-[1fr_auto_auto] gap-4 border-b border-border bg-secondary/50 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground sm:grid-cols-[2fr_1fr_1fr] sm:px-6 sm:py-4">
            <div>Imkoniyat</div>
            <div className="text-center text-primary">antiplagiat-edu.uz</div>
            <div className="text-center">Boshqalar</div>
          </div>

          {/* Rows */}
          {rows.map((row, i) => (
            <div
              key={row.feature}
              className={`grid grid-cols-[1fr_auto_auto] items-center gap-4 px-4 py-3 text-sm sm:grid-cols-[2fr_1fr_1fr] sm:px-6 sm:py-4 ${
                i !== rows.length - 1 ? "border-b border-border" : ""
              }`}
            >
              <div className="font-medium">{row.feature}</div>
              <div className="flex justify-center">
                {row.us ? (
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-success/15">
                    <Check className="h-4 w-4 text-success" strokeWidth={3} />
                  </div>
                ) : (
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-destructive/10">
                    <X className="h-4 w-4 text-destructive" strokeWidth={3} />
                  </div>
                )}
              </div>
              <div className="flex justify-center">
                {row.others ? (
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-muted">
                    <Check className="h-4 w-4 text-muted-foreground" strokeWidth={2.5} />
                  </div>
                ) : (
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-muted">
                    <X className="h-4 w-4 text-muted-foreground" strokeWidth={2.5} />
                  </div>
                )}
              </div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
};

export default WhyUsSection;
