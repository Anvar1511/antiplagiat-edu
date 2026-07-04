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
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const OrganizationPage = () => {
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
      toast.error("Tashkilot nomi va telefon raqami majburiy");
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
      toast.error("Xatolik yuz berdi, qaytadan urinib ko'ring");
      return;
    }
    setSubmitted(true);
    toast.success("Arizangiz qabul qilindi! Tez orada aloqaga chiqamiz.");
  };

  return (
    <div className="flex min-h-screen flex-col">
    <Navbar />
    <main className="container max-w-2xl flex-1 py-12">
      <SEO
        title="Universitet va tashkilotlar uchun antiplagiat — antiplagiat-edu.uz"
        description="OTM, universitet va o'quv markazlari uchun korporativ antiplagiat va AI matn tekshirish. Cheksiz hisoblar, ulgurji tariflar, hisobotlar va shartnoma asosida ishlash."
        path="/organization"
      />
      <Link
        to="/"
        className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Bosh sahifaga qaytish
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
            <h1 className="text-2xl font-bold">Universitet va tashkilotlar uchun</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Maxsus korporativ taklif: cheksiz hisoblar, hisobotlar va
              shartnoma asosida ishlash. Ma'lumotlaringizni qoldiring — tez
              orada o'zim aloqaga chiqaman.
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
              <div className="font-semibold">Tayyor tijorat taklifini yuklab oling</div>
              <div className="text-xs text-muted-foreground">
                Talabalar soni bo'yicha PDF yoki Word ko'rinishida rasmiy taklif
              </div>
            </div>
          </div>
          <Button variant="secondary" size="sm">Ochish</Button>
        </Link>

        {submitted ? (
          <div className="flex flex-col items-center gap-4 py-10 text-center">
            <CheckCircle2 className="h-14 w-14 text-success" />
            <h2 className="text-xl font-semibold">Rahmat!</h2>
            <p className="max-w-md text-sm text-muted-foreground">
              Arizangiz qabul qilindi. 1 ish kuni ichida ko'rsatilgan telefon
              yoki pochta orqali bog'lanamiz.
            </p>
            <Link to="/">
              <Button variant="outline">Bosh sahifaga qaytish</Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="org">Tashkilot nomi *</Label>
              <Input
                id="org"
                placeholder="Masalan: Toshkent Davlat Universiteti"
                value={form.organization_name}
                onChange={(e) => update("organization_name", e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="name">Mas'ul shaxs (ism)</Label>
              <Input
                id="name"
                placeholder="Ism Familiya"
                value={form.contact_name}
                onChange={(e) => update("contact_name", e.target.value)}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="phone">Telefon raqam *</Label>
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
                <Label htmlFor="email">Pochta (email)</Label>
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
              <Label htmlFor="msg">Qo'shimcha izoh</Label>
              <Textarea
                id="msg"
                rows={4}
                placeholder="Necha foydalanuvchi, qaysi maqsadda ishlatmoqchisiz va h.k."
                value={form.message}
                onChange={(e) => update("message", e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading ? "Yuborilmoqda..." : "Aloqaga chiqish uchun yuborish"}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              Ma'lumotlaringiz faqat aloqa uchun ishlatiladi va uchinchi
              shaxslarga berilmaydi.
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