import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FileText, Clock, Eye, CreditCard, Wallet, Award, Wand2, Copy, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";

interface CheckRecord {
  id: string;
  file_name: string;
  doc_type: string;
  originality_percent: number | null;
  ai_percent: number | null;
  price: number;
  created_at: string;
  certificate_url?: string | null;
}

interface HumanizeRecord {
  id: string;
  original_text: string;
  humanized_text: string;
  style: string;
  language: string;
  word_count: number;
  price: number;
  created_at: string;
}

interface PaymentRecord {
  id: string;
  amount: number; // in tiyin or UZS depending on source
  created_at: string;
  source: "payme" | "card";
  status: string;
  card_last4?: string | null;
}

const docTypeLabels: Record<string, string> = {
  course: "Kurs ishi",
  diploma: "Diplom / Dissertatsiya",
  other: "Boshqa",
};

const HistoryPage = () => {
  const { user } = useAuth();
  const [checks, setChecks] = useState<CheckRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [humanizes, setHumanizes] = useState<HumanizeRecord[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [paidChecks, setPaidChecks] = useState<number>(0);
  const [subscriptionTier, setSubscriptionTier] = useState<string | null>(null);
  const [subscriptionExpiresAt, setSubscriptionExpiresAt] = useState<string | null>(null);
  const [dailyUsed, setDailyUsed] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [checksRes, paymeRes, receiptsRes, profileRes, humanizeRes] = await Promise.all([
        supabase
          .from("check_history")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("payme_transactions")
          .select("id, amount, created_at, state")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("verified_receipts")
          .select("id, amount, created_at, card_last4")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("profiles")
          .select("paid_checks, subscription_tier, subscription_expires_at, daily_check_count, daily_check_date")
          .eq("user_id", user.id)
          .maybeSingle(),
        supabase
          .from("humanize_history")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
      ]);

      setChecks(checksRes.data ?? []);
      setHumanizes(humanizeRes.data ?? []);
      const prof: any = profileRes.data ?? {};
      setPaidChecks(Number(prof.paid_checks ?? 0));
      setSubscriptionTier(prof.subscription_tier ?? null);
      setSubscriptionExpiresAt(prof.subscription_expires_at ?? null);
      const todayTashkent = new Date(
        new Date().toLocaleString("en-US", { timeZone: "Asia/Tashkent" }),
      ).toISOString().slice(0, 10);
      const used = prof.daily_check_date === todayTashkent ? Number(prof.daily_check_count ?? 0) : 0;
      setDailyUsed(used);

      const paymePayments: PaymentRecord[] = (paymeRes.data ?? [])
        .filter((t: any) => t.state === 2) // 2 = performed/paid
        .map((t: any) => ({
          id: t.id,
          amount: Math.round(Number(t.amount) / 100), // tiyin → so'm
          created_at: t.created_at,
          source: "payme" as const,
          status: "To'langan",
        }));

      const cardPayments: PaymentRecord[] = (receiptsRes.data ?? []).map((r: any) => ({
        id: r.id,
        amount: Number(r.amount ?? 0),
        created_at: r.created_at,
        source: "card" as const,
        status: "Tasdiqlangan",
        card_last4: r.card_last4,
      }));

      const all = [...paymePayments, ...cardPayments].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      setPayments(all);
      setLoading(false);
    })();
  }, [user]);

  const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
  const subscriptionActive =
    !!subscriptionExpiresAt && new Date(subscriptionExpiresAt).getTime() > Date.now();
  // Per-tier daily limits (single source of truth on the frontend)
  const TIER_DAILY_LIMITS: Record<string, number> = {
    teacher: 10, // Ustoz — oylik
    yearly: 10,  // Ustoz PRO — yillik
  };
  const TIER_LABELS: Record<string, string> = {
    teacher: "Ustoz — oylik obuna",
    yearly: "Ustoz PRO — yillik obuna",
  };
  const activeTier = subscriptionActive ? (subscriptionTier ?? "teacher") : null;
  const dailyLimit = activeTier ? (TIER_DAILY_LIMITS[activeTier] ?? 10) : 0;
  const dailyRemaining = Math.max(0, dailyLimit - dailyUsed);
  const tierLabel = activeTier ? (TIER_LABELS[activeTier] ?? "Ustoz obunasi") : "";

  return (
    <div className="min-h-screen flex flex-col">
      <SEO
        title="Profil va tekshiruvlar tarixi — antiplagiat-edu.uz"
        description="Avvalgi plagiat va AI tekshiruvlaringizni, sertifikatlar va to'lovlar tarixini bir joyda ko'ring."
        path="/history"
      />
      <Navbar />
      <main className="flex-1 py-12">
        <div className="container max-w-2xl">
          <h1 className="mb-8 text-2xl font-bold text-center">Profil va tarix</h1>

          {/* Profile tariff banner */}
          {!loading && (
            <div className={`mb-6 rounded-2xl border-2 p-5 ${subscriptionActive ? "border-primary/40 bg-primary/5" : "border-border bg-secondary/30"}`}>
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <p className={`text-sm font-semibold ${subscriptionActive ? "text-primary" : "text-muted-foreground"}`}>
                    {subscriptionActive ? `⭐ ${tierLabel} faol` : "Profil · faol Ustoz tarifi yo'q"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Amal qilish muddati: {subscriptionActive ? new Date(subscriptionExpiresAt!).toLocaleString("uz") : "—"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Kunlik limit: <span className="font-semibold text-foreground">{dailyLimit} ta</span> tekshiruv
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">Bugun qoldi</p>
                  <p className="text-2xl font-bold text-primary">
                    {dailyRemaining}<span className="text-sm text-muted-foreground"> / {dailyLimit}</span>
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    Ishlatilgan: {dailyUsed}
                  </p>
                </div>
              </div>
              {/* Progress bar */}
              <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-primary/10">
                <div
                  className="h-full bg-primary transition-all"
                  style={{ width: `${dailyLimit ? Math.min(100, (dailyUsed / dailyLimit) * 100) : 0}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground">
                Limit har kuni Toshkent vaqti bo'yicha 00:00 da yangilanadi.
              </p>
            </div>
          )}

          {/* Account summary */}
          {!loading && (
            <div className="mb-8 grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-border bg-secondary/30 p-4 text-center">
                <p className="text-xs text-muted-foreground mb-1">Qoldiq tekshiruvlar</p>
                <p className="text-2xl font-bold text-primary">{paidChecks}</p>
              </div>
              <div className="rounded-xl border border-border bg-secondary/30 p-4 text-center">
                <p className="text-xs text-muted-foreground mb-1">Jami to'lovlar</p>
                <p className="text-2xl font-bold">{payments.length}</p>
              </div>
              <div className="rounded-xl border border-border bg-secondary/30 p-4 text-center">
                <p className="text-xs text-muted-foreground mb-1">Jami summa</p>
                <p className="text-2xl font-bold">{totalPaid.toLocaleString()}</p>
                <p className="text-[10px] text-muted-foreground">UZS</p>
              </div>
            </div>
          )}

          {/* Payments history */}
          {!loading && payments.length > 0 && (
            <div className="mb-10">
              <h2 className="mb-4 text-lg font-semibold">To'lovlar tarixi</h2>
              <div className="space-y-2">
                {payments.map((p) => (
                  <div
                    key={`${p.source}-${p.id}`}
                    className="flex items-center justify-between rounded-xl border border-border p-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {p.source === "payme" ? (
                        <Wallet className="h-5 w-5 shrink-0 text-success" />
                      ) : (
                        <CreditCard className="h-5 w-5 shrink-0 text-primary" />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-medium">
                          {p.source === "payme" ? "Payme orqali" : "Karta orqali"}
                          {p.card_last4 ? ` ····${p.card_last4}` : ""}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(p.created_at).toLocaleString("uz")} · {p.status}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold">{p.amount.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">UZS</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <h2 className="mb-4 text-lg font-semibold">Tekshiruvlar tarixi</h2>

          {loading ? (
            <div className="text-center text-muted-foreground py-12">Yuklanmoqda...</div>
          ) : checks.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="rounded-xl border border-border p-12 text-center"
            >
              <Clock className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
              <p className="text-muted-foreground">Hali tekshiruvlar yo'q</p>
            </motion.div>
          ) : (
            <div className="space-y-3">
              {checks.map((c) => (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center justify-between rounded-xl border border-border p-4 hover:border-primary/50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="h-5 w-5 shrink-0 text-primary" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{c.file_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {docTypeLabels[c.doc_type] || c.doc_type} · {new Date(c.created_at).toLocaleDateString("uz")}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    {c.originality_percent !== null && (
                      <div className="text-right">
                        <p className="text-sm font-semibold text-primary">{c.originality_percent}%</p>
                        <p className="text-xs text-muted-foreground">original</p>
                      </div>
                    )}
                    <div className="text-right">
                      <p className="text-sm font-medium">{c.price.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">UZS</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={c.certificate_url || `/verify/${c.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-primary/40 bg-primary/5 px-3 py-2 text-xs font-medium text-primary hover:bg-primary/10"
                        title="Sertifikatni ochish (QR orqali tekshirish sahifasi)"
                      >
                        <Award className="h-3.5 w-3.5" />
                        Sertifikat
                      </a>
                      <Link
                        to={`/verify/${c.id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-xs font-medium text-primary-foreground hover:opacity-90"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Ko'rish
                      </Link>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          {/* Humanize history */}
          <h2 className="mt-10 mb-4 text-lg font-semibold flex items-center gap-2">
            <Wand2 className="h-4 w-4 text-primary" />
            Humanizer tarixi
          </h2>
          {loading ? null : humanizes.length === 0 ? (
            <div className="rounded-xl border border-border p-8 text-center">
              <Wand2 className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Hali humanize qilingan matnlar yo'q</p>
            </div>
          ) : (
            <div className="space-y-3">
              {humanizes.map((h) => {
                const isOpen = expandedId === h.id;
                return (
                  <motion.div
                    key={h.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-xl border border-border p-4 hover:border-primary/50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium line-clamp-2">
                          {h.humanized_text.slice(0, 120)}
                          {h.humanized_text.length > 120 ? "..." : ""}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {h.style} · {h.language.toUpperCase()} · {h.word_count} so'z · {new Date(h.created_at).toLocaleDateString("uz")}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(h.humanized_text);
                            setCopiedId(h.id);
                            setTimeout(() => setCopiedId(null), 1500);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs hover:bg-secondary"
                        >
                          {copiedId === h.id ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                          {copiedId === h.id ? "Nusxalandi" : "Nusxa"}
                        </button>
                        <button
                          onClick={() => setExpandedId(isOpen ? null : h.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          {isOpen ? "Yopish" : "Ko'rish"}
                        </button>
                      </div>
                    </div>
                    {isOpen && (
                      <div className="mt-3 grid gap-3 md:grid-cols-2">
                        <div className="rounded-lg border border-border bg-secondary/30 p-3">
                          <p className="mb-1 text-[10px] uppercase text-muted-foreground">Asl matn</p>
                          <p className="whitespace-pre-wrap text-xs leading-relaxed">{h.original_text}</p>
                        </div>
                        <div className="rounded-lg border border-primary/30 bg-primary/5 p-3">
                          <p className="mb-1 text-[10px] uppercase text-primary">Humanize qilingan</p>
                          <p className="whitespace-pre-wrap text-xs leading-relaxed">{h.humanized_text}</p>
                        </div>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default HistoryPage;
