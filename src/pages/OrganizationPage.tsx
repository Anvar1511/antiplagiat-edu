import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Building2, CheckCircle2, FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import SEO from "@/components/SEO";
import { useI18n } from "@/i18n/I18nProvider";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const OrganizationPage = () => {
  const { t } = useI18n();
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({
    organization_name: "",
    contact_name: "",
    phone: "",
    email: "",
    message: "",
  });

  const update = (k: keyof typeof form, v: string) =>
    setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.organization_name.trim() || !form.phone.trim()) {
      toast.error(t("org.errRequired"));
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.functions.invoke("notify-org-inquiry", {
      body: {
        organization_name: form.organization_name.trim(),
        contact_name: form.contact_name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        message: form.message.trim(),
      },
    });
    setLoading(false);
    if (error || (data as { error?: string })?.error) {
      toast.error(t("org.errFail"));
      return;
    }
    setSubmitted(true);
    toast.success(t("org.okSubmit"));
  };

  return (
    <div className="flex min-h-screen flex-col">
    <Navbar />
    <main className="container max-w-2xl flex-1 py-12">
      <SEO
        title={t("org.seoTitle")}
        description={t("org.seoDesc")}
        path="/organization"
      />
      <Link
        to="/"
        className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        {t("org.backHome")}
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-border bg-card p-8 shadow-sm"
      >
        <div className="mb-6 flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10">
            <Building2 className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">{t("org.title")}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("org.subtitle")}
            </p>
          </div>
        </div>

        <Link
          to="/tijorat-taklifi"
          className="mb-6 flex items-center justify-between rounded-xl border border-primary/40 bg-primary/5 p-4 transition hover:bg-primary/10"
        >
          <div className="flex items-center gap-3">
            <FileDown className="h-5 w-5 text-primary" />
            <div>
              <div className="font-semibold">{t("org.downloadOffer")}</div>
              <div className="text-xs text-muted-foreground">
                {t("org.offerSub")}
              </div>
            </div>
          </div>
          <Button variant="secondary" size="sm">{t("org.open")}</Button>
        </Link>

        {submitted ? (
          <div className="flex flex-col items-center gap-4 py-10 text-center">
            <CheckCircle2 className="h-14 w-14 text-success" />
            <h2 className="text-xl font-semibold">{t("org.thanks")}</h2>
            <p className="max-w-md text-sm text-muted-foreground">
              {t("org.thanksDesc")}
            </p>
            <Link to="/">
              <Button variant="outline">{t("org.backHome")}</Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="org">{t("org.orgName")}</Label>
              <Input
                id="org"
                placeholder={t("org.orgNamePh")}
                value={form.organization_name}
                onChange={(e) => update("organization_name", e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="name">{t("org.contactPerson")}</Label>
              <Input
                id="name"
                placeholder={t("org.namePh")}
                value={form.contact_name}
                onChange={(e) => update("contact_name", e.target.value)}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="phone">{t("org.phone")}</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="+998 90 123 45 67"
                  value={form.phone}
                  onChange={(e) => update("phone", e.target.value)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="email">{t("org.email")}</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="info@example.uz"
                  value={form.email}
                  onChange={(e) => update("email", e.target.value)}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="msg">{t("org.note")}</Label>
              <Textarea
                id="msg"
                rows={4}
                placeholder={t("org.notePh")}
                value={form.message}
                onChange={(e) => update("message", e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading ? "..." : t("org.submit")}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              {t("org.privacyNote")}
            </p>
          </form>
        )}
      </motion.div>
    </main>
    <Footer />
    </div>
  );
};

export default OrganizationPage;