import { useState, useCallback, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, FileText, CreditCard, ArrowRight, X, CheckCircle, Image, Loader2, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import CheckingProgress from "@/components/CheckingProgress";
import { supabase } from "@/integrations/supabase/client";
import { useTestMode } from "@/hooks/useTestMode";
import { useAuth } from "@/contexts/AuthContext";

const CARD_NUMBER = "5614 6822 0313 4871";
const CARD_HOLDER = "Mavlonov Oybek";

// Payme amounts (tiyin)
const PAYME_SINGLE_TIYIN = 2_700_000;      // 27,000 so'm — 1 ta tekshiruv
const PAYME_TEACHER_TIYIN = 29_700_000;    // 297,000 so'm — Ustoz oylik
const PAYME_YEARLY_TIYIN = 99_700_000;     // 997,000 so'm — Ustoz PRO yillik
const PAYME_HUMANIZE_MONTHLY_TIYIN = 19_700_000; // 197,000 so'm — Humanizer Ustoz oylik
const TEACHER_DAILY_LIMIT = 10;

// ⚡ Rasmni canvas orqali maks o'lchamga siqamiz va JPEG dataURL qaytaramiz.
// Agar fayl PDF/heic kabi rasm emas bo'lsa — original base64'ni qaytaradi.
async function compressImageToDataUrl(
  file: File,
  maxSize = 1280,
  quality = 0.75,
): Promise<string> {
  const readAsDataUrl = (f: Blob) =>
    new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result as string);
      r.onerror = reject;
      r.readAsDataURL(f);
    });

  if (!file.type.startsWith("image/")) return readAsDataUrl(file);

  // AI vision providers (OpenAI, Gemini) faqat JPEG/PNG/WebP/GIF qabul qiladi.
  // SVG va boshqa formatlar uchun canvas orqali JPEG ga majburiy qayta kodlaymiz.
  const needsReencode = /svg|heic|heif|bmp|tiff/i.test(file.type) || file.type === "";

  try {
    const dataUrl = await readAsDataUrl(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const im = new window.Image();
      im.onload = () => resolve(im);
      im.onerror = reject;
      im.src = dataUrl;
    });
    const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
    if (scale >= 1 && file.size < 800_000 && !needsReencode) return dataUrl;
    const w = Math.round(img.width * scale);
    const h = Math.round(img.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return dataUrl;
    // SVG/PNG dagi shaffof fon uchun oq fon qo'yamiz (JPEG shaffoflikni qo'llab-quvvatlamaydi)
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    return canvas.toDataURL("image/jpeg", quality);
  } catch {
    return readAsDataUrl(file);
  }
}

// Humanizer pay-per-text: 5,000 so'm har 1,000 so'z uchun (yuqoriga yaxlitlanadi)
const HUMANIZE_PRICE_PER_1K_SUM = 5000;
function calcHumanizePrice(words: number): number {
  const blocks = Math.max(1, Math.ceil(words / 1000));
  return blocks * HUMANIZE_PRICE_PER_1K_SUM;
}

const docTypes = [
  { id: "course", label: "Kurs ishi", price: "27,000", priceNum: 27000 },
  { id: "diploma_graduate", label: "Bitiruv malakaviy ish", price: "27,000", priceNum: 27000 },
  { id: "diploma_master", label: "Magistrlik dissertatsiyasi", price: "27,000", priceNum: 27000 },
  { id: "essay", label: "Esse", price: "27,000", priceNum: 27000 },
  { id: "article", label: "Ilmiy maqola", price: "27,000", priceNum: 27000 },
  { id: "slides", label: "Taqdimot (slayd)", price: "27,000", priceNum: 27000 },
  { id: "thesis", label: "Tezis", price: "27,000", priceNum: 27000 },
  { id: "other", label: "Boshqalar (DOC, PPT, PPTX va b.)", price: "27,000", priceNum: 27000 },
];

const ACCEPTED_EXTENSIONS = [".pdf", ".docx", ".doc", ".ppt", ".pptx", ".odt", ".rtf", ".txt"];
// Mobil brauzerlar (Android, iOS) ko'pincha faqat extension ro'yxatini tushunmaydi —
// MIME turlarini ham qo'shamiz, aks holda fayl tanlash oynasida hujjatlar ko'rinmaydi.
const ACCEPT_ATTR = [
  ...ACCEPTED_EXTENSIONS,
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.oasis.opendocument.text",
  "application/rtf",
  "text/rtf",
  "text/plain",
].join(",");
const MAX_ANALYSIS_TEXT_CHARS = 200000;
const MAX_PASTE_WORDS = 10000;
const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50MB
const MAX_PDF_PAGES = 200; // dissertatsiyalar uchun yetarli
const MAX_RECEIPT_SIZE_BYTES = 8 * 1024 * 1024; // 8MB — chek rasmi

// Brauzerga UI ni yangilashga imkon berish uchun
const yieldToUI = () =>
  new Promise<void>((resolve) => setTimeout(resolve, 0));

const steps = [
  { icon: Upload, label: "Fayl yuklash" },
  { icon: FileText, label: "Tur tanlash" },
  { icon: CreditCard, label: "To'lov" },
];

const CheckPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { testMode } = useTestMode();
  const { user, loading: authLoading } = useAuth();
  const [step, setStep] = useState(0);
  const [inputMode, setInputMode] = useState<"file" | "text">("file");
  const [pastedText, setPastedText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [docType, setDocType] = useState<string | null>(null);
  const [authorName, setAuthorName] = useState<string>("");
  const [topic, setTopic] = useState<string>("");
  const [dragOver, setDragOver] = useState(false);
  const [receipt, setReceipt] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [checking, setChecking] = useState(false);
  // Tekshiruv tugagach natija state'i shu yerga yoziladi — premium progress
  // overlay 100% ga yetkazib, keyin /results ga o'tadi.
  const [resultState, setResultState] = useState<Record<string, unknown> | null>(null);
  const [receiptVerified, setReceiptVerified] = useState(false);
  const [paidChecks, setPaidChecks] = useState<number>(0);
  const [bonusBalance, setBonusBalance] = useState<number>(0);
  const [bonusSpending, setBonusSpending] = useState<boolean>(false);
  const [paymeMerchantId, setPaymeMerchantId] = useState<string>("");
  const [paymeSandbox, setPaymeSandbox] = useState<boolean>(false);
  const [subscriptionExpiresAt, setSubscriptionExpiresAt] = useState<string | null>(null);
  const [subscriptionTier, setSubscriptionTier] = useState<string | null>(null);
  const [dailyCheckCount, setDailyCheckCount] = useState<number>(0);
  const [dailyCheckDate, setDailyCheckDate] = useState<string | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  // Universitet kabineti — foydalanuvchi a'zo bo'lgan tashkilot kvotasi
  const [orgRemaining, setOrgRemaining] = useState<number>(0);
  const [orgName, setOrgName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const receiptInputRef = useRef<HTMLInputElement | null>(null);

  // Plan from URL
  const planParam = searchParams.get("plan");
  const plan:
    | "single"
    | "teacher"
    | "yearly"
    | "humanize-single"
    | "humanize-monthly" =
    planParam === "teacher"
      ? "teacher"
      : planParam === "yearly"
        ? "yearly"
        : planParam === "humanize-single"
          ? "humanize-single"
          : planParam === "humanize-monthly"
            ? "humanize-monthly"
            : "single";
  const isSubscriptionPlan =
    plan === "teacher" || plan === "yearly" || plan === "humanize-monthly";
  const isHumanizePlan = plan === "humanize-single" || plan === "humanize-monthly";
  const isPlagiarismSubscriptionPlan = plan === "teacher" || plan === "yearly";

  // For humanize-single, price depends on `words` query param (default 1000 = 5,000 so'm)
  const wordsParam = Math.max(1, Math.min(10000, parseInt(searchParams.get("words") || "1000", 10) || 1000));
  const humanizeSinglePriceNum = plan === "humanize-single" ? calcHumanizePrice(wordsParam) : 0;

  const PAYME_AMOUNT_TIYIN =
    plan === "yearly"
      ? PAYME_YEARLY_TIYIN
      : plan === "teacher"
        ? PAYME_TEACHER_TIYIN
        : plan === "humanize-monthly"
          ? PAYME_HUMANIZE_MONTHLY_TIYIN
          : plan === "humanize-single"
            ? humanizeSinglePriceNum * 100
            : PAYME_SINGLE_TIYIN;
  const PAYME_PRICE_LABEL =
    plan === "yearly"
      ? "997,000"
      : plan === "teacher"
        ? "297,000"
        : plan === "humanize-monthly"
          ? "197,000"
          : plan === "humanize-single"
            ? humanizeSinglePriceNum.toLocaleString("ru-RU")
            : "27,000";
  const PAYME_PRICE_NUM =
    plan === "yearly"
      ? 997000
      : plan === "teacher"
        ? 297000
        : plan === "humanize-monthly"
          ? 197000
          : plan === "humanize-single"
            ? humanizeSinglePriceNum
            : 27000;

  // Require login before using the checker
  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/login?redirect=/check", { replace: true });
    }
  }, [authLoading, user, navigate]);

  // If user landed via a plan link, only show payment when they do not already have access.
  useEffect(() => {
    if ((isSubscriptionPlan || isHumanizePlan) && user) {
      if (profileLoading) return;
      const hasActivePlagiatSub =
        subscriptionExpiresAt &&
        new Date(subscriptionExpiresAt) > new Date();
      // Foydalanuvchida allaqachon ishlatilishi mumkin bo'lgan kredit/obuna bo'lsa,
      // to'lov ekraniga majburlamaymiz. Aks holda Payme orqali to'lab, tekshirmasdan
      // chiqib ketgan foydalanuvchi qaytib kelganida (URL'da hali ham ?plan=... bo'lsa)
      // krediti bo'la turib qayta to'lov so'ralardi.
      const hasAnyAccess = hasActivePlagiatSub || paidChecks > 0;
      if (hasAnyAccess) {
        setStep(file ? 1 : 0);
      } else {
        setStep(2);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSubscriptionPlan, isHumanizePlan, user, subscriptionExpiresAt, isPlagiarismSubscriptionPlan, profileLoading, file, paidChecks]);

  useEffect(() => {
    const fetchFreeStatus = async () => {
      if (!user) {
        setPaidChecks(0);
        setSubscriptionExpiresAt(null);
        setSubscriptionTier(null);
        setDailyCheckCount(0);
        setDailyCheckDate(null);
        setProfileLoading(false);
        return;
      }
      setProfileLoading(true);
      const { data } = await supabase
        .from("profiles")
        .select("paid_checks, subscription_tier, subscription_expires_at, daily_check_count, daily_check_date, bonus_balance")
        .eq("user_id", user.id)
        .maybeSingle();
      let profile: any = data;
      if (!profile) {
        const { data: created } = await supabase
          .from("profiles")
          .insert({ user_id: user.id, phone: user.phone || user.user_metadata?.phone || null })
          .select("paid_checks, subscription_tier, subscription_expires_at, daily_check_count, daily_check_date, bonus_balance")
          .single();
        profile = created;
      }
      setPaidChecks(Number(profile?.paid_checks ?? 0));
      setSubscriptionTier(profile?.subscription_tier ?? null);
      setSubscriptionExpiresAt(profile?.subscription_expires_at ?? null);
      setDailyCheckCount(Number(profile?.daily_check_count ?? 0));
      setDailyCheckDate(profile?.daily_check_date ?? null);
      setBonusBalance(Number((profile as Record<string, unknown>)?.bonus_balance ?? 0));
      setProfileLoading(false);
    };
    fetchFreeStatus();
    // Re-fetch when user returns to the tab (e.g. after Payme payment)
    const onFocus = () => fetchFreeStatus();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [user]);

  // Universitet kabineti kvotasini yuklaymiz — a'zo bo'lsa, kvotadan tekshiradi
  useEffect(() => {
    if (!user) { setOrgRemaining(0); setOrgName(null); return; }
    (async () => {
      try {
        const { data } = await supabase.rpc("my_organizations");
        const list = (data as Array<{ name: string; status: string; check_quota: number; checks_used: number; expires_at: string | null }>) || [];
        let best = 0; let bestName: string | null = null;
        for (const o of list) {
          const active = o.status === "active" && (!o.expires_at || new Date(o.expires_at).getTime() > Date.now());
          const remaining = Math.max(0, (o.check_quota ?? 0) - (o.checks_used ?? 0));
          if (active && remaining > best) { best = remaining; bestName = o.name; }
        }
        setOrgRemaining(best);
        setOrgName(bestName);
      } catch (e) {
        console.warn("my_organizations load failed (non-fatal):", e);
      }
    })();
    const onFocus = () => { /* refresh org quota on return */
      supabase.rpc("my_organizations").then(({ data }) => {
        const list = (data as Array<{ name: string; status: string; check_quota: number; checks_used: number; expires_at: string | null }>) || [];
        let best = 0; let bestName: string | null = null;
        for (const o of list) {
          const active = o.status === "active" && (!o.expires_at || new Date(o.expires_at).getTime() > Date.now());
          const remaining = Math.max(0, (o.check_quota ?? 0) - (o.checks_used ?? 0));
          if (active && remaining > best) { best = remaining; bestName = o.name; }
        }
        setOrgRemaining(best);
        setOrgName(bestName);
      });
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [user]);

  // Load Payme MERCHANT_ID + sandbox toggle from app_settings
  useEffect(() => {
    supabase
      .from("app_settings")
      .select("key, value")
      .in("key", ["payme_merchant_id", "payme_use_sandbox"])
      .then(({ data }) => {
        for (const row of data || []) {
          if (row.key === "payme_merchant_id") {
            const v = row.value;
            if (typeof v === "string") setPaymeMerchantId(v);
            else if (v && typeof (v as any).id === "string") setPaymeMerchantId((v as any).id);
          } else if (row.key === "payme_use_sandbox") {
            setPaymeSandbox(row.value === true);
          }
        }
      });
  }, []);

  const hasPaidCredit = paidChecks > 0;

  // Subscription helpers (Tashkent local date)
  const todayTashkent = new Date(
    new Date().toLocaleString("en-US", { timeZone: "Asia/Tashkent" }),
  )
    .toISOString()
    .slice(0, 10);
  const subscriptionActive =
    !!subscriptionExpiresAt && new Date(subscriptionExpiresAt).getTime() > Date.now();
  const subscriptionLabel = subscriptionTier === "yearly" ? "Ustoz PRO" : "Ustoz";
  const dailyUsedToday = dailyCheckDate === todayTashkent ? dailyCheckCount : 0;
  const dailyRemaining = Math.max(0, TEACHER_DAILY_LIMIT - dailyUsedToday);
  const subscriptionAvailable = subscriptionActive && dailyRemaining > 0;

  // Universitet a'zosi bo'lib, tashkilot kvotasi qolgan bo'lsa — kvotadan tekshiradi.
  const hasOrgQuota = orgRemaining > 0;
  // Admins (testMode), paid credits, active subscribers YOKI universitet kvotasi
  // bo'lganlar to'lovsiz boshlay oladi.
  const canStartImmediately = testMode || hasPaidCredit || subscriptionAvailable || hasOrgQuota;
  const subscriptionLimitBlocked = !testMode && subscriptionActive && dailyRemaining === 0 && !hasPaidCredit && !hasOrgQuota;

  const isAcceptedFile = (name: string) =>
    ACCEPTED_EXTENSIONS.some((ext) => name.toLowerCase().endsWith(ext));

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped && isAcceptedFile(dropped.name)) {
      if (dropped.size > MAX_FILE_SIZE_BYTES) {
        toast({
          title: "Fayl juda katta",
          description: "Maksimal hajm 50MB. Iltimos, kichikroq fayl yuklang.",
          variant: "destructive",
        });
        return;
      }
      setFile(dropped);
      setStep(1);
    } else if (dropped) {
      toast({
        title: "Format qo'llab-quvvatlanmaydi",
        description: "PDF, DOCX, DOC, PPT, PPTX, RTF yoki TXT yuklang.",
        variant: "destructive",
      });
    }
  }, [toast]);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) {
      if (selected.size > MAX_FILE_SIZE_BYTES) {
        toast({
          title: "Fayl juda katta",
          description: "Maksimal hajm 50MB. Iltimos, kichikroq fayl yuklang.",
          variant: "destructive",
        });
        // input ni reset qilamiz, qayta tanlash mumkin bo'lsin
        e.target.value = "";
        return;
      }
      setFile(selected);
      setStep(1);
    }
  };

  const handleReceiptUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected && selected.type.startsWith("image/")) {
      if (selected.size > MAX_RECEIPT_SIZE_BYTES) {
        toast({
          title: "Chek rasmi juda katta",
          description: "Maksimal hajm 8MB. Iltimos, kichikroq rasm yuklang.",
          variant: "destructive",
        });
        e.target.value = "";
        return;
      }
      setReceipt(selected);
      setReceiptPreview(URL.createObjectURL(selected));
      setReceiptVerified(false);
    }
  };

  const copyCard = async () => {
    try {
      await navigator.clipboard.writeText(CARD_NUMBER.replace(/\s/g, ""));
      toast({ title: "Karta raqami nusxalandi" });
    } catch {
      toast({ title: "Nusxalashda xatolik", variant: "destructive" });
    }
  };

  const verifyReceipt = async () => {
    if (!receipt) return;
    setVerifying(true);
    try {
      // ⚡ TEZKOR: rasmni yuborishdan oldin maks 1280px ga siqamiz
      // (JPEG q=0.75). Bu payloadni 5-10x kichraytiradi va AI vision
      // chaqiruvini sezilarli darajada tezlashtiradi.
      const base64 = await compressImageToDataUrl(receipt, 2000, 0.92);

      const selectedDoc = docTypes.find((d) => d.id === docType);
      const { data, error } = await supabase.functions.invoke("verify-receipt", {
        body: {
          receiptUrl: base64,
          expectedAmount: PAYME_PRICE_NUM,
          docType: selectedDoc?.label || (
            plan === "teacher" ? "Ustoz oylik obunasi"
            : plan === "yearly" ? "Ustoz PRO yillik obunasi"
            : plan === "humanize-monthly" ? "Humanizer oylik obunasi"
            : plan === "humanize-single" ? "Humanizer 1 marta"
            : ""
          ),
          plan,
        },
      });

      if (error) throw error;

      if (data.isValid) {
        setReceiptVerified(true);
        toast({
          title: "✅ To'lov tasdiqlandi!",
          description:
            plan === "teacher"
              ? "Ustoz oylik obunasi 30 kunga faollashtirildi."
              : plan === "yearly"
                ? "Ustoz PRO yillik obunasi 365 kunga faollashtirildi."
                : plan === "humanize-monthly"
                  ? "Humanizer oylik obunasi 30 kunga faollashtirildi."
                  : `${data.paymentMethod} orqali ${data.amount} UZS to'lov aniqlandi.`,
        });
        // Profilni qayta yuklash — UI yangilanishi uchun
        if (user) {
          const { data: prof } = await supabase
            .from("profiles")
            .select("paid_checks, subscription_tier, subscription_expires_at, daily_check_count, daily_check_date, bonus_balance")
            .eq("user_id", user.id)
            .maybeSingle();
          if (prof) {
            setPaidChecks(Number(prof.paid_checks ?? 0));
            setSubscriptionTier((prof as any).subscription_tier ?? null);
            setSubscriptionExpiresAt((prof as any).subscription_expires_at ?? null);
            setDailyCheckCount(Number((prof as any).daily_check_count ?? 0));
            setDailyCheckDate((prof as any).daily_check_date ?? null);
          }
        }
      } else if (data.pending) {
        toast({
          title: "⏳ Qo'lda tekshirilmoqda",
          description: data.reason || "Cheking admin tomonidan tekshirilmoqda. Tez orada javob beriladi.",
        });
      } else {
        toast({
          title: "❌ To'lov tasdiqlanmadi",
          description: data.reason || "Chek summasi mos kelmadi yoki noto'g'ri chek.",
          variant: "destructive",
        });
      }
    } catch (e) {
      console.error("Receipt verification error:", e);
      toast({
        title: "Xatolik",
        description: "Chekni tekshirishda xatolik yuz berdi. Qayta urinib ko'ring.",
        variant: "destructive",
      });
    } finally {
      setVerifying(false);
    }
  };

  const extractTextFromFile = async (file: File): Promise<string> => {
    if (file.name.toLowerCase().endsWith(".pdf")) {
      const pdfjs = await import("pdfjs-dist");
      let workerOk = false;
      try {
        // @ts-ignore - worker URL import
        const workerSrc = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
        pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
        workerOk = true;
      } catch (workerErr) {
        console.warn("PDF worker yuklashda xatolik, fallback rejimida ishlaymiz:", workerErr);
      }

      const arrayBuffer = await file.arrayBuffer();
      // disableWorker holatida ham ishlaydi (mobil brauzerlar uchun fallback)
      const loadingTask = pdfjs.getDocument({
        data: arrayBuffer,
        disableAutoFetch: true,
        disableStream: true,
        // Agar worker URL yuklanmagan bo'lsa — main thread'da o'qiymiz.
        // Bu sekinroq, lekin ishonchli (mobil/sekin tarmoq uchun).
        disableWorker: !workerOk,
      } as any);
      const pdf = await loadingTask.promise;
      const totalPages = Math.min(pdf.numPages, MAX_PDF_PAGES);
      const Y_TOLERANCE = 3;
      let fullText = "";

      for (let i = 1; i <= totalPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        const items = (content.items as any[])
          .filter((item) => item.str?.trim())
          .map((item) => ({
            str: item.str,
            x: item.transform?.[4] ?? 0,
            y: item.transform?.[5] ?? 0,
            width: item.width || item.str.length * 5,
          }));

        const midX = page.getViewport({ scale: 1 }).width / 2;
        const columns = [
          items.filter((item) => item.x <= midX + 20),
          items.filter((item) => item.x > midX + 20),
        ].filter((column) => column.length > 0);

        const pageText = columns
          .map((column) => {
            const lineMap = new Map<number, Array<{ str: string; x: number; width: number }>>();
            column.forEach((item) => {
              const y = Math.round(item.y / Y_TOLERANCE) * Y_TOLERANCE;
              if (!lineMap.has(y)) lineMap.set(y, []);
              lineMap.get(y)!.push({ str: item.str, x: item.x, width: item.width });
            });

            return Array.from(lineMap.entries())
              .sort((a, b) => b[0] - a[0])
              .map(([, lineItems]) => {
                lineItems.sort((a, b) => a.x - b.x);
                let line = "";
                for (let j = 0; j < lineItems.length; j++) {
                  if (j > 0 && lineItems[j].x - (lineItems[j - 1].x + lineItems[j - 1].width) > 10) {
                    line += "  ";
                  }
                  line += lineItems[j].str;
                  if (j < lineItems.length - 1) line += " ";
                }
                return line.trim();
              })
              .filter(Boolean)
              .join("\n");
          })
          .join("\n\n");

        fullText += pageText + "\n\n";
        // Har sahifadan keyin UI ga nafas beramiz — mobilda qotishni oldini oladi
        await yieldToUI();
        // Yetarli matn to'plansa to'xtaymiz
        if (fullText.length > MAX_ANALYSIS_TEXT_CHARS * 3) break;
      }

      return fullText.replace(/\n{3,}/g, "\n\n").trim();
    }

    if (file.name.toLowerCase().endsWith(".docx")) {
      // Mammoth.extractRawText jadval, footnote, header/footer va textbox
      // ichidagi matnlarni o'tkazib yuboradi — bu 50-sahifalik BMI ni 1300
      // so'zga aylantirib qo'yadi. Shuning uchun DOCXni o'zimiz aniq parse
      // qilamiz: JSZip orqali ochib, barcha XML qismlardan matnni yig'amiz.
      const JSZip = (await import("jszip")).default;
      const arrayBuffer = await file.arrayBuffer();
      const zip = await JSZip.loadAsync(arrayBuffer);

      // Qaysi XML fayllarni o'qiymiz:
      //  - document.xml  (asosiy matn)
      //  - footnotes.xml / endnotes.xml  (izohlar)
      //  - header*.xml / footer*.xml      (yuqori/quyi qatorlar)
      //  - comments.xml                   (sharhlar)
      // Bularning HAR BIRIDA jadval, textbox va boshqa elementlar ichida
      // <w:p> paragraflari joylashgan — biz ularning ichidagi <w:t> matnlarini
      // ketma-ket o'qib chiqamiz.
      // Eng keng yondashuv: /word/ ichidagi har qanday .xml fayldan matnni
      // chiqaramiz. <w:t> bo'lmagan fayllar (styles.xml, settings.xml)
      // umuman matn qo'shmaydi — xavfsiz.
      const targetNames: string[] = [];
      for (const name of Object.keys(zip.files)) {
        if (name.startsWith("word/") && name.endsWith(".xml")) {
          targetNames.push(name);
        }
      }
      // document.xml birinchi bo'lsin, qolganlari alfavit tartibida
      targetNames.sort((a, b) => {
        if (a === "word/document.xml") return -1;
        if (b === "word/document.xml") return 1;
        return a.localeCompare(b);
      });

      const decode = (s: string) =>
        s
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .replace(/&quot;/g, '"')
          .replace(/&apos;/g, "'")
          .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
          .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(parseInt(d, 10)))
          .replace(/&amp;/g, "&");

      const extractTextFromXml = (xml: string): string => {
        // Paragraflar va qator uzilishlarini ¶ va \n bilan belgilab,
        // <w:t>...</w:t> matn parchalarini ketma-ket yig'amiz.
        const out: string[] = [];
        // Tokenizer: <w:p ...> | </w:p> | <w:br ...> | <w:tab ...> | <w:t ...>...</w:t>
        const re = /<w:p\b[^>]*\/?>|<\/w:p>|<w:br\b[^>]*\/?>|<w:tab\b[^>]*\/?>|<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g;
        let m: RegExpExecArray | null;
        while ((m = re.exec(xml)) !== null) {
          const tag = m[0];
          if (tag.startsWith("<w:p") && !tag.startsWith("</w:p")) {
            out.push("\n");
          } else if (tag === "</w:p>") {
            out.push("\n");
          } else if (tag.startsWith("<w:br")) {
            out.push("\n");
          } else if (tag.startsWith("<w:tab")) {
            out.push("\t");
          } else if (m[1] !== undefined) {
            out.push(decode(m[1]));
          }
        }
        return out.join("").replace(/\n{3,}/g, "\n\n").trim();
      };

      const parts: string[] = [];
      for (const name of targetNames) {
        const f = zip.file(name);
        if (!f) continue;
        try {
          const xml = await f.async("string");
          const txt = extractTextFromXml(xml);
          if (txt) parts.push(txt);
        } catch (e) {
          console.warn(`DOCX extract failed for ${name}:`, e);
        }
        // UI ga nafas beramiz
        await yieldToUI();
      }

      let extracted = parts.join("\n\n").trim();

      // Quvvatlangan fallback: mammoth.convertToHtml — jadval va ro'yxatlarni
      // qo'shimcha ravishda chiqaradi. Agar manual parse natijasi fayl o'lchamiga
      // mos kelmasa (juda kichik bo'lsa), HTMLdan ham urinib ko'ramiz va
      // qaysi biri ko'proq matn bersa, shuni olamiz.
      const fileSizeKb = arrayBuffer.byteLength / 1024;
      const expectedMinChars = Math.max(500, Math.floor(fileSizeKb * 8)); // taxminan 8 belgi/KB
      if (extracted.length < expectedMinChars) {
        try {
          const mammoth = await import("mammoth");
          // 1) Avval raw text
          const rawResult = await mammoth.extractRawText({ arrayBuffer });
          if (rawResult.value.length > extracted.length) {
            extracted = rawResult.value.trim();
          }
          // 2) HTMLdan ham urinish — jadval ichidagi matnlar ko'proq olinishi mumkin
          const htmlResult = await mammoth.convertToHtml({ arrayBuffer });
          const htmlText = (htmlResult.value || "")
            .replace(/<\/(p|li|h\d|td|th|tr|div)>/gi, "$&\n")
            .replace(/<[^>]+>/g, "")
            .replace(/&nbsp;/gi, " ")
            .replace(/&amp;/gi, "&")
            .replace(/&lt;/gi, "<")
            .replace(/&gt;/gi, ">")
            .replace(/&quot;/gi, '"')
            .replace(/&apos;|&#39;/gi, "'")
            .replace(/\n{3,}/g, "\n\n")
            .trim();
          if (htmlText.length > extracted.length * 1.1) {
            extracted = htmlText;
          }
        } catch (e) {
          console.warn("Mammoth fallback failed:", e);
        }
      }

      console.log(`DOCX extracted: ${extracted.length} chars from ${targetNames.length} XML parts (file ${fileSizeKb.toFixed(0)} KB)`);
      return extracted;
    }

    if (file.name.toLowerCase().endsWith(".pptx")) {
      const JSZip = (await import("jszip")).default;
      const arrayBuffer = await file.arrayBuffer();
      const zip = await JSZip.loadAsync(arrayBuffer);
      const slideFiles = Object.keys(zip.files)
        .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
        .sort();
      let text = "";
      for (const name of slideFiles) {
        const xml = await zip.files[name].async("string");
        const matches = xml.match(/<a:t[^>]*>([^<]*)<\/a:t>/g) || [];
        text += matches.map((m) => m.replace(/<[^>]+>/g, "")).join(" ") + "\n\n";
      }
      return text.trim();
    }

    // .doc / .ppt / .rtf / .odt / .txt — try basic text extraction
    return await file.text();
  };

  const handleStartCheck = async () => {
    if (!docType) return;
    if (inputMode === "file" && !file) return;
    if (inputMode === "text" && pastedText.trim().length < 50) return;
    if (checking) return; // guard against double-clicks
    setChecking(true);

    try {
      // Quota is now reserved & consumed atomically server-side inside
      // the `check-plagiarism` edge function. The frontend no longer
      // touches `paid_checks` / `daily_check_count` directly — that was
      // bypassable by calling the function directly. We just do a quick
      // pre-flight UX check and let the server be the source of truth.
      const hasAccess =
        receiptVerified || testMode || hasPaidCredit || subscriptionAvailable || hasOrgQuota;
      if (!hasAccess) {
        toast({
          title: subscriptionActive ? "Kunlik limit tugagan" : "Tekshiruv mavjud emas",
          description: subscriptionActive
            ? "Bugungi Ustoz tarifi limiti tugagan. Ertaga qayta urinib ko'ring."
            : "Iltimos, avval to'lov qiling.",
          variant: "destructive",
        });
        setChecking(false);
        if (!subscriptionActive) setStep(2);
        return;
      }

      const refundCredit = async () => {
        // No-op: server handles refunds via `refund_any_check` when needed.
      };

      let text: string;
      let sourceFileName: string;
      if (inputMode === "text") {
        text = pastedText;
        sourceFileName = "Qoyilgan matn.txt";
      } else try {
        // UI ga "Tekshirilmoqda..." holatini ko'rsatish uchun nafas beramiz
        await yieldToUI();
        text = await extractTextFromFile(file!);
        sourceFileName = file!.name;
      } catch (extractErr) {
        await refundCredit();
        console.error("File extract error:", extractErr);
        toast({
          title: "Faylni o'qib bo'lmadi",
          description:
            "Fayl buzilgan yoki juda katta bo'lishi mumkin. Boshqa fayl yoki formatda urinib ko'ring (PDF, DOCX).",
          variant: "destructive",
        });
        setChecking(false);
        return;
      }

      if (text.trim().length < 50) {
        await refundCredit();
        toast({
          title: "Xatolik",
          description:
            inputMode === "text"
              ? "Matn juda qisqa. Kamida 50 ta belgi kiriting."
              : "Fayldan yetarli matn ajratib olinmadi. Boshqa formatda urinib ko'ring.",
          variant: "destructive",
        });
        setChecking(false);
        return;
      }

      const textForAnalysis = text
        .replace(/\u0000/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, MAX_ANALYSIS_TEXT_CHARS);

      // Foydalanuvchiga ajratib olingan matn hajmini darhol ko'rsatamiz —
      // agar fayl katta bo'lsa-yu, matn juda oz chiqsa, demak fayl
      // skanerlangan rasm bo'lishi mumkin va qayta yuklash kerak.
      const extractedCharCount = textForAnalysis.length;
      const extractedWordCount = textForAnalysis.split(/\s+/).filter(Boolean).length;
      if (inputMode === "file" && file) {
        const fileSizeKb = file.size / 1024;
        if (fileSizeKb > 200 && extractedCharCount < 5000) {
          toast({
            title: "Diqqat: matn kam ajratib olindi",
            description: `Fayl hajmi: ${fileSizeKb.toFixed(0)} KB, lekin faqat ${extractedCharCount.toLocaleString("ru-RU")} belgi (${extractedWordCount} so'z) ajratildi. Fayl skaner qilingan rasmlar shaklida bo'lishi mumkin.`,
            variant: "destructive",
          });
        } else {
          toast({
            title: "Matn ajratildi",
            description: `${extractedCharCount.toLocaleString("ru-RU")} belgi · ${extractedWordCount.toLocaleString("ru-RU")} so'z tekshiriladi...`,
          });
        }
      }

      const selectedDoc = docTypes.find((d) => d.id === docType);

      // Tarmoq bilan bog'liq vaqtinchalik xatolarda (timeout, 502/503/504,
      // "Failed to fetch") avtomatik 2 marta qayta urinamiz. Bu mobil 4G
      // foydalanuvchilarda eng ko'p uchraydigan "ishlamayapti" sababi.
      const invokeWithRetry = async () => {
        let lastErr: any = null;
        for (let attempt = 1; attempt <= 3; attempt++) {
          const res = await supabase.functions.invoke("check-plagiarism", {
            body: {
              text: textForAnalysis,
              docType: selectedDoc?.label || "",
              fileName: sourceFileName,
            },
          });
          if (!res.error) return res;
          lastErr = res.error;
          // Faqat tarmoq/server vaqtinchalik xatolarini qayta urinamiz.
          let status = 0;
          try {
            // @ts-ignore
            status = (res.error as any)?.context?.status || 0;
          } catch (_) { /* noop */ }
          const msg = String((res.error as any)?.message || "");
          const isTransient =
            status === 0 ||
            status === 408 ||
            status === 429 ||
            (status >= 500 && status < 600) ||
            /Failed to fetch|NetworkError|timeout|aborted/i.test(msg);
          if (!isTransient || attempt === 3) return res;
          // 1.5s, 3s exponential backoff
          await new Promise((r) => setTimeout(r, attempt * 1500));
        }
        return { data: null, error: lastErr } as any;
      };
      const { data, error } = await invokeWithRetry();

      if (error) {
        await refundCredit();
        // supabase.functions.invoke yashirib qo'yadigan, server qaytargan
        // haqiqiy xato matnini ajratib olishga harakat qilamiz.
        let serverMsg = "";
        let serverStatus = 0;
        try {
          // @ts-ignore — context xato obyektida bo'lishi mumkin
          const ctxRes: Response | undefined = (error as any)?.context;
          if (ctxRes && typeof ctxRes.json === "function") {
            serverStatus = ctxRes.status || 0;
            const body = await ctxRes.json().catch(() => null);
            if (body?.error) serverMsg = String(body.error);
          }
        } catch (_) {/* noop */}
        // Sessiya tugagan yoki yaroqsiz — foydalanuvchini qayta kirishga yo'naltiramiz.
        if (serverStatus === 401 || /aniqlanmadi|Avtorizatsiya/i.test(serverMsg)) {
          toast({
            title: "Sessiya tugagan",
            description: "Iltimos, qaytadan tizimga kiring.",
            variant: "destructive",
          });
          await supabase.auth.signOut().catch(() => {});
          navigate("/login");
          return;
        }
        const e2: any = new Error(serverMsg || (error as any)?.message || "Tekshirishda xatolik");
        e2.serverMsg = serverMsg;
        throw e2;
      }

      // History is now written server-side by the edge function (check-plagiarism)
      // to prevent clients from inserting fake free checks. Credit was already
      // consumed atomically inside the edge function as well.

      // 🔒 Reset payment/receipt state so the SAME receipt can never be
      // reused for the next check. User must upload a fresh receipt or
      // pay again via Payme to get a new credit.
      setReceiptVerified(false);
      setReceipt(null);
      setReceiptPreview(null);

      // Natijani saqlaymiz — progress overlay 100% ga yetkazib, /results ga o'tadi.
      // (navigate to'g'ridan-to'g'ri emas — chiroyli yakuniy animatsiya uchun)
      setResultState({
          fileName: sourceFileName,
          docType,
          authorName: authorName.trim() || undefined,
          topic: topic.trim() || undefined,
          price: selectedDoc?.price,
          historyId: data.historyId,
          originalityPercent: data.originalityPercent,
          plagiarismPercent: data.plagiarismPercent,
          sc1: data.sc1,
          sc2: data.sc2,
          aiPercent: data.aiPercent,
          summary: data.summary,
          wordCount: data.wordCount,
          sentencesAnalyzed: data.sentencesAnalyzed,
          sourcesChecked: data.sourcesChecked,
          databasesUsed: data.databasesUsed,
          sources: data.sources,
          matchedSentences: data.matchedSentences,
          moduleBreakdown: data.moduleBreakdown,
          extraModules: data.extraModules,
          detectedLanguage: data.detectedLanguage,
          analyzedText: data.analyzedText,
          aiSentenceScores: data.aiSentenceScores,
          citationAnalysis: data.citationAnalysis,
          translationPlagiarism: data.translationPlagiarism,
      });
    } catch (e) {
      console.error("Check error:", e);
      const msg = (e as any)?.serverMsg
        || (e instanceof Error ? e.message : "")
        || "Tekshirishda xatolik yuz berdi. Qayta urinib ko'ring.";
      toast({
        title: "Xatolik",
        description: msg,
        variant: "destructive",
      });
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Premium tekshiruv jarayoni overlay'i */}
      <AnimatePresence>
        {(checking || resultState) && (
          <CheckingProgress
            fileName={inputMode === "text" ? "Qo'yilgan matn" : file?.name}
            docTypeLabel={docTypes.find((d) => d.id === docType)?.label}
            ready={!!resultState}
            onComplete={() => {
              if (resultState) navigate("/results", { state: resultState });
            }}
          />
        )}
      </AnimatePresence>
      <SEO
        title="Plagiat va AI tekshirish — fayl yuklang | antiplagiat-edu.uz"
        description="PDF yoki DOCX faylni yuklang va 2 daqiqada plagiat foizi, AI matn aniqlash hamda rasmiy QR-sertifikatni oling."
        path="/check"
      />
      <Navbar />
      <main className="flex-1 py-12">
        <div className="container max-w-2xl">
          {/* Steps indicator */}
          <div className="mb-10 flex items-center justify-center gap-2">
            {steps.map((s, i) => (
              <div key={i} className="flex items-center gap-2">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-medium transition-colors ${
                    i <= step
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-muted-foreground"
                  }`}
                >
                  {i < step ? <CheckCircle className="h-5 w-5" /> : <s.icon className="h-4 w-4" />}
                </div>
                <span className={`hidden text-sm sm:block ${i <= step ? "font-medium" : "text-muted-foreground"}`}>
                  {s.label}
                </span>
                {i < steps.length - 1 && <div className="mx-2 h-px w-8 bg-border" />}
              </div>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {profileLoading && user && (
              <motion.div
                key="profile-loading"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="flex flex-col items-center justify-center rounded-2xl border border-border p-10 text-center"
              >
                <Loader2 className="mb-3 h-6 w-6 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">Profil va tarif tekshirilmoqda...</p>
              </motion.div>
            )}

            {/* Step 0: Upload yoki Matn kiritish */}
            {!profileLoading && step === 0 && (
              <motion.div
                key="upload"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
              >
                {/* Rejim tanlash toggle */}
                <div className="mb-4 inline-flex rounded-lg border border-border bg-muted/30 p-1">
                  <button
                    type="button"
                    onClick={() => setInputMode("file")}
                    className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                      inputMode === "file"
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Fayl yuklash
                  </button>
                  <button
                    type="button"
                    onClick={() => setInputMode("text")}
                    className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                      inputMode === "text"
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Matn kiritish
                  </button>
                </div>

                {inputMode === "file" ? (
                  <div
                    onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    role="button"
                    tabIndex={0}
                    className={`rounded-2xl border-2 border-dashed p-10 sm:p-16 text-center transition-colors cursor-pointer ${
                      dragOver ? "border-primary bg-primary/5" : "border-border"
                    }`}
                  >
                    <Upload className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
                    <p className="mb-2 text-lg font-medium">Faylni bu yerga tashlang</p>
                    <p className="mb-6 text-sm text-muted-foreground">PDF, DOCX, DOC, PPT, PPTX, RTF, TXT — 50MB gacha</p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept={ACCEPT_ATTR}
                      onChange={handleFileInput}
                      className="hidden"
                    />
                    <Button
                      variant="outline"
                      type="button"
                      onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                    >
                      Faylni tanlash
                    </Button>
                  </div>
                ) : (
                  (() => {
                    const pastedWordCount = pastedText.trim().split(/\s+/).filter(Boolean).length;
                    const tooLong = pastedWordCount > MAX_PASTE_WORDS;
                    const tooShort = pastedText.trim().length > 0 && pastedText.trim().length < 50;
                    return (
                      <div className="rounded-2xl border-2 border-border p-5">
                        <div className="mb-2 flex items-center justify-between">
                          <label className="text-sm font-medium">Tekshiriladigan matn</label>
                          <span
                            className={`text-xs ${
                              tooLong ? "text-destructive font-medium" :
                              pastedWordCount > MAX_PASTE_WORDS * 0.85 ? "text-amber-500" :
                              "text-muted-foreground"
                            }`}
                          >
                            {pastedWordCount.toLocaleString()} / {MAX_PASTE_WORDS.toLocaleString()} so'z
                          </span>
                        </div>
                        <textarea
                          value={pastedText}
                          onChange={(e) => setPastedText(e.target.value)}
                          placeholder="Matnni shu yerga joylashtiring yoki yozing..."
                          className="min-h-[320px] w-full resize-none rounded-md border border-border bg-background p-3 text-sm leading-relaxed focus:border-primary focus:outline-none"
                        />
                        {tooShort && (
                          <p className="mt-2 text-xs text-amber-600">⚠ Kamida 50 ta belgi kerak</p>
                        )}
                        {tooLong && (
                          <p className="mt-2 text-xs text-destructive">
                            ⚠ Matn juda uzun: {pastedWordCount.toLocaleString()} so'z (maksimal {MAX_PASTE_WORDS.toLocaleString()})
                          </p>
                        )}
                        <div className="mt-4 flex justify-end">
                          <Button
                            disabled={pastedText.trim().length < 50 || tooLong}
                            onClick={() => setStep(1)}
                            className="gap-2"
                          >
                            Davom etish
                            <ArrowRight className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    );
                  })()
                )}
              </motion.div>
            )}

            {/* Step 1: Doc type */}
            {!profileLoading && step === 1 && (
              <motion.div
                key="doctype"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
              >
                {file && (
                  <div className="mb-6 flex items-center gap-3 rounded-lg border border-border bg-secondary/50 p-3">
                    <FileText className="h-5 w-5 text-primary" />
                    <span className="flex-1 text-sm font-medium truncate">{file.name}</span>
                    <button onClick={() => { setFile(null); setStep(0); }}>
                      <X className="h-4 w-4 text-muted-foreground" />
                    </button>
                  </div>
                )}

                <h2 className="mb-6 text-xl font-semibold text-center">Hujjat turini tanlang</h2>

                <div className="space-y-3">
                  {docTypes.map((dt) => (
                    <button
                      key={dt.id}
                      onClick={() => setDocType(dt.id)}
                      className={`flex w-full items-center justify-between rounded-xl border p-4 text-left transition-all ${
                        docType === dt.id
                          ? "border-primary bg-primary/5 shadow-sm"
                          : "border-border hover:border-primary/30"
                      }`}
                    >
                      <span className="font-medium">{dt.label}</span>
                    </button>
                  ))}
                </div>

                {/* Muallif + mavzu — sertifikat va hisobot uchun majburiy */}
                <div className="mt-6 space-y-3 rounded-xl border border-border bg-secondary/30 p-4">
                  <p className="text-sm font-semibold">Hujjat ma'lumotlari</p>
                  <p className="text-xs text-muted-foreground -mt-2">
                    Bu ma'lumotlar sertifikat va batafsil hisobotda ko'rsatiladi.
                  </p>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium" htmlFor="authorNameInput">
                      Ism Familiya (muallif) *
                    </label>
                    <input
                      id="authorNameInput"
                      type="text"
                      value={authorName}
                      onChange={(e) => setAuthorName(e.target.value)}
                      placeholder="Masalan: Ali Valiyev"
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium" htmlFor="topicInput">
                      Mavzu nomi *
                    </label>
                    <input
                      id="topicInput"
                      type="text"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      placeholder="Masalan: O'zbekiston iqtisodiyoti tahlili"
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </div>
                </div>

                <Button
                  className="mt-8 w-full gap-2"
                  size="lg"
                  disabled={!docType || !authorName.trim() || !topic.trim() || checking || subscriptionLimitBlocked}
                  onClick={() => canStartImmediately ? handleStartCheck() : setStep(2)}
                >
                  {subscriptionLimitBlocked
                    ? "Bugungi limit tugagan"
                    : canStartImmediately
                    ? (checking ? "Tekshirilmoqda..."
                        : subscriptionAvailable ? `${subscriptionLabel} tarifi bilan tekshirish`
                        : (hasOrgQuota && !hasPaidCredit) ? "Universitet kvotasidan tekshirish"
                        : "Tekshirishni boshlash")
                    : "To'lovga o'tish"}
                  <ArrowRight className="h-4 w-4" />
                </Button>
                {!testMode && hasOrgQuota && !hasPaidCredit && !subscriptionAvailable && (
                  <p className="mt-3 text-center text-xs text-primary">
                    🏛 {orgName ? `"${orgName}"` : "Universitet"} kvotasidan tekshirasiz · {orgRemaining} ta tekshiruv qoldi
                  </p>
                )}
                {!testMode && hasPaidCredit && (
                  <p className="mt-3 text-center text-xs text-success">
                    ✅ Sizda {paidChecks} ta to'langan tekshiruv mavjud
                  </p>
                )}
                {!testMode && subscriptionAvailable && (
                  <p className="mt-3 text-center text-xs text-success">
                    ⭐ {subscriptionLabel} tarifi faol · bugun {dailyRemaining} ta tekshiruv qoldi (kunlik limit {TEACHER_DAILY_LIMIT})
                  </p>
                )}
                {!testMode && subscriptionActive && dailyRemaining === 0 && (
                  <p className="mt-3 text-center text-xs text-destructive">
                    ⚠️ Bugungi limit ({TEACHER_DAILY_LIMIT} ta) tugadi. Ertaga qayta urinib ko'ring.
                  </p>
                )}
              </motion.div>
            )}

            {/* Step 2: Payment */}
            {!profileLoading && step === 2 && (
              <motion.div
                key="payment"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
              >
                <div className="rounded-2xl border border-border p-8">
                  <h2 className="mb-6 text-xl font-semibold text-center">To'lov</h2>

                  {isSubscriptionPlan && (
                    <div className="mb-4 rounded-lg border-2 border-primary/40 bg-primary/5 p-4 text-center">
                      <p className="text-sm font-semibold text-primary">
                        {plan === "yearly"
                          ? "👑 Ustoz PRO — yillik obuna"
                          : "⭐ Ustoz tarifi — oylik obuna"}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {plan === "yearly" ? "365 kun" : "30 kun"} davomida cheksiz tekshiruv (kuniga {TEACHER_DAILY_LIMIT} tagacha)
                      </p>
                    </div>
                  )}

                  {subscriptionAvailable && isPlagiarismSubscriptionPlan && (
                    <div className="mb-4 rounded-lg border-2 border-success/40 bg-success/5 p-4 text-center">
                      <p className="text-sm font-semibold text-success">
                        ✅ {subscriptionLabel} tarifi faol — to'lov talab qilinmaydi
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Bugun {dailyRemaining} ta tekshiruv qoldi. Fayl yuklab, tekshiruvni boshlashingiz mumkin.
                      </p>
                      <Button className="mt-3" onClick={() => setStep(file ? 1 : 0)}>
                        Tekshiruvga o'tish
                      </Button>
                    </div>
                  )}

                  <div className="mb-6 space-y-2 rounded-lg bg-secondary/50 p-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Fayl:</span>
                      <span className="font-medium truncate max-w-[200px]">{file?.name || "—"}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Turi:</span>
                      <span className="font-medium">
                        {plan === "yearly"
                          ? "Ustoz PRO yillik obuna"
                          : plan === "teacher"
                            ? "Ustoz oylik obunasi"
                            : docTypes.find((d) => d.id === docType)?.label || "—"}
                      </span>
                    </div>
                    <div className="border-t border-border pt-2 flex justify-between">
                      <span className="font-medium">Jami:</span>
                      <span className="text-lg font-bold text-primary">
                        {PAYME_PRICE_LABEL} UZS
                      </span>
                    </div>
                  </div>

                  {!(subscriptionAvailable && isPlagiarismSubscriptionPlan) && (
                  <div className="space-y-3">
                    {/* Bonusdan to'lov — agar etarli balans bo'lsa */}
                    {plan === "single" && bonusBalance >= 27000 && (
                      <div className="rounded-xl border-2 border-amber-400 bg-gradient-to-br from-amber-50 to-orange-50 p-5 dark:from-amber-500/10 dark:to-orange-500/10 dark:border-amber-500/40">
                        <div className="mb-3 flex items-start gap-2">
                          <span className="text-lg">🎁</span>
                          <div>
                            <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                              Sizda <strong>{bonusBalance.toLocaleString("ru-RU")} so'm</strong> bonus bor!
                            </p>
                            <p className="text-xs text-amber-800/80 dark:text-amber-300/80">
                              Bonusdan to'lab haqiqiy pul to'lamasdan tekshiruvni boshlashingiz mumkin.
                            </p>
                          </div>
                        </div>
                        <Button
                          className="w-full bg-amber-500 hover:bg-amber-600 text-white"
                          size="lg"
                          disabled={bonusSpending}
                          onClick={async () => {
                            if (!user) return;
                            setBonusSpending(true);
                            try {
                              const { data, error } = await supabase.rpc("spend_bonus_check");
                              if (error) {
                                toast({ title: "Xatolik", description: error.message, variant: "destructive" });
                                return;
                              }
                              const res = data as { ok: boolean; reason?: string; balance?: number };
                              if (!res?.ok) {
                                toast({
                                  title: "Sarflab bo'lmadi",
                                  description: res?.reason === "insufficient" ? "Balans yetarli emas" : "Xato",
                                  variant: "destructive",
                                });
                                return;
                              }
                              toast({
                                title: "✅ Bonusdan to'lov",
                                description: "1 ta tekshiruv qo'shildi — endi tekshiruvni boshlashingiz mumkin.",
                              });
                              setBonusBalance(res.balance ?? 0);
                              setPaidChecks((c) => c + 1);
                              // Foydalanuvchi avval fayl yuklab kelgan bo'lsa, darrov boshlaymiz
                              setStep(file ? 1 : 0);
                            } catch (e) {
                              toast({
                                title: "Xatolik",
                                description: e instanceof Error ? e.message : "Xato",
                                variant: "destructive",
                              });
                            } finally {
                              setBonusSpending(false);
                            }
                          }}
                        >
                          {bonusSpending ? "Sarflanmoqda..." : `🎁 Bonusdan to'lash (−27,000 so'm)`}
                        </Button>
                      </div>
                    )}

                    {/* Payme online checkout — recommended */}
                    <div className="rounded-xl border-2 border-success/40 bg-success/5 p-5">
                      <div className="flex items-center gap-2 mb-3 justify-center">
                        <CreditCard className="h-5 w-5 text-success" />
                        <span className="font-semibold text-success">Payme orqali onlayn to'lov (tavsiya etiladi)</span>
                      </div>
                      <p className="text-xs text-muted-foreground text-center mb-3">
                        {plan === "yearly"
                          ? "To'lov tasdiqlangach, 365 kunlik Ustoz PRO obunasi avtomatik faollashadi — chek yuklash shart emas."
                          : plan === "teacher"
                            ? "To'lov tasdiqlangach, 30 kunlik Ustoz obunasi avtomatik faollashadi — chek yuklash shart emas."
                            : "To'lov tasdiqlangach, hisobingizga avtomatik 1 ta tekshiruv qo'shiladi — chek yuklash shart emas."}
                      </p>
                      <Button
                        className="w-full gap-2 bg-success hover:bg-success/90 text-primary-foreground"
                        size="lg"
                        disabled={!user || !paymeMerchantId}
                        onClick={async () => {
                          if (!user || !paymeMerchantId) return;
                          try {
                            // ⚠️ MUHIM: oldin HAQIQIY payme_invoices yozuvini yaratamiz.
                            // Avval ac.invoice_id=user.id yuborilardi — webhook real
                            // hisobni topa olmay, qattiq 27,000 so'm summani kutardi va
                            // obunalar (297k/997k/197k) "Noto'g'ri summa" xatosini berardi.
                            // Endi har bir to'lov uchun to'g'ri summa + plan saqlanadi.
                            const { data: invoice, error: invErr } = await supabase
                              .from("payme_invoices")
                              .insert({
                                user_id: user.id,
                                amount: PAYME_AMOUNT_TIYIN,
                                status: "pending",
                                plan,
                              })
                              .select("id")
                              .single();
                            if (invErr || !invoice) {
                              toast({
                                title: "Xato",
                                description: "To'lov hisobini yaratib bo'lmadi. Qaytadan urinib ko'ring.",
                                variant: "destructive",
                              });
                              return;
                            }
                            // Paycom kabineti account maydoni = "user_id" (Payme
                            // support tasdiqladi). Shuning uchun ac.user_id yuboramiz.
                            // Webhook esa shu user'ning yuqorida yaratilgan pending
                            // invoice'ini summa bo'yicha topib, to'g'ri plan'ni qo'llaydi.
                            const callback = `${window.location.origin}/check`;
                            const raw = `m=${paymeMerchantId};ac.user_id=${user.id};a=${PAYME_AMOUNT_TIYIN};c=${callback}`;
                            const encoded = btoa(raw);
                            const host = paymeSandbox ? "test.paycom.uz" : "checkout.paycom.uz";
                            window.location.href = `https://${host}/${encoded}`;
                          } catch (e) {
                            toast({
                              title: "Xato",
                              description: e instanceof Error ? e.message : "To'lovni boshlashda xato",
                              variant: "destructive",
                            });
                          }
                        }}
                      >
                        {paymeMerchantId
                          ? `Payme orqali to'lash — ${PAYME_PRICE_LABEL} so'm`
                          : "Payme sozlanmagan (admin sozlashi kerak)"}
                      </Button>
                    </div>

                    <div className="relative my-4">
                      <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
                      <div className="relative flex justify-center"><span className="bg-background px-3 text-xs text-muted-foreground">yoki karta orqali</span></div>
                    </div>

                    {/* Card transfer */}
                    <div className="rounded-xl border-2 border-primary/30 bg-primary/5 p-5">
                      <div className="flex items-center gap-2 mb-3 justify-center">
                        <CreditCard className="h-5 w-5 text-primary" />
                        <span className="font-semibold text-primary">Karta orqali o'tkazma</span>
                      </div>

                      <div className="rounded-lg border border-border bg-background p-4 mb-3">
                        <p className="text-xs text-muted-foreground mb-1">Karta raqami</p>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-lg font-semibold tracking-wider">{CARD_NUMBER}</span>
                          <Button size="sm" variant="ghost" onClick={copyCard} className="gap-1">
                            <Copy className="h-3.5 w-3.5" />
                            Nusxa
                          </Button>
                        </div>
                        <div className="mt-3 border-t border-border pt-2">
                          <p className="text-xs text-muted-foreground mb-1">Karta egasi</p>
                          <p className="font-medium">{CARD_HOLDER}</p>
                        </div>
                      </div>

                      <p className="text-xs text-muted-foreground text-center mb-3">
                        Yuqoridagi karta raqamiga aniq summani o'tkazing — keyin chekni yuklang
                      </p>

                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          variant="outline"
                          className="gap-2"
                          onClick={() => window.open(`https://payme.uz/`, "_blank")}
                        >
                          Payme
                        </Button>
                        <Button
                          variant="outline"
                          className="gap-2"
                          onClick={() => window.open(`https://click.uz/`, "_blank")}
                        >
                          Click
                        </Button>
                      </div>
                    </div>

                    <div className="relative my-4">
                      <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
                      <div className="relative flex justify-center"><span className="bg-background px-3 text-xs text-muted-foreground">To'lovdan keyin chekni yuklang</span></div>
                    </div>

                    {/* Receipt upload — barcha planlar uchun (karta orqali to'laganlar uchun) */}
                    <div className="rounded-xl border border-border p-4 bg-secondary/20">
                      <div className="mb-3 text-center space-y-1">
                        <p className="text-sm font-semibold">2-qadam: To'lov chekini yuklang</p>
                        <p className="text-xs text-muted-foreground">
                          To'lovdan keyin bank ilovasidan <b>skrinshot (rasm)</b> oling va shu yerga yuklang.
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Format: PNG, JPG yoki WEBP · Hajmi: 8MB gacha
                        </p>
                      </div>

                      {receiptPreview ? (
                        <div className="space-y-3">
                          <div className="relative">
                            <img
                              src={receiptPreview}
                              alt="To'lov cheki"
                              className="w-full max-h-48 object-contain rounded-lg border border-border"
                            />
                            <button
                              onClick={() => { setReceipt(null); setReceiptPreview(null); setReceiptVerified(false); }}
                              className="absolute top-2 right-2 rounded-full bg-background/80 p-1"
                              aria-label="Chekni o'chirish"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>

                          {!receiptVerified && (
                            <Button
                              className="w-full gap-2"
                              onClick={verifyReceipt}
                              disabled={verifying}
                            >
                              {verifying ? (
                                <>
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                  AI tekshirmoqda...
                                </>
                              ) : (
                                <>
                                  <CheckCircle className="h-4 w-4" />
                                  Chekni AI orqali tasdiqlash
                                </>
                              )}
                            </Button>
                          )}

                          {receiptVerified && (
                            <div className="flex items-center gap-2 rounded-lg bg-success/10 p-3 text-success">
                              <CheckCircle className="h-5 w-5" />
                              <span className="text-sm font-medium">To'lov tasdiqlandi!</span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <>
                          <input
                            ref={receiptInputRef}
                            type="file"
                            accept="image/png,image/jpeg,image/jpg,image/webp"
                            onChange={handleReceiptUpload}
                            className="hidden"
                          />
                          <button
                            type="button"
                            onClick={() => receiptInputRef.current?.click()}
                            className="flex w-full flex-col items-center gap-2 rounded-lg border-2 border-dashed border-border bg-background p-6 cursor-pointer hover:border-primary hover:bg-primary/5 transition-colors"
                          >
                            <Image className="h-8 w-8 text-primary" />
                            <span className="text-sm font-medium text-foreground">Chek rasmini tanlash</span>
                            <span className="text-xs text-muted-foreground">Bosing yoki rasmni shu yerga tashlang</span>
                          </button>
                          <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground text-center">
                            ⚠️ Chekda <b>to'lov summasi</b>, <b>sana</b> va <b>karta raqami</b> aniq ko'rinishi shart. Aks holda AI tasdiqlay olmaydi.
                          </p>
                        </>
                      )}
                    </div>

                    {/* Start check button (only when there is a file to check, i.e. single-check plan) */}
                    {!isSubscriptionPlan && (
                      <Button
                        className="w-full gap-2"
                        size="lg"
                        disabled={!receiptVerified || checking}
                        onClick={handleStartCheck}
                      >
                        {checking ? (
                          <>
                            <Loader2 className="h-5 w-5 animate-spin" />
                            Tekshirilmoqda...
                          </>
                        ) : (
                          <>
                            <ArrowRight className="h-5 w-5" />
                            Tekshirishni boshlash
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                  )}

                  <a
                    href="https://t.me/antiplagiat_supportbot"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 flex items-center justify-center gap-2 rounded-lg border border-border bg-secondary/40 p-3 text-sm font-medium text-foreground hover:bg-secondary transition-colors"
                  >
                    💬 Chek yuborish yoki muammo bo'lsa — support: @antiplagiat_supportbot
                  </a>

                  <button
                    onClick={() => isSubscriptionPlan ? navigate("/") : setStep(1)}
                    className="mt-4 w-full text-center text-sm text-muted-foreground hover:text-foreground"
                  >
                    ← Ortga qaytish
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default CheckPage;
