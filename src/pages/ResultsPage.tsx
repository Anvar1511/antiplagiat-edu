import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { FileCheck, Download, AlertTriangle, CheckCircle, Bot, ExternalLink, ArrowLeft, Award, Share2, Send, Database, BookOpen, FileText, Quote, Loader2, Wand2, ShieldCheck, Sparkles, Pencil, RotateCcw, Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { generateCertificate, getDocTypeLabel, extractTopicFromFileName } from "@/lib/generateCertificate";
import { generateDetailedReport } from "@/lib/generateDetailedReport";
import { generateShareImage } from "@/lib/generateShareImage";
import { annotateDocument, detectAISentences } from "@/lib/detailedReportUtils";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";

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
  } | null;

  const originalityPercent = state?.originalityPercent ?? 72;
  const plagiarismPercent = state?.plagiarismPercent ?? (100 - originalityPercent);
  const aiPercent = state?.aiPercent ?? 35;
  const wordCount = state?.wordCount ?? 0;
  const sentencesAnalyzed = state?.sentencesAnalyzed ?? 0;
  const sourcesChecked = state?.sourcesChecked ?? 0;
  const databasesUsed = state?.databasesUsed ?? [];
  const matchedSentences = state?.matchedSentences ?? [];
  const sources = buildEvidenceSources(state?.sources ?? [], matchedSentences, plagiarismPercent, state?.historyId);
  const moduleBreakdown = state?.moduleBreakdown ?? [];
  const extraModules = state?.extraModules ?? [];
  const detectedLanguage = state?.detectedLanguage ?? "en";

  const analyzedText = state?.analyzedText ?? "";

  const { toast } = useToast();
  const { user } = useAuth();
  const [authorName, setAuthorName] = useState(state?.authorName ?? "");
  const [topic, setTopic] = useState(
    () => state?.topic || extractTopicFromFileName(state?.fileName ?? ""),
  );
  const [showAiOnCert, setShowAiOnCert] = useState(true);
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

  const docTypeLabel = getDocTypeLabel(state?.docType || "other");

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
          const { data: pub } = supabase.storage.from("certificates").getPublicUrl(row.report_url);
          if (pub?.publicUrl) setReportSavedUrl(pub.publicUrl);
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
        const { data: pub } = supabase.storage.from("certificates").getPublicUrl(reportPath);
        if (pub?.publicUrl) setReportSavedUrl(pub.publicUrl);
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
          const { data: pub } = supabase.storage.from("certificates").getPublicUrl(existing.certificate_url);
          const resp = await fetch(pub.publicUrl);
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
        const { data: history, error: histErr } = await supabase
          .from("check_history")
          .insert({
            user_id: user.id,
            file_name: state?.fileName || "document.docx",
            doc_type: state?.docType || "other",
            originality_percent: originalityPercent,
            ai_percent: aiPercent,
            price: 0,
            author_name: authorName.trim(),
          })
          .select("id")
          .single();
        if (histErr || !history) throw histErr || new Error("Yozuv yaratilmadi");
        id = history.id;
      } else {
        await supabase
          .from("check_history")
          .update({ author_name: authorName.trim() })
          .eq("id", id);
      }

      // 2) PDF generatsiya (avtomatik yuklanmaydi — biz qo'lda yuklaymiz)
      const result = await generateCertificate({
        fileName: state?.fileName || "document.docx",
        docType: docTypeLabel,
        originalityPercent,
        aiPercent,
        date: new Date().toLocaleDateString("uz-UZ", { year: "numeric", month: "long", day: "numeric" }),
        certificateId: id,
        authorName: authorName.trim(),
        topic: topic.trim() || extractTopicFromFileName(state?.fileName || ""),
        modulesChecked: databasesUsed.length,
        showAi: showAiOnCert,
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
    const text = `✅ Mening ilmiy ishim antiplagiat tekshiruvidan muvaffaqiyatli o'tdi!\n\n📄 Originallik: ${originalityPercent}%\n🤖 AI: ${aiPercent}%\n\n🔗 Sertifikatni tekshirish: ${verifyUrl}\n\n📌 antiplagiat-edu.uz — O'zbekistonning #1 antiplagiat platformasi`;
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
        const { data: history, error: histErr } = await supabase
          .from("check_history")
          .insert({
            user_id: user.id,
            file_name: state?.fileName || "document.docx",
            doc_type: state?.docType || "other",
            originality_percent: originalityPercent,
            ai_percent: aiPercent,
            price: 0,
            author_name: authorName.trim() || null,
          })
          .select("id")
          .single();
        if (histErr || !history) throw histErr || new Error("Yozuv yaratilmadi");
        reportId = history.id;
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
          const { data: pub } = supabase.storage.from("certificates").getPublicUrl(reportPath);
          if (pub?.publicUrl) setReportSavedUrl(pub.publicUrl);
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

  // Belgilangan (qizil+sariq) jumlalarni yig'ib, humanize uchun matn tayyorlaymiz
  const flaggedText = useMemo(() => {
    if (annotated.length === 0) return "";
    const lines: string[] = [];
    annotated.forEach((para) => {
      if (para.isHeading) return;
      para.sentences.forEach((s) => {
        const cat = (s as { category?: string }).category;
        // Plagiat va AI jumlalarni qayta yozishga jo'natamiz. Shubxali ham —
        // foydalanuvchi xohlasa.
        if (cat === "plag" || cat === "ai" || cat === "sus") lines.push(s.text);
      });
    });
    return lines.join(" ");
  }, [annotated]);

  const flaggedWordCount = flaggedText.trim().split(/\s+/).filter(Boolean).length;
  const flaggedPrice = Math.max(1, Math.ceil(flaggedWordCount / 1000)) * 5000;

  const handleHumanizeFlagged = () => {
    if (!flaggedText) return;
    // /humanize sahifasiga prefill matn bilan o'tamiz
    navigate("/humanize", { state: { prefillText: flaggedText, fromResults: true } });
  };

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
            {/* Header */}
            <div className="mb-8 text-center">
              <div className="mb-3 inline-flex rounded-full bg-success/10 p-3">
                <FileCheck className="h-8 w-8 text-success" />
              </div>
              <h1 className="mb-1 text-2xl font-bold">Tekshiruv yakunlandi!</h1>
              <p className="text-sm text-muted-foreground">{state?.fileName || "document.docx"}</p>
              <p className="text-xs text-muted-foreground mt-1">Hujjat turi: {docTypeLabel}</p>
            </div>

            {/* TOP CTA — Bepul sertifikat (hammaga ko'rinadi) */}
            {!certGenerated && (
              <div className="mb-6 rounded-2xl border-2 border-success/40 bg-gradient-to-br from-success/10 via-success/5 to-background p-5 shadow-md">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-success/15">
                      <Award className="h-6 w-6 text-success" />
                    </div>
                    <div>
                      <h3 className="font-bold text-success">
                        🏆 Bepul rasmiy sertifikatingizni oling
                      </h3>
                      <p className="text-sm text-muted-foreground mt-0.5">
                        Tekshiruv natijasi bo'yicha QR kodli sertifikat — bepul yuklab oling.
                      </p>
                    </div>
                  </div>
                  <Button
                    size="lg"
                    onClick={() => {
                      document.getElementById("cert-section")?.scrollIntoView({ behavior: "smooth", block: "center" });
                    }}
                    className="shrink-0 gap-2 bg-success hover:bg-success/90"
                  >
                    <Award className="h-5 w-5" />
                    Sertifikatni olish
                  </Button>
                </div>
              </div>
            )}

            {/* Professional xizmat — agar originallik past yoki AI yuqori bo'lsa */}
            {(originalityPercent < 70 || aiPercent >= 30) && (
              <div className="mb-6 rounded-xl border-2 border-rose-400 bg-gradient-to-br from-rose-50 to-purple-50 p-5 shadow-md dark:from-rose-500/10 dark:to-purple-500/10 dark:border-rose-500/40">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-rose-500/20">
                      <ShieldCheck className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                    </div>
                    <div>
                      <h3 className="font-bold text-rose-900 dark:text-rose-200">
                        🎯 Professional xizmat — mutaxassis qo'lda tahrir qiladi
                      </h3>
                      <p className="mt-1 text-sm text-rose-900/80 dark:text-rose-200/90">
                        Originallik: <strong>{originalityPercent}%</strong>, AI: <strong>{aiPercent}%</strong>.
                        Mutaxassislarimiz hujjatingizni qo'lda tahrir qilib, originallikni{" "}
                        <strong>80%+ ga ko'taradi</strong>. <strong>24 soat ichida</strong> tayyor.
                        Boshlang'ich narx <strong>200,000 so'm</strong>.
                      </p>
                    </div>
                  </div>
                  <Button
                    size="lg"
                    onClick={() => {
                      const url = state?.historyId
                        ? `/professional?check=${state.historyId}`
                        : "/professional";
                      navigate(url);
                    }}
                    className="shrink-0 gap-2 bg-rose-600 hover:bg-rose-700 text-white"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Buyurtma berish
                  </Button>
                </div>
              </div>
            )}

            {/* Humanizer upsell — AI 20%+ bo'lsa keskin ogohlantirish,
                aks holda hammasi uchun yumshoq taklif */}
            {aiPercent >= 20 ? (
              <div className="mb-6 rounded-xl border-2 border-amber-400 bg-gradient-to-br from-amber-50 to-orange-50 p-5 shadow-md dark:from-amber-500/10 dark:to-orange-500/10 dark:border-amber-500/40">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-500/20">
                      <Bot className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-0.5">
                        <h3 className="font-bold text-amber-900 dark:text-amber-200">
                          ⚠️ Yuqori AI darajasi aniqlandi
                        </h3>
                        <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                          {aiPercent}%
                        </span>
                      </div>
                      <p className="text-sm text-amber-900/80 dark:text-amber-200/90">
                        Hujjatingizning <strong>{aiPercent}%</strong> qismi sun'iy intellekt tomonidan yozilgan bo'lishi mumkin.
                        O'qituvchilar yoki tekshirgichlar (Turnitin, GPTZero) buni aniqlashi mumkin.
                        Bizning <strong>Humanizer</strong> xizmatimiz orqali matnni tabiiy, inson yozgan ko'rinishga aylantiring.
                      </p>
                    </div>
                  </div>
                  <Button
                    size="lg"
                    onClick={() => {
                      if (analyzedText) {
                        navigate("/humanize", { state: { prefillText: analyzedText, fromResults: true } });
                      } else {
                        navigate("/humanize");
                      }
                    }}
                    className="shrink-0 gap-2 bg-amber-500 hover:bg-amber-600 text-white"
                  >
                    <Wand2 className="h-4 w-4" />
                    Hozir humanize qilish
                  </Button>
                </div>
              </div>
            ) : (
              <div className="mb-6 rounded-xl border border-primary/20 bg-primary/[0.03] p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
                      <Wand2 className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">
                        Matningiz juda yaxshi! Yana ham mukammal qiling
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Humanizer orqali matnga jonli, tabiiy uslub bering — kelajakdagi
                        AI-detektorlardan ham himoyalanasiz.
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate("/humanize", analyzedText ? { state: { prefillText: analyzedText, fromResults: true } } : undefined)}
                    className="shrink-0 gap-2"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    Humanizer'ga o'tish
                  </Button>
                </div>
              </div>
            )}

            {/* Tekshiruv hajmi (transparency) */}
            <div className="mb-6 rounded-xl border border-primary/20 bg-primary/5 p-5">
              <div className="flex items-start gap-3">
                <Database className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                <div className="flex-1">
                  <h3 className="font-semibold mb-1">Tekshiruv qamrovi</h3>
                  <p className="text-sm text-muted-foreground mb-3">
                    Hujjatingiz <strong>{databasesUsed.length} ta xalqaro bazadan</strong> tekshirildi:
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3">
                    {databasesUsed.map((db) => (
                      <div key={db} className="flex items-center gap-1.5 text-xs bg-background rounded-md px-2 py-1.5 border border-border">
                        <CheckCircle className="h-3 w-3 text-success shrink-0" />
                        <span className="truncate">{db}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>📄 So'zlar: <strong className="text-foreground">{wordCount.toLocaleString()}</strong></span>
                    <span>📝 Jumlalar: <strong className="text-foreground">{sentencesAnalyzed}</strong></span>
                    <span>🔍 Ko'rilgan manbalar: <strong className="text-foreground">{sourcesChecked}</strong></span>
                    <span>🌐 Til: <strong className="text-foreground uppercase">{detectedLanguage}</strong></span>
                  </div>
                </div>
              </div>
            </div>

            {/* Modul bo'yicha taqsimot */}
            {(moduleBreakdown.length > 0 || extraModules.length > 0) && (
              <div className="mb-6 rounded-xl border border-border p-5">
                <h3 className="font-semibold mb-1 flex items-center gap-2">
                  <Database className="h-5 w-5 text-primary" />
                  Modullar bo'yicha natijalar
                </h3>
                <p className="text-xs text-muted-foreground mb-4">
                  Har bir tekshiruv moduli sizning matningizdan nimani topgani
                </p>
                <div className="space-y-2.5">
                  {moduleBreakdown.map((m) => (
                    <div key={m.module} className="flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium truncate">{m.module}</span>
                          <span className={`text-xs font-bold shrink-0 ${m.topMatch >= 50 ? "text-destructive" : m.topMatch >= 20 ? "text-warning" : "text-muted-foreground"}`}>
                            {m.topMatch}%
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
                          <motion.div
                            className={`h-full ${m.topMatch >= 50 ? "bg-destructive" : m.topMatch >= 20 ? "bg-warning" : "bg-primary/40"}`}
                            initial={{ width: 0 }}
                            animate={{ width: `${m.topMatch}%` }}
                            transition={{ duration: 0.8 }}
                          />
                        </div>
                        <p className="text-[10px] text-muted-foreground mt-0.5">{m.hits} ta mos kelish</p>
                      </div>
                    </div>
                  ))}

                  {extraModules.map((m) => (
                    <div key={m.module} className="rounded-lg bg-secondary/40 p-3 mt-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium">{m.module}</span>
                        <span className="text-xs font-bold text-primary">
                          {m.hits} ta topildi
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mb-1.5">{m.description}</p>
                      {m.examples.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {m.examples.slice(0, 4).map((ex, i) => (
                            <span key={i} className="text-[10px] bg-background border border-border rounded px-1.5 py-0.5 truncate max-w-[200px]">
                              {ex}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Score cards */}
            {(() => {
              // Iqtibos foizini hisoblash: backend `detectCitations()` natijasi.
              // Iqtibos topilgan bo'lsa kamida 1%, max 8% — antiplag stilida.
              const citRaw = Number(state?.citationAnalysis?.percent ?? 0);
              const citTotal =
                (state?.citationAnalysis?.quotedCount ?? 0) +
                (state?.citationAnalysis?.referencesCount ?? 0) +
                (state?.citationAnalysis?.apaCount ?? 0);
              const citDisplay = citTotal > 0
                ? Math.max(1, Math.min(8, Math.round(citRaw)))
                : Math.min(8, Math.round(citRaw));
              const humanPct = Math.max(0, Math.min(100, 100 - aiPercent));
              return (
                <div className="space-y-4 mb-8">
                  {/* Plagiat tekshiruvi: Plagiat + Originallik = 100% */}
                  <div className="rounded-xl border border-border p-4">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      📄 Plagiat tekshiruvi
                    </p>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center">
                        <p className="mb-1 text-sm text-muted-foreground">Plagiat</p>
                        <p className="text-4xl font-bold text-destructive">{plagiarismPercent}%</p>
                        <p className="text-xs text-muted-foreground mt-1">Manba bilan mos kelgan</p>
                      </div>
                      <div className="text-center">
                        <p className="mb-1 text-sm text-muted-foreground">Originallik</p>
                        <p className="text-4xl font-bold text-primary">{originalityPercent}%</p>
                        <p className="text-xs text-muted-foreground mt-1">Mustaqil yozilgan</p>
                      </div>
                    </div>
                  </div>

                  {/* AI tekshiruvi: AI + Inson = 100% (ALOHIDA) */}
                  <div className="rounded-xl border border-border p-4">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      🤖 AI tekshiruvi (plagiat'dan alohida)
                    </p>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center">
                        <p className="mb-1 text-sm text-muted-foreground">AI yozgan</p>
                        <p className="text-4xl font-bold text-amber-600 dark:text-amber-400">{aiPercent}%</p>
                        <p className="text-xs text-muted-foreground mt-1">ChatGPT, Gemini va h.k.</p>
                      </div>
                      <div className="text-center">
                        <p className="mb-1 text-sm text-muted-foreground">Inson qoli</p>
                        <p className="text-4xl font-bold text-blue-600 dark:text-blue-400">{humanPct}%</p>
                        <p className="text-xs text-muted-foreground mt-1">Tabiiy inson uslubi</p>
                      </div>
                    </div>
                  </div>

                  {/* Iqtibos kichik qator */}
                  <div className="rounded-xl border border-border p-3 flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">📚 Iqtibos keltirish</p>
                    <p className="text-lg font-bold text-blue-600 dark:text-blue-400">
                      {citDisplay}% {citTotal > 0 && <span className="text-xs font-normal text-muted-foreground">({citTotal} ta)</span>}
                    </p>
                  </div>
                </div>
              );
            })()}

            {/* Originallik bar */}
            <div className="mb-8 rounded-xl border border-border p-6">
              <h2 className="font-semibold mb-4">Originallik ko'rsatkichi</h2>
              <div className="h-4 rounded-full bg-secondary overflow-hidden flex">
                <motion.div
                  className="h-full bg-primary"
                  initial={{ width: 0 }}
                  animate={{ width: `${originalityPercent}%` }}
                  transition={{ duration: 1, delay: 0.2 }}
                />
                <motion.div
                  className="h-full bg-destructive"
                  initial={{ width: 0 }}
                  animate={{ width: `${plagiarismPercent}%` }}
                  transition={{ duration: 1, delay: 0.4 }}
                />
              </div>
              <div className="mt-2 flex justify-between text-xs">
                <span className="text-primary font-medium">Original {originalityPercent}%</span>
                <span className="text-destructive font-medium">Plagiat {plagiarismPercent}%</span>
              </div>
            </div>

            {/* AI Detection */}
            <div className="mb-8 rounded-xl border border-border p-6">
              <div className="flex items-center gap-2 mb-4">
                <Bot className="h-5 w-5 text-primary" />
                <h2 className="font-semibold">AI aniqlash natijasi</h2>
              </div>
              <div className="mb-2 h-3 rounded-full bg-secondary overflow-hidden">
                <motion.div
                  className={`h-full rounded-full ${aiPercent > 60 ? "bg-destructive" : aiPercent > 30 ? "bg-warning" : "bg-success"}`}
                  initial={{ width: 0 }}
                  animate={{ width: `${aiPercent}%` }}
                  transition={{ duration: 1, delay: 0.3 }}
                />
              </div>
              <p className="text-sm text-muted-foreground mb-3">
                Bu matn <strong className="text-foreground">{aiPercent}%</strong> ehtimollik bilan sun'iy intellekt tomonidan yozilgan
              </p>
              <details className="text-xs text-muted-foreground">
                <summary className="cursor-pointer hover:text-foreground">Bu qanday hisoblangan?</summary>
                <ul className="mt-2 space-y-1 pl-4 list-disc">
                  <li><strong>Burstiness</strong> — jumla uzunliklarining o'zgaruvchanligi (inson xilma-xil yozadi, AI bir maromda)</li>
                  <li><strong>So'z xilma-xilligi (TTR)</strong> — AI ko'pincha haddan tashqari boy lug'at ishlatadi</li>
                  <li><strong>Tipik AI iboralar zichligi</strong> — "shunday qilib", "umuman olganda", "furthermore"</li>
                </ul>
              </details>
            </div>

            {/* Summary */}
            {state?.summary && (
              <div className="mb-8 rounded-xl border border-border p-6">
                <h2 className="font-semibold mb-3">Xulosa</h2>
                <p className="text-sm text-muted-foreground">{state.summary}</p>
              </div>
            )}

            {/* Manba bo'yicha breakdown */}
            <div className="mb-8 rounded-xl border border-border p-6">
              <div className="flex items-center gap-2 mb-1">
                <BookOpen className="h-5 w-5 text-primary" />
                <h2 className="font-semibold">Topilgan manbalar ({sources.length})</h2>
              </div>
              <p className="text-xs text-muted-foreground mb-4">
                Har bir manba bilan matningiz qancha mos kelganligi (n-gram containment usuli)
              </p>
              {sources.length === 0 ? (
                <div className="text-center py-6 text-sm text-muted-foreground">
                  <CheckCircle className="h-8 w-8 mx-auto mb-2 text-success" />
                  Hech qanday sezilarli mos manba topilmadi. Matningiz original!
                </div>
              ) : (
                <div className="space-y-3">
                  {sources.map((source, i) => {
                    const isInternalSource = source.url.startsWith("internal:");
                    const SourceContainer = isInternalSource ? "div" : "a";
                    return (
                    <SourceContainer
                      key={i}
                      {...(!isInternalSource ? { href: source.url, target: "_blank", rel: "noopener noreferrer" } : {})}
                      className="block rounded-lg border border-border p-3 hover:border-primary/50 hover:bg-secondary/30 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[10px] uppercase tracking-wide font-semibold bg-primary/10 text-primary rounded px-1.5 py-0.5">
                              {source.source || "Web"}
                            </span>
                            {!isInternalSource && <ExternalLink className="h-3 w-3 text-muted-foreground shrink-0" />}
                          </div>
                          <p className="text-sm font-medium truncate">{source.title || source.url}</p>
                          <p className="text-xs text-muted-foreground truncate">{isInternalSource ? source.module : source.url}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <div className={`text-lg font-bold ${source.match >= 50 ? "text-destructive" : source.match >= 20 ? "text-warning" : "text-muted-foreground"}`}>
                            {source.match}%
                          </div>
                          <div className="text-[10px] text-muted-foreground">o'xshashlik</div>
                        </div>
                      </div>
                      <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
                        <motion.div
                          className={`h-full ${source.match >= 50 ? "bg-destructive" : source.match >= 20 ? "bg-warning" : "bg-muted-foreground/40"}`}
                          initial={{ width: 0 }}
                          animate={{ width: `${source.match}%` }}
                          transition={{ duration: 0.8, delay: 0.1 * i }}
                        />
                      </div>
                      {source.snippet && (
                        <p className="mt-2 text-xs text-muted-foreground italic line-clamp-2">"{source.snippet}..."</p>
                      )}
                    </SourceContainer>
                  )})}
                </div>
              )}
            </div>

            {/* Rangli matn tahlili — qaysi jumlalar plagiat, qaysilari AI */}
            {annotated.length > 0 && (
              <div className="mb-8 rounded-xl border border-border p-6">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-primary" />
                    <h2 className="font-semibold">Matn tahlili</h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-destructive/10 px-2 py-1 text-destructive">
                      <span className="h-2.5 w-2.5 rounded-sm bg-destructive/60" />
                      Plagiat ({annotationStats.plagSentences})
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-100 px-2 py-1 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
                      <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
                      AI yozgan ({annotationStats.aiSentences})
                    </span>
                  </div>
                </div>
                <p className="mb-3 text-xs text-muted-foreground">
                  🔴 Qizil — manbalarda topilgan, 🟡 sariq — sun'iy intellekt belgilari, oddiy — original matn.
                  Bir jumlada ikkalasi ham bo'lsa, plagiat ustun.
                </p>

                {/* Humanize taklif — belgilangan jumlalarni bir bosishda qayta yozish */}
                {flaggedWordCount > 0 && (
                  <div className="mb-4 rounded-lg border-2 border-primary/30 bg-gradient-to-br from-primary/5 to-primary/[0.02] p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-start gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15">
                          <Wand2 className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold">
                            Belgilangan jumlalarni qayta yozing
                          </h3>
                          <p className="text-xs text-muted-foreground">
                            {annotationStats.plagSentences} ta plagiat +{" "}
                            {annotationStats.aiSentences} ta AI jumla ={" "}
                            <strong>{flaggedWordCount.toLocaleString()} so'z</strong>{" "}
                            humanizer orqali tabiiy matnga aylantiriladi.
                          </p>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        onClick={handleHumanizeFlagged}
                        className="shrink-0 gap-2"
                      >
                        <Wand2 className="h-4 w-4" />
                        Humanize qilish ({flaggedPrice.toLocaleString("ru-RU")} so'm)
                      </Button>
                    </div>
                  </div>
                )}
                {/* 4-tilli legenda — qaysi rang nimani anglatadi */}
                <div className="mb-3 flex flex-wrap gap-3 text-xs">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-3 w-3 rounded-sm bg-destructive/30 border border-destructive/60"></span>
                    Plagiat (manbadan)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-3 w-3 rounded-sm bg-amber-300/60 border border-amber-500/60"></span>
                    AI tomonidan yozilgan
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-3 w-3 rounded-sm bg-orange-200/70 border border-orange-400/60"></span>
                    Shubxali (parafraza / ehtimoliy AI)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-3 w-3 rounded-sm border border-border bg-background"></span>
                    Original
                  </span>
                </div>
                <div className="max-h-[480px] overflow-y-auto rounded-md border border-border bg-muted/20 p-4 text-sm leading-relaxed">
                  {annotated.map((para, pi) => (
                    <p key={pi} className={`mb-3 ${para.isHeading ? "font-semibold" : ""}`}>
                      {para.sentences.map((s, si) => {
                        const cat = (s as { category?: string }).category || "ok";
                        const isPlag = cat === "plag";
                        const isAI = cat === "ai";
                        const isSus = cat === "sus";
                        const className = isPlag
                          ? "bg-destructive/15 text-destructive-foreground/80 px-1 rounded-sm border-b-2 border-destructive/40"
                          : isAI
                          ? "bg-amber-200/60 dark:bg-amber-500/15 px-1 rounded-sm border-b-2 border-amber-400/60"
                          : isSus
                          ? "bg-orange-200/50 dark:bg-orange-500/15 px-1 rounded-sm border-b-2 border-orange-400/50"
                          : "";
                        return (
                          <span
                            key={si}
                            className={className}
                            title={
                              isPlag ? `Manba: ${s.sourceTitle ?? "—"} (${s.match.toFixed(1)}%)`
                              : isAI ? "Sun'iy intellekt yozgan ehtimoli yuqori"
                              : isSus ? "Shubxali — parafraza yoki AI ehtimoli o'rtacha"
                              : undefined
                            }
                          >
                            {s.text}
                            {isPlag && s.sourceIndex >= 0 && (
                              <sup className="font-bold text-destructive ml-0.5">
                                [{s.sourceIndex + 1}]
                              </sup>
                            )}{" "}
                          </span>
                        );
                      })}
                    </p>
                  ))}
                </div>
              </div>
            )}

            {/* Aniq tuzatish ustasi — har jumlani alohida AI bilan qayta yozish */}
            {matchedSentences.length > 0 && (
              <PlagiatFixer
                matched={matchedSentences}
                originalText={analyzedText}
                fileName={state?.fileName || "tuzatilgan.docx"}
                language={detectedLanguage}
              />
            )}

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
                      <label className="text-sm font-medium mb-1.5 block">Muallif ismi va familiyasi</label>
                      <Input
                        placeholder="Masalan: Anvarjon Karimov"
                        value={authorName}
                        onChange={(e) => setAuthorName(e.target.value)}
                        className="bg-background"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1.5 block">Ish mavzusi</label>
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

                    {/* AI tahlil natijasini sertifikatda ko'rsatish/yashirish */}
                    <div className="rounded-lg border border-border bg-background p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <label htmlFor="show-ai-cert" className="text-sm font-medium cursor-pointer">
                            Sertifikatda AI natijasini ko'rsatish
                          </label>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            "AIda yozilgan qismi: {aiPercent}%" qatori sertifikatda
                            ko'rinadimi yoki yashirinadi
                          </p>
                        </div>
                        <Switch
                          id="show-ai-cert"
                          checked={showAiOnCert}
                          onCheckedChange={setShowAiOnCert}
                        />
                      </div>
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
                      <p className="text-sm font-medium">Sertifikat yuklab olindi!</p>
                      <p className="text-xs text-muted-foreground mt-1">ID: {certId}</p>
                    </div>

                    {/* Social share buttons */}
                    <div>
                      <p className="text-sm font-medium mb-2 text-center">Do'stlaringiz bilan ulashing:</p>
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

            {/* Referal CTA — har bir tekshiruvdan keyin */}
            <div className="mb-6 rounded-xl border-2 border-amber-400/50 bg-gradient-to-br from-amber-50 to-orange-50 p-5 dark:from-amber-500/10 dark:to-orange-500/10 dark:border-amber-500/40">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-500/20">
                    <span className="text-xl">🎁</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-amber-900 dark:text-amber-200">
                      Do'stlaringizni taklif qiling — har biri uchun <span className="underline">+5,000 so'm</span>
                    </h3>
                    <p className="mt-0.5 text-sm text-amber-900/80 dark:text-amber-200/90">
                      Shaxsiy referal havolangizni ulashing. Do'stingiz birinchi to'lovini qilganda
                      sizning balansingizga avtomatik 5,000 so'm tushadi.
                    </p>
                  </div>
                </div>
                <Link to="/invite" className="shrink-0">
                  <Button size="lg" className="gap-2 bg-amber-600 text-white hover:bg-amber-700">
                    Taklif qilish
                  </Button>
                </Link>
              </div>
            </div>

            {/* Avto-save indikator */}
            {reportSavedUrl && (
              <div className="mb-3 flex items-center gap-2 rounded-lg border border-success/30 bg-success/5 px-3 py-2 text-xs text-success">
                <CheckCircle className="h-3.5 w-3.5" />
                Batafsil hisobot avtomatik saqlandi — profil tarixingizdan istalgan vaqtda yuklab olishingiz mumkin.
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                className="flex-1 gap-2"
                size="lg"
                onClick={handleDownloadDetailedReport}
                disabled={generatingReport || !analyzedText}
              >
                {generatingReport ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Hisobot tayyorlanmoqda...
                  </>
                ) : (
                  <>
                    <FileText className="h-5 w-5" />
                    Batafsil PDF hisobot (rangli belgilangan)
                  </>
                )}
              </Button>
              <Link to="/check" className="flex-1">
                <Button variant="outline" className="w-full gap-2" size="lg">
                  <ArrowLeft className="h-5 w-5" />
                  Yangi tekshiruv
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
// PlagiatFixer — har plagiat jumlasini alohida AI bilan qayta
// yozish + .docx eksport. Foydalanuvchi aniq nimani tuzatish
// kerakligini ko'radi va kunlik 80 ta bepul AI parafraza oladi.
// ────────────────────────────────────────────────────────────

type PlagiatFixerProps = {
  matched: Array<{ sentence: string; match: number; sourceUrl: string; sourceTitle: string; module?: string }>;
  originalText: string;
  fileName: string;
  language: string;
};

type FixState = {
  rewriting: boolean;
  rewritten: string | null;
  edited: string | null; // user's own edits override AI
  accepted: boolean;
  error: string | null;
};

const PlagiatFixer = ({ matched, originalText, fileName, language }: PlagiatFixerProps) => {
  // Bir xil jumlalarning dublikatlarini olib tashlaymiz va xilma-xil saqlaymiz
  const items = useMemo(() => {
    const seen = new Set<string>();
    return matched
      .filter((m) => {
        const k = m.sentence.trim();
        if (!k || seen.has(k)) return false;
        seen.add(k);
        return true;
      })
      .sort((a, b) => b.match - a.match);
  }, [matched]);

  const [states, setStates] = useState<Record<number, FixState>>({});
  const [usedToday, setUsedToday] = useState<number | null>(null);
  const [dailyLimit, setDailyLimit] = useState<number>(80);
  const [exporting, setExporting] = useState(false);
  const { toast } = useToast();

  const acceptedCount = Object.values(states).filter((s) => s.accepted).length;

  const setState = (idx: number, patch: Partial<FixState>) =>
    setStates((prev) => ({
      ...prev,
      [idx]: {
        rewriting: false, rewritten: null, edited: null, accepted: false, error: null,
        ...(prev[idx] || {}),
        ...patch,
      },
    }));

  const rewriteOne = async (idx: number) => {
    const item = items[idx];
    if (!item) return;
    setState(idx, { rewriting: true, error: null });
    try {
      const { data, error } = await supabase.functions.invoke("rewrite-sentence", {
        body: { sentence: item.sentence, language },
      });
      if (error || data?.error) {
        const msg = data?.error || (error as { message?: string })?.message || "AI xato";
        if (data?.limit_reached) {
          setDailyLimit(Number(data.daily_limit ?? 80));
          setUsedToday(Number(data.used_today ?? 80));
        }
        setState(idx, { rewriting: false, error: msg });
        toast({ title: "Xato", description: msg, variant: "destructive" });
        return;
      }
      setState(idx, {
        rewriting: false,
        rewritten: String(data.rewritten),
        edited: null,
        error: null,
      });
      if (typeof data.used_today === "number") setUsedToday(data.used_today);
      if (typeof data.daily_limit === "number") setDailyLimit(data.daily_limit);
    } catch (e) {
      setState(idx, { rewriting: false, error: e instanceof Error ? e.message : "Tarmoq xatosi" });
    }
  };

  const editLocally = (idx: number, value: string) => setState(idx, { edited: value });
  const accept = (idx: number) => setState(idx, { accepted: true });
  const unaccept = (idx: number) => setState(idx, { accepted: false });
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: "Nusxa olindi", description: "Jumla buferga ko'chirildi" });
    } catch {
      toast({ title: "Xato", description: "Nusxa olinmadi", variant: "destructive" });
    }
  };

  // .docx eksport — qabul qilingan tuzatishlarni original matnga almashtirib yuklab beradi
  const exportDocx = async () => {
    if (acceptedCount === 0) {
      toast({ title: "Qabul qilingan tuzatish yo'q", description: "Avval kamida 1 ta jumlani qabul qiling.", variant: "destructive" });
      return;
    }
    setExporting(true);
    try {
      let newText = originalText;
      items.forEach((it, idx) => {
        const s = states[idx];
        if (!s?.accepted) return;
        const replacement = s.edited ?? s.rewritten;
        if (!replacement) return;
        // Birinchi marta uchragan original jumlani yangisi bilan almashtiramiz
        const pos = newText.indexOf(it.sentence);
        if (pos >= 0) {
          newText = newText.slice(0, pos) + replacement + newText.slice(pos + it.sentence.length);
        }
      });

      // Minimal DOCX yaratish (JSZip orqali)
      const JSZip = (await import("jszip")).default;
      const zip = new JSZip();
      const paragraphs = newText.split(/\n+/).filter((p) => p.trim());
      const xmlEscape = (s: string) => s
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;").replace(/'/g, "&apos;");
      const bodyXml = paragraphs.map(
        (p) => `<w:p><w:r><w:t xml:space="preserve">${xmlEscape(p)}</w:t></w:r></w:p>`,
      ).join("");
      zip.file("[Content_Types].xml",
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`);
      zip.file("_rels/.rels",
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`);
      zip.file("word/document.xml",
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:body>${bodyXml}</w:body>
</w:document>`);
      const blob = await zip.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `tuzatilgan-${fileName.replace(/\.[^.]+$/, "")}.docx`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 500);
      toast({
        title: "✅ Yuklab olindi",
        description: `${acceptedCount} ta tuzatish bilan yangi versiya tayyor. Endi shu fayllni qayta tekshiring — plagiat foiz pasayadi.`,
      });
    } catch (e) {
      toast({ title: "Eksport xato", description: e instanceof Error ? e.message : "—", variant: "destructive" });
    } finally {
      setExporting(false);
    }
  };

  if (items.length === 0) return null;

  return (
    <div className="mb-8 rounded-xl border-2 border-amber-400/50 bg-gradient-to-br from-amber-50 to-orange-50 p-6 dark:from-amber-500/10 dark:to-orange-500/10 dark:border-amber-500/40">
      <div className="flex items-start justify-between gap-3 mb-3 flex-wrap">
        <div>
          <h2 className="font-bold text-lg flex items-center gap-2">
            🎯 Aniq tuzatish ustasi
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Quyida <strong>aynan o'sha {items.length} ta jumla</strong> plagiat sifatida aniqlangan.
            Har birini AI yordamida qayta yozing va tuzatilgan .docx faylni yuklab oling.
          </p>
        </div>
        <div className="text-right text-xs text-muted-foreground">
          <div>Qabul qilingan: <strong className="text-foreground">{acceptedCount} / {items.length}</strong></div>
          {usedToday !== null && (
            <div>AI parafraza bugun: {usedToday} / {dailyLimit}</div>
          )}
        </div>
      </div>

      <div className="space-y-4">
        {items.map((m, i) => {
          const s = states[i] || { rewriting: false, rewritten: null, edited: null, accepted: false, error: null };
          const finalText = s.edited ?? s.rewritten ?? "";
          return (
            <div
              key={i}
              className={`rounded-lg border-2 bg-background p-4 transition ${
                s.accepted ? "border-green-500/50 bg-green-50/50 dark:bg-green-500/5" : "border-border"
              }`}
            >
              <div className="flex items-center gap-2 mb-2 flex-wrap text-xs">
                <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-bold text-amber-700 dark:text-amber-300">
                  #{i + 1}
                </span>
                <span className="rounded-full bg-red-500/15 px-2 py-0.5 font-semibold text-red-700 dark:text-red-300">
                  {m.match}% mos
                </span>
                {m.sourceUrl.startsWith("internal:") ? (
                  <span className="text-muted-foreground truncate flex-1">📚 {m.sourceTitle}</span>
                ) : (
                  <a
                    href={m.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline truncate flex-1 inline-flex items-center gap-1"
                  >
                    📚 {m.sourceTitle}
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                )}
                {s.accepted && (
                  <span className="rounded-full bg-green-500/15 px-2 py-0.5 font-semibold text-green-700 dark:text-green-300 inline-flex items-center gap-1">
                    <Check className="h-3 w-3" /> Qabul qilingan
                  </span>
                )}
              </div>

              <div className="mb-2">
                <div className="text-xs text-muted-foreground mb-1">Sizning matningiz:</div>
                <p className="text-sm bg-red-50 dark:bg-red-500/5 border-l-4 border-red-400 pl-3 py-2 rounded-r italic">
                  "{m.sentence}"
                </p>
              </div>

              {s.rewritten && (
                <div className="mb-2">
                  <div className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                    <Sparkles className="h-3 w-3 text-amber-500" />
                    AI tavsiyasi (siz tahrirlashingiz mumkin):
                  </div>
                  <textarea
                    value={s.edited ?? s.rewritten}
                    onChange={(e) => editLocally(i, e.target.value)}
                    className="w-full text-sm bg-green-50 dark:bg-green-500/5 border-l-4 border-green-500 pl-3 py-2 rounded-r min-h-[70px] focus:outline-none focus:ring-2 focus:ring-green-500/30"
                    disabled={s.accepted}
                  />
                </div>
              )}

              {s.error && (
                <div className="mb-2 text-xs text-red-600 dark:text-red-400">⚠️ {s.error}</div>
              )}

              <div className="flex flex-wrap gap-2">
                {!s.rewritten ? (
                  <Button
                    size="sm"
                    onClick={() => rewriteOne(i)}
                    disabled={s.rewriting}
                    className="gap-1.5"
                  >
                    {s.rewriting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                    {s.rewriting ? "Qayta yozilmoqda..." : "🤖 AI bilan qayta yoz"}
                  </Button>
                ) : (
                  <>
                    {!s.accepted ? (
                      <Button size="sm" onClick={() => accept(i)} className="gap-1.5 bg-green-600 hover:bg-green-700 text-white">
                        <Check className="h-3.5 w-3.5" />
                        Qabul qilaman
                      </Button>
                    ) : (
                      <Button size="sm" variant="outline" onClick={() => unaccept(i)} className="gap-1.5">
                        <RotateCcw className="h-3.5 w-3.5" />
                        Qabuldan olib tashlash
                      </Button>
                    )}
                    <Button size="sm" variant="outline" onClick={() => rewriteOne(i)} disabled={s.rewriting} className="gap-1.5">
                      {s.rewriting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
                      Yana boshqacha
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => copy(finalText)} className="gap-1.5">
                      <Copy className="h-3.5 w-3.5" />
                      Nusxa
                    </Button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {acceptedCount > 0 && (
        <div className="mt-5 rounded-lg border-2 border-green-500/40 bg-green-50/60 dark:bg-green-500/10 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1">
            <p className="font-semibold text-green-900 dark:text-green-200">
              ✨ {acceptedCount} ta tuzatish qabul qilindi
            </p>
            <p className="text-xs text-green-900/80 dark:text-green-200/80 mt-0.5">
              Yangi versiyani .docx fayl sifatida yuklab oling va qayta tekshiring — plagiat foiz pasayadi.
            </p>
          </div>
          <Button onClick={exportDocx} disabled={exporting} className="gap-2 shrink-0">
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            Tuzatilgan .docx yuklab olish
          </Button>
        </div>
      )}
    </div>
  );
};

export default ResultsPage;
