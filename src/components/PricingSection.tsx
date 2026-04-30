import { motion } from "framer-motion";
import { Check, GraduationCap, Sparkles, Crown, Building2 } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const studentFeatures = [
  "Plagiat tekshiruvi",
  "AI aniqlash",
  "Batafsil manbalar ro'yxati",
  "PDF hisobot va sertifikat",
  "Xavf darajasi",
  "Barcha hujjat turlari uchun",
];

const teacherFeatures = [
  "Cheksiz tekshiruv (kuniga 10 tagacha)",
  "Plagiat + AI aniqlash",
  "Batafsil manbalar ro'yxati",
  "Har bir tekshiruv uchun BEPUL sertifikat",
  "30 kun davomida amal qiladi",
  "Hamma hujjat turlari uchun",
  "Birinchi navbatdagi qo'llab-quvvatlash",
];

const yearlyFeatures = [
  "Cheksiz tekshiruv (kuniga 10 tagacha)",
  "Plagiat + AI aniqlash",
  "Har bir tekshiruv uchun BEPUL sertifikat",
  "365 kun davomida amal qiladi",
  "VIP qo'llab-quvvatlash (24/7)",
  "Yangi imkoniyatlarga birinchi kirish",
];

const PricingSection = () => {
  return (
    <section id="pricing" className="py-20">
      <div className="container">
        <div className="mb-14 text-center">
          <h2 className="mb-3 text-3xl font-bold md:text-4xl">
            O'zingizga mos tarifni tanlang
          </h2>
          <p className="text-muted-foreground">
            Talabalar uchun bitta tekshiruv yoki ustozlar uchun oylik cheksiz obuna
          </p>
        </div>

        <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
          {/* Student plan */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="relative flex flex-col rounded-2xl border border-border bg-card p-8"
          >
            <div className="mb-6 text-center">
              <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                <GraduationCap className="h-5 w-5 text-primary" />
              </div>
              <h3 className="text-lg font-semibold">Talaba</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Bir martalik tekshiruv uchun
              </p>
              <div className="mt-4">
                <span className="text-4xl font-bold">27,000</span>
                <span className="text-muted-foreground"> UZS / 1 ta</span>
              </div>
              <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-success/10 px-3 py-1 text-xs font-semibold text-success">
                🎁 Rasmiy sertifikat — BEPUL sovg'a
              </div>
            </div>
            <ul className="mb-6 flex-1 space-y-3">
              {studentFeatures.map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm">
                  <Check className="h-4 w-4 text-success" />
                  {f}
                </li>
              ))}
            </ul>
            <Link to="/check">
              <Button variant="outline" className="w-full">1 marta tekshirish — 27,000 so'm</Button>
            </Link>
          </motion.div>

          {/* Teacher plan */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="relative flex flex-col rounded-2xl border-2 border-primary bg-primary/[0.03] p-8 shadow-lg shadow-primary/10"
          >
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-0.5 text-xs font-medium text-primary-foreground">
              ⭐ Eng foydali
            </div>
            <div className="mb-6 text-center">
              <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-primary/15">
                <Sparkles className="h-5 w-5 text-primary" />
              </div>
              <h3 className="text-lg font-semibold">Ustoz — oylik obuna</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Cheksiz tekshiruv (kuniga 10 ta)
              </p>
              <div className="mt-4 flex items-baseline justify-center gap-2">
                <span className="text-lg text-muted-foreground line-through">397,000</span>
                <span className="text-4xl font-bold text-primary">297,000</span>
                <span className="text-muted-foreground"> UZS / oy</span>
              </div>
              <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-destructive/10 px-3 py-1 text-xs font-semibold text-destructive">
                🔥 25% chegirma — faqat shu oy
              </div>
            </div>
            <ul className="mb-6 flex-1 space-y-3">
              {teacherFeatures.map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm">
                  <Check className="h-4 w-4 text-success" />
                  {f}
                </li>
              ))}
            </ul>
            <Link to="/check?plan=teacher">
              <Button className="w-full">Ustoz tarifini olish — 297,000 so'm</Button>
            </Link>
          </motion.div>
        </div>

        <div className="mt-10 text-center">
          <p className="text-sm text-muted-foreground">
            To'lov Payme yoki Click orqali — tez va xavfsiz
          </p>
        </div>
      </div>
    </section>
  );
};

export default PricingSection;
