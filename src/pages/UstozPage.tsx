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
import Footer from "@/components/Footer";

const BASE_PRICE_PER_CHECK = 27000; // so'm (1 martalik tekshiruv narxi)

const UstozPage = () => {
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
      toast({ title: "Xato", description: "Payme sozlanmagan. Support'ga yozing.", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    try {
      const plan = `ustoz-${period}:${students}:${checksPer}`;
      const amountTiyin = price * 100;
      const { data: invoice, error: invErr } = await supabase
        .from("payme_invoices")
        .insert({
          user_id: user.id,
          amount: amountTiyin,
          status: "pending",
          plan,
        })
        .select("id")
        .single();
      if (invErr || !invoice) throw new Error("To'lov hisobini yaratib bo'lmadi");

      const callback = `${window.location.origin}/history`;
      const raw = `m=${paymeMerchantId};ac.user_id=${user.id};a=${amountTiyin};c=${callback}`;
      const encoded = btoa(raw);
      const host = paymeSandbox ? "test.paycom.uz" : "checkout.paycom.uz";
      window.location.href = `https://${host}/${encoded}`;
    } catch (e) {
      toast({
        title: "Xato",
        description: e instanceof Error ? e.message : "Xato",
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
              Ustozlar uchun maxsus tarif
            </div>
            <h1 className="text-3xl font-bold md:text-4xl">Ustozlar uchun tarif</h1>
            <p className="mt-2 text-muted-foreground">
              O'quvchilaringiz soni va har biriga necha marta tekshiruv kerakligini tanlang.
              Narx avtomatik hisoblanadi. Oylik obunada <strong>20%</strong>, yillikda esa
              <strong> 50%</strong> chegirma.
            </p>

            <div className="mt-8 rounded-2xl border border-border bg-card p-6 md:p-8">
              {/* Students slider */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <Users className="h-4 w-4 text-primary" />
                    O'quvchilar soni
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
                    Har o'quvchiga tekshiruvlar soni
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
                <div className="mb-2 text-sm font-medium">Muddat</div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setPeriod("monthly")}
                    className={`rounded-xl border-2 p-4 text-left transition ${
                      period === "monthly"
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/40"
                    }`}
                  >
                    <div className="text-sm font-semibold">Oylik — 30 kun</div>
                    <div className="mt-1 text-xs text-muted-foreground">30% chegirma</div>
                    <div className="mt-2 text-lg font-bold">{fmt(monthlyPrice)} so'm</div>
                    <div className="mt-0.5 text-[11px] text-muted-foreground">
                      oyiga {fmt(monthlyPrice)} so'm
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
                    <div className="text-sm font-semibold">Yillik — 365 kun</div>
                    <div className="mt-1 text-xs text-muted-foreground">50% chegirma</div>
                    <div className="mt-2 text-lg font-bold">{fmt(yearlyPrice)} so'm</div>
                    <div className="mt-0.5 text-[11px] text-success">
                      oyiga atigi {fmt(Math.round(yearlyPrice / 12))} so'm
                    </div>
                  </button>
                </div>
              </div>

              {/* Summary */}
              <div className="mt-8 rounded-xl border border-primary/30 bg-primary/5 p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-primary">
                  <Calculator className="h-4 w-4" />
                  Hisob-kitob
                </div>
                <div className="mt-3 space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Asosiy narx (o'quvchi × tekshiruv × 27,000):</span>
                    <span className="font-medium">{fmt(base)} so'm</span>
                  </div>
                  {period === "monthly" ? (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Chegirma (30%):</span>
                      <span className="font-medium text-success">
                        −{fmt(base - price)} so'm
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">12 oy uchun (× 12):</span>
                        <span className="font-medium">{fmt(base * 12)} so'm</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Yillik chegirma (50%):</span>
                        <span className="font-medium text-success">
                          −{fmt(base * 12 - price)} so'm
                        </span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between border-t border-border pt-2 text-base">
                    <span className="font-semibold">To'lov summasi:</span>
                    <span className="font-bold text-primary">{fmt(price)} so'm</span>
                  </div>
                  <div className="flex justify-between pt-1">
                    <span className="text-muted-foreground">Jami tekshiruvlar limiti:</span>
                    <span className="font-medium">
                      {fmt(totalLimit)} ta ({days} kun)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">1 tekshiruv narxi:</span>
                    <span className="font-medium">{fmt(perCheck)} so'm</span>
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
                    Payme'ga yo'naltirilmoqda...
                  </>
                ) : (
                  <>Payme orqali to'lash — {fmt(price)} so'm</>
                )}
              </Button>
              <p className="mt-3 text-center text-xs text-muted-foreground">
                To'lov faqat Payme orqali qabul qilinadi. Muvaffaqiyatli to'lovdan so'ng
                limitingiz avtomatik faollashadi.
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