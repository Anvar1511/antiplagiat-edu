import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { FileCheck, Download, CheckCircle, ArrowLeft, Award, Send, FileText, Loader2, Wand2, Sparkles, RotateCcw, Check, Copy, ExternalLink, Share2, AlertTriangle, ShieldCheck, Brain, Globe, Layers, Hash, Sigma, ScanText, User, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import ScoreRing from "@/components/ScoreRing";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { generateCertificate, getDocTypeLabel, extractTopicFromFileName } from "@/lib/generateCertificate";
import { signOwnDocument } from "@/lib/documentUrls";
import { generateDetailedReport } from "@/lib/generateDetailedReport";
import { generateShareImage } from "@/lib/generateShareImage";
import { annotateDocument, detectAISentences } from "@/lib/detailedReportUtils";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { useI18n } from "@/i18n/I18nProvider";

// Barqaror bo'sh massiv havolasi — har renderda yangi [] yaratilmasin
const EMPTY_ARR: never[] = [];

type ReportSource = { url: string; title?: string; source?: string; module?: string; match: number; snippet?: string };
type ReportMatch = { sentence: string; match: number; sourceUrl: string; sourceTitle: string; module?: string };

const buildEvidenceSources = (rawSources: ReportSource[], matches: ReportMatch[], plagiarismPercent: number, historyId?: string): ReportSource[] => {
  if (rawSources.length > 0 || plagiarismPercent < 10) return rawSources;
  return [{
    url: `internal:analysis:${historyId || "current"}`,
    title: "Ichki tahlil modullari bo'yicha aniqlangan moslik",
    source: "Ichki tahlil",
    module: "Shablon, stilometriya, obfuskatsiya yoki fingerprint modullari",
    match: plagiarismPercent,
    snippet: matches.length > 0
      ? `${matches.length} ta shubhali jumla topildi.`
      : `${plagiarismPercent}% moslik tashqi URL manbasiz ichki modullar orqali aniqlandi.`,
  }];
};

const ResultsPage = () => {
  const { t, lang } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as {
    fileName?: string;
    docType?: string;
    authorName?: string;
    topic?: string;
    price?: string;
    historyId?: string;
    originalityPercent?: number;
    plagiarismPercent?: number;
    sc1?: number;
    sc2?: number;
    aiPercent?: number;
    summary?: string;
    wordCount?: number;
    sentencesAnalyzed?: number;
    sourcesChecked?: number;
    databasesUsed?: string[];
    sources?: ReportSource[];
    matchedSentences?: ReportMatch[];
    moduleBreakdown?: Array<{ module: string; hits: number; topMatch: number }>;
    extraModules?: Array<{ module: string; hits: number; topMatch: number; description: string; examples: string[] }>;
    detectedLanguage?: string;
    analyzedText?: string;
    aiSentenceScores?: Array<{ text: string; score: number }>;
    citationAnalysis?: {
      quotedCount?: number;
      referencesCount?: number;
      apaCount?: number;
      percent?: number;
      examples?: string[];
    };
    aiSignals?: {
      llmHolistic: number | null;
      perSentence: number | null;
      statistical: number;
      styleUniformity: number | null;
      spread: number;
      uncertain: boolean;
      version: string;
    };
    aiBlocks?: Array<{ excerpt: string; score: number }>;
    manipulation?: { homoglyphs: number; invisible: number; fancySpaces: number; score: number };
    longestFragment?: { words: number; sentence: string; source: string } | null;
    lite?: boolean;
    liteMaxChars?: number;
    // DVG-08: hujjat qisqartirilganmi va necha foizi tahlil qilindi
    truncation?: { applied: boolean; submittedChars: number; analyzedChars: number; coveragePct: number; reason: string };
    translationPlagiarism?: {
      hits?: number;
      boost?: number;
      examples?: Array<{
        original: string;
        translated: string;
        match: number;
        source: string;
        targetLang: "ru" | "en";
      }>;
    };
  } | null;

  const originalityPercent = state?.originalityPercent ?? 72;
  const plagiarismPercent = state?.plagiarismPercent ?? (100 - originalityPercent);
  const aiPercent = state?.aiPercent ?? 35;
  const wordCount = state?.wordCount ?? 0;
  const sentencesAnalyzed = state?.sentencesAnalyzed ?? 0;
  const sourcesChecked = state?.sourcesChecked ?? 0;
  // UNUMDORLIK: bu qiymatlar og'ir `annotated` useMemo'sining bog'liqliklari.
  // Avval har renderda YANGI massiv yaratilardi (`?? []` va
  // buildEvidenceSources ichidagi yangi literal), shu sababli butun
  // hujjatni belgilash har bir renderda — har toast, har akkordeon
  // ochilishida — QAYTA hisoblanardi. Endi memolangan.
  const databasesUsed = useMemo(() => state?.databasesUsed ?? EMPTY_ARR, [state?.databasesUsed]);
  const matchedSentences = useMemo(() => state?.matchedSentences ?? EMPTY_ARR, [state?.matchedSentences]);
  const sources = useMemo(
    () => buildEvidenceSources(state?.sources ?? [], matchedSentences, plagiarismPercent, state?.historyId),
    [state?.sources, matchedSentences, plagiarismPercent, state?.historyId],
  );
  const moduleBreakdown = useMemo(() => state?.moduleBreakdown ?? EMPTY_ARR, [state?.moduleBreakdown]);
  const extraModules = useMemo(() => state?.extraModules ?? EMPTY_ARR, [state?.extraModules]);
  const detectedLanguage = state?.detectedLanguage ?? "en";

  const analyzedText = state?.analyzedText ?? "";

  const { toast } = useToast();
  const { user } = useAuth();
  const [authorName, setAuthorName] = useState(state?.authorName ?? "");
  const [topic, setTopic] = useState(
    () => state?.topic || extractTopicFromFileName(state?.fileName ?? ""),
  );
  const [certGenerated, setCertGenerated] = useState(false);
  const [certId, setCertId] = useState("");
  const [verifyUrl, setVerifyUrl] = useState("");
  const [generatingReport, setGeneratingReport] = useState(false);
  const [generatingCert, setGeneratingCert] = useState(false);
  const [reportSavedUrl, setReportSavedUrl] = useState<string | null>(null);
  const [submitterName, setSubmitterName] = useState<string>("");
  const autoSavedRef = useRef(false);

  // Foydalanuvchi telefonini topshiruvchi sifatida ko'rsatamiz
  useEffect(() => {
    if (!user) return;
    const fromAuth = user.phone || user.email || "";
    if (fromAuth) setSubmitterName(fromAuth);
    // profile.phone — eng to'g'ri manba
    supabase
      .from("profiles")
      .select("phone")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.phone) setSubmitterName(data.phone);
      });
  }, [user]);

  // Agar bu tekshiruv uchun sertifikat allaqachon yaratilgan bo'lsa — qayta yaratmaymiz
  useEffect(() => {
    const hid = state?.historyId;
    if (!hid) return;
    (async () => {
      const { data } = await supabase
        .from("check_history")
        .select("certificate_url, author_name")
        .eq("id", hid)
        .maybeSingle();
      if (data?.certificate_url) {
        setCertId(hid);
        setCertGenerated(true);
        const origin = typeof window !== "undefined" ? window.location.origin : "";
        setVerifyUrl(`${origin}/verify/${hid}`);
        if (data.author_name) setAuthorName(data.author_name);
      }
    })();
  }, [state?.historyId]);

  const docTypeLabel = getDocTypeLabel(state?.docType || "other", lang);

  // ── Avtomatik batafsil hisobot saqlash ──
  // Foydalanuvchi tugma bosishini kutmasdan, natija sahifasi ochilgan zahoti
  // arqa fonda PDF generatsiya qilamiz va storage'ga yuklab qo'yamiz.
  // Shunday qilib HistoryPage da har bir tekshiruv yonida "Hisobot" tugmasi
  // ishlaydi va foydalanuvchi keyin ham yuklab olishi mumkin.
  useEffect(() => {
    if (autoSavedRef.current) return;
    if (!user || !state?.historyId) return;
    if (!analyzedText || analyzedText.trim().length < 50) return;
    const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!UUID_RE.test(state.historyId)) return;
    autoSavedRef.current = true;

    (async () => {
      try {
        // Avval tekshiramiz — yozuvda allaqachon hisobot saqlanganmi?
        const { data: row } = await supabase
          .from("check_history")
          .select("report_url")
          .eq("id", state.historyId!)
          .maybeSingle();
        if (row?.report_url) {
          // Faqat "saqlangan" bayrog'i sifatida ishlatiladi (havola sifatida emas),
          // shuning uchun yo'lning o'zini saqlaymiz — imzolangan havola muddati
          // tugab qolishi muammosi yo'q.
          setReportSavedUrl(row.report_url);
          return; // allaqachon saqlangan
        }

        const result = await generateDetailedReport({
          fileName: state?.fileName || "document.docx",
          docType: state?.docType || "other",
          authorName: state?.authorName || undefined,
          date: new Date().toISOString().slice(0, 10),
          reportId: state.historyId!,
          originalityPercent,
          plagiarismPercent,
          sc1: state?.sc1,
          sc2: state?.sc2,
          aiPercent,
          citationPercent: state?.citationAnalysis?.percent,
          citationCount:
            (state?.citationAnalysis?.quotedCount ?? 0) +
            (state?.citationAnalysis?.referencesCount ?? 0) +
            (state?.citationAnalysis?.apaCount ?? 0),
          wordCount,
          sentencesAnalyzed,
          sourcesChecked,
          detectedLanguage,
          analyzedText,
          sources,
          matchedSentences,
          aiSentenceScores: state?.aiSentenceScores,
          translationPlagiarism: state?.translationPlagiarism?.examples,
        aiSignals: state?.aiSignals,
        manipulation: state?.manipulation,
        longestFragment: state?.longestFragment,
        databasesUsed,   // DVG-02: hisobotda HAQIQIY modullar ko'rsatiladi
        truncation: state?.truncation,   // DVG-08: to'liqlik haqiqiy ma'lumotdan
        lang,
        }, { skipDownload: true });

        const reportPath = `${user.id}/${state.historyId}-report.pdf`;
        const { error: upErr } = await supabase.storage
          .from("certificates")
          .upload(reportPath, result.blob, {
            contentType: "application/pdf",
            upsert: true,
          });
        if (upErr) {
          console.warn("Auto-save report upload failed:", upErr);
          return;
        }
        await supabase
          .from("check_history")
          .update({
            report_url: reportPath,
            ...(state?.authorName ? { author_name: state.authorName } : {}),
          })
          .eq("id", state.historyId!);
        setReportSavedUrl(reportPath);
      } catch (e) {
        console.warn("Auto-save report failed (non-fatal):", e);
      }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, state?.historyId, analyzedText]);

  const getRiskLevel = (percent: number) => {
    if (percent >= 80) return { label: "Past", color: "text-success", bg: "bg-success/10", icon: CheckCircle };
    if (percent >= 60) return { label: "O'rta", color: "text-warning", bg: "bg-warning/10", icon: AlertTriangle };
    return { label: "Yuqori", color: "text-destructive", bg: "bg-destructive/10", icon: AlertTriangle };
  };

  const risk = getRiskLevel(originalityPercent);

  const humanPercent = Math.max(0, 100 - aiPercent);
  const verdict =
    originalityPercent >= 70
      ? { label: t("res.verdictPass"), icon: ShieldCheck, cls: "border-success/30 bg-success/10 text-success" }
      : originalityPercent >= 50
        ? { label: t("res.verdictReview"), icon: AlertTriangle, cls: "border-warning/30 bg-warning/10 text-warning" }
        : { label: t("res.verdictHigh"), icon: AlertTriangle, cls: "border-destructive/30 bg-destructive/10 text-destructive" };

  const handleGenerateCert = async () => {
    if (!authorName.trim()) return;
    if (!user) {
      toast({
        title: "Tizimga kiring",
        description: "Sertifikat olish uchun avval tizimga kiring.",
        variant: "destructive",
      });
      return;
    }
    setGeneratingCert(true);
    try {
      // Tekshiruv check_history yozuvi allaqachon mavjud (check-plagiarism yaratgan).
      // Faqat author_name ni yangilaymiz va shuningdek certificate_url ni keyin set qilamiz.
      // Agar historyId yo'q bo'lsa (eski sahifa), zarur hollarda yangi yozuv yaratamiz.
      let id = state?.historyId || "";
      // Agar shu yozuv uchun sertifikat allaqachon bor bo'lsa — qayta yaratmaymiz, mavjudini yuklaymiz
      if (id) {
        const { data: existing } = await supabase
          .from("check_history")
          .select("certificate_url")
          .eq("id", id)
          .maybeSingle();
        if (existing?.certificate_url) {
          const signedUrl = await signOwnDocument(existing.certificate_url);
          if (!signedUrl) throw new Error("Sertifikat faylini ochib bo'lmadi");
          const resp = await fetch(signedUrl);
          const blob = await resp.blob();
          const blobUrl = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = blobUrl;
          a.download = `sertifikat-${id}.pdf`;
          a.click();
          URL.revokeObjectURL(blobUrl);
          setCertId(id);
          setVerifyUrl(`${window.location.origin}/verify/${id}`);
          setCertGenerated(true);
          toast({ title: "Sertifikat allaqachon mavjud", description: "Mavjud sertifikat yuklab olindi." });
          return;
        }
      }
      if (!id) {
        // XAV-08: avval bu yerda YANGI check_history qatori yaratilardi va
        // unga ballar MIJOZ tomonidan yozilardi. historyId faqat sahifa
        // yangilanganda (ya'ni haqiqiy tekshiruv natijasi yo'qolganda)
        // bo'sh bo'ladi — o'sha paytda kod standart 72%/35% qiymatlariga
        // tushib, TO'QILGAN raqamlar uchun haqiqiy sertifikat berardi.
        // Endi bunday holatda sertifikat berilmaydi.
        throw new Error(
          "Bu sahifada tekshiruv natijasi topilmadi (sahifa yangilangan bo'lishi mumkin). " +
          "Sertifikatni profil tarixingizdan yuklab oling yoki ishni qaytadan tekshiring.",
        );
      } else {
        await supabase
          .from("check_history")
          .update({ author_name: authorName.trim() })
          .eq("id", id);
      }

      // 2) PDF generatsiya (avtomatik yuklanmaydi — biz qo'lda yuklaymiz)
      const result = await generateCertificate({
        fileName: state?.fileName || "document.docx",
        docType: state?.docType || "other",
        originalityPercent,
        aiPercent,
        date: new Date().toISOString().slice(0, 10),
        certificateId: id,
        authorName: authorName.trim(),
        topic: topic.trim() || extractTopicFromFileName(state?.fileName || ""),
        modulesChecked: databasesUsed.length,
        showAi: true, // AI natijasi har doim ko'rsatiladi — yashirish halol emas
        lang,
      }, { skipDownload: true });

      // 3) Storage'ga yuklash: {user_id}/{cert_id}.pdf (public bucket)
      const path = `${user.id}/${id}.pdf`;
      const { error: upErr } = await supabase.storage
        .from("certificates")
        .upload(path, result.blob, {
          contentType: "application/pdf",
          upsert: true,
        });
      if (upErr) {
        console.error("Upload error:", upErr);
        toast({
          title: "Diqqat",
          description: "Sertifikat yuklab olindi, lekin QR orqali ko'rsatish uchun saqlanmadi.",
          variant: "destructive",
        });
      } else {
        await supabase
          .from("check_history")
          .update({ certificate_url: path })
          .eq("id", id);
      }

      // 4) Brauzerga ham yuklab beramiz
      const blobUrl = URL.createObjectURL(result.blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = result.downloadFileName || `sertifikat-${id}.pdf`;
      a.click();
      URL.revokeObjectURL(blobUrl);

      setCertId(id);
      setVerifyUrl(result.verifyUrl);
      setCertGenerated(true);
    } catch (e: any) {
      console.error("Cert generation error:", e);
      toast({
        title: "Xatolik",
        description: e?.message || "Sertifikat yaratishda xatolik yuz berdi.",
        variant: "destructive",
      });
    } finally {
      setGeneratingCert(false);
    }
  };

  const getShareImageData = async () => {
    return generateShareImage({
      authorName: authorName.trim(),
      originalityPercent,
      aiPercent,
      fileName: state?.fileName || "document.docx",
      docType: docTypeLabel,
      certificateId: certId,
      verifyUrl,
    });
  };

  const shareToTelegram = async () => {
    const imgDataUrl = await getShareImageData();
    // Convert to blob and share
    const blob = await (await fetch(imgDataUrl)).blob();
    const file = new File([blob], "sertifikat.png", { type: "image/png" });
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Antiplagiat sertifikat",
          text: `✅ Mening ilmiy ishim antiplagiat tekshiruvidan muvaffaqiyatli o'tdi!\n📄 Originallik: ${originalityPercent}%\n🔗 ${verifyUrl}\n📌 antiplagiat-edu.uz`,
          files: [file],
        });
        return;
      } catch {}
    }
    // Fallback: download image + open Telegram share
    downloadImage(imgDataUrl, "sertifikat-telegram.png");
    const text = `✅ Mening ilmiy ishim antiplagiat tekshiruvidan muvaffaqiyatli o'tdi!\n\n📄 Originallik: ${originalityPercent}%\n🤖 AI: ${aiPercent}%\n\n🔗 Sertifikatni tekshirish: ${verifyUrl}\n\n📌 antiplagiat-edu.uz — O'zbekistonning akademik antiplagiat platformasi`;
    window.open(`https://t.me/share/url?url=${encodeURIComponent(verifyUrl)}&text=${encodeURIComponent(text)}`, "_blank");
  };

  const shareToInstagram = async () => {
    const imgDataUrl = await getShareImageData();
    downloadImage(imgDataUrl, "sertifikat-instagram.png");
    alert("Rasm yuklab olindi! Instagram Stories'ga rasmni qo'shing va @antiplagiat_edu_uz ni belgilang.");
  };

  const downloadImage = (dataUrl: string, filename: string) => {
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = filename;
    a.click();
  };

  const handleDownloadDetailedReport = async () => {
    if (!analyzedText || analyzedText.length < 50) {
      toast({
        title: "Hisobot tayyorlab bo'lmaydi",
        description: "Tahlil qilingan matn topilmadi. Iltimos, faylni qaytadan tekshiring.",
        variant: "destructive",
      });
      return;
    }
    setGeneratingReport(true);
    try {
      // QR kod ishlashi uchun batafsil hisobot ID si check_history dagi haqiqiy
      // UUID bo'lishi kerak (avval RPT-XXX random ID ishlatardik — verify_certificate
      // RPC uni topa olmagan va o'qituvchilarga "qalbaki" ko'ringan).
      let reportId = state?.historyId || "";
      if (!reportId && user) {
        // XAV-08: bu yerda ham avval mijoz tomonidan ballar yozilgan yangi
        // qator yaratilardi. historyId yo'qligi — tekshiruv natijasi
        // yo'qolganini bildiradi, shuning uchun QR-tasdiqlanadigan hisobot
        // berilmaydi. Quyidagi shart PDF ni QR'siz yuklab berish yo'liga
        // o'tkazadi (hisobot mazmuni ekrandagi natijadan olinadi).
        console.warn("historyId yo'q — hisobot QR tasdiqlashsiz beriladi");
      }
      if (!reportId) {
        // Login bo'lmagan holatda fallback (QR ishlamaydi, lekin PDF yuklanadi)
        reportId = `RPT-${Date.now().toString(36).toUpperCase()}`;
      }


      const result = await generateDetailedReport({
        fileName: state?.fileName || "document.docx",
        docType: state?.docType || "other",
        authorName: authorName.trim() || undefined,
        submitterName: submitterName || undefined,
        date: new Date().toISOString().slice(0, 10),
        reportId,
        originalityPercent,
        plagiarismPercent,
        sc1: state?.sc1,
        sc2: state?.sc2,
        aiPercent,
        citationPercent: state?.citationAnalysis?.percent,
        citationCount:
          (state?.citationAnalysis?.quotedCount ?? 0) +
          (state?.citationAnalysis?.referencesCount ?? 0) +
          (state?.citationAnalysis?.apaCount ?? 0),
        wordCount,
        sentencesAnalyzed,
        sourcesChecked,
        detectedLanguage,
        analyzedText,
        sources,
        matchedSentences,
        aiSentenceScores: state?.aiSentenceScores,
        translationPlagiarism: state?.translationPlagiarism?.examples,
        aiSignals: state?.aiSignals,
        manipulation: state?.manipulation,
        longestFragment: state?.longestFragment,
        databasesUsed,   // DVG-02: hisobotda HAQIQIY modullar ko'rsatiladi
        truncation: state?.truncation,   // DVG-08: to'liqlik haqiqiy ma'lumotdan
        lang,
      }, { skipDownload: true });

      // 1) Storage'ga yuklash — QR sahifasidan ham yuklab olish uchun
      // (sertifikat bilan bir xil bucket, lekin -report suffiks bilan)
      if (user && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(reportId)) {
        const reportPath = `${user.id}/${reportId}-report.pdf`;
        const { error: upErr } = await supabase.storage
          .from("certificates")
          .upload(reportPath, result.blob, {
            contentType: "application/pdf",
            upsert: true,
          });
        if (upErr) {
          console.warn("Detailed report upload failed:", upErr);
        } else {
          // Tarixda ham yo'lni saqlaymiz — HistoryPage shu maydonni o'qiydi
          await supabase
            .from("check_history")
            .update({ report_url: reportPath })
            .eq("id", reportId);
          setReportSavedUrl(reportPath);
        }
      }

      // 2) Brauzerga ham yuklab beramiz
      const blobUrl = URL.createObjectURL(result.blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = `hisobot-${reportId}.pdf`;
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(blobUrl);
      }, 1000);

      toast({
        title: "Hisobot tayyor!",
        description: "Batafsil PDF hisobot yuklab olindi. QR kod orqali tasdiqlash mumkin.",
      });
    } catch (e) {
      console.error("Report generation error:", e);
      toast({
        title: "Xatolik",
        description: e instanceof Error ? e.message : "Hisobot yaratishda xatolik yuz berdi.",
        variant: "destructive",
      });
    } finally {
      setGeneratingReport(false);
    }
  };

  // Rangli ko'rinish uchun matn-sentence darajasidagi tahlil
  const aiSentenceScores = state?.aiSentenceScores;
  const annotated = useMemo(() => {
    if (!analyzedText || analyzedText.length < 50) return [];
    const sourceUrlToIndex = new Map<string, number>();
    sources.forEach((s, i) => sourceUrlToIndex.set(s.url, i));
    // annotateDocument endi 4 ta kategoriya beradi: "plag" | "ai" | "sus" | "ok"
    // Server aiSentenceScores'ni ham uzatamiz — eng aniq.
    const paragraphs = annotateDocument(
      analyzedText,
      matchedSentences,
      sourceUrlToIndex,
      aiSentenceScores,
    );

    // Server score bermagan jumlalar uchun evristik fallback.
    // MUHIM: yuqoridagi umumiy AI foiziga MUTLAQ MOSLASHTIRAMIZ —
    // muqovada "4% AI" deyilsa, batafsil sahifada ham ~4% jumla AI deb
    // belgilanishi kerak (mantiqiy mos kelishi uchun).
    const fallbackAi = new Map<string, "ai" | "sus" | null>();
    if (!Array.isArray(aiSentenceScores) || aiSentenceScores.length === 0) {
      const aiSentences = detectAISentences(analyzedText, aiPercent);
      const totalS = aiSentences.length || 1;
      const aiTargetCount = Math.min(
        totalS,
        Math.max(0, Math.round((aiPercent / 100) * totalS)),
      );
      const susTargetCount = Math.min(
        Math.max(0, totalS - aiTargetCount),
        Math.round((Math.min(aiPercent, 50) / 100) * totalS * 0.4),
      );
      const sortedByScore = [...aiSentences].sort((a, b) => b.score - a.score);
      for (let i = 0; i < aiTargetCount; i++) {
        const s = sortedByScore[i];
        if (s && s.score >= 0.3) fallbackAi.set(s.text.trim(), "ai");
      }
      for (let i = aiTargetCount; i < aiTargetCount + susTargetCount; i++) {
        const s = sortedByScore[i];
        if (s && s.score >= 0.25) fallbackAi.set(s.text.trim(), "sus");
      }
    }

    const withCat = paragraphs.map((para) => ({
      ...para,
      sentences: para.sentences.map((sent) => {
        let cat = sent.category;
        if (cat === "ok") {
          const fb = fallbackAi.get(sent.text.trim());
          if (fb === "ai") cat = "ai";
          else if (fb === "sus") cat = "sus";
        }
        return {
          ...sent,
          category: cat,
          isAI: cat === "ai",
          isSus: cat === "sus",
        };
      }),
    }));

    // ─── SANITY CHECK: kategoriya hisobi cover bilan mos kelsin ───
    // PDF hisobotidagi cap mantiqi xuddi shunga moslab takrorlanadi —
    // ekranida ham xuddi shunday natija ko'rinadi.
    const totalSentences = withCat.reduce((acc, p) => acc + p.sentences.length, 0);
    const expectedAiCount = Math.round((aiPercent / 100) * totalSentences);
    const expectedPlagCount = Math.round((plagiarismPercent / 100) * totalSentences);
    const expectedSusCount = Math.min(
      Math.round(totalSentences * 0.08),
      Math.max(2, Math.round(expectedAiCount * 0.5)),
    );

    type Ref = { p: number; s: number };
    const aiList: Ref[] = [];
    const plagList: Ref[] = [];
    withCat.forEach((para, pi) => {
      para.sentences.forEach((sent, si) => {
        if ((sent as { category?: string }).category === "ai") aiList.push({ p: pi, s: si });
        if ((sent as { category?: string }).category === "plag") plagList.push({ p: pi, s: si });
      });
    });

    const demote = (
      list: Ref[],
      cap: number,
      newCat: "sus" | "ok" | "ai",
      clearSrc = false,
    ) => {
      if (list.length <= cap) return;
      const excess = list.length - cap;
      for (let i = 0; i < excess; i++) {
        const ref = list[i];
        const s = withCat[ref.p].sentences[ref.s] as {
          category?: string; isAI?: boolean; isSus?: boolean; sourceIndex?: number;
        };
        s.category = newCat;
        s.isAI = newCat === "ai" ? s.isAI : false;
        s.isSus = newCat === "sus";
        if (clearSrc) s.sourceIndex = -1;
      }
    };

    const aiCap = Math.max(expectedAiCount + 3, Math.ceil(expectedAiCount * 1.3));
    const plagCap = Math.max(expectedPlagCount + 3, Math.ceil(expectedPlagCount * 1.3));
    const susCap = Math.max(expectedSusCount + 3, Math.ceil(expectedSusCount * 1.3));
    demote(aiList, aiCap, "sus");
    demote(plagList, plagCap, "sus", true);

    // sus'ni qayta sanab, ortig'ini "ok"ka tushiramiz (eng katta nomuvofiqlik manbai)
    const susList: Ref[] = [];
    withCat.forEach((para, pi) => {
      para.sentences.forEach((sent, si) => {
        if ((sent as { category?: string }).category === "sus") susList.push({ p: pi, s: si });
      });
    });
    demote(susList, susCap, "ok", true);

    return withCat;
  }, [analyzedText, matchedSentences, sources, aiPercent, plagiarismPercent, aiSentenceScores]);

  const annotationStats = useMemo(() => {
    if (annotated.length === 0) return { plagSentences: 0, aiSentences: 0, susSentences: 0, totalSentences: 0 };
    let plag = 0;
    let ai = 0;
    let sus = 0;
    let total = 0;
    annotated.forEach((p) => {
      p.sentences.forEach((s) => {
        if (p.isHeading) return;
        total++;
        const cat = (s as { category?: string }).category;
        if (cat === "plag") plag++;
        else if (cat === "ai") ai++;
        else if (cat === "sus") sus++;
      });
    });
    return { plagSentences: plag, aiSentences: ai, susSentences: sus, totalSentences: total };
  }, [annotated]);

  return (
    <div className="min-h-screen flex flex-col">
      <SEO
        title="Tekshiruv natijasi — antiplagiat-edu.uz"
        description="Plagiat va AI matn aniqlash natijalari: foiz, manbalar va rasmiy QR-sertifikat."
        path="/results"
      />
      <Navbar />
      <main className="flex-1 py-12">
        <div className="container max-w-3xl">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
            {/* ══ AKADEMIK HISOBOT SARLAVHASI ══ */}
            <div className="mb-6 overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-slate-50 to-blue-50/40 dark:from-slate-900 dark:to-blue-950/20">
              <div className="h-1 w-full bg-gradient-to-r from-blue-500 via-indigo-500 to-sky-400" />
              <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                    <FileCheck className="h-6 w-6 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{t("res.report")}</p>
                    <h1 className="truncate text-lg font-bold sm:text-xl">{topic || state?.fileName || "Hujjat"}</h1>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      {authorName && <span className="inline-flex items-center gap-1"><User className="h-3 w-3" />{authorName}</span>}
                      <span className="inline-flex items-center gap-1"><FileText className="h-3 w-3" />{docTypeLabel}</span>
                      <span className="inline-flex items-center gap-1"><Calendar className="h-3 w-3" />{new Date().toLocaleDateString("uz-UZ")}</span>
                    </div>
                  </div>
                </div>
                <div className={`inline-flex shrink-0 items-center gap-2 self-start rounded-xl border px-3.5 py-2 text-sm font-semibold sm:self-center ${verdict.cls}`}>
                  <verdict.icon className="h-4 w-4" />
                  {verdict.label}
                </div>
              </div>
            </div>

            {/* DVG-08: hujjat qisqartirilgan bo'lsa — ochiq ogohlantirish.
                Avval bu jim amalga oshirilardi va foiz butun hujjat bahosi
                sifatida taqdim etilardi. */}
            {state?.truncation?.applied && state.truncation.reason !== "free" && (
              <div className="mb-6 flex items-start gap-3 rounded-2xl border-2 border-amber-400/50 bg-amber-50/70 p-4 dark:border-amber-500/40 dark:bg-amber-500/10">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                <div>
                  <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                    {t("res.truncTitle")} — {state.truncation.coveragePct}%
                  </p>
                  <p className="mt-0.5 text-xs text-amber-900/80 dark:text-amber-200/80">
                    {t("res.truncDesc")} (
                    {state.truncation.analyzedChars.toLocaleString()} /{" "}
                    {state.truncation.submittedChars.toLocaleString()})
                  </p>
                </div>
              </div>
            )}

            {/* Bepul (yengil) tekshiruv — upgrade taklifi */}
            {state?.lite && (
              <div className="mb-6 flex flex-col gap-3 rounded-2xl border-2 border-emerald-400/40 bg-emerald-50/60 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-lg">🎁</div>
                  <div>
                    <p className="text-sm font-semibold">{t("res.liteBadge")}</p>
                    <p className="text-xs text-muted-foreground">
                      Faqat dastlabki ~{Math.round((state.liteMaxChars ?? 8000) / 1600)} sahifa tahlil qilindi.
                      To'liq hujjat, batafsil PDF hisobot va rasmiy sertifikat uchun to'liq tekshiruvni oling.
                    </p>
                  </div>
                </div>
                <Link to="/check" className="shrink-0">
                  <Button className="gap-2 bg-emerald-600 hover:bg-emerald-700">
{t("res.liteFullBtn")}
                  </Button>
                </Link>
              </div>
            )}

            {/* ══ ASOSIY KO'RSATKICHLAR — progress ringlar ══ */}
            <div className="mb-6 grid gap-4 lg:grid-cols-2">
              {/* Plagiat ↔ Originallik */}
              <div className="rounded-2xl border border-border bg-card p-5">
                <div className="mb-4 flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10"><Layers className="h-4 w-4 text-primary" /></div>
                  <p className="text-sm font-semibold">{t("res.plagCheck")}</p>
                </div>
                <div className="flex items-center gap-5">
                  <ScoreRing
                    value={originalityPercent}
                    gradientId="ringOrig"
                    from="#22c55e" to="#0ea5e9"
                    caption="Originallik"
                    valueClassName="text-emerald-600 dark:text-emerald-400"
                  />
                  <div className="flex-1 space-y-2.5">
                    <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 dark:bg-emerald-500/10">
                      <span className="text-xs text-muted-foreground">{t("res.orig")}</span>
                      <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{originalityPercent}%</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-red-50 px-3 py-2 dark:bg-red-500/10">
                      <span className="text-xs text-muted-foreground">{t("res.plag")}</span>
                      <span className="text-sm font-bold text-red-600 dark:text-red-400">{plagiarismPercent}%</span>
                    </div>
                    {(state?.sc1 != null || state?.sc2 != null) && (
                      <div className="flex gap-2 pt-0.5">
                        <div className="flex-1 rounded-lg bg-muted/40 px-2 py-1.5 text-center">
                          <p className="text-[10px] text-muted-foreground">SC1</p>
                          <p className="text-xs font-bold">{(state?.sc1 ?? 0).toFixed(1)}%</p>
                        </div>
                        <div className="flex-1 rounded-lg bg-muted/40 px-2 py-1.5 text-center">
                          <p className="text-[10px] text-muted-foreground">SC2</p>
                          <p className="text-xs font-bold">{(state?.sc2 ?? 0).toFixed(1)}%</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* AI ↔ Inson */}
              <div className="rounded-2xl border border-border bg-card p-5">
                <div className="mb-4 flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10"><Brain className="h-4 w-4 text-amber-600 dark:text-amber-400" /></div>
                  <p className="text-sm font-semibold">{t("res.aiCheck")} <span className="font-normal text-muted-foreground">{t("res.separate")}</span></p>
                </div>
                <div className="flex items-center gap-5">
                  <ScoreRing
                    value={humanPercent}
                    gradientId="ringHuman"
                    from="#6366f1" to="#38bdf8"
                    caption="Inson qoli"
                    valueClassName="text-blue-600 dark:text-blue-400"
                  />
                  <div className="flex-1 space-y-2.5">
                    <div className="flex items-center justify-between rounded-lg bg-blue-50 px-3 py-2 dark:bg-blue-500/10">
                      <span className="text-xs text-muted-foreground">{t("res.human")}</span>
                      <span className="text-sm font-bold text-blue-600 dark:text-blue-400">{humanPercent}%</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-amber-50 px-3 py-2 dark:bg-amber-500/10">
                      <span className="text-xs text-muted-foreground">{t("res.aiWrote")}</span>
                      <span className="text-sm font-bold text-amber-600 dark:text-amber-400">{aiPercent}%</span>
                    </div>
                    <p className="pt-0.5 text-[11px] leading-relaxed text-muted-foreground">
{t("res.aiNotAdded")}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* ══ TEKSHIRUV STATISTIKASI ══ */}
            <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { icon: Hash, label: t("res.words"), value: wordCount.toLocaleString("ru-RU") },
                { icon: ScanText, label: t("res.sentences"), value: (sentencesAnalyzed || 0).toLocaleString("ru-RU") },
                { icon: Globe, label: t("res.sources"), value: (sourcesChecked || 0).toLocaleString("ru-RU") },
                // XTO-02: avval `|| 19` zaxirasi bor edi — modullar ro'yxati
                // bo'sh bo'lsa ham 19 raqami ko'rsatilardi. Endi faqat
                // haqiqiy son, noma'lum bo'lsa "—".
                { icon: Sigma, label: t("res.modules"), value: databasesUsed.length > 0 ? databasesUsed.length.toString() : "—" },
              ].map((s, i) => (
                <div key={i} className="rounded-xl border border-border bg-card p-3.5">
                  <div className="mb-1.5 flex h-7 w-7 items-center justify-center rounded-lg bg-muted">
                    <s.icon className="h-3.5 w-3.5 text-muted-foreground" />
                  </div>
                  <p className="text-lg font-bold tabular-nums">{s.value}</p>
                  <p className="text-[11px] text-muted-foreground">{s.label}</p>
                </div>
              ))}
            </div>

            {/* ══ AI ISHONCH ZONASI ══ */}
            <div className="mb-6 rounded-2xl border border-border bg-card p-5">
              <div className="mb-3 flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/10"><Sparkles className="h-4 w-4 text-violet-600 dark:text-violet-400" /></div>
                <p className="text-sm font-semibold">{t("res.aiConfidence")}</p>
              </div>
              {/* ⭐ Ishonch zonasi — vizual bar va talqin */}
                {(() => {
                  const zones = [
                    { label: "Inson", range: "0–20%", meaning: "Deyarli aniq inson tomonidan yozilgan", bg: "bg-green-500", textCls: "text-green-700 dark:text-green-300", bgLight: "bg-green-50 dark:bg-green-500/10" },
                    { label: "Noaniq", range: "20–40%", meaning: "Xulosa chiqarib bo'lmaydigan zona — e'tibor bermang", bg: "bg-gray-400", textCls: "text-gray-700 dark:text-gray-300", bgLight: "bg-gray-50 dark:bg-gray-500/10" },
                    { label: "Shubxali", range: "40–60%", meaning: "Aralash matn yoki AI-tahrir, ayblov sifatida emas", bg: "bg-yellow-500", textCls: "text-yellow-800 dark:text-yellow-300", bgLight: "bg-yellow-50 dark:bg-yellow-500/10" },
                    { label: "AI ehtimoli yuqori", range: "60–80%", meaning: "AI yozgan ehtimoli yuqori — qo'shimcha dalil ko'ring", bg: "bg-orange-500", textCls: "text-orange-800 dark:text-orange-300", bgLight: "bg-orange-50 dark:bg-orange-500/10" },
                    { label: "Yuqori ishonch AI", range: "80–100%", meaning: "AI ehtimoli juda yuqori, lekin baribir \"ehtimol\" deyiladi", bg: "bg-red-600", textCls: "text-red-800 dark:text-red-300", bgLight: "bg-red-50 dark:bg-red-500/10" },
                  ];
                  const pct = Math.max(0, Math.min(100, aiPercent));
                  const idx = pct < 20 ? 0 : pct < 40 ? 1 : pct < 60 ? 2 : pct < 80 ? 3 : 4;
                  const zone = zones[idx];
                  return (
                    <div className="mt-4">
                      {/* 5 segment bar */}
                      <div className="relative h-3 rounded-md overflow-hidden flex border border-border">
                        {zones.map((z, i) => (
                          <div key={i} className={`flex-1 ${z.bg} ${i < zones.length - 1 ? "border-r border-white/30" : ""}`} title={`${z.range} — ${z.label}`} />
                        ))}
                        {/* Marker — sizning ball */}
                        <div className="absolute top-[-3px] bottom-[-3px] w-0.5 bg-foreground"
                             style={{ left: `${pct}%`, transform: "translateX(-50%)" }}>
                          <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-b-[5px] border-b-foreground" />
                        </div>
                      </div>
                      {/* Zona xulosasi */}
                      <div className={`mt-2 rounded-md ${zone.bgLight} px-2 py-1.5`}>
                        <p className={`text-xs font-semibold ${zone.textCls}`}>
                          → {zone.label} ({zone.range})
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                          {zone.meaning}
                        </p>
                      </div>
                      {/* Oltin qoida — past zonalarda */}
                      {pct < 60 && (
                        <p className="mt-1.5 text-[10px] text-muted-foreground italic">
                          ⚠ Oltin qoida: 60% dan past ballda hech qachon "AI yozgan" deb hukm chiqarib bo'lmaydi.
                        </p>
                      )}
                    </div>
                  );
                })()}

              {/* Detektor 2.0 — signal taqsimoti */}
              {state?.aiSignals && (
                <div className="mt-4 border-t border-border pt-3">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Detektor signallari ({state.aiSignals.version})
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {[
                      { label: "LLM yaxlit", v: state.aiSignals.llmHolistic },
                      { label: "Jumla-jumla", v: state.aiSignals.perSentence },
                      { label: "Statistik", v: state.aiSignals.statistical },
                      { label: "Uslub izchilligi", v: state.aiSignals.styleUniformity },
                    ].map((sig) => (
                      <div key={sig.label} className="rounded-lg bg-muted/40 px-2 py-1.5 text-center">
                        <p className="text-sm font-bold tabular-nums">{sig.v == null ? "—" : `${sig.v}%`}</p>
                        <p className="text-[10px] text-muted-foreground">{sig.label}</p>
                      </div>
                    ))}
                  </div>
                  {state.aiSignals.uncertain ? (
                    <p className="mt-2 rounded-md bg-gray-500/10 px-2 py-1.5 text-[11px] text-muted-foreground">
                      ⚖️ Signallar o'zaro kelishmadi (farq {state.aiSignals.spread}%) — natija
                      ehtiyotkorlik bilan "Noaniq" tomon tortildi. Bu hujjat bo'yicha qat'iy hukm chiqarmang.
                    </p>
                  ) : (
                    <p className="mt-2 text-[10px] text-muted-foreground">
                      ✓ {[state.aiSignals.llmHolistic, state.aiSignals.perSentence, state.aiSignals.statistical, state.aiSignals.styleUniformity].filter((x) => x != null).length} ta mustaqil signal o'zaro kelishdi (farq {state.aiSignals.spread}%)
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* AI paragraf xaritasi — qaysi qismlar AI'ga xos */}
            {(state?.aiBlocks?.length ?? 0) > 0 && (
              <div className="mb-6 rounded-2xl border border-border bg-card p-5">
                <p className="mb-1 text-sm font-semibold">{t("res.aiMap")}</p>
                <p className="mb-3 text-xs text-muted-foreground">
                  Quyidagi bo'laklar AI uslubiga eng yaqin (paragraf darajasida o'lchandi).
                </p>
                <div className="space-y-2">
                  {state?.aiBlocks?.slice(0, 6).map((b, i) => (
                    <div key={i} className="flex items-start gap-3 rounded-lg bg-muted/30 p-2.5">
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${b.score >= 70 ? "bg-red-500/10 text-red-700 dark:text-red-300" : b.score >= 55 ? "bg-orange-500/10 text-orange-700 dark:text-orange-300" : "bg-yellow-500/10 text-yellow-800 dark:text-yellow-300"}`}>
                        {b.score}%
                      </span>
                      <p className="text-xs leading-relaxed text-muted-foreground">"{b.excerpt}…"</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Hisobot 2.0: interaktiv rangli matn ko'rinishi */}
            {annotated.length > 0 && (
              <details className="mb-6 rounded-2xl border border-border bg-card">
                <summary className="cursor-pointer select-none p-5 text-sm font-semibold">
                  📄 Interaktiv matn ko'rinishi — belgilangan joylar rangda
                  <span className="ml-2 font-normal text-muted-foreground">(bosing — ochiladi)</span>
                </summary>
                <div className="border-t border-border p-5">
                  <div className="mb-3 flex flex-wrap gap-2 text-[11px]">
                    <span className="rounded-full bg-red-500/10 px-2 py-0.5 text-red-700 dark:text-red-300">{t("res.legendPlag")}</span>
                    <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-amber-700 dark:text-amber-300">{t("res.legendAi")}</span>
                    <span className="rounded-full bg-yellow-500/10 px-2 py-0.5 text-yellow-800 dark:text-yellow-300">{t("res.legendSus")}</span>
                  </div>
                  <div className="max-h-[420px] space-y-3 overflow-y-auto pr-2 text-sm leading-relaxed">
                    {annotated.slice(0, 200).map((para, pi) => (
                      <p key={pi} className={para.isHeading ? "font-semibold" : ""}>
                        {para.sentences.map((sent, si) => {
                          const cat = (sent as { category?: string }).category;
                          const cls =
                            cat === "plag" ? "bg-red-500/15 text-red-900 dark:text-red-200"
                            : cat === "ai" ? "bg-amber-500/15 text-amber-900 dark:text-amber-200"
                            : cat === "sus" ? "bg-yellow-500/15 text-yellow-900 dark:text-yellow-200"
                            : "";
                          return (
                            <span key={si} className={cls ? `rounded px-0.5 ${cls}` : undefined}>
                              {sent.text}{" "}
                            </span>
                          );
                        })}
                      </p>
                    ))}
                  </div>
                </div>
              </details>
            )}

            {/* Manipulyatsiya ogohlantirishi — yashirin belgilar topilsa */}
            {state?.manipulation && (state.manipulation.homoglyphs + state.manipulation.invisible + state.manipulation.fancySpaces) >= 20 && (
              <div className="mb-6 flex items-start gap-3 rounded-2xl border-2 border-red-500/40 bg-red-500/5 p-4">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
                <div>
                  <p className="text-sm font-semibold text-red-800 dark:text-red-200">
                    Manipulyatsiya urinishi aniqlandi
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Hujjatda {state.manipulation.homoglyphs + state.manipulation.invisible + state.manipulation.fancySpaces} ta
                    yashirin belgi topildi (homoglif: {state.manipulation.homoglyphs}, ko'rinmas: {state.manipulation.invisible},
                    maxsus bo'shliq: {state.manipulation.fancySpaces}). Bu antiplagiatni aldash urinishi bo'lishi mumkin —
                    hisobotda ochiq ko'rsatiladi.
                  </p>
                </div>
              </div>
            )}

            {/* ASOSIY HARAKATLAR — 2 ta tugma */}
            <div className="mb-6 grid gap-3 sm:grid-cols-2">
              <Button
                size="lg"
                className="w-full gap-2"
                onClick={() => document.getElementById("cert-section")?.scrollIntoView({ behavior: "smooth" })}
              >
<Award className="h-5 w-5" />
                {t("res.getCert")}
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="w-full gap-2"
                onClick={handleDownloadDetailedReport}
                disabled={generatingReport || !analyzedText}
              >
                {generatingReport ? <Loader2 className="h-5 w-5 animate-spin" /> : <Download className="h-5 w-5" />}
                {generatingReport ? t("res.reportPreparing") : t("res.detailedReport")}
              </Button>
            </div>

            {/* Avto-save eslatma — kichik */}
            {reportSavedUrl && (
              <p className="mb-6 text-center text-xs text-muted-foreground">
                ✓ Hisobot avtomatik saqlandi. Profil tarixingizdan istalgan vaqtda yuklab olishingiz mumkin.
              </p>
            )}


            {/* Tarjima plagiati paneli (Bosqich 2) — cross-language */}
            {(state?.translationPlagiarism?.examples?.length ?? 0) > 0 && (
              <div className="mb-6 rounded-xl border-2 border-purple-400/50 bg-purple-50/60 p-5 dark:border-purple-500/40 dark:bg-purple-500/10">
                <div className="flex items-center gap-2 mb-1">
                  <AlertTriangle className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                  <h2 className="font-bold text-purple-900 dark:text-purple-200">
                    🌐 {t("res.transTitle")} ({state?.translationPlagiarism?.examples?.length})
                  </h2>
                </div>
                <p className="text-xs text-purple-900/70 dark:text-purple-200/70 mb-4">
                  {t("res.transDesc")}
                </p>
                <div className="space-y-3">
                  {state?.translationPlagiarism?.examples?.slice(0, 8).map((ex, i) => (
                    <div key={i} className="rounded-lg border border-purple-300/40 bg-background p-3">
                      <div className="flex items-center gap-2 mb-1.5 text-xs">
                        <span className="rounded-full bg-purple-500/15 px-2 py-0.5 font-bold text-purple-700 dark:text-purple-300">
                          {ex.match}% {t("res.transMatch")}
                        </span>
                        <span className="rounded-full bg-muted px-2 py-0.5 text-muted-foreground">
                          {ex.targetLang === "ru" ? t("res.fromRu") : t("res.fromEn")}
                        </span>
                      </div>
                      <p className="text-sm italic mb-1">"{ex.original}"</p>
                      <p className="text-xs text-muted-foreground">
                        ↔ {t("res.sourceTranslation")}: "{ex.translated}"
                      </p>
                      {ex.source && (
                        <p className="text-[11px] text-purple-700/70 dark:text-purple-400/70 mt-1 truncate">
                          📄 {ex.source}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Iqtibos qo'llanmasi — belgilangan jumlalarni TO'G'RI rasmiylashtirish
                bo'yicha ta'limiy yo'riqnoma (avtomatik qayta yozish YO'Q — halol yo'l) */}
            {matchedSentences.length > 0 && <CitationGuide matched={matchedSentences} />}


            {(
              <div id="cert-section" className={`mb-6 scroll-mt-20 rounded-xl border-2 p-6 ${originalityPercent >= 70 ? "border-success/30 bg-success/5" : "border-warning/30 bg-warning/5"}`}>
                <Award className={`mx-auto mb-2 h-8 w-8 ${originalityPercent >= 70 ? "text-success" : "text-warning"}`} />
                <h3 className={`font-semibold mb-1 text-center ${originalityPercent >= 70 ? "text-success" : "text-warning"}`}>
                  {originalityPercent >= 70 ? "Tabriklaymiz! Sizning ishingiz tekshiruvdan o'tdi!" : "Sertifikat olish"}
                </h3>
                <p className="text-sm text-muted-foreground mb-4 text-center">
                  {originalityPercent >= 70
                    ? "Xalqaro standart bo'yicha 70% va undan yuqori originallik maqbul hisoblanadi. Sertifikatingizni bepul yuklab oling."
                    : `Sizning originallik darajangiz ${originalityPercent}%. Sertifikatni baribir yuklab olishingiz mumkin — natijalar sertifikatda aks ettiriladi.`}
                </p>

                {!certGenerated ? (
                  <div className="space-y-3">
                    <div>
                      <label className="text-sm font-medium mb-1.5 block">{t("res.certAuthor")}</label>
                      <Input
                        placeholder="Masalan: Anvarjon Karimov"
                        value={authorName}
                        onChange={(e) => setAuthorName(e.target.value)}
                        className="bg-background"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1.5 block">{t("res.certTopic")}</label>
                      <Input
                        placeholder="Masalan: Iqtisodiyot nazariyasi asoslari"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        className="bg-background"
                      />
                      <p className="mt-1 text-xs text-muted-foreground">
                        Fayl nomidan avtomatik to'ldirildi — istasangiz to'g'rilang
                      </p>
                    </div>

                    <Button
                      className="w-full gap-2 bg-success hover:bg-success/90"
                      size="lg"
                      onClick={handleGenerateCert}
                      disabled={!authorName.trim() || !topic.trim() || generatingCert}
                    >
                      {generatingCert ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        <Award className="h-5 w-5" />
                      )}
                      {generatingCert ? "Yaratilmoqda..." : "Sertifikatni yuklab olish (Bepul)"}
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="rounded-lg bg-background border border-border p-4 text-center">
                      <CheckCircle className="mx-auto mb-2 h-6 w-6 text-success" />
                      <p className="text-sm font-medium">{t("res.certDownloaded")}</p>
                      <p className="text-xs text-muted-foreground mt-1">ID: {certId}</p>
                    </div>

                    {/* Social share buttons */}
                    <div>
                      <p className="text-sm font-medium mb-2 text-center">{t("res.shareWith")}</p>
                      <div className="flex gap-3 justify-center">
                        <Button
                          variant="outline"
                          className="gap-2"
                          onClick={shareToTelegram}
                        >
                          <Send className="h-4 w-4" />
                          Telegram
                        </Button>
                        <Button
                          variant="outline"
                          className="gap-2"
                          onClick={shareToInstagram}
                        >
                          <Share2 className="h-4 w-4" />
                          Instagram Stories
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground text-center mt-2">
                        QR kod orqali sertifikatni antiplagiat-edu.uz da tekshirish mumkin
                      </p>
                    </div>

                    <Button
                      variant="ghost"
                      className="w-full gap-2 text-success"
                      onClick={handleGenerateCert}
                    >
                      <Download className="h-4 w-4" />
                      Qayta yuklab olish
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* Referal CTA va Avto-save indikator olib tashlandi — sodda UX uchun */}

            {/* Faqat "Yangi tekshiruv" tugmasi */}
            <div className="mt-8 flex justify-center">
              <Link to="/check">
                <Button variant="outline" size="lg" className="gap-2">
                  <ArrowLeft className="h-5 w-5" />
{t("res.newCheck")}
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

// ────────────────────────────────────────────────────────────
// CitationGuide — belgilangan jumlalarni TO'G'RI iqtibos qilish
// bo'yicha ta'limiy yo'riqnoma. Avtomatik qayta yozish YO'Q —
// akademik halollik platformasi plagiatni "yashirishga" emas,
// to'g'ri rasmiylashtirishga o'rgatadi.
// ────────────────────────────────────────────────────────────

type CitationGuideProps = {
  matched: Array<{ sentence: string; match: number; sourceUrl: string; sourceTitle: string; module?: string }>;
};

const CitationGuide = ({ matched }: CitationGuideProps) => {
  const { t } = useI18n();
  const items = useMemo(() => {
    const seen = new Set<string>();
    return matched
      .filter((m) => {
        const k = m.sentence.trim();
        if (!k || seen.has(k)) return false;
        seen.add(k);
        return true;
      })
      .sort((a, b) => b.match - a.match)
      .slice(0, 10);
  }, [matched]);

  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const { toast } = useToast();
  const year = new Date().getFullYear();

  if (items.length === 0) return null;

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: "Nusxa olindi" });
    } catch {
      toast({ title: "Nusxa olinmadi", variant: "destructive" });
    }
  };

  return (
    <div className="mb-6 rounded-2xl border border-border bg-card p-5">
      <div className="mb-1 flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/10">
          <FileText className="h-4 w-4 text-blue-600 dark:text-blue-400" />
        </div>
        <h2 className="font-semibold">Iqtibos qo'llanmasi — {items.length} ta jumla e'tibor talab qiladi</h2>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">
        Quyidagi jumlalar manbalar bilan mos keldi. Manbadan foydalanish xato emas —
        uni <strong>to'g'ri rasmiylashtirish</strong> kerak: tirnoq ichiga oling va manbani
        ko'rsating, yoki fikrni <strong>o'z so'zlaringiz bilan</strong> qayta ifodalab, baribir
        manbaga havola qiling. To'g'ri iqtibos plagiat hisoblanmaydi.
      </p>

      <div className="space-y-2">
        {items.map((m, i) => {
          const open = openIdx === i;
          const shortTitle = (m.sourceTitle || t("res.sourceWord")).slice(0, 60);
          const apaExample = `"${m.sentence.trim().slice(0, 80)}${m.sentence.trim().length > 80 ? "…" : ""}" (${shortTitle}, ${year})`;
          const gostExample = `${shortTitle} [${i + 1}]`;
          return (
            <div key={i} className={`rounded-xl border p-3.5 transition-colors ${open ? "border-primary/40 bg-primary/5" : "border-border"}`}>
              <button className="flex w-full items-start justify-between gap-2 text-left" onClick={() => setOpenIdx(open ? null : i)}>
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="rounded-full bg-red-500/10 px-2 py-0.5 font-semibold text-red-700 dark:text-red-300">{m.match}% moslik</span>
                    <span className="truncate text-muted-foreground">📚 {m.sourceTitle}</span>
                  </div>
                  <p className="truncate text-sm italic text-foreground/80">"{m.sentence}"</p>
                </div>
                <span className="mt-1 shrink-0 text-xs text-muted-foreground">{open ? "▲" : "▼"}</span>
              </button>

              {open && (
                <div className="mt-3 space-y-2.5 border-t border-border pt-3">
                  <div>
                    <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">1-usul: To'g'ridan-to'g'ri iqtibos (APA)</p>
                    <div className="flex items-start gap-2">
                      <code className="flex-1 rounded-lg bg-muted/60 px-2.5 py-1.5 text-xs leading-relaxed">{apaExample}</code>
                      <Button size="sm" variant="ghost" className="h-7 shrink-0 px-2" onClick={() => copyText(apaExample)}>
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                  <div>
                    <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">2-usul: Raqamli havola (GOST) — matn oxiridagi adabiyotlar ro'yxatiga</p>
                    <div className="flex items-start gap-2">
                      <code className="flex-1 rounded-lg bg-muted/60 px-2.5 py-1.5 text-xs leading-relaxed">…deb ta'kidlanadi [{i + 1}]. → Adabiyotlar: [{i + 1}] {gostExample}</code>
                      <Button size="sm" variant="ghost" className="h-7 shrink-0 px-2" onClick={() => copyText(`[${i + 1}] ${shortTitle}`)}>
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    3-usul: Fikrni <strong>o'z so'zlaringiz bilan</strong> yozing (strukturasini ham o'zgartiring)
                    va oxiriga baribir havola qo'ying — bu parafraza bilan iqtibosning halol kombinatsiyasi.
                  </p>
                  {!m.sourceUrl.startsWith("internal:") && (
                    <a href={m.sourceUrl} target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
                      Manbani ochish <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <p className="mt-3 text-[11px] text-muted-foreground">
        💡 Tuzatishlardan so'ng hujjatni qayta tekshiring — to'g'ri rasmiylashtirilgan
        iqtiboslar plagiat foizidan avtomatik chiqariladi.
      </p>
    </div>
  );
};

export default ResultsPage;
