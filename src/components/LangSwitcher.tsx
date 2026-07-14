import { useI18n } from "@/i18n/I18nProvider";

// UZ | RU | EN tili almashtirgichi — kompakt segment
const LangSwitcher = () => {
  const { lang, setLang } = useI18n();
  return (
    <div className="inline-flex overflow-hidden rounded-full border border-border text-xs font-semibold">
      {(["uz", "ru", "en"] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          className={`px-2.5 py-1 uppercase transition-colors ${
            lang === l
              ? "bg-primary text-primary-foreground"
              : "bg-background text-muted-foreground hover:text-foreground"
          }`}
          aria-pressed={lang === l}
        >
          {l}
        </button>
      ))}
    </div>
  );
};

export default LangSwitcher;
