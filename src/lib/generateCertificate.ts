import jsPDF from "jspdf";
import QRCode from "qrcode";

interface CertificateData {
  fileName: string;
  docType: string;
  originalityPercent: number;
  aiPercent: number;
  date: string;
  certificateId: string;
  authorName: string;
}

const DOC_TYPE_LABELS: Record<string, string> = {
  course: "Kurs ishi",
  diploma_graduate: "Bitiruv malakaviy ish",
  diploma_master: "Magistrlik dissertatsiyasi",
  essay: "Esse",
  article: "Ilmiy maqola",
  slides: "Taqdimot (slayd)",
  thesis: "Tezis",
  other: "Boshqa",
};

export const getDocTypeLabel = (id: string): string => {
  return DOC_TYPE_LABELS[id] || id;
};

// O'zbek harflarini ASCII'ga (jspdf helvetica fonti uchun)
const sanitize = (s: string) =>
  s
    .replace(/['ʻ`'']/g, "'")
    .replace(/[""„"]/g, '"')
    .replace(/[–—]/g, "-");

export const generateCertificate = async (data: CertificateData) => {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const w = 297;
  const h = 210;

  const verifyUrl = `https://antiplagiat-edu.uz/verify/${data.certificateId}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 300,
    margin: 0,
    color: { dark: "#0a2540", light: "#ffffff" },
    errorCorrectionLevel: "H",
  });

  // ───────── BACKGROUND (subtle pattern) ─────────
  doc.setFillColor(252, 252, 250);
  doc.rect(0, 0, w, h, "F");

  // Guilloche-style wavy pattern (giltirish uchun)
  doc.setDrawColor(220, 230, 245);
  doc.setLineWidth(0.08);
  for (let y = 20; y < h - 20; y += 3) {
    let path = "";
    for (let x = 20; x < w - 20; x += 2) {
      const yy = y + Math.sin(x * 0.15) * 1.2;
      if (x === 20) doc.line(x, yy, x + 2, y + Math.sin((x + 2) * 0.15) * 1.2);
      else doc.line(x, y + Math.sin(x * 0.15) * 1.2, x + 2, y + Math.sin((x + 2) * 0.15) * 1.2);
    }
  }

  // ───────── DOUBLE BORDER FRAME ─────────
  // Outer thick navy border
  doc.setDrawColor(10, 37, 64);
  doc.setLineWidth(1.8);
  doc.rect(7, 7, w - 14, h - 14);
  // Gold accent line
  doc.setDrawColor(196, 162, 76);
  doc.setLineWidth(0.6);
  doc.rect(9.5, 9.5, w - 19, h - 19);
  // Inner thin line
  doc.setDrawColor(10, 37, 64);
  doc.setLineWidth(0.3);
  doc.rect(11, 11, w - 22, h - 22);

  // Corner ornaments (diamond + lines)
  const drawCorner = (cx: number, cy: number, flipX: number, flipY: number) => {
    doc.setDrawColor(196, 162, 76);
    doc.setLineWidth(0.5);
    // diagonal lines
    for (let i = 0; i < 4; i++) {
      const off = 2 + i * 1.5;
      doc.line(cx + flipX * off, cy, cx, cy + flipY * off);
    }
    // small diamond
    doc.setFillColor(196, 162, 76);
    const d = 1.2;
    doc.triangle(cx, cy, cx + flipX * d, cy + flipY * d, cx + flipX * 2 * d, cy, "F");
    doc.triangle(cx, cy, cx, cy + flipY * 2 * d, cx + flipX * d, cy + flipY * d, "F");
  };
  drawCorner(15, 15, 1, 1);
  drawCorner(w - 15, 15, -1, 1);
  drawCorner(15, h - 15, 1, -1);
  drawCorner(w - 15, h - 15, -1, -1);

  // ───────── HEADER: LOGO + TITLE + ID ─────────
  // Left logo (shield-like)
  const logoX = 22;
  const logoY = 22;
  doc.setFillColor(10, 37, 64);
  doc.triangle(logoX, logoY, logoX + 14, logoY, logoX + 7, logoY + 16, "F");
  doc.setFillColor(196, 162, 76);
  doc.triangle(logoX + 3, logoY + 2, logoX + 11, logoY + 2, logoX + 7, logoY + 11, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(255, 255, 255);
  doc.text("AE", logoX + 7, logoY + 7, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(10, 37, 64);
  doc.text("ANTIPLAGIAT", logoX + 7, logoY + 22, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6);
  doc.setTextColor(196, 162, 76);
  doc.text("EDU.UZ", logoX + 7, logoY + 25, { align: "center" });

  // Center title
  doc.setFont("times", "bold");
  doc.setFontSize(38);
  doc.setTextColor(10, 37, 64);
  doc.text("SERTIFIKAT", w / 2, 32, { align: "center" });

  // Subtitle line under title
  doc.setDrawColor(196, 162, 76);
  doc.setLineWidth(0.8);
  doc.line(w / 2 - 50, 36, w / 2 + 50, 36);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(90, 90, 90);
  doc.text("ANTIPLAGIAT TEKSHIRUV NATIJASI", w / 2, 41, { align: "center" });

  // Right side: date + cert number
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(120, 120, 120);
  doc.text("Tekshirish sanasi", w - 22, 22, { align: "right" });
  doc.text("Raqami", w - 22, 28, { align: "right" });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(10, 37, 64);
  doc.text(data.date, w - 22, 25.5, { align: "right" });
  doc.text(data.certificateId, w - 22, 31.5, { align: "right" });

  // ───────── AUTHOR NAME (italic, big, with underline) ─────────
  const nameY = 58;
  doc.setFont("times", "italic");
  doc.setFontSize(26);
  doc.setTextColor(10, 37, 64);
  doc.text(sanitize(data.authorName), w / 2, nameY, { align: "center" });
  // Decorative underline with diamond
  doc.setDrawColor(196, 162, 76);
  doc.setLineWidth(0.3);
  doc.line(w / 2 - 60, nameY + 4, w / 2 - 3, nameY + 4);
  doc.line(w / 2 + 3, nameY + 4, w / 2 + 60, nameY + 4);
  doc.setFillColor(196, 162, 76);
  doc.triangle(w / 2 - 2, nameY + 4, w / 2 + 2, nameY + 4, w / 2, nameY + 6, "F");
  doc.triangle(w / 2 - 2, nameY + 4, w / 2 + 2, nameY + 4, w / 2, nameY + 2, "F");

  // ───────── INFO TABLE (left labels, right values) ─────────
  const tableY = 78;
  const labelX = 32;
  const valueX = 105;
  const rowH = 9;

  const fileNameShort = data.fileName.length > 55 ? data.fileName.slice(0, 52) + "..." : data.fileName;
  const plagiat = 100 - data.originalityPercent;

  const rows = [
    ["Muallif", sanitize(data.authorName)],
    ["Ish turi", sanitize(data.docType)],
    ["Fayl nomi", sanitize(fileNameShort)],
    ["Hujjat IDsi", data.certificateId],
    ["AI matn ehtimoli", `${data.aiPercent}%`],
    ["O'zlashtirish (plagiat)", `${plagiat}%`],
  ];

  doc.setFont("helvetica", "normal");
  rows.forEach((row, i) => {
    const y = tableY + i * rowH;
    // Label
    doc.setFontSize(10);
    doc.setTextColor(110, 110, 110);
    doc.text(row[0], labelX, y);
    // Value
    doc.setFontSize(10);
    doc.setTextColor(40, 40, 40);
    doc.text(row[1], valueX, y);
    // Subtle separator line
    if (i < rows.length - 1) {
      doc.setDrawColor(230, 230, 230);
      doc.setLineWidth(0.15);
      doc.line(labelX, y + 3, valueX + 90, y + 3);
    }
  });

  // ───────── ORIGINALLIK — KATTA, ASOSIY KO'RSATKICH ─────────
  const origY = tableY + rows.length * rowH + 4;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(10, 37, 64);
  doc.text("Originallik", labelX, origY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  const origColor = data.originalityPercent >= 70
    ? [34, 139, 76] as const
    : data.originalityPercent >= 50
    ? [200, 140, 30] as const
    : [200, 50, 50] as const;
  doc.setTextColor(origColor[0], origColor[1], origColor[2]);
  doc.text(`${data.originalityPercent}%`, valueX, origY);

  // Modullar qatori
  const moduleY = origY + 9;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(110, 110, 110);
  doc.text("Qidiruv modullari", labelX, moduleY);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(40, 40, 40);
  doc.text("14 ta moduldan / 14 tasida tekshirilgan", valueX, moduleY);

  // ───────── BOTTOM SEPARATOR ─────────
  doc.setDrawColor(196, 162, 76);
  doc.setLineWidth(0.6);
  doc.line(20, h - 38, w - 20, h - 38);
  doc.setLineWidth(0.2);
  doc.line(20, h - 36.5, w - 20, h - 36.5);

  // ───────── FOOTER LEFT: BRAND ─────────
  const fX = 22;
  const fY = h - 28;
  doc.setFillColor(10, 37, 64);
  doc.triangle(fX, fY, fX + 7, fY, fX + 3.5, fY + 8, "F");
  doc.setFillColor(196, 162, 76);
  doc.triangle(fX + 1.5, fY + 1, fX + 5.5, fY + 1, fX + 3.5, fY + 5.5, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(10, 37, 64);
  doc.text("ANTIPLAGIAT", fX + 11, fY + 4);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(13);
  doc.setTextColor(196, 162, 76);
  doc.text("EDU.UZ", fX + 50, fY + 4);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(120, 120, 120);
  doc.text("© 2024-2026, Antiplagiat-Edu MCHJ. Barcha huquqlar himoyalangan.", fX, h - 16);
  doc.text("O'zbekiston Respublikasi Oliy ta'lim vazirligi tomonidan qo'llab-quvvatlanadi.", fX, h - 13);

  // ───────── FOOTER RIGHT: QR + LAUREL ─────────
  const qrSize = 22;
  const qrX = w - 22 - qrSize;
  const qrY = h - 31;

  // White background behind QR for safe scan
  doc.setFillColor(255, 255, 255);
  doc.rect(qrX - 1, qrY - 1, qrSize + 2, qrSize + 2, "F");
  doc.setDrawColor(10, 37, 64);
  doc.setLineWidth(0.3);
  doc.rect(qrX - 1, qrY - 1, qrSize + 2, qrSize + 2);
  doc.addImage(qrDataUrl, "PNG", qrX, qrY, qrSize, qrSize);

  // Laurel branches around QR (decorative)
  doc.setDrawColor(180, 200, 220);
  doc.setLineWidth(0.4);
  // left laurel
  for (let i = 0; i < 6; i++) {
    const ly = qrY + 2 + i * 3;
    doc.line(qrX - 4, ly, qrX - 7, ly - 1);
    doc.line(qrX - 4, ly, qrX - 7, ly + 1);
  }
  doc.line(qrX - 4, qrY + 2, qrX - 4, qrY + qrSize - 2);
  // right laurel
  for (let i = 0; i < 6; i++) {
    const ly = qrY + 2 + i * 3;
    doc.line(qrX + qrSize + 4, ly, qrX + qrSize + 7, ly - 1);
    doc.line(qrX + qrSize + 4, ly, qrX + qrSize + 7, ly + 1);
  }
  doc.line(qrX + qrSize + 4, qrY + 2, qrX + qrSize + 4, qrY + qrSize - 2);

  // Verification text under QR
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(100, 100, 100);
  doc.text("Sertifikat haqiqiyligini tekshirish uchun", w - 22, h - 7, { align: "right" });
  doc.text("QR kodni skanerlang yoki saytga kiring", w - 22, h - 4.5, { align: "right" });

  // ───────── STATUS BADGE (top-right corner of info area) ─────────
  if (data.originalityPercent >= 70) {
    const bX = w - 60;
    const bY = origY - 8;
    doc.setFillColor(34, 139, 76);
    doc.roundedRect(bX, bY, 48, 11, 2, 2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(255, 255, 255);
    doc.text("TEKSHIRUVDAN O'TDI", bX + 24, bY + 7, { align: "center" });
  }

  doc.save(`sertifikat-${data.certificateId}.pdf`);
  return { certificateId: data.certificateId, verifyUrl };
};
