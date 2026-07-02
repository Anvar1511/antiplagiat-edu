import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Building2, Users, FileCheck, Clock, TrendingUp, Loader2,
  UserPlus, Download, ShieldCheck, ArrowRight, AlertCircle,
} from "lucide-react";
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
}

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
  const [addingMember, setAddingMember] = useState(false);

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
          .select("id, user_id, role, phone, full_name")
          .eq("org_id", orgId),
      ]);
      if (dashRes.data && (dashRes.data as unknown as OrgDashboard).ok) {
        setDashboard(dashRes.data as unknown as OrgDashboard);
      }
      setChecks(((checksRes.data as unknown) as OrgCheck[]) || []);
      const mem = ((membersRes.data as unknown) as OrgMember[]) || [];
      setMembers(mem);
      // user_id → telefon xaritasi (tekshiruvchini ko'rsatish uchun)
      const map: Record<string, string> = {};
      mem.forEach((m) => { if (m.phone) map[m.user_id] = m.phone; });
      setPhoneMap(map);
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
      });
      if (error) throw error;
      const r = data as { ok?: boolean; error?: string; hint?: string };
      if (!r?.ok) {
        toast.error(r?.hint || r?.error || "Xodim qo'shilmadi");
        return;
      }
      toast.success("Xodim qo'shildi");
      setNewMemberPhone("+998");
      setNewMemberName("");
      loadDashboard(selectedOrg);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Xato");
    } finally {
      setAddingMember(false);
    }
  };

  const exportCsv = () => {
    if (checks.length === 0) return;
    const rows = [
      ["№", "Fayl nomi", "Tur", "Originallik %", "AI %", "Tekshiruvchi", "Sana"],
      ...checks.map((c, i) => [
        String(i + 1),
        c.file_name,
        c.doc_type,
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

  const docTypeLabels: Record<string, string> = {
    course: "Kurs ishi", diploma_graduate: "BMI", diploma_master: "Magistrlik",
    essay: "Esse", article: "Maqola", thesis: "Tezis", other: "Boshqa",
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Foydalanuvchi hech qanday tashkilotga a'zo emas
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
                <li className="flex gap-2"><ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" /> Yagona kabinet — barcha tekshiruvlar va umumiy hisobot</li>
                <li className="flex gap-2"><ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" /> Chakana narxdan 50% chegirma (13,500 so'm/tekshiruv)</li>
              </ul>
            </div>
            <a href="https://t.me/antiplagiat_supportbot" target="_blank" rel="noopener noreferrer">
              <Button size="lg" className="gap-2">
                Shartnoma uchun bog'lanish
                <ArrowRight className="h-4 w-4" />
              </Button>
            </a>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const usedPct = dashboard ? Math.round((dashboard.checks_used / Math.max(1, dashboard.check_quota)) * 100) : 0;

  return (
    <div className="min-h-screen flex flex-col">
      <SEO title="Universitet kabineti — antiplagiat-edu.uz" description="Oliy ta'lim muassasalari uchun yagona tekshiruv kabineti." path="/university" />
      <Navbar />
      <main className="flex-1 py-8">
        <div className="container max-w-5xl">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            {/* Sarlavha + tashkilot tanlash */}
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                  <Building2 className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h1 className="text-xl font-bold">{dashboard?.name || "Universitet kabineti"}</h1>
                  <p className="text-xs text-muted-foreground">
                    {isOrgAdmin ? "Mas'ul xodim" : "Xodim"} · {dashboard?.member_count ?? 0} ta a'zo
                  </p>
                </div>
              </div>
              {orgs.length > 1 && (
                <select
                  value={selectedOrg ?? ""}
                  onChange={(e) => setSelectedOrg(e.target.value)}
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
                >
                  {orgs.map((o) => (
                    <option key={o.org_id} value={o.org_id}>{o.name}</option>
                  ))}
                </select>
              )}
            </div>

            {dashboard?.is_expired && (
              <div className="mb-6 flex items-center gap-2 rounded-xl border-2 border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
                <AlertCircle className="h-5 w-5 shrink-0" />
                Shartnoma muddati tugagan ({fmtDate(dashboard.expires_at)}). Yangilash uchun support bilan bog'laning: @antiplagiat_supportbot
              </div>
            )}

            {/* Statistika kartochkalari */}
            <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-border bg-card p-5">
                <div className="flex items-center gap-2 mb-2 text-muted-foreground">
                  <Users className="h-4 w-4" />
                  <span className="text-xs">Talabalar</span>
                </div>
                <p className="text-3xl font-bold">{dashboard?.student_count ?? 0}</p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-5">
                <div className="flex items-center gap-2 mb-2 text-muted-foreground">
                  <FileCheck className="h-4 w-4" />
                  <span className="text-xs">Jami kvota</span>
                </div>
                <p className="text-3xl font-bold text-primary">{dashboard?.check_quota ?? 0}</p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-5">
                <div className="flex items-center gap-2 mb-2 text-muted-foreground">
                  <TrendingUp className="h-4 w-4" />
                  <span className="text-xs">Ishlatilgan</span>
                </div>
                <p className="text-3xl font-bold text-amber-600 dark:text-amber-400">{dashboard?.checks_used ?? 0}</p>
                <div className="mt-2 h-1.5 rounded-full bg-muted overflow-hidden">
                  <div className="h-full bg-amber-500" style={{ width: `${usedPct}%` }} />
                </div>
              </div>
              <div className="rounded-2xl border border-border bg-card p-5">
                <div className="flex items-center gap-2 mb-2 text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  <span className="text-xs">Qolgan</span>
                </div>
                <p className="text-3xl font-bold text-green-600 dark:text-green-400">{dashboard?.checks_remaining ?? 0}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">Muddat: {fmtDate(dashboard?.expires_at ?? null)}</p>
              </div>
            </div>

            {/* Yangi tekshiruv tugmasi */}
            <div className="mb-6 flex flex-wrap gap-3">
              <Link to="/check">
                <Button size="lg" className="gap-2" disabled={dashboard?.checks_remaining === 0 || dashboard?.is_expired}>
                  <FileCheck className="h-5 w-5" />
                  Yangi tekshiruv (kvotadan)
                </Button>
              </Link>
              <Button size="lg" variant="outline" className="gap-2" onClick={exportCsv} disabled={checks.length === 0}>
                <Download className="h-5 w-5" />
                Umumiy hisobot (CSV)
              </Button>
            </div>

            {/* Mas'ul xodim: xodim qo'shish */}
            {isOrgAdmin && (
              <div className="mb-6 rounded-2xl border border-border bg-card p-5">
                <div className="flex items-center gap-2 mb-3">
                  <UserPlus className="h-4 w-4 text-primary" />
                  <h2 className="font-semibold text-sm">Xodim qo'shish</h2>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input placeholder="Ism (ixtiyoriy)" value={newMemberName} onChange={(e) => setNewMemberName(e.target.value)} className="sm:max-w-[200px]" />
                  <Input placeholder="+998901234567" value={newMemberPhone} onChange={(e) => setNewMemberPhone(e.target.value)} maxLength={13} className="sm:max-w-[200px]" />
                  <Button onClick={addMember} disabled={addingMember} className="gap-2">
                    {addingMember ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
                    Qo'shish
                  </Button>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  Xodim avval antiplagiat-edu.uz da shu telefon bilan ro'yxatdan o'tgan bo'lishi kerak.
                </p>
                {members.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {members.map((m) => (
                      <span key={m.id} className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs">
                        {m.role === "org_admin" && <ShieldCheck className="h-3 w-3 text-primary" />}
                        {m.full_name || m.phone || m.user_id.slice(0, 8)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tekshiruvlar ro'yxati */}
            <div className="rounded-2xl border border-border bg-card p-5">
              <h2 className="font-semibold mb-4">Tekshiruvlar tarixi ({checks.length})</h2>
              {checks.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">Hali tekshiruv qilinmagan</p>
              ) : (
                <div className="space-y-2">
                  {checks.slice(0, 100).map((c) => (
                    <div key={c.id} className="flex items-center justify-between gap-3 rounded-lg border border-border p-3 text-sm">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{c.file_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {docTypeLabels[c.doc_type] || c.doc_type} · {phoneMap[c.user_id] || "xodim"} · {new Date(c.created_at).toLocaleDateString("uz")}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        {c.originality_percent !== null && (
                          <div className="text-right">
                            <p className="text-sm font-semibold text-primary">{c.originality_percent}%</p>
                            <p className="text-[10px] text-muted-foreground">original</p>
                          </div>
                        )}
                        {c.ai_percent !== null && (
                          <div className="text-right">
                            <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">{c.ai_percent}%</p>
                            <p className="text-[10px] text-muted-foreground">AI</p>
                          </div>
                        )}
                        <Link to={`/verify/${c.id}`} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90">
                          Ko'rish
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default UniversityPage;
