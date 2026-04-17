import { useState } from "react";
import { useLocation, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FileCheck, Download, AlertTriangle, CheckCircle, Bot, ExternalLink, ArrowLeft, Award, Share2, Send, Database, BookOpen, FileText, Quote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { generateCertificate, getDocTypeLabel } from "@/lib/generateCertificate";
import { generateShareImage } from "@/lib/generateShareImage";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const ResultsPage = () => {
  const location = useLocation();
  const state = location.state as {
    fileName?: string;
    docType?: string;
    price?: string;
    originalityPercent?: number;
    plagiarismPercent?: number;
    aiPercent?: number;
    summary?: string;
    wordCount?: number;
    sentencesAnalyzed?: number;
    sourcesChecked?: number;
    databasesUsed?: string[];
    sources?: Array<{ url: string; title?: string; source?: string; match: number; snippet?: string }>;
    matchedSentences?: Array<{ sentence: string; match: number; sourceUrl: string; sourceTitle: string }>;
  } | null;

  const originalityPercent = state?.originalityPercent ?? 72;
  const plagiarismPercent = state?.plagiarismPercent ?? (100 - originalityPercent);
  const aiPercent = state?.aiPercent ?? 35;
  const wordCount = state?.wordCount ?? 0;
  const sentencesAnalyzed = state?.sentencesAnalyzed ?? 0;
  const sourcesChecked = state?.sourcesChecked ?? 0;
  const databasesUsed = state?.databasesUsed ?? ["Crossref", "OpenAlex", "Wikipedia", "Google Books", "Archive.org"];
  const sources = state?.sources ?? [];
  const matchedSentences = state?.matchedSentences ?? [];

  const [authorName, setAuthorName] = useState("");
  const [certGenerated, setCertGenerated] = useState(false);
  const [certId, setCertId] = useState("");
  const [verifyUrl, setVerifyUrl] = useState("");

  const docTypeLabel = getDocTypeLabel(state?.docType || "other");

  const getRiskLevel = (percent: number) => {
    if (percent >= 80) return { label: "Past", color: "text-success", bg: "bg-success/10", icon: CheckCircle };
    if (percent >= 60) return { label: "O'rta", color: "text-warning", bg: "bg-warning/10", icon: AlertTriangle };
    return { label: "Yuqori", color: "text-destructive", bg: "bg-destructive/10", icon: AlertTriangle };
  };

  const risk = getRiskLevel(originalityPercent);

  const handleGenerateCert = async () => {
    if (!authorName.trim()) return;
    const id = `APE-${Date.now().toString(36).toUpperCase()}`;
    const result = await generateCertificate({
      fileName: state?.fileName || "document.docx",
      docType: docTypeLabel,
      originalityPercent,
      aiPercent,
      date: new Date().toLocaleDateString("uz-UZ", { year: "numeric", month: "long", day: "numeric" }),
      certificateId: id,
      authorName: authorName.trim(),
    });
    setCertId(result.certificateId);
    setVerifyUrl(result.verifyUrl);
    setCertGenerated(true);
  };

  const getShareImageData = async () => {
    return generateShareImage({
      authorName: authorName.trim(),
      originalityPercent,
      aiPercent,
      fileName: state?.fileName || "document.docx",
      docType: docTypeLabel,
      certificateId: certId,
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

  return (
    <div className="min-h-screen flex flex-col">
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

            {/* Score cards */}
            <div className="mb-8 grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-border p-5 text-center">
                <p className="mb-2 text-sm text-muted-foreground">Originallik</p>
                <p className="text-4xl font-bold text-primary">{originalityPercent}%</p>
              </div>
              <div className="rounded-xl border border-border p-5 text-center">
                <p className="mb-2 text-sm text-muted-foreground">Plagiat</p>
                <p className="text-4xl font-bold text-destructive">{100 - originalityPercent}%</p>
              </div>
              <div className="rounded-xl border border-border p-5 text-center">
                <p className="mb-2 text-sm text-muted-foreground">Xavf darajasi</p>
                <div className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium ${risk.bg} ${risk.color}`}>
                  <risk.icon className="h-4 w-4" />
                  {risk.label}
                </div>
              </div>
            </div>

            {/* AI Detection */}
            <div className="mb-8 rounded-xl border border-border p-6">
              <div className="flex items-center gap-2 mb-4">
                <Bot className="h-5 w-5 text-primary" />
                <h2 className="font-semibold">AI aniqlash natijasi</h2>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <div className="mb-2 h-3 rounded-full bg-secondary overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-warning"
                      initial={{ width: 0 }}
                      animate={{ width: `${aiPercent}%` }}
                      transition={{ duration: 1, delay: 0.3 }}
                    />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Bu matn <strong>{aiPercent}%</strong> ehtimollik bilan sun'iy intellekt tomonidan yozilgan
                  </p>
                </div>
              </div>
            </div>

            {/* Summary */}
            {state?.summary && (
              <div className="mb-8 rounded-xl border border-border p-6">
                <h2 className="font-semibold mb-3">AI tahlil xulosasi</h2>
                <p className="text-sm text-muted-foreground">{state.summary}</p>
              </div>
            )}

            <div className="mb-8 rounded-xl border border-border p-6">
              <h2 className="font-semibold mb-4">Originallik ko'rsatkichi</h2>
              <div className="h-4 rounded-full bg-secondary overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-primary"
                  initial={{ width: 0 }}
                  animate={{ width: `${originalityPercent}%` }}
                  transition={{ duration: 1, delay: 0.2 }}
                />
              </div>
              <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                <span>0%</span>
                <span>100%</span>
              </div>
            </div>

            {/* Sources */}
            <div className="mb-8 rounded-xl border border-border p-6">
              <h2 className="font-semibold mb-4">Topilgan manbalar</h2>
              <div className="space-y-3">
                {sources.map((source, i) => (
                  <div key={i} className="flex items-center justify-between rounded-lg bg-secondary/50 p-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <span className="text-sm truncate">{source.url}</span>
                    </div>
                    <span className="text-sm font-medium text-destructive shrink-0 ml-2">{source.match}%</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Certificate section */}
            {originalityPercent >= 70 && (
              <div className="mb-6 rounded-xl border-2 border-success/30 bg-success/5 p-6">
                <Award className="mx-auto mb-2 h-8 w-8 text-success" />
                <h3 className="font-semibold text-success mb-1 text-center">Tabriklaymiz! Sizning ishingiz tekshiruvdan o'tdi!</h3>
                <p className="text-sm text-muted-foreground mb-4 text-center">
                  Xalqaro standart bo'yicha 70% va undan yuqori originallik maqbul hisoblanadi. Sertifikatingizni bepul yuklab oling.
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
                    <Button
                      className="w-full gap-2 bg-success hover:bg-success/90"
                      size="lg"
                      onClick={handleGenerateCert}
                      disabled={!authorName.trim()}
                    >
                      <Award className="h-5 w-5" />
                      Sertifikatni yuklab olish (Bepul)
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

            {/* Actions */}
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button className="flex-1 gap-2" size="lg">
                <Download className="h-5 w-5" />
                PDF hisobot yuklab olish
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

export default ResultsPage;
