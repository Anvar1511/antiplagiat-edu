import { motion } from "framer-motion";
import { Check, GraduationCap, Sparkles, Crown, Building2, Wand2 } from "lucide-react";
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

const humanizerSingleFeatures = [
  "Faqat o'zingizga kerakli so'z miqdorida to'lov",
  "Har 1,000 so'z — atigi 5,000 so'm",
  "10,000 so'zgacha (~33 sahifa)",
  "4 ta tilda: o'zbek, rus, ingliz",
  "4 ta uslub: akademik, ilmiy, prof., sodda",
  "Mazmun saqlanadi — faqat uslub o'zgaradi",
];

const humanizerProFeatures = [
  "Kuniga 10 marta humanize",
  "Har birida 10,000 so'zgacha",
  "30 kun davomida amal qiladi",
  "Eng kuchli AI model (gemini-2.5-pro)",
  "Barcha tillar va uslublar",
  "Birinchi navbatdagi qo'llab-quvvatlash",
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
            Talaba, ustoz yoki butun tashkilot — har kim uchun mos tarif bor
          </p>
        </div>

        <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-3">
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
                🔥 27× arzon — 1 ta tekshirish atigi ~990 so'm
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

          {/* Yearly plan */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="relative flex flex-col rounded-2xl border border-amber-400/40 bg-gradient-to-br from-amber-500/[0.06] to-orange-500/[0.04] p-8"
          >
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-0.5 text-xs font-semibold text-white">
              👑 Maksimal foyda
            </div>
            <div className="mb-6 text-center">
              <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-amber-500/15">
                <Crown className="h-5 w-5 text-amber-500" />
              </div>
              <h3 className="text-lg font-semibold">Ustoz PRO — yillik</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Butun bir yil cheksiz tekshiruv
              </p>
              <div className="mt-4 flex items-baseline justify-center gap-2">
                <span className="text-lg text-muted-foreground line-through">3,564,000</span>
                <span className="text-4xl font-bold text-amber-500">997,000</span>
                <span className="text-muted-foreground"> UZS / yil</span>
              </div>
              <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
                🔥 99× arzon — 1 tekshirish atigi ~273 so'm
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Oylik tarifga nisbatan 72% tejaysiz
              </p>
            </div>
            <ul className="mb-6 flex-1 space-y-3">
              {yearlyFeatures.map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm">
                  <Check className="h-4 w-4 text-amber-500" />
                  {f}
                </li>
              ))}
            </ul>
            <Link to="/check?plan=yearly">
              <Button className="w-full bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:opacity-90">
                Yillik tarifni olish — 997,000 so'm
              </Button>
            </Link>
          </motion.div>
        </div>

        {/* Organization / University CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mx-auto mt-10 max-w-6xl"
        >
          <div className="flex flex-col items-center justify-between gap-6 rounded-2xl border border-border bg-gradient-to-r from-primary/5 via-card to-accent/5 p-8 md:flex-row md:gap-8 md:p-10">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                <Building2 className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="text-xl font-bold">Universitet va tashkilotlar uchun</h3>
                <p className="mt-1 max-w-xl text-sm text-muted-foreground">
                  Maxsus korporativ taklif: cheksiz hisoblar, hisobotlar va shartnoma asosida ishlash.
                  Telefon, tashkilot nomi va pochtangizni qoldiring — o'zim aloqaga chiqaman.
                </p>
              </div>
            </div>
            <Link to="/organization" className="shrink-0 md:ml-auto">
              <Button size="lg" variant="outline" className="gap-2">
                Aloqaga chiqish uchun ariza qoldirish
              </Button>
            </Link>
          </div>
          <p className="mt-6 text-center text-sm text-muted-foreground">
            To'lov Payme yoki Click orqali — tez va xavfsiz
          </p>
        </motion.div>

        {/* Humanizer Plans */}
        <div className="mt-20 mb-10 text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            <Wand2 className="h-3.5 w-3.5" />
            YANGI: AI Humanizer
          </div>
          <h2 className="mb-3 text-3xl font-bold md:text-4xl">
            AI matnni inson yozganga aylantiring
          </h2>
          <p className="mx-auto max-w-2xl text-muted-foreground">
            ChatGPT, Gemini, Claude yozgan matnni tabiiy va aniqlanmaydigan qilamiz.
            Mazmun saqlanadi — faqat uslub o'zgaradi.
          </p>
        </div>

        <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="relative flex flex-col rounded-2xl border border-border bg-card p-8"
          >
            <div className="mb-6 text-center">
              <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                <Wand2 className="h-5 w-5 text-primary" />
              </div>
              <h3 className="text-lg font-semibold">Humanizer — so'z bo'yicha</h3>
              <p className="mt-1 text-sm text-muted-foreground">Faqat kerakli miqdorda to'lov</p>
              <div className="mt-4">
                <span className="text-4xl font-bold">5,000</span>
                <span className="text-muted-foreground"> so'm / 1,000 so'z</span>
              </div>
              <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-success/10 px-3 py-1 text-xs font-semibold text-success">
                Misol: 3,000 so'z = 15,000 so'm
              </div>
            </div>
            <ul className="mb-6 flex-1 space-y-3">
              {humanizerSingleFeatures.map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm">
                  <Check className="h-4 w-4 text-success" />
                  {f}
                </li>
              ))}
            </ul>
            <Link to="/humanize">
              <Button variant="outline" className="w-full">
                Humanizer'ga o'tish
              </Button>
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="relative flex flex-col rounded-2xl border-2 border-primary bg-primary/[0.03] p-8 shadow-lg shadow-primary/10"
          >
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-0.5 text-xs font-medium text-primary-foreground">
              ⭐ Foydali
            </div>
            <div className="mb-6 text-center">
              <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-primary/15">
                <Sparkles className="h-5 w-5 text-primary" />
              </div>
              <h3 className="text-lg font-semibold">Humanizer Ustoz — oylik</h3>
              <p className="mt-1 text-sm text-muted-foreground">Kuniga 10 marta humanize</p>
              <div className="mt-4 flex items-baseline justify-center gap-2">
                <span className="text-lg text-muted-foreground line-through">297,000</span>
                <span className="text-4xl font-bold text-primary">197,000</span>
                <span className="text-muted-foreground"> UZS / oy</span>
              </div>
              <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-destructive/10 px-3 py-1 text-xs font-semibold text-destructive">
                🔥 29× arzon — 1 humanize atigi ~657 so'm
              </div>
            </div>
            <ul className="mb-6 flex-1 space-y-3">
              {humanizerProFeatures.map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm">
                  <Check className="h-4 w-4 text-success" />
                  {f}
                </li>
              ))}
            </ul>
            <Link to="/check?plan=humanize-monthly">
              <Button className="w-full">Humanizer Ustoz — 197,000 so'm</Button>
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default PricingSection;
