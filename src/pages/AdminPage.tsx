import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { Loader2, Users, FileCheck, DollarSign, Settings, Ban, ShieldCheck, ExternalLink, Eye, Crown, Sparkles } from "lucide-react";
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
}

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
  const [checks, setChecks] = useState<CheckRow[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [tab, setTab] = useState<"stats" | "checks" | "users" | "settings">("stats");
  const [userFilter, setUserFilter] = useState<string | null>(null);
  const [checkSearch, setCheckSearch] = useState("");

  useEffect(() => {
    if (!isAdmin) return;
    loadData();
  }, [isAdmin]);

  const loadData = async () => {
    const [profilesRes, checksRes, settingsRes, bannedRes] = await Promise.all([
      supabase.from("profiles").select("user_id, phone, created_at"),
      supabase.from("check_history").select("*").order("created_at", { ascending: false }),
      supabase.from("app_settings").select("*"),
      supabase.from("banned_users").select("user_id"),
    ]);

    const profiles = profilesRes.data || [];
    const allChecks = checksRes.data || [];
    const banned = new Set((bannedRes.data || []).map((b) => b.user_id));

    const today = new Date(); today.setHours(0, 0, 0, 0);
    const todayChecks = allChecks.filter((c) => new Date(c.created_at) >= today).length;
    const totalRevenue = allChecks.reduce((sum, c) => sum + (c.price || 0), 0);

    setStats({
      totalUsers: profiles.length,
      totalChecks: allChecks.length,
      totalRevenue,
      todayChecks,
    });
    setChecks(allChecks);
    setUsers(profiles.map((p) => ({
      user_id: p.user_id,
      phone: p.phone,
      created_at: p.created_at,
      banned: banned.has(p.user_id),
      checks_count: allChecks.filter((c) => c.user_id === p.user_id).length,
    })));

    const settingsMap = new Map((settingsRes.data || []).map((s) => [s.key, s.value]));
    setTestMode(settingsMap.get("test_mode") === true);
    if (settingsMap.get("prices")) setPrices(settingsMap.get("prices") as Record<string, number>);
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
    toast({ title: `✅ ${label} obunasi ${days} kunga berildi` });
  };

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
              { id: "stats", label: "Statistika", icon: DollarSign },
              { id: "checks", label: "Tekshiruvlar", icon: FileCheck },
              { id: "users", label: "Foydalanuvchilar", icon: Users },
              { id: "settings", label: "Sozlamalar", icon: Settings },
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
              </button>
            ))}
          </div>

          {tab === "stats" && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="Foydalanuvchilar" value={stats.totalUsers} icon={Users} />
              <StatCard label="Jami tekshiruvlar" value={stats.totalChecks} icon={FileCheck} />
              <StatCard label="Bugungi tekshiruvlar" value={stats.todayChecks} icon={FileCheck} />
              <StatCard label="Jami daromad" value={`${stats.totalRevenue.toLocaleString()} so'm`} icon={DollarSign} />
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
            <div className="rounded-xl border border-border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Telefon</TableHead>
                    <TableHead>Tekshiruvlar</TableHead>
                    <TableHead>Ro'yxatdan o'tgan</TableHead>
                    <TableHead>Holat</TableHead>
                    <TableHead className="text-right">Amallar</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">Foydalanuvchilar yo'q</TableCell></TableRow>
                  ) : users.map((u) => (
                    <TableRow key={u.user_id}>
                      <TableCell>{u.phone || "—"}</TableCell>
                      <TableCell>{u.checks_count}</TableCell>
                      <TableCell>{new Date(u.created_at).toLocaleDateString("uz-UZ")}</TableCell>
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
                            Ustoz (30 kun)
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-amber-500/40 text-amber-600 hover:bg-amber-500/5"
                            onClick={() => grantSubscription(u.user_id, "yearly")}
                          >
                            <Crown className="h-3 w-3 mr-1" />
                            PRO (365 kun)
                          </Button>
                          <Button
                            size="sm"
                            variant={u.banned ? "outline" : "destructive"}
                            onClick={() => toggleBan(u.user_id, u.banned)}
                          >
                            <Ban className="h-3 w-3 mr-1" />
                            {u.banned ? "Blokdan chiqarish" : "Bloklash"}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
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
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

const StatCard = ({ label, value, icon: Icon }: { label: string; value: string | number; icon: React.ElementType }) => (
  <div className="rounded-xl border border-border p-6">
    <div className="flex items-center justify-between mb-2">
      <span className="text-sm text-muted-foreground">{label}</span>
      <Icon className="h-4 w-4 text-muted-foreground" />
    </div>
    <p className="text-2xl font-bold">{value}</p>
  </div>
);

export default AdminPage;
