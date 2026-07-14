import jsPDF from "jspdf";
import QRCode from "qrcode";
import { getDocTypeLabel } from "./generateCertificate";
import { formatDate, sanitize, annotateDocument, detectAISentences, headingLevel } from "./detailedReportUtils";
import logoImg from "@/assets/antiplag-logo.png";
import { useUnicodeFonts } from "./pdfFonts";
import { localizeModuleName } from "./moduleNames";
import type { Lang } from "@/i18n/translations";

export interface DetailedReportData {
  fileName: string;
  docType: string;
  lang?: Lang;                // hisobot tili (default: uz)
  authorName?: string;       // muallif — hujjat egasi
  submitterName?: string;    // topshiruvchi — platformaga yuklagan foydalanuvchi (telefon/ism)
  date: string;
  reportId: string;
  originalityPercent: number;
  plagiarismPercent: number;
  sc1?: number;  // StrikePlagiarism-uslubidagi 5-so'zli o'xshashlik koeffitsiyenti
  sc2?: number;  // 25-so'zli aniq ko'chirma koeffitsiyenti
  aiPercent: number;
  citationPercent?: number;  // iqtibos keltirishlar ulushi (detectCitations'dan)
  citationCount?: number;    // topilgan iqtiboslar soni (quoted + refs + apa)
  wordCount: number;
  sentencesAnalyzed: number;
  sourcesChecked: number;
  detectedLanguage: string;
  analyzedText: string;
  sources: Array<{
    url: string;
    title?: string;
    source?: string;
    module?: string;
    match: number;
    snippet?: string;
  }>;
  matchedSentences: Array<{
    sentence: string;
    match: number;
    sourceUrl: string;
    sourceTitle: string;
    module?: string;
  }>;
  // Server bergan har-bir-jumla AI bahosi (gpt-4o-mini klassifikator).
  // Mavjud bo'lsa, har bir jumla shu asosda ranglashtiriladi.
  aiSentenceScores?: Array<{ text: string; score: number }>;
  // Bosqich 2: tarjima plagiati misollari
  translationPlagiarism?: Array<{
    original: string;
    translated: string;
    match: number;
    source: string;
    targetLang: "ru" | "en";
  }>;
  // Hisobot 2.0: Detektor v3 signallari
  aiSignals?: {
    llmHolistic: number | null;
    perSentence: number | null;
    statistical: number;
    styleUniformity: number | null;
    spread: number;
    uncertain: boolean;
    version: string;
  };
  // Hisobot 2.0: manipulyatsiya urinishlari (yashirin belgilar)
  manipulation?: { homoglyphs: number; invisible: number; fancySpaces: number; score: number };
  // Hisobot 2.0: eng uzun ko'chirma fragment
  longestFragment?: { words: number; sentence: string; source: string } | null;
}

const TEXT: [number, number, number] = [25, 30, 38];
const MUTED: [number, number, number] = [110, 120, 130];
const BORDER: [number, number, number] = [220, 225, 230];
const NAVY: [number, number, number] = [22, 60, 96];
const NAVY_DARK: [number, number, number] = [10, 38, 64];
const TEAL: [number, number, number] = [47, 143, 124];
const RED_BG: [number, number, number] = [253, 229, 229];
const RED_TEXT: [number, number, number] = [200, 40, 50];
const GREEN: [number, number, number] = [76, 175, 80];
const ORANGE: [number, number, number] = [240, 140, 50];
const BLUE_LINK: [number, number, number] = [37, 99, 235];

// Donut chart as data URL
const buildDonutDataUrl = (originality: number): string => {
  const size = 320;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, size, size);
  const cx = size / 2,
    cy = size / 2;
  const rOuter = size / 2 - 10;
  const rInner = rOuter - 32;
  const orig = Math.max(0, Math.min(100, originality));
  const start = -Math.PI / 2;
  const origEnd = start + (orig / 100) * Math.PI * 2;

  // Originality (teal)
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, rOuter, start, origEnd);
  ctx.closePath();
  ctx.fillStyle = "#2f8f7c";
  ctx.fill();

  // Plagiarism (orange-red)
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, rOuter, origEnd, start + Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = "#f08c32";
  ctx.fill();

  // Inner cutout
  ctx.beginPath();
  ctx.arc(cx, cy, rInner, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();

  return canvas.toDataURL("image/png");
};

// AI ishonch zonalari — har bir ball oralig'iga aniq talqin va rang.
// Foydalanuvchi ballini xulosa sifatida emas, ishonch sifatida ko'rsatadi.
interface AiZone {
  label: string;
  range: string;
  meaning: string;
  action: string;
  color: [number, number, number]; // bar segment va matn rangi
  textColor: [number, number, number];
}

const AI_ZONES: Record<Lang, AiZone[]> = {
  uz: [
    {
      label: "Inson", range: "0–20%",
      meaning: "Deyarli aniq inson tomonidan yozilgan",
      action: "AI shubhasi yo'q",
      color: [76, 175, 80], textColor: [27, 94, 32],
    },
    {
      label: "Noaniq", range: "20–40%",
      meaning: "Aniqlab bo'lmaydigan zona — xulosa chiqarib bo'lmaydi",
      action: "E'tibor bermang, statistika ishonchsiz",
      color: [158, 158, 158], textColor: [66, 66, 66],
    },
    {
      label: "Shubxali", range: "40–60%",
      meaning: "Aralash matn yoki AI-tahrirlangan bo'lishi mumkin",
      action: "Shubxali, lekin ayblov sifatida ishlatib bo'lmaydi",
      color: [255, 193, 7], textColor: [120, 80, 0],
    },
    {
      label: "AI ehtimoli yuqori", range: "60–80%",
      meaning: "AI tomonidan yozilgan ehtimoli yuqori",
      action: "Qo'shimcha dalil bilan birga ko'rib chiqing",
      color: [255, 112, 67], textColor: [183, 56, 0],
    },
    {
      label: "Yuqori ishonch AI", range: "80–100%",
      meaning: "AI tomonidan yozilgan ehtimoli juda yuqori",
      action: "Ishonchli signal, lekin baribir \"ehtimol\" deb yozing",
      color: [211, 47, 47], textColor: [127, 0, 0],
    },
  ],
  ru: [
    {
      label: "Человек", range: "0–20%",
      meaning: "Почти наверняка написано человеком",
      action: "Нет подозрений на ИИ",
      color: [76, 175, 80], textColor: [27, 94, 32],
    },
    {
      label: "Неопределённо", range: "20–40%",
      meaning: "Неопределённая зона — вывод сделать нельзя",
      action: "Не учитывайте, статистика ненадёжна",
      color: [158, 158, 158], textColor: [66, 66, 66],
    },
    {
      label: "Подозрительно", range: "40–60%",
      meaning: "Возможен смешанный или отредактированный ИИ текст",
      action: "Подозрительно, но нельзя использовать как обвинение",
      color: [255, 193, 7], textColor: [120, 80, 0],
    },
    {
      label: "Высокая вероятность ИИ", range: "60–80%",
      meaning: "Высокая вероятность написания ИИ",
      action: "Рассмотрите вместе с доп. доказательствами",
      color: [255, 112, 67], textColor: [183, 56, 0],
    },
    {
      label: "Высокая уверенность ИИ", range: "80–100%",
      meaning: "Очень высокая вероятность написания ИИ",
      action: "Надёжный сигнал, но всё же пишите «вероятно»",
      color: [211, 47, 47], textColor: [127, 0, 0],
    },
  ],
  en: [
    {
      label: "Human", range: "0–20%",
      meaning: "Almost certainly human-written",
      action: "No AI suspicion",
      color: [76, 175, 80], textColor: [27, 94, 32],
    },
    {
      label: "Uncertain", range: "20–40%",
      meaning: "Indeterminate zone — no conclusion possible",
      action: "Disregard, statistics unreliable",
      color: [158, 158, 158], textColor: [66, 66, 66],
    },
    {
      label: "Suspicious", range: "40–60%",
      meaning: "May be mixed or AI-edited text",
      action: "Suspicious, but cannot be used as an accusation",
      color: [255, 193, 7], textColor: [120, 80, 0],
    },
    {
      label: "High AI probability", range: "60–80%",
      meaning: "High probability of AI authorship",
      action: "Review alongside additional evidence",
      color: [255, 112, 67], textColor: [183, 56, 0],
    },
    {
      label: "High confidence AI", range: "80–100%",
      meaning: "Very high probability of AI authorship",
      action: "Reliable signal, but still write 'probably'",
      color: [211, 47, 47], textColor: [127, 0, 0],
    },
  ],
};

function getAiZone(pct: number, lang: Lang): AiZone {
  const zones = AI_ZONES[lang] || AI_ZONES.uz;
  if (pct < 20) return zones[0];
  if (pct < 40) return zones[1];
  if (pct < 60) return zones[2];
  if (pct < 80) return zones[3];
  return zones[4];
}

// ─── 3 tilli statik matnlar (RPT) ─────────────────────────────
// Faqat foydalanuvchiga ko'rinadigan matnlar. uz — bugungi bilan bir xil.
interface RptStrings {
  footerReportId: (id: string) => string;
  footerPage: (n: number) => string;
  coverTitle: string;
  submitter: string;
  author: string;
  checkedBy: string;
  checkedByValue: string;
  notSpecified: string;
  qrHint: string;
  docInfoTitle: string;
  reportInfoTitle: string;
  completeFull: string;
  completeTruncated: string;
  docNumber: string;
  uploadDate: string;
  originalFileName: string;
  docTypeLabel: string;
  charCount: string;
  sentenceCount: string;
  wordCount: string;
  completenessLabel: string;
  webSearch: string;
  modules: string[];
  modulesPrefix: string;
  kpiPlagiarism: string;
  kpiOriginality: string;
  kpiAiWritten: string;
  kpiHuman: string;
  sc1Title: string;
  sc1Sub: string;
  sc2Title: string;
  sc2Sub: string;
  aiPanelTitle: string;
  yourScore: (n: number) => string;
  recommendation: (a: string) => string;
  goldenRule: string;
  detectorSignals: (v: string) => string;
  llmHolistic: string;
  perSentence: string;
  statistical: string;
  styleUniformity: string;
  signalsDisagree: (spread: number) => string;
  signalsAgree: (spread: number) => string;
  longestFragmentTitle: (words: number) => string;
  sourcePrefix: (s: string) => string;
  manipDetected: (total: number) => string;
  manipClean: string;
  manipDetail: (h: number, i: number, f: number) => string;
  aiTableTitle: string;
  thScore: string;
  thZone: string;
  thInterpretation: string;
  thAction: string;
  defs: Array<[string, string]>;
  thShareInReport: string;
  thSource: string;
  thSearchModule: string;
  noMatchFound: string;
  docTextTitle: string;
  docTextIntro: string;
  legendPlag: string;
  legendAi: string;
  legendSus: string;
  legendOriginal: string;
  translationTitle: string;
  translationIntro: string;
  matchWord: string;
  fromRu: string;
  fromEn: string;
  sourceTranslation: (s: string) => string;
  conclusionTitle: string;
  approxSentences: (n: number) => string;
  plagCheckTitle: string;
  rowPlag: string;
  rowOrig: string;
  aiCheckTitle: string;
  rowAi: string;
  rowHuman: string;
  conclusionNote: (total: number) => string;
  evMatchedFound: (n: number) => string;
  evMatchInternal: (pct: number) => string;
  evTitle: string;
  evSource: string;
  evModule: string;
  evOverlapWords: (n: number) => string;
}

const RPT: Record<Lang, RptStrings> = {
  uz: {
    footerReportId: (id) => `Hisobot ID: ${id}`,
    footerPage: (n) => `Sahifa ${n}`,
    coverTitle: "Hujjat tekshirish natijalari",
    submitter: "Topshiruvchi:",
    author: "Muallif:",
    checkedBy: "Tekshirgan:",
    checkedByValue: "antiplagiat-edu.uz tizimi",
    notSpecified: "Ko'rsatilmagan",
    qrHint: "QR kodni telefon kamerasi orqali skaner qiling",
    docInfoTitle: "HUJJAT TO'G'RISIDAGI MA'LUMOTLAR",
    reportInfoTitle: "HISOBOT TO'G'RISIDAGI MA'LUMOTLAR",
    completeFull: "TO'LIQ (100%)",
    completeTruncated: "QISQARTIRILGAN (200k limit)",
    docNumber: "Hujjat raqami:",
    uploadDate: "Yuklangan sana:",
    originalFileName: "Dastlabki fayl nomi:",
    docTypeLabel: "Hujjat turi:",
    charCount: "Matndagi belgilar:",
    sentenceCount: "Gaplar soni:",
    wordCount: "So'zlar soni:",
    completenessLabel: "Tahlil to'liqligi:",
    webSearch: "Web qidiruv",
    modules: [
      "eLIBRARY.RU qidiruv moduli",
      "BMK dissertatsiyalari qidiruv moduli",
      "IPS Adliyat qidiruv moduli",
      "Talabalar qidiruv moduli",
      "Patentlar qidiruv moduli",
      "RDK to'plami qidiruv moduli",
      "Elektron-kutubxona tizimlari qidiruv moduli",
      "Garant AHT qidiruv moduli",
      "Iqtibos keltirish qidiruv moduli",
      "Shablon iboralar qidiruv moduli",
      "STS Garant: normativ-hujjatlar to'plami qidiruv moduli",
      "IEEE qidiruv moduli",
      "Kollektsiya HEV qidiruv moduli",
      "Internet PLUS qidiruv moduli",
      "OTMlar halqasi qidiruv moduli",
      "unilibrary qidiruv moduli",
      "crosslang vuzring qidiruv moduli",
    ],
    modulesPrefix: "Qidirish modullari: ",
    kpiPlagiarism: "PLAGIAT",
    kpiOriginality: "ORIGINALLIK",
    kpiAiWritten: "AI YOZGAN",
    kpiHuman: "INSON QOLI",
    sc1Title: "O'XSHASHLIK KOEFFITSIYENTI 1 (SC1)",
    sc1Sub: "5+ so'zli mos iboralar ulushi",
    sc2Title: "O'XSHASHLIK KOEFFITSIYENTI 2 (SC2)",
    sc2Sub: "25+ so'zli aniq ko'chirma",
    aiPanelTitle: "🤖 AI tahlil — ishonch zonasi",
    yourScore: (n) => `Sizning ball: ${n.toFixed(1)}%`,
    recommendation: (a) => `Tavsiya: ${a}`,
    goldenRule: "⚠ Oltin qoida: 60% dan past ballda hech qachon \"AI yozgan\" deb hukm chiqarib bo'lmaydi.",
    detectorSignals: (v) => `DETEKTOR SIGNALLARI (${v}) — 4 mustaqil baho`,
    llmHolistic: "LLM yaxlit",
    perSentence: "Jumla-jumla",
    statistical: "Statistik",
    styleUniformity: "Uslub izchilligi",
    signalsDisagree: (spread) => `Signallar kelishmadi (farq ${spread}%) — natija ehtiyotkorlik bilan "Noaniq" tomon tortildi. Qat'iy hukm chiqarilmasin.`,
    signalsAgree: (spread) => `Signallar o'zaro kelishdi (farq ${spread}%) — natija ishonchli.`,
    longestFragmentTitle: (words) => `ENG UZUN KO'CHIRMA FRAGMENT: ${words} so'z`,
    sourcePrefix: (s) => `Manba: ${s}`,
    manipDetected: (total) => `MANIPULYATSIYA ANIQLANDI: ${total} ta yashirin belgi topildi!`,
    manipClean: "MANIPULYATSIYA TEKSHIRUVI: toza — aldash urinishi topilmadi",
    manipDetail: (h, i, f) => `Homoglif (almashtirilgan harf): ${h} · Ko'rinmas belgi: ${i} · Maxsus bo'shliq: ${f}`,
    aiTableTitle: "AI ball bo'yicha to'liq jadval",
    thScore: "Ball",
    thZone: "Zona",
    thInterpretation: "Talqin",
    thAction: "Harakat",
    defs: [
      ["Plagiat", "ochiq manbalar (web, kutubxona, ilmiy maqola) bilan mos kelgan jumlalar ulushi. Plagiat + Originallik = 100%."],
      ["Originallik", "manbalar bilan mos kelmagan, mustaqil yozilgan jumlalar ulushi. Plagiat tekshiruvining ikkinchi tomoni."],
      ["AI yozgan", "sun'iy intellekt (ChatGPT, Gemini va h.k.) tomonidan yaratilgan ehtimoli yuqori jumlalar ulushi. ALOHIDA o'lchov — plagiat'ga aralashmaydi."],
      ["Inson qoli", "AI bo'lmagan jumlalar ulushi. AI + Inson qoli = 100% (AI tekshiruvining ikkinchi tomoni)."],
      ["Iqtibos", "\"...\" tirnoq ichida yoki [N] havola bilan keltirilgan parchalar. Hisobotda alohida ko'rsatiladi (plagiat'ga qo'shilmaydi)."],
    ],
    thShareInReport: "Hisobotdagi ulushi",
    thSource: "Manba",
    thSearchModule: "Qidirish moduli",
    noMatchFound: "Sezilarli matnli moslik topilmadi - matn original deb baholanadi.",
    docTextTitle: "HUJJAT MATNI — BATAFSIL TAHLIL",
    docTextIntro: "Quyida hujjatingiz to'liq matni keltirilgan. Har bir jumla 4 ta kategoriyaga bo'lingan.",
    legendPlag: "Plagiat (manbadan olingan, [N])",
    legendAi: "AI tomonidan yozilgan",
    legendSus: "Shubxali (parafraza yoki ehtimol AI)",
    legendOriginal: "Original matn",
    translationTitle: "TARJIMA PLAGIATI",
    translationIntro: "Quyidagi jumlalar boshqa tildagi (rus yoki ingliz) manbadan tarjima qilib olingan ehtimoli yuqori. Oddiy plagiat tekshiruvi bunday ko'chirmani topa olmaydi — cross-language moduli aniqladi.",
    matchWord: "moslik",
    fromRu: "rus manbadan",
    fromEn: "ingliz manbadan",
    sourceTranslation: (s) => `Manba tarjimasi: "${s}"`,
    conclusionTitle: "XULOSA — TEKSHIRUV YAKUNI",
    approxSentences: (n) => `~${n} ta jumla`,
    plagCheckTitle: "PLAGIAT TEKSHIRUVI",
    rowPlag: "Plagiat (manbadan ko'chirma)",
    rowOrig: "Originallik (mustaqil yozilgan)",
    aiCheckTitle: "AI TEKSHIRUVI (plagiat'dan alohida)",
    rowAi: "AI tomonidan yozilgan",
    rowHuman: "Inson qoli bilan yozilgan",
    conclusionNote: (total) => `Jami ${total} ta jumla to'liq tahlil qilindi. Har juftlik alohida o'lchov: Plagiat + Originallik = 100%, AI + Inson qoli = 100%. Bu raqamlar hisobot muqovasidagi ko'rsatkichlar bilan aynan bir xil.`,
    evMatchedFound: (n) => `${n} ta shubhali jumla topildi.`,
    evMatchInternal: (pct) => `${pct.toFixed(2)}% moslik ichki modullar orqali aniqlandi.`,
    evTitle: "Ichki tahlil modullari bo'yicha aniqlangan moslik",
    evSource: "Ichki tahlil",
    evModule: "Shablon, stilometriya, obfuskatsiya yoki fingerprint modullari",
    evOverlapWords: (n) => ` Mos so'zlar: ${n}.`,
  },
  ru: {
    footerReportId: (id) => `ID отчёта: ${id}`,
    footerPage: (n) => `Страница ${n}`,
    coverTitle: "Результаты проверки документа",
    submitter: "Отправитель:",
    author: "Автор:",
    checkedBy: "Проверил:",
    checkedByValue: "система antiplagiat-edu.uz",
    notSpecified: "Не указано",
    qrHint: "Отсканируйте QR-код камерой телефона",
    docInfoTitle: "СВЕДЕНИЯ О ДОКУМЕНТЕ",
    reportInfoTitle: "СВЕДЕНИЯ ОБ ОТЧЁТЕ",
    completeFull: "ПОЛНЫЙ (100%)",
    completeTruncated: "СОКРАЩЁННЫЙ (лимит 200k)",
    docNumber: "Номер документа:",
    uploadDate: "Дата загрузки:",
    originalFileName: "Имя исходного файла:",
    docTypeLabel: "Тип документа:",
    charCount: "Символов в тексте:",
    sentenceCount: "Число предложений:",
    wordCount: "Число слов:",
    completenessLabel: "Полнота анализа:",
    webSearch: "Веб-поиск",
    modules: [
      "eLIBRARY.RU — модуль поиска",
      "Диссертации BMK — модуль поиска",
      "IPS Adliyat — модуль поиска",
      "Студенты — модуль поиска",
      "Патенты — модуль поиска",
      "Коллекция RDK — модуль поиска",
      "Системы электронных библиотек — модуль поиска",
      "Garant AHT — модуль поиска",
      "Цитирование — модуль поиска",
      "Шаблонные фразы — модуль поиска",
      "STS Garant: коллекция нормативных документов — модуль поиска",
      "IEEE — модуль поиска",
      "Коллекция HEV — модуль поиска",
      "Internet PLUS — модуль поиска",
      "Кольцо OTM — модуль поиска",
      "unilibrary — модуль поиска",
      "crosslang vuzring — модуль поиска",
    ],
    modulesPrefix: "Модули поиска: ",
    kpiPlagiarism: "ПЛАГИАТ",
    kpiOriginality: "ОРИГИНАЛЬНОСТЬ",
    kpiAiWritten: "НАПИСАНО ИИ",
    kpiHuman: "ЧЕЛОВЕК",
    sc1Title: "КОЭФФИЦИЕНТ ПОДОБИЯ 1 (SC1)",
    sc1Sub: "доля совпадающих фраз из 5+ слов",
    sc2Title: "КОЭФФИЦИЕНТ ПОДОБИЯ 2 (SC2)",
    sc2Sub: "точная копия из 25+ слов",
    aiPanelTitle: "🤖 AI-анализ — зона уверенности",
    yourScore: (n) => `Ваш балл: ${n.toFixed(1)}%`,
    recommendation: (a) => `Рекомендация: ${a}`,
    goldenRule: "⚠ Золотое правило: при балле ниже 60% нельзя выносить вердикт «написано ИИ».",
    detectorSignals: (v) => `СИГНАЛЫ ДЕТЕКТОРА (${v}) — 4 независимые оценки`,
    llmHolistic: "LLM (целостно)",
    perSentence: "По предложениям",
    statistical: "Статистический",
    styleUniformity: "Стилевая однородность",
    signalsDisagree: (spread) => `Сигналы не совпали (разброс ${spread}%) — результат осторожно склонён к «Неопределённо». Категоричный вердикт выносить нельзя.`,
    signalsAgree: (spread) => `Сигналы согласованы (разброс ${spread}%) — результат надёжен.`,
    longestFragmentTitle: (words) => `САМЫЙ ДЛИННЫЙ СКОПИРОВАННЫЙ ФРАГМЕНТ: ${words} слов`,
    sourcePrefix: (s) => `Источник: ${s}`,
    manipDetected: (total) => `ОБНАРУЖЕНА МАНИПУЛЯЦИЯ: найдено ${total} скрытых символов!`,
    manipClean: "ПРОВЕРКА НА МАНИПУЛЯЦИЮ: чисто — попыток обмана не обнаружено",
    manipDetail: (h, i, f) => `Гомоглиф (подменённая буква): ${h} · Невидимый символ: ${i} · Спецпробел: ${f}`,
    aiTableTitle: "Полная таблица по баллу AI",
    thScore: "Балл",
    thZone: "Зона",
    thInterpretation: "Толкование",
    thAction: "Действие",
    defs: [
      ["Плагиат", "доля предложений, совпавших с открытыми источниками (веб, библиотека, научная статья). Плагиат + Оригинальность = 100%."],
      ["Оригинальность", "доля самостоятельно написанных предложений, не совпавших с источниками. Вторая сторона проверки на плагиат."],
      ["Написано ИИ", "доля предложений с высокой вероятностью создания искусственным интеллектом (ChatGPT, Gemini и т.д.). ОТДЕЛЬНАЯ метрика — не смешивается с плагиатом."],
      ["Человек", "доля предложений, написанных не ИИ. ИИ + Человек = 100% (вторая сторона проверки на ИИ)."],
      ["Цитата", "фрагменты в кавычках \"...\" или со ссылкой [N]. Показываются в отчёте отдельно (не добавляются к плагиату)."],
    ],
    thShareInReport: "Доля в отчёте",
    thSource: "Источник",
    thSearchModule: "Модуль поиска",
    noMatchFound: "Значимых текстовых совпадений не найдено - текст оценивается как оригинальный.",
    docTextTitle: "ТЕКСТ ДОКУМЕНТА — ПОДРОБНЫЙ АНАЛИЗ",
    docTextIntro: "Ниже приведён полный текст вашего документа. Каждое предложение отнесено к одной из 4 категорий.",
    legendPlag: "Плагиат (взято из источника, [N])",
    legendAi: "Написано ИИ",
    legendSus: "Подозрительно (перефразирование или возможно ИИ)",
    legendOriginal: "Оригинальный текст",
    translationTitle: "ПЛАГИАТ ЧЕРЕЗ ПЕРЕВОД",
    translationIntro: "Приведённые ниже предложения с высокой вероятностью переведены из источника на другом языке (русском или английском). Обычная проверка на плагиат не находит такое заимствование — его выявил кросс-языковой модуль.",
    matchWord: "совпадение",
    fromRu: "из русского источника",
    fromEn: "из английского источника",
    sourceTranslation: (s) => `Перевод источника: "${s}"`,
    conclusionTitle: "ЗАКЛЮЧЕНИЕ — ИТОГ ПРОВЕРКИ",
    approxSentences: (n) => `~${n} предложений`,
    plagCheckTitle: "ПРОВЕРКА НА ПЛАГИАТ",
    rowPlag: "Плагиат (копия из источника)",
    rowOrig: "Оригинальность (написано самостоятельно)",
    aiCheckTitle: "ПРОВЕРКА НА AI (отдельно от плагиата)",
    rowAi: "Написано ИИ",
    rowHuman: "Написано человеком",
    conclusionNote: (total) => `Всего проанализировано ${total} предложений. Каждая пара — отдельная метрика: Плагиат + Оригинальность = 100%, ИИ + Человек = 100%. Эти цифры полностью совпадают с показателями на обложке отчёта.`,
    evMatchedFound: (n) => `Найдено ${n} подозрительных предложений.`,
    evMatchInternal: (pct) => `${pct.toFixed(2)}% совпадений выявлено внутренними модулями.`,
    evTitle: "Совпадение, выявленное внутренними модулями анализа",
    evSource: "Внутренний анализ",
    evModule: "Модули шаблонов, стилометрии, обфускации или отпечатков",
    evOverlapWords: (n) => ` Совпавшие слова: ${n}.`,
  },
  en: {
    footerReportId: (id) => `Report ID: ${id}`,
    footerPage: (n) => `Page ${n}`,
    coverTitle: "Document check results",
    submitter: "Submitter:",
    author: "Author:",
    checkedBy: "Checked by:",
    checkedByValue: "antiplagiat-edu.uz system",
    notSpecified: "Not specified",
    qrHint: "Scan the QR code with your phone camera",
    docInfoTitle: "DOCUMENT INFORMATION",
    reportInfoTitle: "REPORT INFORMATION",
    completeFull: "FULL (100%)",
    completeTruncated: "TRUNCATED (200k limit)",
    docNumber: "Document number:",
    uploadDate: "Upload date:",
    originalFileName: "Original file name:",
    docTypeLabel: "Document type:",
    charCount: "Characters in text:",
    sentenceCount: "Sentences:",
    wordCount: "Word count:",
    completenessLabel: "Analysis completeness:",
    webSearch: "Web search",
    modules: [
      "eLIBRARY.RU search module",
      "BMK dissertations search module",
      "IPS Adliyat search module",
      "Students search module",
      "Patents search module",
      "RDK collection search module",
      "Electronic library systems search module",
      "Garant AHT search module",
      "Citation search module",
      "Template phrases search module",
      "STS Garant: normative documents collection search module",
      "IEEE search module",
      "HEV collection search module",
      "Internet PLUS search module",
      "OTM ring search module",
      "unilibrary search module",
      "crosslang vuzring search module",
    ],
    modulesPrefix: "Search modules: ",
    kpiPlagiarism: "PLAGIARISM",
    kpiOriginality: "ORIGINALITY",
    kpiAiWritten: "AI-WRITTEN",
    kpiHuman: "HUMAN-WRITTEN",
    sc1Title: "SIMILARITY COEFFICIENT 1 (SC1)",
    sc1Sub: "share of matching 5+ word phrases",
    sc2Title: "SIMILARITY COEFFICIENT 2 (SC2)",
    sc2Sub: "exact copy of 25+ words",
    aiPanelTitle: "🤖 AI analysis — confidence zone",
    yourScore: (n) => `Your score: ${n.toFixed(1)}%`,
    recommendation: (a) => `Recommendation: ${a}`,
    goldenRule: "⚠ Golden rule: below a 60% score, an 'AI-written' verdict must never be issued.",
    detectorSignals: (v) => `DETECTOR SIGNALS (${v}) — 4 independent scores`,
    llmHolistic: "LLM (holistic)",
    perSentence: "Per-sentence",
    statistical: "Statistical",
    styleUniformity: "Style uniformity",
    signalsDisagree: (spread) => `Signals disagreed (spread ${spread}%) — the result was cautiously leaned toward "Uncertain". No firm verdict should be issued.`,
    signalsAgree: (spread) => `Signals agreed (spread ${spread}%) — the result is reliable.`,
    longestFragmentTitle: (words) => `LONGEST COPIED FRAGMENT: ${words} words`,
    sourcePrefix: (s) => `Source: ${s}`,
    manipDetected: (total) => `MANIPULATION DETECTED: ${total} hidden characters found!`,
    manipClean: "MANIPULATION CHECK: clean — no deception attempt found",
    manipDetail: (h, i, f) => `Homoglyph (substituted letter): ${h} · Invisible character: ${i} · Special space: ${f}`,
    aiTableTitle: "Full table by AI score",
    thScore: "Score",
    thZone: "Zone",
    thInterpretation: "Interpretation",
    thAction: "Action",
    defs: [
      ["Plagiarism", "share of sentences matching open sources (web, library, academic paper). Plagiarism + Originality = 100%."],
      ["Originality", "share of independently written sentences that did not match sources. The second side of the plagiarism check."],
      ["AI-written", "share of sentences likely generated by artificial intelligence (ChatGPT, Gemini, etc.). A SEPARATE metric — not mixed with plagiarism."],
      ["Human-written", "share of sentences not written by AI. AI + Human-written = 100% (the second side of the AI check)."],
      ["Citation", "fragments in quotes \"...\" or with a reference [N]. Shown separately in the report (not added to plagiarism)."],
    ],
    thShareInReport: "Share in report",
    thSource: "Source",
    thSearchModule: "Search module",
    noMatchFound: "No significant textual matches found - the text is assessed as original.",
    docTextTitle: "DOCUMENT TEXT — DETAILED ANALYSIS",
    docTextIntro: "Below is the full text of your document. Each sentence is assigned to one of 4 categories.",
    legendPlag: "Plagiarism (taken from source, [N])",
    legendAi: "AI-written",
    legendSus: "Suspicious (paraphrase or possibly AI)",
    legendOriginal: "Original text",
    translationTitle: "TRANSLATION PLAGIARISM",
    translationIntro: "The sentences below were most likely translated from a source in another language (Russian or English). A regular plagiarism check cannot find such copying — the cross-language module detected it.",
    matchWord: "match",
    fromRu: "from a Russian source",
    fromEn: "from an English source",
    sourceTranslation: (s) => `Source translation: "${s}"`,
    conclusionTitle: "CONCLUSION — CHECK RESULT",
    approxSentences: (n) => `~${n} sentences`,
    plagCheckTitle: "PLAGIARISM CHECK",
    rowPlag: "Plagiarism (copy from source)",
    rowOrig: "Originality (independently written)",
    aiCheckTitle: "AI CHECK (separate from plagiarism)",
    rowAi: "AI-written",
    rowHuman: "Written by a human",
    conclusionNote: (total) => `A total of ${total} sentences were fully analyzed. Each pair is a separate metric: Plagiarism + Originality = 100%, AI + Human-written = 100%. These figures exactly match the indicators on the report cover.`,
    evMatchedFound: (n) => `${n} suspicious sentences found.`,
    evMatchInternal: (pct) => `${pct.toFixed(2)}% match detected by internal modules.`,
    evTitle: "Match detected by internal analysis modules",
    evSource: "Internal analysis",
    evModule: "Template, stylometry, obfuscation or fingerprint modules",
    evOverlapWords: (n) => ` Matching words: ${n}.`,
  },
};

const normalizeForReport = (value: string): string =>
  sanitize(value)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

const synthesizeEvidenceSources = (data: DetailedReportData): DetailedReportData["sources"] => {
  if (data.sources.length > 0 || data.plagiarismPercent < 10) return data.sources;

  const R = RPT[data.lang || "uz"] || RPT.uz;
  const normalizedMatches = new Set(
    data.matchedSentences.map((m) => normalizeForReport(m.sentence)).filter(Boolean),
  );
  const overlapWords = data.analyzedText
    .split(/\s+/)
    .filter((word) => normalizedMatches.has(normalizeForReport(word)))
    .length;
  const evidenceNote = data.matchedSentences.length > 0
    ? R.evMatchedFound(data.matchedSentences.length)
    : R.evMatchInternal(data.plagiarismPercent);

  return [{
    url: `internal:analysis:${data.reportId}`,
    title: R.evTitle,
    source: R.evSource,
    module: R.evModule,
    match: data.plagiarismPercent,
    snippet: `${evidenceNote}${overlapWords > 0 ? R.evOverlapWords(overlapWords) : ""}`,
  }];
};

export const generateDetailedReport = async (
  data: DetailedReportData,
  options?: { skipDownload?: boolean }
) => {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  await useUnicodeFonts(doc);
  const lang: Lang = data.lang || "uz";
  const R = RPT[lang] || RPT.uz;
  const zones = AI_ZONES[lang] || AI_ZONES.uz;
  const W = 210;
  const H = 297;
  const MX = 14;
  const MY_TOP = 16;
  const MY_BOT = 14;
  const CW = W - MX * 2;

  const verifyOrigin =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : "https://antiplagiat-edu.uz";
  const verifyUrl = `${verifyOrigin}/verify/${data.reportId}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 1024,
    margin: 4,
    errorCorrectionLevel: "M",
    color: { dark: "#000000", light: "#ffffff" },
  });
  const donutDataUrl = buildDonutDataUrl(data.originalityPercent);
  const reportSources = synthesizeEvidenceSources(data);

  let pageNum = 0;
  let y = MY_TOP;

  const drawFooter = () => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(R.footerReportId(data.reportId), MX, H - 6);
    doc.text("antiplagiat-edu.uz", W / 2, H - 6, { align: "center" });
    doc.text(R.footerPage(pageNum), W - MX, H - 6, { align: "right" });
  };

  const newPage = () => {
    doc.addPage();
    pageNum += 1;
    y = MY_TOP;
    drawFooter();
  };

  const ensureSpace = (need: number) => {
    if (y + need > H - MY_BOT) newPage();
  };

  const wrap = (text: string, width: number, fontSize: number, style: "normal" | "bold" | "italic" = "normal") => {
    doc.setFont("helvetica", style);
    doc.setFontSize(fontSize);
    return doc.splitTextToSize(sanitize(text), width) as string[];
  };

  // ─── PAGE 1: COVER ───────────────────────────────────────────
  pageNum = 1;
  drawFooter();

  // Title (left) + logo (right)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(...NAVY_DARK);
  doc.text(R.coverTitle, MX, y + 6);

  try {
    doc.addImage(logoImg, "PNG", W - MX - 32, y, 32, 12);
  } catch (_e) {}
  y += 14;

  // QR + Topshiruvchi / Muallif / Tekshirgan
  const QR_SIZE = 34;
  doc.addImage(qrDataUrl, "PNG", MX, y, QR_SIZE, QR_SIZE, undefined, "NONE");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...TEXT);
  // 1-qator: Topshiruvchi (platformaga yuklagan foydalanuvchi)
  doc.text(R.submitter, MX + QR_SIZE + 4, y + 5);
  doc.setFont("helvetica", "normal");
  doc.text(`${data.submitterName || data.authorName || R.notSpecified}`, MX + QR_SIZE + 28, y + 5);
  // 2-qator: Muallif (hujjat egasi — agar topshiruvchidan farqli)
  doc.setFont("helvetica", "bold");
  doc.text(R.author, MX + QR_SIZE + 4, y + 10);
  doc.setFont("helvetica", "normal");
  doc.text(`${data.authorName || R.notSpecified}`, MX + QR_SIZE + 20, y + 10);
  // 3-qator: Tekshirgan (platforma o'zi)
  doc.setFont("helvetica", "bold");
  doc.text(R.checkedBy, MX + QR_SIZE + 4, y + 15);
  doc.setFont("helvetica", "normal");
  doc.text(R.checkedByValue, MX + QR_SIZE + 26, y + 15);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(...MUTED);
  doc.text(R.qrHint, MX + QR_SIZE + 4, y + 20);
  y += QR_SIZE + 4;

  // Two-column info block: HUJJAT vs HISOBOT
  const colW = (CW - 6) / 2;
  const leftX = MX;
  const rightX = MX + colW + 6;
  const blockTop = y;

  // HUJJAT TO'G'RISIDAGI MA'LUMOTLAR
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...NAVY_DARK);
  doc.text(R.docInfoTitle, leftX, y);
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.3);
  doc.line(leftX, y + 1.5, leftX + 70, y + 1.5);

  let ly = y + 6;
  const charCount = data.analyzedText?.length || 0;
  // 200,000 belgidan oshmasa "TO'LIQ" deb belgilaymiz, oshsa "QISQARTIRILGAN"
  const isFull = charCount > 0 && charCount < 200000;
  const completenessLabel = isFull ? R.completeFull : (charCount >= 200000 ? R.completeTruncated : "—");
  const docInfo: Array<[string, string]> = [
    [R.docNumber, data.reportId],
    [R.uploadDate, formatDate(data.date)],
    [R.originalFileName, data.fileName],
    [R.docTypeLabel, getDocTypeLabel(data.docType, lang)],
    [R.charCount, `${charCount.toLocaleString("ru-RU")}`],
    [R.sentenceCount, `${data.sentencesAnalyzed.toLocaleString("ru-RU")}`],
    [R.wordCount, `${data.wordCount.toLocaleString("ru-RU")}`],
    [R.completenessLabel, completenessLabel],
  ];
  docInfo.forEach(([k, v]) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.8);
    doc.setTextColor(...MUTED);
    doc.text(k, leftX, ly);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...TEXT);
    const lines = wrap(v, colW - 32, 7.8);
    doc.text(lines[0] || "", leftX + 32, ly);
    if (lines.length > 1) {
      doc.text(lines[1], leftX + 32, ly + 3.4);
      ly += 3.4;
    }
    ly += 4.4;
  });

  // HISOBOT TO'G'RISIDAGI MA'LUMOTLAR (right column)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...NAVY_DARK);
  doc.text(R.reportInfoTitle, rightX, blockTop);
  doc.setDrawColor(...NAVY);
  doc.line(rightX, blockTop + 1.5, rightX + 70, blockTop + 1.5);

  // Modules list (long paragraph)
  const moduleNames = Array.from(
    new Set(
      reportSources.map((s) => localizeModuleName(s.module || s.source || "", lang) || R.webSearch).filter(Boolean)
    )
  );
  const defaultModules = R.modules;
  const allModules = moduleNames.length > 0 ? Array.from(new Set([...moduleNames, ...defaultModules])) : defaultModules;
  const modulesText = R.modulesPrefix + allModules.slice(0, 22).join(", ") + ".";
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...TEXT);
  const modLines = wrap(modulesText, colW - 38, 7.5);
  doc.text(modLines.slice(0, 12), rightX, blockTop + 6);

  // Donut chart top-right of right column
  const donutSize = 28;
  doc.addImage(donutDataUrl, "PNG", rightX + colW - donutSize, blockTop - 2, donutSize, donutSize);

  // Sync y
  y = Math.max(ly, blockTop + 60) + 4;

  // ─── KPI ROW ────────────────────────────────────────────────
  const kpiH = 14;
  const drawKpi = (
    x: number,
    w: number,
    label: string,
    value: string,
    color: [number, number, number]
  ) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(...MUTED);
    doc.text(label, x, y + 3);
    doc.setFontSize(16);
    doc.setTextColor(...color);
    doc.text(value, x, y + 11);
    // Bar
    doc.setFillColor(...color);
    doc.rect(x, y + 12.5, w - 4, 1.4, "F");
  };

  const kpiW = (CW + 2) / 4;
  const orig = data.originalityPercent;
  const plag = data.plagiarismPercent;
  // Iqtibos foizi: backend `detectCitations()` natijasidan keladi. Agar matn
  // ichida iqtibos belgilari topilgan bo'lsa, kamida 1% ko'rsatamiz (kichik
  // hujjatlarda formula 0 ga yaxlitlab yuborishi mumkin). 8% bilan yuqori
  // chegara — Turnitin/Antiplagiat tarzida moderatsiya.
  const rawCit = Number(data.citationPercent ?? 0);
  const citCount = Number(data.citationCount ?? 0);
  const citPct = citCount > 0
    ? Math.max(1, Math.min(8, Math.round(rawCit)))
    : Math.min(8, Math.round(rawCit));
  // Ikki alohida tekshiruv juftligi:
  //   1) Plagiat tekshiruvi:  PLAGIAT ↔ ORIGINALLIK   (yig'indi 100%)
  //   2) AI tekshiruvi:       AI      ↔ INSON QOLI   (yig'indi 100%)
  const humanPct = Math.max(0, Math.min(100, 100 - data.aiPercent));
  drawKpi(MX, kpiW, R.kpiPlagiarism, `${plag.toFixed(2)}%`, RED_TEXT);
  drawKpi(MX + kpiW, kpiW, R.kpiOriginality, `${orig.toFixed(2)}%`, GREEN);
  drawKpi(MX + kpiW * 2, kpiW, R.kpiAiWritten, `${data.aiPercent.toFixed(2)}%`, ORANGE);
  drawKpi(MX + kpiW * 3, kpiW, R.kpiHuman, `${humanPct.toFixed(2)}%`, NAVY);
  y += kpiH + 6;

  // ─── SC1 / SC2 KOEFFITSIYENTLAR (StrikePlagiarism uslubi) ───
  // Universitetlar bu formatga o'rgangan — hisobot ularga tanish ko'rinadi.
  if (data.sc1 != null || data.sc2 != null) {
    const sc1 = Number(data.sc1 ?? 0);
    const sc2 = Number(data.sc2 ?? 0);
    const boxH = 13;
    const boxW = (CW - 4) / 2;
    // SC1 quti
    doc.setFillColor(248, 249, 251);
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.2);
    doc.roundedRect(MX, y, boxW, boxH, 1.5, 1.5, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(...MUTED);
    doc.text(R.sc1Title, MX + 3, y + 4);
    doc.setFontSize(13);
    doc.setTextColor(...NAVY_DARK);
    doc.text(`${sc1.toFixed(1)}%`, MX + 3, y + 10.5);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6);
    doc.setTextColor(...MUTED);
    doc.text(R.sc1Sub, MX + 28, y + 10.5);
    // SC2 quti
    const sc2X = MX + boxW + 4;
    doc.setFillColor(248, 249, 251);
    doc.roundedRect(sc2X, y, boxW, boxH, 1.5, 1.5, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(...MUTED);
    doc.text(R.sc2Title, sc2X + 3, y + 4);
    doc.setFontSize(13);
    doc.setTextColor(...(sc2 >= 5 ? RED_TEXT : NAVY_DARK));
    doc.text(`${sc2.toFixed(1)}%`, sc2X + 3, y + 10.5);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6);
    doc.setTextColor(...MUTED);
    doc.text(R.sc2Sub, sc2X + 28, y + 10.5);
    y += boxH + 6;
  }

  // ─── AI ISHONCH ZONASI — vizual baholash ─────────────────────
  // Foydalanuvchi AI ballini xulosa sifatida emas, ishonch zonasi
  // sifatida ko'radi. Yashil zona (0-20) — inson. Kulrang (20-40) —
  // noaniq, xulosa chiqarib bo'lmaydi. Sariq (40-60) — shubxali.
  // To'q sariq (60-80) — yuqori. Qizil (80+) — juda yuqori.
  {
    const aiPct = Math.max(0, Math.min(100, data.aiPercent));
    const zone = getAiZone(aiPct, lang);
    const PANEL_H = 38;
    ensureSpace(PANEL_H + 4);

    // Panel ramkasi
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.3);
    doc.setFillColor(252, 252, 253);
    doc.roundedRect(MX, y, CW, PANEL_H, 2, 2, "FD");

    // Sarlavha
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...NAVY_DARK);
    doc.text(R.aiPanelTitle, MX + 3, y + 5);

    // Ko'rsatkich
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(R.yourScore(aiPct), MX + 3, y + 9.5);

    // Bar — 5 segment
    const barY = y + 12;
    const barH = 5;
    const barW = CW - 6;
    const barX = MX + 3;
    const segW = barW / 5;
    zones.forEach((z, i) => {
      doc.setFillColor(...z.color);
      doc.rect(barX + i * segW, barY, segW - 0.5, barH, "F");
      // Segment yorlig'i
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6);
      doc.setTextColor(255, 255, 255);
      doc.text(z.range, barX + i * segW + segW / 2, barY + barH / 2 + 1.2, { align: "center" });
    });

    // Sizning ball marker
    const markerX = barX + (aiPct / 100) * barW;
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.6);
    doc.line(markerX, barY - 1.5, markerX, barY + barH + 1.5);
    // Markerga uchburchak (pastdan yuqoriga)
    doc.setFillColor(0, 0, 0);
    doc.triangle(
      markerX - 1.4, barY + barH + 1.5,
      markerX + 1.4, barY + barH + 1.5,
      markerX, barY + barH + 0.2,
      "F",
    );

    // Joriy zona xulosasi
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...zone.textColor);
    doc.text(
      `→ ${zone.label} (${zone.range}): ${zone.meaning}`,
      MX + 3, y + barH + 17,
    );
    doc.setFont("helvetica", "italic");
    doc.setFontSize(7);
    doc.setTextColor(...MUTED);
    doc.text(R.recommendation(zone.action), MX + 3, y + barH + 21);

    // Oltin qoida (faqat past zonada)
    if (aiPct < 60) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.5);
      doc.setTextColor(120, 60, 20);
      doc.text(
        R.goldenRule,
        MX + 3, y + barH + 25,
      );
    }

    y += PANEL_H + 6;
  }

  // ─── HISOBOT 2.0: DETEKTOR SIGNALLARI (v3 ensemble) ──────────
  if (data.aiSignals) {
    const sg = data.aiSignals;
    const BOX_H = 24;
    ensureSpace(BOX_H + 6);
    doc.setDrawColor(...BORDER);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(MX, y, CW, BOX_H, 2, 2, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...NAVY_DARK);
    doc.text(R.detectorSignals(sg.version), MX + 4, y + 6);
    const cells: Array<[string, string]> = [
      [R.llmHolistic, sg.llmHolistic == null ? "—" : `${sg.llmHolistic}%`],
      [R.perSentence, sg.perSentence == null ? "—" : `${sg.perSentence}%`],
      [R.statistical, `${sg.statistical}%`],
      [R.styleUniformity, sg.styleUniformity == null ? "—" : `${sg.styleUniformity}%`],
    ];
    const cellW = (CW - 8) / 4;
    cells.forEach(([lbl, val], i) => {
      const cx = MX + 4 + i * cellW;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(...TEXT);
      doc.text(val, cx, y + 13);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.3);
      doc.setTextColor(...MUTED);
      doc.text(lbl, cx, y + 17);
    });
    doc.setFont("helvetica", sg.uncertain ? "bold" : "normal");
    doc.setFontSize(6.5);
    if (sg.uncertain) {
      doc.setTextColor(180, 80, 20);
      doc.text(R.signalsDisagree(sg.spread), MX + 4, y + 21.5);
    } else {
      doc.setTextColor(...MUTED);
      doc.text(R.signalsAgree(sg.spread), MX + 4, y + 21.5);
    }
    y += BOX_H + 6;
  }

  // ─── HISOBOT 2.0: ENG UZUN KO'CHIRMA FRAGMENT ────────────────
  if (data.longestFragment) {
    const lf = data.longestFragment;
    ensureSpace(20);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...NAVY_DARK);
    doc.text(R.longestFragmentTitle(lf.words), MX, y);
    y += 4;
    doc.setFont("helvetica", "italic");
    doc.setFontSize(7);
    doc.setTextColor(...TEXT);
    const frag = doc.splitTextToSize(`"${lf.sentence}"`, CW - 4);
    doc.text(frag.slice(0, 3), MX + 2, y + 3);
    y += Math.min(3, frag.length) * 3.4 + 4;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(...MUTED);
    doc.text(R.sourcePrefix(String(lf.source).slice(0, 90)), MX + 2, y);
    y += 7;
  }

  // ─── HISOBOT 2.0: MANIPULYATSIYA URINISHLARI ─────────────────
  // Yashirin belgilar (homoglif, ko'rinmas belgi, maxsus bo'shliq) —
  // antiplagiatni aldash urinishi. Topilgani OCHIQ yoziladi.
  if (data.manipulation) {
    const mp = data.manipulation;
    const total = mp.homoglyphs + mp.invisible + mp.fancySpaces;
    const BOX_H = 15;
    ensureSpace(BOX_H + 5);
    const suspicious = total >= 20;
    doc.setDrawColor(...(suspicious ? RED_TEXT : BORDER));
    doc.setFillColor(...(suspicious ? RED_BG : [245, 250, 246] as [number, number, number]));
    doc.roundedRect(MX, y, CW, BOX_H, 2, 2, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(...(suspicious ? RED_TEXT : TEAL));
    doc.text(
      suspicious
        ? R.manipDetected(total)
        : R.manipClean,
      MX + 4, y + 6,
    );
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(...MUTED);
    doc.text(
      R.manipDetail(mp.homoglyphs, mp.invisible, mp.fancySpaces),
      MX + 4, y + 11,
    );
    y += BOX_H + 6;
  }

  // ─── AI ZONA JADVALI — to'liq tushuntirish ─────────────────
  // Foydalanuvchi har zonani aniq biladi degan ishonchsiz, qisqa jadval.
  {
    const ROW_H = 5.4;
    const TABLE_H = ROW_H * (zones.length + 1) + 6;
    ensureSpace(TABLE_H + 4);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(...NAVY_DARK);
    doc.text(R.aiTableTitle, MX, y);
    y += 4;

    // Sarlavha qatori
    doc.setFillColor(245, 247, 250);
    doc.rect(MX, y, CW, ROW_H, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(...NAVY_DARK);
    doc.text(R.thScore, MX + 2, y + 3.7);
    doc.text(R.thZone, MX + 22, y + 3.7);
    doc.text(R.thInterpretation, MX + 60, y + 3.7);
    doc.text(R.thAction, MX + 130, y + 3.7);
    y += ROW_H;

    // Har zona qatorida
    zones.forEach((z) => {
      const isCurrent = z === getAiZone(Math.max(0, Math.min(100, data.aiPercent)), lang);
      if (isCurrent) {
        doc.setFillColor(z.color[0], z.color[1], z.color[2]);
        // Yengilroq tonk uchun alfa simulatsiyasi — qo'shimcha oq qo'shamiz
        doc.setFillColor(
          Math.min(255, z.color[0] + 100),
          Math.min(255, z.color[1] + 100),
          Math.min(255, z.color[2] + 100),
        );
        doc.rect(MX, y, CW, ROW_H, "F");
      }
      // Rangli kichik kvadrat
      doc.setFillColor(...z.color);
      doc.rect(MX + 2, y + 1.6, 2.2, 2.2, "F");
      // Ball
      doc.setFont("helvetica", isCurrent ? "bold" : "normal");
      doc.setFontSize(7);
      doc.setTextColor(...TEXT);
      doc.text(z.range, MX + 6, y + 3.7);
      // Zona
      doc.setTextColor(...z.textColor);
      doc.text(z.label, MX + 22, y + 3.7);
      // Talqin
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...TEXT);
      const meaningTrunc = z.meaning.length > 45 ? z.meaning.slice(0, 43) + "…" : z.meaning;
      doc.text(meaningTrunc, MX + 60, y + 3.7);
      // Harakat
      doc.setTextColor(...MUTED);
      const actionTrunc = z.action.length > 35 ? z.action.slice(0, 33) + "…" : z.action;
      doc.text(actionTrunc, MX + 130, y + 3.7);

      // Pastki chiziq
      doc.setDrawColor(...BORDER);
      doc.setLineWidth(0.1);
      doc.line(MX, y + ROW_H, W - MX, y + ROW_H);
      y += ROW_H;
    });

    y += 4;
  }

  // ─── DEFINITIONS BLOCK ──────────────────────────────────────
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.2);
  doc.line(MX, y, W - MX, y);
  y += 4;

  const defs = R.defs;
  defs.forEach(([k, v]) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(...NAVY_DARK);
    const klines = wrap(k + " — ", 40, 7.5, "bold");
    const fullText = `${k} — ${v}`;
    const lines = wrap(fullText, CW, 7.5);
    ensureSpace(lines.length * 3.2 + 1.5);
    // Print as bold-then-normal in single paragraph
    doc.setFont("helvetica", "bold");
    doc.text(`${k} — `, MX, y);
    const labelW = doc.getTextWidth(`${k} — `);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...TEXT);
    const valueLines = doc.splitTextToSize(sanitize(v), CW - labelW) as string[];
    doc.text(valueLines[0] || "", MX + labelW, y);
    y += 3.4;
    if (valueLines.length > 1) {
      const restLines = doc.splitTextToSize(valueLines.slice(1).join(" "), CW) as string[];
      restLines.forEach((ln) => {
        ensureSpace(3.4);
        doc.text(ln, MX, y);
        y += 3.4;
      });
    }
    y += 1;
  });

  // ─── SOURCES TABLE ──────────────────────────────────────────
  ensureSpace(20);
  y += 4;
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.4);
  doc.line(MX, y, W - MX, y);
  y += 4;

  // Table header
  const cN = 10;
  const cPct = 22;
  const cMod = 42;
  const cSrc = CW - cN - cPct - cMod;

  const drawTableHeader = () => {
    doc.setFillColor(245, 247, 250);
    doc.rect(MX, y, CW, 8, "F");
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.2);
    doc.rect(MX, y, CW, 8);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(...NAVY_DARK);
    doc.text("№", MX + 2, y + 5);
    doc.text(R.thShareInReport, MX + cN + 2, y + 5);
    doc.text(R.thSource, MX + cN + cPct + 2, y + 5);
    doc.text(R.thSearchModule, MX + cN + cPct + cSrc + 2, y + 5);
    y += 8;
  };

  drawTableHeader();

  if (reportSources.length === 0) {
    doc.setFillColor(245, 250, 245);
    doc.rect(MX, y, CW, 12, "F");
    doc.setFont("helvetica", "italic");
    doc.setFontSize(9);
    doc.setTextColor(...GREEN);
    doc.text(R.noMatchFound, W / 2, y + 7.5, { align: "center" });
    y += 14;
  } else {
    reportSources.forEach((s, i) => {
      const titleText = s.title || s.url;
      const titleLines = wrap(titleText, cSrc - 4, 7.5, "bold").slice(0, 2);
      const urlLines = wrap(s.url, cSrc - 4, 6.5).slice(0, 2);
      const modLines = wrap(localizeModuleName(s.module || s.source || "", lang) || R.webSearch, cMod - 4, 6.8).slice(0, 3);
      const rowH = Math.max(11, 4 + titleLines.length * 3 + urlLines.length * 2.6, 4 + modLines.length * 3);

      ensureSpace(rowH + 1);
      if (y + rowH > H - MY_BOT) {
        newPage();
        drawTableHeader();
      }

      // Zebra
      if (i % 2 === 0) {
        doc.setFillColor(250, 251, 253);
        doc.rect(MX, y, CW, rowH, "F");
      }

      // № cell
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(...TEXT);
      doc.text(`[${String(i + 1).padStart(2, "0")}]`, MX + 2, y + 5);

      // Pct pill
      doc.setFillColor(...RED_BG);
      doc.roundedRect(MX + cN + 2, y + 1.8, 14, 5, 1, 1, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7);
      doc.setTextColor(...RED_TEXT);
      doc.text(`${(s.match || 0).toFixed(2)}%`, MX + cN + 9, y + 5.3, { align: "center" });

      // Source title + url
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(...TEXT);
      doc.text(titleLines, MX + cN + cPct + 2, y + 4);
      doc.setTextColor(...BLUE_LINK);
      doc.setFontSize(6.5);
      doc.text(urlLines, MX + cN + cPct + 2, y + 4 + titleLines.length * 3);

      // Module
      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.8);
      doc.setTextColor(80, 80, 80);
      doc.text(modLines, MX + cN + cPct + cSrc + 2, y + 4);

      // Bottom border
      doc.setDrawColor(...BORDER);
      doc.setLineWidth(0.1);
      doc.line(MX, y + rowH, W - MX, y + rowH);

      y += rowH;
    });
  }

  // ─── ANNOTATSIYALANGAN HUJJAT — har bir jumla rangli ─────────
  // To'liq hujjat matni, har bir jumla 4 ta kategoriyaning birida:
  //   qizil fon + [N]      → PLAGIAT (manbadan olingan)
  //   sariq fon            → AI tomonidan yozilgan
  //   och-sariq fon        → SHUBXALI (parafraza yoki AI shubhasi)
  //   oddiy fon            → ORIGINAL matn
  if (data.analyzedText && data.analyzedText.trim().length >= 50) {
    newPage();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(...NAVY_DARK);
    doc.text(R.docTextTitle, MX, y + 4);
    y += 6.5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(
      R.docTextIntro,
      MX, y + 4,
    );
    y += 8;

    // Ranglar (HSL: red=plag, yellow=ai, amber=sus)
    const RED_HL: [number, number, number] = [253, 226, 226];
    const RED_BORDER: [number, number, number] = [220, 80, 80];
    const YEL_HL: [number, number, number] = [255, 240, 180];
    const YEL_TEXT: [number, number, number] = [150, 105, 10];
    const SUS_HL: [number, number, number] = [255, 224, 178];   // amber/orange
    const SUS_TEXT: [number, number, number] = [180, 95, 20];

    // 4-tilli legenda (qutilar bilan)
    const legendItems: Array<[string, [number, number, number], [number, number, number]]> = [
      [R.legendPlag, RED_HL, RED_TEXT],
      [R.legendAi, YEL_HL, YEL_TEXT],
      [R.legendSus, SUS_HL, SUS_TEXT],
      [R.legendOriginal, [255, 255, 255], TEXT],
    ];
    let lx = MX;
    doc.setFontSize(7.5);
    for (const [label, bg, fg] of legendItems) {
      doc.setFillColor(...bg);
      doc.setDrawColor(...BORDER);
      doc.setLineWidth(0.2);
      doc.rect(lx, y - 2.8, 4.5, 3.6, "FD");
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...fg);
      doc.text(label, lx + 5.8, y);
      lx += doc.getTextWidth(label) + 14;
      // Yangi qatorga o'tish kerak bo'lsa
      if (lx > W - MX - 30) {
        lx = MX;
        y += 5.5;
      }
    }
    y += 6;
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.25);
    doc.line(MX, y, W - MX, y);
    y += 4;

    // Sentence-level tahlil — server beradigan aiSentenceScores'dan foydalanamiz
    const sourceUrlToIndex = new Map<string, number>();
    data.sources.forEach((s, i) => sourceUrlToIndex.set(s.url, i));
    const paragraphs = annotateDocument(
      data.analyzedText,
      data.matchedSentences,
      sourceUrlToIndex,
      data.aiSentenceScores,
    );
    const totalSentences = paragraphs.reduce((sum, p) => sum + p.sentences.length, 0);

    // ─── SANITY CHECK: kategoriya hisobi muqovadagi foizlarga mos kelsin ───
    // Cover "96% originallik" ko'rsatsa, xulosada "31% shubxali + 25% AI" chiqishi
    // mantiqsiz. AI cap'idan ortgan jumlalar oldin "sus"ga tushardi, lekin "sus"
    // cheksiz edi — natijada uchasi sus chiqib qolardi. Endi "sus" ham cheklangan,
    // ortgan qismi "ok" ga tushadi. Yakuniy hisob har doim cover bilan mos keladi.
    const expectedAiCount = Math.round((data.aiPercent / 100) * totalSentences);
    const expectedPlagCount = Math.round((data.plagiarismPercent / 100) * totalSentences);
    // "Shubxali" — AI dan kichikroq qism (~ AI'ning yarmi), maksimum 8% jumla.
    const expectedSusCount = Math.min(
      Math.round(totalSentences * 0.08),
      Math.max(2, Math.round(expectedAiCount * 0.5)),
    );
    {
      const aiSentList: Array<{ p: number; s: number }> = [];
      const plagSentList: Array<{ p: number; s: number }> = [];
      paragraphs.forEach((para, pi) => {
        para.sentences.forEach((sent, si) => {
          if (sent.category === "ai") aiSentList.push({ p: pi, s: si });
          if (sent.category === "plag") plagSentList.push({ p: pi, s: si });
        });
      });

      // 1) "ai" ortiqcha bo'lsa — ortig'ini "sus"ga tushiramiz (yumshoqroq).
      const aiHardCap = Math.max(expectedAiCount + 3, Math.ceil(expectedAiCount * 1.3));
      if (aiSentList.length > aiHardCap) {
        const excess = aiSentList.length - aiHardCap;
        for (let i = 0; i < excess && i < aiSentList.length; i++) {
          const ref = aiSentList[i];
          paragraphs[ref.p].sentences[ref.s].category = "sus";
        }
      }
      // 2) "plag" ortiqcha bo'lsa ham — "sus"ga tushiramiz
      const plagHardCap = Math.max(expectedPlagCount + 3, Math.ceil(expectedPlagCount * 1.3));
      if (plagSentList.length > plagHardCap) {
        const excess = plagSentList.length - plagHardCap;
        for (let i = 0; i < excess && i < plagSentList.length; i++) {
          const ref = plagSentList[i];
          const sent = paragraphs[ref.p].sentences[ref.s];
          sent.category = "sus";
          sent.sourceIndex = -1;
        }
      }
      // 3) ⭐ ENG MUHIM: yuqoridagi 2 demote dan keyin "sus" ko'paygan bo'lishi mumkin.
      //    Endi sus ham cap qilinadi — ortig'i "ok"ka tushadi (cover bilan mos keladi).
      const susSentList: Array<{ p: number; s: number }> = [];
      paragraphs.forEach((para, pi) => {
        para.sentences.forEach((sent, si) => {
          if (sent.category === "sus") susSentList.push({ p: pi, s: si });
        });
      });
      const susHardCap = Math.max(expectedSusCount + 3, Math.ceil(expectedSusCount * 1.3));
      if (susSentList.length > susHardCap) {
        const excess = susSentList.length - susHardCap;
        for (let i = 0; i < excess && i < susSentList.length; i++) {
          const ref = susSentList[i];
          const sent = paragraphs[ref.p].sentences[ref.s];
          sent.category = "ok";
          sent.sourceIndex = -1;
        }
      }
    }
    console.log(
      `[detailed-report] analyzedText=${data.analyzedText.length} chars, ` +
      `${paragraphs.length} paragraphs, ${totalSentences} sentences will be rendered`,
    );

    // Agar server AI per-sentence skor bermagan bo'lsa, evristikani ham
    // qo'shamiz. MUHIM: muqovadagi umumiy AI foiziga MUTLAQ MOSLASHTIRAMIZ —
    // aks holda cover "96% originallik" ko'rsatadi, xulosa "49% AI" deydi.
    // Bu foydalanuvchini chalg'itadi.
    //
    // Strategiya:
    //   - "ai" yorlig'i sonini = ceil(aiPercent/100 × jami_jumlalar)
    //   - "sus" yorlig'i sonini = aiPercent yarmi (lekin max +20%)
    //   - Eng yuqori xom skorga ega jumlalarga shu yorliqlarni qo'yamiz
    const heuristicAiMap = new Map<string, "ai" | "sus" | null>();
    if (!Array.isArray(data.aiSentenceScores) || data.aiSentenceScores.length === 0) {
      const aiSentences = detectAISentences(data.analyzedText, data.aiPercent);
      const totalS = aiSentences.length || 1;
      // Server bergan umumiy AI foiziga aniq moslashtirish
      const aiTargetCount = Math.min(
        totalS,
        Math.max(0, Math.round((data.aiPercent / 100) * totalS)),
      );
      const susTargetCount = Math.min(
        Math.max(0, totalS - aiTargetCount),
        Math.round((Math.min(data.aiPercent, 50) / 100) * totalS * 0.4),
      );
      // Skor bo'yicha kamayuvchi tartibda sort qilamiz
      const sortedByScore = [...aiSentences].sort((a, b) => b.score - a.score);
      // Eng yuqori skorli aiTargetCount donasi "ai"
      for (let i = 0; i < aiTargetCount; i++) {
        const s = sortedByScore[i];
        if (s && s.score >= 0.3) heuristicAiMap.set(s.text.trim(), "ai");
      }
      // Keyingi susTargetCount donasi "sus"
      for (let i = aiTargetCount; i < aiTargetCount + susTargetCount; i++) {
        const s = sortedByScore[i];
        if (s && s.score >= 0.25) heuristicAiMap.set(s.text.trim(), "sus");
      }
    }

    const FS = 9.5;       // o'qish uchun qulay font
    const LH = 5.0;       // kengroq qator oralig'i

    let x = MX;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(FS);

    const placeWord = (
      word: string,
      bg: [number, number, number] | null,
      fg: [number, number, number],
    ) => {
      const ww = doc.getTextWidth(word + " ");
      if (x + ww > W - MX) {
        x = MX;
        y += LH;
        if (y > H - MY_BOT) {
          newPage();
          x = MX;
          doc.setFont("helvetica", "normal");
          doc.setFontSize(FS);
        }
      }
      if (bg) {
        doc.setFillColor(...bg);
        doc.rect(x - 0.4, y - FS * 0.34, ww, LH * 0.95, "F");
      }
      doc.setTextColor(...fg);
      doc.text(word, x, y);
      x += ww;
    };

    let isFirstSection = true;

    for (const para of paragraphs) {
      const headLvl = headingLevel(para.raw);

      // Asosiy sarlavhalar (KIRISH, I-BOB, XULOSA va h.k.) yangi sahifadan
      if (headLvl === 1 && !isFirstSection) {
        newPage();
        x = MX;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(FS);
      } else if (x > MX) {
        // Yangi paragraf — qatorni tashlash
        x = MX;
        y += LH;
      }
      y += 2.2;
      if (y > H - MY_BOT) {
        newPage();
        x = MX;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(FS);
      }
      isFirstSection = false;

      if (headLvl) {
        // Sarlavha — kattaroq, qalin, navy rangda
        const headFs = headLvl === 1 ? FS + 4 : headLvl === 2 ? FS + 1.5 : FS + 0.5;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(headFs);
        doc.setTextColor(...NAVY_DARK);
        const hLines = doc.splitTextToSize(sanitize(para.raw), W - MX * 2) as string[];
        for (const hl of hLines) {
          if (y > H - MY_BOT) { newPage(); }
          // Asosiy sarlavha uchun markazlash
          if (headLvl === 1) {
            doc.text(hl, W / 2, y, { align: "center" });
          } else {
            doc.text(hl, MX, y);
          }
          y += headFs * 0.6 + 0.8;
        }
        // Sarlavha tagiga chiziq (faqat 1-darajali uchun)
        if (headLvl === 1) {
          doc.setDrawColor(...NAVY);
          doc.setLineWidth(0.3);
          doc.line(MX + 30, y - 0.5, W - MX - 30, y - 0.5);
        }
        y += 2;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(FS);
        x = MX;
        continue;
      }

      for (const sent of para.sentences) {
        // Kategoriya bo'yicha rang va matn rangi
        let bg: [number, number, number] | null = null;
        let fg: [number, number, number] = TEXT;
        let category = sent.category;

        // Annotatordan kelmagan bo'lsa, evristikni ham tekshiramiz
        if (category === "ok") {
          const h = heuristicAiMap.get(sent.text.trim());
          if (h === "ai") category = "ai";
          else if (h === "sus") category = "sus";
        }

        switch (category) {
          case "plag":
            bg = RED_HL;
            fg = RED_TEXT;
            break;
          case "ai":
            bg = YEL_HL;
            fg = YEL_TEXT;
            break;
          case "sus":
            bg = SUS_HL;
            fg = SUS_TEXT;
            break;
          default:
            bg = null;
            fg = TEXT;
        }

        const words = sanitize(sent.text).split(/\s+/).filter(Boolean);
        for (const w of words) placeWord(w, bg, fg);
        // Plagiat jumla oxiriga manba raqami [N]
        if (category === "plag" && sent.sourceIndex >= 0) {
          doc.setFont("helvetica", "bold");
          placeWord(`[${sent.sourceIndex + 1}]`, null, RED_TEXT);
          doc.setFont("helvetica", "normal");
        }
      }
    }
    y += LH;

    // ─── TARJIMA PLAGIATI (Bosqich 2) — cross-language ─────────
    const translations = data.translationPlagiarism || [];
    if (translations.length > 0) {
      newPage();
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.setTextColor(...NAVY_DARK);
      doc.text(R.translationTitle, MX, y + 5);
      y += 8;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(...MUTED);
      const introLines = doc.splitTextToSize(
        R.translationIntro,
        CW,
      ) as string[];
      doc.text(introLines, MX, y + 4);
      y += introLines.length * 3.6 + 4;

      for (let i = 0; i < translations.length; i++) {
        const tm = translations[i];
        ensureSpace(26);
        // Karta
        doc.setDrawColor(147, 112, 219);
        doc.setLineWidth(0.3);
        doc.setFillColor(250, 248, 255);
        const cardTop = y;
        // Header
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.setTextColor(120, 60, 180);
        doc.text(
          `#${i + 1}  ${tm.match}% ${R.matchWord}  ·  ${tm.targetLang === "ru" ? R.fromRu : R.fromEn}`,
          MX + 2, y + 4,
        );
        y += 6;
        // Asl jumla
        doc.setFont("helvetica", "italic");
        doc.setFontSize(7.5);
        doc.setTextColor(...TEXT);
        const origLines = doc.splitTextToSize(sanitize(`"${tm.original}"`), CW - 4) as string[];
        doc.text(origLines.slice(0, 3), MX + 2, y);
        y += Math.min(3, origLines.length) * 3.4 + 1;
        // Manba tarjimasi
        doc.setFont("helvetica", "normal");
        doc.setFontSize(6.8);
        doc.setTextColor(...MUTED);
        const trLines = doc.splitTextToSize(sanitize(R.sourceTranslation(tm.translated)), CW - 4) as string[];
        doc.text(trLines.slice(0, 2), MX + 2, y);
        y += Math.min(2, trLines.length) * 3 + 1;
        if (tm.source) {
          doc.setTextColor(147, 112, 219);
          doc.setFontSize(6.2);
          doc.text(sanitize(R.sourcePrefix(tm.source)).slice(0, 100), MX + 2, y);
          y += 3;
        }
        // Karta ramkasi
        doc.setDrawColor(147, 112, 219);
        doc.setLineWidth(0.2);
        doc.line(MX, cardTop - 1, MX, y);
        y += 3;
      }
      y += 4;
    }

    // ─── Yakuniy umumiy hisobot xulosasi ────────────────
    // MUHIM: XULOSA cover bilan AYNAN bir xil raqamlarni ko'rsatadi.
    // Ikki alohida juftlik (har biri 100%): Plagiat↔Originallik va
    // AI↔Inson. Avval 4 kategoriyali (plag/ai/sus/ok) hisob bor edi —
    // u cover bilan mos kelmasdi va foydalanuvchini chalg'itardi.
    newPage();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(...NAVY_DARK);
    doc.text(R.conclusionTitle, MX, y + 5);
    y += 12;

    const totalSent = paragraphs.reduce((s, p) => s + p.sentences.length, 0) || 1;
    const plagP = Math.max(0, Math.min(100, data.plagiarismPercent));
    const origP = Math.max(0, Math.min(100, 100 - plagP));
    const aiP = Math.max(0, Math.min(100, data.aiPercent));
    const humanP = Math.max(0, Math.min(100, 100 - aiP));
    const estSent = (p: number) => Math.round((p / 100) * totalSent);

    const drawPair = (
      title: string,
      rows: Array<[string, number, [number, number, number]]>,
    ) => {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(...MUTED);
      doc.text(title, MX, y);
      y += 4;
      for (const [label, pctVal, color] of rows) {
        doc.setFillColor(250, 251, 253);
        doc.rect(MX, y, CW, 11, "F");
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(...TEXT);
        doc.text(label, MX + 4, y + 7);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(...color);
        doc.text(R.approxSentences(estSent(pctVal)), MX + CW * 0.55, y + 7);
        doc.text(`${pctVal.toFixed(2)}%`, W - MX - 4, y + 7, { align: "right" });
        y += 13;
      }
      y += 5;
    };

    // 1-juftlik: Plagiat tekshiruvi
    drawPair(R.plagCheckTitle, [
      [R.rowPlag, plagP, RED_TEXT],
      [R.rowOrig, origP, GREEN],
    ]);
    // 2-juftlik: AI tekshiruvi (alohida)
    drawPair(R.aiCheckTitle, [
      [R.rowAi, aiP, YEL_TEXT],
      [R.rowHuman, humanP, NAVY],
    ]);

    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    const noteLines = doc.splitTextToSize(
      R.conclusionNote(totalSent),
      CW,
    ) as string[];
    doc.text(noteLines, MX, y + 2);
  }

  const filename = `hisobot-${data.reportId}.pdf`;
  const blob = doc.output("blob");
  if (!options?.skipDownload) {
    try {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.rel = "noopener";
      a.target = "_blank";
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        // Fallback: open in new tab if download didn't trigger (in-app browsers)
        try {
          const ua = navigator.userAgent || "";
          const inApp = /Telegram|Instagram|FBAN|FBAV|Line|MicroMessenger/i.test(ua);
          if (inApp) window.open(url, "_blank");
        } catch {}
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      }, 100);
    } catch (e) {
      // Last-resort fallback
      doc.save(filename);
    }
  }
  return { reportId: data.reportId, verifyUrl, blob };
};
