import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Upload, CreditCard, FileCheck2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const steps = [
  {
    icon: Upload,
    num: "01",
    title: "Faylingizni yuklang",
    desc: "PDF yoki DOCX formatdagi kurs ishi, diplom yoki dissertatsiyangizni 1 click bilan yuklang. 50 MB gacha.",
  },
  {
    icon: CreditCard,
    num: "02",
    title: "Tekshiruvni boshlang",
    desc: "Plagiat yoki AI tekshiruvini tanlang. Birinchi AI tekshiruv — mutlaqo bepul. Payme yoki Click orqali to'lov.",
  },
  {
    icon: FileCheck2,
    num: "03",
    title: "Natija va sertifikat",
    desc: "2 daqiqada plagiat foizi, AI foizi, manbalar ro'yxati va QR-kodli rasmiy PDF sertifikat tayyor.",
  },
];

const HowItWorksSection = () => {
  return (
    <section id="how-it-works" className="py-20">
      <div className="container">
        <div className="mb-14 text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground">
            Qanday ishlaydi
          </div>
          <h2 className="mb-3 text-3xl font-bold md:text-4xl">3 qadamda natija oling</h2>
          <p className="text-muted-foreground">Ro'yxatdan tortib sertifikatgacha — 2 daqiqa</p>
        </div>

        <div className="relative grid gap-6 md:grid-cols-3">
          {/* connector line */}
          <div className="absolute left-0 right-0 top-12 hidden h-px bg-gradient-to-r from-transparent via-border to-transparent md:block" />

          {steps.map((s, i) => (
            <motion.div
              key={s.num}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.12 }}
              className="relative flex flex-col items-center text-center"
            >
              <div className="relative z-10 mb-5 flex h-24 w-24 items-center justify-center rounded-2xl border border-border bg-background shadow-sm">
                <s.icon className="h-9 w-9 text-primary" />
                <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                  {s.num}
                </span>
              </div>
              <h3 className="mb-2 text-lg font-semibold">{s.title}</h3>
              <p className="max-w-xs text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
            </motion.div>
          ))}
        </div>

        <div className="mt-12 flex justify-center">
          <Link to="/check">
            <Button size="lg" className="gap-2 px-8">
              Hozir bepul boshlash
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
