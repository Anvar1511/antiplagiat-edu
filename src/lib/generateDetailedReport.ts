import jsPDF from "jspdf";
import QRCode from "qrcode";
import { getDocTypeLabel } from "./generateCertificate";

export interface DetailedReportData {
  fileName: string;
  docType: string;
  authorName?: string;
  date: string;
  reportId: string;
  originalityPercent: number;
  plagiarismPercent: number;
  aiPercent: number;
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
}

// jsPDF helvetica/times fontlari uchun maxsus belgilarni standartlashtirish
const sanitize = (s: string): string =>
  (s || "")
    .replace(/[\u2018\u2019\u02BB\u02BC`']/g, "'")
    .replace(/[\u201C\u201D\u201E]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u00A0/g, " ");

const formatDate = (raw: string): string => {
  const m = raw.match(/(\d{4})[^\d]?(\d{1,2})[^\d]?(\d{1,2})/);
  if (m) return `${m[3].padStart(2, "0")}.${m[2].padStart(2, "0")}.${m[1]}`;
  return raw;
};

// Matnni jumlalarga ajratish (edge funksiyasidagi splitSentences bilan bir xil mantiq)
const splitSentences = (text: string): string[] => {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
};

// Jumlani normalizatsiya qilish (taqqoslash uchun)
const normSentence = (s: string): string =>
  s.toLowerCase().replace(/[^a-zа-яё0-9\s]/gi, "").replace(/\s+/g, " ").trim();

interface AnnotatedChunk {
  text: string;
  sourceIndex: number; // -1 = original
  match: number;
}

// Matnni jumla jumla tahlil qilib, har birini manbaga bog'lash
const annotateText = (
  fullText: string,
  matched: DetailedReportData["matchedSentences"],
  sourceUrlToIndex: Map<string, number>,
): AnnotatedChunk[] => {
  const sentences = splitSentences(fullText);
  // Matched jumlalarni tezkor qidirish uchun map
  const matchedMap = new Map<string, { match: number; sourceIndex: number }>();
  for (const m of matched) {
    const key = normSentence(m.sentence).slice(0, 80);
    if (!key) continue;
    const idx = sourceUrlToIndex.get(m.sourceUrl) ?? -1;
    matchedMap.set(key, { match: m.match, sourceIndex: idx });
  }

  return sentences.map<AnnotatedChunk>((sent) => {
    const key = normSentence(sent).slice(0, 80);
    const hit = matchedMap.get(key);
    if (hit) {
      return { text: sent, sourceIndex: hit.sourceIndex, match: hit.match };
    }
    // Fuzzy: agar qisqaroq variant ham matched bo'lsa
    for (const [mk, mv] of matchedMap) {
      if (mk.length > 30 && key.includes(mk.slice(0, 50))) {
        return { text: sent, sourceIndex: mv.sourceIndex, match: mv.match };
      }
    }
    return { text: sent, sourceIndex: -1, match: 0 };
  });
};

// Rang jadval (manba indeksiga qarab — ko'p manbali matnlarda har biri o'z rangida)
const SOURCE_COLORS: Array<[number, number, number]> = [
  [220, 38, 38],   // qizil
  [217, 119, 6],   // to'q sariq
  [180, 83, 9],    // jigarrang-sariq
  [124, 58, 237],  // binafsha
  [219, 39, 119],  // pushti
  [16, 185, 129],  // yashil-ko'k
  [37, 99, 235],   // ko'k
  [234, 88, 12],   // qizg'ish
];

const colorFor = (idx: number): [number, number, number] => {
  if (idx < 0) return [40, 40, 40];
  return SOURCE_COLORS[idx % SOURCE_COLORS.length];
};

export const generateDetailedReport = async (data: DetailedReportData) => {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const W = 210;
  const H = 297;
  const MARGIN_X = 18;
  const CONTENT_W = W - MARGIN_X * 2;

  // Manba url -> index
  const sourceUrlToIndex = new Map<string, number>();
  data.sources.forEach((s, i) => sourceUrlToIndex.set(s.url, i));

  // QR
  const verifyUrl = `https://antiplagiat-edu.uz/verify/${data.reportId}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 300,
    margin: 0,
    color: { dark: "#0a2540", light: "#ffffff" },
  });

  // ─────── HEADER (har sahifada) ───────
  let pageNum = 0;
  const totalPagesPlaceholder = "{TOTAL}";

  const drawHeader = () => {
    pageNum++;
    // Logo / nom
    doc.setFillColor(10, 37, 64);
    doc.rect(0, 0, W, 14, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(255, 255, 255);
    doc.text("ANTIPLAGIAT-EDU.UZ", MARGIN_X, 9);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(220, 220, 220);
    doc.text("Hujjat tekshirish hisoboti", W - MARGIN_X, 9, { align: "right" });

    // Sahifa raqami pastda
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text(
      `Hisobot ID: ${data.reportId}  •  Sahifa ${pageNum}`,
      W / 2,
      H - 6,
      { align: "center" },
    );
  };

  let y = 0;
  const newPage = () => {
    doc.addPage();
    drawHeader();
    y = 22;
  };
  const ensureSpace = (h: number) => {
    if (y + h > H - 14) newPage();
  };

  drawHeader();
  y = 22;

  // ═══════════════════════════════════════════════════════════
  // SAHIFA 1 — XULOSA
  // ═══════════════════════════════════════════════════════════

  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(10, 37, 64);
  doc.text("Hujjat tekshirish natijalari", MARGIN_X, y + 4);
  y += 12;

  // Meta ma'lumot bloki
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(80, 80, 80);
  const docLabel = getDocTypeLabel(data.docType);
  const meta = [
    ["Tekshiruvchi:", data.authorName || "Ko'rsatilmagan"],
    ["Hujjat turi:", docLabel],
    ["Fayl nomi:", data.fileName],
    ["Tekshirilgan sana:", formatDate(data.date)],
    ["Til:", data.detectedLanguage.toUpperCase()],
    ["So'zlar / Jumlalar:", `${data.wordCount.toLocaleString()} / ${data.sentencesAnalyzed}`],
  ];
  for (const [k, v] of meta) {
    doc.setFont("helvetica", "bold");
    doc.text(sanitize(k), MARGIN_X, y);
    doc.setFont("helvetica", "normal");
    doc.text(sanitize(v), MARGIN_X + 38, y);
    y += 4.5;
  }
  y += 3;

  // QR kod (o'ng yuqori)
  doc.addImage(qrDataUrl, "PNG", W - MARGIN_X - 22, 22, 22, 22);
  doc.setFontSize(7);
  doc.setTextColor(100, 100, 100);
  doc.text("Haqiqiyligini tekshirish", W - MARGIN_X - 11, 47, { align: "center" });

  // ─────── KATTA NATIJA KARTOCHKALARI ───────
  const cardY = y + 2;
  const cardH = 28;
  const cardW = (CONTENT_W - 6) / 3;

  const drawCard = (
    x: number,
    label: string,
    value: string,
    color: [number, number, number],
    sub: string,
  ) => {
    // ramka
    doc.setFillColor(248, 250, 252);
    doc.rect(x, cardY, cardW, cardH, "F");
    doc.setDrawColor(220, 220, 220);
    doc.setLineWidth(0.2);
    doc.rect(x, cardY, cardW, cardH);
    // label
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text(label, x + cardW / 2, cardY + 5, { align: "center" });
    // qiymat
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(...color);
    doc.text(value, x + cardW / 2, cardY + 17, { align: "center" });
    // sub
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(120, 120, 120);
    doc.text(sub, x + cardW / 2, cardY + 24, { align: "center" });
  };

  const origColor: [number, number, number] =
    data.originalityPercent >= 70 ? [22, 163, 74] : data.originalityPercent >= 50 ? [217, 119, 6] : [220, 38, 38];

  drawCard(MARGIN_X, "ORIGINALLIK", `${data.originalityPercent}%`, origColor, "Mustaqil yozilgan");
  drawCard(MARGIN_X + cardW + 3, "PLAGIAT", `${data.plagiarismPercent}%`, [220, 38, 38], "Mos kelgan qism");
  drawCard(MARGIN_X + (cardW + 3) * 2, "AI MATN", `${data.aiPercent}%`, [124, 58, 237], "Sun'iy intellekt");

  y = cardY + cardH + 6;

  // Originallik chizig'i
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(40, 40, 40);
  doc.text("Originallik shkalasi", MARGIN_X, y);
  y += 3;
  const barH = 5;
  doc.setFillColor(230, 230, 230);
  doc.rect(MARGIN_X, y, CONTENT_W, barH, "F");
  const origW = (CONTENT_W * data.originalityPercent) / 100;
  doc.setFillColor(...origColor);
  doc.rect(MARGIN_X, y, origW, barH, "F");
  doc.setFillColor(220, 38, 38);
  doc.rect(MARGIN_X + origW, y, CONTENT_W - origW, barH, "F");
  y += barH + 2;
  doc.setFontSize(7);
  doc.setTextColor(80, 80, 80);
  doc.text(`Original: ${data.originalityPercent}%`, MARGIN_X, y + 2);
  doc.text(`Plagiat: ${data.plagiarismPercent}%`, W - MARGIN_X, y + 2, { align: "right" });
  y += 7;

  // ─────── MANBALAR JADVALI ───────
  ensureSpace(20);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(10, 37, 64);
  doc.text(`Topilgan manbalar (${data.sources.length})`, MARGIN_X, y);
  y += 2;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 100, 100);
  doc.text(
    "Hujjatdagi qaysi qism qaysi manbadan ekanligi keyingi sahifalarda rangli belgilangan.",
    MARGIN_X,
    y + 4,
  );
  y += 8;

  // Jadval header
  const colNo = 8;
  const colMatch = 14;
  const colTitle = CONTENT_W - colNo - colMatch - 32;
  const colModule = 32;

  doc.setFillColor(10, 37, 64);
  doc.rect(MARGIN_X, y, CONTENT_W, 6, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text("№", MARGIN_X + 2, y + 4);
  doc.text("Mos %", MARGIN_X + colNo + 2, y + 4);
  doc.text("Manba", MARGIN_X + colNo + colMatch + 2, y + 4);
  doc.text("Qidiruv moduli", MARGIN_X + colNo + colMatch + colTitle + 2, y + 4);
  y += 6;

  if (data.sources.length === 0) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(9);
    doc.setTextColor(22, 163, 74);
    doc.text(
      "Hech qanday sezilarli mos manba topilmadi — matn yuqori darajada original.",
      W / 2,
      y + 8,
      { align: "center" },
    );
    y += 16;
  } else {
    data.sources.forEach((src, i) => {
      ensureSpace(14);
      const rowH = 11;
      // Zebra
      if (i % 2 === 0) {
        doc.setFillColor(248, 250, 252);
        doc.rect(MARGIN_X, y, CONTENT_W, rowH, "F");
      }
      // Rang chap chiziqcha (manba rangi)
      const c = colorFor(i);
      doc.setFillColor(...c);
      doc.rect(MARGIN_X, y, 1.5, rowH, "F");

      // №
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(60, 60, 60);
      doc.text(`[${String(i + 1).padStart(2, "0")}]`, MARGIN_X + 2, y + 4);

      // Mos %
      const matchColor: [number, number, number] =
        src.match >= 50 ? [220, 38, 38] : src.match >= 20 ? [217, 119, 6] : [100, 100, 100];
      doc.setFillColor(...matchColor);
      doc.roundedRect(MARGIN_X + colNo, y + 1.5, 12, 5, 1, 1, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(7);
      doc.text(`${src.match}%`, MARGIN_X + colNo + 6, y + 5, { align: "center" });

      // Title + url
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(20, 20, 20);
      const title = sanitize(src.title || "Manba");
      const titleLines = doc.splitTextToSize(title, colTitle - 4);
      doc.text(titleLines[0] || "", MARGIN_X + colNo + colMatch + 2, y + 4);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.5);
      doc.setTextColor(37, 99, 235);
      const urlShort = src.url.length > 80 ? src.url.slice(0, 78) + "..." : src.url;
      doc.text(urlShort, MARGIN_X + colNo + colMatch + 2, y + 8);
      doc.setTextColor(100, 100, 100);
      doc.text(`[${src.source || "Web"}]`, MARGIN_X + colNo + colMatch + 2, y + 10.5);

      // Module
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.setTextColor(80, 80, 80);
      const modLines = doc.splitTextToSize(sanitize(src.module || "—"), colModule - 2);
      doc.text(modLines.slice(0, 2), MARGIN_X + colNo + colMatch + colTitle + 2, y + 4);

      y += rowH;
    });
  }

  // ═══════════════════════════════════════════════════════════
  // SAHIFA 2+ — TO'LIQ MATN (RANGLI BELGILANGAN)
  // ═══════════════════════════════════════════════════════════

  newPage();

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(10, 37, 64);
  doc.text("Hujjatning to'liq matni", MARGIN_X, y + 2);
  y += 7;

  // Legenda
  doc.setFillColor(254, 242, 242);
  doc.setDrawColor(220, 38, 38);
  doc.setLineWidth(0.3);
  doc.rect(MARGIN_X, y, CONTENT_W, 12, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(40, 40, 40);
  doc.text("Belgilash tizimi:", MARGIN_X + 2, y + 4);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(60, 60, 60);
  doc.text(
    "Qizil/rangli matn — boshqa manbadan topilgan qism. [01], [02] ... — manbalar ro'yxatidagi raqam.",
    MARGIN_X + 2,
    y + 8,
  );
  doc.text(
    "Qora matn — hujjatning original (mustaqil yozilgan) qismi.",
    MARGIN_X + 2,
    y + 11,
  );
  y += 16;

  // Annotated matn
  const annotated = annotateText(data.analyzedText, data.matchedSentences, sourceUrlToIndex);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const lineH = 4.2;

  // X kursori (chap), satr bo'yicha so'z-so'z chizamiz (rangli jumla uchun)
  let x = MARGIN_X;
  const rightEdge = W - MARGIN_X;

  const writeWord = (word: string, color: [number, number, number], underline: boolean) => {
    doc.setTextColor(...color);
    const ww = doc.getTextWidth(word + " ");
    if (x + ww > rightEdge) {
      x = MARGIN_X;
      y += lineH;
      ensureSpace(lineH);
    }
    doc.text(word, x, y);
    if (underline) {
      doc.setDrawColor(...color);
      doc.setLineWidth(0.2);
      doc.line(x, y + 0.8, x + doc.getTextWidth(word), y + 0.8);
    }
    x += ww;
  };

  ensureSpace(lineH);

  for (const chunk of annotated) {
    const color = colorFor(chunk.sourceIndex);
    const isMatched = chunk.sourceIndex >= 0;
    // Manba raqami marker (boshida)
    if (isMatched) {
      doc.setFont("helvetica", "bold");
      writeWord(`[${String(chunk.sourceIndex + 1).padStart(2, "0")}]`, color, false);
      doc.setFont("helvetica", "normal");
    }
    const words = sanitize(chunk.text).split(/\s+/);
    for (const w of words) {
      if (!w) continue;
      writeWord(w, color, isMatched);
    }
  }

  // ═══════════════════════════════════════════════════════════
  // OXIRGI SAHIFA — STATISTIKA / IMZO
  // ═══════════════════════════════════════════════════════════

  newPage();

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(10, 37, 64);
  doc.text("Tekshiruv statistikasi va xulosa", MARGIN_X, y + 2);
  y += 10;

  // Statistika quti
  const statRows: Array<[string, string]> = [
    ["Tekshirilgan jumlalar soni", `${data.sentencesAnalyzed}`],
    ["Manbaga mos kelgan jumlalar", `${data.matchedSentences.length}`],
    ["Qidirilgan manbalar (ko'rilgan)", `${data.sourcesChecked}`],
    ["Topilgan mos manbalar", `${data.sources.length}`],
    ["Qidiruv modullari soni", `15 ta`],
  ];
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.2);
  doc.rect(MARGIN_X, y, CONTENT_W, statRows.length * 7 + 2);
  statRows.forEach(([k, v], i) => {
    const ry = y + 2 + i * 7;
    if (i % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(MARGIN_X + 0.2, ry - 1.5, CONTENT_W - 0.4, 7, "F");
    }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(70, 70, 70);
    doc.text(sanitize(k), MARGIN_X + 3, ry + 3);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(10, 37, 64);
    doc.text(sanitize(v), W - MARGIN_X - 3, ry + 3, { align: "right" });
  });
  y += statRows.length * 7 + 8;

  // Xulosa matni
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(10, 37, 64);
  doc.text("Yakuniy xulosa", MARGIN_X, y);
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(40, 40, 40);
  const conclusion =
    data.originalityPercent >= 70
      ? `Hujjatning originallik darajasi (${data.originalityPercent}%) belgilangan me'yorga (70%) javob beradi. Tekshiruv ${data.sources.length} ta manbada amalga oshirildi va ${data.matchedSentences.length} ta jumlada o'xshashlik topildi. Mazkur ish antiplagiat tekshiruvidan muvaffaqiyatli o'tdi.`
      : `Diqqat: hujjatning originallik darajasi (${data.originalityPercent}%) belgilangan me'yordan (70%) past. ${data.matchedSentences.length} ta jumla tashqi manbalardan topildi. Yuqorida belgilangan rangli qismlarni qayta ishlash va o'z so'zlaringiz bilan qayta yozish tavsiya etiladi.`;
  const lines = doc.splitTextToSize(sanitize(conclusion), CONTENT_W);
  doc.text(lines, MARGIN_X, y);
  y += lines.length * 4.5 + 8;

  // Imzo qatori
  doc.setDrawColor(120, 120, 120);
  doc.setLineWidth(0.3);
  doc.line(MARGIN_X, H - 30, MARGIN_X + 60, H - 30);
  doc.setFont("helvetica", "italic");
  doc.setFontSize(8);
  doc.setTextColor(100, 100, 100);
  doc.text("Antiplagiat-Edu tizimi rasmiy tasdiqladi", MARGIN_X, H - 26);
  doc.text(`Sana: ${formatDate(data.date)}`, MARGIN_X, H - 22);

  // O'ngda QR
  doc.addImage(qrDataUrl, "PNG", W - MARGIN_X - 22, H - 38, 22, 22);
  doc.setFontSize(7);
  doc.text("Tekshirish", W - MARGIN_X - 11, H - 14, { align: "center" });

  // Total pages — barcha sahifalarga yozish (skip - hozir ID yetarli)
  // (jsPDF da retro-update qilish murakkab — bo'sh qoldiramiz)

  doc.save(`hisobot-${data.reportId}.pdf`);
  return { reportId: data.reportId, verifyUrl };
};
