import jsPDF from "jspdf";
import QRCode from "qrcode";
import logoImg from "@/assets/antiplag-logo.png";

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
  diploma_graduate: "Bitiruvchi Ish",
  diploma_master: "Magistrlik dissertatsiyasi",
  essay: "Esse",
  article: "Ilmiy maqola",
  slides: "Taqdimot (slayd)",
  thesis: "Tezis",
  other: "Boshqa",
};

export const getDocTypeLabel = (id: string): string => DOC_TYPE_LABELS[id] || id;

export const extractTopicFromFileName = (fileName: string): string => {
  if (!fileName) return "";
  let name = fileName.replace(/\.[a-zA-Z0-9]+$/, "");
  name = name.replace(/[_\-]+/g, " ").replace(/\s+/g, " ").trim();
  return name.charAt(0).toUpperCase() + name.slice(1);
};

const sanitize = (s: string) =>
  s
    .replace(/[\u2018\u2019\u02BB\u02BC`']/g, "'")
    .replace(/[\u201C\u201D\u201E]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u00A0/g, " ");

const formatDate = (raw: string): string => {
  const m = raw.match(/(\d{4})[^\d]?(\d{1,2})[^\d]?(\d{1,2})/);
  if (m) return `${m[3].padStart(2, "0")}.${m[2].padStart(2, "0")}.${m[1]}`;
  return raw;
};

export const generateCertificate = async (
  data: CertificateData,
  options?: { skipDownload?: boolean }
) => {
  // LANDSCAPE A4
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const W = 297;
  const H = 210;

  const verifyUrl = `https://antiplagiat-edu.uz/verify/${data.certificateId}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 320,
    margin: 0,
    color: { dark: "#0f3a52", light: "#ffffff" },
    errorCorrectionLevel: "H",
  });

  // Color palette (Antiplag sample-like)
  const TEAL: [number, number, number] = [47, 143, 124];
  const NAVY: [number, number, number] = [22, 60, 96];
  const NAVY_DARK: [number, number, number] = [10, 38, 64];
  const TEXT: [number, number, number] = [25, 30, 38];
  const MUTED: [number, number, number] = [110, 120, 130];

  // ── White background
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, W, H, "F");

  // ── DECORATIVE GUILLOCHÉ BORDER FRAME ────────────────────────────
  // Outer rectangle
  const M = 8;
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.6);
  doc.rect(M, M, W - 2 * M, H - 2 * M);

  // Inner rectangle (thin)
  doc.setDrawColor(...TEAL);
  doc.setLineWidth(0.25);
  doc.rect(M + 2.5, M + 2.5, W - 2 * (M + 2.5), H - 2 * (M + 2.5));

  // Guilloché decorative scallops along each border
  const drawScallops = (x1: number, y1: number, x2: number, y2: number, count: number, amp: number) => {
    doc.setDrawColor(...NAVY);
    doc.setLineWidth(0.18);
    const dx = (x2 - x1) / count;
    const dy = (y2 - y1) / count;
    const horiz = Math.abs(dx) > Math.abs(dy);
    for (let i = 0; i < count; i++) {
      const sx = x1 + dx * i;
      const sy = y1 + dy * i;
      // Draw arc-like sinusoidal segment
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

  const fx1 = M + 5, fy1 = M + 5, fx2 = W - M - 5, fy2 = H - M - 5;
  drawScallops(fx1, fy1, fx2, fy1, 22, 1.6); // top
  drawScallops(fx1, fy2, fx2, fy2, 22, 1.6); // bottom
  drawScallops(fx1, fy1, fx1, fy2, 16, 1.6); // left
  drawScallops(fx2, fy1, fx2, fy2, 16, 1.6); // right

  // Corner ornaments — concentric diamonds
  const cornerOrn = (cx: number, cy: number) => {
    doc.setDrawColor(...TEAL);
    doc.setLineWidth(0.3);
    for (let r = 2; r <= 6; r += 1.5) {
      doc.lines(
        [
          [r, -r],
          [r, r],
          [-r, r],
          [-r, -r],
        ],
        cx,
        cy,
        [1, 1],
        "S",
        true
      );
    }
    doc.setDrawColor(...NAVY);
    doc.setFillColor(...TEAL);
    doc.circle(cx, cy, 0.9, "F");
  };
  cornerOrn(fx1, fy1);
  cornerOrn(fx2, fy1);
  cornerOrn(fx1, fy2);
  cornerOrn(fx2, fy2);

  // ── HEADER: LOGO (left), SERTIFIKAT (center), META (right)
  // Logo
  try {
    doc.addImage(logoImg, "PNG", 22, 22, 28, 28);
  } catch (_e) {
    /* ignore */
  }

  // SERTIFIKAT title
  doc.setFont("helvetica", "normal");
  doc.setFontSize(44);
  doc.setTextColor(...NAVY_DARK);
  doc.text("S E R T I F I K A T", W / 2, 38, { align: "center" });

  // Right meta
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...MUTED);
  doc.text("Tekshirish sanasi", W - 22, 28, { align: "right" });
  doc.text("Raqami", W - 22, 36, { align: "right" });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...TEXT);
  doc.text(formatDate(data.date), W - 22, 32, { align: "right" });
  doc.text(data.certificateId, W - 22, 40, { align: "right" });

  // ── AUTHOR NAME (centered, italic, large)
  doc.setFont("times", "italic");
  doc.setFontSize(28);
  doc.setTextColor(...NAVY_DARK);
  doc.text(sanitize(data.authorName), W / 2, 70, { align: "center" });

  // Underline accent under name
  doc.setDrawColor(...TEAL);
  doc.setLineWidth(0.4);
  doc.line(W / 2 - 90, 75, W / 2 + 90, 75);

  // ── INFO TABLE (label/value, vertical separator)
  const tblTop = 90;
  const tblBottom = 165;
  const tblLeft = 40;
  const tblRight = W - 40;
  const splitX = tblLeft + 55;

  // Vertical divider
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.3);
  doc.line(splitX, tblTop, splitX, tblBottom);

  const docLabel = getDocTypeLabel(data.docType);
  const fileShort = data.fileName.length > 60 ? data.fileName.slice(0, 57) + "..." : data.fileName;
  const plagiat = Math.max(0, 100 - data.originalityPercent);

  const rows: Array<{ label: string; value: string; bold?: boolean; color?: [number, number, number] }> = [
    { label: "Muallif", value: data.authorName },
    { label: "Ish turi", value: docLabel },
    { label: "Fayl nomi", value: fileShort },
    { label: "Iqtiboslar", value: "0%" },
    { label: "O'z-o'ziga iqtibos", value: "0%" },
    { label: "O'zlashtirish", value: `${plagiat.toFixed(2)}%` },
    {
      label: "Originallik",
      value: `${data.originalityPercent.toFixed(2)}%`,
      bold: true,
      color:
        data.originalityPercent >= 70
          ? [25, 110, 60]
          : data.originalityPercent >= 50
          ? [180, 120, 30]
          : [180, 40, 40],
    },
    { label: "Qidiruv modullari", value: "30 ta moduldan / 30 tasida tekshirilgan" },
  ];

  const rowH = (tblBottom - tblTop) / rows.length;
  rows.forEach((r, i) => {
    const ry = tblTop + i * rowH + rowH / 2 + 1.5;
    // Label
    doc.setFont("helvetica", r.bold ? "bold" : "normal");
    doc.setFontSize(11);
    doc.setTextColor(...MUTED);
    doc.text(sanitize(r.label), tblLeft, ry);
    // Value
    doc.setFont("helvetica", r.bold ? "bold" : "normal");
    doc.setFontSize(11);
    if (r.color) doc.setTextColor(...r.color);
    else doc.setTextColor(...TEXT);
    doc.text(sanitize(r.value), splitX + 6, ry);
  });

  // ── FOOTER
  const footY = H - 28;
  doc.setDrawColor(...TEAL);
  doc.setLineWidth(0.4);
  doc.line(22, footY - 6, W - 22, footY - 6);

  // Logo bottom-left
  try {
    doc.addImage(logoImg, "PNG", 22, footY - 4, 16, 16);
  } catch (_e) {}
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...NAVY_DARK);
  doc.text("ANTIPLAGIAT-EDU", 42, footY + 1);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(...MUTED);
  doc.text("(C) 2024-2026, Antiplagiat-Edu MCHJ. Barcha huquqlar himoyalangan.", 42, footY + 6);

  // QR right
  const qrSize = 22;
  doc.addImage(qrDataUrl, "PNG", W - 22 - qrSize, footY - 6, qrSize, qrSize);
  doc.setFont("helvetica", "italic");
  doc.setFontSize(7);
  doc.setTextColor(...MUTED);
  doc.text("Sertifikat haqiqiyligini tekshirish uchun", W - 22 - qrSize - 4, footY + 1, { align: "right" });
  doc.text("QR kodidan foydalaning.", W - 22 - qrSize - 4, footY + 5, { align: "right" });

  if (!options?.skipDownload) {
    doc.save(`sertifikat-${data.certificateId}.pdf`);
  }
  const blob = doc.output("blob");
  return { certificateId: data.certificateId, verifyUrl, blob };
};
