import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Phone, ArrowRight, Shield, Loader2, Lock, KeyRound, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import SEO from "@/components/SEO";
import { useI18n } from "@/i18n/I18nProvider";

type Mode = "phone" | "password" | "register-otp" | "reset-otp";

const phoneToEmail = (phone: string) =>
  `${phone.replace("+", "")}@antiplagiat-edu.uz`;

// Telefon raqamini bir xil formatga keltiradi:
//  - bo'shliq, "-", "(", ")", "_" larni olib tashlaydi
//  - + bo'lmasa, oldiga +998 qo'shadi
// Bu — eng tez-tez uchraydigan "kod noto'g'ri" xatoning sababini bartaraf qiladi.
const normalizePhone = (raw: string): string => {
  let p = (raw || "").replace(/[\s\-()_]/g, "").trim();
  if (!p) return "";
  if (!p.startsWith("+")) {
    // Foydalanuvchi 998... yoki 9... terganda + qo'shamiz
    if (/^998/.test(p)) p = "+" + p;
    else if (/^9\d{8}$/.test(p)) p = "+998" + p;
    else p = "+" + p;
  }
  return p;
};

const LoginPage = () => {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/";

  const [pendingRef, setPendingRef] = useState<string>("");

  // Referal kodini URL'dan ushlab localStorage'ga saqlaymiz. Ro'yxatdan o'tgach
  // (auth muvaffaqiyatli bo'lgach), apply_referral_code RPC chaqiriladi.
  useEffect(() => {
    const ref = searchParams.get("ref");
    if (ref && /^[A-Z0-9]{4,12}$/i.test(ref)) {
      const code = ref.toUpperCase();
      try { localStorage.setItem("pending_referral_code", code); } catch { /* ignore */ }
      setPendingRef(code);
    } else {
      // Allaqachon saqlangan referal kodi bo'lsa ham bannerni ko'rsatamiz
      try {
        const saved = localStorage.getItem("pending_referral_code");
        if (saved) setPendingRef(saved);
      } catch { /* ignore */ }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Login muvaffaqiyatli bo'lgach saqlangan referal kodini qo'llaymiz
  const applyPendingReferral = async () => {
    try {
      const code = localStorage.getItem("pending_referral_code");
      if (!code) return;
      await supabase.rpc("apply_referral_code", { _referral_code: code });
      localStorage.removeItem("pending_referral_code");
    } catch (e) {
      console.warn("apply_referral_code failed (non-fatal):", e);
    }
  };

  // supabase.functions.invoke non-2xx javobida body'ni avtomatik o'qimaydi —
  // FunctionsHttpError.context da Response qoladi. Bu yordamchi haqiqiy
  // server xato xabarini chiqarib oladi va konsolga to'liq yozadi (debug).
  const extractServerError = async (
    error: unknown,
    data: { error?: string } | null | undefined,
  ): Promise<string> => {
    // Konsolda to'liq tafsilot — F12 oching va sababini ko'ring
    console.error("[verify-otp] error:", error);
    console.error("[verify-otp] data:", data);

    if (data?.error) return String(data.error);

    try {
      const ctx = (error as { context?: Response })?.context;
      if (ctx) {
        // Avval JSON deb urinib ko'ramiz
        try {
          const cloned = ctx.clone ? ctx.clone() : ctx;
          const body = await cloned.json();
          console.error("[verify-otp] body json:", body);
          if (body?.error) return String(body.error);
          if (body?.msg) return String(body.msg);
          if (body?.message) return String(body.message);
        } catch { /* not json */ }
        // JSON bo'lmasa text
        try {
          const txt = await ctx.text();
          console.error("[verify-otp] body text:", txt);
          if (txt && txt.length < 500) return txt;
        } catch { /* ignore */ }
        // Status code'ga qarab tushuntirish
        const status = ctx.status;
        if (status === 400) return "Kod noto'g'ri yoki muddati tugagan";
        if (status === 401) return "Avtorizatsiya talab qilinadi";
        if (status === 429) return "Juda ko'p urinish. Biroz kuting.";
        if (status >= 500) return `Server xatosi (${status}) — birozdan keyin qaytadan urining`;
      }
    } catch (e) {
      console.error("[verify-otp] extractServerError parse failed:", e);
    }

    if (error && typeof error === "object" && "message" in error) {
      const m = String((error as { message: string }).message);
      if (m && m.toLowerCase() !== "edge function returned a non-2xx status code") return m;
    }
    return "Tasdiqlashda xatolik. Kodni tekshirib qayta urining yoki yangi kod so'rang.";
  };
  const { toast } = useToast();
  const [phone, setPhone] = useState("+998");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [isTeacherReg, setIsTeacherReg] = useState(false);
  const [mode, setMode] = useState<Mode>("phone");
  const [isNewUser, setIsNewUser] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tgLoading, setTgLoading] = useState(false);
  const [tgCountdown, setTgCountdown] = useState(30);

  useEffect(() => {
    if (mode !== "register-otp" && mode !== "reset-otp") return;
    setTgCountdown(30);
    const t = setInterval(() => {
      setTgCountdown((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [mode]);

  const handleTelegramFallback = async () => {
    setTgLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("request-otp-telegram", {
        body: { phone },
      });
      if (error || data?.error || !data?.deep_link) {
        toast({
          title: "Xato",
          description: data?.error || "Telegram orqali yuborib bo'lmadi",
          variant: "destructive",
        });
      } else {
        window.open(data.deep_link, "_blank");
        toast({
          title: "Telegram ochildi",
          description: "Botda 'Start' tugmasini bosing — kod yuboriladi",
        });
      }
    } catch {
      toast({ title: "Xato", description: "Tarmoq xatosi", variant: "destructive" });
    }
    setTgLoading(false);
  };

  // Step 1: check if phone exists -> route to login or register
  const handlePhoneNext = async () => {
    if (phone.length < 13) {
      toast({ title: "Xato", description: "Telefon raqamni to'liq kiriting", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("check-phone", { body: { phone } });
      if (error) throw error;

      if (data?.exists) {
        // Existing user -> ask password
        setIsNewUser(false);
        setMode("password");
      } else {
        // New user -> send OTP for first-time registration
        const { data: sendData, error: sendErr } = await supabase.functions.invoke("send-otp", {
          body: { phone },
        });
        if (sendErr || sendData?.error) {
          toast({
            title: "Xato",
            description: sendData?.error || "SMS yuborishda xatolik",
            variant: "destructive",
          });
          setLoading(false);
          return;
        }
        setIsNewUser(true);
        setMode("register-otp");
        toast({ title: "Kod yuborildi", description: "SMS kodni kiriting" });
      }
    } catch (e) {
      toast({ title: "Xato", description: "Tarmoq xatosi", variant: "destructive" });
    }
    setLoading(false);
  };

  // Existing user login with password
  const handlePasswordLogin = async () => {
    if (password.length < 6) {
      toast({ title: "Xato", description: "Parol kamida 6 ta belgi", variant: "destructive" });
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: phoneToEmail(phone),
      password,
    });
    if (error) {
      toast({ title: "Xato", description: "Telefon yoki parol noto'g'ri", variant: "destructive" });
      setLoading(false);
      return;
    }
    await applyPendingReferral();
    toast({ title: "Muvaffaqiyat!", description: "Tizimga kirdingiz" });
    navigate(redirectTo);
  };

  // Parolni unutgan: telefonga OTP yuborish (mavjud send-otp ni ishlatamiz)
  const handleForgotPassword = async () => {
    const normPhone = normalizePhone(phone);
    if (normPhone.length < 13) {
      toast({
        title: "Xato",
        description: "Telefon raqami noto'g'ri. Masalan: +998901234567",
        variant: "destructive",
      });
      return;
    }
    setPhone(normPhone);
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("send-otp", { body: { phone: normPhone } });
      if (error || data?.error) {
        toast({
          title: "Xato",
          description: data?.error || "SMS yuborishda xatolik",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }
      setOtp("");
      setPassword("");
      setMode("reset-otp");
      toast({ title: "Kod yuborildi", description: "Telefoningizga 5 raqamli kod keldi" });
    } catch {
      toast({ title: "Xato", description: "Tarmoq xatosi", variant: "destructive" });
    }
    setLoading(false);
  };

  // Parolni tiklash: OTP + yangi parol → verify-otp avtomatik almashtiradi
  const handleResetPassword = async () => {
    if (otp.length !== 5) {
      toast({ title: "Xato", description: "5 raqamli kodni kiriting", variant: "destructive" });
      return;
    }
    if (password.length < 6) {
      toast({ title: "Xato", description: "Yangi parol kamida 6 ta belgi bo'lsin", variant: "destructive" });
      return;
    }
    const normPhone = normalizePhone(phone);
    setLoading(true);
    const { data, error } = await supabase.functions.invoke("verify-otp", {
      body: { phone: normPhone, code: otp, password },
    });
    if (error || data?.error) {
      const msg = await extractServerError(error, data);
      toast({ title: "Xato", description: msg, variant: "destructive" });
      setLoading(false);
      return;
    }
    // Yangi parol bilan avtomatik kirish — server haqiqiy emailni qaytaradi
    // (eski formatdagi accountlar uchun ham to'g'ri ishlaydi)
    const loginEmail = (data?.email as string) || phoneToEmail(normPhone);
    const { error: signErr } = await supabase.auth.signInWithPassword({
      email: loginEmail,
      password,
    });
    if (signErr) {
      toast({ title: "Parol almashtirildi", description: "Endi yangi parol bilan kiring", variant: "default" });
      setMode("password");
      setLoading(false);
      return;
    }
    await applyPendingReferral();
    toast({ title: "Parol yangilandi", description: "Tizimga kirdingiz" });
    navigate(redirectTo);
  };

  // New user: verify OTP + create account with password
  const handleRegister = async () => {
    if (otp.length !== 5) {
      toast({ title: "Xato", description: "5 raqamli kodni kiriting", variant: "destructive" });
      return;
    }
    if (password.length < 6) {
      toast({ title: "Xato", description: "Parol kamida 6 ta belgi bo'lsin", variant: "destructive" });
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.functions.invoke("verify-otp", {
      body: { phone, code: otp, password },
    });
    if (error || data?.error) {
      const msg = await extractServerError(error, data);
      toast({ title: "Xato", description: msg, variant: "destructive" });
      setLoading(false);
      return;
    }
    // Auto sign-in after successful registration
    const loginEmail = (data?.email as string) || phoneToEmail(phone);
    const { error: signErr } = await supabase.auth.signInWithPassword({
      email: loginEmail,
      password,
    });
    if (signErr) {
      toast({ title: "Xato", description: "Avtomatik kirish xato. Qaytadan kiring.", variant: "destructive" });
      setMode("password");
      setLoading(false);
      return;
    }
    await applyPendingReferral();
    // "Men ustozman" belgilangan bo'lsa — ustoz kabinetini ochamiz
    if (isTeacherReg) {
      try {
        await (supabase.rpc as unknown as (fn: string, a: Record<string, unknown>) => Promise<unknown>)(
          "set_teacher_flag", { _is_teacher: true },
        );
      } catch (e) {
        console.warn("set_teacher_flag failed (non-fatal):", e);
      }
    }
    toast({ title: "Muvaffaqiyat!", description: "Ro'yxatdan o'tdingiz" });
    navigate(isTeacherReg ? "/kabinet" : redirectTo);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary/30 px-4">
      <SEO
        title="Kirish — antiplagiat-edu.uz"
        description="Telefon raqam yoki Telegram orqali antiplagiat-edu.uz hisobingizga kiring."
        path="/login"
      />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm"
      >
        {pendingRef && (
          <div className="mb-4 flex items-start gap-3 rounded-xl border-2 border-amber-400/50 bg-gradient-to-br from-amber-50 to-orange-50 p-4 dark:from-amber-500/10 dark:to-orange-500/10">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-base">🎁</div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">Sizni do'stingiz taklif qildi!</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Ro'yxatdan o'ting va birinchi to'lovingizni qiling — sizni taklif qilgan do'stingizga
                <strong className="text-amber-700 dark:text-amber-400"> 5,000 so'm</strong> bonus tushadi.
                Referal kodi: <code className="rounded bg-background px-1.5 py-0.5 font-mono text-[11px] font-bold">{pendingRef}</code>
              </p>
            </div>
          </div>
        )}

        <div className="mb-8 text-center">
          <div className="mb-4 inline-flex rounded-full bg-primary/10 p-3">
            <Shield className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold">
            {mode === "phone" ? t("login.title") : isNewUser ? t("login.register") : t("login.enter")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === "phone"
              ? t("login.sub")
              : isNewUser
                ? t("login.smsCode")
                : t("login.password")}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          {mode === "phone" && (
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium">{t("login.phone")}</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(normalizePhone(e.target.value))}
                    placeholder="+998 90 123 45 67"
                    className="pl-10"
                    maxLength={13}
                  />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">Masalan: +998901234567</p>
              </div>
              <Button className="w-full gap-2" onClick={handlePhoneNext} disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                {t("login.next")}
              </Button>
            </div>
          )}

          {mode === "password" && (
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium">Parol</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Parolingiz"
                    className="pl-10"
                    onKeyDown={(e) => e.key === "Enter" && handlePasswordLogin()}
                  />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{phone}</p>
              </div>
              <Button className="w-full" onClick={handlePasswordLogin} disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : t("login.enter")}
              </Button>
              <button
                onClick={handleForgotPassword}
                disabled={loading}
                className="w-full text-center text-sm font-medium text-primary hover:underline disabled:opacity-50"
              >
                {t("login.forgot")}
              </button>
              <button
                onClick={() => { setMode("phone"); setPassword(""); }}
                className="w-full text-center text-sm text-muted-foreground hover:text-foreground"
              >
                ← Raqamni o'zgartirish
              </button>
            </div>
          )}

          {mode === "reset-otp" && (
            <div className="space-y-4">
              <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm">
                <p className="font-medium">Yangi parol o'rnatish</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  <strong>{phone}</strong> raqamiga 5 raqamli kod yuborildi.
                  Kodni kiriting va yangi parolni belgilang.
                </p>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">{t("login.smsCode")}</label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="text"
                    inputMode="numeric"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 5))}
                    placeholder="00000"
                    className="pl-10 tracking-widest"
                    maxLength={5}
                    autoFocus
                    autoComplete="one-time-code"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">{t("login.newPassword")}</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Kamida 6 ta belgi"
                    className="pl-10"
                    onKeyDown={(e) => e.key === "Enter" && handleResetPassword()}
                  />
                </div>
              </div>
              <Button className="w-full" onClick={handleResetPassword} disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Parolni almashtirish"}
              </Button>

              {/* Telegram fallback */}
              <div className="rounded-lg border border-border bg-muted/30 p-3">
                <p className="mb-2 text-xs text-muted-foreground">
                  SMS kelmadi yoki kechikyaptimi? Telegram orqali oling:
                </p>
                <Button
                  variant="outline"
                  className="w-full gap-2"
                  onClick={handleTelegramFallback}
                  disabled={tgLoading || tgCountdown > 0}
                >
                  {tgLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {tgCountdown > 0 ? `Kutish: ${tgCountdown}s` : "Telegram orqali olish"}
                </Button>
              </div>

              <button
                onClick={() => { setMode("password"); setOtp(""); setPassword(""); }}
                className="w-full text-center text-sm text-muted-foreground hover:text-foreground"
              >
                ← Bekor qilish
              </button>
            </div>
          )}

          {mode === "register-otp" && (
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium">{t("login.smsCode")}</label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="text"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                    placeholder="12345"
                    className="pl-10 text-center text-lg tracking-widest"
                    maxLength={5}
                  />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{phone} raqamiga yuborildi</p>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">{t("login.newPassword")}</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Kamida 6 ta belgi"
                    className="pl-10"
                  />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">Keyingi safar parol bilan kirasiz</p>
              </div>
              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border bg-secondary/30 p-3">
                <input
                  type="checkbox"
                  checked={isTeacherReg}
                  onChange={(e) => setIsTeacherReg(e.target.checked)}
                  className="mt-0.5 h-4 w-4"
                />
                <span className="text-sm">
                  <span className="font-medium">{t("login.iamTeacher")}</span>
                  <span className="block text-xs text-muted-foreground">
                    {t("login.iamTeacherSub")}
                  </span>
                </span>
              </label>
              <Button className="w-full" onClick={handleRegister} disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : t("login.register")}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full gap-2"
                onClick={handleTelegramFallback}
                disabled={tgLoading || tgCountdown > 0}
              >
                {tgLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {tgCountdown > 0
                  ? `SMS kelmadimi? Telegram orqali (${tgCountdown}s)`
                  : "SMS kelmadi — Telegram orqali kod olish"}
              </Button>
              <button
                onClick={() => { setMode("phone"); setOtp(""); setPassword(""); }}
                className="w-full text-center text-sm text-muted-foreground hover:text-foreground"
              >
                ← Raqamni o'zgartirish
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default LoginPage;