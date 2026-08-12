import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, FileCheck, ShieldCheck, Database, Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/I18nProvider";

const HeroSection = () => {
  const { t } = useI18n();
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
            {t("hero.badge")}
          </div>

          <h1 className="mb-6 text-4xl leading-tight tracking-tight md:text-6xl">
            {t("hero.title1")}{" "}
            <span className="text-gradient">{t("hero.title2")}</span> {t("hero.title3")}
          </h1>

          <p className="mb-4 text-lg text-muted-foreground md:text-xl">
            {t("hero.sub1")}{" "}
            <strong className="text-foreground">{t("hero.sub1b")}</strong>{" "}
            {t("hero.sub1c")}
          </p>
          <p className="mb-10 text-base text-muted-foreground">
            {t("hero.sub2a")} <strong className="text-foreground">{t("hero.sub2b")}</strong> {t("hero.sub2c")}
          </p>

          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link to="/check">
              <Button size="lg" className="gap-2 px-8 text-base">
                <FileCheck className="h-5 w-5" />
                {t("hero.cta")}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <a href="#how-it-works">
              <Button variant="outline" size="lg" className="text-base">
                {t("hero.how")}
              </Button>
            </a>
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Database className="h-3.5 w-3.5 text-primary" />
              {t("hero.stat1")}
            </div>
            <div className="flex items-center gap-2">
              <Bot className="h-3.5 w-3.5 text-primary" />
              {t("hero.stat2")}
            </div>
            <div className="flex items-center gap-2">
              <FileCheck className="h-3.5 w-3.5 text-success" />
              {t("hero.stat3")}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default HeroSection;
