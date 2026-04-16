import { useLocation, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FileCheck, Download, AlertTriangle, CheckCircle, Bot, ExternalLink, ArrowLeft, Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import { generateCertificate } from "@/lib/generateCertificate";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

// Mock results data
const mockSources = [
  { url: "wikipedia.org/wiki/Sun'iy_intellekt", match: 12 },
  { url: "ziyonet.uz/kutubxona/maqolalar/223", match: 8 },
  { url: "scholar.google.com/articles/ai-2024", match: 5 },
  { url: "tdpu.uz/ilmiy-ishlar/pedagogika", match: 3 },
];

const ResultsPage = () => {
  const location = useLocation();
  const state = location.state as { fileName?: string; docType?: string; price?: string } | null;

  const originalityPercent = 72;
  const aiPercent = 35;

  const getRiskLevel = (percent: number) => {
    if (percent >= 80) return { label: "Past", color: "text-success", bg: "bg-success/10", icon: CheckCircle };
    if (percent >= 60) return { label: "O'rta", color: "text-warning", bg: "bg-warning/10", icon: AlertTriangle };
    return { label: "Yuqori", color: "text-danger", bg: "bg-danger/10", icon: AlertTriangle };
  };

  const risk = getRiskLevel(originalityPercent);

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
            </div>

            {/* Score cards */}
            <div className="mb-8 grid gap-4 sm:grid-cols-3">
              {/* Originality */}
              <div className="rounded-xl border border-border p-5 text-center">
                <p className="mb-2 text-sm text-muted-foreground">Originallik</p>
                <p className="text-4xl font-bold text-primary">{originalityPercent}%</p>
              </div>

              {/* Plagiarism */}
              <div className="rounded-xl border border-border p-5 text-center">
                <p className="mb-2 text-sm text-muted-foreground">Plagiat</p>
                <p className="text-4xl font-bold text-destructive">{100 - originalityPercent}%</p>
              </div>

              {/* Risk */}
              <div className={`rounded-xl border border-border p-5 text-center`}>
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

            {/* Originality bar */}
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
                {mockSources.map((source, i) => (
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

            {/* Certificate */}
            {originalityPercent >= 70 && (
              <div className="mb-6 rounded-xl border-2 border-success/30 bg-success/5 p-5 text-center">
                <Award className="mx-auto mb-2 h-8 w-8 text-success" />
                <h3 className="font-semibold text-success mb-1">Tabriklaymiz! Sizning ishingiz tekshiruvdan o'tdi!</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Xalqaro standart bo'yicha 70% va undan yuqori originallik maqbul hisoblanadi. Sertifikatingizni bepul yuklab oling.
                </p>
                <Button
                  className="gap-2 bg-success hover:bg-success/90"
                  size="lg"
                  onClick={() => {
                    const certId = `APE-${Date.now().toString(36).toUpperCase()}`;
                    generateCertificate({
                      fileName: state?.fileName || "document.docx",
                      docType: state?.docType || "Kurs ishi",
                      originalityPercent,
                      aiPercent,
                      date: new Date().toLocaleDateString("uz-UZ", { year: "numeric", month: "long", day: "numeric" }),
                      certificateId: certId,
                    });
                  }}
                >
                  <Award className="h-5 w-5" />
                  Sertifikatni yuklab olish (Bepul)
                </Button>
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
