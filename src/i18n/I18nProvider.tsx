import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { dict, type Lang } from "./translations";

interface Ctx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
}

const I18nContext = createContext<Ctx>({ lang: "uz", setLang: () => {}, t: (k) => k });

const getInitial = (): Lang => {
  if (typeof window === "undefined") return "uz";
  const stored = localStorage.getItem("lang");
  if (stored === "ru" || stored === "uz") return stored;
  // Brauzer tili rus bo'lsa — rus, aks holda o'zbek (default)
  const nav = navigator.language?.toLowerCase() || "";
  return nav.startsWith("ru") ? "ru" : "uz";
};

export const I18nProvider = ({ children }: { children: React.ReactNode }) => {
  const [lang, setLangState] = useState<Lang>(getInitial);

  useEffect(() => {
    document.documentElement.setAttribute("lang", lang);
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try { localStorage.setItem("lang", l); } catch { /* noop */ }
  }, []);

  const t = useCallback(
    (key: string): string => {
      const table = dict[lang] || dict.uz;
      // Fallback: joriy til → o'zbek → kalitning o'zi
      return table[key] ?? dict.uz[key] ?? key;
    },
    [lang],
  );

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export const useI18n = () => useContext(I18nContext);
