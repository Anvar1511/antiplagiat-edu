import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const plans = [
  {
    name: "Boshqa ishlar",
    desc: "Esse, slayd, tezis, maqola",
    price: "20,000",
    features: ["Plagiat tekshiruvi", "Manbalar ro'yxati", "PDF hisobot", "Xavf darajasi"],
    popular: false,
  },
  {
    name: "Kurs ishi",
    desc: "Kurs ishlari uchun to'liq tekshiruv",
    price: "30,000",
    features: ["Plagiat tekshiruvi", "AI aniqlash", "Manbalar ro'yxati", "PDF hisobot", "Xavf darajasi"],
    popular: true,
  },
  {
    name: "Diplom / Dissertatsiya",
    desc: "Diplom va dissertatsiyalar uchun",
    price: "45,000",
    features: ["Plagiat tekshiruvi", "AI aniqlash", "Batafsil manbalar", "PDF hisobot", "Xavf darajasi", "Ustuvor navbat"],
    popular: false,
  },
];

const PricingSection = () => {
  return (
    <section id="pricing" className="py-20">
      <div className="container">
        <div className="mb-14 text-center">
          <h2 className="mb-3 text-3xl font-bold md:text-4xl">Narxlar</h2>
          <p className="text-muted-foreground">Oddiy va tushunarli narx siyosati</p>
        </div>

        <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-3">
          {plans.map((plan, i) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className={`relative rounded-2xl border p-6 ${
                plan.popular
                  ? "border-primary bg-primary/[0.02] shadow-lg shadow-primary/10"
                  : "border-border"
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-0.5 text-xs font-medium text-primary-foreground">
                  Ommabop
                </div>
              )}
              <div className="mb-6">
                <h3 className="text-lg font-semibold">{plan.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{plan.desc}</p>
                <div className="mt-4">
                  <span className="text-3xl font-bold">{plan.price}</span>
                  <span className="text-muted-foreground"> UZS</span>
                </div>
              </div>
              <ul className="mb-6 space-y-3">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm">
                    <Check className="h-4 w-4 text-success" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link to="/check">
                <Button className="w-full" variant={plan.popular ? "default" : "outline"}>
                  Tekshirish
                </Button>
              </Link>
            </motion.div>
          ))}
        </div>

        <div className="mt-10 text-center">
          <p className="text-sm text-muted-foreground">
            🎁 Birinchi AI tekshiruvi <strong>BEPUL</strong> — har bir foydalanuvchi uchun
          </p>
        </div>
      </div>
    </section>
  );
};

export default PricingSection;
