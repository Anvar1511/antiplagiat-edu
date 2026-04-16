import { motion } from "framer-motion";
import { FileSearch, Bot, Download, Clock, Shield, BarChart3 } from "lucide-react";

const features = [
  {
    icon: FileSearch,
    title: "Plagiat tekshiruvi",
    desc: "Milliardlab manbalar bilan solishtirish. Nusxa ko'chirilgan joylar aniq ko'rsatiladi.",
  },
  {
    icon: Bot,
    title: "AI aniqlash",
    desc: "Sun'iy intellekt tomonidan yozilgan matnni aniqlab, foiz ko'rsatiladi.",
  },
  {
    icon: Download,
    title: "PDF hisobot",
    desc: "To'liq natijalarni PDF formatida yuklab oling va ilova qiling.",
  },
  {
    icon: Clock,
    title: "Tez natija",
    desc: "Faylni yuklang — bir necha daqiqada natija tayyor bo'ladi.",
  },
  {
    icon: Shield,
    title: "Xavfsiz va maxfiy",
    desc: "Fayllaringiz shifrlangan holda saqlanadi va uchinchi shaxslarga uzatilmaydi.",
  },
  {
    icon: BarChart3,
    title: "Batafsil tahlil",
    desc: "Manbalar ro'yxati, xavf darajasi va batafsil statistika.",
  },
];

const FeaturesSection = () => {
  return (
    <section id="features" className="py-20 bg-secondary/30">
      <div className="container">
        <div className="mb-14 text-center">
          <h2 className="mb-3 text-3xl font-bold md:text-4xl">Imkoniyatlar</h2>
          <p className="text-muted-foreground">Ilmiy ishingiz uchun kerakli barcha tekshiruvlar</p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="glass-card rounded-xl p-6 hover-lift"
            >
              <div className="mb-4 inline-flex rounded-lg bg-primary/10 p-3">
                <f.icon className="h-6 w-6 text-primary" />
              </div>
              <h3 className="mb-2 text-lg font-semibold">{f.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
