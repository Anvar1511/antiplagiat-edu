import jsPDF from "jspdf";
import QRCode from "qrcode";
import signatureImg from "@/assets/signature.png";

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

// Fayl nomidan ish mavzusini avtomatik ajratib olish
// Masalan: "kurs_ishi-iqtisodiyot_nazariyasi.docx" -> "Iqtisodiyot nazariyasi"
export const extractTopicFromFileName = (fileName: string): string => {
  if (!fileName) return "";
  // Kengaytmani olib tashlash
  let name = fileName.replace(/\.[a-zA-Z0-9]+$/, "");
  // _ va - ni probelga aylantirish
  name = name.replace(/[_\-]+/g, " ");
  // Ortiqcha probellarni tozalash
  name = name.replace(/\s+/g, " ").trim();
  // Hujjat turi nomlarini olib tashlash (agar fayl nomida bor bo'lsa)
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
  // Eng uzunlaridan boshlab olib tashlash
  stopWords.sort((a, b) => b.length - a.length).forEach((w) => {
    lower = lower.replace(new RegExp(`\\s${w}\\s`, "gi"), " ");
  });
  let topic = lower.trim().replace(/\s+/g, " ");
  if (!topic) topic = name; // hammasi olib tashlangan bo'lsa, asl nomga qaytamiz
  // Birinchi harfni katta qilish
  topic = topic.charAt(0).toUpperCase() + topic.slice(1);
  return topic;
};

// jsPDF helvetica/times fontlari uchun maxsus belgilarni standartlashtirish
const sanitize = (s: string) =>
  s
    .replace(/[\u2018\u2019\u02BB\u02BC`']/g, "'")
    .replace(/[\u201C\u201D\u201E]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u00A0/g, " ");

// Sanani chiroyli formatga keltirish: "2026-04-17" -> "17.04.2026"
const formatDate = (raw: string): string => {
  const m = raw.match(/(\d{4})[^\d]?(\d{1,2})[^\d]?(\d{1,2})/);
  if (m) return `${m[3].padStart(2, "0")}.${m[2].padStart(2, "0")}.${m[1]}`;
  return raw;
};

// Sanani so'z bilan: "17.04.2026" -> "2026-yil 17-aprel"
const MONTHS = [
  "yanvar", "fevral", "mart", "aprel", "may", "iyun",
  "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr",
];
const formatDateLong = (raw: string): string => {
  const m = raw.match(/(\d{4})[^\d]?(\d{1,2})[^\d]?(\d{1,2})/);
  if (!m) return raw;
  const y = m[1];
  const mo = parseInt(m[2], 10);
  const d = parseInt(m[3], 10);
  return `${y}-yil ${d}-${MONTHS[mo - 1]}`;
};

export const generateCertificate = async (
  data: CertificateData,
  options?: { skipDownload?: boolean }
) => {
  // PORTRAIT (rasmiy hujjat shaklida — A4 vertikal, notarial guvohnoma kabi)
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const w = 210;
  const h = 297;

  const verifyUrl = `https://antiplagiat-edu.uz/verify/${data.certificateId}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 400,
    margin: 0,
    color: { dark: "#0a2540", light: "#ffffff" },
    errorCorrectionLevel: "H",
  });

  // ───────── BACKGROUND: NOTARIAL QOG'OZ (krem-bej, sariqroq tus) ─────────
  doc.setFillColor(250, 246, 235); // ivory / cream paper
  doc.rect(0, 0, w, h, "F");

  // Mayda fiber tolalari (haqiqiy qog'oz tolalari taqlidi)
  for (let i = 0; i < 280; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const len = 0.6 + Math.random() * 1.4;
    const ang = Math.random() * Math.PI;
    const r = Math.random();
    if (r < 0.4) doc.setDrawColor(200, 175, 130);
    else if (r < 0.7) doc.setDrawColor(180, 145, 100);
    else doc.setDrawColor(220, 200, 170);
    doc.setLineWidth(0.08);
    doc.line(x, y, x + Math.cos(ang) * len, y + Math.sin(ang) * len);
  }

  // ───────── GUILLOCHÉ TO'LQIN NAQSH (banknotadagi kabi, butun varaqda) ─────────
  doc.setLineWidth(0.06);
  doc.setDrawColor(190, 160, 100); // soluq oltin
  for (let y = 18; y < h - 18; y += 1.6) {
    let prevX = 18;
    let prevY = y + Math.sin(y * 0.45) * 0.9;
    for (let x = 18; x <= w - 18; x += 1.2) {
      const ny = y + Math.sin((x + y) * 0.35) * 0.9 + Math.cos(x * 0.18) * 0.5;
      doc.line(prevX, prevY, x, ny);
      prevX = x;
      prevY = ny;
    }
  }

  // ───────── WATERMARK: MARKAZDAGI YIRIK GERB (suv belgisi) ─────────
  const wmCx = w / 2;
  const wmCy = h / 2;
  doc.setDrawColor(200, 175, 130);
  doc.setLineWidth(0.18);
  // Konsentrik aylanalar (rosette)
  for (let r = 16; r <= 42; r += 2) {
    doc.circle(wmCx, wmCy, r, "S");
  }
  // Petals (gul yaproqlari)
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const x1 = wmCx + Math.cos(a) * 18;
    const y1 = wmCy + Math.sin(a) * 18;
    const x2 = wmCx + Math.cos(a) * 42;
    const y2 = wmCy + Math.sin(a) * 42;
    doc.line(x1, y1, x2, y2);
  }
  // Markazda monogramma
  doc.setFont("times", "bold");
  doc.setFontSize(60);
  doc.setTextColor(220, 195, 150);
  doc.text("AE", wmCx, wmCy + 8, { align: "center" });

  // ───────── ASOSIY RAMKA (uch qatlam) ─────────
  doc.setDrawColor(10, 37, 64);
  doc.setLineWidth(1.6);
  doc.rect(8, 8, w - 16, h - 16);
  doc.setDrawColor(160, 130, 70);
  doc.setLineWidth(0.4);
  doc.rect(10.5, 10.5, w - 21, h - 21);
  doc.setDrawColor(10, 37, 64);
  doc.setLineWidth(0.25);
  doc.rect(12, 12, w - 24, h - 24);

  // ───────── BOSH QISM: GERB + RASMIY YOZUV ─────────
  // Gerb (markazda yuqorida)
  const crestCx = w / 2;
  const crestCy = 26;
  doc.setFillColor(10, 37, 64);
  doc.circle(crestCx, crestCy, 7.5, "F");
  doc.setDrawColor(160, 130, 70);
  doc.setLineWidth(0.6);
  doc.circle(crestCx, crestCy, 7.5, "S");
  doc.circle(crestCx, crestCy, 6, "S");
  // Ichidagi monogramma
  doc.setFont("times", "bold");
  doc.setFontSize(10);
  doc.setTextColor(220, 195, 150);
  doc.text("AE", crestCx, crestCy + 1.5, { align: "center" });

  // Rasmiy tashkilot yozuvi
  doc.setFont("times", "bold");
  doc.setFontSize(8);
  doc.setTextColor(40, 40, 40);
  doc.text("ANTIPLAGIAT-EDU.UZ", w / 2, 40, { align: "center" });
  doc.setFont("times", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(90, 90, 90);
  doc.text("RASMIY TEKSHIRUV TIZIMI", w / 2, 43.5, { align: "center" });

  // ───────── REG NUMBER + DATE (yuqori chap va o'ng) ─────────
  doc.setFont("times", "normal");
  doc.setFontSize(8);
  doc.setTextColor(60, 60, 60);
  doc.text(`Reg. raqam: ${data.certificateId}`, 18, 22);
  doc.text(`Sana: ${formatDate(data.date)}`, w - 18, 22, { align: "right" });

  // ───────── SARLAVHA ─────────
  doc.setDrawColor(160, 130, 70);
  doc.setLineWidth(0.5);
  doc.line(35, 52, w - 35, 52);

  doc.setFont("times", "bold");
  doc.setFontSize(28);
  doc.setTextColor(10, 37, 64);
  doc.text("SERTIFIKAT", w / 2, 64, { align: "center" });

  doc.setFont("times", "italic");
  doc.setFontSize(11);
  doc.setTextColor(80, 80, 80);
  doc.text("antiplagiat tekshiruvidan o'tganligi haqida", w / 2, 71, { align: "center" });

  doc.setLineWidth(0.5);
  doc.line(35, 76, w - 35, 76);

  // ───────── ASOSIY MATN (rasmiy guvohlik tarzida) ─────────
  doc.setFont("times", "normal");
  doc.setFontSize(11);
  doc.setTextColor(30, 30, 30);

  const introY = 88;
  doc.text("Mazkur sertifikat quyidagi shaxsga berildi:", w / 2, introY, { align: "center" });

  // ISM (yirik, kursiv)
  doc.setFont("times", "bolditalic");
  doc.setFontSize(22);
  doc.setTextColor(10, 37, 64);
  doc.text(sanitize(data.authorName), w / 2, introY + 14, { align: "center" });

  // Ism ostidagi nozik chiziq
  doc.setDrawColor(160, 130, 70);
  doc.setLineWidth(0.3);
  doc.line(45, introY + 18, w - 45, introY + 18);

  // Tavsif paragrafi
  const docTypeLabel = getDocTypeLabel(data.docType);
  const topic = extractTopicFromFileName(data.fileName);
  doc.setFont("times", "normal");
  doc.setFontSize(10.5);
  doc.setTextColor(40, 40, 40);

  const desc = topic
    ? `Yuqorida nomi keltirilgan shaxs tomonidan "${topic}" mavzusida taqdim etilgan "${docTypeLabel}" turidagi hujjat antiplagiat-edu.uz tizimining 15 dan ortiq qidiruv moduli orqali to'liq tekshirildi. Tekshiruv natijalari quyida keltirilgan ma'lumotlar bilan tasdiqlanadi.`
    : `Yuqorida nomi keltirilgan shaxs tomonidan taqdim etilgan "${docTypeLabel}" turidagi hujjat antiplagiat-edu.uz tizimining 15 dan ortiq qidiruv moduli orqali to'liq tekshirildi. Tekshiruv natijalari quyida keltirilgan ma'lumotlar bilan tasdiqlanadi.`;

  const descLines = doc.splitTextToSize(sanitize(desc), w - 70);
  doc.text(descLines, w / 2, introY + 26, { align: "center" });

  // ───────── NATIJA JADVALI (rasmiy tartibda) ─────────
  const tblY = 145;
  const tblX = 30;
  const tblW = w - 60;
  const rowH = 9;

  const fileShort = data.fileName.length > 45 ? data.fileName.slice(0, 42) + "..." : data.fileName;
  const plagiat = 100 - data.originalityPercent;

  const rows: Array<[string, string]> = [
    ["Hujjat turi", docTypeLabel],
    ["Ish mavzusi", topic || "—"],
    ["Fayl nomi", fileShort],
    ["Tekshiruv sanasi", formatDateLong(data.date)],
    ["Originallik darajasi", `${data.originalityPercent}%`],
    ["O'zlashtirish (plagiat)", `${plagiat}%`],
    ["Sun'iy intellekt (AI)", `${data.aiPercent}%`],
    ["Tekshirilgan modullar", "15 / 15 modul"],
  ];

  // Jadval ramkasi (faqat nozik chiziqlar — fon shaffof, guilloché ko'rinib tursin)
  doc.setDrawColor(120, 90, 40);
  doc.setLineWidth(0.3);
  doc.rect(tblX, tblY, tblW, rowH * rows.length);

  // Vertikal chiziq (label/value)
  const splitX = tblX + 65;
  doc.line(splitX, tblY, splitX, tblY + rowH * rows.length);

  rows.forEach((r, i) => {
    const ry = tblY + i * rowH;
    // Ajratuvchi chiziq (nozik, oltin tusda — qog'oz fonida)
    if (i > 0) {
      doc.setDrawColor(180, 150, 90);
      doc.setLineWidth(0.12);
      doc.line(tblX, ry, tblX + tblW, ry);
    }
    // Label
    doc.setFont("times", "normal");
    doc.setFontSize(10);
    doc.setTextColor(70, 50, 20);
    doc.text(sanitize(r[0]), tblX + 3, ry + rowH / 2 + 1.5);
    // Value
    doc.setFont("times", "bold");
    doc.setFontSize(10.5);
    // Originallik qator uchun rang
    if (r[0] === "Originallik darajasi") {
      const c: [number, number, number] = data.originalityPercent >= 70
        ? [25, 90, 50]
        : data.originalityPercent >= 50
        ? [160, 100, 20]
        : [160, 30, 30];
      doc.setTextColor(c[0], c[1], c[2]);
    } else {
      doc.setTextColor(20, 20, 20);
    }
    doc.text(sanitize(r[1]), splitX + 3, ry + rowH / 2 + 1.5);
  });

  // ───────── XULOSA ─────────
  const concY = tblY + rowH * rows.length + 12;
  doc.setFont("times", "italic");
  doc.setFontSize(10.5);
  doc.setTextColor(30, 30, 30);
  const conclusion = data.originalityPercent >= 70
    ? `Hujjatning originallik darajasi belgilangan me'yorga (70%) javob beradi. Mazkur ish antiplagiat tekshiruvidan muvaffaqiyatli o'tdi.`
    : `Hujjatning originallik darajasi belgilangan me'yordan (70%) past. Ishni qayta ko'rib chiqish tavsiya etiladi.`;
  const concLines = doc.splitTextToSize(sanitize(conclusion), w - 60);
  doc.text(concLines, w / 2, concY, { align: "center" });

  // ───────── PASTKI QISM: IMZO + MUHR + QR ─────────
  const footY = h - 60;

  // Chap: Imzo (rasm) + chiziq + lavozim
  // Imzo rasmini chiziq ustiga joylashtiramiz
  try {
    doc.addImage(signatureImg, "PNG", 26, footY - 14, 50, 16);
  } catch (e) {
    // ignore
  }
  doc.setDrawColor(40, 40, 40);
  doc.setLineWidth(0.4);
  doc.line(22, footY, 80, footY);
  doc.setFont("times", "italic");
  doc.setFontSize(8);
  doc.setTextColor(60, 60, 60);
  doc.text("Mas'ul shaxs imzosi", 51, footY + 4, { align: "center" });
  doc.setFont("times", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(80, 80, 80);
  doc.text("Antiplagiat-Edu tizimi", 51, footY + 8, { align: "center" });
  doc.text("rasmiy tasdiqladi", 51, footY + 11, { align: "center" });

  // Markaz: RASMIY MUHR (dumaloq, oltin-ko'k)
  const stampCx = w / 2;
  const stampCy = footY + 2;
  const stampR = 16;
  // Tashqi halqa
  doc.setDrawColor(140, 30, 40); // qizil-bordo (rasmiy muhr rangi)
  doc.setLineWidth(0.7);
  doc.circle(stampCx, stampCy, stampR, "S");
  doc.setLineWidth(0.3);
  doc.circle(stampCx, stampCy, stampR - 1.5, "S");
  doc.circle(stampCx, stampCy, stampR - 4, "S");

  // Aylana matnlari uchun (joy uchun) yulduzchalar
  doc.setFont("times", "bold");
  doc.setFontSize(5);
  doc.setTextColor(140, 30, 40);
  // Yuqori arc
  const topText = "* ANTIPLAGIAT-EDU.UZ *";
  const topChars = topText.split("");
  const topRadius = stampR - 2.7;
  topChars.forEach((ch, i) => {
    const angle = -Math.PI / 2 + (i - topChars.length / 2 + 0.5) * 0.18;
    const cx = stampCx + Math.cos(angle) * topRadius;
    const cy = stampCy + Math.sin(angle) * topRadius;
    const rot = (angle + Math.PI / 2) * (180 / Math.PI);
    doc.text(ch, cx, cy, { align: "center", angle: -rot });
  });

  // Pastki yarim aylana — TEKSHIRILDI
  const botText = "RASMIY TASDIQ";
  const botChars = botText.split("");
  const botRadius = stampR - 2.7;
  botChars.forEach((ch, i) => {
    const angle = Math.PI / 2 + (i - botChars.length / 2 + 0.5) * 0.18;
    const cx = stampCx + Math.cos(angle) * botRadius;
    const cy = stampCy + Math.sin(angle) * botRadius;
    const rot = (angle - Math.PI / 2) * (180 / Math.PI);
    doc.text(ch, cx, cy, { align: "center", angle: -rot });
  });

  // Markazda yulduzcha + sana
  doc.setFont("times", "bold");
  doc.setFontSize(7);
  doc.setTextColor(140, 30, 40);
  doc.text("TEKSHIRILDI", stampCx, stampCy - 1, { align: "center" });
  doc.setFontSize(6);
  doc.text(formatDate(data.date), stampCx, stampCy + 3, { align: "center" });
  // Mayda yulduz
  doc.setFontSize(8);
  doc.text("*", stampCx, stampCy + 8, { align: "center" });

  // O'ng: QR kod
  const qrSize = 24;
  const qrX = w - 22 - qrSize;
  const qrY = footY - 8;
  doc.setFillColor(255, 255, 255);
  doc.rect(qrX - 1.2, qrY - 1.2, qrSize + 2.4, qrSize + 2.4, "F");
  doc.setDrawColor(10, 37, 64);
  doc.setLineWidth(0.3);
  doc.rect(qrX - 1.2, qrY - 1.2, qrSize + 2.4, qrSize + 2.4);
  doc.addImage(qrDataUrl, "PNG", qrX, qrY, qrSize, qrSize);
  doc.setFont("times", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(70, 70, 70);
  doc.text("Haqiqiyligini tekshirish", qrX + qrSize / 2, qrY + qrSize + 3, { align: "center" });
  doc.setFont("times", "bold");
  doc.setTextColor(10, 37, 64);
  doc.text("antiplagiat-edu.uz/verify", qrX + qrSize / 2, qrY + qrSize + 6.5, { align: "center" });

  // ───────── PASTKI CHIZIQ + COPYRIGHT ─────────
  doc.setDrawColor(160, 130, 70);
  doc.setLineWidth(0.4);
  doc.line(20, h - 20, w - 20, h - 20);

  doc.setFont("times", "italic");
  doc.setFontSize(7);
  doc.setTextColor(100, 100, 100);
  doc.text(
    "(C) 2024-2026, Antiplagiat-Edu MCHJ. Mazkur sertifikat elektron tarzda tasdiqlangan va imzo talab etilmaydi.",
    w / 2,
    h - 16,
    { align: "center" },
  );
  doc.text(
    "Hujjat haqiqiyligini yuqoridagi QR kod yoki Reg. raqam orqali rasmiy saytda tekshiring.",
    w / 2,
    h - 13,
    { align: "center" },
  );

  if (!options?.skipDownload) {
    doc.save(`sertifikat-${data.certificateId}.pdf`);
  }
  const blob = doc.output("blob");
  return { certificateId: data.certificateId, verifyUrl, blob };
};
