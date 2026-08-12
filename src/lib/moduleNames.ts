import type { Lang } from "@/i18n/translations";

// Server (edge) qidiruv modul nomlarini o'zbekchadan ru/en ga o'giradi.
// Muhim: DB'da saqlangan eski hisobotlar ham o'zbekcha modul nomlari bilan yozilgan,
// shuning uchun lokализация mijoz tomonida, saqlangan o'zbekcha satr bo'yicha amalga oshiriladi.
// Yangi til qo'shsa — bu jadvalga ustun qo'shiladi (edge/DB o'zgarmaydi).

type ModuleTr = { ru: string; en: string };

const MODULE_MAP: Record<string, ModuleTr> = {
  "Xalqaro ilmiy maqolalar": { ru: "Международные научные статьи", en: "International academic articles" },
  "Akademik tadqiqotlar grafi": { ru: "Граф академических исследований", en: "Academic research graph" },
  "AI-asoslangan ilmiy bazasi": { ru: "Научная база на основе ИИ", en: "AI-powered scholarly database" },
  "Ilmiy preprintlar (fizika, matematika, IT)": { ru: "Научные препринты (физика, математика, ИТ)", en: "Scientific preprints (physics, math, IT)" },
  "CyberLeninka (rus akademik bazasi)": { ru: "CyberLeninka (русская академическая база)", en: "CyberLeninka (Russian academic database)" },
  "Tibbiyot va biologiya bazasi": { ru: "База по медицине и биологии", en: "Medicine and biology database" },
  "Ochiq kirish jurnallar": { ru: "Журналы открытого доступа", en: "Open-access journals" },
  "Raqamli kitoblar va nashrlar": { ru: "Цифровые книги и издания", en: "Digital books and publications" },
  "Tarixiy va arxiv hujjatlar": { ru: "Исторические и архивные документы", en: "Historical and archival documents" },
  "Yevropa biotibbiyot bazasi": { ru: "Европейская биомедицинская база", en: "European biomedical database" },
  "Ichki baza — talaba ishlari to'plami": { ru: "Внутренняя база — коллекция студенческих работ", en: "Internal database — student works collection" },
  "Ichki fingerprint bazasi": { ru: "Внутренняя база отпечатков", en: "Internal fingerprint database" },
  "Ichki fingerprint bazasi (oldingi tekshiruvlar)": { ru: "Внутренняя база отпечатков (прошлые проверки)", en: "Internal fingerprint database (past checks)" },
  "Shablon iboralar moduli": { ru: "Модуль шаблонных фраз", en: "Template-phrase module" },
  "Iqtibos aniqlash moduli": { ru: "Модуль обнаружения цитат", en: "Citation-detection module" },
  // Report ichidagi ichki tahlil manbasi
  "Ichki tahlil": { ru: "Внутренний анализ", en: "Internal analysis" },
  "Ichki tahlil modullari bo'yicha aniqlangan moslik": { ru: "Совпадение, выявленное модулями внутреннего анализа", en: "Match detected by internal analysis modules" },
  "Shablon, stilometriya, obfuskatsiya yoki fingerprint modullari": { ru: "Модули шаблонов, стилометрии, обфускации или отпечатков", en: "Template, stylometry, obfuscation or fingerprint modules" },
};

const PARAPHRASE = { uz: "parafraza", ru: "парафраз", en: "paraphrase" };

// Wikipedia XX ensiklopediyasi
const reWiki = /^Wikipedia\s+([A-Za-z]{2,3})\s+ensiklopediyasi$/;
// Tarjima plagiati (rus|ingliz manbadan)
const reTrans = /^Tarjima plagiati \((rus|ingliz) manbadan\)$/;

export const localizeModuleName = (name: string | undefined, lang: Lang): string => {
  if (!name) return "";
  if (lang === "uz") return name;

  // 1) To'g'ridan-to'g'ri mos kelish
  const hit = MODULE_MAP[name];
  if (hit) return hit[lang];

  // 2) "... (parafraza)" qo'shimchasi — bazani rekursiv o'giramiz
  const paraSuffix = ` (${PARAPHRASE.uz})`;
  if (name.endsWith(paraSuffix)) {
    const base = name.slice(0, -paraSuffix.length);
    return `${localizeModuleName(base, lang)} (${PARAPHRASE[lang]})`;
  }

  // 3) Wikipedia XX ensiklopediyasi
  const w = name.match(reWiki);
  if (w) {
    const code = w[1].toUpperCase();
    return lang === "ru" ? `Википедия ${code} (энциклопедия)` : `Wikipedia ${code} encyclopedia`;
  }

  // 4) Tarjima plagiati (rus|ingliz manbadan)
  const t = name.match(reTrans);
  if (t) {
    const isRu = t[1] === "rus";
    if (lang === "ru") return `Плагиат через перевод (${isRu ? "из русского источника" : "из английского источника"})`;
    return `Translation plagiarism (${isRu ? "from Russian source" : "from English source"})`;
  }

  // 5) Noma'lum — o'zbekcha holida qaytaramiz (xavfsiz zaxira)
  return name;
};
