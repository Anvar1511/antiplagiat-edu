import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, FileCheck, ShieldCheck, Database, Bot } from "lucide-react";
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
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-sm font-medium text-primary">
            <ShieldCheck className="h-4 w-4" />
            Plagiat + AI aniqlash + QR-tasdiqli sertifikat — bitta tekshiruvda
          </div>

          <h1 className="mb-6 text-4xl leading-tight tracking-tight md:text-6xl">
            Ilmiy ishingizni{" "}
            <span className="text-gradient">xalqaro standartda</span> tekshiring
          </h1>

          <p className="mb-4 text-lg text-muted-foreground md:text-xl">
            Kurs ishi, BMI, dissertatsiya va maqolalar 19 modul bo'yicha tahlil
            qilinadi: plagiat, parafraza, tarjima ko'chirmasi va{" "}
            <strong className="text-foreground">AI (ChatGPT, Gemini, Claude)</strong>{" "}
            yozgan matn — hammasi bitta hisobotda.
          </p>
          <p className="mb-10 text-base text-muted-foreground">
            Narxi <strong className="text-foreground">27 000 so'm</strong> — batafsil PDF hisobot va
            QR kod orqali tasdiqlanadigan rasmiy sertifikat narxga kiradi.
          </p>

          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link to="/check">
              <Button size="lg" className="gap-2 px-8 text-base">
                <FileCheck className="h-5 w-5" />
                Tekshirishni boshlash
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <a href="#how-it-works">
              <Button variant="outline" size="lg" className="text-base">
                Qanday ishlaydi?
              </Button>
            </a>
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Database className="h-3.5 w-3.5 text-primary" />
              1+ mlrd hujjat bazasi
            </div>
            <div className="flex items-center gap-2">
              <Bot className="h-3.5 w-3.5 text-primary" />
              AI matn tahlili
            </div>
            <div className="flex items-center gap-2">
              <FileCheck className="h-3.5 w-3.5 text-success" />
              QR-tasdiqli sertifikat
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default HeroSection;
