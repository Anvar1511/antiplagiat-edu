import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ShieldCheck, Upload, Wand2, Clock, CheckCircle2, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

// Tariflar — admin keyinroq DB orqali boshqarsa bo'ladi
const TIERS = [
  { id: 80, label: "80% originallik", price: 200000, desc: "Standart talab — kurs ishi, BMI" },
  { id: 90, label: "90% originallik", price: 300000, desc: "Yuqori talab — magistrlik, ilmiy maqola" },
  { id: 95, label: "95% originallik", price: 400000, desc: "Premium — maksimal sifat" },
];

const ProfessionalPage = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const sourceCheckId = searchParams.get("check") || null;

  const [tier, setTier] = useState<number>(80);
  const [file, setFile] = useState<File | null>(null);
  const [tgUsername, setTgUsername] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [paymeMerchantId, setPaymeMerchantId] = useState<string>("");
  const [paymeSandbox, setPaymeSandbox] = useState<boolean>(false);
  const [myOrders, setMyOrders] = useState<Array<{
    id: string; target_originality: number; price: number; status: string;
    original_file_name: string | null; result_file_name: string | null;
    result_file_path: string | null; created_at: string;
  }>>([]);

  const selectedTier = useMemo(() => TIERS.find((t) => t.id === tier) || TIERS[0], [tier]);

  useEffect(() => {
    if (!authLoading && !user) navigate("/login?redirect=/professional");
  }, [authLoading, user, navigate]);

  useEffect(() => {
    supabase
      .from("app_settings")
      .select("key, value")
      .in("key", ["payme_merchant_id", "payme_use_sandbox"])
      .then(({ data }) => {
        for (const row of data || []) {
          if (row.key === "payme_merchant_id" && typeof row.value === "string") setPaymeMerchantId(row.value);
          else if (row.key === "payme_use_sandbox") setPaymeSandbox(row.value === true);
        }
      });
  }, []);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("professional_orders" as any)
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (Array.isArray(data)) setMyOrders(data as unknown as typeof myOrders);
    })();
  }, [user]);

  const STATUS_LABEL: Record<string, { label: string; color: string }> = {
    pending_payment: { label: "💳 To'lov kutilmoqda", color: "bg-amber-500/15 text-amber-700" },
    paid_waiting: { label: "⏳ Navbatda", color: "bg-blue-500/15 text-blue-700" },
    in_progress: { label: "🔧 Tayyorlanmoqda", color: "bg-purple-500/15 text-purple-700" },
    completed: { label: "✅ Tayyor", color: "bg-emerald-500/15 text-emerald-700" },
    cancelled: { label: "❌ Bekor qilingan", color: "bg-rose-500/15 text-rose-700" },
  };

  const downloadResult = async (path: string, fileName: string | null) => {
    const { data, error } = await supabase.storage.from("pro-orders").createSignedUrl(path, 60 * 10);
    if (error || !data?.signedUrl) {
      toast({ title: "Xato", description: "Faylni yuklab bo'lmadi", variant: "destructive" });
      return;
    }
    const a = document.createElement("a");
    a.href = data.signedUrl;
    a.download = fileName || "natija";
    a.target = "_blank";
    a.click();
  };

  const submit = async () => {
    if (!user) return;
    if (!file) {
      toast({ title: "Xato", description: "Iltimos, faylni yuklang", variant: "destructive" });
      return;
    }
    if (!paymeMerchantId) {
      toast({ title: "Xato", description: "Payme sozlanmagan. Support'ga yozing: @antiplagiat_supportbot", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    try {
      // 1) Faylni yuklash
      const ext = file.name.split(".").pop() || "bin";
      const orderTmpId = crypto.randomUUID();
      const path = `${user.id}/${orderTmpId}/original.${ext}`;
      const { error: upErr } = await supabase.storage.from("pro-orders").upload(path, file, {
        contentType: file.type || "application/octet-stream",
        upsert: false,
      });
      if (upErr) throw new Error(`Fayl yuklashda xato: ${upErr.message}`);

      // 2) Buyurtma yaratish (RPC)
      const { data: orderId, error: rpcErr } = await supabase.rpc("create_professional_order", {
        _target_originality: tier,
        _price: selectedTier.price,
        _user_telegram: tgUsername.trim() || null,
        _source_check_id: sourceCheckId,
        _original_file_path: path,
        _original_file_name: file.name,
      });
      if (rpcErr || !orderId) throw new Error(rpcErr?.message || "Buyurtma yaratilmadi");

      // 3) Payme invoice
      const { data: invoice, error: invErr } = await supabase
        .from("payme_invoices")
        .insert({
          user_id: user.id,
          amount: selectedTier.price * 100,
          status: "pending",
          plan: `pro:${orderId}`,
        })
        .select("id")
        .single();
      if (invErr || !invoice) throw new Error("To'lov hisobini yaratib bo'lmadi");

      // 4) Payme checkout — account maydoni = "user_id" (Paycom kabineti shunga
      // sozlangan). Webhook yuqorida yaratilgan pending invoice'ni summa bo'yicha
      // topadi (plan = "pro:<order_id>") va to'lov tasdiqlanganda buyurtmani belgilaydi.
      const callback = `${window.location.origin}/professional`;
      const raw = `m=${paymeMerchantId};ac.user_id=${user.id};a=${selectedTier.price * 100};c=${callback}`;
      const encoded = btoa(raw);
      const host = paymeSandbox ? "test.paycom.uz" : "checkout.paycom.uz";
      window.location.href = `https://${host}/${encoded}`;
    } catch (e) {
      toast({
        title: "Xato",
        description: e instanceof Error ? e.message : "Buyurtma berishda xato",
        variant: "destructive",
      });
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 py-10">
        <div className="container max-w-3xl">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <ShieldCheck className="h-3.5 w-3.5" />
              Professional xizmat
            </div>
            <h1 className="text-3xl font-bold md:text-4xl">Originallik darajasini ko'tarish</h1>
            <p className="mt-2 text-muted-foreground">
              Mutaxassislarimiz hujjatingizni qo'lda tahrir qilib, originallik foizini siz tanlagan
              darajaga ko'taradi. <strong>24 soat ichida</strong> tayyor.
            </p>

            {/* Avval buyurtmalar bo'lsa */}
            {myOrders.length > 0 && (
              <div className="mt-6 mb-8 rounded-2xl border border-border bg-card p-5">
                <h2 className="mb-3 text-base font-semibold">Mening buyurtmalarim</h2>
                <div className="space-y-2">
                  {myOrders.map((o) => {
                    const st = STATUS_LABEL[o.status] || { label: o.status, color: "bg-muted text-muted-foreground" };
                    return (
                      <div key={o.id} className="rounded-lg border border-border p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-medium">
                              {o.target_originality}% originallik · {o.price.toLocaleString("ru-RU")} so'm
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {o.original_file_name || "—"} · {new Date(o.created_at).toLocaleDateString("uz-UZ")}
                            </p>
                          </div>
                          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${st.color}`}>
                            {st.label}
                          </span>
                        </div>
                        {o.status === "completed" && o.result_file_path && (
                          <Button
                            size="sm"
                            className="mt-2"
                            onClick={() => downloadResult(o.result_file_path!, o.result_file_name)}
                          >
                            📄 Tayyor faylni yuklab olish
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Tarif tanlash */}
            <div className="mt-6 mb-6 grid gap-3 sm:grid-cols-3">
              {TIERS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTier(t.id)}
                  className={`rounded-xl border-2 p-4 text-left transition ${
                    tier === t.id
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/40"
                  }`}
                >
                  <p className="text-lg font-bold">{t.label}</p>
                  <p className="mt-1 text-xl font-bold text-primary">
                    {t.price.toLocaleString("ru-RU")} <span className="text-sm font-normal">so'm</span>
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">{t.desc}</p>
                </button>
              ))}
            </div>

            {/* Fayl yuklash */}
            <div className="mb-4 rounded-2xl border-2 border-dashed border-border p-6">
              <label className="cursor-pointer block text-center">
                <input
                  type="file"
                  accept=".pdf,.docx,.doc,.txt"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
                <Upload className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
                {file ? (
                  <p className="text-sm font-medium">{file.name}</p>
                ) : (
                  <>
                    <p className="text-sm font-medium">Hujjatni yuklash uchun bosing</p>
                    <p className="mt-1 text-xs text-muted-foreground">.pdf, .docx, .txt — 50MB gacha</p>
                  </>
                )}
              </label>
            </div>

            {/* Telegram username (ixtiyoriy) */}
            <div className="mb-4">
              <label className="text-sm font-medium mb-1.5 block">
                Telegram username (ixtiyoriy)
              </label>
              <Input
                placeholder="@username"
                value={tgUsername}
                onChange={(e) => setTgUsername(e.target.value)}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Agar yuborsangiz, tayyor bo'lganda Telegram'da ham xabar beramiz.
                Aks holda, faylni shu yerdan yoki profilingizdan yuklab olasiz.
              </p>
            </div>

            {/* Tartib */}
            <div className="mb-6 rounded-xl border border-border bg-muted/30 p-4 text-sm">
              <h3 className="mb-2 font-semibold">Buyurtma jarayoni:</h3>
              <ol className="space-y-1 text-muted-foreground">
                <li>1. Faylni yuklang va to'lovni amalga oshiring</li>
                <li>2. Mutaxassislarimiz qabul qiladi (Telegram orqali xabar oladi)</li>
                <li>3. 24 soat ichida ish tayyorlanadi</li>
                <li>4. Tayyor faylni profil sahifangizdan yoki Telegram'dan olasiz</li>
              </ol>
            </div>

            <Button
              size="lg"
              className="w-full"
              disabled={!file || submitting}
              onClick={submit}
            >
              {submitting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Wand2 className="mr-2 h-4 w-4" />
              )}
              {submitting ? "Yaratilmoqda..." : `Buyurtma berish — ${selectedTier.price.toLocaleString("ru-RU")} so'm`}
            </Button>
          </motion.div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default ProfessionalPage;
