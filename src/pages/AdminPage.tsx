import { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { Loader2, Users, FileCheck, DollarSign, Settings, Ban, ShieldCheck, ExternalLink, Eye, Crown, Sparkles, X, Wand2, ReceiptText, CheckCircle2, XCircle, MessageSquare, Trash2, Building2, UserPlus, Wallet, TrendingUp } from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip as RechartsTooltip, Legend,
} from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface Stats {
  totalUsers: number;
  totalChecks: number;
  totalRevenue: number;
  todayChecks: number;
}

interface CheckRow {
  id: string;
  file_name: string;
  doc_type: string;
  price: number;
  originality_percent: number | null;
  ai_percent: number | null;
  created_at: string;
  user_id: string;
  certificate_url: string | null;
  author_name: string | null;
}

interface UserRow {
  user_id: string;
  phone: string | null;
  created_at: string;
  banned: boolean;
  checks_count: number;
  subscription_tier: string | null;
  subscription_expires_at: string | null;
  paid_checks: number;
  humanize_subscription_tier: string | null;
  humanize_subscription_expires_at: string | null;
  humanize_credits: number;
}

interface ReceiptAttemptRow {
  id: string;
  user_id: string;
  user_phone: string | null;
  plan: string;
  expected_amount: number;
  status: string;
  reject_reason: string | null;
  ai_amount: number | null;
  ai_date: string | null;
  ai_card_last4: string | null;
  ai_card_holder: string | null;
  ai_payment_method: string | null;
  ai_transaction_id: string | null;
  ai_confidence: number | null;
  image_path: string | null;
  created_at: string;
  reviewed_at: string | null;
  admin_note: string | null;
}

const PLAN_LABELS: Record<string, string> = {
  single: "1 marta",
  teacher: "Ustoz oylik",
  yearly: "Ustoz PRO yillik",
  "humanize-single": "Humanizer 1 marta",
  "humanize-monthly": "Humanizer oylik",
};

const defaultPrices = {
  course: 30000,
  diploma_graduate: 45000,
  diploma_master: 45000,
  essay: 20000,
  article: 20000,
  slides: 20000,
  thesis: 20000,
  other: 25000,
};

const priceLabels: Record<string, string> = {
  course: "Kurs ishi",
  diploma_graduate: "Bitiruv malakaviy ish",
  diploma_master: "Magistrlik dissertatsiyasi",
  essay: "Esse",
  article: "Ilmiy maqola",
  slides: "Taqdimot (slayd)",
  thesis: "Tezis",
  other: "Boshqalar (DOC, PPT va b.)",
};

const AdminPage = () => {
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, loading: adminLoading } = useIsAdmin();
  const { toast } = useToast();

  const [stats, setStats] = useState<Stats>({ totalUsers: 0, totalChecks: 0, totalRevenue: 0, todayChecks: 0 });
  const [testMode, setTestMode] = useState(false);
  const [prices, setPrices] = useState<Record<string, number>>(defaultPrices);
  const [receiptCardNumber, setReceiptCardNumber] = useState("5614 6822 0313 4871");
  const [receiptCardHolder, setReceiptCardHolder] = useState("Mavlonov Oybek");
  const [adminChatId, setAdminChatId] = useState("");
  const [paymeMerchantId, setPaymeMerchantId] = useState("");
  const [paymeSandbox, setPaymeSandbox] = useState(false);
  const [checks, setChecks] = useState<CheckRow[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [receiptAttempts, setReceiptAttempts] = useState<ReceiptAttemptRow[]>([]);
  const [receiptImageUrls, setReceiptImageUrls] = useState<Record<string, string>>({});
  const [receiptStatusFilter, setReceiptStatusFilter] = useState<"pending_admin" | "rejected" | "approved" | "all">("pending_admin");
  const [tab, setTab] = useState<"stats" | "checks" | "users" | "receipts" | "sms" | "history" | "bonuses" | "pro" | "universities" | "settings">("stats");
  // Moliya — server tomonda ANIQ hisoblangan daromad (admin_finance_stats RPC)
  const [finance, setFinance] = useState<{
    payme_total: number; receipts_total: number; org_total: number;
    payme_month: number; receipts_month: number; org_month: number;
    payme_today: number; receipts_today: number;
    payme_count: number; receipts_count: number; org_count: number;
    users_total: number; users_month: number;
    checks_total: number; checks_month: number; checks_today: number;
    monthly: Array<{ month: string; payme: number; receipts: number; orgs: number; total: number }>;
  } | null>(null);
  // Kunma-kun seriya + boyitilgan ko'rsatkichlar (admin_daily_series RPC)
  const [daily, setDaily] = useState<{
    series: Array<{ date: string; label: string; checks: number; payme: number; receipts: number; total: number; new_users: number }>;
    doc_types: Array<{ type: string; count: number }>;
    avg_orig: number; avg_ai: number; paying_users: number;
    best_day: { date: string; revenue: number } | null;
  } | null>(null);
  // Kalendar: tanlangan kun statistikasi (admin_day_stats RPC)
  const [selectedDay, setSelectedDay] = useState<string>(() =>
    new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Tashkent" })).toISOString().slice(0, 10),
  );
  const [dayStats, setDayStats] = useState<{
    day: string; checks_count: number; payme_sum: number; payme_count: number;
    receipts_sum: number; receipts_count: number; new_users: number;
    avg_orig: number; avg_ai: number;
    doc_types: Array<{ type: string; count: number }>;
    hourly: Array<{ hour: number; checks: number }>;
  } | null>(null);
  const [dayLoading, setDayLoading] = useState(false);
  // Universitetlar (Bosqich 3)
  const [orgs, setOrgs] = useState<Array<{
    id: string; name: string; student_count: number; check_quota: number;
    checks_used: number; price: number; status: string; expires_at: string | null; contact_phone: string | null;
    is_test?: boolean;
  }>>([]);
  const [orgForm, setOrgForm] = useState({ name: "", students: "", checksPerStudent: "3", price: "", months: "12", phone: "", person: "" });
  const [creatingOrg, setCreatingOrg] = useState(false);
  const [bonusTransactions, setBonusTransactions] = useState<Array<{
    id: string; user_id: string; amount: number; kind: string;
    ref_user_id: string | null; description: string | null; created_at: string;
  }>>([]);
  const [bonusSearch, setBonusSearch] = useState("");
  const [proOrders, setProOrders] = useState<Array<{
    id: string; user_id: string; user_phone: string | null; user_telegram: string | null;
    target_originality: number; price: number; status: string;
    original_file_path: string | null; original_file_name: string | null;
    result_file_path: string | null; result_file_name: string | null;
    admin_note: string | null; paid_at: string | null; created_at: string;
  }>>([]);
  const [proFileUrls, setProFileUrls] = useState<Record<string, string>>({});
  const [proUploading, setProUploading] = useState<string | null>(null);
  const [adminGrants, setAdminGrants] = useState<Array<{
    id: string;
    admin_id: string;
    target_user_id: string;
    action: string;
    detail: string | null;
    created_at: string;
  }>>([]);
  const [paymePayments, setPaymePayments] = useState<Array<{
    id: string;
    user_id: string;
    amount: number;
    state: number;
    created_at: string;
  }>>([]);
  const [historySearch, setHistorySearch] = useState("");
  const [smsLogs, setSmsLogs] = useState<Array<{
    id: string;
    phone: string;
    code_last: string | null;
    status: string;
    provider: string;
    eskiz_message_id: string | null;
    error: string | null;
    created_at: string;
  }>>([]);
  const [smsSearch, setSmsSearch] = useState("");
  const [statsPeriod, setStatsPeriod] = useState<"day" | "week" | "month" | "all">("day");
  const [userFilter, setUserFilter] = useState<string | null>(null);
  const [checkSearch, setCheckSearch] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [userTierFilter, setUserTierFilter] = useState<"all" | "active" | "yearly" | "teacher" | "humanizer" | "none">("all");

  const periodLabel = statsPeriod === "day" ? "kunlik" : statsPeriod === "week" ? "haftalik" : statsPeriod === "month" ? "oylik" : "jami";
  const periodStats = useMemo(() => {
    const now = new Date();
    let from: Date | null = null;
    if (statsPeriod === "day") {
      from = new Date(now); from.setHours(0, 0, 0, 0);
    } else if (statsPeriod === "week") {
      from = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (statsPeriod === "month") {
      from = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }
    const inRange = (iso: string) => !from || new Date(iso) >= from;
    const filteredChecks = checks.filter((c) => inRange(c.created_at));
    const filteredUsers = users.filter((u) => inRange(u.created_at));
    return {
      checksCount: filteredChecks.length,
      revenue: filteredChecks.reduce((s, c) => s + (c.price || 0), 0),
      newUsers: filteredUsers.length,
    };
  }, [statsPeriod, checks, users]);

  useEffect(() => {
    if (!isAdmin) return;
    loadData();
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin || tab !== "sms") return;
    (async () => {
      const { data } = await supabase
        .from("sms_logs" as any)
        .select("*")
        .order("created_at", { ascending: false })
        .limit(300);
      setSmsLogs((data as any) ?? []);
    })();
  }, [isAdmin, tab]);

  const loadData = async () => {
    // ⚠️ Supabase PostgREST default 1000 qator limiti bor — bu sababli
    // 1000 dan ortiq foydalanuvchi / tekshiruv ko'rinmas edi. Hozir har
    // bir katta jadval uchun aniq ORDER + LIMIT belgilab beramiz va
    // umumiy hisob uchun alohida `count: "exact"` so'rovi yuboramiz.
    const [
      profilesRes,
      checksRes,
      settingsRes,
      bannedRes,
      receiptsRes,
      grantsRes,
      paymeRes,
      bonusesRes,
      proOrdersRes,
      // True counts — alohida olamiz, chunki .select() limit qiladi
      profilesCountRes,
      checksCountRes,
    ] = await Promise.all([
      supabase
        .from("profiles")
        .select(
          "user_id, phone, created_at, subscription_tier, subscription_expires_at, paid_checks, humanize_subscription_tier, humanize_subscription_expires_at, humanize_credits",
        )
        .order("created_at", { ascending: false })
        .limit(50000),
      supabase
        .from("check_history")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50000),
      supabase.from("app_settings").select("*"),
      supabase.from("banned_users").select("user_id").limit(50000),
      supabase.from("receipt_attempts").select("*").order("created_at", { ascending: false }).limit(500),
      supabase.from("admin_grants_log" as any).select("*").order("created_at", { ascending: false }).limit(1000),
      supabase.from("payme_transactions").select("id,user_id,amount,state,created_at").order("created_at", { ascending: false }).limit(5000),
      supabase.from("bonus_transactions" as any).select("*").order("created_at", { ascending: false }).limit(2000),
      supabase.from("professional_orders" as any).select("*").order("created_at", { ascending: false }).limit(500),
      // Aniq jami sonlarni alohida olamiz (head:true — qator ma'lumotini olib kelmaymiz, faqat count)
      supabase.from("profiles").select("user_id", { count: "exact", head: true }),
      supabase.from("check_history").select("id", { count: "exact", head: true }),
    ]);
    setReceiptAttempts((receiptsRes.data as ReceiptAttemptRow[]) ?? []);
    setAdminGrants((grantsRes.data as any[]) ?? []);
    setPaymePayments((paymeRes.data as any[]) ?? []);
    setBonusTransactions((bonusesRes.data as any[]) ?? []);
    setProOrders((proOrdersRes.data as any[]) ?? []);

    const profiles = profilesRes.data || [];
    const allChecks = checksRes.data || [];
    const banned = new Set((bannedRes.data || []).map((b) => b.user_id));

    const today = new Date(); today.setHours(0, 0, 0, 0);
    const todayChecks = allChecks.filter((c) => new Date(c.created_at) >= today).length;
    const totalRevenue = allChecks.reduce((sum, c) => sum + (c.price || 0), 0);

    // Jami sonlar — alohida count so'rovidan (rost qiymat)
    const trueTotalUsers = profilesCountRes.count ?? profiles.length;
    const trueTotalChecks = checksCountRes.count ?? allChecks.length;

    setStats({
      totalUsers: trueTotalUsers,
      totalChecks: trueTotalChecks,
      totalRevenue,
      todayChecks,
    });
    setChecks(allChecks);
    setUsers(profiles.map((p: Record<string, unknown>) => ({
      user_id: p.user_id as string,
      phone: (p.phone as string | null) ?? null,
      created_at: p.created_at as string,
      banned: banned.has(p.user_id as string),
      checks_count: allChecks.filter((c) => c.user_id === p.user_id).length,
      subscription_tier: (p.subscription_tier as string | null) ?? null,
      subscription_expires_at: (p.subscription_expires_at as string | null) ?? null,
      paid_checks: Number(p.paid_checks ?? 0),
      humanize_subscription_tier: (p.humanize_subscription_tier as string | null) ?? null,
      humanize_subscription_expires_at: (p.humanize_subscription_expires_at as string | null) ?? null,
      humanize_credits: Number(p.humanize_credits ?? 0),
    })));

    const settingsMap = new Map((settingsRes.data || []).map((s) => [s.key, s.value]));
    setTestMode(settingsMap.get("test_mode") === true);
    if (settingsMap.get("prices")) setPrices(settingsMap.get("prices") as Record<string, number>);
    const cardNum = settingsMap.get("payme_card_number");
    if (typeof cardNum === "string") setReceiptCardNumber(cardNum);
    const holder = settingsMap.get("payme_card_holder");
    if (typeof holder === "string") setReceiptCardHolder(holder);
    const chat = settingsMap.get("admin_telegram_chat_id");
    if (typeof chat === "string") setAdminChatId(chat);
    const mid = settingsMap.get("payme_merchant_id");
    if (typeof mid === "string") setPaymeMerchantId(mid);
    setPaymeSandbox(settingsMap.get("payme_use_sandbox") === true);
  };

  const saveReceiptSettings = async () => {
    const updates: Array<{ key: string; value: unknown }> = [
      { key: "payme_card_number", value: receiptCardNumber.trim() },
      { key: "payme_card_holder", value: receiptCardHolder.trim() },
      { key: "admin_telegram_chat_id", value: adminChatId.trim() },
      { key: "payme_merchant_id", value: paymeMerchantId.trim() },
      { key: "payme_use_sandbox", value: paymeSandbox },
    ];
    for (const u of updates) {
      const { error } = await supabase
        .from("app_settings")
        .upsert({ key: u.key, value: u.value as any, updated_at: new Date().toISOString() } as any, { onConflict: "key" });
      if (error) {
        toast({
          title: "Xatolik",
          description: `${u.key}: ${error.message}`,
          variant: "destructive",
        });
        return;
      }
    }
    toast({ title: "✅ Sozlamalar saqlandi" });
  };

  const toggleTestMode = async (val: boolean) => {
    setTestMode(val);
    const { error } = await supabase
      .from("app_settings")
      .update({ value: val, updated_at: new Date().toISOString() })
      .eq("key", "test_mode");
    if (error) {
      console.error("toggleTestMode error:", error);
      toast({
        title: "Xatolik",
        description: error.message || error.details || error.hint || JSON.stringify(error),
        variant: "destructive",
      });
    }
    else toast({ title: val ? "Test rejimi yoqildi" : "Pullik rejim yoqildi" });
  };

  const savePrices = async () => {
    const { error } = await supabase
      .from("app_settings")
      .update({ value: prices, updated_at: new Date().toISOString() })
      .eq("key", "prices");
    if (error) {
      console.error("savePrices error:", error);
      toast({
        title: "Xatolik",
        description: error.message || error.details || error.hint || JSON.stringify(error),
        variant: "destructive",
      });
    }
    else toast({ title: "Narxlar saqlandi" });
  };

  const toggleBan = async (userId: string, currentlyBanned: boolean) => {
    if (currentlyBanned) {
      await supabase.from("banned_users").delete().eq("user_id", userId);
      toast({ title: "Foydalanuvchi blokdan chiqarildi" });
    } else {
      await supabase.from("banned_users").insert({ user_id: userId, banned_by: user?.id });
      toast({ title: "Foydalanuvchi bloklandi" });
    }
    loadData();
  };

  // ⚠️ Foydalanuvchini BUTUNLAY o'chirish — qaytarib bo'lmaydi
  // ─── Universitetlar (Bosqich 3) ───
  const loadOrgs = async () => {
    const { data } = await supabase
      .from("organizations" as any)
      .select("id, name, student_count, check_quota, checks_used, price, status, expires_at, contact_phone, is_test")
      .order("created_at", { ascending: false })
      .limit(500);
    setOrgs((data as any[]) ?? []);
  };

  // Test shartnoma belgisi — test universitetlar daromad hisobiga kirmaydi
  const toggleOrgTest = async (orgId: string, isTest: boolean) => {
    try {
      const { data, error } = await (supabase.rpc as any)("set_org_test_flag", {
        _org_id: orgId,
        _is_test: isTest,
      });
      if (error) throw error;
      if (!(data as { ok?: boolean })?.ok) {
        toast({ title: "Xato", description: (data as { error?: string })?.error || "Belgilanmadi", variant: "destructive" });
        return;
      }
      toast({ title: isTest ? "Test deb belgilandi" : "Testdan chiqarildi", description: "Moliya paneli yangi hisob bilan yangilanadi" });
      loadOrgs();
      // Moliyani qayta yuklaymiz
      const { data: fin } = await (supabase.rpc as any)("admin_finance_stats");
      if (fin && (fin as { ok?: boolean }).ok) setFinance(fin as typeof finance);
    } catch (e) {
      const msg = e instanceof Error ? e.message : (e && typeof e === "object" && "message" in e) ? String((e as { message: unknown }).message) : "Xato";
      toast({ title: "Xato", description: msg, variant: "destructive" });
    }
  };

  useEffect(() => {
    if (isAdmin && tab === "universities") loadOrgs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, tab]);

  // Moliya statistikasi — server tomonda aniq hisob (limitsiz)
  useEffect(() => {
    if (!isAdmin) return;
    (async () => {
      try {
        const [finRes, dailyRes] = await Promise.all([
          (supabase.rpc as any)("admin_finance_stats"),
          (supabase.rpc as any)("admin_daily_series", { _days: 30 }),
        ]);
        if (!finRes.error && finRes.data && (finRes.data as { ok?: boolean }).ok) {
          setFinance(finRes.data as typeof finance);
        } else if (finRes.error) {
          console.warn("admin_finance_stats yuklanmadi (migratsiya kutilmoqda?):", finRes.error);
        }
        if (!dailyRes.error && dailyRes.data && (dailyRes.data as { ok?: boolean }).ok) {
          setDaily(dailyRes.data as typeof daily);
        }
      } catch (e) {
        console.warn("finance/daily stats exception:", e);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  // Kalendar — tanlangan kun statistikasi
  useEffect(() => {
    if (!isAdmin || !selectedDay) return;
    (async () => {
      setDayLoading(true);
      try {
        const { data, error } = await (supabase.rpc as any)("admin_day_stats", { _day: selectedDay });
        if (!error && data && (data as { ok?: boolean }).ok) {
          setDayStats(data as typeof dayStats);
        } else {
          setDayStats(null);
          if (error) console.warn("admin_day_stats yuklanmadi:", error);
        }
      } catch (e) {
        console.warn("admin_day_stats exception:", e);
        setDayStats(null);
      } finally {
        setDayLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, selectedDay]);

  const createOrg = async () => {
    const students = parseInt(orgForm.students.replace(/\D/g, ""), 10);
    const cps = parseInt(orgForm.checksPerStudent.replace(/\D/g, ""), 10) || 3;
    const price = parseInt(orgForm.price.replace(/\D/g, ""), 10) || 0;
    const months = parseInt(orgForm.months.replace(/\D/g, ""), 10) || 12;
    if (!orgForm.name.trim() || !students || students < 1) {
      toast({ title: "Xato", description: "Universitet nomi va talabalar sonini kiriting", variant: "destructive" });
      return;
    }
    setCreatingOrg(true);
    try {
      const { data, error } = await (supabase.rpc as any)("create_organization", {
        _name: orgForm.name.trim(),
        _student_count: students,
        _checks_per_student: cps,
        _price: price,
        _months: months,
        _contact_phone: orgForm.phone.trim() || null,
        _contact_person: orgForm.person.trim() || null,
      });
      if (error) {
        // Supabase/PostgREST xatosi — haqiqiy sababni ko'rsatamiz
        const err = error as { message?: string; code?: string; hint?: string; details?: string };
        console.error("[create_organization] error:", error);
        let msg = err.message || err.details || err.hint || err.code || "Noma'lum xato";
        // Funksiya topilmadi — migratsiya hali deploy bo'lmagan
        if (err.code === "PGRST202" || /function.*does not exist|could not find/i.test(msg)) {
          msg = "Universitet moduli hali serverga o'rnatilmagan (deploy kutilmoqda). 1-2 daqiqadan keyin qayta urinib ko'ring.";
        }
        toast({ title: "Xato", description: msg, variant: "destructive" });
        return;
      }
      const r = data as { ok?: boolean; error?: string; check_quota?: number };
      if (!r?.ok) {
        const errMap: Record<string, string> = {
          forbidden: "Admin huquqi kerak",
          invalid_student_count: "Talabalar soni 1-100000 oralig'ida bo'lsin",
          invalid_checks_per_student: "1 talabaga tekshiruv 1-20 oralig'ida bo'lsin",
        };
        toast({ title: "Xato", description: errMap[r?.error || ""] || r?.error || "Yaratilmadi", variant: "destructive" });
        return;
      }
      toast({ title: "✅ Universitet yaratildi", description: `Kvota: ${r.check_quota} ta tekshiruv, ${months} oy` });
      setOrgForm({ name: "", students: "", checksPerStudent: "3", price: "", months: "12", phone: "", person: "" });
      loadOrgs();
    } catch (e) {
      const msg = e instanceof Error ? e.message
        : (e && typeof e === "object" && "message" in e) ? String((e as { message: unknown }).message)
        : JSON.stringify(e);
      console.error("[create_organization] threw:", e);
      toast({ title: "Xato", description: msg || "Noma'lum xato", variant: "destructive" });
    } finally {
      setCreatingOrg(false);
    }
  };

  const setOrgAdmin = async (orgId: string) => {
    const phone = prompt("Mas'ul xodim (org_admin) telefon raqami:\n(u avval ro'yxatdan o'tgan bo'lishi kerak)", "+998");
    if (!phone) return;
    try {
      const { data, error } = await (supabase.rpc as any)("add_organization_member", {
        _org_id: orgId, _phone: phone, _role: "org_admin",
      });
      if (error) throw error;
      const r = data as { ok?: boolean; error?: string; hint?: string };
      if (!r?.ok) {
        toast({ title: "Xato", description: r?.hint || r?.error || "—", variant: "destructive" });
        return;
      }
      toast({ title: "✅ Mas'ul xodim tayinlandi" });
    } catch (e) {
      toast({ title: "Xato", description: e instanceof Error ? e.message : "—", variant: "destructive" });
    }
  };

  const deleteUserCompletely = async (userId: string, phone: string | null) => {
    const label = phone || userId.slice(0, 8);
    if (!window.confirm(
      `⚠️ DIQQAT: ${label}\n\nUshbu foydalanuvchi va uning BARCHA ma'lumotlari (profil, tekshiruvlar, hisobotlar, sertifikatlar, to'lovlar, cheklar) butunlay o'chiriladi.\n\nBu qaytarib bo'lmaydi. Davom etasizmi?`
    )) return;
    if (!window.confirm(
      `Oxirgi tasdiq: ${label} ni butunlay o'chirishga ROZIMISIZ?`
    )) return;
    try {
      const { data, error } = await (supabase.rpc as any)("delete_user_completely", {
        _target_user_id: userId,
      });
      if (error) throw error;
      const r = data as { ok?: boolean; error?: string; phone?: string } | null;
      if (!r?.ok) {
        const errMap: Record<string, string> = {
          unauthorized: "Avtorizatsiya yo'q",
          forbidden: "Admin huquqi kerak",
          self_delete_forbidden: "O'zingizni o'chira olmaysiz",
          cannot_delete_admin: "Admin'ni o'chirib bo'lmaydi",
        };
        toast({
          title: "O'chirib bo'lmadi",
          description: errMap[r?.error || ""] || r?.error || "Noma'lum xato",
          variant: "destructive",
        });
        return;
      }
      toast({
        title: "✅ Foydalanuvchi o'chirildi",
        description: `${r.phone || label} va uning barcha ma'lumotlari butunlay olib tashlandi.`,
      });
      loadData();
    } catch (e) {
      toast({
        title: "Xato",
        description: e instanceof Error ? e.message : "Noma'lum xato",
        variant: "destructive",
      });
    }
  };

  // Audit log helper — har bir admin grant/revoke amalini yozib boradi.
  // Best-effort: log yozilmasa ham asosiy amal bajariladi.
  const logAdminGrant = async (targetUserId: string, action: string, detail: string) => {
    try {
      await (supabase.rpc as any)("log_admin_grant", {
        _target_user_id: targetUserId,
        _action: action,
        _detail: detail,
      });
    } catch (e) {
      console.warn("admin grant log failed (non-fatal):", e);
    }
  };

  const grantSubscription = async (userId: string, tier: "teacher" | "yearly") => {
    const days = tier === "yearly" ? 365 : 30;
    const label = tier === "yearly" ? "Ustoz PRO yillik" : "Ustoz oylik";
    const { error } = await supabase.rpc("activate_subscription", {
      _user_id: userId,
      _tier: tier,
      _days: days,
    });
    if (error) {
      toast({
        title: "Xatolik",
        description: error.message || "Obunani faollashtirib bo'lmadi",
        variant: "destructive",
      });
      return;
    }
    await logAdminGrant(userId, tier === "yearly" ? "grant_yearly" : "grant_teacher", `${label} — ${days} kun`);
    toast({ title: `✅ ${label} obunasi ${days} kunga berildi` });
    await loadData();
  };

  const grantHumanize = async (userId: string) => {
    const { error } = await supabase.rpc("activate_humanize_subscription", {
      _user_id: userId,
      _tier: "humanizer",
      _days: 30,
    });
    if (error) {
      toast({
        title: "Xatolik",
        description: error.message || "Humanizer obunasini faollashtirib bo'lmadi",
        variant: "destructive",
      });
      return;
    }
    await logAdminGrant(userId, "grant_humanize_sub", "Humanizer obunasi — 30 kun");
    toast({ title: "✅ Humanizer obunasi 30 kunga berildi" });
    await loadData();
  };

  // Admin grants humanize credits based on the sum the user paid.
  // 5,000 so'm = 1 credit (1 humanize, up to 10,000 words). Always rounds UP
  // so a 7,500 so'm payment grants 2 credits.
  const grantHumanizeCredits = async (userId: string, currentCredits: number) => {
    const raw = prompt(
      "Foydalanuvchi qancha to'lagan? (so'mda)\n\n" +
      "Misol: 15000 → 3 ta kredit (har biri 1 humanize, 10,000 so'zgacha)\n" +
      "5,000 so'm = 1 kredit (yuqoriga yaxlitlanadi)",
      "5000"
    );
    if (!raw) return;
    const amount = parseInt(raw.replace(/\D/g, ""), 10);
    if (!amount || amount < 5000) {
      toast({
        title: "Noto'g'ri summa",
        description: "Kamida 5,000 so'm kiriting.",
        variant: "destructive",
      });
      return;
    }
    const creditsToAdd = Math.ceil(amount / 5000);
    const ok = confirm(
      `${amount.toLocaleString("ru-RU")} so'm uchun ${creditsToAdd} ta humanize krediti qo'shilsinmi?\n\n` +
      `Hozirgi balans: ${currentCredits} ta\nYangi balans: ${currentCredits + creditsToAdd} ta`
    );
    if (!ok) return;

    const { error } = await (supabase.rpc as any)("grant_humanize_credits", {
      _user_id: userId,
      _credits: creditsToAdd,
    });

    if (error) {
      toast({
        title: "Xatolik",
        description: error.message || "Kredit qo'shishda xato",
        variant: "destructive",
      });
      return;
    }
    await logAdminGrant(
      userId,
      "grant_humanize_credits",
      `${creditsToAdd} ta humanize krediti (${amount.toLocaleString("ru-RU")} so'm)`,
    );
    toast({
      title: "✅ Kredit qo'shildi",
      description: `${creditsToAdd} ta humanize krediti berildi (${amount.toLocaleString("ru-RU")} so'm)`,
    });
    await loadData();
  };

  // Admin grants paid check credits based on the sum a user paid via card transfer.
  // 1 paid check = 27,000 so'm. Rounds UP, so 27,000 → 1, 30,000 → 2, 54,000 → 2.
  const grantPaidChecks = async (userId: string, currentChecks: number) => {
    const raw = prompt(
      "Foydalanuvchi qancha to'lagan? (so'mda)\n\n" +
      "1 tekshiruv krediti = 27,000 so'm (yuqoriga yaxlitlanadi)\n" +
      "Misol: 27000 → 1 ta, 54000 → 2 ta, 81000 → 3 ta",
      "27000"
    );
    if (!raw) return;
    const amount = parseInt(raw.replace(/\D/g, ""), 10);
    if (!amount || amount < 1000) {
      toast({
        title: "Noto'g'ri summa",
        description: "Kamida 1,000 so'm kiriting.",
        variant: "destructive",
      });
      return;
    }
    const checksToAdd = Math.max(1, Math.ceil(amount / 27000));
    const ok = confirm(
      `${amount.toLocaleString("ru-RU")} so'm uchun ${checksToAdd} ta tekshiruv krediti qo'shilsinmi?\n\n` +
      `Hozirgi balans: ${currentChecks} ta\nYangi balans: ${currentChecks + checksToAdd} ta`
    );
    if (!ok) return;

    const { error } = await (supabase.rpc as any)("grant_paid_checks", {
      _user_id: userId,
      _checks: checksToAdd,
    });

    if (error) {
      toast({
        title: "Xatolik",
        description: error.message || "Kredit qo'shishda xato",
        variant: "destructive",
      });
      return;
    }
    await logAdminGrant(
      userId,
      "grant_paid_checks",
      `${checksToAdd} ta tekshiruv krediti (${amount.toLocaleString("ru-RU")} so'm)`,
    );
    toast({
      title: "✅ Kredit qo'shildi",
      description: `${checksToAdd} ta tekshiruv krediti berildi (${amount.toLocaleString("ru-RU")} so'm)`,
    });
    await loadData();
  };

  // Admin removes paid check credits from a user (e.g. correction or transfer).
  const removePaidChecks = async (userId: string, currentChecks: number) => {
    if (currentChecks <= 0) {
      toast({ title: "Foydalanuvchida kredit yo'q", variant: "destructive" });
      return;
    }
    const raw = prompt(
      `Nechta tekshiruv krediti ayirilsin?\n\nHozirgi balans: ${currentChecks} ta`,
      "1"
    );
    if (!raw) return;
    const count = parseInt(raw.replace(/\D/g, ""), 10);
    if (!count || count < 1) {
      toast({ title: "Noto'g'ri qiymat", variant: "destructive" });
      return;
    }
    const toRemove = Math.min(count, currentChecks);
    if (!confirm(`${toRemove} ta kredit ayirilsinmi?\nYangi balans: ${currentChecks - toRemove} ta`)) return;
    const { error } = await (supabase.rpc as any)("grant_paid_checks", {
      _user_id: userId,
      _checks: -toRemove,
    });
    if (error) {
      toast({ title: "Xatolik", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: `✅ ${toRemove} ta kredit ayirildi` });
    await loadData();
  };

  // Admin transfers paid checks from one user to another (by target phone).
  const transferPaidChecks = async (
    fromUserId: string,
    fromPhone: string | null,
    currentChecks: number,
  ) => {
    if (currentChecks <= 0) {
      toast({ title: "Foydalanuvchida ko'chiriladigan kredit yo'q", variant: "destructive" });
      return;
    }
    const phoneRaw = prompt(
      `Qaysi raqamga ko'chirilsin?\n(998 bilan boshlanadigan to'liq raqam)\n\nManba: ${fromPhone || "-"} (${currentChecks} ta)`,
      "998"
    );
    if (!phoneRaw) return;
    const targetPhone = phoneRaw.replace(/\D/g, "");
    if (targetPhone.length < 9) {
      toast({ title: "Noto'g'ri raqam", variant: "destructive" });
      return;
    }
    const target = users.find((u) => (u.phone || "").replace(/\D/g, "").endsWith(targetPhone.slice(-9)));
    if (!target) {
      toast({ title: "Bunday foydalanuvchi topilmadi", variant: "destructive" });
      return;
    }
    if (target.user_id === fromUserId) {
      toast({ title: "Bir xil foydalanuvchi", variant: "destructive" });
      return;
    }
    const countRaw = prompt(
      `Nechta kredit ko'chirilsin?\n\n${fromPhone} → ${target.phone}\nMavjud: ${currentChecks} ta`,
      String(currentChecks)
    );
    if (!countRaw) return;
    const count = parseInt(countRaw.replace(/\D/g, ""), 10);
    if (!count || count < 1 || count > currentChecks) {
      toast({ title: "Noto'g'ri qiymat", variant: "destructive" });
      return;
    }
    if (!confirm(`${count} ta kredit ${target.phone} raqamiga ko'chirilsinmi?`)) return;

    const { error: subErr } = await (supabase.rpc as any)("grant_paid_checks", {
      _user_id: fromUserId,
      _checks: -count,
    });
    if (subErr) {
      toast({ title: "Ayirishda xato", description: subErr.message, variant: "destructive" });
      return;
    }
    const { error: addErr } = await (supabase.rpc as any)("grant_paid_checks", {
      _user_id: target.user_id,
      _checks: count,
    });
    if (addErr) {
      // Rollback: kreditni qaytaramiz
      await (supabase.rpc as any)("grant_paid_checks", { _user_id: fromUserId, _checks: count });
      toast({ title: "Qo'shishda xato", description: addErr.message, variant: "destructive" });
      return;
    }
    toast({ title: `✅ ${count} ta kredit ${target.phone} raqamiga ko'chirildi` });
    await loadData();
  };

  const loadReceiptImage = async (attemptId: string, imagePath: string) => {
    if (receiptImageUrls[attemptId]) return;
    const { data, error } = await supabase.storage
      .from("receipts")
      .createSignedUrl(imagePath, 60 * 60);
    if (!error && data?.signedUrl) {
      setReceiptImageUrls((prev) => ({ ...prev, [attemptId]: data.signedUrl }));
    }
  };

  const approveReceipt = async (attemptId: string) => {
    const note = prompt("Izoh (ixtiyoriy):") ?? "";
    const { error } = await supabase.rpc("approve_pending_receipt", {
      _attempt_id: attemptId,
      _admin_note: note || undefined,
    });
    if (error) {
      toast({
        title: "Xatolik",
        description: error.message || "Tasdiqlab bo'lmadi",
        variant: "destructive",
      });
      return;
    }
    toast({ title: "✅ Chek tasdiqlandi va obuna/kredit faollashtirildi" });
    await loadData();
  };

  const rejectReceipt = async (attemptId: string) => {
    const note = prompt("Rad etish sababi (ixtiyoriy):") ?? "";
    const { error } = await supabase.rpc("reject_pending_receipt", {
      _attempt_id: attemptId,
      _admin_note: note || undefined,
    });
    if (error) {
      toast({
        title: "Xatolik",
        description: error.message || "Rad etib bo'lmadi",
        variant: "destructive",
      });
      return;
    }
    toast({ title: "Chek rad etildi" });
    await loadData();
  };

  const revokeSubscription = async (userId: string, kind: "plagiat" | "humanize") => {
    const rpc = kind === "humanize" ? "revoke_humanize_subscription" : "revoke_subscription";
    const { error } = await supabase.rpc(rpc, { _user_id: userId });
    if (error) {
      toast({
        title: "Xatolik",
        description: error.message || "Obunani bekor qilib bo'lmadi",
        variant: "destructive",
      });
      return;
    }
    await logAdminGrant(
      userId,
      kind === "humanize" ? "revoke_humanize" : "revoke_plagiat",
      `Obuna bekor qilindi (${kind === "humanize" ? "Humanizer" : "Plagiat"})`,
    );
    toast({ title: `Obuna bekor qilindi (${kind === "humanize" ? "Humanizer" : "Plagiat"})` });
    await loadData();
  };

  const filteredReceipts = useMemo(() => {
    if (receiptStatusFilter === "all") return receiptAttempts;
    return receiptAttempts.filter((r) => r.status === receiptStatusFilter);
  }, [receiptAttempts, receiptStatusFilter]);

  const pendingReceiptsCount = useMemo(
    () => receiptAttempts.filter((r) => r.status === "pending_admin").length,
    [receiptAttempts],
  );

  // To'lov tarixi — admin kreditlari + Payme to'lovlari + karta cheklari
  // birlashtirilgan, telefon raqami bo'yicha qidiriladigan ro'yxat.
  const ACTION_LABELS: Record<string, string> = {
    grant_teacher: "Admin berdi: Ustoz oylik",
    grant_yearly: "Admin berdi: Ustoz PRO yillik",
    grant_humanize_sub: "Admin berdi: Humanizer obuna",
    grant_humanize_credits: "Admin berdi: Humanize kredit",
    grant_paid_checks: "Admin berdi: Tekshiruv krediti",
    revoke_plagiat: "Admin bekor qildi: Plagiat obuna",
    revoke_humanize: "Admin bekor qildi: Humanizer obuna",
  };
  const historyRows = useMemo(() => {
    const phoneOf = new Map(users.map((u) => [u.user_id, u.phone || u.user_id]));
    type Row = {
      key: string;
      kind: "grant" | "payme" | "receipt";
      userId: string;
      phone: string;
      label: string;
      detail: string;
      createdAt: string;
    };
    const rows: Row[] = [];

    for (const g of adminGrants) {
      rows.push({
        key: `g-${g.id}`,
        kind: "grant",
        userId: g.target_user_id,
        phone: phoneOf.get(g.target_user_id) || g.target_user_id,
        label: ACTION_LABELS[g.action] || g.action,
        detail: g.detail || "—",
        createdAt: g.created_at,
      });
    }
    // Payme: state 2 = muvaffaqiyatli bajarilgan to'lov
    for (const p of paymePayments) {
      if (p.state !== 2) continue;
      rows.push({
        key: `p-${p.id}`,
        kind: "payme",
        userId: p.user_id,
        phone: phoneOf.get(p.user_id) || p.user_id,
        label: "Payme to'lov",
        detail: `${Math.round(p.amount / 100).toLocaleString("ru-RU")} so'm`,
        createdAt: p.created_at,
      });
    }
    // Karta cheklari: tasdiqlangan
    for (const r of receiptAttempts) {
      if (r.status !== "approved") continue;
      rows.push({
        key: `r-${r.id}`,
        kind: "receipt",
        userId: r.user_id,
        phone: r.user_phone || phoneOf.get(r.user_id) || r.user_id,
        label: "Karta orqali to'lov",
        detail: `${Number(r.expected_amount).toLocaleString("ru-RU")} so'm (${PLAN_LABELS[r.plan] || r.plan})`,
        createdAt: r.created_at,
      });
    }

    rows.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const q = historySearch.trim().toLowerCase();
    return q
      ? rows.filter((r) => r.phone.toLowerCase().includes(q) || r.userId.toLowerCase().includes(q))
      : rows;
  }, [adminGrants, paymePayments, receiptAttempts, users, historySearch]);

  // ── Next-level dashboard metrics ──────────────────────────────
  const dashboard = useMemo(() => {
    const now = Date.now();
    const dayMs = 86400000;
    const isActive = (e: string | null) => !!e && new Date(e).getTime() > now;

    // Revenue manbalari
    const checkRevenue = checks.reduce((s, c) => s + (c.price || 0), 0);
    const paymeRevenue = paymePayments
      .filter((p) => p.state === 2)
      .reduce((s, p) => s + Math.round(p.amount / 100), 0);
    const cardRevenue = receiptAttempts
      .filter((r) => r.status === "approved")
      .reduce((s, r) => s + Number(r.expected_amount || 0), 0);
    const adminGrantCount = adminGrants.filter((g) => g.action.startsWith("grant_")).length;

    // 14 kunlik faollik
    const days: Array<{ label: string; checks: number; revenue: number }> = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now - i * dayMs);
      d.setHours(0, 0, 0, 0);
      const start = d.getTime();
      const end = start + dayMs;
      const dayChecks = checks.filter((c) => {
        const t = new Date(c.created_at).getTime();
        return t >= start && t < end;
      });
      days.push({
        label: `${d.getDate()}/${d.getMonth() + 1}`,
        checks: dayChecks.length,
        revenue: dayChecks.reduce((s, c) => s + (c.price || 0), 0),
      });
    }
    const maxDayChecks = Math.max(1, ...days.map((d) => d.checks));

    // O'rtacha originallik / AI
    const withOrig = checks.filter((c) => c.originality_percent != null);
    const avgOrig = withOrig.length
      ? Math.round(withOrig.reduce((s, c) => s + (c.originality_percent || 0), 0) / withOrig.length)
      : 0;
    const withAi = checks.filter((c) => c.ai_percent != null);
    const avgAi = withAi.length
      ? Math.round(withAi.reduce((s, c) => s + (c.ai_percent || 0), 0) / withAi.length)
      : 0;

    // Faol obunalar
    const activeYearly = users.filter((u) => u.subscription_tier === "yearly" && isActive(u.subscription_expires_at)).length;
    const activeTeacher = users.filter((u) => u.subscription_tier === "teacher" && isActive(u.subscription_expires_at)).length;
    const activeHumanizer = users.filter((u) => isActive(u.humanize_subscription_expires_at)).length;
    const totalActiveSubs = activeYearly + activeTeacher + activeHumanizer;

    // Bugun vs kecha
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayChecksCount = checks.filter((c) => new Date(c.created_at) >= todayStart).length;
    const ydayChecksCount = checks.filter((c) => {
      const t = new Date(c.created_at).getTime();
      return t >= todayStart.getTime() - dayMs && t < todayStart.getTime();
    }).length;
    const todayRevenue = checks
      .filter((c) => new Date(c.created_at) >= todayStart)
      .reduce((s, c) => s + (c.price || 0), 0);

    // Kreditlar balansi
    const totalPaidChecks = users.reduce((s, u) => s + (u.paid_checks || 0), 0);
    const totalHumanizeCredits = users.reduce((s, u) => s + (u.humanize_credits || 0), 0);

    // So'nggi 7 kun yangi foydalanuvchilar
    const newUsers7d = users.filter((u) => new Date(u.created_at).getTime() > now - 7 * dayMs).length;

    return {
      checkRevenue, paymeRevenue, cardRevenue, adminGrantCount,
      days, maxDayChecks, avgOrig, avgAi,
      activeYearly, activeTeacher, activeHumanizer, totalActiveSubs,
      todayChecksCount, ydayChecksCount, todayRevenue,
      totalPaidChecks, totalHumanizeCredits, newUsers7d,
    };
  }, [checks, users, receiptAttempts, paymePayments, adminGrants]);

  // So'nggi faollik tasmasi (oxirgi 12 ta hodisa)
  const recentActivity = useMemo(() => {
    const phoneOf = new Map(users.map((u) => [u.user_id, u.phone || u.user_id]));
    type Ev = { key: string; icon: string; text: string; sub: string; at: string };
    const evs: Ev[] = [];
    for (const c of checks.slice(0, 30)) {
      evs.push({
        key: `c-${c.id}`,
        icon: "🔍",
        text: `Tekshiruv — ${c.originality_percent ?? "—"}% originallik`,
        sub: phoneOf.get(c.user_id) || "—",
        at: c.created_at,
      });
    }
    for (const h of historyRows.slice(0, 30)) {
      evs.push({
        key: h.key,
        icon: h.kind === "grant" ? "🎁" : "💳",
        text: `${h.label} — ${h.detail}`,
        sub: h.phone,
        at: h.createdAt,
      });
    }
    evs.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
    return evs.slice(0, 12);
  }, [checks, historyRows, users]);

  const filteredUsers = useMemo(() => {
    const now = Date.now();
    const isActive = (expires: string | null) => !!expires && new Date(expires).getTime() > now;
    return users.filter((u) => {
      if (userSearch.trim()) {
        const q = userSearch.trim().toLowerCase();
        const matches = (u.phone || "").toLowerCase().includes(q) || u.user_id.toLowerCase().includes(q);
        if (!matches) return false;
      }
      switch (userTierFilter) {
        case "all":
          return true;
        case "active":
          return isActive(u.subscription_expires_at) || isActive(u.humanize_subscription_expires_at);
        case "yearly":
          return u.subscription_tier === "yearly" && isActive(u.subscription_expires_at);
        case "teacher":
          return u.subscription_tier === "teacher" && isActive(u.subscription_expires_at);
        case "humanizer":
          return !!u.humanize_subscription_tier && isActive(u.humanize_subscription_expires_at);
        case "none":
          return !isActive(u.subscription_expires_at) && !isActive(u.humanize_subscription_expires_at);
      }
    });
  }, [users, userSearch, userTierFilter]);

  if (authLoading || adminLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/" replace />;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 py-8">
        <div className="container max-w-6xl">
          <div className="mb-8 flex items-center gap-3">
            <ShieldCheck className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-2xl font-bold">Admin panel</h1>
              <p className="text-sm text-muted-foreground">Tizimni boshqarish va statistikalar</p>
            </div>
          </div>

          {/* Tabs */}
          <div className="mb-6 flex gap-2 border-b border-border overflow-x-auto">
            {[
              { id: "stats", label: "Statistika", icon: DollarSign, badge: 0 },
              { id: "checks", label: "Tekshiruvlar", icon: FileCheck, badge: 0 },
              { id: "users", label: "Foydalanuvchilar", icon: Users, badge: 0 },
              { id: "receipts", label: "Cheklar", icon: ReceiptText, badge: pendingReceiptsCount },
              { id: "history", label: "To'lov tarixi", icon: DollarSign, badge: 0 },
              { id: "bonuses", label: "Bonuslar", icon: DollarSign, badge: 0 },
              { id: "pro", label: "Pro buyurtmalar", icon: ShieldCheck, badge: proOrders.filter((o) => o.status === "paid_waiting").length },
              { id: "universities", label: "Universitetlar", icon: Building2, badge: 0 },
              { id: "sms", label: "SMS loglar", icon: MessageSquare, badge: 0 },
              { id: "settings", label: "Sozlamalar", icon: Settings, badge: 0 },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id as typeof tab)}
                className={`flex items-center gap-2 px-4 py-2 border-b-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  tab === t.id
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                <t.icon className="h-4 w-4" />
                {t.label}
                {t.badge > 0 && (
                  <span className="ml-1 inline-flex items-center justify-center rounded-full bg-destructive px-1.5 py-0.5 text-xs font-bold text-destructive-foreground">
                    {t.badge}
                  </span>
                )}
              </button>
            ))}
          </div>

          {tab === "stats" && (
            <div className="space-y-5">
              {/* Diqqat talab qiladigan ishlar */}
              {pendingReceiptsCount > 0 && (
                <button
                  onClick={() => setTab("receipts")}
                  className="flex w-full items-center gap-3 rounded-xl border-2 border-amber-400 bg-amber-50 p-3 text-left dark:bg-amber-500/10"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/20 text-lg">⚠️</span>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                      {pendingReceiptsCount} ta chek qo'lda tekshirishni kutmoqda
                    </p>
                    <p className="text-xs text-amber-800/70 dark:text-amber-300/70">Bosing → Cheklar bo'limi</p>
                  </div>
                </button>
              )}

              {/* ══ MOLIYA — shu kunga qadar (server tomonda aniq hisob) ══ */}
              {finance ? (() => {
                const grandTotal = finance.payme_total + finance.receipts_total + finance.org_total;
                const monthTotal = finance.payme_month + finance.receipts_month + finance.org_month;
                const todayTotal = finance.payme_today + finance.receipts_today;
                const fmt = (n: number) => n.toLocaleString("ru-RU");
                return (
                  <div className="space-y-4">
                    {/* Katta hero — jami daromad */}
                    <div className="overflow-hidden rounded-2xl border-2 border-emerald-500/30 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-500/10 dark:to-teal-500/10">
                      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                        <div>
                          <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                            <Wallet className="h-4 w-4" />
                            Jami daromad — shu kunga qadar
                          </div>
                          <p className="text-3xl font-bold tabular-nums text-emerald-800 dark:text-emerald-200 sm:text-4xl">
                            {fmt(grandTotal)} <span className="text-lg font-semibold">so'm</span>
                          </p>
                          <p className="mt-1 text-xs text-emerald-800/70 dark:text-emerald-300/70">
                            Bugun: <strong>{fmt(todayTotal)}</strong> so'm · Shu oy: <strong>{fmt(monthTotal)}</strong> so'm
                          </p>
                        </div>
                        <div className="grid grid-cols-3 gap-2 sm:gap-3">
                          {[
                            { label: "Payme", value: finance.payme_total, count: finance.payme_count, cls: "text-sky-700 dark:text-sky-300" },
                            { label: "Karta cheklari", value: finance.receipts_total, count: finance.receipts_count, cls: "text-purple-700 dark:text-purple-300" },
                            { label: "Universitetlar", value: finance.org_total, count: finance.org_count, cls: "text-indigo-700 dark:text-indigo-300" },
                          ].map((s) => (
                            <div key={s.label} className="rounded-xl bg-background/70 px-3 py-2.5 text-center dark:bg-background/30">
                              <p className={`text-sm font-bold tabular-nums ${s.cls}`}>{fmt(s.value)}</p>
                              <p className="text-[10px] text-muted-foreground">{s.label} · {s.count} ta</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* 12 oylik daromad grafigi */}
                    <div className="rounded-xl border border-border bg-card p-5">
                      <div className="mb-4 flex items-center gap-2">
                        <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        <h3 className="text-sm font-semibold">Oylik daromad — oxirgi 12 oy</h3>
                      </div>
                      <div className="h-56 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={finance.monthly} margin={{ top: 4, right: 4, left: 8, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.35} />
                            <XAxis dataKey="month" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                            <YAxis
                              tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={52}
                              tickFormatter={(v: number) => (v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}M` : v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
                            />
                            <RechartsTooltip
                              contentStyle={{ borderRadius: 12, border: "1px solid hsl(var(--border))", background: "hsl(var(--card))", fontSize: 12 }}
                              formatter={(v: number, name: string) => [`${fmt(v)} so'm`,
                                name === "payme" ? "Payme" : name === "receipts" ? "Karta cheklari" : "Universitetlar"]}
                            />
                            <Legend
                              formatter={(name: string) =>
                                name === "payme" ? "Payme" : name === "receipts" ? "Karta cheklari" : "Universitetlar"}
                              wrapperStyle={{ fontSize: 11 }}
                            />
                            <Bar dataKey="payme" stackId="rev" fill="#0ea5e9" maxBarSize={28} />
                            <Bar dataKey="receipts" stackId="rev" fill="#a855f7" maxBarSize={28} />
                            <Bar dataKey="orgs" stackId="rev" fill="#4f46e5" radius={[4, 4, 0, 0]} maxBarSize={28} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Aniq platforma ko'rsatkichlari (limitsiz hisob) */}
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {[
                        { label: "Jami foydalanuvchi", value: fmt(finance.users_total), hint: `Shu oy: +${fmt(finance.users_month)}` },
                        { label: "Jami tekshiruv", value: fmt(finance.checks_total), hint: `Shu oy: ${fmt(finance.checks_month)}` },
                        { label: "Bugun tekshiruv", value: fmt(finance.checks_today), hint: "real vaqtda" },
                        { label: "O'rtacha chek (Payme)", value: finance.payme_count > 0 ? fmt(Math.round(finance.payme_total / finance.payme_count)) : "—", hint: "so'm / to'lov" },
                      ].map((k) => (
                        <div key={k.label} className="rounded-xl border border-border bg-card p-3.5">
                          <p className="text-lg font-bold tabular-nums">{k.value}</p>
                          <p className="text-[11px] text-muted-foreground">{k.label}</p>
                          <p className="text-[10px] text-muted-foreground/70">{k.hint}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })() : (
                <div className="rounded-xl border border-dashed border-border bg-muted/30 p-4 text-center text-xs text-muted-foreground">
                  Moliya paneli yuklanmoqda… Agar ko'rinmasa — admin_finance_stats migratsiyasini bazaga qo'llang.
                </div>
              )}

              {/* ══ 📅 KALENDAR — kunlik ko'rish ══ */}
              <div className="rounded-xl border border-border bg-card p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold">📅 Kunlik ko'rish — kalendardan kun tanlang</h3>
                  <input
                    type="date"
                    value={selectedDay}
                    max={new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Tashkent" })).toISOString().slice(0, 10)}
                    onChange={(e) => setSelectedDay(e.target.value)}
                    className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
                  />
                </div>
                {dayLoading ? (
                  <div className="flex items-center justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>
                ) : dayStats ? (() => {
                  const fmt = (n: number) => n.toLocaleString("ru-RU");
                  const dayTotal = dayStats.payme_sum + dayStats.receipts_sum;
                  const maxHour = Math.max(1, ...dayStats.hourly.map((h) => h.checks));
                  const hourMap = new Map(dayStats.hourly.map((h) => [h.hour, h.checks]));
                  const DOC_L: Record<string, string> = { course: "Kurs ishi", diploma_graduate: "BMI", diploma_master: "Magistrlik", essay: "Esse", article: "Maqola", thesis: "Tezis", slides: "Taqdimot", other: "Boshqa" };
                  return (
                    <>
                      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
                        {[
                          { label: "Tekshiruvlar", value: fmt(dayStats.checks_count), cls: "text-primary" },
                          { label: "Tushum (jami)", value: `${fmt(dayTotal)} so'm`, cls: "text-emerald-600 dark:text-emerald-400" },
                          { label: "Payme", value: `${fmt(dayStats.payme_sum)} (${dayStats.payme_count} ta)`, cls: "text-sky-600 dark:text-sky-400" },
                          { label: "Cheklar", value: `${fmt(dayStats.receipts_sum)} (${dayStats.receipts_count} ta)`, cls: "text-purple-600 dark:text-purple-400" },
                          { label: "Yangi foydalanuvchi", value: fmt(dayStats.new_users), cls: "text-indigo-600 dark:text-indigo-400" },
                        ].map((k) => (
                          <div key={k.label} className="rounded-lg bg-muted/40 p-3">
                            <p className={`text-sm font-bold tabular-nums ${k.cls}`}>{k.value}</p>
                            <p className="text-[10px] text-muted-foreground">{k.label}</p>
                          </div>
                        ))}
                      </div>
                      {/* Soatlik taqsimot */}
                      {dayStats.checks_count > 0 && (
                        <div className="mb-3">
                          <p className="mb-2 text-[11px] font-medium text-muted-foreground">Soatlar bo'yicha tekshiruvlar (Toshkent vaqti)</p>
                          <div className="flex items-end gap-0.5" style={{ height: 56 }}>
                            {Array.from({ length: 24 }, (_, h) => {
                              const c = hourMap.get(h) || 0;
                              return (
                                <div key={h} className="flex flex-1 flex-col items-center gap-0.5" title={`${h}:00 — ${c} ta`}>
                                  <div className={`w-full rounded-t ${c > 0 ? "bg-primary/70" : "bg-muted"}`}
                                    style={{ height: `${Math.max(2, (c / maxHour) * 44)}px` }} />
                                  {h % 4 === 0 && <span className="text-[8px] text-muted-foreground">{h}</span>}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                      {/* Kun bo'yicha hujjat turlari */}
                      {dayStats.doc_types.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {dayStats.doc_types.map((t) => (
                            <span key={t.type} className="rounded-full bg-muted px-2.5 py-1 text-[11px]">
                              {DOC_L[t.type] || t.type}: <strong>{t.count}</strong>
                            </span>
                          ))}
                          {dayStats.avg_orig > 0 && (
                            <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] text-emerald-700 dark:text-emerald-300">
                              O'rt. originallik: <strong>{dayStats.avg_orig}%</strong>
                            </span>
                          )}
                          {dayStats.avg_ai > 0 && (
                            <span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-[11px] text-amber-700 dark:text-amber-300">
                              O'rt. AI: <strong>{dayStats.avg_ai}%</strong>
                            </span>
                          )}
                        </div>
                      )}
                      {dayStats.checks_count === 0 && dayTotal === 0 && (
                        <p className="py-2 text-center text-xs text-muted-foreground">Bu kunda faoliyat bo'lmagan</p>
                      )}
                    </>
                  );
                })() : (
                  <p className="py-4 text-center text-xs text-muted-foreground">
                    Kun statistikasi yuklanmadi — admin_day_stats migratsiyasini bazaga qo'llang.
                  </p>
                )}
              </div>

              {/* ══ KUNMA-KUN JADVAL (30 kun) ══ */}
              {daily && (
                <div className="rounded-xl border border-border bg-card p-5">
                  <h3 className="mb-4 text-sm font-semibold">Kunma-kun — oxirgi 30 kun</h3>
                  <div className="max-h-80 overflow-y-auto overflow-x-auto">
                    <table className="w-full min-w-[520px] text-sm">
                      <thead className="sticky top-0 bg-card">
                        <tr className="border-b border-border text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                          <th className="pb-2 pr-3 font-medium">Sana</th>
                          <th className="pb-2 pr-3 text-right font-medium">Tekshiruv</th>
                          <th className="pb-2 pr-3 text-right font-medium">Yangi user</th>
                          <th className="pb-2 pr-3 text-right font-medium">Payme</th>
                          <th className="pb-2 pr-3 text-right font-medium">Cheklar</th>
                          <th className="pb-2 text-right font-medium">Jami tushum</th>
                        </tr>
                      </thead>
                      <tbody>
                        {daily.series.map((d) => (
                          <tr
                            key={d.date}
                            onClick={() => setSelectedDay(d.date)}
                            className={`cursor-pointer border-b border-border/50 last:border-0 hover:bg-muted/40 ${d.date === selectedDay ? "bg-primary/5" : ""}`}
                            title="Bosing — yuqorida kunlik tafsilot ochiladi"
                          >
                            <td className="py-2 pr-3 font-medium">{d.label}</td>
                            <td className="py-2 pr-3 text-right tabular-nums">{d.checks || "—"}</td>
                            <td className="py-2 pr-3 text-right tabular-nums text-muted-foreground">{d.new_users || "—"}</td>
                            <td className="py-2 pr-3 text-right tabular-nums text-sky-600 dark:text-sky-400">{d.payme ? d.payme.toLocaleString("ru-RU") : "—"}</td>
                            <td className="py-2 pr-3 text-right tabular-nums text-purple-600 dark:text-purple-400">{d.receipts ? d.receipts.toLocaleString("ru-RU") : "—"}</td>
                            <td className="py-2 text-right font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">{d.total ? d.total.toLocaleString("ru-RU") : "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="border-t-2 border-border font-semibold">
                          <td className="py-2 pr-3">Jami (30 kun)</td>
                          <td className="py-2 pr-3 text-right tabular-nums">{daily.series.reduce((s, d) => s + d.checks, 0)}</td>
                          <td className="py-2 pr-3 text-right tabular-nums">{daily.series.reduce((s, d) => s + d.new_users, 0)}</td>
                          <td className="py-2 pr-3 text-right tabular-nums text-sky-600 dark:text-sky-400">{daily.series.reduce((s, d) => s + d.payme, 0).toLocaleString("ru-RU")}</td>
                          <td className="py-2 pr-3 text-right tabular-nums text-purple-600 dark:text-purple-400">{daily.series.reduce((s, d) => s + d.receipts, 0).toLocaleString("ru-RU")}</td>
                          <td className="py-2 text-right tabular-nums text-emerald-600 dark:text-emerald-400">{daily.series.reduce((s, d) => s + d.total, 0).toLocaleString("ru-RU")}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                  <p className="mt-2 text-[11px] text-muted-foreground">Qatorni bossangiz — yuqoridagi kalendar o'sha kunga o'tadi.</p>
                </div>
              )}

              {/* ══ BOYITILGAN KO'RSATKICHLAR ══ */}
              {daily && (
                <div className="grid gap-4 lg:grid-cols-2">
                  {/* Hujjat turlari (jami) */}
                  <div className="rounded-xl border border-border bg-card p-5">
                    <h3 className="mb-3 text-sm font-semibold">Hujjat turlari — jami tekshiruvlar</h3>
                    {daily.doc_types.length === 0 ? (
                      <p className="py-6 text-center text-xs text-muted-foreground">Ma'lumot yo'q</p>
                    ) : (() => {
                      const DOC_L: Record<string, string> = { course: "Kurs ishi", diploma_graduate: "BMI", diploma_master: "Magistrlik", essay: "Esse", article: "Maqola", thesis: "Tezis", slides: "Taqdimot", other: "Boshqa" };
                      const maxT = Math.max(1, ...daily.doc_types.map((t) => t.count));
                      return (
                        <div className="space-y-2">
                          {daily.doc_types.map((t) => (
                            <div key={t.type}>
                              <div className="mb-0.5 flex justify-between text-xs">
                                <span>{DOC_L[t.type] || t.type}</span>
                                <span className="font-semibold tabular-nums">{t.count.toLocaleString("ru-RU")}</span>
                              </div>
                              <div className="h-2 overflow-hidden rounded-full bg-muted">
                                <div className="h-full bg-indigo-500" style={{ width: `${(t.count / maxT) * 100}%` }} />
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Biznes ko'rsatkichlari */}
                  <div className="rounded-xl border border-border bg-card p-5">
                    <h3 className="mb-3 text-sm font-semibold">Biznes ko'rsatkichlari</h3>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-lg bg-muted/40 p-3">
                        <p className="text-lg font-bold tabular-nums">{daily.paying_users.toLocaleString("ru-RU")}</p>
                        <p className="text-[11px] text-muted-foreground">To'lov qilgan foydalanuvchi</p>
                        {finance && finance.users_total > 0 && (
                          <p className="text-[10px] text-muted-foreground/70">
                            Konversiya: {((daily.paying_users / finance.users_total) * 100).toFixed(1)}%
                          </p>
                        )}
                      </div>
                      <div className="rounded-lg bg-muted/40 p-3">
                        <p className="text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                          {daily.best_day ? daily.best_day.revenue.toLocaleString("ru-RU") : "—"}
                        </p>
                        <p className="text-[11px] text-muted-foreground">Eng yaxshi kun (tushum)</p>
                        {daily.best_day && <p className="text-[10px] text-muted-foreground/70">{daily.best_day.date}</p>}
                      </div>
                      <div className="rounded-lg bg-muted/40 p-3">
                        <p className="text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">{daily.avg_orig}%</p>
                        <p className="text-[11px] text-muted-foreground">O'rtacha originallik (aniq, jami)</p>
                      </div>
                      <div className="rounded-lg bg-muted/40 p-3">
                        <p className="text-lg font-bold tabular-nums text-amber-600 dark:text-amber-400">{daily.avg_ai}%</p>
                        <p className="text-[11px] text-muted-foreground">O'rtacha AI (aniq, jami)</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Davr tanlash */}
              <div className="flex flex-wrap gap-2">
                {([
                  { id: "day", label: "Kunlik" },
                  { id: "week", label: "Haftalik" },
                  { id: "month", label: "Oylik" },
                  { id: "all", label: "Jami" },
                ] as const).map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setStatsPeriod(p.id)}
                    className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                      statsPeriod === p.id
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground hover:bg-muted/70"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {/* Asosiy KPI */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  label={`Daromad (${periodLabel})`}
                  value={`${periodStats.revenue.toLocaleString()} so'm`}
                  icon={DollarSign}
                  accent="green"
                  hint={`Jami: ${stats.totalRevenue.toLocaleString()} so'm`}
                />
                <StatCard
                  label={`Tekshiruvlar (${periodLabel})`}
                  value={periodStats.checksCount}
                  icon={FileCheck}
                  accent="blue"
                  trend={{
                    dir: dashboard.todayChecksCount > dashboard.ydayChecksCount ? "up"
                      : dashboard.todayChecksCount < dashboard.ydayChecksCount ? "down" : "flat",
                    text: `Bugun ${dashboard.todayChecksCount}, kecha ${dashboard.ydayChecksCount}`,
                  }}
                />
                <StatCard
                  label="Foydalanuvchilar"
                  value={stats.totalUsers}
                  icon={Users}
                  accent="purple"
                  hint={`So'nggi 7 kun: +${dashboard.newUsers7d}`}
                />
                <StatCard
                  label="Faol obunalar"
                  value={dashboard.totalActiveSubs}
                  icon={Crown}
                  accent="amber"
                  hint={`PRO ${dashboard.activeYearly} · Ustoz ${dashboard.activeTeacher} · Humanizer ${dashboard.activeHumanizer}`}
                />
              </div>

              {/* 14 kunlik faollik grafigi */}
              <div className="rounded-xl border border-border bg-card p-5">
                <h3 className="mb-4 text-sm font-semibold">So'nggi 14 kun — tekshiruvlar</h3>
                <div className="flex items-end gap-1.5" style={{ height: 130 }}>
                  {dashboard.days.map((d) => (
                    <div key={d.label} className="flex flex-1 flex-col items-center gap-1">
                      <span className="text-[10px] font-medium text-muted-foreground">{d.checks || ""}</span>
                      <div
                        className="w-full rounded-t bg-primary/80 transition-all hover:bg-primary"
                        style={{ height: `${Math.max(2, (d.checks / dashboard.maxDayChecks) * 95)}px` }}
                        title={`${d.label}: ${d.checks} ta tekshiruv, ${d.revenue.toLocaleString()} so'm`}
                      />
                      <span className="text-[9px] text-muted-foreground">{d.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Daromad taqsimoti + sifat ko'rsatkichlari */}
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-xl border border-border bg-card p-5">
                  <h3 className="mb-3 text-sm font-semibold">Daromad manbalari (jami)</h3>
                  <div className="space-y-3">
                    {[
                      { label: "Tekshiruvlardan", value: dashboard.checkRevenue, color: "bg-emerald-500" },
                      { label: "Payme to'lovlari", value: dashboard.paymeRevenue, color: "bg-sky-500" },
                      { label: "Karta cheklari", value: dashboard.cardRevenue, color: "bg-purple-500" },
                    ].map((r) => {
                      const max = Math.max(1, dashboard.checkRevenue, dashboard.paymeRevenue, dashboard.cardRevenue);
                      return (
                        <div key={r.label}>
                          <div className="mb-1 flex justify-between text-xs">
                            <span className="text-muted-foreground">{r.label}</span>
                            <span className="font-semibold">{r.value.toLocaleString()} so'm</span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-muted">
                            <div className={`h-full ${r.color}`} style={{ width: `${(r.value / max) * 100}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">
                    🎁 Admin bepul bergan: {dashboard.adminGrantCount} ta (daromadga kirmaydi)
                  </p>
                </div>

                <div className="rounded-xl border border-border bg-card p-5">
                  <h3 className="mb-3 text-sm font-semibold">O'rtacha sifat ko'rsatkichlari</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center">
                      <div className="relative mx-auto mb-2 flex h-20 w-20 items-center justify-center rounded-full"
                        style={{ background: `conic-gradient(rgb(16 185 129) ${dashboard.avgOrig * 3.6}deg, rgb(229 231 235) 0deg)` }}>
                        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-card text-lg font-bold">
                          {dashboard.avgOrig}%
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">O'rtacha originallik</p>
                    </div>
                    <div className="text-center">
                      <div className="relative mx-auto mb-2 flex h-20 w-20 items-center justify-center rounded-full"
                        style={{ background: `conic-gradient(rgb(244 63 94) ${dashboard.avgAi * 3.6}deg, rgb(229 231 235) 0deg)` }}>
                        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-card text-lg font-bold">
                          {dashboard.avgAi}%
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">O'rtacha AI</p>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-muted/50 p-2">
                      <p className="text-muted-foreground">Tekshiruv krediti</p>
                      <p className="font-bold">{dashboard.totalPaidChecks} ta</p>
                    </div>
                    <div className="rounded-lg bg-muted/50 p-2">
                      <p className="text-muted-foreground">Humanize krediti</p>
                      <p className="font-bold">{dashboard.totalHumanizeCredits} ta</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* So'nggi faollik tasmasi */}
              <div className="rounded-xl border border-border bg-card p-5">
                <h3 className="mb-3 text-sm font-semibold">So'nggi faollik</h3>
                {recentActivity.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Hozircha hodisa yo'q</p>
                ) : (
                  <div className="space-y-2">
                    {recentActivity.map((e) => (
                      <div key={e.key} className="flex items-center gap-3 border-b border-border/50 pb-2 last:border-0">
                        <span className="text-base">{e.icon}</span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm">{e.text}</p>
                          <p className="text-xs text-muted-foreground">{e.sub}</p>
                        </div>
                        <span className="whitespace-nowrap text-xs text-muted-foreground">
                          {new Date(e.at).toLocaleString("uz-UZ", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "checks" && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
                <Input
                  placeholder="Fayl nomi yoki telefon bo'yicha qidirish..."
                  value={checkSearch}
                  onChange={(e) => setCheckSearch(e.target.value)}
                  className="max-w-sm"
                />
                {userFilter && (
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-muted-foreground">Filter:</span>
                    <span className="font-medium">
                      {users.find((u) => u.user_id === userFilter)?.phone || userFilter.slice(0, 8)}
                    </span>
                    <Button size="sm" variant="ghost" onClick={() => setUserFilter(null)}>
                      Tozalash
                    </Button>
                  </div>
                )}
              </div>
              <div className="rounded-xl border border-border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fayl</TableHead>
                    <TableHead>Muallif</TableHead>
                    <TableHead>Telefon</TableHead>
                    <TableHead>Turi</TableHead>
                    <TableHead>Originallik</TableHead>
                    <TableHead>AI</TableHead>
                    <TableHead>Narx</TableHead>
                    <TableHead>Sana</TableHead>
                    <TableHead className="text-right">Sertifikat</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(() => {
                    const filtered = checks.filter((c) => {
                      if (userFilter && c.user_id !== userFilter) return false;
                      if (checkSearch.trim()) {
                        const q = checkSearch.toLowerCase();
                        const phone = users.find((u) => u.user_id === c.user_id)?.phone || "";
                        return c.file_name.toLowerCase().includes(q) || phone.includes(q) || (c.author_name || "").toLowerCase().includes(q);
                      }
                      return true;
                    });
                    if (filtered.length === 0) {
                      return (
                        <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground">Tekshiruvlar yo'q</TableCell></TableRow>
                      );
                    }
                    return filtered.map((c) => {
                      const phone = users.find((u) => u.user_id === c.user_id)?.phone || "—";
                      return (
                    <TableRow key={c.id}>
                      <TableCell className="max-w-[180px] truncate">{c.file_name}</TableCell>
                      <TableCell className="max-w-[140px] truncate">{c.author_name || "—"}</TableCell>
                      <TableCell className="font-mono text-xs">{phone}</TableCell>
                      <TableCell>{priceLabels[c.doc_type] || c.doc_type}</TableCell>
                      <TableCell>{c.originality_percent ?? "-"}%</TableCell>
                      <TableCell>{c.ai_percent ?? "-"}%</TableCell>
                      <TableCell>{c.price.toLocaleString()}</TableCell>
                      <TableCell>{new Date(c.created_at).toLocaleDateString("uz-UZ")}</TableCell>
                      <TableCell className="text-right">
                        {c.certificate_url ? (
                          <Button asChild size="sm" variant="outline">
                            <a href={c.certificate_url} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="h-3 w-3 mr-1" />
                              Ochish
                            </a>
                          </Button>
                        ) : (
                          <Button asChild size="sm" variant="ghost">
                            <a href={`/verify/${c.id}`} target="_blank" rel="noopener noreferrer">
                              <Eye className="h-3 w-3 mr-1" />
                              Verify
                            </a>
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                      );
                    });
                  })()}
                </TableBody>
              </Table>
              </div>
            </div>
          )}

          {tab === "users" && (
            <div className="space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <Input
                    placeholder="Telefon yoki ID bo'yicha qidirish..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    className="max-w-sm"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    title="auth.users da bor lekin profiles da yo'q yozuvlarni qayta yaratish"
                    onClick={async () => {
                      try {
                        const { data, error } = await (supabase.rpc as any)("backfill_missing_profiles");
                        if (error) throw error;
                        const created = Array.isArray(data) ? Number(data[0]?.created_count ?? 0) : Number(data?.created_count ?? 0);
                        toast({
                          title: created > 0 ? "✅ Profillar tiklandi" : "Hammasi tartibda",
                          description: created > 0
                            ? `${created} ta yo'qolgan profil yaratildi. Ro'yxat yangilanmoqda...`
                            : "Yo'qolgan profil topilmadi.",
                        });
                        await loadData();
                      } catch (e) {
                        toast({
                          title: "Backfill xatoligi",
                          description: e instanceof Error ? e.message : "Noma'lum xato",
                          variant: "destructive",
                        });
                      }
                    }}
                  >
                    🔄 Yo'qolgan profillarni tiklash
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {([
                    { id: "all", label: "Hammasi" },
                    { id: "active", label: "Faol obunalilar" },
                    { id: "yearly", label: "Yillik" },
                    { id: "teacher", label: "Oylik" },
                    { id: "humanizer", label: "Humanizer" },
                    { id: "none", label: "Obunasiz" },
                  ] as const).map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setUserTierFilter(f.id)}
                      className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                        userTierFilter === f.id
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Telefon</TableHead>
                    <TableHead>Tarif</TableHead>
                    <TableHead>Humanizer</TableHead>
                    <TableHead>Tekshiruvlar</TableHead>
                    <TableHead>Ro'yxatdan</TableHead>
                    <TableHead>Holat</TableHead>
                    <TableHead className="text-right">Amallar</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.length === 0 ? (
                    <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">Foydalanuvchilar topilmadi</TableCell></TableRow>
                  ) : filteredUsers.map((u) => (
                    <TableRow key={u.user_id}>
                      <TableCell className="font-mono text-xs">{u.phone || "—"}</TableCell>
                      <TableCell>
                        <SubscriptionBadge
                          tier={u.subscription_tier}
                          expiresAt={u.subscription_expires_at}
                          paidChecks={u.paid_checks}
                        />
                      </TableCell>
                      <TableCell>
                        <HumanizeBadge
                          tier={u.humanize_subscription_tier}
                          expiresAt={u.humanize_subscription_expires_at}
                          credits={u.humanize_credits}
                        />
                      </TableCell>
                      <TableCell>{u.checks_count}</TableCell>
                      <TableCell className="whitespace-nowrap">{new Date(u.created_at).toLocaleDateString("uz-UZ")}</TableCell>
                      <TableCell>
                        {u.banned ? (
                          <span className="text-destructive text-xs font-medium">Bloklangan</span>
                        ) : (
                          <span className="text-success text-xs font-medium">Aktiv</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex flex-wrap gap-2 justify-end">
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-blue-500/40 text-blue-600 hover:bg-blue-500/5"
                            onClick={() => window.open(`/history?user=${u.user_id}`, "_blank")}
                            title="Foydalanuvchining to'liq profili — tarixi, hisobotlari, sertifikatlari"
                          >
                            <Eye className="h-3 w-3 mr-1" />
                            Profil
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => { setUserFilter(u.user_id); setTab("checks"); }}
                            disabled={u.checks_count === 0}
                          >
                            <FileCheck className="h-3 w-3 mr-1" />
                            Tekshiruvlar
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-primary/40 text-primary hover:bg-primary/5"
                            onClick={() => grantSubscription(u.user_id, "teacher")}
                          >
                            <Sparkles className="h-3 w-3 mr-1" />
                            Ustoz (30 k)
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-amber-500/40 text-amber-600 hover:bg-amber-500/5"
                            onClick={() => grantSubscription(u.user_id, "yearly")}
                          >
                            <Crown className="h-3 w-3 mr-1" />
                            PRO (365 k)
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-purple-500/40 text-purple-600 hover:bg-purple-500/5"
                            onClick={() => grantHumanize(u.user_id)}
                          >
                            <Wand2 className="h-3 w-3 mr-1" />
                            Humanizer (30 k)
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-fuchsia-500/40 text-fuchsia-600 hover:bg-fuchsia-500/5"
                            onClick={() => grantHumanizeCredits(u.user_id, u.humanize_credits)}
                            title="Foydalanuvchi to'lagan summaga yarasha humanize kreditlari qo'shish (5,000 so'm = 1 kredit)"
                          >
                            <Wand2 className="h-3 w-3 mr-1" />
                            + Kredit
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-emerald-500/40 text-emerald-600 hover:bg-emerald-500/5"
                            onClick={() => grantPaidChecks(u.user_id, u.paid_checks)}
                            title="Foydalanuvchi to'lagan summaga yarasha tekshiruv kreditlari qo'shish (27,000 so'm = 1 kredit)"
                          >
                            <Sparkles className="h-3 w-3 mr-1" />
                            + Tekshiruv
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-rose-500/40 text-rose-600 hover:bg-rose-500/5"
                            onClick={() => removePaidChecks(u.user_id, u.paid_checks)}
                            title="Tekshiruv kreditlarini ayirish"
                          >
                            − Tekshiruv
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-sky-500/40 text-sky-600 hover:bg-sky-500/5"
                            onClick={() => transferPaidChecks(u.user_id, u.phone, u.paid_checks)}
                            title="Tekshiruv kreditlarini boshqa foydalanuvchiga ko'chirish"
                          >
                            ⇄ Ko'chirish
                          </Button>
                          {u.subscription_tier && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-orange-400/40 text-orange-600"
                              onClick={() => {
                                if (confirm(`${u.phone || u.user_id.slice(0, 8)} foydalanuvchining plagiat obunasi bekor qilinsinmi?`)) {
                                  revokeSubscription(u.user_id, "plagiat");
                                }
                              }}
                            >
                              <X className="h-3 w-3 mr-1" />
                              Plagiat obuna
                            </Button>
                          )}
                          {u.humanize_subscription_tier && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-orange-400/40 text-orange-600"
                              onClick={() => {
                                if (confirm(`${u.phone || u.user_id.slice(0, 8)} foydalanuvchining humanizer obunasi bekor qilinsinmi?`)) {
                                  revokeSubscription(u.user_id, "humanize");
                                }
                              }}
                            >
                              <X className="h-3 w-3 mr-1" />
                              Humanizer obuna
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant={u.banned ? "outline" : "destructive"}
                            onClick={() => toggleBan(u.user_id, u.banned)}
                          >
                            <Ban className="h-3 w-3 mr-1" />
                            {u.banned ? "Blokdan chiqarish" : "Bloklash"}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-red-600/60 text-red-700 hover:bg-red-600 hover:text-white dark:text-red-400"
                            onClick={() => deleteUserCompletely(u.user_id, u.phone)}
                            title="Foydalanuvchini va uning barcha ma'lumotlarini butunlay o'chirish"
                          >
                            <Trash2 className="h-3 w-3 mr-1" />
                            O'chirish
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              </div>
            </div>
          )}

          {tab === "receipts" && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1">
                {([
                  { id: "pending_admin", label: `Kutilmoqda (${pendingReceiptsCount})` },
                  { id: "rejected", label: "Rad etilgan" },
                  { id: "approved", label: "Tasdiqlangan" },
                  { id: "all", label: "Hammasi" },
                ] as const).map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setReceiptStatusFilter(f.id)}
                    className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                      receiptStatusFilter === f.id
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="grid gap-4">
                {filteredReceipts.length === 0 ? (
                  <div className="rounded-xl border border-border p-8 text-center text-muted-foreground">
                    Bu yerda hech narsa yo'q
                  </div>
                ) : filteredReceipts.map((r) => (
                  <ReceiptCard
                    key={r.id}
                    attempt={r}
                    imageUrl={receiptImageUrls[r.id]}
                    onLoadImage={() => r.image_path && loadReceiptImage(r.id, r.image_path)}
                    onApprove={() => approveReceipt(r.id)}
                    onReject={() => rejectReceipt(r.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {tab === "history" && (
            <div>
              <div className="mb-4 rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm text-muted-foreground">
                💳 <strong>To'lov</strong> — foydalanuvchi haqiqiy pul to'lagan ·
                🎁 <strong>Admin berdi</strong> — admin bepul kredit/obuna bergan (pul emas).
                Mijoz "pulimni qaytar" desa, bu yer admin berganini isbotlaydi.
              </div>
              <Input
                placeholder="Telefon raqami yoki ID bo'yicha qidirish..."
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                className="mb-4 max-w-md"
              />
              <p className="mb-2 text-xs text-muted-foreground">
                Jami: {historyRows.length} ta yozuv
              </p>
              <div className="overflow-x-auto rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Sana</TableHead>
                      <TableHead>Foydalanuvchi</TableHead>
                      <TableHead>Turi</TableHead>
                      <TableHead>Tafsilot</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {historyRows.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                          Yozuv topilmadi
                        </TableCell>
                      </TableRow>
                    ) : (
                      historyRows.map((r) => (
                        <TableRow key={r.key}>
                          <TableCell className="whitespace-nowrap text-xs">
                            {new Date(r.createdAt).toLocaleString("uz-UZ")}
                          </TableCell>
                          <TableCell className="font-mono text-xs">{r.phone}</TableCell>
                          <TableCell>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                                r.kind === "grant"
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                                  : "bg-success/15 text-success"
                              }`}
                            >
                              {r.kind === "grant" ? "🎁" : "💳"} {r.label}
                            </span>
                          </TableCell>
                          <TableCell className="text-sm">{r.detail}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}

          {tab === "bonuses" && (() => {
            const phoneOf = new Map(users.map((u) => [u.user_id, u.phone || u.user_id]));
            const KIND_LABELS: Record<string, string> = {
              check_cashback: "🔍 Tekshiruv cashback",
              referral_bonus: "🎁 Referal bonusi",
              spend_check: "💸 Tekshiruvga sarflandi",
              spend_humanize: "🪄 Humanize'ga sarflandi",
              admin_adjust: "👮 Admin tuzatdi",
            };
            const q = bonusSearch.trim().toLowerCase();
            const rows = bonusTransactions.filter((b) => {
              if (!q) return true;
              const phone = (phoneOf.get(b.user_id) || "").toLowerCase();
              return phone.includes(q) || b.user_id.toLowerCase().includes(q);
            });
            const totalCredited = bonusTransactions
              .filter((b) => b.amount > 0)
              .reduce((s, b) => s + b.amount, 0);
            const totalSpent = bonusTransactions
              .filter((b) => b.amount < 0)
              .reduce((s, b) => s + Math.abs(b.amount), 0);
            const totalReferralPaid = bonusTransactions
              .filter((b) => b.kind === "referral_bonus")
              .reduce((s, b) => s + b.amount, 0);

            return (
              <div>
                <div className="mb-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border border-border bg-card p-3">
                    <p className="text-xs text-muted-foreground">Jami berilgan</p>
                    <p className="text-xl font-bold text-emerald-600">{totalCredited.toLocaleString("ru-RU")} so'm</p>
                  </div>
                  <div className="rounded-lg border border-border bg-card p-3">
                    <p className="text-xs text-muted-foreground">Jami sarflangan</p>
                    <p className="text-xl font-bold text-rose-600">{totalSpent.toLocaleString("ru-RU")} so'm</p>
                  </div>
                  <div className="rounded-lg border border-border bg-card p-3">
                    <p className="text-xs text-muted-foreground">Referal bonuslari</p>
                    <p className="text-xl font-bold text-amber-600">{totalReferralPaid.toLocaleString("ru-RU")} so'm</p>
                  </div>
                </div>

                <Input
                  placeholder="Telefon yoki ID bo'yicha qidirish..."
                  value={bonusSearch}
                  onChange={(e) => setBonusSearch(e.target.value)}
                  className="mb-4 max-w-md"
                />
                <p className="mb-2 text-xs text-muted-foreground">
                  Jami: {rows.length} ta yozuv
                </p>

                <div className="overflow-x-auto rounded-lg border border-border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Sana</TableHead>
                        <TableHead>Foydalanuvchi</TableHead>
                        <TableHead>Turi</TableHead>
                        <TableHead className="text-right">Summa</TableHead>
                        <TableHead>Tafsilot</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rows.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                            Yozuv topilmadi
                          </TableCell>
                        </TableRow>
                      ) : (
                        rows.map((b) => (
                          <TableRow key={b.id}>
                            <TableCell className="whitespace-nowrap text-xs">
                              {new Date(b.created_at).toLocaleString("uz-UZ")}
                            </TableCell>
                            <TableCell className="font-mono text-xs">
                              {phoneOf.get(b.user_id) || b.user_id.slice(0, 8)}
                            </TableCell>
                            <TableCell className="text-xs">
                              {KIND_LABELS[b.kind] || b.kind}
                            </TableCell>
                            <TableCell className={`text-right font-semibold ${b.amount > 0 ? "text-emerald-600" : "text-rose-600"}`}>
                              {b.amount > 0 ? "+" : ""}{b.amount.toLocaleString("ru-RU")}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {b.description || "—"}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            );
          })()}

          {tab === "pro" && (() => {
            const PRO_STATUS: Record<string, { label: string; color: string }> = {
              pending_payment: { label: "💳 To'lov kutilmoqda", color: "bg-amber-500/15 text-amber-700" },
              paid_waiting: { label: "⏳ Navbatda", color: "bg-blue-500/15 text-blue-700" },
              in_progress: { label: "🔧 Tayyorlanmoqda", color: "bg-purple-500/15 text-purple-700" },
              completed: { label: "✅ Tayyor", color: "bg-emerald-500/15 text-emerald-700" },
              cancelled: { label: "❌ Bekor qilingan", color: "bg-rose-500/15 text-rose-700" },
            };
            const loadOriginal = async (orderId: string, path: string) => {
              if (proFileUrls[orderId]) return;
              const { data } = await supabase.storage.from("pro-orders").createSignedUrl(path, 60 * 60);
              if (data?.signedUrl) {
                setProFileUrls((p) => ({ ...p, [orderId]: data.signedUrl }));
              }
            };
            const updateStatus = async (orderId: string, status: string) => {
              const { error } = await supabase.rpc("admin_update_pro_order_status", {
                _order_id: orderId,
                _status: status,
              });
              if (error) { toast({ title: "Xato", description: error.message, variant: "destructive" }); return; }
              toast({ title: `Holat: ${status}` });
              await loadData();
            };
            const uploadResult = async (order: typeof proOrders[number], file: File) => {
              setProUploading(order.id);
              try {
                const ext = file.name.split(".").pop() || "bin";
                const path = `${order.user_id}/${order.id}/result.${ext}`;
                const { error: upErr } = await supabase.storage.from("pro-orders").upload(path, file, {
                  contentType: file.type || "application/octet-stream",
                  upsert: true,
                });
                if (upErr) throw upErr;
                const { error: rpcErr } = await supabase.rpc("admin_complete_pro_order", {
                  _order_id: order.id,
                  _result_file_path: path,
                  _result_file_name: file.name,
                });
                if (rpcErr) throw rpcErr;
                toast({ title: "✅ Natija yuklandi va buyurtma yakunlandi" });
                await loadData();
              } catch (e) {
                toast({
                  title: "Xato",
                  description: e instanceof Error ? e.message : "Yuklashda xato",
                  variant: "destructive",
                });
              } finally {
                setProUploading(null);
              }
            };
            const waiting = proOrders.filter((o) => o.status === "paid_waiting" || o.status === "in_progress");
            const others = proOrders.filter((o) => o.status !== "paid_waiting" && o.status !== "in_progress");
            return (
              <div>
                <div className="mb-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border border-border bg-card p-3">
                    <p className="text-xs text-muted-foreground">Jami buyurtmalar</p>
                    <p className="text-xl font-bold">{proOrders.length}</p>
                  </div>
                  <div className="rounded-lg border border-border bg-card p-3">
                    <p className="text-xs text-muted-foreground">Faol (kutmoqda + ish ustida)</p>
                    <p className="text-xl font-bold text-blue-600">{waiting.length}</p>
                  </div>
                  <div className="rounded-lg border border-border bg-card p-3">
                    <p className="text-xs text-muted-foreground">Jami daromad</p>
                    <p className="text-xl font-bold text-emerald-600">
                      {proOrders.filter((o) => o.paid_at).reduce((s, o) => s + o.price, 0).toLocaleString("ru-RU")} so'm
                    </p>
                  </div>
                </div>

                {[...waiting, ...others].length === 0 ? (
                  <div className="rounded-lg border border-border p-12 text-center text-muted-foreground">
                    Hozircha buyurtmalar yo'q
                  </div>
                ) : (
                  <div className="space-y-3">
                    {[...waiting, ...others].map((o) => {
                      const st = PRO_STATUS[o.status] || { label: o.status, color: "bg-muted" };
                      return (
                        <div key={o.id} className="rounded-xl border border-border bg-card p-4">
                          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${st.color}`}>
                                  {st.label}
                                </span>
                                <span className="text-sm font-medium">
                                  {o.target_originality}% · {o.price.toLocaleString("ru-RU")} so'm
                                </span>
                              </div>
                              <p className="mt-1 text-xs text-muted-foreground">
                                {o.user_phone || o.user_id.slice(0, 8)}
                                {o.user_telegram && <span> · TG: {o.user_telegram}</span>}
                                <span> · {new Date(o.created_at).toLocaleString("uz-UZ")}</span>
                              </p>
                            </div>
                          </div>

                          {/* Original file */}
                          {o.original_file_path && (
                            <div className="mb-3 flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">Original:</span>
                              {proFileUrls[o.id] ? (
                                <a
                                  href={proFileUrls[o.id]}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-xs font-medium text-primary hover:underline"
                                >
                                  📥 {o.original_file_name || "yuklab olish"}
                                </a>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => loadOriginal(o.id, o.original_file_path!)}
                                >
                                  Faylni ko'rish
                                </Button>
                              )}
                            </div>
                          )}

                          {o.admin_note && (
                            <p className="mb-3 rounded bg-muted/40 p-2 text-xs">
                              <span className="font-semibold">Izoh: </span>{o.admin_note}
                            </p>
                          )}

                          {/* Actions */}
                          {(o.status === "paid_waiting" || o.status === "in_progress") && (
                            <div className="flex flex-wrap items-center gap-2">
                              {o.status === "paid_waiting" && (
                                <Button size="sm" variant="outline" onClick={() => updateStatus(o.id, "in_progress")}>
                                  🔧 Ish ustida deb belgilash
                                </Button>
                              )}
                              <label className="cursor-pointer">
                                <input
                                  type="file"
                                  className="hidden"
                                  onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    if (f) uploadResult(o, f);
                                  }}
                                />
                                <Button size="sm" disabled={proUploading === o.id} asChild>
                                  <span>
                                    {proUploading === o.id ? "Yuklanmoqda..." : "📤 Natija faylni yuklash"}
                                  </span>
                                </Button>
                              </label>
                              <Button size="sm" variant="ghost" onClick={() => updateStatus(o.id, "cancelled")}>
                                Bekor qilish
                              </Button>
                            </div>
                          )}
                          {o.status === "completed" && o.result_file_name && (
                            <p className="text-xs text-emerald-700">
                              ✅ Natija: <strong>{o.result_file_name}</strong>
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {tab === "sms" && (
            <div>
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <Input
                  placeholder="Telefon raqam bo'yicha qidirish..."
                  value={smsSearch}
                  onChange={(e) => setSmsSearch(e.target.value)}
                  className="max-w-xs"
                />
                <span className="text-sm text-muted-foreground">
                  Jami: {smsLogs.length}
                </span>
              </div>
              <div className="rounded-xl border border-border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Telefon</TableHead>
                      <TableHead>Kod</TableHead>
                      <TableHead>Provider</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Eskiz ID</TableHead>
                      <TableHead>Xato</TableHead>
                      <TableHead>Sana</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {smsLogs.filter((l) => !smsSearch || l.phone.includes(smsSearch)).length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center text-muted-foreground">
                          SMS loglar yo'q
                        </TableCell>
                      </TableRow>
                    ) : null}
                    {smsLogs
                      .filter((l) => !smsSearch || l.phone.includes(smsSearch))
                      .map((l) => (
                        <TableRow key={l.id}>
                          <TableCell className="font-mono text-xs">{l.phone}</TableCell>
                          <TableCell className="font-mono">{l.code_last || "—"}</TableCell>
                          <TableCell>
                            <span className="text-xs">{l.provider}</span>
                          </TableCell>
                          <TableCell>
                            <span
                              className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                                l.status === "delivered"
                                  ? "bg-success/15 text-success"
                                  : l.status === "failed"
                                    ? "bg-destructive/15 text-destructive"
                                    : "bg-muted text-muted-foreground"
                              }`}
                            >
                              {l.status}
                            </span>
                          </TableCell>
                          <TableCell className="font-mono text-xs max-w-[160px] truncate">
                            {l.eskiz_message_id || "—"}
                          </TableCell>
                          <TableCell className="max-w-[220px] truncate text-xs text-muted-foreground">
                            {l.error || "—"}
                          </TableCell>
                          <TableCell className="text-xs whitespace-nowrap">
                            {new Date(l.created_at).toLocaleString("uz-UZ")}
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}

          {tab === "universities" && (
            <div className="space-y-6">
              {/* Yangi universitet yaratish */}
              <div className="rounded-xl border border-border p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Building2 className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold">Yangi universitet kabineti yaratish</h3>
                </div>
                <p className="text-xs text-muted-foreground mb-4">
                  To'lovga qarab kvota va muddat ochiladi. Kvota = talabalar soni × tekshiruv/talaba.
                  Masalan 100 talaba × 3 = 300 ta tekshiruv, 12 oy.
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs text-muted-foreground">Universitet nomi *</label>
                    <input className="w-full mt-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
                      value={orgForm.name} onChange={(e) => setOrgForm({ ...orgForm, name: e.target.value })}
                      placeholder="Termiz davlat universiteti" />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">Mas'ul shaxs F.I.O</label>
                    <input className="w-full mt-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
                      value={orgForm.person} onChange={(e) => setOrgForm({ ...orgForm, person: e.target.value })} />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">Talabalar soni *</label>
                    <input type="number" className="w-full mt-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
                      value={orgForm.students} onChange={(e) => setOrgForm({ ...orgForm, students: e.target.value })}
                      placeholder="100" />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">1 talabaga tekshiruv</label>
                    <input type="number" className="w-full mt-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
                      value={orgForm.checksPerStudent} onChange={(e) => setOrgForm({ ...orgForm, checksPerStudent: e.target.value })} />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">Shartnoma narxi (so'm)</label>
                    <input type="number" className="w-full mt-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
                      value={orgForm.price} onChange={(e) => setOrgForm({ ...orgForm, price: e.target.value })}
                      placeholder="4050000" />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">Muddat (oy)</label>
                    <input type="number" className="w-full mt-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
                      value={orgForm.months} onChange={(e) => setOrgForm({ ...orgForm, months: e.target.value })} />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">Telefon</label>
                    <input className="w-full mt-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
                      value={orgForm.phone} onChange={(e) => setOrgForm({ ...orgForm, phone: e.target.value })}
                      placeholder="+998..." />
                  </div>
                </div>
                {/* Kvota preview */}
                {orgForm.students && (
                  <p className="mt-3 text-sm text-primary">
                    → Kvota: <strong>{(parseInt(orgForm.students.replace(/\D/g, ""), 10) || 0) * (parseInt(orgForm.checksPerStudent.replace(/\D/g, ""), 10) || 3)}</strong> ta tekshiruv,
                    {" "}{orgForm.months} oy amal qiladi
                  </p>
                )}
                <Button onClick={createOrg} disabled={creatingOrg} className="mt-4 gap-2">
                  {creatingOrg ? <Loader2 className="h-4 w-4 animate-spin" /> : <Building2 className="h-4 w-4" />}
                  Universitet yaratish
                </Button>
              </div>

              {/* Universitetlar ro'yxati */}
              <div className="rounded-xl border border-border p-6">
                <h3 className="font-semibold mb-4">Universitetlar ({orgs.length})</h3>
                {orgs.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">Hali universitet yo'q</p>
                ) : (
                  <div className="space-y-3">
                    {orgs.map((o) => {
                      const remaining = Math.max(0, o.check_quota - o.checks_used);
                      const expired = o.expires_at && new Date(o.expires_at) <= new Date();
                      return (
                        <div key={o.id} className={`rounded-lg border p-4 ${o.is_test ? "border-dashed border-amber-400/60 bg-amber-50/40 dark:bg-amber-500/5" : "border-border"}`}>
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <p className="font-semibold">
                                {o.name}
                                {o.is_test && (
                                  <span className="ml-2 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                                    TEST — daromadga kirmaydi
                                  </span>
                                )}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {o.student_count} talaba · {o.contact_phone || "—"} ·{" "}
                                {expired ? <span className="text-destructive">muddati tugagan</span> : `${o.status}`}
                              </p>
                            </div>
                            <div className="flex items-center gap-4 text-sm">
                              <div className="text-center">
                                <p className="font-bold text-primary">{o.check_quota}</p>
                                <p className="text-[10px] text-muted-foreground">kvota</p>
                              </div>
                              <div className="text-center">
                                <p className="font-bold text-amber-600">{o.checks_used}</p>
                                <p className="text-[10px] text-muted-foreground">ishlatildi</p>
                              </div>
                              <div className="text-center">
                                <p className="font-bold text-green-600">{remaining}</p>
                                <p className="text-[10px] text-muted-foreground">qoldi</p>
                              </div>
                              <Button size="sm" variant="outline" onClick={() => setOrgAdmin(o.id)}>
                                <UserPlus className="h-3 w-3 mr-1" />
                                Mas'ul
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className={o.is_test ? "text-amber-600" : "text-muted-foreground"}
                                title={o.is_test ? "Testdan chiqarish — daromadga qo'shiladi" : "Test deb belgilash — daromaddan chiqadi"}
                                onClick={() => toggleOrgTest(o.id, !o.is_test)}
                              >
                                {o.is_test ? "Testdan chiqarish" : "Test"}
                              </Button>
                            </div>
                          </div>
                          {o.expires_at && (
                            <p className="mt-2 text-[11px] text-muted-foreground">
                              Muddat: {new Date(o.expires_at).toLocaleDateString("uz-UZ")} · Narx: {o.price.toLocaleString("ru-RU")} so'm
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "settings" && (
            <div className="space-y-6 max-w-2xl">
              {/* Test mode */}
              <div className="rounded-xl border border-border p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold">Test rejimi</h3>
                    <p className="text-sm text-muted-foreground">
                      Yoqilganda barcha tekshiruvlar bepul, to'lov so'ralmaydi
                    </p>
                  </div>
                  <Switch checked={testMode} onCheckedChange={toggleTestMode} />
                </div>
                <div className={`mt-4 rounded-lg p-3 text-sm ${testMode ? "bg-success/10 text-success" : "bg-warning/10 text-warning"}`}>
                  {testMode ? "✅ Test rejimi yoqilgan — foydalanuvchilar bepul tekshiradi" : "💰 Pullik rejim yoqilgan"}
                </div>
              </div>

              {/* Prices */}
              <div className="rounded-xl border border-border p-6">
                <h3 className="font-semibold mb-4">Narxlar (so'm)</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  {Object.entries(prices).map(([key, val]) => (
                    <div key={key}>
                      <Label>{priceLabels[key] || key}</Label>
                      <Input
                        type="number"
                        value={val}
                        onChange={(e) => setPrices({ ...prices, [key]: Number(e.target.value) })}
                      />
                    </div>
                  ))}
                </div>
                <Button className="mt-4" onClick={savePrices}>Narxlarni saqlash</Button>
              </div>

              {/* Receipt verification settings */}
              <div className="rounded-xl border border-border p-6">
                <h3 className="font-semibold mb-1">Karta orqali to'lov sozlamalari</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  AI chek tekshiruvi shu kartaga to'lov tushganini tasdiqlaydi
                </p>
                <div className="space-y-3">
                  <div>
                    <Label>Karta raqami</Label>
                    <Input
                      value={receiptCardNumber}
                      onChange={(e) => setReceiptCardNumber(e.target.value)}
                      placeholder="5614 6822 0313 4871"
                    />
                  </div>
                  <div>
                    <Label>Karta egasi (ism familiya)</Label>
                    <Input
                      value={receiptCardHolder}
                      onChange={(e) => setReceiptCardHolder(e.target.value)}
                      placeholder="Mavlonov Oybek"
                    />
                  </div>
                  <div>
                    <Label>Telegram chat ID (qo'lda tekshirish kerak bo'lganda xabar keladi)</Label>
                    <Input
                      value={adminChatId}
                      onChange={(e) => setAdminChatId(e.target.value)}
                      placeholder="123456789"
                    />
                    <p className="mt-1 text-xs text-muted-foreground">
                      O'z chat ID'ingizni bilish uchun Telegram'da @userinfobot ga yozing.
                    </p>
                  </div>

                  <div className="pt-4 mt-4 border-t border-border">
                    <h4 className="font-semibold mb-3 text-sm">Payme tulov sozlamalari</h4>
                    <div className="space-y-3">
                      <div>
                        <Label>Payme Merchant ID</Label>
                        <Input
                          value={paymeMerchantId}
                          onChange={(e) => setPaymeMerchantId(e.target.value)}
                          placeholder="64f3b1a2c4d5e6f7a8b9c0d1"
                          className="font-mono"
                        />
                        <p className="mt-1 text-xs text-muted-foreground">
                          Payme kabineti → Sozlamalar → "Идентификатор кассы" (24 belgili hex string).
                          Agar xato: "Поставщик не найден" — bu yerdagi ID noto'g'ri yoki bloklangan.
                        </p>
                      </div>
                      <div className="flex items-start justify-between gap-3 rounded-lg border border-border bg-background p-3">
                        <div className="flex-1">
                          <Label htmlFor="payme-sandbox" className="cursor-pointer">
                            Sandbox (test) rejimi
                          </Label>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            Yoqilsa <code>test.paycom.uz</code> ga o'tadi (haqiqiy pul yechilmaydi).
                            Test merchant ID bilan ishlatish uchun.
                          </p>
                        </div>
                        <Switch
                          id="payme-sandbox"
                          checked={paymeSandbox}
                          onCheckedChange={setPaymeSandbox}
                        />
                      </div>
                    </div>
                  </div>
                </div>
                <Button className="mt-4" onClick={saveReceiptSettings}>Saqlash</Button>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

const ReceiptCard = ({
  attempt,
  imageUrl,
  onLoadImage,
  onApprove,
  onReject,
}: {
  attempt: ReceiptAttemptRow;
  imageUrl: string | undefined;
  onLoadImage: () => void;
  onApprove: () => void;
  onReject: () => void;
}) => {
  useEffect(() => {
    if (attempt.image_path && !imageUrl) onLoadImage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt.image_path, imageUrl]);

  const statusColor =
    attempt.status === "pending_admin"
      ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
      : attempt.status === "approved"
        ? "bg-success/15 text-success"
        : "bg-destructive/15 text-destructive";

  const statusLabel =
    attempt.status === "pending_admin"
      ? "🟡 Kutilmoqda"
      : attempt.status === "approved"
        ? "✅ Tasdiqlangan"
        : "❌ Rad etilgan";

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex flex-col gap-4 md:flex-row">
        {imageUrl ? (
          <a href={imageUrl} target="_blank" rel="noopener noreferrer" className="shrink-0">
            <img src={imageUrl} alt="To'lov cheki" className="h-48 w-48 rounded-lg border border-border object-contain" />
          </a>
        ) : (
          <div className="flex h-48 w-48 shrink-0 items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">
            {attempt.image_path ? "Yuklanmoqda..." : "Rasm yo'q"}
          </div>
        )}

        <div className="flex-1 space-y-2 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${statusColor}`}>
              {statusLabel}
            </span>
            <span className="text-xs text-muted-foreground">
              {new Date(attempt.created_at).toLocaleString("uz-UZ")}
            </span>
          </div>

          <div className="grid gap-1 sm:grid-cols-2">
            <div><b>Foydalanuvchi:</b> <span className="font-mono">{attempt.user_phone || attempt.user_id.slice(0, 8)}</span></div>
            <div><b>Tarif:</b> {PLAN_LABELS[attempt.plan] || attempt.plan}</div>
            <div><b>Kutilgan summa:</b> {attempt.expected_amount.toLocaleString()} so'm</div>
            <div><b>AI summasi:</b> {attempt.ai_amount?.toLocaleString() ?? "—"} so'm</div>
            <div><b>Sana:</b> {attempt.ai_date || "—"}</div>
            <div><b>Karta (oxirgi 4):</b> {attempt.ai_card_last4 || "—"}</div>
            <div><b>Egasi (chekda):</b> {attempt.ai_card_holder || "—"}</div>
            <div><b>Usul:</b> {attempt.ai_payment_method || "—"}</div>
            <div><b>Tranz. ID:</b> <span className="font-mono text-xs">{attempt.ai_transaction_id || "—"}</span></div>
            <div><b>AI ishonch:</b> {attempt.ai_confidence ?? 0}%</div>
          </div>

          {attempt.reject_reason && (
            <div className="rounded-md bg-destructive/10 p-2 text-xs text-destructive">
              <b>AI sababi:</b> {attempt.reject_reason}
            </div>
          )}

          {attempt.admin_note && (
            <div className="rounded-md bg-muted p-2 text-xs">
              <b>Admin izohi:</b> {attempt.admin_note}
            </div>
          )}

          {attempt.status === "pending_admin" && (
            <div className="flex gap-2 pt-2">
              <Button size="sm" className="bg-success hover:bg-success/90 text-primary-foreground" onClick={onApprove}>
                <CheckCircle2 className="h-4 w-4 mr-1" />
                Tasdiqlash
              </Button>
              <Button size="sm" variant="destructive" onClick={onReject}>
                <XCircle className="h-4 w-4 mr-1" />
                Rad etish
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const ACCENTS: Record<string, { bar: string; icon: string; soft: string }> = {
  primary: { bar: "bg-primary", icon: "text-primary", soft: "bg-primary/10" },
  green: { bar: "bg-emerald-500", icon: "text-emerald-600", soft: "bg-emerald-500/10" },
  amber: { bar: "bg-amber-500", icon: "text-amber-600", soft: "bg-amber-500/10" },
  blue: { bar: "bg-sky-500", icon: "text-sky-600", soft: "bg-sky-500/10" },
  purple: { bar: "bg-purple-500", icon: "text-purple-600", soft: "bg-purple-500/10" },
  rose: { bar: "bg-rose-500", icon: "text-rose-600", soft: "bg-rose-500/10" },
};

const StatCard = ({
  label,
  value,
  icon: Icon,
  accent = "primary",
  hint,
  trend,
}: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  accent?: keyof typeof ACCENTS;
  hint?: string;
  trend?: { dir: "up" | "down" | "flat"; text: string };
}) => {
  const a = ACCENTS[accent] || ACCENTS.primary;
  return (
    <div className="relative overflow-hidden rounded-xl border border-border bg-card p-5">
      <div className={`absolute left-0 top-0 h-full w-1 ${a.bar}`} />
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{label}</span>
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${a.soft}`}>
          <Icon className={`h-4 w-4 ${a.icon}`} />
        </span>
      </div>
      <p className="text-2xl font-bold">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      {trend && (
        <p
          className={`mt-1 text-xs font-medium ${
            trend.dir === "up" ? "text-emerald-600" : trend.dir === "down" ? "text-rose-600" : "text-muted-foreground"
          }`}
        >
          {trend.dir === "up" ? "▲" : trend.dir === "down" ? "▼" : "—"} {trend.text}
        </p>
      )}
    </div>
  );
};

const daysLeft = (expiresAt: string | null): number | null => {
  if (!expiresAt) return null;
  const ms = new Date(expiresAt).getTime() - Date.now();
  if (ms <= 0) return 0;
  return Math.ceil(ms / 86400000);
};

const SubscriptionBadge = ({
  tier,
  expiresAt,
  paidChecks,
}: {
  tier: string | null;
  expiresAt: string | null;
  paidChecks: number;
}) => {
  const left = daysLeft(expiresAt);
  const active = tier && left !== null && left > 0;

  if (active && tier === "yearly") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
        <Crown className="h-3 w-3" />
        PRO · {left} kun
      </span>
    );
  }
  if (active && tier === "teacher") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">
        <Sparkles className="h-3 w-3" />
        Ustoz · {left} kun
      </span>
    );
  }
  if (paidChecks > 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-xs font-medium text-success">
        {paidChecks} ta kredit
      </span>
    );
  }
  if (tier && left === 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground line-through">
        muddati o'tgan
      </span>
    );
  }
  return <span className="text-xs text-muted-foreground">—</span>;
};

const HumanizeBadge = ({
  tier,
  expiresAt,
  credits,
}: {
  tier: string | null;
  expiresAt: string | null;
  credits: number;
}) => {
  const left = daysLeft(expiresAt);
  const active = tier && left !== null && left > 0;

  if (active) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/15 px-2 py-0.5 text-xs font-semibold text-purple-700 dark:text-purple-400">
        <Wand2 className="h-3 w-3" />
        Oylik · {left} kun
      </span>
    );
  }
  if (credits > 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-xs font-medium text-success">
        {credits} ta kredit
      </span>
    );
  }
  if (tier && left === 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground line-through">
        muddati o'tgan
      </span>
    );
  }
  return <span className="text-xs text-muted-foreground">—</span>;
};

export default AdminPage;
