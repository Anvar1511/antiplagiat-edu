import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { FileCheck, Users, CalendarCheck, ShieldCheck, Scale, EyeOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/i18n/I18nProvider";

// Soxta testimonial'lar o'rniga — HAQIQIY platforma ko'rsatkichlari
// (public_platform_stats RPC) va halollik tamoyillari. Raqamlar bazadan
// jonli olinadi; RPC hali deploy bo'lmagan bo'lsa, faqat tamoyillar ko'rinadi.

const principleDefs = [
  { icon: Scale, tKey: "test.p1t", xKey: "test.p1x" },
  { icon: ShieldCheck, tKey: "test.p2t", xKey: "test.p2x" },
  { icon: EyeOff, tKey: "test.p3t", xKey: "test.p3x" },
];

const TestimonialsSection = () => {
  const { t } = useI18n();
  const [stats, setStats] = useState<{ total_checks: number; total_users: number; checks_this_month: number } | null>(null);

  useEffect(() => {
    (supabase.rpc as unknown as (fn: string) => Promise<{ data: unknown }>)("public_platform_stats")
      .then(({ data }) => {
        const s = data as { total_checks?: number; total_users?: number; checks_this_month?: number } | null;
        if (s && typeof s.total_checks === "number" && s.total_checks > 0) {
          setStats({
            total_checks: s.total_checks,
            total_users: s.total_users ?? 0,
            checks_this_month: s.checks_this_month ?? 0,
          });
        }
      })
      .catch(() => {/* RPC hali yo'q — raqamlarsiz davom etamiz */});
  }, []);

  const fmt = (n: number) => n.toLocaleString("ru-RU");

  return (
    <section className="py-20 bg-secondary/30">
      <div className="container">
        <div className="mb-12 text-center">
          <h2 className="mb-3 text-3xl font-bold md:text-4xl">{t("test.title")}</h2>
          <p className="text-muted-foreground">
            {t("test.sub")}
          </p>
        </div>

        {/* Jonli statistika — faqat real ma'lumot bo'lsa */}
        {stats && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mx-auto mb-10 grid max-w-3xl grid-cols-1 gap-4 sm:grid-cols-3"
          >
            {[
              { icon: FileCheck, value: fmt(stats.total_checks), label: t("test.stat1") },
              { icon: Users, value: fmt(stats.total_users), label: t("test.stat2") },
              { icon: CalendarCheck, value: fmt(stats.checks_this_month), label: t("test.stat3") },
            ].map((s, i) => (
              <div key={i} className="rounded-2xl border border-border bg-card p-6 text-center">
                <s.icon className="mx-auto mb-2 h-5 w-5 text-primary" />
                <p className="text-3xl font-bold tabular-nums">{s.value}</p>
                <p className="mt-1 text-xs text-muted-foreground">{s.label}</p>
              </div>
            ))}
          </motion.div>
        )}

        {/* Halollik tamoyillari */}
        <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-3">
          {principleDefs.map((p, i) => (
            <motion.div
              key={p.tKey}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="rounded-xl border border-border bg-card p-6"
            >
              <div className="mb-3 inline-flex rounded-lg bg-primary/10 p-2.5">
                <p.icon className="h-5 w-5 text-primary" />
              </div>
              <p className="mb-1.5 text-sm font-semibold">{t(p.tKey)}</p>
              <p className="text-sm leading-relaxed text-muted-foreground">{t(p.xKey)}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TestimonialsSection;
