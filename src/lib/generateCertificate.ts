import jsPDF from "jspdf";
import QRCode from "qrcode";
import logoImg from "@/assets/antiplag-logo.png";
import { useUnicodeFonts } from "./pdfFonts";
import type { Lang } from "@/i18n/translations";

interface CertificateData {
  fileName: string;
  docType: string;
  originalityPercent: number;
  aiPercent: number;
  date: string;
  certificateId: string;
  authorName: string;
  topic?: string;
  modulesChecked?: number;
  showAi?: boolean; // default: true. false bo'lsa "AIda yozilgan qismi" qatori sertifikatga tushmaydi
  lang?: Lang; // sertifikat tili (default: uz)
}

// Hujjat turi yorliqlari — 3 tilli
const DOC_TYPES: Record<Lang, Record<string, string>> = {
  uz: {
    course: "Kurs ishi",
    diploma_graduate: "Bitiruv malakaviy ish",
    diploma_master: "Magistrlik dissertatsiyasi",
    essay: "Esse",
    article: "Ilmiy maqola",
    slides: "Taqdimot (slayd)",
    thesis: "Tezis",
    other: "Boshqa",
  },
  ru: {
    course: "Курсовая работа",
    diploma_graduate: "Выпускная квалификационная работа",
    diploma_master: "Магистерская диссертация",
    essay: "Эссе",
    article: "Научная статья",
    slides: "Презентация (слайды)",
    thesis: "Тезис",
    other: "Другое",
  },
  en: {
    course: "Coursework",
    diploma_graduate: "Graduate qualification work",
    diploma_master: "Master's dissertation",
    essay: "Essay",
    article: "Academic paper",
    slides: "Presentation (slides)",
    thesis: "Thesis",
    other: "Other",
  },
};

// Sertifikat matnlari — 3 tilli
const CERT_STR: Record<Lang, {
  title: string; subtitle: string; checkDate: string; number: string;
  author: string; docType: string; topic: string; citations: string;
  aiWritten: string; borrowed: string; originality: string; searchModules: string;
  modulesVal: (n: number) => string; microLabel: string;
  stampTop: string; stampBottom: string; approved: string;
  qr1: string; qr2: string; copyright: string;
}> = {
  uz: {
    title: "S E R T I F I K A T",
    subtitle: "antiplagiat tekshiruvidan o'tganligi haqida rasmiy guvohlik",
    checkDate: "Tekshirish sanasi",
    number: "Raqami",
    author: "Muallif",
    docType: "Ish turi",
    topic: "Mavzu",
    citations: "Iqtiboslar",
    aiWritten: "AIda yozilgan qismi",
    borrowed: "O'zlashtirish",
    originality: "Originallik",
    searchModules: "Qidiruv modullari",
    modulesVal: (n) => `${n} ta moduldan / ${n} tasida tekshirilgan`,
    microLabel: "RASMIY SERTIFIKAT",
    stampTop: "* ANTIPLAGIAT-EDU.UZ * RASMIY MUHR *",
    stampBottom: "TEKSHIRUVDAN O'TGAN HUJJAT",
    approved: "TASDIQLANDI",
    qr1: "Sertifikat haqiqiyligini tekshirish uchun",
    qr2: "QR kodni skanerlang",
    copyright: "(C) 2024-2026, Antiplagiat-Edu MCHJ. Barcha huquqlar himoyalangan.",
  },
  ru: {
    title: "С Е Р Т И Ф И К А Т",
    subtitle: "официальное свидетельство о прохождении проверки на антиплагиат",
    checkDate: "Дата проверки",
    number: "Номер",
    author: "Автор",
    docType: "Тип работы",
    topic: "Тема",
    citations: "Цитаты",
    aiWritten: "Написано ИИ",
    borrowed: "Заимствования",
    originality: "Оригинальность",
    searchModules: "Модули поиска",
    modulesVal: (n) => `проверено по ${n} модулям / ${n} из них`,
    microLabel: "ОФИЦИАЛЬНЫЙ СЕРТИФИКАТ",
    stampTop: "* ANTIPLAGIAT-EDU.UZ * ОФИЦИАЛЬНАЯ ПЕЧАТЬ *",
    stampBottom: "ПРОВЕРЕННЫЙ ДОКУМЕНТ",
    approved: "ПОДТВЕРЖДЕНО",
    qr1: "Для проверки подлинности сертификата",
    qr2: "отсканируйте QR-код",
    copyright: "(C) 2024-2026, Antiplagiat-Edu OOO. Все права защищены.",
  },
  en: {
    title: "C E R T I F I C A T E",
    subtitle: "official confirmation of passing the plagiarism check",
    checkDate: "Check date",
    number: "Number",
    author: "Author",
    docType: "Work type",
    topic: "Topic",
    citations: "Citations",
    aiWritten: "AI-written portion",
    borrowed: "Borrowed",
    originality: "Originality",
    searchModules: "Search modules",
    modulesVal: (n) => `checked across ${n} modules / ${n} of them`,
    microLabel: "OFFICIAL CERTIFICATE",
    stampTop: "* ANTIPLAGIAT-EDU.UZ * OFFICIAL SEAL *",
    stampBottom: "VERIFIED DOCUMENT",
    approved: "VERIFIED",
    qr1: "To verify the certificate's authenticity",
    qr2: "scan the QR code",
    copyright: "(C) 2024-2026, Antiplagiat-Edu LLC. All rights reserved.",
  },
};

const CYR_MAP: Record<string, string> = {
  а:"a",б:"b",в:"v",г:"g",ғ:"g",д:"d",е:"e",ё:"yo",ж:"j",з:"z",и:"i",й:"y",
  к:"k",қ:"q",л:"l",м:"m",н:"n",ң:"ng",о:"o",ў:"o",п:"p",р:"r",с:"s",т:"t",
  у:"u",ф:"f",х:"x",ҳ:"h",ц:"ts",ч:"ch",ш:"sh",щ:"sh",ъ:"",ы:"i",ь:"",э:"e",
  ю:"yu",я:"ya",
};
const translit = (s: string) =>
  s
    .split("")
    .map((ch) => {
      const lower = ch.toLowerCase();
      const m = CYR_MAP[lower];
      if (m === undefined) return ch;
      return ch === lower ? m : m.charAt(0).toUpperCase() + m.slice(1);
    })
    .join("");

const slugifyFileName = (s: string) =>
  translit(s)
    .trim()
    .replace(/[\/\\:*?"<>|]/g, "")
    .replace(/\s+/g, "_")
    .slice(0, 50);

const buildCertFileName = (topic: string, authorName: string) => {
  const rawTopic = (topic && topic.trim()) || "ish";
  const topicPart = slugifyFileName(rawTopic);
  // Uzbek naming: family name is typically first word (e.g. "Mavlonov Oybek")
  const firstWord = authorName.trim().split(/\s+/)[0] || "muallif";
  const familyPart = slugifyFileName(firstWord);
  return `${topicPart}_${familyPart}.pdf`;
};

export const getDocTypeLabel = (id: string, lang: Lang = "uz"): string =>
  (DOC_TYPES[lang] || DOC_TYPES.uz)[id] || DOC_TYPES.uz[id] || id;

export const extractTopicFromFileName = (fileName: string): string => {
  if (!fileName) return "";
  let name = fileName.replace(/\.[a-zA-Z0-9]+$/, "");
  name = name.replace(/[_\-]+/g, " ");
  name = name.replace(/\s+/g, " ").trim();
  const stopWords = [
    "kurs ishi", "kurs", "ishi", "ish",
    "bitiruv malakaviy ish", "bitiruv malakaviy", "bitiruv", "malakaviy",
    "magistrlik dissertatsiyasi", "magistrlik", "dissertatsiya", "dissertatsiyasi",
    "diplom", "diplomnaya", "rabota",
    "esse", "essay",
    "ilmiy maqola", "maqola", "ilmiy",
    "taqdimot", "slayd", "slaydlar", "prezentatsiya",
    "tezis", "tezislar",
    "referat", "doklad", "hisobot",
    "final", "draft", "version", "v1", "v2", "v3",
    "copy", "nusxa", "oxirgi", "yangi",
  ];
  let lower = " " + name.toLowerCase() + " ";
  stopWords.sort((a, b) => b.length - a.length).forEach((w) => {
    lower = lower.replace(new RegExp(`\\s${w}\\s`, "gi"), " ");
  });
  let topic = lower.trim().replace(/\s+/g, " ");
  if (!topic) topic = name;
  topic = topic.charAt(0).toUpperCase() + topic.slice(1);
  return topic;
};

const sanitize = (s: string) =>
  s
    .replace(/[‘’ʻʼ`']/g, "'")
    .replace(/[“”„]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/ /g, " ");

const formatDate = (raw: string): string => {
  const m = raw.match(/(\d{4})[^\d]?(\d{1,2})[^\d]?(\d{1,2})/);
  if (m) return `${m[3].padStart(2, "0")}.${m[2].padStart(2, "0")}.${m[1]}`;
  return raw;
};

export const generateCertificate = async (
  data: CertificateData,
  options?: { skipDownload?: boolean }
) => {
  // LANDSCAPE A4 — notarial sertifikat formati
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const fontsOk = await useUnicodeFonts(doc);
  // Kirill (rus) matn ichki WinAnsi shriftlar bilan KODLANMAYDI — jim
  // ravishda bo'sh/buzuq harflar chiqadi. Shuning uchun shrift yuklanmasa
  // va hujjat ruscha bo'lsa, ochiq xato beramiz.
  if (!fontsOk && data.lang === "ru") {
    throw new Error(
      "Shriftlarni yuklab bo'lmadi (tarmoq cheklovi bo'lishi mumkin). " +
      "Ruscha hujjat to'g'ri chiqmaydi — internet aloqasini tekshirib, qayta urinib ko'ring.",
    );
  }
  const W = 297;
  const H = 210;
  const lang: Lang = data.lang || "uz";
  const L = CERT_STR[lang] || CERT_STR.uz;

  // ── BRAND COLORS ──────────────────────────────────────────────
  const TEAL: [number, number, number] = [47, 143, 124];          // brend yashil
  const TEAL_DARK: [number, number, number] = [25, 105, 90];      // to'q yashil
  const TEAL_LIGHT: [number, number, number] = [180, 220, 210];   // ochiq yashil
  const NAVY: [number, number, number] = [22, 60, 96];            // to'q ko'k
  const NAVY_DARK: [number, number, number] = [10, 38, 64];       // navy
  const GOLD: [number, number, number] = [180, 145, 80];          // oltin
  const GOLD_LIGHT: [number, number, number] = [220, 195, 145];   // ochiq oltin
  const TEXT: [number, number, number] = [25, 30, 38];
  const MUTED: [number, number, number] = [110, 120, 130];
  const STAMP_RED: [number, number, number] = [140, 30, 35];
  const PAPER: [number, number, number] = [253, 251, 244];        // notarial krem

  const verifyOrigin =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : "https://antiplagiat-edu.uz";
  const verifyUrl = `${verifyOrigin}/verify/${data.certificateId}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 600,
    margin: 0,
    color: { dark: "#0f3a52", light: "#ffffff" },
    errorCorrectionLevel: "H",
  });

  // ═══════════ 1. KREM-NOTARIAL QOG'OZ FONI ═══════════
  doc.setFillColor(...PAPER);
  doc.rect(0, 0, W, H, "F");

  // Mayda qog'oz tolalari (real qog'oz taqlidi)
  for (let i = 0; i < 600; i++) {
    const x = Math.random() * W;
    const y = Math.random() * H;
    const len = 0.3 + Math.random() * 1.0;
    const ang = Math.random() * Math.PI * 2;
    const r = Math.random();
    if (r < 0.45) doc.setDrawColor(220, 230, 220);
    else if (r < 0.75) doc.setDrawColor(195, 215, 205);
    else doc.setDrawColor(230, 240, 230);
    doc.setLineWidth(0.05);
    doc.line(x, y, x + Math.cos(ang) * len, y + Math.sin(ang) * len);
  }

  // ═══════════ 2. GUILLOCHÉ TO'LIQ FON NAQSHI (banknotalar uslubi) ═══════════
  doc.setLineWidth(0.04);
  doc.setDrawColor(...TEAL_LIGHT);
  for (let y = 12; y < H - 12; y += 1.4) {
    let prevX = 12;
    let prevY = y + Math.sin(y * 0.5) * 0.8;
    for (let x = 12; x <= W - 12; x += 1.1) {
      const ny = y + Math.sin((x + y) * 0.32) * 0.8 + Math.cos(x * 0.21) * 0.4;
      doc.line(prevX, prevY, x, ny);
      prevX = x;
      prevY = ny;
    }
  }
  // Ikkinchi yo'nalish
  doc.setDrawColor(195, 220, 210);
  for (let x = 12; x < W - 12; x += 1.5) {
    let prevX = x + Math.sin(x * 0.5) * 0.7;
    let prevY = 12;
    for (let y = 12; y <= H - 12; y += 1.2) {
      const nx = x + Math.sin((x + y) * 0.28) * 0.7 + Math.cos(y * 0.19) * 0.4;
      doc.line(prevX, prevY, nx, y);
      prevX = nx;
      prevY = y;
    }
  }

  // ═══════════ 3. KATTA WATERMARK LOGO MARKAZDA ═══════════
  const wmSize = 110;
  const wmX = (W - wmSize) / 2;
  const wmY = (H - wmSize) / 2 - 4;
  try {
    // @ts-ignore - GState mavjud lekin types eskirgan
    doc.setGState(new (doc as any).GState({ opacity: 0.05 }));
    doc.addImage(logoImg, "PNG", wmX, wmY, wmSize, wmSize);
    // @ts-ignore
    doc.setGState(new (doc as any).GState({ opacity: 1 }));
  } catch {
    // skip
  }

  // Konsentrik halqa-rosette markazda (logo orqasida)
  const cwx = W / 2;
  const cwy = H / 2 - 4;
  doc.setLineWidth(0.12);
  doc.setDrawColor(...TEAL_LIGHT);
  for (let r = 30; r <= 75; r += 2.2) {
    doc.circle(cwx, cwy, r, "S");
  }
  // Yulduz nurlari
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const x1 = cwx + Math.cos(a) * 30;
    const y1 = cwy + Math.sin(a) * 30;
    const x2 = cwx + Math.cos(a) * 75;
    const y2 = cwy + Math.sin(a) * 75;
    doc.setLineWidth(0.08);
    doc.line(x1, y1, x2, y2);
  }

  // ═══════════ 4. UCH QATLAMLI ORNAMENTAL RAMKA ═══════════
  // Tashqi qalin teal ramka
  doc.setDrawColor(...TEAL);
  doc.setLineWidth(2.0);
  doc.rect(7, 7, W - 14, H - 14);
  // Navy ichki chiziq
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.5);
  doc.rect(9.3, 9.3, W - 18.6, H - 18.6);
  // Oltin chiziq
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.3);
  doc.rect(10.8, 10.8, W - 21.6, H - 21.6);
  // Eng ichki nozik teal
  doc.setDrawColor(...TEAL_DARK);
  doc.setLineWidth(0.2);
  doc.rect(12.3, 12.3, W - 24.6, H - 24.6);

  // ═══════════ 5. SCALLOPED GUILLOCHÉ RAMKA NAQSHI ═══════════
  const drawScallops = (x1: number, y1: number, x2: number, y2: number, count: number, amp: number) => {
    doc.setDrawColor(...NAVY);
    doc.setLineWidth(0.18);
    const dx = (x2 - x1) / count;
    const dy = (y2 - y1) / count;
    const horiz = Math.abs(dx) > Math.abs(dy);
    for (let i = 0; i < count; i++) {
      const sx = x1 + dx * i;
      const sy = y1 + dy * i;
      let prevX = sx;
      let prevY = sy;
      const steps = 14;
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const baseX = sx + dx * t;
        const baseY = sy + dy * t;
        const wave = Math.sin(t * Math.PI) * amp;
        const nx = horiz ? baseX : baseX + wave * (dy > 0 ? -1 : 1);
        const ny = horiz ? baseY + wave * (dx > 0 ? 1 : -1) : baseY;
        doc.line(prevX, prevY, nx, ny);
        prevX = nx;
        prevY = ny;
      }
    }
  };
  const fx1 = 14.5, fy1 = 14.5, fx2 = W - 14.5, fy2 = H - 14.5;
  drawScallops(fx1, fy1, fx2, fy1, 24, 1.4);
  drawScallops(fx1, fy2, fx2, fy2, 24, 1.4);
  drawScallops(fx1, fy1, fx1, fy2, 18, 1.4);
  drawScallops(fx2, fy1, fx2, fy2, 18, 1.4);

  // ═══════════ 6. BURCHAK ORNAMENTLARI ═══════════
  const cornerOrn = (cx: number, cy: number) => {
    doc.setDrawColor(...TEAL);
    doc.setLineWidth(0.4);
    for (let r = 2.2; r <= 6.5; r += 1.4) {
      doc.lines(
        [[r, -r], [r, r], [-r, r], [-r, -r]],
        cx, cy, [1, 1], "S", true,
      );
    }
    doc.setDrawColor(...GOLD);
    doc.setFillColor(...TEAL);
    doc.circle(cx, cy, 1.2, "F");
    doc.circle(cx, cy, 1.2, "S");
  };
  cornerOrn(fx1, fy1);
  cornerOrn(fx2, fy1);
  cornerOrn(fx1, fy2);
  cornerOrn(fx2, fy2);

  // ═══════════ 7. SECURITY MICROTEXT ═══════════
  doc.setFont("times", "normal");
  doc.setFontSize(2.4);
  doc.setTextColor(...GOLD);
  const microText = `ANTIPLAGIAT-EDU.UZ • ${L.microLabel} • `.repeat(40);
  doc.text(microText, 18, 17.3, { maxWidth: W - 36 });
  doc.text(microText, 18, H - 18, { maxWidth: W - 36 });

  // ═══════════ 8. HEADER: KATTA LOGO + RAQAM/SANA ═══════════
  // KATTA LOGO chap yuqorida (28mm dan 42mm gacha)
  const headerLogoSize = 42;
  try {
    doc.addImage(logoImg, "PNG", 22, 20, headerLogoSize, headerLogoSize);
  } catch {
    /* ignore */
  }

  // SERTIFIKAT title — markazda, oraliqda
  doc.setFont("helvetica", "bold");
  doc.setFontSize(46);
  doc.setTextColor(...NAVY_DARK);
  doc.text(L.title, W / 2, 38, { align: "center" });

  // Pastida ingichka teal chiziq
  doc.setDrawColor(...TEAL);
  doc.setLineWidth(0.5);
  doc.line(W / 2 - 60, 44, W / 2 + 60, 44);
  doc.setLineWidth(0.15);
  doc.line(W / 2 - 60, 45, W / 2 + 60, 45);

  // Markaz pastki — sub-title
  doc.setFont("times", "italic");
  doc.setFontSize(10);
  doc.setTextColor(...MUTED);
  doc.text(L.subtitle, W / 2, 51, { align: "center" });

  // O'NG ustun — Tekshirish sanasi va Raqami
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...MUTED);
  doc.text(L.checkDate, W - 22, 26, { align: "right" });
  doc.text(L.number, W - 22, 38, { align: "right" });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...NAVY_DARK);
  doc.text(formatDate(data.date), W - 22, 31, { align: "right" });
  doc.setFontSize(8);
  doc.text(data.certificateId, W - 22, 42.5, { align: "right" });

  // ═══════════ 9. AUTHOR NAME (centered, italic, large) ═══════════
  doc.setFont("times", "bolditalic");
  doc.setFontSize(28);
  doc.setTextColor(...NAVY_DARK);
  doc.text(sanitize(data.authorName), W / 2, 73, { align: "center" });

  // Ism ostida bezakli chiziq
  doc.setDrawColor(...TEAL);
  doc.setLineWidth(0.6);
  doc.line(W / 2 - 100, 78, W / 2 + 100, 78);
  // Markazda bezak
  doc.setLineWidth(0.5);
  doc.setDrawColor(...GOLD);
  doc.circle(W / 2, 78, 1.5, "S");
  doc.setFillColor(...TEAL);
  doc.circle(W / 2, 78, 0.7, "F");

  // ═══════════ 10. NATIJA JADVALI ═══════════
  const docTypeLabel = getDocTypeLabel(data.docType, lang);
  // Mavzu: agar foydalanuvchi qo'lda kiritgan bo'lsa shuni, aks holda fayl nomidan ajratib olamiz
  const rawTopic = (data.topic && data.topic.trim()) || extractTopicFromFileName(data.fileName);
  const topicShort = rawTopic.length > 60 ? rawTopic.slice(0, 57) + "..." : rawTopic;
  const plagiat = 100 - data.originalityPercent;
  // XTO-02: avval bu yerda modulesChecked noma'lum bo'lsa 14 raqami
  // O'YLAB TOPILARDI. Natijada bir xil tekshiruv uchun ekranda 24,
  // tarixdan yaratilgan sertifikatda esa 14 chiqardi. Endi noma'lum
  // bo'lsa qator umuman chizilmaydi — raqam to'qib chiqarilmaydi.
  const modCount = data.modulesChecked && data.modulesChecked > 0 ? data.modulesChecked : 0;

  const showAiRow = data.showAi !== false; // default true
  type CertRow = { label: string; value: string; color: [number, number, number] | null; big?: boolean };
  const rows: CertRow[] = [
    { label: L.author, value: data.authorName, color: null },
    { label: L.docType, value: docTypeLabel, color: null },
    { label: L.topic, value: topicShort, color: null },
    { label: L.citations, value: "0%", color: null },
    ...(showAiRow
      ? [{
          label: L.aiWritten, value: `${data.aiPercent.toFixed(2)}%`, big: true,
          color: (data.aiPercent >= 50 ? [180, 30, 30] : data.aiPercent >= 25 ? [180, 110, 30] : [25, 110, 50]) as [number, number, number],
        }]
      : []),
    { label: L.borrowed, value: `${plagiat.toFixed(2)}%`, color: null },
    { label: L.originality, value: `${data.originalityPercent.toFixed(2)}%`, big: true,
      color: (data.originalityPercent >= 70 ? [25, 110, 50] : data.originalityPercent >= 50 ? [180, 110, 30] : [180, 30, 30]) as [number, number, number] },
    // Modul soni faqat HAQIQATAN ma'lum bo'lganda ko'rsatiladi
    ...(modCount > 0
      ? [{ label: L.searchModules, value: L.modulesVal(modCount), color: null }]
      : []),
  ];

  const tblY = 92;
  const tblX = 50;
  const tblW = W - 100;
  const rowH = 8.5;
  const splitX = tblX + 55;

  // Vertikal ajratuvchi navy chiziq (yarmiga qadar — banknota uslubida)
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.8);
  doc.line(splitX, tblY - 2, splitX, tblY + rowH * rows.length + 2);
  doc.setDrawColor(...TEAL);
  doc.setLineWidth(0.3);
  doc.line(splitX + 0.7, tblY - 2, splitX + 0.7, tblY + rowH * rows.length + 2);

  rows.forEach((r, i) => {
    const ry = tblY + i * rowH;
    // Ajratuvchi chiziq qatorlar orasida
    if (i > 0) {
      doc.setDrawColor(...TEAL_LIGHT);
      doc.setLineWidth(0.15);
      doc.line(tblX, ry, tblX + tblW, ry);
    }
    // Label
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    doc.setTextColor(...MUTED);
    doc.text(sanitize(r.label), tblX, ry + rowH / 2 + 1.5);
    // Value
    doc.setFont("helvetica", "bold");
    if (r.big) {
      doc.setFontSize(13);
      doc.setTextColor(...(r.color ?? TEXT));
    } else {
      doc.setFontSize(10.5);
      doc.setTextColor(...TEXT);
    }
    doc.text(sanitize(r.value), splitX + 4, ry + rowH / 2 + 1.5);
  });

  // ═══════════ 11. PASTKI QISM: MUHR + KATTA QR + COPYRIGHT ═══════════
  // CHAP — RASMIY MUHR (dumaloq, qizil)
  const stampCx = 45;
  const stampCy = H - 38;
  const stampR = 17;
  doc.setDrawColor(...STAMP_RED);
  doc.setLineWidth(0.8);
  doc.circle(stampCx, stampCy, stampR, "S");
  doc.setLineWidth(0.4);
  doc.circle(stampCx, stampCy, stampR - 2, "S");
  doc.setLineWidth(0.25);
  doc.circle(stampCx, stampCy, stampR - 4, "S");

  doc.setFont("times", "bold");
  doc.setFontSize(5);
  doc.setTextColor(...STAMP_RED);
  const topT = L.stampTop;
  topT.split("").forEach((ch, i) => {
    const angle = -Math.PI / 2 + (i - topT.length / 2 + 0.5) * 0.165;
    const cxs = stampCx + Math.cos(angle) * (stampR - 2.7);
    const cys = stampCy + Math.sin(angle) * (stampR - 2.7);
    const rot = (angle + Math.PI / 2) * (180 / Math.PI);
    doc.text(ch, cxs, cys, { align: "center", angle: -rot });
  });
  const botT = L.stampBottom;
  botT.split("").forEach((ch, i) => {
    const angle = Math.PI / 2 + (i - botT.length / 2 + 0.5) * 0.165;
    const cxs = stampCx + Math.cos(angle) * (stampR - 2.7);
    const cys = stampCy + Math.sin(angle) * (stampR - 2.7);
    const rot = (angle - Math.PI / 2) * (180 / Math.PI);
    doc.text(ch, cxs, cys, { align: "center", angle: -rot });
  });
  doc.setFont("times", "bold");
  doc.setFontSize(7.5);
  doc.text(L.approved, stampCx, stampCy - 1, { align: "center" });
  doc.setFontSize(6);
  doc.text(formatDate(data.date), stampCx, stampCy + 2.5, { align: "center" });
  doc.setFontSize(8);
  doc.text("*", stampCx, stampCy + 6.5, { align: "center" });

  // O'NG — KATTA QR KOD (avvalgi 18mm dan 38mm ga)
  const qrSize = 38;
  const qrX = W - 22 - qrSize;
  const qrY = H - 22 - qrSize - 6;
  // Oq fon + ramka
  doc.setFillColor(255, 255, 255);
  doc.rect(qrX - 2, qrY - 2, qrSize + 4, qrSize + 4, "F");
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.5);
  doc.rect(qrX - 2, qrY - 2, qrSize + 4, qrSize + 4);
  doc.setDrawColor(...TEAL);
  doc.setLineWidth(0.25);
  doc.rect(qrX - 1, qrY - 1, qrSize + 2, qrSize + 2);
  doc.addImage(qrDataUrl, "PNG", qrX, qrY, qrSize, qrSize);
  // QR ostida matn
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...MUTED);
  doc.text(L.qr1, qrX + qrSize / 2, qrY + qrSize + 4, { align: "center" });
  doc.setFont("helvetica", "italic");
  doc.text(L.qr2, qrX + qrSize / 2, qrY + qrSize + 7.5, { align: "center" });

  // ═══════════ 12. PASTKI MARKAZ: BRAND + COPYRIGHT ═══════════
  // Hammasini ramka va bottom microtext ustida saqlash uchun yuqoriroqqa ko'tardik
  // (avval copyright ramkaga tushib qolayotgan edi).
  const brandY = H - 30;
  const brandText = "ANTIPLAGIAT-EDU.UZ";
  const brandSize = 13;

  // Logo + matn yonma-yon — markazga tekislash
  doc.setFont("helvetica", "bold");
  doc.setFontSize(brandSize);
  const brandTextWidth = doc.getTextWidth(brandText);
  const logoSize = 9;
  const gap = 3;
  const totalWidth = logoSize + gap + brandTextWidth;
  const startX = W / 2 - totalWidth / 2;

  try {
    doc.addImage(logoImg, "PNG", startX, brandY - logoSize + 1, logoSize, logoSize);
  } catch {
    /* ignore */
  }

  doc.setTextColor(...NAVY_DARK);
  doc.text(brandText, startX + logoSize + gap, brandY, { align: "left" });

  doc.setFont("helvetica", "italic");
  doc.setFontSize(7.5);
  doc.setTextColor(...MUTED);
  doc.text(
    L.copyright,
    W / 2,
    brandY + 5,
    { align: "center" },
  );

  const downloadFileName = buildCertFileName(rawTopic, data.authorName);

  if (!options?.skipDownload) {
    doc.save(downloadFileName);
  }
  const blob = doc.output("blob");
  return { certificateId: data.certificateId, verifyUrl, blob, downloadFileName };
};
