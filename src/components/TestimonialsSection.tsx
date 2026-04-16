import { motion } from "framer-motion";
import { Star } from "lucide-react";

const testimonials = [
  {
    name: "Sardor A.",
    role: "Magistrant, TATU",
    text: "Diplom ishimni topshirishdan oldin tekshirdim. Juda qulay va tez ishlaydi!",
  },
  {
    name: "Madina K.",
    role: "Talaba, O'zMU",
    text: "AI tekshiruvi juda foydali bo'ldi. Ilmiy rahbarim ham mamnun bo'ldi.",
  },
  {
    name: "Jasur T.",
    role: "PhD tadqiqotchi",
    text: "Maqolalarimni har doim shu platformada tekshiraman. Ishonchli natijalar.",
  },
];

const TestimonialsSection = () => {
  return (
    <section className="py-20 bg-secondary/30">
      <div className="container">
        <div className="mb-14 text-center">
          <h2 className="mb-3 text-3xl font-bold md:text-4xl">Foydalanuvchilar fikri</h2>
          <p className="text-muted-foreground">Talabalar va tadqiqotchilar tajribasi</p>
        </div>

        <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-3">
          {testimonials.map((t, i) => (
            <motion.div
              key={t.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="rounded-xl border border-border bg-card p-6"
            >
              <div className="mb-3 flex gap-1">
                {[...Array(5)].map((_, j) => (
                  <Star key={j} className="h-4 w-4 fill-warning text-warning" />
                ))}
              </div>
              <p className="mb-4 text-sm leading-relaxed text-muted-foreground">"{t.text}"</p>
              <div>
                <p className="text-sm font-semibold">{t.name}</p>
                <p className="text-xs text-muted-foreground">{t.role}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TestimonialsSection;
