import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, FileCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

const HeroSection = () => {
  return (
    <section className="relative overflow-hidden py-20 md:py-32">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />
      <div className="container relative">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mx-auto max-w-3xl text-center"
        >
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-secondary px-4 py-1.5 text-sm text-muted-foreground">
            <Sparkles className="h-4 w-4 text-primary" />
            Plagiat + AI (ChatGPT) aniqlash — bir joyda
          </div>

          <h1 className="mb-6 text-4xl font-extrabold leading-tight tracking-tight md:text-6xl">
            Plagiat tekshirish va{" "}
            <span className="text-gradient">AI matn aniqlash</span>{" "}
            — O'zbekistonda №1
          </h1>

          <p className="mb-4 text-lg text-muted-foreground md:text-xl">
            Bizning antiplagiat tizimi nafaqat <strong className="text-foreground">plagiatni</strong> topadi,
            balki matn <strong className="text-foreground">sun'iy intellekt (ChatGPT, Gemini, Claude)</strong> tomonidan
            yozilganligini ham aniqlaydi.
          </p>
          <p className="mb-10 text-base text-muted-foreground">
            Kurs ishi, diplom, dissertatsiya yoki ilmiy maqolangizni yuklang — 2 daqiqada natija va rasmiy sertifikat.
          </p>

          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link to="/check">
              <Button size="lg" className="gap-2 px-8 text-base">
                <FileCheck className="h-5 w-5" />
                Hozir tekshirish
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <a href="#pricing">
              <Button variant="outline" size="lg" className="text-base">
                Narxlarni ko'rish
              </Button>
            </a>
          </div>

          <div className="mt-12 flex items-center justify-center gap-8 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-success" />
              5,000+ tekshiruvlar
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-success" />
              99% aniqlik
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-success" />
              Tez natija
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default HeroSection;
