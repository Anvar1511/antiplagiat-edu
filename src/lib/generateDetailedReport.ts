import jsPDF from "jspdf";
import QRCode from "qrcode";
import { getDocTypeLabel } from "./generateCertificate";
import { annotateDocument, formatDate, sanitize, type SentenceAnnotation } from "./detailedReportUtils";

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

// Distinct, sample-like red-family palette for source highlights
const SOURCE_COLORS: Array<[number, number, number]> = [
  [200, 30, 45],   // bright red
  [220, 90, 40],   // orange-red
  [170, 60, 110],  // magenta
  [180, 80, 30],   // brown-orange
  [140, 40, 60],   // wine
  [210, 50, 80],   // pink-red
  [230, 110, 50],  // tangerine
  [120, 50, 80],   // plum
];

const TEXT_COLOR: [number, number, number] = [25, 25, 28];
const MUTED_COLOR: [number, number, number] = [110, 110, 110];
const BORDER_COLOR: [number, number, number] = [200, 200, 200];
const PRIMARY_DARK: [number, number, number] = [78, 17, 22];
const PRIMARY: [number, number, number] = [123, 22, 27];

const colorFor = (idx: number): [number, number, number] => {
  if (idx < 0) return TEXT_COLOR;
  return SOURCE_COLORS[idx % SOURCE_COLORS.length];
};

export const generateDetailedReport = async (data: DetailedReportData) => {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const W = 210;
  const H = 297;
  const MARGIN_X = 18;
  const MARGIN_TOP = 22;
  const MARGIN_BOTTOM = 18;
  const CONTENT_W = W - MARGIN_X * 2;
  const FOOTER_Y = H - 8;

  const sourceUrlToIndex = new Map<string, number>();
  data.sources.forEach((source, index) => sourceUrlToIndex.set(source.url, index));

  const verifyUrl = `https://antiplagiat-edu.uz/verify/${data.reportId}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 320,
    margin: 0,
    color: { dark: "#7b161b", light: "#ffffff" },
  });

  let pageNum = 0;
  let y = MARGIN_TOP;

  // ─── HEADER / FOOTER ──────────────────────────────────────────
  const drawHeader = (subtitle = "Hujjat tekshirish hisoboti") => {
    pageNum += 1;
    // Top accent band
    doc.setFillColor(...PRIMARY);
    doc.rect(0, 0, W, 12, "F");
    doc.setFillColor(...PRIMARY_DARK);
    doc.rect(0, 12, W, 1.4, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("times", "bold");
    doc.setFontSize(12);
    doc.text("ANTIPLAGIAT-EDU.UZ", MARGIN_X, 8);
    doc.setFont("times", "italic");
    doc.setFontSize(8.5);
    doc.text(subtitle, W - MARGIN_X, 8, { align: "right" });

    // Footer
    doc.setDrawColor(...BORDER_COLOR);
    doc.setLineWidth(0.2);
    doc.line(MARGIN_X, H - 12, W - MARGIN_X, H - 12);
    doc.setTextColor(...MUTED_COLOR);
    doc.setFont("times", "normal");
    doc.setFontSize(8);
    doc.text(`Hisobot ID: ${data.reportId}`, MARGIN_X, FOOTER_Y);
    doc.text("antiplagiat-edu.uz", W / 2, FOOTER_Y, { align: "center" });
    doc.text(`Sahifa ${pageNum}`, W - MARGIN_X, FOOTER_Y, { align: "right" });
  };

  const newPage = (subtitle?: string) => {
    doc.addPage();
    drawHeader(subtitle);
    y = MARGIN_TOP;
  };

  const ensureSpace = (needed: number, subtitle?: string) => {
    if (y + needed > H - MARGIN_BOTTOM) newPage(subtitle);
  };

  const wrap = (text: string, width: number, fontSize: number, style: "normal" | "bold" | "italic" = "normal") => {
    doc.setFont("times", style);
    doc.setFontSize(fontSize);
    return doc.splitTextToSize(sanitize(text), width) as string[];
  };

  // ─── PAGE 1: COVER + DOCUMENT INFO + METRICS + SOURCES TABLE ──
  drawHeader("Tekshiruv hisoboti");

  // Title block
  doc.setFont("times", "bold");
  doc.setFontSize(16);
  doc.setTextColor(...PRIMARY_DARK);
  doc.text("HUJJAT TEKSHIRISH HISOBOTI", W / 2, y + 4, { align: "center" });
  doc.setFont("times", "italic");
  doc.setFontSize(9.5);
  doc.setTextColor(...MUTED_COLOR);
  doc.text("Antiplagiat-Edu plagiat va AI matn aniqlash tizimi", W / 2, y + 10, { align: "center" });
  y += 16;

  // Decorative double line
  doc.setDrawColor(...PRIMARY);
  doc.setLineWidth(0.6);
  doc.line(MARGIN_X, y, W - MARGIN_X, y);
  doc.setLineWidth(0.2);
  doc.line(MARGIN_X, y + 1.2, W - MARGIN_X, y + 1.2);
  y += 6;

  // Document information panel
  const infoBoxH = 40;
  doc.setDrawColor(...BORDER_COLOR);
  doc.setFillColor(252, 250, 247);
  doc.rect(MARGIN_X, y, CONTENT_W, infoBoxH, "FD");

  // QR on the right
  doc.addImage(qrDataUrl, "PNG", W - MARGIN_X - 30, y + 5, 26, 26);
  doc.setFont("times", "italic");
  doc.setFontSize(7);
  doc.setTextColor(...MUTED_COLOR);
  doc.text("Haqiqiyligini tekshirish", W - MARGIN_X - 17, y + 35, { align: "center" });

  // Info heading
  doc.setFont("times", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...PRIMARY_DARK);
  doc.text("HUJJAT MA'LUMOTLARI", MARGIN_X + 4, y + 6);
  doc.setDrawColor(...PRIMARY);
  doc.setLineWidth(0.3);
  doc.line(MARGIN_X + 4, y + 7.5, MARGIN_X + 60, y + 7.5);

  const infoRows: Array<[string, string]> = [
    ["Tekshiruvchi", data.authorName || "Ko'rsatilmagan"],
    ["Hujjat turi", getDocTypeLabel(data.docType)],
    ["Fayl nomi", data.fileName],
    ["Tekshirilgan sana", formatDate(data.date)],
    ["Hisobot ID", data.reportId],
    ["Til / So'zlar", `${data.detectedLanguage.toUpperCase()} / ${data.wordCount.toLocaleString()} so'z`],
  ];

  let infoY = y + 12;
  infoRows.forEach(([label, value]) => {
    doc.setFont("times", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(80, 80, 80);
    doc.text(`${sanitize(label)}:`, MARGIN_X + 4, infoY);
    doc.setFont("times", "normal");
    doc.setTextColor(...TEXT_COLOR);
    const lines = wrap(value, 100, 8.5);
    doc.text(lines[0] || "", MARGIN_X + 38, infoY);
    infoY += 4.6;
  });

  y += infoBoxH + 6;

  // Metric cards (3 large)
  const metricH = 26;
  const cardW = (CONTENT_W - 8) / 3;
  const drawMetric = (
    x: number,
    label: string,
    value: string,
    sublabel: string,
    accent: [number, number, number],
  ) => {
    doc.setDrawColor(...BORDER_COLOR);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(x, y, cardW, metricH, 1.5, 1.5, "FD");
    // Top accent strip
    doc.setFillColor(...accent);
    doc.rect(x, y, cardW, 1.6, "F");

    doc.setFont("times", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED_COLOR);
    doc.text(label, x + cardW / 2, y + 6, { align: "center" });

    doc.setFontSize(20);
    doc.setTextColor(...accent);
    doc.text(value, x + cardW / 2, y + 16, { align: "center" });

    doc.setFont("times", "normal");
    doc.setFontSize(7);
    doc.setTextColor(...MUTED_COLOR);
    doc.text(sublabel, x + cardW / 2, y + 22, { align: "center" });
  };

  const originalityColor: [number, number, number] =
    data.originalityPercent >= 70 ? [34, 120, 50] : data.originalityPercent >= 50 ? [181, 101, 29] : [193, 18, 31];

  drawMetric(MARGIN_X, "ORIGINALLIK", `${data.originalityPercent}%`, "Mustaqil yozilgan qism", originalityColor);
  drawMetric(MARGIN_X + cardW + 4, "O'ZLASHTIRISH", `${data.plagiarismPercent}%`, "Manbalar bilan mos", [193, 18, 31]);
  drawMetric(MARGIN_X + (cardW + 4) * 2, "AI EHTIMOLI", `${data.aiPercent}%`, "Sun'iy intellekt yozuvi", [132, 53, 142]);
  y += metricH + 6;

  // Explanation strip
  doc.setFont("times", "italic");
  doc.setFontSize(8);
  doc.setTextColor(...MUTED_COLOR);
  const expl = "Originallik — boshqa manbalardan topilmagan matn ulushi. O'zlashtirish — tashqi manbalarga mos tushgan qismlar. Quyida har bir manba va matn ichidagi aniq belgilashlar keltirilgan.";
  const explLines = wrap(expl, CONTENT_W, 8, "italic");
  doc.text(explLines, MARGIN_X, y);
  y += explLines.length * 3.4 + 4;

  // ─── SOURCES TABLE ─────────────────────────────────────────────
  doc.setFont("times", "bold");
  doc.setFontSize(11.5);
  doc.setTextColor(...PRIMARY_DARK);
  doc.text(`TOPILGAN MANBALAR (${data.sources.length})`, MARGIN_X, y);
  y += 2.5;
  doc.setDrawColor(...PRIMARY);
  doc.setLineWidth(0.4);
  doc.line(MARGIN_X, y, MARGIN_X + 70, y);
  y += 3;

  // Table header
  doc.setFillColor(...PRIMARY);
  doc.rect(MARGIN_X, y, CONTENT_W, 7, "F");
  doc.setFont("times", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text("№", MARGIN_X + 3, y + 4.7);
  doc.text("Mos %", MARGIN_X + 14, y + 4.7);
  doc.text("Manba (sarlavha va URL)", MARGIN_X + 32, y + 4.7);
  doc.text("Qidiruv moduli", W - MARGIN_X - 42, y + 4.7);
  y += 7;

  if (data.sources.length === 0) {
    doc.setFillColor(245, 250, 245);
    doc.rect(MARGIN_X, y, CONTENT_W, 12, "F");
    doc.setFont("times", "italic");
    doc.setFontSize(10);
    doc.setTextColor(34, 120, 50);
    doc.text("Sezilarli matnli moslik topilmadi - matn original deb baholanadi.", W / 2, y + 7.5, { align: "center" });
    y += 14;
  } else {
    data.sources.forEach((source, index) => {
      const accent = colorFor(index);
      const titleLines = wrap(sanitize(source.title || source.url), 92, 8.5, "bold");
      const urlLines = wrap(sanitize(source.url), 92, 7).slice(0, 2);
      const moduleLines = wrap(sanitize(source.module || source.source || "Web qidiruv"), 38, 7.5).slice(0, 3);

      const rowH = Math.max(
        12,
        4 + titleLines.length * 3.6 + urlLines.length * 2.8 + 2,
        4 + moduleLines.length * 3.4 + 2,
      );
      ensureSpace(rowH + 3);

      // Zebra row
      if (index % 2 === 1) {
        doc.setFillColor(250, 248, 245);
        doc.rect(MARGIN_X, y, CONTENT_W, rowH, "F");
      }
      // Left accent bar (source color)
      doc.setFillColor(...accent);
      doc.rect(MARGIN_X, y, 2, rowH, "F");
      // Border
      doc.setDrawColor(230, 226, 220);
      doc.setLineWidth(0.15);
      doc.line(MARGIN_X, y + rowH, W - MARGIN_X, y + rowH);

      // Source number badge
      doc.setFont("times", "bold");
      doc.setFontSize(9);
      doc.setTextColor(...accent);
      doc.text(`[${String(index + 1).padStart(2, "0")}]`, MARGIN_X + 4, y + 5.5);

      // Match percentage badge
      doc.setFillColor(...accent);
      doc.roundedRect(MARGIN_X + 13, y + 2.2, 13, 5.2, 1, 1, "F");
      doc.setFont("times", "bold");
      doc.setFontSize(7.5);
      doc.setTextColor(255, 255, 255);
      doc.text(`${source.match}%`, MARGIN_X + 19.5, y + 5.8, { align: "center" });

      // Title + URL
      doc.setFont("times", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(...TEXT_COLOR);
      doc.text(titleLines, MARGIN_X + 32, y + 5);
      doc.setFont("times", "normal");
      doc.setFontSize(7);
      doc.setTextColor(37, 99, 235);
      doc.text(urlLines, MARGIN_X + 32, y + 5 + titleLines.length * 3.6);

      // Module
      doc.setFont("times", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(85, 85, 85);
      doc.text(moduleLines, W - MARGIN_X - 42, y + 5);

      y += rowH;
    });
  }

  // ─── PAGE 2+: ANNOTATED FULL TEXT ─────────────────────────────
  newPage("Belgilangan to'liq matn");

  // Section title
  doc.setFont("times", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...PRIMARY_DARK);
  doc.text("BELGILANGAN TO'LIQ MATN", MARGIN_X, y + 1);
  doc.setDrawColor(...PRIMARY);
  doc.setLineWidth(0.4);
  doc.line(MARGIN_X, y + 3, MARGIN_X + 70, y + 3);
  y += 8;

  // Legend box
  doc.setDrawColor(...BORDER_COLOR);
  doc.setFillColor(253, 248, 248);
  doc.rect(MARGIN_X, y, CONTENT_W, 14, "FD");
  doc.setFont("times", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...PRIMARY_DARK);
  doc.text("Belgilash tartibi:", MARGIN_X + 3, y + 4.5);

  // Sample colored box + text
  doc.setFillColor(255, 215, 215);
  doc.rect(MARGIN_X + 28, y + 2.2, 6, 3, "F");
  doc.setFont("times", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...TEXT_COLOR);
  doc.text("- manbalarga mos jumla", MARGIN_X + 35, y + 4.5);
  doc.setFont("times", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(...PRIMARY);
  doc.text("[01]", MARGIN_X + 80, y + 4.5);
  doc.setFont("times", "normal");
  doc.setTextColor(...TEXT_COLOR);
  doc.text("- manba raqami (yuqoridagi jadvaldan)", MARGIN_X + 88, y + 4.5);

  doc.setFont("times", "italic");
  doc.setFontSize(7);
  doc.setTextColor(...MUTED_COLOR);
  doc.text("Har bir rangli belgi - alohida tashqi manbaga ishora qiladi. Qora rangdagi matn - mustaqil yozilgan original qism.", MARGIN_X + 3, y + 10.5);
  y += 18;

  // Annotate the document
  const annotated = annotateDocument(data.analyzedText, data.matchedSentences, sourceUrlToIndex);

  // Render paragraphs
  const renderInlineParagraph = (sentences: SentenceAnnotation[]) => {
    const fontSize = 10;
    const lineHeight = 4.7;
    const spaceWidth = (() => {
      doc.setFont("times", "normal");
      doc.setFontSize(fontSize);
      return doc.getTextWidth(" ");
    })();

    // Layout token-by-sentence on lines
    let cursorX = MARGIN_X;
    let lineSentences: Array<{
      text: string;
      x: number;
      width: number;
      sourceIndex: number;
      isMatched: boolean;
    }> = [];

    const flushLine = () => {
      if (lineSentences.length === 0) return;
      ensureSpace(lineHeight + 1, "Belgilangan to'liq matn");

      // Draw highlights first (background)
      for (const seg of lineSentences) {
        if (seg.isMatched) {
          const color = colorFor(seg.sourceIndex);
          // Soft red/colored background
          doc.setFillColor(color[0], color[1], color[2]);
          doc.setGState(new (doc as any).GState({ opacity: 0.14 }));
          doc.rect(seg.x - 0.4, y - 3.5, seg.width + 0.8, lineHeight - 0.4, "F");
          doc.setGState(new (doc as any).GState({ opacity: 1 }));
        }
      }

      // Draw text
      for (const seg of lineSentences) {
        doc.setFont("times", seg.isMatched ? "bold" : "normal");
        doc.setFontSize(fontSize);
        if (seg.isMatched) {
          const c = colorFor(seg.sourceIndex);
          doc.setTextColor(c[0] * 0.6, c[1] * 0.4, c[2] * 0.4);
        } else {
          doc.setTextColor(...TEXT_COLOR);
        }
        doc.text(seg.text, seg.x, y);

        // Underline for matched
        if (seg.isMatched) {
          const c = colorFor(seg.sourceIndex);
          doc.setDrawColor(...c);
          doc.setLineWidth(0.35);
          doc.line(seg.x, y + 0.8, seg.x + seg.width, y + 0.8);
        }
      }

      y += lineHeight;
      cursorX = MARGIN_X;
      lineSentences = [];
    };

    sentences.forEach((sent, sIdx) => {
      if (!sent.text.trim()) return;
      const matched = sent.sourceIndex >= 0;
      const tag = matched ? ` [${String(sent.sourceIndex + 1).padStart(2, "0")}]` : "";
      const sentenceText = sent.text + tag;

      // Word-wrap this sentence
      doc.setFont("times", matched ? "bold" : "normal");
      doc.setFontSize(fontSize);
      const words = sentenceText.split(/\s+/);

      for (let wi = 0; wi < words.length; wi++) {
        const word = words[wi];
        if (!word) continue;
        doc.setFont("times", matched ? "bold" : "normal");
        doc.setFontSize(fontSize);
        const wordW = doc.getTextWidth(word);

        // Need new line?
        if (cursorX + wordW > W - MARGIN_X + 0.5) {
          flushLine();
        }

        // Append to current line — group consecutive same-sentence words into one segment
        const last = lineSentences[lineSentences.length - 1];
        if (last && last.sourceIndex === sent.sourceIndex && last.isMatched === matched && Math.abs((last.x + last.width + spaceWidth) - cursorX) < 0.05) {
          last.text += " " + word;
          last.width += spaceWidth + wordW;
        } else {
          lineSentences.push({
            text: word,
            x: cursorX,
            width: wordW,
            sourceIndex: sent.sourceIndex,
            isMatched: matched,
          });
        }

        cursorX += wordW + spaceWidth;
      }

      // Add trailing space between sentences
      cursorX += spaceWidth * 0.5;
    });

    flushLine();
    y += 2.5; // paragraph spacing
  };

  annotated.forEach((para) => {
    if (para.isHeading) {
      ensureSpace(8, "Belgilangan to'liq matn");
      y += 2;
      doc.setFont("times", "bold");
      doc.setFontSize(11.5);
      doc.setTextColor(...PRIMARY_DARK);
      const lines = wrap(para.raw, CONTENT_W, 11.5, "bold");
      lines.forEach((line) => {
        ensureSpace(5.5, "Belgilangan to'liq matn");
        doc.text(line, MARGIN_X, y);
        y += 5.2;
      });
      y += 1.5;
      return;
    }

    renderInlineParagraph(para.sentences);
  });

  // ─── FINAL PAGE: SUMMARY ──────────────────────────────────────
  newPage("Yakuniy xulosa");
  doc.setFont("times", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...PRIMARY_DARK);
  doc.text("YAKUNIY XULOSA", MARGIN_X, y + 1);
  doc.setDrawColor(...PRIMARY);
  doc.setLineWidth(0.4);
  doc.line(MARGIN_X, y + 3, MARGIN_X + 50, y + 3);
  y += 9;

  // Stats table
  const statRows: Array<[string, string]> = [
    ["Tahlil qilingan gaplar soni", `${data.sentencesAnalyzed}`],
    ["Mos kelish topilgan gaplar", `${data.matchedSentences.length}`],
    ["Tekshirilgan manbalar", `${data.sourcesChecked.toLocaleString()}`],
    ["Topilgan mos manbalar", `${data.sources.length}`],
    ["Originallik darajasi", `${data.originalityPercent}%`],
    ["O'zlashtirish darajasi", `${data.plagiarismPercent}%`],
    ["AI matn ehtimoli", `${data.aiPercent}%`],
  ];

  const tableH = statRows.length * 7 + 2;
  doc.setDrawColor(...BORDER_COLOR);
  doc.setLineWidth(0.2);
  doc.rect(MARGIN_X, y, CONTENT_W, tableH);

  statRows.forEach(([label, value], i) => {
    const rowY = y + i * 7;
    if (i % 2 === 0) {
      doc.setFillColor(250, 248, 245);
      doc.rect(MARGIN_X + 0.2, rowY + 0.2, CONTENT_W - 0.4, 7, "F");
    }
    doc.setDrawColor(225, 222, 215);
    doc.setLineWidth(0.1);
    if (i > 0) doc.line(MARGIN_X, rowY, W - MARGIN_X, rowY);

    doc.setFont("times", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(60, 60, 60);
    doc.text(sanitize(label), MARGIN_X + 4, rowY + 4.6);

    doc.setFont("times", "bold");
    doc.setTextColor(...PRIMARY_DARK);
    doc.text(value, W - MARGIN_X - 4, rowY + 4.6, { align: "right" });
  });
  y += tableH + 8;

  // Conclusion paragraph
  doc.setFont("times", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(...PRIMARY_DARK);
  doc.text("Xulosa:", MARGIN_X, y);
  y += 5;

  const conclusion =
    data.originalityPercent >= 70
      ? `Hujjatning originallik darajasi ${data.originalityPercent}% ni tashkil etadi va akademik me'yorlarga javob beradi. Topilgan ${data.sources.length} ta mos manba va ${data.matchedSentences.length} ta mos tushgan jumla yuqorida batafsil ko'rsatildi. Qizil rangda ajratilgan qismlarni qo'shimcha tahrirlash hujjat sifatini yanada yaxshilaydi.`
      : data.originalityPercent >= 50
      ? `Hujjatning originallik darajasi ${data.originalityPercent}% bo'lib, o'rtacha darajada baholanadi. Yuqorida belgilangan ${data.matchedSentences.length} ta mos jumlani qayta ifodalash yoki to'g'ri iqtibos shaklida berish tavsiya etiladi.`
      : `Diqqat: hujjatning originallik darajasi ${data.originalityPercent}% bo'lib, qayta ishlash zarur. Qizil rangda belgilangan ${data.matchedSentences.length} ta jumla manbalarga juda yaqin. Har bir bo'lakni alohida tahrirlash yoki to'g'ri iqtibos qoidalariga muvofiq qayta yozish kerak.`;

  doc.setFont("times", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...TEXT_COLOR);
  const concLines = wrap(conclusion, CONTENT_W, 10);
  concLines.forEach((line) => {
    ensureSpace(5);
    doc.text(line, MARGIN_X, y);
    y += 4.6;
  });
  y += 6;

  // AI note
  if (data.aiPercent >= 50) {
    doc.setFillColor(247, 235, 250);
    doc.setDrawColor(132, 53, 142);
    doc.setLineWidth(0.3);
    const aiBoxLines = wrap(
      `AI aniqlash moduli ushbu matn ${data.aiPercent}% ehtimollik bilan sun'iy intellekt tomonidan yozilgan deb baholaydi. Iltimos, mustaqil yozish tavsiya etiladi.`,
      CONTENT_W - 8,
      9,
    );
    const aiBoxH = aiBoxLines.length * 4 + 6;
    ensureSpace(aiBoxH);
    doc.rect(MARGIN_X, y, CONTENT_W, aiBoxH, "FD");
    doc.setFont("times", "bold");
    doc.setFontSize(9);
    doc.setTextColor(132, 53, 142);
    doc.text("AI MATN OGOHLIGI", MARGIN_X + 4, y + 5);
    doc.setFont("times", "normal");
    doc.setTextColor(...TEXT_COLOR);
    doc.text(aiBoxLines, MARGIN_X + 4, y + 9.5);
    y += aiBoxH + 6;
  }

  // Signature & seal block
  ensureSpace(40);
  y = Math.max(y, H - 50);
  doc.setDrawColor(...PRIMARY);
  doc.setLineWidth(0.3);
  doc.line(MARGIN_X, y, W - MARGIN_X, y);
  y += 5;

  doc.setFont("times", "italic");
  doc.setFontSize(8.5);
  doc.setTextColor(...MUTED_COLOR);
  doc.text("Hisobot Antiplagiat-Edu avtomatlashtirilgan tizim tomonidan yaratildi", MARGIN_X, y);
  y += 4;
  doc.text(`Sana: ${formatDate(data.date)}    |    Hisobot ID: ${data.reportId}`, MARGIN_X, y);

  // QR on bottom-right
  doc.addImage(qrDataUrl, "PNG", W - MARGIN_X - 24, y - 6, 22, 22);
  doc.setFont("times", "normal");
  doc.setFontSize(7);
  doc.text("Tekshirish uchun", W - MARGIN_X - 13, y + 19, { align: "center" });

  doc.save(`hisobot-${data.reportId}.pdf`);
  return { reportId: data.reportId, verifyUrl };
};
