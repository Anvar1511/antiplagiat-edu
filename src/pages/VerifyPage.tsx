import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useI18n } from "@/i18n/I18nProvider";
import { CheckCircle2, XCircle, Loader2, FileText, Calendar, Hash, ShieldCheck, Download, User } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getDocTypeLabel } from "@/lib/generateCertificate";

interface VerifyResult {
  id: string;
  file_name: string;
  doc_type: string;
  originality_percent: number | null;
  ai_percent: number | null;
  created_at: string;
  user_id: string;
  author_name: string | null;
}

const VerifyPage = () => {
  const { t, lang } = useI18n();
  const { reportId } = useParams<{ reportId: string }>();
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [reportUrl, setReportUrl] = useState<string | null>(null);

  useEffect(() => {
    const verify = async () => {
      if (!reportId) {
        setError("Hisobot ID ko'rsatilmagan");
        setLoading(false);
        return;
      }

      // ID UUID formatida bo'lishi shart (eski RPT-XXX cheklarni rad qilamiz —
      // ular hech qachon bazada bo'lmagan).
      const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!UUID_RE.test(reportId)) {
        setError(
          "Hisobot ID formati noto'g'ri. Ushbu chek/sertifikat eski versiyada yaratilgan bo'lishi mumkin. Yangi sertifikatni yuklab oling.",
        );
        setLoading(false);
        return;
      }

      try {
        const { data, error: dbError } = await supabase
          .rpc("verify_certificate", { _id: reportId });

        if (dbError) {
          console.error("verify_certificate RPC error:", dbError);
          throw dbError;
        }
        const row = Array.isArray(data) ? data[0] : data;
        if (!row) {
          setError("Bunday hisobot topilmadi. ID noto'g'ri yoki bekor qilingan bo'lishi mumkin.");
        } else {
          const r = row as unknown as VerifyResult;
          setResult(r);
          // Sertifikat PDF havolasi (public bucket) — {user_id}/{cert_id}.pdf
          const certPath = `${r.user_id}/${r.id}.pdf`;
          const { data: certPub } = supabase.storage.from("certificates").getPublicUrl(certPath);
          if (certPub?.publicUrl) {
            // PDF haqiqatdan ham mavjudligini tekshirib qo'yamiz
            try {
              const head = await fetch(certPub.publicUrl, { method: "HEAD" });
              if (head.ok) setPdfUrl(certPub.publicUrl);
            } catch {
              setPdfUrl(certPub.publicUrl); // fallback
            }
          }
          // Batafsil hisobot PDF — {user_id}/{cert_id}-report.pdf
          const reportPath = `${r.user_id}/${r.id}-report.pdf`;
          const { data: reportPub } = supabase.storage.from("certificates").getPublicUrl(reportPath);
          if (reportPub?.publicUrl) {
            try {
              const head = await fetch(reportPub.publicUrl, { method: "HEAD" });
              if (head.ok) setReportUrl(reportPub.publicUrl);
            } catch {
              // ignore — report optional
            }
          }
        }
      } catch (e) {
        console.error("verify error:", e);
        setError(
          e instanceof Error
            ? `Tekshirishda xatolik: ${e.message}`
            : "Tekshirishda xatolik yuz berdi.",
        );
      } finally {
        setLoading(false);
      }
    };
    verify();
  }, [reportId]);

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-2xl">
          <div className="bg-card border border-border rounded-2xl shadow-lg overflow-hidden">
            {/* Header */}
            <div className="bg-primary text-primary-foreground px-6 py-5 flex items-center gap-3">
              <ShieldCheck className="w-7 h-7" />
              <div>
                <h1 className="text-xl font-bold">{t("vrf.pageTitle")}</h1>
                <p className="text-sm opacity-90">antiplagiat-edu.uz rasmiy verifikatsiya</p>
              </div>
            </div>

            <div className="p-6 sm:p-8">
              {loading && (
                <div className="flex flex-col items-center py-12 gap-4">
                  <Loader2 className="w-12 h-12 animate-spin text-primary" />
                  <p className="text-muted-foreground">{t("vrf.checking")}</p>
                </div>
              )}

              {!loading && error && (
                <div className="flex flex-col items-center py-8 text-center gap-4">
                  <div className="w-20 h-20 rounded-full bg-destructive/10 flex items-center justify-center">
                    <XCircle className="w-12 h-12 text-destructive" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-destructive mb-2">{t("vrf.notFoundH")}</h2>
                    <p className="text-muted-foreground">{error}</p>
                  </div>
                  <p className="text-sm text-muted-foreground bg-muted/50 rounded-lg p-4 mt-2">
                    Agar siz hisobot egasiga ushbu QR kodni taqdim etgan bo'lsangiz, hisobot ID si: <br />
                    <code className="font-mono text-xs">{reportId}</code>
                  </p>
                </div>
              )}

              {!loading && result && (
                <div className="space-y-6">
                  <div className="flex flex-col items-center text-center gap-3 pb-6 border-b border-border">
                    <div className="w-20 h-20 rounded-full bg-success/10 flex items-center justify-center">
                      <CheckCircle2 className="w-12 h-12 text-success" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-success mb-1">{t("vrf.verifiedH")}</h2>
                      <p className="text-sm text-muted-foreground">
                        Mazkur hisobot Antiplagiat-Edu tizimida ro'yxatdan o'tgan va rasmiy tasdiqlangan
                      </p>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="bg-muted/30 rounded-lg p-4">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                        <FileText className="w-3.5 h-3.5" />
                        FAYL NOMI
                      </div>
                      <p className="font-medium text-sm break-words">{result.file_name}</p>
                    </div>

                    <div className="bg-muted/30 rounded-lg p-4">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                        <FileText className="w-3.5 h-3.5" />
                        <span className="uppercase">{t("vrf.docType")}</span>
                      </div>
                      <p className="font-medium text-sm">{getDocTypeLabel(result.doc_type, lang)}</p>
                    </div>

                    <div className="bg-muted/30 rounded-lg p-4">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                        <Calendar className="w-3.5 h-3.5" />
                        TEKSHIRILGAN SANA
                      </div>
                      <p className="font-medium text-sm">{formatDate(result.created_at)}</p>
                    </div>

                    <div className="bg-muted/30 rounded-lg p-4">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                        <Hash className="w-3.5 h-3.5" />
                        HISOBOT ID
                      </div>
                      <p className="font-mono text-xs break-all">{result.id}</p>
                    </div>

                    {result.author_name && (
                      <div className="bg-muted/30 rounded-lg p-4 sm:col-span-2">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                          <User className="w-3.5 h-3.5" />
                          MUALLIF
                        </div>
                        <p className="font-medium text-sm">{result.author_name}</p>
                      </div>
                    )}
                  </div>

                  {pdfUrl && (
                    <div className="border border-border rounded-lg overflow-hidden">
                      <div className="bg-muted/40 px-4 py-3 flex items-center justify-between gap-3 border-b border-border">
                        <div className="flex items-center gap-2 text-sm font-medium">
                          <FileText className="w-4 h-4 text-primary" />
                          Rasmiy sertifikat
                        </div>
                        <Button asChild size="sm" variant="outline" className="gap-1.5">
                          <a href={pdfUrl} download={`sertifikat-${result.id}.pdf`} target="_blank" rel="noreferrer">
                            <Download className="w-3.5 h-3.5" />
                            Yuklab olish
                          </a>
                        </Button>
                      </div>
                      <iframe
                        src={pdfUrl}
                        title="Sertifikat"
                        className="w-full h-[600px] bg-white"
                      />
                    </div>
                  )}

                  {reportUrl && (
                    <div className="border border-border rounded-lg overflow-hidden">
                      <div className="bg-muted/40 px-4 py-3 flex items-center justify-between gap-3 border-b border-border">
                        <div className="flex items-center gap-2 text-sm font-medium">
                          <FileText className="w-4 h-4 text-primary" />
                          Batafsil hisobot
                        </div>
                        <Button asChild size="sm" variant="outline" className="gap-1.5">
                          <a href={reportUrl} download={`hisobot-${result.id}.pdf`} target="_blank" rel="noreferrer">
                            <Download className="w-3.5 h-3.5" />
                            Yuklab olish
                          </a>
                        </Button>
                      </div>
                      <iframe
                        src={reportUrl}
                        title="Batafsil hisobot"
                        className="w-full h-[600px] bg-white"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div className="border border-border rounded-lg p-4 text-center">
                      <p className="text-xs text-muted-foreground mb-2">{t("vrf.origBig")}</p>
                      <p className={`text-3xl font-bold ${
                        (result.originality_percent ?? 0) >= 70
                          ? "text-success"
                          : (result.originality_percent ?? 0) >= 50
                          ? "text-warning"
                          : "text-destructive"
                      }`}>
                        {result.originality_percent ?? 0}%
                      </p>
                    </div>
                    <div className="border border-border rounded-lg p-4 text-center">
                      <p className="text-xs text-muted-foreground mb-2">{t("vrf.aiBig")}</p>
                      <p className="text-3xl font-bold text-accent">
                        {result.ai_percent ?? 0}%
                      </p>
                    </div>
                  </div>

                  <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 text-sm text-muted-foreground">
                    <p>
                      Bu sahifa orqali siz qo'lingizdagi sertifikat yoki hisobotning haqiqatdan ham
                      Antiplagiat-Edu tizimi tomonidan berilganini tasdiqladingiz. Yuqoridagi
                      ma'lumotlar qog'oz hujjatdagi ma'lumotlarga mos kelishi kerak.
                    </p>
                  </div>
                </div>
              )}

              <div className="mt-6 pt-6 border-t border-border flex flex-col sm:flex-row gap-3">
                <Button asChild variant="outline" className="flex-1">
                  <Link to="/">{t("vrf.toHome")}</Link>
                </Button>
                <Button asChild className="flex-1">
                  <Link to="/check">{t("vrf.checkDoc")}</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default VerifyPage;
