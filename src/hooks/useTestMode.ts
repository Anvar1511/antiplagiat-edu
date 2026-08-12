import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";

export const useTestMode = () => {
  const { user } = useAuth();
  const { isAdmin, loading: adminLoading } = useIsAdmin();
  const [dbTestMode, setDbTestMode] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    supabase
      .from("app_settings")
      .select("value")
      .eq("key", "test_mode")
      .maybeSingle()
      .then(({ data }) => {
        if (mounted) {
          setDbTestMode(data?.value === true);
          setLoading(false);
        }
      });
    return () => { mounted = false; };
  }, []);

  // Admins always get free checks regardless of the global test mode
  const testMode = isAdmin || dbTestMode;
  return { testMode, loading: loading || adminLoading, isAdmin };
};
