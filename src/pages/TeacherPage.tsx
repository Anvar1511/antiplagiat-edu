import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  GraduationCap, Plus, Copy, Check, Loader2, Users, FileCheck,
  Clock, ChevronDown, ChevronUp, Download, ExternalLink, Link2,
  CheckCircle2, RotateCcw, XCircle, CalendarDays, Lock, Unlock,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useIsTeacher } from "@/hooks/useIsTeacher";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// Yangi RPC/jadvallar hali generatsiya qilingan tiplarda yo'q — loose wrapper.
// Talabalarga yuboriladigan havola HAR DOIM rasmiy domen bilan —
// Lovable preview'dan ochilganda ham lovable.app havolasi ketmasin.
const SITE_ORIGIN = "https://antiplagiat-edu.uz";

const sb = supabase as unknown as {
  rpc: (fn: string, args?: Record<string, unknown>) => Promise<{ data: unknown; error: { message?: string } | null }>;
  from: (table: string) => any;
};

interface Assignment {
  id: string;
  title: string;
  doc_type: string;
  group_name: string | null;
  deadline: string | null;
  code: string;
  max_attempts: number;
  show_result_to_student: boolean;
  status: string;
  created_at: string;
}

interface Submission {
  id: string;
  assignment_id: string;
  student_user_id: string | null;
  student_name: string;
  check_id: string | null;
  attempt: number;
  file_name: string | null;
  originality_percent: number | null;
  ai_percent: number | null;
  status: string;
  teacher_comment: string | null;
  created_at: string;
}

const docTypes = [
  { id: "course", label: "Kurs ishi" },
  { id: "diploma_graduate", label: "Bitiruv malakaviy ish" },
  { id: "diploma_master", label: "Magistrlik dissertatsiyasi" },
  { id: "essay", label: "Esse" },
  { id: "article", label: "Ilmiy maqola" },
  { id: "thesis", label: "Tezis" },
  { id: "other", label: "Boshqa" },
];
const docLabel = (id: string) => docTypes.find((d) => d.id === id)?.label || id;

const STATUS_META: Record<string, { label: string; cls: string }> = {
  submitted: { label: "Kutilmoqda", cls: "bg-muted text-muted-foreground" },
  accepted: { label: "Qabul qilindi", cls: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" },
  revision: { label: "Qayta ishlash", cls: "bg-amber-500/10 text-amber-700 dark:text-amber-300" },
  rejected: { label: "Rad etildi", cls: "bg-red-500/10 text-red-700 dark:text-red-300" },
};

const TeacherPage = () => {
  const { user, loading: authLoading } = useAuth();
  const { isTeacher, loading: teacherLoading, activate } = useIsTeacher();
  const navigate = useNavigate();
  const [activating, setActivating] = useState(false);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [subsByAssignment, setSubsByAssignment] = useState<Record<string, Submission[]>>({});
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [decidingId, setDecidingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: "", docType: "course", group: "", deadline: "", maxAttempts: "2", showResult: true,
  });

  useEffect(() => {
    if (!authLoading && !user) navigate("/login?redirect=/kabinet", { replace: true });
  }, [authLoading, user, navigate]);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data: aData, error: aErr } = await sb
        .from("assignments")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      if (aErr) {
        console.error("[assignments select]", aErr);
        toast.error(`Topshiriqlar ro'yxati yuklanmadi: ${(aErr as { message?: string }).message || "noma'lum xato"}`);
      }
      const list = (aData as Assignment[]) || [];
      setAssignments(list);
      if (list.length > 0) {
        const { data: sData } = await sb
          .from("assignment_submissions")
          .select("*")
          .in("assignment_id", list.map((a) => a.id))
          .order("created_at", { ascending: false })
          .limit(2000);
        const map: Record<string, Submission[]> = {};
        ((sData as Submission[]) || []).forEach((s) => {
          (map[s.assignment_id] ||= []).push(s);
        });
        setSubsByAssignment(map);
      }
    } catch (e) {
      console.warn("teacher load failed:", e);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { load(); }, [load]);

  const createAssignment = async () => {
    if (form.title.trim().length < 3) {
      toast.error("Topshiriq nomini kiriting (kamida 3 belgi)");
      return;
    }
    setCreating(true);
    try {
      const { data, error } = await sb.rpc("create_assignment", {
        _title: form.title.trim(),
        _doc_type: form.docType,
        _group_name: form.group.trim() || null,
        _deadline: form.deadline ? new Date(form.deadline + "T23:59:59").toISOString() : null,
        _max_attempts: Math.max(1, Math.min(10, parseInt(form.maxAttempts, 10) || 2)),
        _show_result: form.showResult,
      });
      if (error) throw new Error(error.message || "RPC xatosi");
      const r = data as { ok?: boolean; error?: string; code?: string };
      if (!r?.ok) {
        toast.error(r?.error === "auth_required" ? "Qayta tizimga kiring" : r?.error || "Yaratilmadi");
        return;
      }
      toast.success(`Topshiriq yaratildi — kod: ${r.code}`);
      // Optimistik qo'shamiz — ro'yxat select'i yiqilsa ham darhol ko'rinadi
      setAssignments((prev) => [{
        id: (r as { id?: string }).id || r.code!,
        title: form.title.trim(),
        doc_type: form.docType,
        group_name: form.group.trim() || null,
        deadline: form.deadline ? new Date(form.deadline + "T23:59:59").toISOString() : null,
        code: r.code!,
        max_attempts: Math.max(1, Math.min(10, parseInt(form.maxAttempts, 10) || 2)),
        show_result_to_student: form.showResult,
        status: "active",
        created_at: new Date().toISOString(),
      }, ...prev]);
      setShowForm(false);
      setForm({ title: "", docType: "course", group: "", deadline: "", maxAttempts: "2", showResult: true });
      load();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Xato";
      console.error("[create_assignment]", e);
      // Haqiqiy xatoni HAR DOIM ko'rsatamiz — faqat funksiya butunlay
      // topilmagan holatda (schema cache) migratsiya eslatmasini qo'shamiz.
      toast.error(/could not find the function/i.test(msg)
        ? `Topshiriq moduli serverda topilmadi (migratsiya kerak). Texnik: ${msg}`
        : msg);
    } finally {
      setCreating(false);
    }
  };

  const copyLink = async (code: string) => {
    const url = `${SITE_ORIGIN}/t/${code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
      toast.success("Havola nusxalandi — talabalarga yuboring");
    } catch {
      toast.error("Nusxalab bo'lmadi");
    }
  };

  // Guruhga tashlash uchun TAYYOR xabar — tarqatish ishqalanishini nolga tushiradi
  const copyShareMessage = async (a: Assignment) => {
    const url = `${SITE_ORIGIN}/t/${a.code}`;
    const deadline = a.deadline
      ? `\n⏰ Muddat: ${new Date(a.deadline).toLocaleDateString("uz-UZ", { day: "numeric", month: "long" })}`
      : "";
    const msg =
      `📚 «${a.title}» — antiplagiat tekshiruvi\n\n` +
      `Assalomu alaykum! Ishingizni quyidagi havola orqali yuklang:\n${url}\n\n` +
      `✅ To'lov shart emas — tekshiruv bepul\n` +
      `📊 Natijada originallik va AI foizi ko'rsatiladi${deadline}\n\n` +
      `Havolani bosing → ismingizni yozing → faylni yuklang. Tamom!`;
    try {
      await navigator.clipboard.writeText(msg);
      toast.success("Tayyor xabar nusxalandi — guruhga tashlang");
    } catch {
      toast.error("Nusxalab bo'lmadi");
    }
  };

  const toggleStatus = async (a: Assignment) => {
    const ns = a.status === "active" ? "closed" : "active";
    const { data } = await sb.rpc("set_assignment_status", { _assignment_id: a.id, _status: ns });
    if ((data as { ok?: boolean })?.ok) {
      setAssignments((prev) => prev.map((x) => x.id === a.id ? { ...x, status: ns } : x));
      toast.success(ns === "closed" ? "Topshiriq yopildi" : "Topshiriq ochildi");
    }
  };

  const decide = async (sub: Submission, status: "accepted" | "revision" | "rejected") => {
    let comment: string | null = null;
    if (status !== "accepted") {
      comment = window.prompt(status === "revision" ? "Qayta ishlash bo'yicha izoh (talaba ko'radi):" : "Rad etish sababi:") ?? null;
      if (comment === null) return; // bekor qilindi
    }
    setDecidingId(sub.id);
    try {
      const { data } = await sb.rpc("decide_submission", {
        _submission_id: sub.id, _status: status, _comment: comment,
      });
      if (!(data as { ok?: boolean })?.ok) {
        toast.error("Qaror saqlanmadi");
        return;
      }
      setSubsByAssignment((prev) => ({
        ...prev,
        [sub.assignment_id]: (prev[sub.assignment_id] || []).map((x) =>
          x.id === sub.id ? { ...x, status, teacher_comment: comment } : x),
      }));
      toast.success("Qaror saqlandi");
    } finally {
      setDecidingId(null);
    }
  };

  const exportCsv = (a: Assignment) => {
    const subs = subsByAssignment[a.id] || [];
    if (subs.length === 0) return;
    const rows = [
      ["№", "Talaba", "Fayl", "Originallik %", "AI %", "Urinish", "Holat", "Izoh", "Sana"],
      ...subs.map((s, i) => [
        String(i + 1), s.student_name, s.file_name || "-",
        String(s.originality_percent ?? "-"), String(s.ai_percent ?? "-"),
        String(s.attempt), STATUS_META[s.status]?.label || s.status,
        s.teacher_comment || "", new Date(s.created_at).toLocaleString("uz-UZ"),
      ]),
    ];
    const csv = rows.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${a.title}-natijalar.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const totals = useMemo(() => {
    const allSubs = Object.values(subsByAssignment).flat();
    return {
      assignments: assignments.length,
      submissions: allSubs.length,
      pending: allSubs.filter((s) => s.status === "submitted").length,
      accepted: allSubs.filter((s) => s.status === "accepted").length,
    };
  }, [assignments, subsByAssignment]);

  if (authLoading || teacherLoading || (loading && assignments.length === 0 && isTeacher)) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // ── Ustoz emas — faollashtirish oynasi ──
  if (user && !isTeacher) {
    return (
      <div className="flex min-h-screen flex-col">
        <SEO title="Ustoz kabineti — antiplagiat-edu.uz" description="Ustozlar uchun topshiriq va tekshiruv kabineti." path="/kabinet" noindex />
        <Navbar />
        <main className="flex flex-1 items-center justify-center py-16">
          <div className="container max-w-lg">
            <div className="rounded-2xl border border-border bg-card p-8 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
                <GraduationCap className="h-7 w-7 text-primary" />
              </div>
              <h1 className="mb-2 text-xl font-bold">Ustoz kabineti</h1>
              <p className="mb-6 text-sm leading-relaxed text-muted-foreground">
                Bu bo'lim <strong>ustozlar uchun</strong>: topshiriq yaratasiz, talabalar
                havola orqali ishini yuklaydi, natijalar sizga tushadi va siz qaror qo'yasiz.
                Talabalar tekshiruvi <strong>sizning kvotangizdan</strong> olinadi.
              </p>
              <Button
                size="lg"
                className="w-full gap-2"
                disabled={activating}
                onClick={async () => {
                  setActivating(true);
                  const ok = await activate();
                  setActivating(false);
                  if (ok) toast.success("Ustoz kabineti faollashtirildi!");
                  else toast.error("Faollashtirilmadi — set_teacher_flag migratsiyasi bazaga qo'llanganini tekshiring");
                }}
              >
                {activating ? <Loader2 className="h-5 w-5 animate-spin" /> : <GraduationCap className="h-5 w-5" />}
                Men ustozman — kabinetni faollashtirish
              </Button>
              <div className="mt-4 space-y-1.5 text-xs text-muted-foreground">
                <p>Kabinet quyidagilarda avtomatik ochiq bo'ladi:</p>
                <p>
                  <Link to="/ustoz" className="text-primary hover:underline">Ustoz tarifi</Link> obunachilariga ·{" "}
                  <Link to="/university" className="text-primary hover:underline">Universitet kabineti</Link> a'zolariga
                </p>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/50 dark:bg-transparent">
      <SEO title="Ustoz kabineti — antiplagiat-edu.uz" description="Topshiriqlar yarating, talabalar ishini qabul qiling va natijalarni boshqaring." path="/kabinet" noindex />
      <Navbar />
      <main className="flex-1 py-8">
        <div className="container max-w-5xl">
          {/* Sarlavha */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            className="mb-6 flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-sm">
                <GraduationCap className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight">Ustoz kabineti</h1>
                <p className="text-xs text-muted-foreground">
                  Topshiriq yarating → havolani talabalarga yuboring → natijalar shu yerda
                </p>
              </div>
            </div>
            <Button className="gap-2" onClick={() => setShowForm((v) => !v)}>
              <Plus className="h-4 w-4" />
              Yangi topshiriq
            </Button>
          </motion.div>

          {/* KPI */}
          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { icon: FileCheck, label: "Topshiriqlar", value: totals.assignments },
              { icon: Users, label: "Topshirilgan ishlar", value: totals.submissions },
              { icon: Clock, label: "Qaror kutmoqda", value: totals.pending },
              { icon: CheckCircle2, label: "Qabul qilingan", value: totals.accepted },
            ].map((k, i) => (
              <div key={i} className="rounded-2xl border border-border bg-card p-4">
                <k.icon className="mb-2 h-4 w-4 text-primary" />
                <p className="text-2xl font-bold tabular-nums">{k.value}</p>
                <p className="text-[11px] text-muted-foreground">{k.label}</p>
              </div>
            ))}
          </div>

          {/* Yangi topshiriq formasi */}
          {showForm && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
              className="mb-6 overflow-hidden rounded-2xl border-2 border-primary/30 bg-card p-5">
              <h2 className="mb-4 font-semibold">Yangi topshiriq</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium">Topshiriq nomi *</label>
                  <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Masalan: Kurs ishi — Iqtisodiyot nazariyasi" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Hujjat turi</label>
                  <select value={form.docType} onChange={(e) => setForm({ ...form, docType: e.target.value })}
                    className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm">
                    {docTypes.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Guruh (ixtiyoriy)</label>
                  <Input value={form.group} onChange={(e) => setForm({ ...form, group: e.target.value })} placeholder="IQ-21" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Muddat (ixtiyoriy)</label>
                  <Input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Har talabaga urinishlar</label>
                  <select value={form.maxAttempts} onChange={(e) => setForm({ ...form, maxAttempts: e.target.value })}
                    className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm">
                    {[1, 2, 3, 5].map((n) => <option key={n} value={n}>{n} ta</option>)}
                  </select>
                </div>
                <div className="sm:col-span-2 flex items-center gap-2">
                  <input id="showRes" type="checkbox" checked={form.showResult}
                    onChange={(e) => setForm({ ...form, showResult: e.target.checked })} className="h-4 w-4" />
                  <label htmlFor="showRes" className="text-sm">Talaba o'z natijasini (foizlarni) ko'rsin</label>
                </div>
              </div>
              <div className="mt-4 flex gap-2">
                <Button onClick={createAssignment} disabled={creating} className="gap-2">
                  {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                  Yaratish
                </Button>
                <Button variant="outline" onClick={() => setShowForm(false)}>Bekor qilish</Button>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                💡 Talabalar tekshiruvi <strong>sizning kvotangizdan</strong> olinadi (universitet kvotasi
                yoki Ustoz tarifi/kreditlaringiz). Talaba hech narsa to'lamaydi.
              </p>
            </motion.div>
          )}

          {/* Topshiriqlar ro'yxati */}
          {assignments.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-12 text-center">
              <GraduationCap className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
              <p className="mb-1 font-medium">Hali topshiriq yo'q</p>
              <p className="mb-5 text-sm text-muted-foreground">
                Birinchi topshiriqni yarating — talabalarga havola yuboriladi va barcha ishlar shu yerga tushadi.
              </p>
              <Button onClick={() => setShowForm(true)} className="gap-2">
                <Plus className="h-4 w-4" />
                Birinchi topshiriqni yaratish
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {assignments.map((a) => {
                const subs = subsByAssignment[a.id] || [];
                const open = expanded === a.id;
                const expired = a.deadline && new Date(a.deadline) < new Date();
                return (
                  <div key={a.id} className="rounded-2xl border border-border bg-card">
                    {/* Topshiriq sarlavhasi */}
                    <div className="flex flex-col gap-3 p-5 lg:flex-row lg:items-center lg:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold">{a.title}</h3>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${a.status === "active" && !expired ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-muted text-muted-foreground"}`}>
                            {a.status === "closed" ? "Yopilgan" : expired ? "Muddati tugagan" : "Faol"}
                          </span>
                        </div>
                        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          <span>{docLabel(a.doc_type)}</span>
                          {a.group_name && <span>· {a.group_name}</span>}
                          {a.deadline && (
                            <span className="inline-flex items-center gap-1">
                              <CalendarDays className="h-3 w-3" />
                              {new Date(a.deadline).toLocaleDateString("uz-UZ")}
                            </span>
                          )}
                          <span>· {subs.length} ta ish</span>
                          {subs.filter((s) => s.status === "submitted").length > 0 && (
                            <span className="font-semibold text-amber-600 dark:text-amber-400">
                              · {subs.filter((s) => s.status === "submitted").length} ta qaror kutmoqda
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => copyLink(a.code)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10"
                          title="Talabalar uchun havolani nusxalash"
                        >
                          {copiedCode === a.code ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
                          /t/{a.code}
                        </button>
                        <button
                          onClick={() => copyShareMessage(a)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20"
                          title="Guruhga tashlash uchun tayyor xabarni nusxalash"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Tayyor xabar
                        </button>
                        <Button size="sm" variant="outline" className="gap-1" onClick={() => exportCsv(a)} disabled={subs.length === 0}>
                          <Download className="h-3.5 w-3.5" /> CSV
                        </Button>
                        <Button size="sm" variant="ghost" className="gap-1" onClick={() => toggleStatus(a)}>
                          {a.status === "active" ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                          {a.status === "active" ? "Yopish" : "Ochish"}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setExpanded(open ? null : a.id)}>
                          {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </Button>
                      </div>
                    </div>

                    {/* Javoblar jadvali */}
                    {open && (
                      <div className="border-t border-border p-5 pt-4">
                        {subs.length === 0 ? (
                          <p className="py-6 text-center text-sm text-muted-foreground">
                            Hali hech kim topshirmagan. Havolani talabalarga yuboring:{" "}
                            <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{SITE_ORIGIN}/t/{a.code}</code>
                          </p>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="w-full min-w-[640px] text-sm">
                              <thead>
                                <tr className="border-b border-border text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                                  <th className="pb-2 pr-3 font-medium">Talaba</th>
                                  <th className="pb-2 pr-3 font-medium">Fayl</th>
                                  <th className="pb-2 pr-3 text-right font-medium">Orig.</th>
                                  <th className="pb-2 pr-3 text-right font-medium">AI</th>
                                  <th className="pb-2 pr-3 text-center font-medium">Urinish</th>
                                  <th className="pb-2 pr-3 font-medium">Holat</th>
                                  <th className="pb-2 font-medium">Amallar</th>
                                </tr>
                              </thead>
                              <tbody>
                                {subs.map((s) => {
                                  const meta = STATUS_META[s.status] || STATUS_META.submitted;
                                  const orig = s.originality_percent;
                                  const origCls = orig == null ? "" : orig >= 70 ? "text-emerald-600 dark:text-emerald-400" : orig >= 50 ? "text-amber-600 dark:text-amber-400" : "text-red-600 dark:text-red-400";
                                  return (
                                    <tr key={s.id} className="border-b border-border/50 last:border-0">
                                      <td className="py-2.5 pr-3">
                                        <p className="font-medium">{s.student_name}</p>
                                        <p className="text-[10px] text-muted-foreground">{new Date(s.created_at).toLocaleString("uz-UZ")}</p>
                                      </td>
                                      <td className="max-w-[140px] truncate py-2.5 pr-3 text-muted-foreground">{s.file_name || "—"}</td>
                                      <td className={`py-2.5 pr-3 text-right font-semibold tabular-nums ${origCls}`}>{orig != null ? `${orig}%` : "—"}</td>
                                      <td className="py-2.5 pr-3 text-right tabular-nums text-amber-600 dark:text-amber-400">{s.ai_percent != null ? `${s.ai_percent}%` : "—"}</td>
                                      <td className="py-2.5 pr-3 text-center tabular-nums text-muted-foreground">{s.attempt}/{a.max_attempts}</td>
                                      <td className="py-2.5 pr-3">
                                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${meta.cls}`}>{meta.label}</span>
                                        {s.teacher_comment && <p className="mt-0.5 max-w-[160px] truncate text-[10px] text-muted-foreground" title={s.teacher_comment}>💬 {s.teacher_comment}</p>}
                                      </td>
                                      <td className="py-2.5">
                                        <div className="flex items-center gap-1">
                                          {s.check_id && (
                                            <Link to={`/verify/${s.check_id}`} target="_blank"
                                              className="rounded-lg bg-primary/10 p-1.5 text-primary hover:bg-primary/20" title="Hisobotni ko'rish">
                                              <ExternalLink className="h-3.5 w-3.5" />
                                            </Link>
                                          )}
                                          <button onClick={() => decide(s, "accepted")} disabled={decidingId === s.id}
                                            className="rounded-lg bg-emerald-500/10 p-1.5 text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-400" title="Qabul qilish">
                                            <CheckCircle2 className="h-3.5 w-3.5" />
                                          </button>
                                          <button onClick={() => decide(s, "revision")} disabled={decidingId === s.id}
                                            className="rounded-lg bg-amber-500/10 p-1.5 text-amber-600 hover:bg-amber-500/20 dark:text-amber-400" title="Qayta ishlashga yuborish">
                                            <RotateCcw className="h-3.5 w-3.5" />
                                          </button>
                                          <button onClick={() => decide(s, "rejected")} disabled={decidingId === s.id}
                                            className="rounded-lg bg-red-500/10 p-1.5 text-red-600 hover:bg-red-500/20 dark:text-red-400" title="Rad etish">
                                            <XCircle className="h-3.5 w-3.5" />
                                          </button>
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default TeacherPage;
