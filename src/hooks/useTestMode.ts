import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const useTestMode = () => {
  const [testMode, setTestMode] = useState<boolean>(true);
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
          setTestMode(data?.value === true);
          setLoading(false);
        }
      });
    return () => { mounted = false; };
  }, []);

  return { testMode, loading };
};
