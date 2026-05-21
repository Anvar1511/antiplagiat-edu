import { useEffect, useMemo, useRef, useState } from "react";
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
  Upload,
  FileText,
  FileDown,
  X,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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

  // Shared controls
  const [language, setLanguage] = useState<string>("uz");
  const [style, setStyle] = useState<string>("akademik");

  // Text mode
  const [input, setInput] = useState(prefill?.prefillText ?? "");
  const [output, setOutput] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  // File mode
  const [activeTab, setActiveTab] = useState<string>("text");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileBusy, setFileBusy] = useState(false);
  const [fileResult, setFileResult] = useState<{
    fileBase64: string;
    fileName: string;
    wordCount: number;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  // Quotas
  const [credits, setCredits] = useState(0);
  const [bonusBalance, setBonusBalance] = useState(0);
  const [bonusBusy, setBonusBusy] = useState(false);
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
  const canHumanizeText =
    isAdmin ||
    (subActive ? dailyRemaining > 0 : credits > 0 || hasWordsForText);

  const canHumanizeFile =
    isAdmin ||
    (subActive ? dailyRemaining > 0 : credits > 0 || wordsBalance > 0);

  // Prefill kelganda xabar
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
          "humanize_credits, humanize_words_balance, humanize_subscription_tier, humanize_subscription_expires_at, daily_humanize_count, daily_humanize_date, bonus_balance"
        )
        .eq("user_id", user.id)
        .maybeSingle();
      if (!data) return;
      setCredits(data.humanize_credits ?? 0);
      setWordsBalance(data.humanize_words_balance ?? 0);
      setBonusBalance(Number((data as Record<string, unknown>).bonus_balance ?? 0));
      setSubTier(data.humanize_subscription_tier ?? null);
      setSubExpiresAt(data.humanize_subscription_expires_at ?? null);
      const today = new Date().toISOString().slice(0, 10);
      if (data.daily_humanize_date === today) {
        setDailyUsed(data.daily_humanize_count ?? 0);
      } else {
        setDailyUsed(0);
      }
    })();
  }, [user]);

  // ─── Text mode handlers ───
  const onHumanize = async () => {
    if (input.trim().length < 50) {
      toast.error("Matn juda qisqa (kamida 50 ta belgi)");
      return;
    }
    if (wordCount > MAX_WORDS) {
      toast.error(`Matn juda uzun: ${wordCount.toLocaleString()}/${MAX_WORDS.toLocaleString()} so'z`);
      return;
    }
    if (!canHumanizeText) {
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

  // ─── File mode handlers ───
  const handleFileSelect = (file: File | null) => {
    if (!file) return;
    const lower = file.name.toLowerCase();
    const validExt =
      lower.endsWith(".docx") || lower.endsWith(".txt") || lower.endsWith(".pdf");
    if (!validExt) {
      toast.error("Faqat .pdf, .docx va .txt fayllar qo'llab-quvvatlanadi");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      toast.error("Fayl hajmi 20MB dan oshmasligi kerak");
      return;
    }
    setSelectedFile(file);
    setFileResult(null);
  };

  // PDF dan matn ajratib olish (pdfjs orqali, brauzerda)
  const extractPdfText = async (file: File): Promise<string> => {
    const pdfjs = await import("pdfjs-dist");
    // @ts-ignore - worker URL import
    const workerSrc = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
    pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
    let fullText = "";
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const pageText = (content.items as Array<{ str?: string }>)
        .map((it) => it.str || "")
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      if (pageText) fullText += pageText + "\n\n";
    }
    return fullText.trim();
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0] ?? null;
    handleFileSelect(file);
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const onDragLeave = () => setDragOver(false);

  const onHumanizeFile = async () => {
    if (!selectedFile) return;
    if (!canHumanizeFile) {
      toast.error("Humanize huquqingiz tugagan. Tarif sotib oling.");
      return;
    }

    setFileBusy(true);
    setFileResult(null);

    try {
      const isPdf = selectedFile.name.toLowerCase().endsWith(".pdf");
      let invokeBody: Record<string, unknown>;

      if (isPdf) {
        // PDF: matnni brauzerda ajratamiz, serverga matn yuboramiz
        const extractedText = await extractPdfText(selectedFile);
        if (extractedText.trim().length < 50) {
          toast.error("PDF fayldan matn ajratib bo'lmadi (skanerlangan rasm bo'lishi mumkin)");
          return;
        }
        invokeBody = {
          extractedText,
          fileName: selectedFile.name,
          fileType: "application/pdf",
          language,
          style,
        };
      } else {
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => {
            const result = (e.target?.result as string) ?? "";
            resolve(result.split(",")[1] ?? "");
          };
          reader.onerror = () => reject(new Error("Fayl o'qishda xato"));
          reader.readAsDataURL(selectedFile);
        });
        invokeBody = {
          fileBase64: base64,
          fileName: selectedFile.name,
          fileType: selectedFile.type,
          language,
          style,
        };
      }

      const { data, error } = await supabase.functions.invoke("humanize-document", {
        body: invokeBody,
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

      const result = data as {
        fileBase64: string;
        fileName: string;
        wordCount: number;
      };
      if (!result?.fileBase64) {
        toast.error("Fayl humanize qilishda xato yuz berdi");
        return;
      }

      setFileResult(result);
      if (subActive) {
        setDailyUsed((c) => c + 1);
      } else {
        setCredits((c) => Math.max(0, c - 1));
      }
      toast.success(
        `Fayl humanize qilindi: ${result.wordCount.toLocaleString()} so'z`
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Xato yuz berdi");
    } finally {
      setFileBusy(false);
    }
  };

  const onDownloadResult = () => {
    if (!fileResult) return;
    const mime = fileResult.fileName.toLowerCase().endsWith(".docx")
      ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      : "text/plain";
    const byteChars = atob(fileResult.fileBase64);
    const byteNumbers = new Array(byteChars.length);
    for (let i = 0; i < byteChars.length; i++) {
      byteNumbers[i] = byteChars.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileResult.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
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
                          Matn so'z soni balansdan yechiladi.
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="text-sm font-semibold">
                          Tarif: <span className="text-primary">5,000 so'm / 1,000 so'z</span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Matnni yuklang — narx avtomatik hisoblanadi.
                        </div>
                      </>
                    )}
                  </div>
                </div>
                {!canHumanizeText && activeTab === "text" && (
                  <div className="flex flex-col items-end gap-2">
                    {bonusBalance >= 5000 && (
                      <button
                        disabled={bonusBusy}
                        onClick={async () => {
                          setBonusBusy(true);
                          try {
                            const { data, error } = await supabase.rpc("spend_bonus_humanize");
                            if (error) { toast.error(error.message || "Xato"); return; }
                            const res = data as { ok: boolean; reason?: string; balance?: number };
                            if (!res?.ok) {
                              toast.error(res?.reason === "insufficient" ? "Balans yetarli emas" : "Xato");
                              return;
                            }
                            toast.success("🎁 Bonusdan 1 humanize qo'shildi");
                            setCredits((c) => c + 1);
                            setBonusBalance(res.balance ?? 0);
                          } catch (e) {
                            toast.error(e instanceof Error ? e.message : "Xato");
                          } finally {
                            setBonusBusy(false);
                          }
                        }}
                        className="rounded-full bg-amber-500 px-4 py-1.5 text-xs font-semibold text-white shadow hover:bg-amber-600 disabled:opacity-50"
                      >
                        🎁 Bonusdan to'lash (−5,000 / sizda {bonusBalance.toLocaleString("ru-RU")})
                      </button>
                    )}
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
                  </div>
                )}
                {!canHumanizeFile && activeTab === "file" && (
                  <Link to="/check?plan=humanize-single&words=1000">
                    <Button size="sm">
                      Tarif sotib olish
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

            <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-6">
              <TabsList className="grid w-full max-w-md grid-cols-2">
                <TabsTrigger value="text">Matn kiritish</TabsTrigger>
                <TabsTrigger value="file">Fayl yuklash</TabsTrigger>
              </TabsList>

              {/* ─── Text Tab ─── */}
              <TabsContent value="text" className="mt-4">
                <div className="grid gap-4 lg:grid-cols-2">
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
                    disabled={busy || !canHumanizeText || wordCount > MAX_WORDS || input.trim().length < 50}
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
              </TabsContent>

              {/* ─── File Tab ─── */}
              <TabsContent value="file" className="mt-4">
                <Card className="p-4 md:p-6">
                  {!fileResult ? (
                    <>
                      {/* Drop zone */}
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        onDrop={onDrop}
                        onDragOver={onDragOver}
                        onDragLeave={onDragLeave}
                        className={`cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
                          dragOver
                            ? "border-primary bg-primary/5"
                            : "border-border bg-muted/30 hover:bg-muted/50"
                        }`}
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".pdf,.docx,.txt"
                          className="hidden"
                          onChange={(e) => handleFileSelect(e.target.files?.[0] ?? null)}
                        />
                        <Upload className="mx-auto h-10 w-10 text-muted-foreground" />
                        <p className="mt-3 text-sm font-medium">
                          Faylni bu yerga tashlang yoki tanlang
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Qo'llab-quvvatlanadi: .pdf, .docx, .txt — natija Word (.docx) faylida (maks. 20MB, {MAX_WORDS.toLocaleString()} so'z)
                        </p>
                      </div>

                      {/* Selected file info */}
                      {selectedFile && (
                        <div className="mt-4 flex items-center justify-between rounded-lg border border-border bg-muted/20 p-3">
                          <div className="flex items-center gap-3">
                            <FileText className="h-5 w-5 text-primary" />
                            <div>
                              <p className="text-sm font-medium">{selectedFile.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {(selectedFile.size / 1024).toFixed(1)} KB
                              </p>
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 p-0"
                            onClick={() => {
                              setSelectedFile(null);
                              setFileResult(null);
                            }}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      )}

                      {/* Action */}
                      <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
                        <Button
                          size="lg"
                          onClick={onHumanizeFile}
                          disabled={fileBusy || !selectedFile || !canHumanizeFile}
                          className="gap-2"
                        >
                          {fileBusy ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Wand2 className="h-4 w-4" />
                          )}
                          Faylni humanize qilish
                        </Button>
                      </div>

                      {fileBusy && (
                        <div className="mt-4 flex items-center gap-3 rounded-lg bg-primary/5 p-3 text-sm text-muted-foreground">
                          <Loader2 className="h-4 w-4 animate-spin text-primary" />
                          <span>AI fayldagi matnni qayta yozmoqda... Bu bir necha daqiqa olishi mumkin.</span>
                        </div>
                      )}
                    </>
                  ) : (
                    /* Result */
                    <div className="text-center">
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                        <FileDown className="h-8 w-8 text-primary" />
                      </div>
                      <h3 className="mt-4 text-lg font-semibold">
                        Fayl humanize qilindi!
                      </h3>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {fileResult.wordCount.toLocaleString()} so'z qayta yozildi
                      </p>
                      <div className="mt-6 flex justify-center gap-3">
                        <Button
                          variant="outline"
                          onClick={() => {
                            setSelectedFile(null);
                            setFileResult(null);
                          }}
                        >
                          Boshqa fayl
                        </Button>
                        <Button onClick={onDownloadResult} className="gap-2">
                          <FileDown className="h-4 w-4" />
                          {fileResult.fileName}
                        </Button>
                      </div>
                    </div>
                  )}
                </Card>
              </TabsContent>
            </Tabs>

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
