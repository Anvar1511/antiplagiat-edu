import { motion } from "framer-motion";
import { FileSearch, Bot, Download, Clock, Shield, BarChart3 } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";

const FeaturesSection = () => {
  const { t } = useI18n();
  const features = [
    { icon: FileSearch, title: t("feat.f1.title"), desc: t("feat.f1.desc") },
    { icon: Bot, title: t("feat.f2.title"), desc: t("feat.f2.desc") },
    { icon: Download, title: t("feat.f3.title"), desc: t("feat.f3.desc") },
    { icon: Clock, title: t("feat.f4.title"), desc: t("feat.f4.desc") },
    { icon: Shield, title: t("feat.f5.title"), desc: t("feat.f5.desc") },
    { icon: BarChart3, title: t("feat.f6.title"), desc: t("feat.f6.desc") },
  ];
  return (
    <section id="features" className="py-20 bg-secondary/30">
      <div className="container">
        <div className="mb-14 text-center">
          <h2 className="mb-3 text-3xl font-bold md:text-4xl">{t("feat.title")}</h2>
          <p className="text-muted-foreground">{t("feat.sub")}</p>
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
