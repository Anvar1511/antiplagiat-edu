import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FileText, Clock, Eye } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

interface CheckRecord {
  id: string;
  file_name: string;
  doc_type: string;
  originality_percent: number | null;
  ai_percent: number | null;
  price: number;
  created_at: string;
}

const docTypeLabels: Record<string, string> = {
  course: "Kurs ishi",
  diploma: "Diplom / Dissertatsiya",
  other: "Boshqa",
};

const HistoryPage = () => {
  const { user } = useAuth();
  const [checks, setChecks] = useState<CheckRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("check_history")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setChecks(data ?? []);
        setLoading(false);
      });
  }, [user]);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 py-12">
        <div className="container max-w-2xl">
          <h1 className="mb-8 text-2xl font-bold text-center">Tekshiruvlar tarixi</h1>

          {loading ? (
            <div className="text-center text-muted-foreground py-12">Yuklanmoqda...</div>
          ) : checks.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="rounded-xl border border-border p-12 text-center"
            >
              <Clock className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
              <p className="text-muted-foreground">Hali tekshiruvlar yo'q</p>
            </motion.div>
          ) : (
            <div className="space-y-3">
              {checks.map((c) => (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center justify-between rounded-xl border border-border p-4 hover:border-primary/50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="h-5 w-5 shrink-0 text-primary" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{c.file_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {docTypeLabels[c.doc_type] || c.doc_type} · {new Date(c.created_at).toLocaleDateString("uz")}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    {c.originality_percent !== null && (
                      <div className="text-right">
                        <p className="text-sm font-semibold text-primary">{c.originality_percent}%</p>
                        <p className="text-xs text-muted-foreground">original</p>
                      </div>
                    )}
                    <div className="text-right">
                      <p className="text-sm font-medium">{c.price.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">UZS</p>
                    </div>
                    <Link
                      to={`/verify/${c.id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-xs font-medium text-primary-foreground hover:opacity-90"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Ko'rish
                    </Link>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default HistoryPage;
