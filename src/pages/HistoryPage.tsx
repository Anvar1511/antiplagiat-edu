import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  FileText, Clock, Eye, CreditCard, Wallet, Wand2, ShieldCheck,
  User, Phone, Calendar, TrendingUp, Bot, Sparkles, Crown, Copy, Check, Award, Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { generateCertificate, getDocTypeLabel, extractTopicFromFileName } from "@/lib/generateCertificate";

interface CheckRecord {
  id: string;
  file_name: string;
  doc_type: string;
  originality_percent: number | null;
  ai_percent: number | null;
  price: number;
  created_at: string;
}

interface PaymentRecord {
  id: string;
  amount: number;
  created_at: string;
  source: "payme" | "card";
  status: string;
  card_last4?: string | null;
}

interface HumanizeRecord {
  id: string;
  language: string;
  style: string;
  word_count: number;
  created_at: string;
  humanized_text?: string | null;
}

const docTypeLabels: Record<string, string> = {
  course: "Kurs ishi",
  diploma_graduate: "Bitiruv malakaviy ish",
  diploma_master: "Magistrlik dissertatsiyasi",
  essay: "Esse",
  article: "Ilmiy maqola",
  slides: "Taqdimot",
  thesis: "Tezis",
  diploma: "Diplom / Dissertatsiya",
  other: "Boshqa",
};

const langLabels: Record<string, string> = {
  uz: "O'zbek (lotin)",
  "uz-cyrl": "Ўзбек (кирилл)",
  ru: "Rus",
  en: "Ingliz",
};

const HistoryPage = () => {
  const { user } = useAuth();
  const [checks, setChecks] = useState<CheckRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [humanizes, setHumanizes] = useState<HumanizeRecord[]>([]);
  const [profile, setProfile] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState<"checks" | "humanize">("checks");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [certFor, setCertFor] = useState<CheckRecord | null>(null);
  const [certAuthor, setCertAuthor] = useState("");
  const [certTopic, setCertTopic] = useState("");
  const [certBusy, setCertBusy] = useState(false);

  const openCertDialog = (c: CheckRecord) => {
    setCertFor(c);
    setCertAuthor("");
    setCertTopic(extractTopicFromFileName(c.file_name));
  };

  const handleGenerateCertFromHistory = async () => {
    if (!certFor || !user || !certAuthor.trim()) return;
    setCertBusy(true);
    try {
      await supabase
        .from("check_history")
        .update({ author_name: certAuthor.trim() })
        .eq("id", certFor.id);

      const result = await generateCertificate({
        fileName: certFor.file_name,
        docType: getDocTypeLabel(certFor.doc_type),
        originalityPercent: certFor.originality_percent ?? 0,
        aiPercent: certFor.ai_percent ?? 0,
        date: new Date(certFor.created_at).toLocaleDateString("uz-UZ", { year: "numeric", month: "long", day: "numeric" }),
        certificateId: certFor.id,
        authorName: certAuthor.trim(),
        topic: certTopic.trim() || extractTopicFromFileName(certFor.file_name),
        showAi: true,
      }, { skipDownload: true });

      const path = `${user.id}/${certFor.id}.pdf`;
      await supabase.storage.from("certificates").upload(path, result.blob, {
        contentType: "application/pdf",
        upsert: true,
      });

      const blobUrl = URL.createObjectURL(result.blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = result.downloadFileName || `sertifikat-${certFor.id}.pdf`;
      a.click();
      URL.revokeObjectURL(blobUrl);

      toast.success("Sertifikat yuklab olindi!");
      setCertFor(null);
    } catch (e) {
      console.error(e);
      toast.error(e instanceof Error ? e.message : "Sertifikat yaratishda xatolik");
    } finally {
      setCertBusy(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [checksRes, paymeRes, receiptsRes, profileRes, humanizeRes] = await Promise.all([
        supabase.from("check_history").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
        supabase.from("payme_transactions").select("id, amount, created_at, state").eq("user_id", user.id).order("created_at", { ascending: false }),
        supabase.from("verified_receipts").select("id, amount, created_at, card_last4").eq("user_id", user.id).order("created_at", { ascending: false }),
        supabase.from("profiles").select("*").eq("user_id", user.id).maybeSingle(),
        supabase.from("humanize_history").select("id, language, style, word_count, created_at, humanized_text").eq("user_id", user.id).order("created_at", { ascending: false }),
      ]);

      setChecks(checksRes.data ?? []);
      setHumanizes((humanizeRes.data as HumanizeRecord[]) ?? []);
      setProfile((profileRes.data as Record<string, unknown>) ?? {});

      const paymePayments: PaymentRecord[] = (paymeRes.data ?? [])
        .filter((t: any) => t.state === 2)
        .map((t: any) => ({
          id: t.id,
          amount: Math.round(Number(t.amount) / 100),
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
      setPayments(
        [...paymePayments, ...cardPayments].sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
        ),
      );
      setLoading(false);
    })();
  }, [user]);

  const todayTashkent = new Date(
    new Date().toLocaleString("en-US", { timeZone: "Asia/Tashkent" }),
  ).toISOString().slice(0, 10);

  // ── Plagiat obuna ──
  const subTier = (profile.subscription_tier as string | null) ?? null;
  const subExpires = (profile.subscription_expires_at as string | null) ?? null;
  const subActive = !!subExpires && new Date(subExpires).getTime() > Date.now();
  const dailyCheckUsed = profile.daily_check_date === todayTashkent ? Number(profile.daily_check_count ?? 0) : 0;
  const checkDailyLimit = subActive ? 10 : 0;
  const paidChecks = Number(profile.paid_checks ?? 0);

  // ── Humanizer obuna ──
  const humTier = (profile.humanize_subscription_tier as string | null) ?? null;
  const humExpires = (profile.humanize_subscription_expires_at as string | null) ?? null;
  const humActive = !!humExpires && new Date(humExpires).getTime() > Date.now();
  const dailyHumUsed = profile.daily_humanize_date === todayTashkent ? Number(profile.daily_humanize_count ?? 0) : 0;
  const humDailyLimit = humActive ? 10 : 0;
  const humCredits = Number(profile.humanize_credits ?? 0);

  // ── Statistika ──
  const stats = useMemo(() => {
    const withOrig = checks.filter((c) => c.originality_percent != null);
    const avgOrig = withOrig.length
      ? Math.round(withOrig.reduce((s, c) => s + (c.originality_percent || 0), 0) / withOrig.length)
      : 0;
    const withAi = checks.filter((c) => c.ai_percent != null);
    const avgAi = withAi.length
      ? Math.round(withAi.reduce((s, c) => s + (c.ai_percent || 0), 0) / withAi.length)
      : 0;
    const bestOrig = withOrig.length ? Math.max(...withOrig.map((c) => c.originality_percent || 0)) : 0;
    const totalHumWords = humanizes.reduce((s, h) => s + (h.word_count || 0), 0);
    const totalPaid = payments.reduce((s, p) => s + p.amount, 0);
    return {
      totalChecks: checks.length,
      avgOrig,
      avgAi,
      bestOrig,
      totalHumanizes: humanizes.length,
      totalHumWords,
      totalPaid,
      paymentsCount: payments.length,
    };
  }, [checks, humanizes, payments]);

  const phone = (profile.phone as string | null) || user?.phone || "—";
  const memberSince = profile.created_at
    ? new Date(profile.created_at as string).toLocaleDateString("uz-UZ", { year: "numeric", month: "long", day: "numeric" })
    : "—";

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 py-10">
        <div className="container max-w-3xl">
          <h1 className="mb-6 text-2xl font-bold text-center">Mening profilim</h1>

          {loading ? (
            <div className="py-16 text-center text-muted-foreground">Yuklanmoqda...</div>
          ) : (
            <>
              {/* Profil sarlavhasi */}
              <div className="mb-6 rounded-2xl border border-border bg-card p-5">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                    <User className="h-8 w-8 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="font-semibold">{phone}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5" />
                      A'zo bo'lgan: {memberSince}
                    </div>
                  </div>
                  {(subActive || humActive) && (
                    <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                      ⭐ Faol obunachi
                    </span>
                  )}
                </div>
              </div>

              {/* Statistika grid */}
              <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: "Tekshiruvlar", value: stats.totalChecks, icon: FileText, color: "text-sky-600" },
                  { label: "O'rtacha originallik", value: `${stats.avgOrig}%`, icon: TrendingUp, color: "text-emerald-600" },
                  { label: "O'rtacha AI", value: `${stats.avgAi}%`, icon: Bot, color: "text-rose-600" },
                  { label: "Humanize", value: stats.totalHumanizes, icon: Wand2, color: "text-purple-600" },
                ].map((s) => (
                  <div key={s.label} className="rounded-xl border border-border bg-card p-3 text-center">
                    <s.icon className={`mx-auto mb-1 h-4 w-4 ${s.color}`} />
                    <p className="text-xl font-bold">{s.value}</p>
                    <p className="text-[11px] text-muted-foreground">{s.label}</p>
                  </div>
                ))}
              </div>

              {/* Plagiat obuna banneri */}
              <div className={`mb-4 rounded-2xl border-2 p-5 ${subActive ? "border-primary/40 bg-primary/5" : "border-border bg-secondary/30"}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                      {subTier === "yearly" ? <Crown className="h-5 w-5 text-primary" /> : <ShieldCheck className="h-5 w-5 text-primary" />}
                    </div>
                    <div>
                      <p className="text-sm font-semibold">
                        Plagiat tekshiruvi —{" "}
                        {subActive
                          ? <span className="text-primary">{subTier === "yearly" ? "Ustoz PRO" : "Ustoz"} faol</span>
                          : <span className="text-muted-foreground">obuna yo'q</span>}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {subActive
                          ? `Amal qiladi: ${new Date(subExpires!).toLocaleDateString("uz-UZ")}`
                          : `Qoldiq kreditlar: ${paidChecks} ta`}
                      </p>
                    </div>
                  </div>
                  {subActive && (
                    <div className="text-right">
                      <p className="text-2xl font-bold text-primary">
                        {Math.max(0, checkDailyLimit - dailyCheckUsed)}
                        <span className="text-sm text-muted-foreground">/{checkDailyLimit}</span>
                      </p>
                      <p className="text-[10px] text-muted-foreground">Bugun qoldi</p>
                    </div>
                  )}
                </div>
                {subActive && (
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-primary/10">
                    <div className="h-full bg-primary" style={{ width: `${checkDailyLimit ? (dailyCheckUsed / checkDailyLimit) * 100 : 0}%` }} />
                  </div>
                )}
                {!subActive && (
                  <Link to="/check?plan=teacher" className="mt-3 inline-block text-xs font-medium text-primary hover:underline">
                    Ustoz tarifini olish →
                  </Link>
                )}
              </div>

              {/* Humanizer obuna banneri */}
              <div className={`mb-6 rounded-2xl border-2 p-5 ${humActive ? "border-purple-400/50 bg-purple-500/5" : "border-border bg-secondary/30"}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/10">
                      <Wand2 className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold">
                        AI Humanizer —{" "}
                        {humActive
                          ? <span className="text-purple-600">oylik obuna faol</span>
                          : humCredits > 0
                            ? <span className="text-purple-600">{humCredits} ta kredit</span>
                            : <span className="text-muted-foreground">obuna yo'q</span>}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {humActive
                          ? `Amal qiladi: ${new Date(humExpires!).toLocaleDateString("uz-UZ")}`
                          : `Jami humanize: ${stats.totalHumanizes} ta · ${stats.totalHumWords.toLocaleString()} so'z`}
                      </p>
                    </div>
                  </div>
                  {humActive && (
                    <div className="text-right">
                      <p className="text-2xl font-bold text-purple-600">
                        {Math.max(0, humDailyLimit - dailyHumUsed)}
                        <span className="text-sm text-muted-foreground">/{humDailyLimit}</span>
                      </p>
                      <p className="text-[10px] text-muted-foreground">Bugun qoldi</p>
                    </div>
                  )}
                </div>
                {humActive && (
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-purple-500/10">
                    <div className="h-full bg-purple-500" style={{ width: `${humDailyLimit ? (dailyHumUsed / humDailyLimit) * 100 : 0}%` }} />
                  </div>
                )}
                {!humActive && (
                  <Link to="/humanize" className="mt-3 inline-block text-xs font-medium text-purple-600 hover:underline">
                    Humanizer'ga o'tish →
                  </Link>
                )}
              </div>

              {/* To'lovlar tarixi */}
              {payments.length > 0 && (
                <div className="mb-8">
                  <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
                    To'lovlar tarixi
                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">
                      {stats.totalPaid.toLocaleString()} so'm
                    </span>
                  </h2>
                  <div className="space-y-2">
                    {payments.map((p) => (
                      <div key={`${p.source}-${p.id}`} className="flex items-center justify-between rounded-xl border border-border p-3">
                        <div className="flex min-w-0 items-center gap-3">
                          {p.source === "payme"
                            ? <Wallet className="h-5 w-5 shrink-0 text-success" />
                            : <CreditCard className="h-5 w-5 shrink-0 text-primary" />}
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
                        <p className="shrink-0 text-sm font-semibold">{p.amount.toLocaleString()} so'm</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tarix bo'lim tanlash */}
              <div className="mb-4 inline-flex rounded-lg border border-border bg-muted/30 p-1">
                <button
                  onClick={() => setSection("checks")}
                  className={`rounded-md px-4 py-1.5 text-sm font-medium transition ${
                    section === "checks" ? "bg-background shadow-sm" : "text-muted-foreground"
                  }`}
                >
                  Tekshiruvlar ({checks.length})
                </button>
                <button
                  onClick={() => setSection("humanize")}
                  className={`rounded-md px-4 py-1.5 text-sm font-medium transition ${
                    section === "humanize" ? "bg-background shadow-sm" : "text-muted-foreground"
                  }`}
                >
                  Humanize ({humanizes.length})
                </button>
              </div>

              {section === "checks" && (
                checks.length === 0 ? (
                  <div className="rounded-xl border border-border p-12 text-center">
                    <Clock className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
                    <p className="text-muted-foreground">Hali tekshiruvlar yo'q</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {checks.map((c) => (
                      <motion.div
                        key={c.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex items-center justify-between rounded-xl border border-border p-4 transition-colors hover:border-primary/50"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <FileText className="h-5 w-5 shrink-0 text-primary" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{c.file_name}</p>
                            <p className="text-xs text-muted-foreground">
                              {docTypeLabels[c.doc_type] || c.doc_type} · {new Date(c.created_at).toLocaleDateString("uz")}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-4">
                          {c.originality_percent !== null && (
                            <div className="text-right">
                              <p className="text-sm font-semibold text-primary">{c.originality_percent}%</p>
                              <p className="text-xs text-muted-foreground">original</p>
                            </div>
                          )}
                          {c.ai_percent !== null && (
                            <div className="text-right">
                              <p className="text-sm font-semibold text-rose-500">{c.ai_percent}%</p>
                              <p className="text-xs text-muted-foreground">AI</p>
                            </div>
                          )}
                          <button
                            onClick={() => openCertDialog(c)}
                            className="inline-flex items-center gap-1 rounded-lg border border-success/40 bg-success/10 px-3 py-2 text-xs font-medium text-success hover:bg-success/20"
                            title="Bu tekshiruv bo'yicha sertifikat olish"
                          >
                            <Award className="h-3.5 w-3.5" />
                            Sertifikat
                          </button>
                          <Link
                            to={`/verify/${c.id}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-xs font-medium text-primary-foreground hover:opacity-90"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Ko'rish
                          </Link>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )
              )}

              {section === "humanize" && (
                humanizes.length === 0 ? (
                  <div className="rounded-xl border border-border p-12 text-center">
                    <Wand2 className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
                    <p className="text-muted-foreground">Hali humanize qilinmagan</p>
                    <Link to="/humanize" className="mt-2 inline-block text-sm font-medium text-purple-600 hover:underline">
                      Birinchi marta humanize qilish →
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {humanizes.map((h) => (
                      <motion.div
                        key={h.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="rounded-xl border border-border p-4"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-purple-500/10">
                              <Sparkles className="h-4 w-4 text-purple-600" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-medium">
                                {h.word_count.toLocaleString()} so'z humanize qilindi
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {langLabels[h.language] || h.language} · {h.style} · {new Date(h.created_at).toLocaleDateString("uz")}
                              </p>
                            </div>
                          </div>
                          {h.humanized_text && (
                            <div className="flex shrink-0 gap-1">
                              <button
                                onClick={() => setExpandedId(expandedId === h.id ? null : h.id)}
                                className="rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium hover:bg-muted"
                              >
                                {expandedId === h.id ? "Yopish" : "Ko'rish"}
                              </button>
                              <button
                                onClick={async () => {
                                  try {
                                    await navigator.clipboard.writeText(h.humanized_text || "");
                                    setCopiedId(h.id);
                                    setTimeout(() => setCopiedId(null), 1500);
                                    toast.success("Nusxa olindi");
                                  } catch {
                                    toast.error("Nusxa olishda xato");
                                  }
                                }}
                                className="flex items-center gap-1 rounded-lg bg-purple-600 px-2.5 py-1.5 text-xs font-medium text-white hover:opacity-90"
                              >
                                {copiedId === h.id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                                {copiedId === h.id ? "Olindi" : "Nusxa"}
                              </button>
                            </div>
                          )}
                        </div>
                        {expandedId === h.id && h.humanized_text && (
                          <div className="mt-3 max-h-72 overflow-y-auto rounded-lg border border-border bg-muted/30 p-3 text-sm leading-relaxed whitespace-pre-wrap">
                            {h.humanized_text}
                          </div>
                        )}
                      </motion.div>
                    ))}
                  </div>
                )
              )}
            </>
          )}
        </div>
      </main>
      <Footer />

      <Dialog open={!!certFor} onOpenChange={(o) => !o && setCertFor(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Award className="h-5 w-5 text-success" />
              Sertifikat olish
            </DialogTitle>
            <DialogDescription>
              {certFor?.file_name} — originallik {certFor?.originality_percent ?? 0}%
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium mb-1.5 block">Muallif ismi va familiyasi</label>
              <Input
                placeholder="Masalan: Anvarjon Karimov"
                value={certAuthor}
                onChange={(e) => setCertAuthor(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Ish mavzusi</label>
              <Input
                placeholder="Masalan: Iqtisodiyot nazariyasi asoslari"
                value={certTopic}
                onChange={(e) => setCertTopic(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCertFor(null)} disabled={certBusy}>
              Bekor qilish
            </Button>
            <Button
              onClick={handleGenerateCertFromHistory}
              disabled={!certAuthor.trim() || !certTopic.trim() || certBusy}
              className="gap-2 bg-success hover:bg-success/90"
            >
              {certBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Award className="h-4 w-4" />}
              {certBusy ? "Yaratilmoqda..." : "Yuklab olish"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default HistoryPage;
