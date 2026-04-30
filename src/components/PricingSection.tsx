import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const features = [
  "Plagiat tekshiruvi",
  "AI aniqlash",
  "Batafsil manbalar ro'yxati",
  "PDF hisobot va sertifikat",
  "Xavf darajasi",
  "Barcha hujjat turlari uchun",
];

const PricingSection = () => {
  return (
    <section id="pricing" className="py-20">
      <div className="container">
        <div className="mb-14 text-center">
          <h2 className="mb-3 text-3xl font-bold md:text-4xl">
            27 000 so'm — sertifikat <span className="text-success">BEPUL</span> 🎁
          </h2>
          <p className="text-muted-foreground">
            Plagiat + AI tekshiruvi uchun bitta narx. QR-kodli rasmiy sertifikat — sovg'a!
          </p>
        </div>

        <div className="mx-auto max-w-md">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="relative rounded-2xl border border-primary bg-primary/[0.02] p-8 shadow-lg shadow-primary/10"
          >
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-0.5 text-xs font-medium text-primary-foreground">
              Maxsus taklif
            </div>
            <div className="mb-6 text-center">
              <h3 className="text-lg font-semibold">To'liq tekshiruv</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Plagiat + AI tekshiruvi · Sertifikat BEPUL
              </p>
              <div className="mt-4">
                <span className="text-4xl font-bold">27,000</span>
                <span className="text-muted-foreground"> UZS</span>
              </div>
              <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-success/10 px-3 py-1 text-xs font-semibold text-success">
                🎁 Rasmiy sertifikat — BEPUL sovg'a
              </div>
            </div>
            <ul className="mb-6 space-y-3">
              {features.map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm">
                  <Check className="h-4 w-4 text-success" />
                  {f}
                </li>
              ))}
            </ul>
            <Link to="/check">
              <Button className="w-full">Hoziroq tekshirish va bepul sertifikat olish</Button>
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
