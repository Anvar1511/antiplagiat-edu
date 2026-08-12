import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

// Ustoz kabineti kimga ochiq:
//  1) profiles.is_teacher = true (registratsiyada yoki kabinetda faollashtirgan)
//  2) faol Ustoz obunasi (teacher/yearly)
//  3) universitet kabineti a'zosi
export function useIsTeacher() {
  const { user } = useAuth();
  const [isTeacher, setIsTeacher] = useState(false);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!user) {
      setIsTeacher(false);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [profRes, orgRes] = await Promise.all([
        supabase
          .from("profiles")
          .select("is_teacher, subscription_tier, subscription_expires_at")
          .eq("user_id", user.id)
          .maybeSingle(),
        (supabase.rpc as unknown as (fn: string) => Promise<{ data: unknown }>)("my_organizations"),
      ]);
      const p = profRes.data as {
        is_teacher?: boolean;
        subscription_tier?: string | null;
        subscription_expires_at?: string | null;
      } | null;
      const flag = !!p?.is_teacher;
      const subActive =
        !!p?.subscription_expires_at &&
        new Date(p.subscription_expires_at).getTime() > Date.now();
      const orgMember = Array.isArray(orgRes.data) && orgRes.data.length > 0;
      setIsTeacher(flag || subActive || orgMember);
    } catch {
      setIsTeacher(false);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { refresh(); }, [refresh]);

  // Kabinetni o'zi faollashtirish ("Men ustozman")
  const activate = useCallback(async (): Promise<boolean> => {
    try {
      const { data } = await (supabase.rpc as unknown as (fn: string, a: Record<string, unknown>) => Promise<{ data: unknown }>)(
        "set_teacher_flag",
        { _is_teacher: true },
      );
      if ((data as { ok?: boolean })?.ok) {
        setIsTeacher(true);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  return { isTeacher, loading, refresh, activate };
}
