import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Calculator, Users, FileCheck, Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import Navbar from "@/components/Navbar";
import { useI18n } from "@/i18n/I18nProvider";
import Footer from "@/components/Footer";

const BASE_PRICE_PER_CHECK = 27000; // so'm (1 martalik tekshiruv narxi)

const UstozPage = () => {
  const { t } = useI18n();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [students, setStudents] = useState<number>(20);
  const [checksPer, setChecksPer] = useState<number>(2);
  const [period, setPeriod] = useState<"monthly" | "yearly">("monthly");
  const [submitting, setSubmitting] = useState(false);
  const [paymeMerchantId, setPaymeMerchantId] = useState<string>("");
  const [paymeSandbox, setPaymeSandbox] = useState<boolean>(false);

  useEffect(() => {
    if (!authLoading && !user) navigate("/login?redirect=/ustoz");
  }, [authLoading, user, navigate]);

  useEffect(() => {
    supabase
      .from("app_settings")
      .select("key, value")
      .in("key", ["payme_merchant_id", "payme_use_sandbox"])
      .then(({ data }) => {
        for (const row of data || []) {
          if (row.key === "payme_merchant_id" && typeof row.value === "string") setPaymeMerchantId(row.value);
          else if (row.key === "payme_use_sandbox") setPaymeSandbox(row.value === true);
        }
      });
  }, []);

  const base = students * checksPer * BASE_PRICE_PER_CHECK;
  // Oylik: 1 oy uchun, 30% chegirma
  const monthlyPrice = Math.round(base * 0.7);
  // Yillik: 12 oy uchun, 50% chegirma (oyiga hisoblaganda oylikdan arzon)
  const yearlyPrice = Math.round(base * 12 * 0.5);
  const price = period === "monthly" ? monthlyPrice : yearlyPrice;
  const totalLimit = useMemo(
    () => students * checksPer * (period === "yearly" ? 12 : 1),
    [students, checksPer, period],
  );
  const days = period === "yearly" ? 365 : 30;
  const perCheck = totalLimit > 0 ? Math.round(price / totalLimit) : 0;

  const submit = async () => {
    if (!user) return;
    if (!paymeMerchantId) {
      toast({ title: t("ust.errTitle"), description: t("ust.errPayme"), variant: "destructive" });
      return;
    }
    setSubmitting(true);
    try {
      const plan = `ustoz-${period}:${students}:${checksPer}`;
      // XAV-05: narxni server hisoblaydi (plan_price_tiyin). Mijozdagi
      // hisob faqat ko'rsatish uchun — to'lovga serverdan qaytgan summa
      // ishlatiladi, shunda ikkalasi hech qachon farq qilmaydi.
      const { data: invRows, error: invErr } = await (
        supabase.rpc as unknown as (
          fn: string,
          a: Record<string, unknown>,
        ) => Promise<{ data: Array<{ id: string; amount: number }> | null; error: unknown }>
      )("create_payme_invoice", { _plan: plan });
      const invoice = Array.isArray(invRows) ? invRows[0] : null;
      if (invErr || !invoice) throw new Error(t("ust.errInvoice"));
      const amountTiyin = Number(invoice.amount);

      const callback = `${window.location.origin}/history`;
      const raw = `m=${paymeMerchantId};ac.user_id=${user.id};a=${amountTiyin};c=${callback}`;
      const encoded = btoa(raw);
      const host = paymeSandbox ? "test.paycom.uz" : "checkout.paycom.uz";
      window.location.href = `https://${host}/${encoded}`;
    } catch (e) {
      toast({
        title: t("ust.errTitle"),
        description: e instanceof Error ? e.message : t("ust.errTitle"),
        variant: "destructive",
      });
      setSubmitting(false);
    }
  };

  const fmt = (n: number) => n.toLocaleString("uz-UZ");

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 py-10">
        <div className="container max-w-3xl">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              {t("ust.badge")}
            </div>
            <h1 className="text-3xl font-bold md:text-4xl">{t("ust.title")}</h1>
            <p className="mt-2 text-muted-foreground">
              {t("ust.subtitle")} {t("ust.subtitleDisc")}
            </p>

            <div className="mt-8 rounded-2xl border border-border bg-card p-6 md:p-8">
              {/* Students slider */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <Users className="h-4 w-4 text-primary" />
                    {t("ust.students")}
                  </label>
                  <span className="rounded-lg bg-primary/10 px-3 py-1 text-lg font-bold text-primary">
                    {students}
                  </span>
                </div>
                <Slider
                  value={[students]}
                  min={1}
                  max={200}
                  step={1}
                  onValueChange={(v) => setStudents(v[0])}
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>1</span>
                  <span>200</span>
                </div>
              </div>

              {/* Checks per student slider */}
              <div className="mt-8 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <FileCheck className="h-4 w-4 text-primary" />
                    {t("ust.checksPerLong")}
                  </label>
                  <span className="rounded-lg bg-primary/10 px-3 py-1 text-lg font-bold text-primary">
                    {checksPer}
                  </span>
                </div>
                <Slider
                  value={[checksPer]}
                  min={1}
                  max={10}
                  step={1}
                  onValueChange={(v) => setChecksPer(v[0])}
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>1</span>
                  <span>10</span>
                </div>
              </div>

              {/* Period toggle */}
              <div className="mt-8">
                <div className="mb-2 text-sm font-medium">{t("ust.term")}</div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setPeriod("monthly")}
                    className={`rounded-xl border-2 p-4 text-left transition ${
                      period === "monthly"
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/40"
                    }`}
                  >
                    <div className="text-sm font-semibold">{t("ust.monthly")}</div>
                    <div className="mt-1 text-xs text-muted-foreground">{t("ust.disc30short")}</div>
                    <div className="mt-2 text-lg font-bold">{fmt(monthlyPrice)} {t("ust.som")}</div>
                    <div className="mt-0.5 text-[11px] text-muted-foreground">
                      {t("ust.perMonth")} {fmt(monthlyPrice)} {t("ust.som")}
                    </div>
                  </button>
                  <button
                    onClick={() => setPeriod("yearly")}
                    className={`rounded-xl border-2 p-4 text-left transition ${
                      period === "yearly"
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/40"
                    }`}
                  >
                    <div className="text-sm font-semibold">{t("ust.yearly")}</div>
                    <div className="mt-1 text-xs text-muted-foreground">{t("ust.disc50short")}</div>
                    <div className="mt-2 text-lg font-bold">{fmt(yearlyPrice)} {t("ust.som")}</div>
                    <div className="mt-0.5 text-[11px] text-success">
                      {t("ust.perMonthOnly")} {fmt(Math.round(yearlyPrice / 12))} {t("ust.som")}
                    </div>
                  </button>
                </div>
              </div>

              {/* Summary */}
              <div className="mt-8 rounded-xl border border-primary/30 bg-primary/5 p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-primary">
                  <Calculator className="h-4 w-4" />
                  {t("ust.calc")}
                </div>
                <div className="mt-3 space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t("ust.basePrice")}</span>
                    <span className="font-medium">{fmt(base)} {t("ust.som")}</span>
                  </div>
                  {period === "monthly" ? (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t("ust.discount30")}</span>
                      <span className="font-medium text-success">
                        −{fmt(base - price)} {t("ust.som")}
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{t("ust.for12")}</span>
                        <span className="font-medium">{fmt(base * 12)} {t("ust.som")}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{t("ust.discount50")}</span>
                        <span className="font-medium text-success">
                          −{fmt(base * 12 - price)} {t("ust.som")}
                        </span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between border-t border-border pt-2 text-base">
                    <span className="font-semibold">{t("ust.total")}</span>
                    <span className="font-bold text-primary">{fmt(price)} {t("ust.som")}</span>
                  </div>
                  <div className="flex justify-between pt-1">
                    <span className="text-muted-foreground">{t("ust.limit")}</span>
                    <span className="font-medium">
                      {fmt(totalLimit)} {t("ust.pieces")} ({days} {t("ust.days")})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t("ust.perCheck")}</span>
                    <span className="font-medium">{fmt(perCheck)} {t("ust.som")}</span>
                  </div>
                </div>
              </div>

              <Button
                size="lg"
                className="mt-6 w-full"
                onClick={submit}
                disabled={submitting || authLoading || !user}
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t("ust.redirecting")}
                  </>
                ) : (
                  <>{t("ust.payVia")} — {fmt(price)} {t("ust.som")}</>
                )}
              </Button>
              <p className="mt-3 text-center text-xs text-muted-foreground">
                {t("ust.payNote")}
              </p>
            </div>
          </motion.div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default UstozPage;