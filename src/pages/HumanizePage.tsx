import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Sparkles,
  Copy,
  Check,
  Loader2,
  Wand2,
  AlertTriangle,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";

const MAX_WORDS = 10000;
const DAILY_LIMIT = 10;
const HUMANIZE_PRICE_PER_1K_SUM = 5000;
function calcHumanizePrice(words: number): number {
  const blocks = Math.max(1, Math.ceil(words / 1000));
  return blocks * HUMANIZE_PRICE_PER_1K_SUM;
}

const HumanizePage = () => {
  const { user, loading: authLoading } = useAuth();
  const { isAdmin } = useIsAdmin();
  const navigate = useNavigate();
  const location = useLocation();
  const prefill = (location.state as { prefillText?: string; fromResults?: boolean } | null) ?? null;

  const [input, setInput] = useState(prefill?.prefillText ?? "");
  const [output, setOutput] = useState("");
  const [language, setLanguage] = useState<string>("uz");
  const [style, setStyle] = useState<string>("akademik");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  // Quotas
  const [credits, setCredits] = useState(0);
  const [wordsBalance, setWordsBalance] = useState(0);
  const [subTier, setSubTier] = useState<string | null>(null);
  const [subExpiresAt, setSubExpiresAt] = useState<string | null>(null);
  const [dailyUsed, setDailyUsed] = useState(0);

  const wordCount = useMemo(
    () => input.trim().split(/\s+/).filter(Boolean).length,
    [input]
  );

  const subActive =
    !!subTier && !!subExpiresAt && new Date(subExpiresAt) > new Date();
  const dailyRemaining = Math.max(0, DAILY_LIMIT - dailyUsed);
  const hasWordsForText = wordCount > 0 && wordsBalance >= wordCount;
  const canHumanize =
    isAdmin ||
    (subActive ? dailyRemaining > 0 : credits > 0 || hasWordsForText);

  // Prefill kelganda foydalanuvchiga xabar beramiz (bir martalik)
  useEffect(() => {
    if (prefill?.fromResults && prefill?.prefillText) {
      toast.info("Tekshiruvdagi belgilangan jumlalar bu yerga ko'chirildi", {
        description: "Pastdagi 'Humanize qilish' tugmasini bosing.",
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/login?next=/humanize");
    }
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("profiles")
        .select(
          "humanize_credits, humanize_words_balance, humanize_subscription_tier, humanize_subscription_expires_at, daily_humanize_count, daily_humanize_date"
        )
        .eq("user_id", user.id)
        .maybeSingle();
      if (!data) return;
      setCredits(data.humanize_credits ?? 0);
      setWordsBalance(data.humanize_words_balance ?? 0);
      setSubTier(data.humanize_subscription_tier ?? null);
      setSubExpiresAt(data.humanize_subscription_expires_at ?? null);
      // Reset daily count if date is not today (Tashkent date approximation)
      const today = new Date().toISOString().slice(0, 10);
      if (data.daily_humanize_date === today) {
        setDailyUsed(data.daily_humanize_count ?? 0);
      } else {
        setDailyUsed(0);
      }
    })();
  }, [user]);

  const onHumanize = async () => {
    if (input.trim().length < 50) {
      toast.error("Matn juda qisqa (kamida 50 ta belgi)");
      return;
    }
    if (wordCount > MAX_WORDS) {
      toast.error(`Matn juda uzun: ${wordCount.toLocaleString()}/${MAX_WORDS.toLocaleString()} so'z`);
      return;
    }
    if (!canHumanize) {
      toast.error("Humanize huquqingiz tugagan. Tarif sotib oling.");
      return;
    }

    setBusy(true);
    setOutput("");
    try {
      const { data, error } = await supabase.functions.invoke("humanize-text", {
        body: { text: input, language, style },
      });
      if (error) {
        const msg = (error as { message?: string }).message || "Xato yuz berdi";
        toast.error(msg);
        return;
      }
      if ((data as { error?: string })?.error) {
        toast.error((data as { error: string }).error);
        return;
      }
      const result = (data as { humanized_text?: string })?.humanized_text;
      if (!result) {
        toast.error("AI bo'sh javob qaytardi");
        return;
      }
      setOutput(result);
      // Decrement local quotas
      if (subActive) {
        setDailyUsed((c) => c + 1);
      } else {
        setCredits((c) => Math.max(0, c - 1));
      }
      toast.success("Matn muvaffaqiyatli humanize qilindi");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Xato yuz berdi");
    } finally {
      setBusy(false);
    }
  };

  const onCopy = async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
      toast.success("Nusxa olindi");
    } catch {
      toast.error("Nusxa olishda xato");
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <SEO
        title="AI Humanizer — sun'iy intellekt matnini insoniylashtirish"
        description="ChatGPT, Gemini va Claude tomonidan yozilgan matnni AI tekshiruvidan o'tadigan tabiiy uslubga aylantiradi."
        path="/humanize"
      />
      <Navbar />
      <main className="flex-1">
        <section className="container py-10 md:py-14">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto max-w-5xl"
          >
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              YANGI: AI Humanizer
            </div>
            <h1 className="text-3xl font-bold md:text-4xl">
              AI matnni inson yozganga aylantiring
            </h1>
            <p className="mt-2 text-muted-foreground">
              ChatGPT, Gemini yoki Claude yozgan matnni tabiiy, jonli va aniqlanmaydigan
              matnga aylantiramiz. Mazmun saqlanadi, faqat uslub o'zgaradi.
            </p>

            {/* Quota banner */}
            <Card className="mt-6 border-border/60 p-4 md:p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                    <ShieldCheck className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    {subActive ? (
                      <>
                        <div className="text-sm font-semibold">
                          Humanizer Ustoz —{" "}
                          <span className="text-primary">faol</span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Bugun qoldi: <strong>{dailyRemaining}</strong> / {DAILY_LIMIT}.
                          Amal qiladi:{" "}
                          {subExpiresAt
                            ? new Date(subExpiresAt).toLocaleDateString("uz-UZ")
                            : "—"}
                        </div>
                      </>
                    ) : credits > 0 ? (
                      <>
                        <div className="text-sm font-semibold">
                          Sizdagi humanize krediti:{" "}
                          <span className="text-primary">{credits}</span> ta
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Har bir humanize — 1 ta kreditni sarflaydi (10,000 so'zgacha).
                        </div>
                      </>
                    ) : wordsBalance > 0 ? (
                      <>
                        <div className="text-sm font-semibold">
                          So'z balansi:{" "}
                          <span className="text-primary">
                            {wordsBalance.toLocaleString("ru-RU")}
                          </span>{" "}
                          so'z
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Har humanize'da matn so'z soni balansdan yechiladi.
                          {wordCount > 0 && (
                            <>
                              {" "}Kerak: <strong>{wordCount.toLocaleString("ru-RU")}</strong> so'z.
                            </>
                          )}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="text-sm font-semibold">
                          Tarif: <span className="text-primary">5,000 so'm / 1,000 so'z</span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Matnni yuklang — narx avtomatik hisoblanadi (yuqoriga 1,000 so'zgacha yaxlitlanadi).
                        </div>
                      </>
                    )}
                  </div>
                </div>
                {!canHumanize && (
                  <Link
                    to={
                      wordCount > 0 && wordCount <= MAX_WORDS
                        ? `/check?plan=humanize-single&words=${wordCount}`
                        : "/check?plan=humanize-single&words=1000"
                    }
                  >
                    <Button size="sm">
                      {wordCount > 0 && wordCount <= MAX_WORDS
                        ? `${calcHumanizePrice(wordCount).toLocaleString("ru-RU")} so'mga to'lash`
                        : "Tarif sotib olish"}
                      <ArrowRight className="ml-1 h-4 w-4" />
                    </Button>
                  </Link>
                )}
              </div>
            </Card>

            {/* Controls */}
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                  Til
                </label>
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="uz">O'zbek (lotin)</SelectItem>
                    <SelectItem value="uz-cyrl">Ўзбек (кирилл)</SelectItem>
                    <SelectItem value="ru">Русский</SelectItem>
                    <SelectItem value="en">English</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                  Uslub
                </label>
                <Select value={style} onValueChange={setStyle}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="akademik">Akademik (kurs/diplom)</SelectItem>
                    <SelectItem value="ilmiy">Ilmiy (maqola)</SelectItem>
                    <SelectItem value="professional">Professional (ish)</SelectItem>
                    <SelectItem value="sodda">Sodda (so'zlashuv)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Side-by-side */}
            <div className="mt-6 grid gap-4 lg:grid-cols-2">
              {/* Input */}
              <Card className="flex flex-col p-4">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Asl matn</h3>
                  <div className="flex items-center gap-2">
                    {wordCount > 0 && wordCount <= MAX_WORDS && !isAdmin && !subActive && credits === 0 && (
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                        {calcHumanizePrice(wordCount).toLocaleString("ru-RU")} so'm
                      </span>
                    )}
                    <span
                      className={`text-xs ${
                        wordCount > MAX_WORDS
                          ? "text-destructive font-medium"
                          : wordCount > MAX_WORDS * 0.85
                          ? "text-amber-500"
                          : "text-muted-foreground"
                      }`}
                    >
                      {wordCount.toLocaleString()} / {MAX_WORDS.toLocaleString()} so'z
                    </span>
                  </div>
                </div>
                <Textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="ChatGPT, Gemini yoki Claude yozgan matnni shu yerga joylashtiring..."
                  className="min-h-[360px] resize-none text-sm leading-relaxed"
                />
                {input.length > 0 && input.length < 50 && (
                  <div className="mt-2 flex items-center gap-1.5 text-xs text-amber-600">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Kamida 50 ta belgi kerak
                  </div>
                )}
              </Card>

              {/* Output */}
              <Card className="flex flex-col p-4">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-sm font-semibold">
                    Humanize qilingan matn
                  </h3>
                  {output && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 gap-1 px-2 text-xs"
                      onClick={onCopy}
                    >
                      {copied ? (
                        <Check className="h-3.5 w-3.5 text-success" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copied ? "Olindi" : "Nusxa olish"}
                    </Button>
                  )}
                </div>
                <div className="relative min-h-[360px] rounded-md border border-border bg-muted/30 p-3 text-sm leading-relaxed">
                  {busy ? (
                    <div className="flex h-full min-h-[340px] flex-col items-center justify-center gap-3 text-muted-foreground">
                      <Loader2 className="h-6 w-6 animate-spin text-primary" />
                      <p className="text-sm">AI matnni qayta yozmoqda...</p>
                      <p className="text-xs">
                        {wordCount > 2000
                          ? `Matn katta (${wordCount.toLocaleString()} so'z) — qismlarga bo'lib ishlayapti. 1–3 daqiqa kutish mumkin.`
                          : "Bu 20–60 soniya olishi mumkin"}
                      </p>
                    </div>
                  ) : output ? (
                    <div className="whitespace-pre-wrap">{output}</div>
                  ) : (
                    <div className="flex h-full min-h-[340px] items-center justify-center text-center text-sm text-muted-foreground">
                      Bu yerda natija ko'rinadi
                    </div>
                  )}
                </div>
              </Card>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
              <Link to="/check">
                <Button variant="outline">AI ni tekshirish</Button>
              </Link>
              <Button
                size="lg"
                onClick={onHumanize}
                disabled={busy || !canHumanize || wordCount > MAX_WORDS || input.trim().length < 50}
                className="gap-2"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Wand2 className="h-4 w-4" />
                )}
                Humanize qilish
              </Button>
            </div>

            <p className="mt-4 text-xs text-muted-foreground">
              ⚠️ Humanizer faqat o'z matningizni tabiiy qilish uchun. Boshqalarning
              ishini ko'chirish uchun foydalanmang. Mazmun va dalillar saqlab qolinadi.
            </p>
          </motion.div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default HumanizePage;