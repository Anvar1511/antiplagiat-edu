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

export const generateCertificate = async (data: CertificateData) => {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const w = 297;
  const h = 210;

  const verifyUrl = `https://antiplagiat-edu.uz/verify/${data.certificateId}`;

  // Generate QR code as data URL
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 200,
    margin: 1,
    color: { dark: "#1a365d", light: "#ffffff" },
  });

  // Background
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, w, h, "F");

  // Outer border - double line
  doc.setDrawColor(26, 54, 93);
  doc.setLineWidth(2);
  doc.rect(8, 8, w - 16, h - 16);
  doc.setLineWidth(0.5);
  doc.rect(12, 12, w - 24, h - 24);

  // Corner decorations
  const cornerSize = 18;
  const corners = [
    { x: 14, y: 14 },
    { x: w - 14 - cornerSize, y: 14 },
    { x: 14, y: h - 14 - cornerSize },
    { x: w - 14 - cornerSize, y: h - 14 - cornerSize },
  ];
  doc.setDrawColor(26, 54, 93);
  doc.setLineWidth(0.7);
  corners.forEach(({ x, y }) => {
    doc.line(x, y, x + cornerSize, y);
    doc.line(x, y, x, y + cornerSize);
    doc.line(x + cornerSize, y, x + cornerSize, y + cornerSize * 0.4);
    doc.line(x, y + cornerSize, x + cornerSize * 0.4, y + cornerSize);
  });

  // Decorative top line
  const lineY = 30;
  doc.setDrawColor(200, 170, 60);
  doc.setLineWidth(1);
  doc.line(40, lineY, w - 40, lineY);
  doc.setLineWidth(0.3);
  doc.line(40, lineY + 2, w - 40, lineY + 2);

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(36);
  doc.setTextColor(26, 54, 93);
  doc.text("SERTIFIKAT", w / 2, 46, { align: "center" });

  // Subtitle
  doc.setFontSize(11);
  doc.setTextColor(100, 100, 100);
  doc.setFont("helvetica", "normal");
  doc.text("ANTIPLAGIAT TEKSHIRUV NATIJASI", w / 2, 55, { align: "center" });

  // Gold accent line
  doc.setDrawColor(200, 170, 60);
  doc.setLineWidth(0.8);
  doc.line(100, 59, w - 100, 59);

  // Certificate ID
  doc.setFontSize(8);
  doc.setTextColor(150, 150, 150);
  doc.text(`Sertifikat raqami: ${data.certificateId}`, w / 2, 66, { align: "center" });

  // Author name
  const contentY = 74;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(26, 54, 93);
  doc.text(data.authorName, w / 2, contentY, { align: "center" });

  // Intro text
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(60, 60, 60);
  doc.text("ning quyidagi ilmiy ishi muvaffaqiyatli tekshiruvdan o'tganligini tasdiqlaydi:", w / 2, contentY + 9, { align: "center" });

  // File name
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(26, 54, 93);
  doc.text(data.fileName, w / 2, contentY + 20, { align: "center" });

  // Doc type in Uzbek
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(100, 100, 100);
  doc.text(`Hujjat turi: ${data.docType}`, w / 2, contentY + 28, { align: "center" });

  // Results boxes
  const boxY = contentY + 36;
  const boxW = 65;
  const boxH = 32;
  const gap = 12;
  const totalBoxesW = boxW * 3 + gap * 2;
  const startX = (w - totalBoxesW) / 2;

  // Box 1 - Originallik
  doc.setFillColor(240, 248, 240);
  doc.setDrawColor(76, 175, 80);
  doc.setLineWidth(0.5);
  doc.roundedRect(startX, boxY, boxW, boxH, 3, 3, "FD");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(100, 100, 100);
  doc.text("ORIGINALLIK", startX + boxW / 2, boxY + 10, { align: "center" });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(76, 175, 80);
  doc.text(`${data.originalityPercent}%`, startX + boxW / 2, boxY + 24, { align: "center" });

  // Box 2 - Plagiat
  const box2X = startX + boxW + gap;
  doc.setFillColor(255, 243, 240);
  doc.setDrawColor(244, 67, 54);
  doc.roundedRect(box2X, boxY, boxW, boxH, 3, 3, "FD");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(100, 100, 100);
  doc.text("PLAGIAT", box2X + boxW / 2, boxY + 10, { align: "center" });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(244, 67, 54);
  doc.text(`${100 - data.originalityPercent}%`, box2X + boxW / 2, boxY + 24, { align: "center" });

  // Box 3 - AI
  const box3X = box2X + boxW + gap;
  doc.setFillColor(240, 245, 255);
  doc.setDrawColor(33, 150, 243);
  doc.roundedRect(box3X, boxY, boxW, boxH, 3, 3, "FD");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(100, 100, 100);
  doc.text("AI ANIQLASH", box3X + boxW / 2, boxY + 10, { align: "center" });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(33, 150, 243);
  doc.text(`${data.aiPercent}%`, box3X + boxW / 2, boxY + 24, { align: "center" });

  // Status badge
  const statusY = boxY + boxH + 10;
  const passed = data.originalityPercent >= 70;
  if (passed) {
    doc.setFillColor(76, 175, 80);
    doc.roundedRect(w / 2 - 40, statusY - 5, 80, 12, 3, 3, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(255, 255, 255);
    doc.text("TEKSHIRUVDAN O'TDI", w / 2, statusY + 3, { align: "center" });
  }

  // QR Code - bottom right area
  const qrSize = 28;
  const qrX = w - 55;
  const qrY = h - 65;
  doc.addImage(qrDataUrl, "PNG", qrX, qrY, qrSize, qrSize);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6);
  doc.setTextColor(130, 130, 130);
  doc.text("QR kod orqali", qrX + qrSize / 2, qrY + qrSize + 4, { align: "center" });
  doc.text("tekshiring", qrX + qrSize / 2, qrY + qrSize + 7.5, { align: "center" });

  // Standard note
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(130, 130, 130);
  doc.text(
    "Xalqaro standart bo'yicha 70% va undan yuqori originallik ko'rsatkichi maqbul hisoblanadi.",
    w / 2 - 10,
    statusY + 14,
    { align: "center" }
  );

  // Bottom decorative line
  doc.setDrawColor(200, 170, 60);
  doc.setLineWidth(0.8);
  doc.line(40, h - 40, w - 40, h - 40);
  doc.setLineWidth(0.3);
  doc.line(40, h - 38, w - 40, h - 38);

  // Footer
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(100, 100, 100);
  doc.text(`Sana: ${data.date}`, 50, h - 30);
  doc.text("antiplagiat-edu.uz", w / 2 - 10, h - 30, { align: "center" });
  doc.text(`ID: ${data.certificateId}`, w - 60, h - 30, { align: "right" });

  // Verification note
  doc.setFontSize(7);
  doc.setTextColor(160, 160, 160);
  doc.text(
    "Ushbu sertifikatni tekshirish uchun: antiplagiat-edu.uz/verify/" + data.certificateId,
    w / 2 - 10,
    h - 22,
    { align: "center" }
  );

  doc.save(`sertifikat-${data.certificateId}.pdf`);

  return { certificateId: data.certificateId, verifyUrl };
};
