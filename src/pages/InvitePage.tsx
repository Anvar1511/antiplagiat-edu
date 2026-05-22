import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Gift, Copy, Check, Share2, Send, MessageCircle, Users as UsersIcon,
  Coins, TrendingUp, Sparkles, ArrowRight, Loader2, ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";

interface LeaderRow {
  user_id: string;
  phone_masked: string;
  paid_referrals: number;
  bonus_earned: number;
}

const InvitePage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [refCode, setRefCode] = useState<string>("");
  const [stats, setStats] = useState<{ invited: number; paid: number; bonus_earned: number } | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderRow[]>([]);
  const [bonusBalance, setBonusBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate("/login?redirect=/invite");
      return;
    }
    (async () => {
      try {
        const [codeRes, statsRes, lbRes, profRes] = await Promise.all([
          supabase.rpc("ensure_referral_code", { _user_id: user.id }),
          supabase.rpc("my_referral_stats"),
          supabase.rpc("referral_leaderboard", { _limit: 10 }),
          supabase.from("profiles").select("bonus_balance").eq("user_id", user.id).maybeSingle(),
        ]);
        if (typeof codeRes.data === "string") setRefCode(codeRes.data);
        if (statsRes.data && typeof statsRes.data === "object" && (statsRes.data as { ok?: boolean }).ok) {
          const s = statsRes.data as unknown as { invited: number; paid: number; bonus_earned: number };
          setStats({ invited: s.invited, paid: s.paid, bonus_earned: s.bonus_earned });
        }
        if (Array.isArray(lbRes.data)) setLeaderboard(lbRes.data as LeaderRow[]);
        if (profRes.data?.bonus_balance != null) setBonusBalance(Number(profRes.data.bonus_balance));
      } catch (e) {
        console.warn("InvitePage load failed:", e);
      } finally {
        setLoading(false);
      }
    })();
  }, [user, navigate]);

  const refUrl = refCode ? `${window.location.origin}/login?ref=${refCode}` : "";

  const inviteMessage = refUrl
    ? `Salom! Men antiplagiat-edu.uz da kurs ishi va dissertatsiyalarni plagiat va AI ga tekshirib turibman — juda tez va aniq. Sen ham sinab ko'r, men taklif qilgan link bilan o'tsang ikkalamizga bonus tushadi 👇\n\n${refUrl}`
    : "";

  const copyLink = async () => {
    if (!refUrl) return;
    try {
      await navigator.clipboard.writeText(refUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      toast.success("Referal havola nusxalandi");
    } catch {
      toast.error("Nusxa olishda xato");
    }
  };

  const copyMessage = async () => {
    if (!inviteMessage) return;
    try {
      await navigator.clipboard.writeText(inviteMessage);
      toast.success("Taklif matni nusxalandi");
    } catch {
      toast.error("Nusxa olishda xato");
    }
  };

  const shareTelegram = () => {
    if (!refUrl) return;
    const text = encodeURIComponent(inviteMessage);
    window.open(`https://t.me/share/url?url=${encodeURIComponent(refUrl)}&text=${text}`, "_blank");
  };

  const shareWhatsApp = () => {
    if (!refUrl) return;
    const text = encodeURIComponent(inviteMessage);
    window.open(`https://wa.me/?text=${text}`, "_blank");
  };

  const shareSMS = () => {
    if (!refUrl) return;
    window.location.href = `sms:?body=${encodeURIComponent(inviteMessage)}`;
  };

  const shareNative = async () => {
    if (!refUrl) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: "antiplagiat-edu.uz",
          text: inviteMessage,
          url: refUrl,
        });
      } catch { /* user cancelled */ }
    } else {
      copyLink();
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50/40 via-background to-background dark:from-amber-500/5">
      <SEO
        title="Do'stlaringizni taklif qiling — 5000 so'm bonus"
        description="Har bir taklif qilgan do'stingiz birinchi to'lovini qilsa, sizga 5000 so'm bonus tushadi. Bonusni tekshiruv va humanize uchun sarflang."
        path="/invite"
      />
      <Navbar />

      <main className="container max-w-3xl py-8">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 overflow-hidden rounded-3xl border-2 border-amber-400/40 bg-gradient-to-br from-amber-100 via-orange-50 to-yellow-50 p-6 shadow-lg dark:from-amber-500/15 dark:via-orange-500/10 dark:to-yellow-500/10 sm:p-8"
        >
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-amber-500/20">
              <Gift className="h-7 w-7 text-amber-600" />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-bold leading-tight sm:text-3xl">
                Do'stingizni taklif qiling,<br />
                <span className="text-amber-700 dark:text-amber-400">5,000 so'm</span> bonus oling
              </h1>
              <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                Do'stingiz ro'yxatdan o'tib <strong>birinchi to'lovini</strong> qilganda sizning balansingizga
                avtomatik <strong>5,000 so'm</strong> tushadi. Bonus bilan tekshiruv yoki humanize sotib oling.
              </p>
            </div>
          </div>

          {/* Stats stripe */}
          <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-4">
            <div className="rounded-xl bg-background/70 p-3 text-center backdrop-blur sm:p-4">
              <div className="text-xs text-muted-foreground">Balans</div>
              <div className="mt-1 text-lg font-bold text-amber-700 dark:text-amber-400 sm:text-2xl">
                {bonusBalance.toLocaleString("ru-RU")}
              </div>
              <div className="text-[10px] text-muted-foreground sm:text-xs">so'm</div>
            </div>
            <div className="rounded-xl bg-background/70 p-3 text-center backdrop-blur sm:p-4">
              <div className="text-xs text-muted-foreground">Taklif qilgan</div>
              <div className="mt-1 text-lg font-bold sm:text-2xl">{stats?.invited ?? 0}</div>
              <div className="text-[10px] text-muted-foreground sm:text-xs">do'st</div>
            </div>
            <div className="rounded-xl bg-background/70 p-3 text-center backdrop-blur sm:p-4">
              <div className="text-xs text-muted-foreground">To'lov qilgan</div>
              <div className="mt-1 text-lg font-bold text-green-600 sm:text-2xl">{stats?.paid ?? 0}</div>
              <div className="text-[10px] text-muted-foreground sm:text-xs">do'st</div>
            </div>
          </div>
        </motion.div>

        {/* Referal havola — katta va aniq */}
        <div className="mb-6 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <div className="mb-3 flex items-center gap-2">
            <Share2 className="h-4 w-4 text-primary" />
            <h2 className="text-base font-semibold">Sizning shaxsiy referal havolangiz</h2>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <code className="min-w-0 flex-1 truncate rounded-lg border border-border bg-muted px-3 py-3 font-mono text-sm">
              {refUrl}
            </code>
            <Button onClick={copyLink} className="gap-2 sm:w-auto">
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "Olindi!" : "Nusxa olish"}
            </Button>
          </div>

          {refCode && (
            <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
              <span>Sizning kodingiz:</span>
              <code className="rounded bg-muted px-2 py-0.5 font-mono font-bold text-foreground">
                {refCode}
              </code>
              <span className="hidden sm:inline">— do'stingiz ro'yxatdan o'tayotganda ushbu kodni kiritishi mumkin</span>
            </div>
          )}
        </div>

        {/* Tayyor matn + ulashish tugmalari */}
        <div className="mb-6 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <div className="mb-3 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-500" />
            <h2 className="text-base font-semibold">Tayyor taklif matni</h2>
          </div>

          <div className="relative">
            <pre className="whitespace-pre-wrap rounded-lg bg-muted p-4 pr-12 text-sm leading-relaxed">
              {inviteMessage}
            </pre>
            <button
              onClick={copyMessage}
              className="absolute right-2 top-2 rounded-md bg-background p-2 shadow-sm hover:bg-muted-foreground/10"
              title="Matnni nusxa olish"
            >
              <Copy className="h-4 w-4" />
            </button>
          </div>

          <p className="mt-3 text-xs text-muted-foreground">
            Quyidagi tugmalardan birini bosing va do'stingizga to'g'ridan-to'g'ri yuboring:
          </p>

          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <button
              onClick={shareTelegram}
              className="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-background p-3 transition hover:border-[#229ED9] hover:bg-[#229ED9]/5"
            >
              <Send className="h-5 w-5 text-[#229ED9]" />
              <span className="text-xs font-medium">Telegram</span>
            </button>
            <button
              onClick={shareWhatsApp}
              className="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-background p-3 transition hover:border-[#25D366] hover:bg-[#25D366]/5"
            >
              <MessageCircle className="h-5 w-5 text-[#25D366]" />
              <span className="text-xs font-medium">WhatsApp</span>
            </button>
            <button
              onClick={shareSMS}
              className="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-background p-3 transition hover:border-primary hover:bg-primary/5"
            >
              <MessageCircle className="h-5 w-5 text-primary" />
              <span className="text-xs font-medium">SMS</span>
            </button>
            <button
              onClick={shareNative}
              className="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-background p-3 transition hover:border-primary hover:bg-primary/5"
            >
              <Share2 className="h-5 w-5 text-primary" />
              <span className="text-xs font-medium">Boshqa…</span>
            </button>
          </div>
        </div>

        {/* Qanday ishlaydi */}
        <div className="mb-6 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <div className="mb-4 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <h2 className="text-base font-semibold">Qanday ishlaydi</h2>
          </div>

          <ol className="space-y-3">
            <li className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">1</span>
              <div>
                <div className="font-medium">Havolani ulashing</div>
                <div className="text-sm text-muted-foreground">
                  Yuqoridagi havolani do'stingizga Telegram, WhatsApp yoki SMS orqali yuboring.
                </div>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">2</span>
              <div>
                <div className="font-medium">Do'stingiz ro'yxatdan o'tadi</div>
                <div className="text-sm text-muted-foreground">
                  Sizning havolangiz orqali kirgan har bir foydalanuvchi avtomatik ravishda sizning ro'yxatingizda saqlanadi.
                </div>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-green-500/10 text-sm font-bold text-green-700 dark:text-green-400">3</span>
              <div>
                <div className="font-medium">U birinchi to'lovini qiladi — sizga +5,000 so'm</div>
                <div className="text-sm text-muted-foreground">
                  Do'stingiz birinchi marta Payme yoki karta orqali to'lov qilganda, sizga <strong>5,000 so'm</strong> bonus
                  avtomatik tushadi. Cheklov yo'q — qancha ko'p taklif qilsangiz, shuncha ko'p topasiz.
                </div>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-sm font-bold text-amber-700 dark:text-amber-400">4</span>
              <div>
                <div className="font-medium">Bonusni sarflang</div>
                <div className="text-sm text-muted-foreground">
                  Bonusni tekshiruv (27,000 so'mdan) yoki humanize (5,000 so'mdan) uchun sarflashingiz mumkin.
                </div>
              </div>
            </li>
          </ol>

          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/history">
              <Button variant="outline" size="sm" className="gap-2">
                <Coins className="h-4 w-4" />
                Bonusni sarflash
                <ArrowRight className="h-3 w-3" />
              </Button>
            </Link>
            <Link to="/check">
              <Button variant="outline" size="sm" className="gap-2">
                Tekshirishni boshlash
                <ArrowRight className="h-3 w-3" />
              </Button>
            </Link>
          </div>
        </div>

        {/* Leaderboard */}
        {leaderboard.length > 0 && (
          <div className="mb-6 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
            <div className="mb-3 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-amber-500" />
              <h2 className="text-base font-semibold">Eng ko'p taklif qilganlar (TOP 10)</h2>
            </div>
            <div className="space-y-1.5">
              {leaderboard.map((r, i) => {
                const isMe = r.user_id === user?.id;
                return (
                  <div
                    key={r.user_id}
                    className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm ${
                      isMe
                        ? "bg-amber-100 font-semibold dark:bg-amber-500/15"
                        : i < 3
                        ? "bg-muted/40"
                        : ""
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-background text-xs font-bold">
                        {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : i + 1}
                      </span>
                      <span className="truncate font-mono text-xs sm:text-sm">
                        {r.phone_masked}
                        {isMe && <span className="ml-1 text-amber-700 dark:text-amber-400">(siz)</span>}
                      </span>
                    </div>
                    <div className="shrink-0 text-right text-xs">
                      <div className="font-semibold">{r.paid_referrals} ta to'lov</div>
                      <div className="text-muted-foreground">
                        {r.bonus_earned.toLocaleString("ru-RU")} so'm
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-[11px] text-muted-foreground">
              Faqat <strong>to'lov qilgan</strong> referallar hisobga olinadi.
            </p>
          </div>
        )}

        {/* FAQ */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <h2 className="mb-3 text-base font-semibold">Tez-tez beriladigan savollar</h2>
          <div className="space-y-3 text-sm">
            <div>
              <div className="font-medium">Bonus qachon tushadi?</div>
              <p className="text-muted-foreground">
                Do'stingiz birinchi to'lovini qilgan zahoti — bir necha soniya ichida.
              </p>
            </div>
            <div>
              <div className="font-medium">Bir necha do'stni taklif qila olamanmi?</div>
              <p className="text-muted-foreground">
                Ha, cheklov yo'q. Har bir to'lov qilgan do'st uchun 5,000 so'm topasiz.
              </p>
            </div>
            <div>
              <div className="font-medium">Bonus muddati bormi?</div>
              <p className="text-muted-foreground">
                Yo'q, bonusingiz balansda qoladi va istalgan vaqtda sarflashingiz mumkin.
              </p>
            </div>
            <div>
              <div className="font-medium">Pulga aylantira olamanmi?</div>
              <p className="text-muted-foreground">
                Bonus faqat platformamiz xizmatlari (tekshiruv, humanize) uchun ishlatiladi.
                Naqd pulga aylantirilmaydi.
              </p>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default InvitePage;
