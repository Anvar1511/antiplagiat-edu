import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, FileCheck, Sparkles, Bot } from "lucide-react";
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
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-success/30 bg-success/10 px-4 py-1.5 text-sm font-medium text-success">
            <Bot className="h-4 w-4" />
            YANGILIK: ChatGPT, Gemini, Claude matnlarini 99% aniqlik bilan fosh qilamiz
          </div>

          <h1 className="mb-6 text-4xl font-extrabold leading-tight tracking-tight md:text-6xl">
            Plagiat va <span className="text-gradient">sun'iy intellekt</span> yozgan matnni{" "}
            soniyalarda aniqlaymiz — <span className="text-success">SERTIFIKAT mutlaqo BEPUL</span>
          </h1>

          <p className="mb-4 text-lg text-muted-foreground md:text-xl">
            O'zbekistondagi <strong className="text-foreground">yagona platforma</strong>, qaysiki{" "}
            <strong className="text-primary">ChatGPT, Gemini, Claude va DeepSeek</strong> tomonidan yozilgan
            har bir jumlani topib beradi. Plagiat tekshiruvi esa shunchaki bonus.
          </p>
          <p className="mb-10 text-base text-muted-foreground">
            Atigi <strong className="text-foreground">27 000 so'm</strong> — AI + plagiat tekshiruvi,
            QR-kodli rasmiy <strong className="text-success">sertifikat esa sovg'a! 🎁</strong>
          </p>

          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link to="/check">
              <Button size="lg" className="gap-2 px-8 text-base">
                <Bot className="h-5 w-5" />
                Hoziroq tekshirib ko'ring
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <a href="#pricing">
              <Button variant="outline" size="lg" className="text-base">
                Qanday ishlaydi?
              </Button>
            </a>
          </div>

          <div className="mt-12 flex items-center justify-center gap-8 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Bot className="h-3.5 w-3.5 text-primary" />
              ChatGPT/Gemini/Claude
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-success" />
              99% AI aniqlik
            </div>
            <div className="flex items-center gap-2">
              <FileCheck className="h-3.5 w-3.5 text-success" />
              Sertifikat bepul
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default HeroSection;
