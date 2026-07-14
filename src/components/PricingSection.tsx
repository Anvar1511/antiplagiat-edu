import { motion } from "framer-motion";
import { Check, GraduationCap, Sparkles, Building2, Calculator } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/I18nProvider";

const PricingSection = () => {
  const { t } = useI18n();
  const studentFeatures = [t("price.sf1"), t("price.sf2"), t("price.sf3"), t("price.sf4"), t("price.sf5"), t("price.sf6")];
  const ustozFeatures = [t("price.tf1"), t("price.tf2"), t("price.tf3"), t("price.tf4"), t("price.tf5")];
  return (
    <section id="pricing" className="py-20">
      <div className="container">
        <div className="mb-14 text-center">
          <h2 className="mb-3 text-3xl font-bold md:text-4xl">
{t("price.title")}
          </h2>
          <p className="text-muted-foreground">{t("price.sub")}</p>
        </div>

        <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-2">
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
              <h3 className="text-lg font-semibold">{t("price.student")}</h3>
<p className="mt-1 text-sm text-muted-foreground">{t("price.studentSub")}</p>
              <div className="mt-4">
                <span className="text-4xl font-bold">27,000</span>
                <span className="text-muted-foreground"> {t("price.per1")}</span>
              </div>
              <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-success/10 px-3 py-1 text-xs font-semibold text-success">
                {t("price.certFree")}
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
              <Button variant="outline" className="w-full">{t("price.studentCta")}</Button>
            </Link>
          </motion.div>

          {/* Ustoz kalkulyator (oylik/yillik — dinamik narx) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="relative flex flex-col rounded-2xl border-2 border-primary bg-primary/[0.03] p-8 shadow-lg shadow-primary/10"
          >
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-0.5 text-xs font-medium text-primary-foreground">
              {t("price.forTeachers")}
            </div>
            <div className="mb-6 text-center">
              <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-primary/15">
                <Calculator className="h-5 w-5 text-primary" />
              </div>
              <h3 className="text-lg font-semibold">{t("price.teacherTarif")}</h3>
<p className="mt-1 text-sm text-muted-foreground">{t("price.teacherSub")}</p>

              <div className="mt-5 rounded-xl border border-primary/20 bg-background/60 p-4">
                <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
{t("price.example")}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-primary/10 p-3 text-left">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-primary">{t("price.monthly")}</span>
                      <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                        −30%
                      </span>
                    </div>
                    <div className="mt-2 flex items-baseline gap-1">
                      <span className="text-2xl font-extrabold text-primary">189 000</span>
                      <span className="text-[11px] text-muted-foreground">{t("price.perMonth")}</span>
                    </div>
                    <div className="mt-1 text-[10px] text-muted-foreground line-through">
                      270 000 so'm
                    </div>
                  </div>
                  <div className="rounded-lg bg-amber-500/10 p-3 text-left ring-1 ring-amber-500/30">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
{t("price.yearly")}
                      </span>
                      <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        −50%
                      </span>
                    </div>
                    <div className="mt-2 flex items-baseline gap-1">
                      <span className="text-2xl font-extrabold text-amber-600 dark:text-amber-400">
                        1 620 000
                      </span>
                      <span className="text-[11px] text-muted-foreground">{t("price.perYear")}</span>
                    </div>
                    <div className="mt-1 text-[10px] text-muted-foreground">
{t("price.perMonthShort")}
                    </div>
                  </div>
                </div>
                <div className="mt-3 text-[11px] text-muted-foreground">
{t("price.formula")}
                </div>
              </div>
            </div>
            <ul className="mb-6 flex-1 space-y-3">
              {ustozFeatures.map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm">
                  <Check className="h-4 w-4 text-success" />
                  {f}
                </li>
              ))}
            </ul>
            <Link to="/ustoz">
              <Button className="w-full">{t("price.chooseTarif")}</Button>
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
                <h3 className="text-xl font-bold">{t("price.orgTitle")}</h3>
<p className="mt-1 max-w-xl text-sm text-muted-foreground">{t("price.orgSub")}</p>
              </div>
            </div>
            <Link to="/organization" className="shrink-0 md:ml-auto">
              <Button size="lg" variant="outline" className="gap-2">
{t("price.orgCta")}
              </Button>
            </Link>
          </div>
          <p className="mt-6 text-center text-sm text-muted-foreground">
{t("price.securePay")}
          </p>
        </motion.div>

      </div>
    </section>
  );
};

export default PricingSection;
