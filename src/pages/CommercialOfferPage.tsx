import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, FileDown, FileText, GraduationCap, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  downloadBlob,
  generateOfferDOCX,
  generateOfferPDF,
  type OfferInput,
} from "@/lib/generateCommercialOffer";

const PRICE_PER_CHECK = 13500;

const fmtSum = (n: number) =>
  new Intl.NumberFormat("uz-UZ").format(Math.round(n)).replace(/,/g, " ");

const CommercialOfferPage = () => {
  const { session, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    university_name: "",
    contact_person: "",
    contact_position: "",
    contact_phone: "",
    contact_email: "",
    students_count: 250,
    checks_per_student: 3,
  });
  const [busy, setBusy] = useState<null | "pdf" | "docx">(null);

  const update = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const totals = useMemo(() => {
    const totalChecks = form.students_count * form.checks_per_student;
    const total = totalChecks * PRICE_PER_CHECK;
    const retail = totalChecks * 27000;
    return { totalChecks, total, retail, saving: retail - total };
  }, [form.students_count, form.checks_per_student]);

  const validate = () => {
    if (!form.university_name.trim()) return "Universitet nomini kiriting";
    if (!form.contact_person.trim()) return "Mas'ul shaxs ismini kiriting";
    if (form.students_count < 1 || form.students_count > 10000)
      return "Talabalar soni 1-10000 oralig'ida bo'lishi kerak";
    return null;
  };

  const buildInput = (offerNumber: string): OfferInput => ({
    offerNumber,
    universityName: form.university_name.trim(),
    contactPerson: form.contact_person.trim(),
    contactPosition: form.contact_position.trim() || undefined,
    contactPhone: form.contact_phone.trim() || undefined,
    contactEmail: form.contact_email.trim() || undefined,
    studentsCount: form.students_count,
    checksPerStudent: form.checks_per_student,
    pricePerCheck: PRICE_PER_CHECK,
    totalPrice: totals.total,
  });

  const blobToBase64 = (blob: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => {
        const s = String(r.result || "");
        const i = s.indexOf(",");
        resolve(i >= 0 ? s.slice(i + 1) : s);
      };
      r.onerror = () => reject(r.error);
      r.readAsDataURL(blob);
    });

  const persistAndNotify = async (
    offerNumber: string,
    file?: { blob: Blob; filename: string; mimeType: string },
  ) => {
    if (!session?.user) return;
    await supabase.from("commercial_offers").insert({
      user_id: session.user.id,
      offer_number: offerNumber,
      university_name: form.university_name.trim(),
      contact_person: form.contact_person.trim(),
      contact_position: form.contact_position.trim() || null,
      contact_phone: form.contact_phone.trim() || null,
      contact_email: form.contact_email.trim() || null,
      students_count: form.students_count,
      checks_per_student: form.checks_per_student,
      price_per_check: PRICE_PER_CHECK,
      total_price: totals.total,
    });

    // Telegram xabari (mavjud funksiyani qayta ishlatamiz)
    await supabase.functions.invoke("notify-org-inquiry", {
      body: {
        organization_name: form.university_name.trim(),
        contact_name: form.contact_person.trim(),
        phone: form.contact_phone.trim() || "—",
        email: form.contact_email.trim(),
        message:
          `📄 Tijorat taklifi yaratildi\n` +
          `Taklif №: ${offerNumber}\n` +
          `Talabalar: ${form.students_count} × ${form.checks_per_student} tekshiruv\n` +
          `Jami: ${fmtSum(totals.total)} so'm/yil` +
          (form.contact_position ? `\nLavozim: ${form.contact_position}` : ""),
      },
    });

    // Fayl bilan Telegram admin botiga yuborish
    if (file) {
      try {
        const contentBase64 = await blobToBase64(file.blob);
        const caption =
          `📄 <b>Tijorat taklifi</b> №${offerNumber}\n` +
          `🏛 ${form.university_name.trim()}\n` +
          `👤 ${form.contact_person.trim()}` +
          (form.contact_position ? ` — ${form.contact_position}` : "") +
          `\n📞 ${form.contact_phone.trim() || "—"}` +
          (form.contact_email ? `\n✉️ ${form.contact_email.trim()}` : "") +
          `\n👥 ${form.students_count} × ${form.checks_per_student} tekshiruv` +
          `\n💰 ${fmtSum(totals.total)} so'm/yil`;
        await supabase.functions.invoke("notify-offer-file", {
          body: {
            filename: file.filename,
            mimeType: file.mimeType,
            contentBase64,
            caption,
          },
        });
      } catch (e) {
        console.warn("send offer file to bot failed:", e);
      }
    }
  };

  const handleGenerate = async (kind: "pdf" | "docx") => {
    const err = validate();
    if (err) return toast.error(err);
    setBusy(kind);
    try {
      // taklif raqami olamiz
      const { data: numData, error: numErr } = await supabase.rpc("next_offer_number");
      if (numErr || !numData) throw numErr || new Error("Raqam yaratib bo'lmadi");
      const offerNumber = String(numData);

      const input = buildInput(offerNumber);
      let blob: Blob;
      let filename: string;
      let mimeType: string;
      if (kind === "pdf") {
        blob = generateOfferPDF(input);
        filename = `Tijorat_taklifi_${offerNumber}.pdf`;
        mimeType = "application/pdf";
      } else {
        blob = await generateOfferDOCX(input);
        filename = `Tijorat_taklifi_${offerNumber}.docx`;
        mimeType =
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
      }
      downloadBlob(blob, filename);
      await persistAndNotify(offerNumber, { blob, filename, mimeType });
      toast.success("Tayyor! Fayl yuklab olindi.");
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message || "Xatolik yuz berdi");
    } finally {
      setBusy(null);
    }
  };

  if (!authLoading && !session) {
    return (
      <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="container max-w-xl flex-1 py-16 text-center">
        <GraduationCap className="mx-auto h-12 w-12 text-primary" />
        <h1 className="mt-4 text-2xl font-bold">Tijorat taklifini yaratish</h1>
        <p className="mt-2 text-muted-foreground">
          Taklif tayyorlash uchun tizimga kiring.
        </p>
        <Button className="mt-6" onClick={() => navigate("/login?next=/tijorat-taklifi")}>
          Kirish
        </Button>
      </main>
      <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
    <Navbar />
    <main className="container max-w-4xl flex-1 py-10">
      <Link
        to="/"
        className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Bosh sahifaga qaytish
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-border bg-card p-6 shadow-sm md:p-8"
      >
        <div className="mb-6 flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10">
            <GraduationCap className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Universitetlar uchun tijorat taklifi</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Universitet ma'lumotlarini kiriting, talabalar sonini tanlang — tizim
              avtomatik ravishda rasmiy tijorat taklifini <b>PDF</b> va <b>Word</b> ko'rinishida
              tayyorlab beradi. 1 ta tekshiruv narxi shartnoma bo'yicha{" "}
              <b>13&nbsp;500 so'm</b> (bozor narxidan 50% arzon).
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          {/* FORM */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="uni">Universitet / muassasa nomi *</Label>
              <Input
                id="uni"
                placeholder="Masalan: Termiz Davlat Universiteti"
                value={form.university_name}
                onChange={(e) => update("university_name", e.target.value)}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="person">Mas'ul shaxs *</Label>
                <Input
                  id="person"
                  placeholder="Ism Familiya"
                  value={form.contact_person}
                  onChange={(e) => update("contact_person", e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="position">Lavozim</Label>
                <Input
                  id="position"
                  placeholder="Prorektor, dekan, ..."
                  value={form.contact_position}
                  onChange={(e) => update("contact_position", e.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="phone">Telefon</Label>
                <Input
                  id="phone"
                  placeholder="+998 90 123 45 67"
                  value={form.contact_phone}
                  onChange={(e) => update("contact_phone", e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  placeholder="info@example.uz"
                  value={form.contact_email}
                  onChange={(e) => update("contact_email", e.target.value)}
                />
              </div>
            </div>

            <div className="rounded-xl border border-border p-4">
              <div className="mb-2 flex items-center justify-between">
                <Label>Talabalar soni</Label>
                <Input
                  type="number"
                  min={1}
                  max={10000}
                  className="w-28"
                  value={form.students_count}
                  onChange={(e) =>
                    update(
                      "students_count",
                      Math.max(1, Math.min(10000, Number(e.target.value) || 0)),
                    )
                  }
                />
              </div>
              <Slider
                value={[form.students_count]}
                min={1}
                max={2000}
                step={1}
                onValueChange={(v) => update("students_count", v[0])}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                1–2000 slider bilan, yoki 10 000 gacha qo'lda kiriting.
              </p>
            </div>

            <div className="rounded-xl border border-border p-4">
              <div className="mb-2 flex items-center justify-between">
                <Label>Har talabaga tekshiruvlar</Label>
                <span className="text-sm font-semibold">
                  {form.checks_per_student} ta
                </span>
              </div>
              <Slider
                value={[form.checks_per_student]}
                min={1}
                max={10}
                step={1}
                onValueChange={(v) => update("checks_per_student", v[0])}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Odatda: 2 oraliq + 1 yakuniy = 3 ta.
              </p>
            </div>
          </div>

          {/* SUMMARY */}
          <div className="space-y-4">
            <div className="rounded-xl border border-primary/30 bg-primary/5 p-5">
              <div className="text-xs uppercase tracking-wide text-primary">
                YILLIK SHARTNOMA NARXI
              </div>
              <div className="mt-2 text-3xl font-bold">
                {fmtSum(totals.total)} <span className="text-base font-medium">so'm</span>
              </div>
              <div className="mt-3 space-y-1 text-sm text-muted-foreground">
                <div className="flex justify-between">
                  <span>Jami tekshiruvlar</span>
                  <span className="font-medium text-foreground">
                    {fmtSum(totals.totalChecks)} ta
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>1 ta tekshiruv</span>
                  <span className="font-medium text-foreground">
                    {fmtSum(PRICE_PER_CHECK)} so'm
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Chakana narx</span>
                  <span className="line-through">{fmtSum(totals.retail)} so'm</span>
                </div>
                <div className="flex justify-between text-destructive">
                  <span>Tejov (50%)</span>
                  <span className="font-semibold">{fmtSum(totals.saving)} so'm</span>
                </div>
              </div>
            </div>

            <Button
              size="lg"
              className="w-full"
              disabled={busy !== null}
              onClick={() => handleGenerate("pdf")}
            >
              {busy === "pdf" ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <FileDown className="mr-2 h-4 w-4" />
              )}
              PDF taklif yuklab olish
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="w-full"
              disabled={busy !== null}
              onClick={() => handleGenerate("docx")}
            >
              {busy === "docx" ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <FileText className="mr-2 h-4 w-4" />
              )}
              Word (.docx) yuklab olish
            </Button>

            <p className="text-center text-xs text-muted-foreground">
              Har bir taklif noyob raqam bilan tayyorlanadi va administratorlar
              panelida saqlanadi.
            </p>
          </div>
        </div>
      </motion.div>
    </main>
    <Footer />
    </div>
  );
};

export default CommercialOfferPage;