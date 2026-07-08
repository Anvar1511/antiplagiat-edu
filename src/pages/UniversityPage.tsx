import { useEffect, useState, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Building2, Users, FileCheck, Clock, TrendingUp, Loader2,
  UserPlus, Download, ShieldCheck, ArrowRight, AlertCircle,
  BarChart3, Search, GraduationCap, Sparkles, CalendarDays,
  Award, FileText, PieChart,
} from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip as RTooltip, Cell,
} from "recharts";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
// Supabase types haven't regenerated for new RPCs/tables yet — use loose typing here.
const sb = supabase as unknown as {
  rpc: (fn: string, args?: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;
  from: (table: string) => any;
};
import { useAuth } from "@/contexts/AuthContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// Akademik palitra (dataviz validatsiyadan o'tgan)
const C = {
  blue: "#2563eb",
  emerald: "#16a34a",
  amber: "#d97706",
  red: "#dc2626",
  indigo: "#4f46e5",
  sky: "#0ea5e9",
  slate: "#94a3b8",
};

interface OrgSummary {
  org_id: string;
  name: string;
  role: string;
  status: string;
  check_quota: number;
  checks_used: number;
  expires_at: string | null;
}

interface OrgDashboard {
  ok: boolean;
  id: string;
  name: string;
  status: string;
  student_count: number;
  check_quota: number;
  checks_used: number;
  checks_remaining: number;
  price: number;
  starts_at: string;
  expires_at: string | null;
  member_count: number;
  is_expired: boolean;
}

interface OrgCheck {
  id: string;
  file_name: string;
  doc_type: string;
  originality_percent: number | null;
  ai_percent: number | null;
  created_at: string;
  user_id: string;
}

interface OrgMember {
  id: string;
  user_id: string;
  role: string;
  phone: string | null;
  full_name: string | null;
  department: string | null;
  quota_limit: number | null;
  quota_used: number;
}

interface OrgAssignment {
  id: string;
  teacher_id: string;
  title: string;
  group_name: string | null;
  code: string;
  status: string;
  deadline: string | null;
  created_at: string;
}

const docTypeLabels: Record<string, string> = {
  course: "Kurs ishi", diploma_graduate: "BMI", diploma_master: "Magistrlik",
  essay: "Esse", article: "Maqola", thesis: "Tezis", slides: "Taqdimot", other: "Boshqa",
};

const UniversityPage = () => {
  const { user } = useAuth();
  const [orgs, setOrgs] = useState<OrgSummary[]>([]);
  const [selectedOrg, setSelectedOrg] = useState<string | null>(null);
  const [dashboard, setDashboard] = useState<OrgDashboard | null>(null);
  const [checks, setChecks] = useState<OrgCheck[]>([]);
  const [members, setMembers] = useState<OrgMember[]>([]);
  const [phoneMap, setPhoneMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [newMemberPhone, setNewMemberPhone] = useState("+998");
  const [newMemberName, setNewMemberName] = useState("");
  const [newMemberDept, setNewMemberDept] = useState("");
  const [addingMember, setAddingMember] = useState(false);
  const [limitDrafts, setLimitDrafts] = useState<Record<string, string>>({});
  const [orgAssignments, setOrgAssignments] = useState<OrgAssignment[]>([]);
  const [orgSubCounts, setOrgSubCounts] = useState<Record<string, number>>({});
  const [q, setQ] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const isOrgAdmin = orgs.find((o) => o.org_id === selectedOrg)?.role === "org_admin";

  const loadOrgs = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data } = await sb.rpc("my_organizations");
      const list = (data as unknown as OrgSummary[]) || [];
      setOrgs(list);
      if (list.length > 0 && !selectedOrg) setSelectedOrg(list[0].org_id);
    } catch (e) {
      console.warn("loadOrgs failed:", e);
    } finally {
      setLoading(false);
    }
  }, [user, selectedOrg]);

  const loadDashboard = useCallback(async (orgId: string) => {
    try {
      const [dashRes, checksRes, membersRes] = await Promise.all([
        sb.rpc("org_dashboard", { _org_id: orgId }),
        sb
          .from("check_history")
          .select("id, file_name, doc_type, originality_percent, ai_percent, created_at, user_id")
          .eq("org_id", orgId)
          .order("created_at", { ascending: false })
          .limit(500),
        sb
          .from("organization_members")
          .select("id, user_id, role, phone, full_name, department, quota_limit, quota_used")
          .eq("org_id", orgId),
      ]);
      if (dashRes.data && (dashRes.data as unknown as OrgDashboard).ok) {
        setDashboard(dashRes.data as unknown as OrgDashboard);
      }
      setChecks(((checksRes.data as unknown) as OrgCheck[]) || []);
      const mem = ((membersRes.data as unknown) as OrgMember[]) || [];
      setMembers(mem);
      const map: Record<string, string> = {};
      mem.forEach((m) => { if (m.phone) map[m.user_id] = m.full_name || m.phone; });
      setPhoneMap(map);

      // O'ZARO MA'LUMOT: mas'ul universitetdagi ustozlar topshiriqlarini ko'radi
      try {
        const { data: aData } = await sb
          .from("assignments")
          .select("id, teacher_id, title, group_name, code, status, deadline, created_at")
          .eq("org_id", orgId)
          .order("created_at", { ascending: false })
          .limit(200);
        const aList = (aData as OrgAssignment[]) || [];
        setOrgAssignments(aList);
        if (aList.length > 0) {
          const { data: sData } = await sb
            .from("assignment_submissions")
            .select("assignment_id")
            .in("assignment_id", aList.map((a) => a.id))
            .limit(5000);
          const counts: Record<string, number> = {};
          ((sData as Array<{ assignment_id: string }>) || []).forEach((r) => {
            counts[r.assignment_id] = (counts[r.assignment_id] || 0) + 1;
          });
          setOrgSubCounts(counts);
        } else {
          setOrgSubCounts({});
        }
      } catch (e) {
        console.warn("org assignments load failed (non-fatal):", e);
      }
    } catch (e) {
      console.warn("loadDashboard failed:", e);
    }
  }, []);

  useEffect(() => { loadOrgs(); }, [loadOrgs]);
  useEffect(() => { if (selectedOrg) loadDashboard(selectedOrg); }, [selectedOrg, loadDashboard]);

  const addMember = async () => {
    if (!selectedOrg || newMemberPhone.length < 13) {
      toast.error("Telefon raqamini to'g'ri kiriting");
      return;
    }
    setAddingMember(true);
    try {
      const { data, error } = await sb.rpc("add_organization_member", {
        _org_id: selectedOrg,
        _phone: newMemberPhone,
        _role: "staff",
        _full_name: newMemberName.trim() || null,
        _department: newMemberDept.trim() || null,
      });
      if (error) throw error;
      const r = data as { ok?: boolean; error?: string; hint?: string };
      if (!r?.ok) {
        toast.error(r?.hint || r?.error || "Xodim qo'shilmadi");
        return;
      }
      toast.success("Xodim qo'shildi — unga Ustoz kabineti ham ochildi");
      setNewMemberPhone("+998");
      setNewMemberName("");
      setNewMemberDept("");
      loadDashboard(selectedOrg);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Xato");
    } finally {
      setAddingMember(false);
    }
  };

  // Har o'qituvchiga limit belgilash (bo'sh = cheklovsiz)
  const saveMemberLimit = async (m: OrgMember) => {
    const raw = (limitDrafts[m.id] ?? "").trim();
    const lim = raw === "" ? null : Math.max(0, parseInt(raw.replace(/\D/g, ""), 10) || 0);
    const { data } = await sb.rpc("set_member_quota", { _member_id: m.id, _limit: lim });
    if ((data as { ok?: boolean })?.ok) {
      setMembers((prev) => prev.map((x) => x.id === m.id ? { ...x, quota_limit: lim } : x));
      toast.success(lim === null ? "Limit olib tashlandi (cheklovsiz)" : `Limit: ${lim} ta tekshiruv`);
    } else {
      toast.error("Limit saqlanmadi");
    }
  };

  const removeMember = async (m: OrgMember) => {
    if (!window.confirm(`${m.full_name || m.phone} ni kabinetdan chiqarishni tasdiqlaysizmi?`)) return;
    const { data } = await sb.rpc("remove_organization_member", { _member_id: m.id });
    if ((data as { ok?: boolean })?.ok) {
      setMembers((prev) => prev.filter((x) => x.id !== m.id));
      toast.success("A'zo chiqarildi");
    } else {
      toast.error("Chiqarib bo'lmadi");
    }
  };

  // ── Analitika ──
  const analytics = useMemo(() => {
    const nowMs = new Date().getTime();
    const days: Array<{ key: string; label: string; count: number }> = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(nowMs - i * 86400000);
      days.push({
        key: d.toISOString().slice(0, 10),
        label: d.toLocaleDateString("uz-UZ", { day: "numeric", month: "short" }),
        count: 0,
      });
    }
    const dayMap = new Map(days.map((d) => [d.key, d]));
    let origSum = 0, origN = 0, aiSum = 0, aiN = 0;
    const byType = new Map<string, number>();
    const byStaff = new Map<string, number>();
    const dist = { pass: 0, review: 0, high: 0 };
    checks.forEach((c) => {
      const key = (c.created_at || "").slice(0, 10);
      const bucket = dayMap.get(key);
      if (bucket) bucket.count++;
      if (typeof c.originality_percent === "number") {
        origSum += c.originality_percent; origN++;
        if (c.originality_percent >= 70) dist.pass++;
        else if (c.originality_percent >= 50) dist.review++;
        else dist.high++;
      }
      if (typeof c.ai_percent === "number") { aiSum += c.ai_percent; aiN++; }
      const t = docTypeLabels[c.doc_type] || c.doc_type || "Boshqa";
      byType.set(t, (byType.get(t) || 0) + 1);
      const st = phoneMap[c.user_id] || (c.user_id ? c.user_id.slice(0, 6) + "…" : "—");
      byStaff.set(st, (byStaff.get(st) || 0) + 1);
    });
    const toSorted = (m: Map<string, number>) =>
      Array.from(m.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
    return {
      days,
      avgOrig: origN ? Math.round(origSum / origN) : 0,
      avgAi: aiN ? Math.round(aiSum / aiN) : 0,
      byType: toSorted(byType),
      byStaff: toSorted(byStaff).slice(0, 6),
      dist,
      distTotal: dist.pass + dist.review + dist.high,
    };
  }, [checks, phoneMap]);

  const filteredChecks = useMemo(() => {
    return checks.filter((c) => {
      if (typeFilter !== "all" && c.doc_type !== typeFilter) return false;
      if (q.trim()) {
        const hay = (c.file_name + " " + (phoneMap[c.user_id] || "")).toLowerCase();
        if (!hay.includes(q.trim().toLowerCase())) return false;
      }
      return true;
    });
  }, [checks, q, typeFilter, phoneMap]);

  const exportCsv = () => {
    if (checks.length === 0) return;
    const rows = [
      ["№", "Fayl nomi", "Tur", "Originallik %", "AI %", "Tekshiruvchi", "Sana"],
      ...filteredChecks.map((c, i) => [
        String(i + 1),
        c.file_name,
        docTypeLabels[c.doc_type] || c.doc_type,
        String(c.originality_percent ?? "-"),
        String(c.ai_percent ?? "-"),
        phoneMap[c.user_id] || c.user_id.slice(0, 8),
        new Date(c.created_at).toLocaleString("uz-UZ"),
      ]),
    ];
    const csv = rows.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${dashboard?.name || "universitet"}-hisobot.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Hisobot yuklab olindi");
  };

  const fmtDate = (d: string | null) =>
    d ? new Date(d).toLocaleDateString("uz-UZ", { year: "numeric", month: "long", day: "numeric" }) : "—";

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // ── A'zo bo'lmagan foydalanuvchi: sotuvchi landing ──
  if (orgs.length === 0) {
    return (
      <div className="min-h-screen flex flex-col">
        <SEO title="Universitet kabineti — antiplagiat-edu.uz" description="Oliy ta'lim muassasalari uchun yagona tekshiruv kabineti." path="/university" />
        <Navbar />
        <main className="flex-1 py-16">
          <div className="container max-w-2xl text-center">
            <div className="mb-4 inline-flex rounded-full bg-primary/10 p-4">
              <Building2 className="h-10 w-10 text-primary" />
            </div>
            <h1 className="text-2xl font-bold mb-2">Universitet kabineti</h1>
            <p className="text-muted-foreground mb-6">
              Siz hozircha hech qanday universitet kabinetiga biriktirilmagansiz.
              Oliy ta'lim muassasangiz uchun shartnoma tuzish yoki kabinetga qo'shilish
              uchun biz bilan bog'laning.
            </p>
            <div className="rounded-xl border border-border bg-card p-6 text-left mb-6">
              <h2 className="font-semibold mb-3">Universitetlar uchun nima taklif qilamiz?</h2>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex gap-2"><ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" /> 1 talaba = 3 tekshiruv (2 oraliq + 1 yakuniy)</li>
                <li className="flex gap-2"><ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" /> Plagiat + AI aniqlash + QR sertifikat — bitta narxda</li>
                <li className="flex gap-2"><ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" /> Yagona kabinet — barcha tekshiruvlar va analitik hisobot</li>
                <li className="flex gap-2"><ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" /> Chakana narxdan 50% chegirma (13,500 so'm/tekshiruv)</li>
              </ul>
            </div>
            <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/organization">
                <Button size="lg" className="gap-2">
                  Ariza qoldirish
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <a href="https://t.me/antiplagiat_supportbot" target="_blank" rel="noopener noreferrer">
                <Button size="lg" variant="outline" className="gap-2">
                  Telegram orqali bog'lanish
                </Button>
              </a>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Rasmiy tijorat taklifi (PDF/DOCX) kerakmi?{" "}
              <Link to="/tijorat-taklifi" className="text-primary hover:underline">Shu yerda tayyorlang</Link>
            </p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const usedPct = dashboard ? Math.round((dashboard.checks_used / Math.max(1, dashboard.check_quota)) * 100) : 0;
  const maxDay = Math.max(1, ...analytics.days.map((d) => d.count));
  const maxType = Math.max(1, ...analytics.byType.map((t) => t.count));
  const maxStaff = Math.max(1, ...analytics.byStaff.map((s) => s.count));

  const kpis = [
    { icon: Users, label: "Talabalar", value: dashboard?.student_count ?? 0, tint: "text-slate-600 dark:text-slate-300", bg: "bg-slate-100 dark:bg-white/5" },
    { icon: FileCheck, label: "Jami kvota", value: dashboard?.check_quota ?? 0, tint: "text-blue-600 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-500/10" },
    { icon: TrendingUp, label: "Ishlatilgan", value: dashboard?.checks_used ?? 0, tint: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-500/10" },
    { icon: Clock, label: "Qolgan", value: dashboard?.checks_remaining ?? 0, tint: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-500/10" },
    { icon: Award, label: "O'rtacha originallik", value: `${analytics.avgOrig}%`, tint: "text-indigo-600 dark:text-indigo-400", bg: "bg-indigo-50 dark:bg-indigo-500/10" },
    { icon: Sparkles, label: "O'rtacha AI", value: `${analytics.avgAi}%`, tint: "text-violet-600 dark:text-violet-400", bg: "bg-violet-50 dark:bg-violet-500/10" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/50 dark:bg-transparent">
      <SEO title="Universitet kabineti — antiplagiat-edu.uz" description="Oliy ta'lim muassasalari uchun analitik tekshiruv dashboardi." path="/university" />
      <Navbar />
      <main className="flex-1 py-8">
        <div className="container max-w-6xl">
          {/* ══ SARLAVHA ══ */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            className="mb-6 flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-sm">
                <Building2 className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight">{dashboard?.name || "Universitet kabineti"}</h1>
                <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                  <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ${isOrgAdmin ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                    <ShieldCheck className="h-3 w-3" />{isOrgAdmin ? "Mas'ul xodim" : "Xodim"}
                  </span>
                  <span>· {dashboard?.member_count ?? 0} ta a'zo</span>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {orgs.length > 1 && (
                <select
                  value={selectedOrg ?? ""}
                  onChange={(e) => setSelectedOrg(e.target.value)}
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
                >
                  {orgs.map((o) => (<option key={o.org_id} value={o.org_id}>{o.name}</option>))}
                </select>
              )}
              <Link to="/check">
                <Button className="gap-2" disabled={dashboard?.checks_remaining === 0 || dashboard?.is_expired}>
                  <FileCheck className="h-4 w-4" />
                  Yangi tekshiruv
                </Button>
              </Link>
              <Button variant="outline" className="gap-2" onClick={exportCsv} disabled={checks.length === 0}>
                <Download className="h-4 w-4" />
                CSV
              </Button>
            </div>
          </motion.div>

          {dashboard?.is_expired && (
            <div className="mb-6 flex items-center gap-2 rounded-xl border-2 border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
              <AlertCircle className="h-5 w-5 shrink-0" />
              Shartnoma muddati tugagan ({fmtDate(dashboard.expires_at)}). Yangilash uchun: @antiplagiat_supportbot
            </div>
          )}

          {/* ══ KPI KARTALAR ══ */}
          <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
            {kpis.map((k, i) => (
              <motion.div key={i}
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                className="rounded-2xl border border-border bg-card p-4">
                <div className={`mb-2 flex h-8 w-8 items-center justify-center rounded-lg ${k.bg}`}>
                  <k.icon className={`h-4 w-4 ${k.tint}`} />
                </div>
                <p className="text-2xl font-bold tabular-nums leading-none">{k.value}</p>
                <p className="mt-1 text-[11px] leading-tight text-muted-foreground">{k.label}</p>
              </motion.div>
            ))}
          </div>

          {/* ══ KVOTA SARFI ══ */}
          <div className="mb-6 rounded-2xl border border-border bg-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-500/10"><BarChart3 className="h-4 w-4 text-blue-600 dark:text-blue-400" /></div>
                <p className="text-sm font-semibold">Kvota sarfi</p>
              </div>
              <p className="text-xs text-muted-foreground">Muddat: <span className="font-medium text-foreground">{fmtDate(dashboard?.expires_at ?? null)}</span></p>
            </div>
            <div className="flex items-end justify-between gap-2 mb-2">
              <p className="text-sm"><span className="text-2xl font-bold text-amber-600 dark:text-amber-400">{dashboard?.checks_used ?? 0}</span> <span className="text-muted-foreground">/ {dashboard?.check_quota ?? 0} tekshiruv</span></p>
              <p className="text-sm font-bold">{usedPct}%</p>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
              <motion.div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-amber-500"
                initial={{ width: 0 }} animate={{ width: `${usedPct}%` }} transition={{ duration: 1, ease: "easeOut" }} />
            </div>
          </div>

          {/* ══ GRAFIKLAR ══ */}
          <div className="mb-6 grid gap-4 lg:grid-cols-2">
            {/* Tekshiruvlar dinamikasi */}
            <div className="rounded-2xl border border-border bg-card p-5">
              <div className="mb-4 flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-500/10"><CalendarDays className="h-4 w-4 text-blue-600 dark:text-blue-400" /></div>
                <p className="text-sm font-semibold">Tekshiruvlar dinamikasi <span className="font-normal text-muted-foreground">(14 kun)</span></p>
              </div>
              {analytics.days.every((d) => d.count === 0) ? (
                <p className="py-12 text-center text-sm text-muted-foreground">Hali ma'lumot yo'q</p>
              ) : (
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.days} margin={{ top: 6, right: 4, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="text-border" opacity={0.4} />
                      <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={1} tickLine={false} axisLine={false} className="text-muted-foreground" />
                      <YAxis allowDecimals={false} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={28} className="text-muted-foreground" />
                      <RTooltip
                        cursor={{ fill: "currentColor", opacity: 0.06 }}
                        contentStyle={{ borderRadius: 12, border: "1px solid hsl(var(--border))", background: "hsl(var(--card))", fontSize: 12 }}
                        labelStyle={{ fontWeight: 600 }}
                        formatter={(v: number) => [`${v} ta`, "Tekshiruv"]}
                      />
                      <Bar dataKey="count" fill={C.blue} radius={[4, 4, 0, 0]} maxBarSize={22} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Originallik taqsimoti */}
            <div className="rounded-2xl border border-border bg-card p-5">
              <div className="mb-4 flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-500/10"><PieChart className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /></div>
                <p className="text-sm font-semibold">Originallik taqsimoti</p>
              </div>
              {analytics.distTotal === 0 ? (
                <p className="py-12 text-center text-sm text-muted-foreground">Hali ma'lumot yo'q</p>
              ) : (
                <>
                  <div className="mb-4 flex h-4 w-full overflow-hidden rounded-full">
                    {[
                      { n: analytics.dist.pass, c: C.emerald },
                      { n: analytics.dist.review, c: C.amber },
                      { n: analytics.dist.high, c: C.red },
                    ].map((seg, i) => seg.n > 0 && (
                      <div key={i} style={{ width: `${(seg.n / analytics.distTotal) * 100}%`, background: seg.c }}
                        className="border-r-2 border-card last:border-r-0" />
                    ))}
                  </div>
                  <div className="space-y-2.5">
                    {[
                      { label: "O'tdi (≥70%)", n: analytics.dist.pass, c: C.emerald, icon: ShieldCheck },
                      { label: "Ko'rib chiqish (50–70%)", n: analytics.dist.review, c: C.amber, icon: AlertCircle },
                      { label: "Yuqori plagiat (<50%)", n: analytics.dist.high, c: C.red, icon: AlertCircle },
                    ].map((row, i) => (
                      <div key={i} className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2">
                          <span className="h-2.5 w-2.5 rounded-full" style={{ background: row.c }} />
                          {row.label}
                        </span>
                        <span className="font-semibold tabular-nums">
                          {row.n} <span className="text-xs text-muted-foreground">({Math.round((row.n / analytics.distTotal) * 100)}%)</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Hujjat turlari kesimida */}
            <div className="rounded-2xl border border-border bg-card p-5">
              <div className="mb-4 flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-500/10"><FileText className="h-4 w-4 text-indigo-600 dark:text-indigo-400" /></div>
                <p className="text-sm font-semibold">Hujjat turlari kesimida</p>
              </div>
              {analytics.byType.length === 0 ? (
                <p className="py-12 text-center text-sm text-muted-foreground">Hali ma'lumot yo'q</p>
              ) : (
                <div className="space-y-2.5">
                  {analytics.byType.map((t, i) => (
                    <div key={i}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-medium">{t.name}</span>
                        <span className="tabular-nums text-muted-foreground">{t.count}</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                        <motion.div className="h-full rounded-full" style={{ background: C.indigo }}
                          initial={{ width: 0 }} animate={{ width: `${(t.count / maxType) * 100}%` }} transition={{ duration: 0.8, delay: i * 0.05 }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Xodimlar kesimida */}
            <div className="rounded-2xl border border-border bg-card p-5">
              <div className="mb-4 flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 dark:bg-sky-500/10"><Users className="h-4 w-4 text-sky-600 dark:text-sky-400" /></div>
                <p className="text-sm font-semibold">Xodimlar kesimida (top 6)</p>
              </div>
              {analytics.byStaff.length === 0 ? (
                <p className="py-12 text-center text-sm text-muted-foreground">Hali ma'lumot yo'q</p>
              ) : (
                <div className="space-y-2.5">
                  {analytics.byStaff.map((s, i) => (
                    <div key={i}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="max-w-[70%] truncate font-medium">{s.name}</span>
                        <span className="tabular-nums text-muted-foreground">{s.count}</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                        <motion.div className="h-full rounded-full" style={{ background: C.sky }}
                          initial={{ width: 0 }} animate={{ width: `${(s.count / maxStaff) * 100}%` }} transition={{ duration: 0.8, delay: i * 0.05 }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ══ MAS'UL: XODIM QO'SHISH ══ */}
          {isOrgAdmin && (
            <div className="mb-6 rounded-2xl border border-border bg-card p-5">
              <div className="mb-3 flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10"><UserPlus className="h-4 w-4 text-primary" /></div>
                <p className="text-sm font-semibold">Xodim qo'shish</p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                <Input placeholder="Ism (ixtiyoriy)" value={newMemberName} onChange={(e) => setNewMemberName(e.target.value)} className="sm:max-w-[180px]" />
                <Input placeholder="+998901234567" value={newMemberPhone} onChange={(e) => setNewMemberPhone(e.target.value)} maxLength={13} className="sm:max-w-[170px]" />
                <Input placeholder="Fakultet/kafedra (ixtiyoriy)" value={newMemberDept} onChange={(e) => setNewMemberDept(e.target.value)} className="sm:max-w-[200px]" />
                <Button onClick={addMember} disabled={addingMember} className="gap-2">
                  {addingMember ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
                  Qo'shish
                </Button>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Xodim avval antiplagiat-edu.uz da shu telefon bilan ro'yxatdan o'tgan bo'lishi kerak.
              </p>
              {members.length > 0 && (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[640px] text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                        <th className="pb-2 pr-3 font-medium">Xodim</th>
                        <th className="pb-2 pr-3 font-medium">Bo'lim</th>
                        <th className="pb-2 pr-3 text-right font-medium">Ishlatdi</th>
                        <th className="pb-2 pr-3 font-medium">Limit (bo'sh = cheklovsiz)</th>
                        <th className="pb-2 font-medium"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {members.map((m) => (
                        <tr key={m.id} className="border-b border-border/50 last:border-0">
                          <td className="py-2.5 pr-3">
                            <p className="flex items-center gap-1.5 font-medium">
                              {m.role === "org_admin" && <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" />}
                              {m.full_name || m.phone || m.user_id.slice(0, 8)}
                            </p>
                            {m.full_name && m.phone && <p className="text-[10px] text-muted-foreground">{m.phone}</p>}
                          </td>
                          <td className="py-2.5 pr-3 text-muted-foreground">{m.department || "—"}</td>
                          <td className="py-2.5 pr-3 text-right tabular-nums">
                            <span className={m.quota_limit != null && m.quota_used >= m.quota_limit ? "font-bold text-red-600 dark:text-red-400" : ""}>
                              {m.quota_used}
                            </span>
                            {m.quota_limit != null && <span className="text-muted-foreground"> / {m.quota_limit}</span>}
                          </td>
                          <td className="py-2.5 pr-3">
                            <div className="flex items-center gap-1.5">
                              <Input
                                value={limitDrafts[m.id] ?? (m.quota_limit != null ? String(m.quota_limit) : "")}
                                onChange={(e) => setLimitDrafts((prev) => ({ ...prev, [m.id]: e.target.value.replace(/\D/g, "") }))}
                                placeholder="∞"
                                className="h-8 w-20 text-center text-sm"
                              />
                              <Button size="sm" variant="outline" className="h-8 px-2 text-xs" onClick={() => saveMemberLimit(m)}>
                                Saqlash
                              </Button>
                            </div>
                          </td>
                          <td className="py-2.5 text-right">
                            {m.user_id !== user?.id && (
                              <button onClick={() => removeMember(m)}
                                className="rounded-lg bg-red-500/10 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-500/20 dark:text-red-400">
                                Chiqarish
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ══ USTOZLAR TOPSHIRIQLARI — mas'ul nazorati ══ */}
          {isOrgAdmin && orgAssignments.length > 0 && (
            <div className="mb-6 rounded-2xl border border-border bg-card p-5">
              <div className="mb-4 flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-500/10">
                  <GraduationCap className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                </div>
                <p className="text-sm font-semibold">
                  Ustozlar topshiriqlari <span className="font-normal text-muted-foreground">({orgAssignments.length})</span>
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                      <th className="pb-2 pr-3 font-medium">Topshiriq</th>
                      <th className="pb-2 pr-3 font-medium">Ustoz</th>
                      <th className="pb-2 pr-3 font-medium">Guruh</th>
                      <th className="pb-2 pr-3 text-right font-medium">Ishlar</th>
                      <th className="pb-2 pr-3 font-medium">Muddat</th>
                      <th className="pb-2 font-medium">Holat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orgAssignments.map((a) => (
                      <tr key={a.id} className="border-b border-border/50 last:border-0">
                        <td className="max-w-[200px] truncate py-2.5 pr-3 font-medium">{a.title}</td>
                        <td className="py-2.5 pr-3 text-muted-foreground">{phoneMap[a.teacher_id] || "ustoz"}</td>
                        <td className="py-2.5 pr-3 text-muted-foreground">{a.group_name || "—"}</td>
                        <td className="py-2.5 pr-3 text-right font-semibold tabular-nums">{orgSubCounts[a.id] || 0}</td>
                        <td className="py-2.5 pr-3 text-xs text-muted-foreground">
                          {a.deadline ? new Date(a.deadline).toLocaleDateString("uz-UZ") : "—"}
                        </td>
                        <td className="py-2.5">
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${a.status === "active" ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-muted text-muted-foreground"}`}>
                            {a.status === "active" ? "Faol" : "Yopilgan"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ══ TEKSHIRUVLAR JADVALI + FILTRLAR ══ */}
          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 dark:bg-white/5"><GraduationCap className="h-4 w-4 text-slate-600 dark:text-slate-300" /></div>
                <p className="text-sm font-semibold">Tekshiruvlar tarixi <span className="font-normal text-muted-foreground">({filteredChecks.length})</span></p>
              </div>
              <div className="flex flex-wrap gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Qidirish…" className="h-9 w-40 pl-8 text-sm" />
                </div>
                <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}
                  className="h-9 rounded-md border border-border bg-background px-2 text-sm">
                  <option value="all">Barcha turlar</option>
                  {Object.entries(docTypeLabels).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
                </select>
              </div>
            </div>

            {filteredChecks.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                {checks.length === 0 ? "Hali tekshiruv qilinmagan" : "Filtrga mos tekshiruv topilmadi"}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs text-muted-foreground">
                      <th className="pb-2 pr-3 font-medium">Fayl</th>
                      <th className="pb-2 pr-3 font-medium">Tur</th>
                      <th className="pb-2 pr-3 font-medium">Tekshiruvchi</th>
                      <th className="pb-2 pr-3 text-right font-medium">Orig.</th>
                      <th className="pb-2 pr-3 text-right font-medium">AI</th>
                      <th className="pb-2 pr-3 font-medium">Sana</th>
                      <th className="pb-2 font-medium"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredChecks.slice(0, 100).map((c) => {
                      const orig = c.originality_percent;
                      const origCls = orig == null ? "text-muted-foreground" : orig >= 70 ? "text-emerald-600 dark:text-emerald-400" : orig >= 50 ? "text-amber-600 dark:text-amber-400" : "text-red-600 dark:text-red-400";
                      return (
                        <tr key={c.id} className="border-b border-border/60 last:border-0 hover:bg-muted/40">
                          <td className="max-w-[180px] truncate py-2.5 pr-3 font-medium">{c.file_name}</td>
                          <td className="py-2.5 pr-3 text-muted-foreground">{docTypeLabels[c.doc_type] || c.doc_type}</td>
                          <td className="max-w-[120px] truncate py-2.5 pr-3 text-muted-foreground">{phoneMap[c.user_id] || "xodim"}</td>
                          <td className={`py-2.5 pr-3 text-right font-semibold tabular-nums ${origCls}`}>{orig != null ? `${orig}%` : "—"}</td>
                          <td className="py-2.5 pr-3 text-right tabular-nums text-amber-600 dark:text-amber-400">{c.ai_percent != null ? `${c.ai_percent}%` : "—"}</td>
                          <td className="py-2.5 pr-3 text-xs text-muted-foreground">{new Date(c.created_at).toLocaleDateString("uz")}</td>
                          <td className="py-2.5 text-right">
                            <Link to={`/verify/${c.id}`} className="inline-flex rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary/20">
                              Ko'rish
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default UniversityPage;
