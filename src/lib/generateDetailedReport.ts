import jsPDF from "jspdf";
import QRCode from "qrcode";
import { getDocTypeLabel } from "./generateCertificate";
import { annotateTextBlocks, formatDate, sanitize } from "./detailedReportUtils";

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

const SOURCE_COLORS: Array<[number, number, number]> = [
  [193, 18, 31],
  [169, 48, 32],
  [211, 84, 0],
  [146, 43, 33],
  [176, 58, 46],
  [120, 40, 31],
  [203, 67, 53],
  [133, 32, 12],
];

const colorFor = (idx: number): [number, number, number] => {
  if (idx < 0) return [34, 34, 34];
  return SOURCE_COLORS[idx % SOURCE_COLORS.length];
};

const wrapText = (doc: jsPDF, text: string, width: number) =>
  doc.splitTextToSize(sanitize(text), width) as string[];

export const generateDetailedReport = async (data: DetailedReportData) => {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const W = 210;
  const H = 297;
  const MARGIN_X = 15;
  const CONTENT_W = W - MARGIN_X * 2;
  const FOOTER_Y = H - 8;

  const sourceUrlToIndex = new Map<string, number>();
  data.sources.forEach((source, index) => sourceUrlToIndex.set(source.url, index));

  const verifyUrl = `https://antiplagiat-edu.uz/verify/${data.reportId}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 300,
    margin: 0,
    color: { dark: "#7f1d1d", light: "#ffffff" },
  });

  let pageNum = 0;
  let y = 20;

  const drawHeader = (title = "Hujjat tekshirish natijalari") => {
    pageNum += 1;
    doc.setFillColor(123, 22, 27);
    doc.rect(0, 0, W, 14, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("times", "bold");
    doc.setFontSize(13);
    doc.text("ANTIPLAGIAT-EDU.UZ", MARGIN_X, 9);
    doc.setFont("times", "italic");
    doc.setFontSize(8);
    doc.text(title, W - MARGIN_X, 8.8, { align: "right" });

    doc.setDrawColor(180, 180, 180);
    doc.setLineWidth(0.2);
    doc.line(MARGIN_X, 15.5, W - MARGIN_X, 15.5);

    doc.setTextColor(90, 90, 90);
    doc.setFont("times", "normal");
    doc.setFontSize(8);
    doc.text(`Hisobot ID: ${data.reportId}`, MARGIN_X, FOOTER_Y);
    doc.text(`Sahifa ${pageNum}`, W - MARGIN_X, FOOTER_Y, { align: "right" });
  };

  const newPage = (title?: string) => {
    doc.addPage();
    drawHeader(title);
    y = 22;
  };

  const ensureSpace = (needed: number, title?: string) => {
    if (y + needed > H - 18) newPage(title);
  };

  const drawMetricCard = (
    x: number,
    label: string,
    value: string,
    subtitle: string,
    color: [number, number, number],
  ) => {
    const boxW = (CONTENT_W - 8) / 3;
    doc.setDrawColor(198, 198, 198);
    doc.setFillColor(252, 252, 250);
    doc.roundedRect(x, y, boxW, 24, 1.5, 1.5, "FD");
    doc.setFont("times", "bold");
    doc.setFontSize(8);
    doc.setTextColor(90, 90, 90);
    doc.text(label, x + boxW / 2, y + 5, { align: "center" });
    doc.setFontSize(21);
    doc.setTextColor(...color);
    doc.text(value, x + boxW / 2, y + 14, { align: "center" });
    doc.setFont("times", "normal");
    doc.setFontSize(7);
    doc.setTextColor(110, 110, 110);
    doc.text(subtitle, x + boxW / 2, y + 20, { align: "center" });
  };

  const drawParagraph = (
    text: string,
    options?: { color?: [number, number, number]; indent?: number; size?: number; bold?: boolean },
  ) => {
    const size = options?.size ?? 10.5;
    const indent = options?.indent ?? 0;
    const width = CONTENT_W - indent;
    const lines = wrapText(doc, text, width);
    const lineHeight = size * 0.45;
    ensureSpace(lines.length * lineHeight + 2, "To'liq matn");
    doc.setFont("times", options?.bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(...(options?.color ?? [30, 30, 30]));
    doc.text(lines, MARGIN_X + indent, y);
    y += lines.length * lineHeight + 1.5;
  };

  drawHeader();
  y = 22;

  doc.setFont("times", "bold");
  doc.setFontSize(18);
  doc.setTextColor(68, 20, 18);
  doc.text("HUJJAT TEKSHIRISH NATIJALARI", W / 2, y + 2, { align: "center" });
  y += 10;

  doc.setDrawColor(186, 186, 186);
  doc.setLineWidth(0.25);
  doc.rect(MARGIN_X, y, CONTENT_W, 30);
  doc.addImage(qrDataUrl, "PNG", W - MARGIN_X - 24, y + 4, 20, 20);

  doc.setFont("times", "bold");
  doc.setFontSize(10);
  doc.setTextColor(50, 50, 50);
  doc.text("HUJJAT TO'G'RISIDAGI MA'LUMOTLAR", MARGIN_X + 3, y + 5);

  const infoRows: Array<[string, string]> = [
    ["Tekshiruvchi", data.authorName || "Ko'rsatilmagan"],
    ["Hujjat turi", getDocTypeLabel(data.docType)],
    ["Fayl nomi", data.fileName],
    ["Tekshirilgan sana", formatDate(data.date)],
    ["Til", data.detectedLanguage.toUpperCase()],
    ["Gaplar soni", `${data.sentencesAnalyzed}`],
    ["So'zlar soni", `${data.wordCount.toLocaleString()}`],
  ];

  let infoY = y + 10;
  infoRows.forEach(([label, value]) => {
    doc.setFont("times", "bold");
    doc.setFontSize(9);
    doc.text(`${sanitize(label)}:`, MARGIN_X + 3, infoY);
    doc.setFont("times", "normal");
    const text = wrapText(doc, value, 112);
    doc.text(text[0] || "", MARGIN_X + 37, infoY);
    infoY += 4.2;
  });

  doc.setFont("times", "italic");
  doc.setFontSize(7);
  doc.setTextColor(110, 110, 110);
  doc.text("QR orqali hisobot haqiqiyligini tekshirish", W - MARGIN_X - 14, y + 26, { align: "center" });
  y += 38;

  const originalityColor: [number, number, number] =
    data.originalityPercent >= 70 ? [34, 139, 34] : data.originalityPercent >= 50 ? [181, 101, 29] : [193, 18, 31];

  drawMetricCard(MARGIN_X, "ORIGINALLIK", `${data.originalityPercent}%`, "Original matn ulushi", originalityColor);
  drawMetricCard(MARGIN_X + (CONTENT_W - 8) / 3 + 4, "O'ZLASHTIRIB OLISHLAR", `${data.plagiarismPercent}%`, "Mos tushgan qism", [193, 18, 31]);
  drawMetricCard(MARGIN_X + ((CONTENT_W - 8) / 3 + 4) * 2, "AI MATN", `${data.aiPercent}%`, "AI ehtimoli", [132, 53, 142]);
  y += 30;

  doc.setFont("times", "normal");
  doc.setFontSize(9);
  doc.setTextColor(75, 75, 75);
  const explanation = `Originallik — boshqa manbalarda topilmagan matn ulushi. O'zlashtirib olishlar — manbalarga yaqin yoki mos tushgan qismlar. Hisobot namunaviy tekshiruv jadvali va matn ichidagi aniq belgilashlarni ko'rsatadi.`;
  doc.text(wrapText(doc, explanation, CONTENT_W), MARGIN_X, y);
  y += 12;

  doc.setFont("times", "bold");
  doc.setFontSize(12);
  doc.setTextColor(68, 20, 18);
  doc.text(`MANBALAR RO'YXATI (${data.sources.length})`, MARGIN_X, y);
  y += 3;

  doc.setFillColor(123, 22, 27);
  doc.rect(MARGIN_X, y, CONTENT_W, 7, "F");
  doc.setFont("times", "bold");
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text("№", MARGIN_X + 2, y + 4.5);
  doc.text("Ulushi", MARGIN_X + 16, y + 4.5);
  doc.text("Manba", MARGIN_X + 32, y + 4.5);
  doc.text("Qidiruv moduli", W - MARGIN_X - 40, y + 4.5);
  y += 7;

  if (data.sources.length === 0) {
    doc.setFont("times", "italic");
    doc.setTextColor(34, 139, 34);
    doc.setFontSize(10);
    doc.text("Sezilarli matnli moslik topilmadi.", W / 2, y + 8, { align: "center" });
    y += 16;
  } else {
    data.sources.forEach((source, index) => {
      const rowTop = y;
      const sourceTitle = sanitize(source.title || source.url);
      const sourceUrl = sanitize(source.url);
      const module = sanitize(source.module || source.source || "Web");
      const titleLines = wrapText(doc, sourceTitle, 80);
      const urlLines = wrapText(doc, sourceUrl, 80).slice(0, 2);
      const moduleLines = wrapText(doc, module, 36).slice(0, 3);
      const rowHeight = Math.max(11, 4 + (titleLines.length + urlLines.length) * 3.8, 4 + moduleLines.length * 3.8);
      ensureSpace(rowHeight + 2);

      if (index % 2 === 0) {
        doc.setFillColor(250, 248, 245);
        doc.rect(MARGIN_X, rowTop, CONTENT_W, rowHeight, "F");
      }
      const sourceColor = colorFor(index);
      doc.setFillColor(...sourceColor);
      doc.rect(MARGIN_X, rowTop, 1.6, rowHeight, "F");

      doc.setFont("times", "bold");
      doc.setTextColor(45, 45, 45);
      doc.setFontSize(8);
      doc.text(`[${String(index + 1).padStart(2, "0")}]`, MARGIN_X + 2.5, rowTop + 4.5);

      doc.setFillColor(...sourceColor);
      doc.roundedRect(MARGIN_X + 13, rowTop + 1.8, 14, 5.4, 1, 1, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(7.5);
      doc.text(`${source.match}%`, MARGIN_X + 20, rowTop + 5.5, { align: "center" });

      doc.setFont("times", "bold");
      doc.setTextColor(30, 30, 30);
      doc.setFontSize(8.5);
      doc.text(titleLines, MARGIN_X + 32, rowTop + 4.3);
      doc.setFont("times", "normal");
      doc.setTextColor(37, 99, 235);
      doc.setFontSize(6.5);
      doc.text(urlLines, MARGIN_X + 32, rowTop + 4.3 + titleLines.length * 3.6);

      doc.setFont("times", "normal");
      doc.setTextColor(85, 85, 85);
      doc.setFontSize(7.2);
      doc.text(moduleLines, W - MARGIN_X - 40, rowTop + 4.3);

      y += rowHeight + 1;
    });
  }

  newPage("Belgilangan to'liq matn");
  doc.setFont("times", "bold");
  doc.setFontSize(14);
  doc.setTextColor(68, 20, 18);
  doc.text("TO'LIQ MATN VA MANBA BELGILARI", MARGIN_X, y + 1);
  y += 8;

  doc.setDrawColor(193, 18, 31);
  doc.setFillColor(255, 247, 247);
  doc.rect(MARGIN_X, y, CONTENT_W, 16, "FD");
  doc.setFont("times", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(70, 70, 70);
  doc.text("Belgilash tartibi", MARGIN_X + 3, y + 4.5);
  doc.setFont("times", "normal");
  doc.setFontSize(7.5);
  doc.text(wrapText(doc, "Qizil rang bilan ajratilgan matn boshqa manbalarga yaqin bo'lgan qism. Har bir bo'lak yonidagi [01], [02] kabi kodlar yuqoridagi manbalar jadvalidagi raqamga mos keladi.", CONTENT_W - 6), MARGIN_X + 3, y + 8.5);
  y += 22;

  const annotatedBlocks = annotateTextBlocks(data.analyzedText, data.matchedSentences, sourceUrlToIndex);

  annotatedBlocks.forEach((block) => {
    const matched = block.sourceIndex >= 0;
    const blockColor = matched ? colorFor(block.sourceIndex) : [30, 30, 30] as [number, number, number];

    if (block.isHeading) {
      ensureSpace(8, "Belgilangan to'liq matn");
      doc.setFont("times", "bold");
      doc.setFontSize(11.5);
      doc.setTextColor(50, 50, 50);
      doc.text(wrapText(doc, block.text, CONTENT_W), MARGIN_X, y);
      y += 6.5;
      return;
    }

    if (matched) {
      doc.setFillColor(...blockColor);
      doc.roundedRect(MARGIN_X, y - 1.5, 16, 5.5, 1, 1, "F");
      doc.setFont("times", "bold");
      doc.setFontSize(7.5);
      doc.setTextColor(255, 255, 255);
      doc.text(`[${String(block.sourceIndex + 1).padStart(2, "0")}]`, MARGIN_X + 8, y + 2, { align: "center" });

      if (block.match > 0) {
        doc.setTextColor(...blockColor);
        doc.setFont("times", "italic");
        doc.setFontSize(7.5);
        doc.text(`${block.match}% mos`, MARGIN_X + 20, y + 2);
      }
      y += 6;
    }

    drawParagraph(block.text, {
      color: matched ? blockColor : [30, 30, 30],
      size: 10.5,
    });

    if (matched && block.sourceTitle) {
      doc.setFont("times", "italic");
      doc.setFontSize(7.5);
      doc.setTextColor(110, 110, 110);
      doc.text(wrapText(doc, `Manba: ${block.sourceTitle}`, CONTENT_W - 4), MARGIN_X + 4, y);
      y += 4.5;
    }
  });

  newPage("Yakuniy xulosa");
  doc.setFont("times", "bold");
  doc.setFontSize(14);
  doc.setTextColor(68, 20, 18);
  doc.text("YAKUNIY XULOSA", MARGIN_X, y + 1);
  y += 9;

  doc.setDrawColor(186, 186, 186);
  doc.rect(MARGIN_X, y, CONTENT_W, 42);
  const statRows: Array<[string, string]> = [
    ["Tekshirilgan gaplar soni", `${data.sentencesAnalyzed}`],
    ["Moslik topilgan bo'laklar", `${data.matchedSentences.length}`],
    ["Ko'rilgan manbalar", `${data.sourcesChecked}`],
    ["Topilgan manbalar", `${data.sources.length}`],
    ["Originallik", `${data.originalityPercent}%`],
    ["AI ehtimoli", `${data.aiPercent}%`],
  ];

  statRows.forEach(([label, value], index) => {
    const rowY = y + 3 + index * 6.3;
    if (index % 2 === 0) {
      doc.setFillColor(250, 248, 245);
      doc.rect(MARGIN_X + 0.3, rowY - 2.5, CONTENT_W - 0.6, 6, "F");
    }
    doc.setFont("times", "normal");
    doc.setFontSize(9);
    doc.setTextColor(65, 65, 65);
    doc.text(label, MARGIN_X + 3, rowY + 1);
    doc.setFont("times", "bold");
    doc.setTextColor(68, 20, 18);
    doc.text(value, W - MARGIN_X - 3, rowY + 1, { align: "right" });
  });
  y += 50;

  const conclusion =
    data.originalityPercent >= 70
      ? `Hujjatning originallik darajasi ${data.originalityPercent}% bo'lib, maqbul me'yorga javob beradi. Topilgan mos qismlar yuqorida manbalar kesimida ko'rsatildi. Qizil bilan ajratilgan bo'laklar qayta ko'rib chiqilsa, hujjat yanada mustahkam akademik ko'rinishga ega bo'ladi.`
      : `Hujjatning originallik darajasi ${data.originalityPercent}% bo'lib, qayta ishlash tavsiya etiladi. Yuqorida qizil bilan ajratilgan qismlar va manba kodlari asosida har bir bo'lakni alohida tahrirlash yoki to'g'ri iqtibos bilan berish kerak.`;

  drawParagraph(conclusion, { size: 10.5 });

  doc.setDrawColor(120, 120, 120);
  doc.line(MARGIN_X, H - 34, MARGIN_X + 62, H - 34);
  doc.setFont("times", "italic");
  doc.setFontSize(8);
  doc.setTextColor(100, 100, 100);
  doc.text("Antiplagiat-Edu tizimi tomonidan tasdiqlangan", MARGIN_X, H - 29);
  doc.text(`Sana: ${formatDate(data.date)}`, MARGIN_X, H - 24);
  doc.addImage(qrDataUrl, "PNG", W - MARGIN_X - 24, H - 42, 22, 22);
  doc.text("Tekshirish", W - MARGIN_X - 13, H - 16, { align: "center" });

  doc.save(`hisobot-${data.reportId}.pdf`);
  return { reportId: data.reportId, verifyUrl };
};
