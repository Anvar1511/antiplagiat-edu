import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

// Yorug'/qorong'u rejim almashtirgichi.
// localStorage("theme") > tizim sozlamasi tartibida aniqlanadi,
// <html> elementiga .dark klassi qo'yiladi (tailwind darkMode:"class").

const getInitialDark = (): boolean => {
  if (typeof window === "undefined") return false;
  const stored = localStorage.getItem("theme");
  if (stored === "dark") return true;
  if (stored === "light") return false;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
};

export const applyTheme = (dark: boolean) => {
  document.documentElement.classList.toggle("dark", dark);
  // Brauzer UI (address bar) rangi ham mos bo'lsin
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", dark ? "#0b1220" : "#3B82F6");
};

const ThemeToggle = () => {
  const [dark, setDark] = useState(getInitialDark);

  useEffect(() => {
    applyTheme(dark);
  }, [dark]);

  const toggle = () => {
    setDark((d) => {
      const nd = !d;
      localStorage.setItem("theme", nd ? "dark" : "light");
      return nd;
    });
  };

  return (
    <button
      onClick={toggle}
      aria-label={dark ? "Yorug' rejimga o'tish" : "Qorong'u rejimga o'tish"}
      title={dark ? "Yorug' rejim" : "Qorong'u rejim"}
      className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
    >
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
};

export default ThemeToggle;
