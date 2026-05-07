import jsPDF from "jspdf";
import QRCode from "qrcode";
import signatureImg from "@/assets/signature.png";
import logoImg from "@/assets/logo.png";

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
    .replace(/ /g, " ");

const formatDate = (raw: string): string => {
  const m = raw.match(/(\d{4})[^\d]?(\d{1,2})[^\d]?(\d{1,2})/);
  if (m) return `${m[3].padStart(2, "0")}.${m[2].padStart(2, "0")}.${m[1]}`;
  return raw;
};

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
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const W = 210;
  const H = 297;

  // Brand colors
  const NAVY: [number, number, number] = [10, 30, 65];
  const NAVY_LIGHT: [number, number, number] = [25, 55, 100];
  const GOLD: [number, number, number] = [170, 130, 60];
  const GOLD_LIGHT: [number, number, number] = [210, 180, 120];
  const CREAM: [number, number, number] = [251, 247, 238];
  const STAMP_RED: [number, number, number] = [140, 30, 35];

  const verifyUrl = `https://antiplagiat-edu.uz/verify/${data.certificateId}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 600,
    margin: 0,
    color: { dark: "#0a1e41", light: "#ffffff" },
    errorCorrectionLevel: "H",
  });

  // ═══════════ 1. KREM-BEJ NOTARIAL QOG'OZ FONI ═══════════
  doc.setFillColor(...CREAM);
  doc.rect(0, 0, W, H, "F");

  // Mayda qog'oz tolalari (real qog'oz taqlidi)
  for (let i = 0; i < 800; i++) {
    const x = Math.random() * W;
    const y = Math.random() * H;
    const len = 0.3 + Math.random() * 1.2;
    const ang = Math.random() * Math.PI * 2;
    const r = Math.random();
    if (r < 0.45) doc.setDrawColor(210, 185, 135);
    else if (r < 0.75) doc.setDrawColor(180, 145, 90);
    else doc.setDrawColor(225, 205, 165);
    doc.setLineWidth(0.06);
    doc.line(x, y, x + Math.cos(ang) * len, y + Math.sin(ang) * len);
  }

  // ═══════════ 2. GUILLOCHÉ TO'LIQ FON NAQSHI (banknotalar kabi) ═══════════
  // Diagonal to'lqinli chiziqlar — ikki yo'nalishda
  doc.setLineWidth(0.04);
  doc.setDrawColor(195, 165, 110);
  for (let y = 14; y < H - 14; y += 1.3) {
    let prevX = 14;
    let prevY = y + Math.sin(y * 0.5) * 0.8;
    for (let x = 14; x <= W - 14; x += 1) {
      const ny = y + Math.sin((x + y) * 0.32) * 0.8 + Math.cos(x * 0.21) * 0.4;
      doc.line(prevX, prevY, x, ny);
      prevX = x;
      prevY = ny;
    }
  }
  // Ikkinchi qatlam — boshqa burchak
  doc.setLineWidth(0.04);
  doc.setDrawColor(200, 175, 130);
  for (let x = 14; x < W - 14; x += 1.3) {
    let prevX = x + Math.sin(x * 0.5) * 0.8;
    let prevY = 14;
    for (let y = 14; y <= H - 14; y += 1) {
      const nx = x + Math.sin((x + y) * 0.28) * 0.7 + Math.cos(y * 0.19) * 0.4;
      doc.line(prevX, prevY, nx, y);
      prevX = nx;
      prevY = y;
    }
  }

  // ═══════════ 3. WATERMARK: KATTA LOGO MARKAZDA (suv belgisi) ═══════════
  // Logo PNG ni shaffof ko'rinish bilan markazga joylashtiramiz
  const wmSize = 120;
  const wmX = (W - wmSize) / 2;
  const wmY = (H - wmSize) / 2 - 6;
  try {
    // jsPDF da opacity uchun GState ishlatamiz
    // @ts-ignore - GState mavjud lekin types eskirgan
    const gstate = new (doc as any).GState({ opacity: 0.06 });
    // @ts-ignore
    doc.setGState(gstate);
    doc.addImage(logoImg, "PNG", wmX, wmY, wmSize, wmSize);
    // @ts-ignore
    doc.setGState(new (doc as any).GState({ opacity: 1 }));
  } catch {
    // Fallback: just skip watermark logo
  }

  // Konsentrik halqa-rosette markazda (logo orqasida)
  const cx = W / 2;
  const cy = H / 2 - 6;
  doc.setLineWidth(0.15);
  doc.setDrawColor(205, 180, 130);
  for (let r = 22; r <= 65; r += 2.5) {
    doc.circle(cx, cy, r, "S");
  }
  // Yulduz nurlari
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const x1 = cx + Math.cos(a) * 22;
    const y1 = cy + Math.sin(a) * 22;
    const x2 = cx + Math.cos(a) * 65;
    const y2 = cy + Math.sin(a) * 65;
    doc.setLineWidth(0.1);
    doc.line(x1, y1, x2, y2);
  }

  // ═══════════ 4. UCH QATLAMLI ORNAMENTAL RAMKA ═══════════
  // Tashqi qalin ramka
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(2.2);
  doc.rect(7, 7, W - 14, H - 14);
  // Oltin chiziq
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.6);
  doc.rect(9.5, 9.5, W - 19, H - 19);
  // Yana navy chiziq
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.4);
  doc.rect(11.2, 11.2, W - 22.4, H - 22.4);
  // Eng ichki nozik
  doc.setDrawColor(...GOLD_LIGHT);
  doc.setLineWidth(0.2);
  doc.rect(13, 13, W - 26, H - 26);

  // Burchaklarda bezak (ornamentalcorner flowers)
  const drawCornerOrnament = (x: number, y: number, dx: number, dy: number) => {
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.5);
    // Bog'langan halqalar
    doc.circle(x + dx * 4, y + dy * 4, 2.5, "S");
    doc.setLineWidth(0.3);
    doc.circle(x + dx * 4, y + dy * 4, 1.2, "S");
    doc.line(x + dx * 1.5, y + dy * 1.5, x + dx * 8, y + dy * 1.5);
    doc.line(x + dx * 1.5, y + dy * 1.5, x + dx * 1.5, y + dy * 8);
    // Mini gul
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      doc.circle(x + dx * 4 + Math.cos(a) * 2.5, y + dy * 4 + Math.sin(a) * 2.5, 0.4, "S");
    }
  };
  drawCornerOrnament(13, 13, 1, 1);
  drawCornerOrnament(W - 13, 13, -1, 1);
  drawCornerOrnament(13, H - 13, 1, -1);
  drawCornerOrnament(W - 13, H - 13, -1, -1);

  // ═══════════ 5. SECURITY MICROTEXT — ramka ichida ═══════════
  doc.setFont("times", "normal");
  doc.setFontSize(2.2);
  doc.setTextColor(...GOLD);
  const microText = "ANTIPLAGIAT-EDU.UZ • RASMIY SERTIFIKAT • ".repeat(40);
  // Yuqori
  doc.text(microText, 16, 15.5, { maxWidth: W - 32 });
  // Pastki
  doc.text(microText, 16, H - 14.5, { maxWidth: W - 32 });

  // ═══════════ 6. BOSH QISM: KATTA LOGO + TASHKILOT NOMI ═══════════
  // Katta logo yuqorida (notarial muhrlar kabi)
  const headerLogoSize = 22;
  doc.addImage(logoImg, "PNG", W / 2 - headerLogoSize / 2, 18, headerLogoSize, headerLogoSize);

  // Tashkilot nomi
  doc.setFont("times", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...NAVY);
  doc.text("ANTIPLAGIAT-EDU.UZ", W / 2, 47, { align: "center" });

  doc.setFont("times", "italic");
  doc.setFontSize(8);
  doc.setTextColor(80, 80, 80);
  doc.text("O'ZBEKISTON RESPUBLIKASI RASMIY ANTIPLAGIAT TIZIMI", W / 2, 51.5, { align: "center" });

  // Reg + Sana yon yonlama
  doc.setFont("times", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...NAVY);
  doc.text("REG. RAQAM:", 18, 25);
  doc.text("SANA:", W - 18, 25, { align: "right" });
  doc.setFont("times", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(40, 40, 40);
  doc.text(data.certificateId, 18, 29);
  doc.text(formatDate(data.date), W - 18, 29, { align: "right" });

  // Oltin gorizontal chiziq
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.7);
  doc.line(25, 56, W - 25, 56);
  doc.setLineWidth(0.2);
  doc.line(25, 57, W - 25, 57);

  // ═══════════ 7. SARLAVHA "SERTIFIKAT" ═══════════
  doc.setFont("times", "bold");
  doc.setFontSize(36);
  doc.setTextColor(...NAVY);
  doc.text("SERTIFIKAT", W / 2, 72, { align: "center" });

  doc.setFont("times", "italic");
  doc.setFontSize(11);
  doc.setTextColor(80, 80, 80);
  doc.text("antiplagiat tekshiruvidan o'tganligi haqida rasmiy guvohlik", W / 2, 79, { align: "center" });

  // Pastki oltin chiziq
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.7);
  doc.line(25, 84, W - 25, 84);
  doc.setLineWidth(0.2);
  doc.line(25, 85, W - 25, 85);

  // ═══════════ 8. MUALLIF VA TAVSIF ═══════════
  doc.setFont("times", "normal");
  doc.setFontSize(11);
  doc.setTextColor(40, 40, 40);
  doc.text("Mazkur sertifikat quyidagi shaxsga berildi:", W / 2, 96, { align: "center" });

  // Ism — yirik, kursiv, navy
  doc.setFont("times", "bolditalic");
  doc.setFontSize(24);
  doc.setTextColor(...NAVY);
  doc.text(sanitize(data.authorName), W / 2, 110, { align: "center" });

  // Ism ostida bezakli chiziq
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.4);
  doc.line(40, 114, W - 40, 114);
  // Markazda mini ornament
  doc.setLineWidth(0.5);
  doc.circle(W / 2, 114, 1.2, "S");
  doc.circle(W / 2, 114, 0.5, "S");

  // Tavsif
  const docTypeLabel = getDocTypeLabel(data.docType);
  const topic = extractTopicFromFileName(data.fileName);
  doc.setFont("times", "normal");
  doc.setFontSize(10.5);
  doc.setTextColor(40, 40, 40);

  const desc = topic
    ? `Yuqorida nomi keltirilgan shaxs tomonidan "${topic}" mavzusida taqdim etilgan "${docTypeLabel}" turidagi hujjat antiplagiat-edu.uz tizimining 30 dan ortiq qidiruv moduli orqali to'liq tekshirildi. Tekshiruv natijalari quyida keltirilgan ma'lumotlar bilan tasdiqlanadi.`
    : `Yuqorida nomi keltirilgan shaxs tomonidan taqdim etilgan "${docTypeLabel}" turidagi hujjat antiplagiat-edu.uz tizimining 30 dan ortiq qidiruv moduli orqali to'liq tekshirildi. Tekshiruv natijalari quyida keltirilgan ma'lumotlar bilan tasdiqlanadi.`;

  const descLines = doc.splitTextToSize(sanitize(desc), W - 60);
  doc.text(descLines, W / 2, 122, { align: "center" });

  // ═══════════ 9. NATIJA JADVALI ═══════════
  const tblY = 144;
  const tblX = 25;
  const tblW = W - 50;
  const rowH = 9;

  const fileShort = data.fileName.length > 50 ? data.fileName.slice(0, 47) + "..." : data.fileName;
  const plagiat = 100 - data.originalityPercent;

  const rows: Array<[string, string]> = [
    ["Muallif", data.authorName],
    ["Hujjat turi", docTypeLabel],
    ["Fayl nomi", fileShort],
    ["Tekshiruv sanasi", formatDateLong(data.date)],
    ["Originallik darajasi", `${data.originalityPercent}%`],
    ["O'zlashtirish (plagiat)", `${plagiat}%`],
    ["Sun'iy intellekt (AI)", `${data.aiPercent}%`],
    ["Qidiruv modullari", "30 ta moduldan / 30 tasida tekshirilgan"],
  ];

  // Jadval foni — yengil oltin
  doc.setFillColor(252, 248, 235);
  doc.rect(tblX, tblY, tblW, rowH * rows.length, "F");

  // Asosiy ramka — ikki qatlam
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.5);
  doc.rect(tblX, tblY, tblW, rowH * rows.length);
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.2);
  doc.rect(tblX + 0.7, tblY + 0.7, tblW - 1.4, rowH * rows.length - 1.4);

  // Vertikal ajratuvchi
  const splitX = tblX + 60;
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.3);
  doc.line(splitX, tblY, splitX, tblY + rowH * rows.length);

  rows.forEach((r, i) => {
    const ry = tblY + i * rowH;
    if (i > 0) {
      doc.setDrawColor(180, 150, 90);
      doc.setLineWidth(0.1);
      doc.line(tblX, ry, tblX + tblW, ry);
    }
    // Label (chap ustun)
    doc.setFont("times", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(70, 50, 20);
    doc.text(sanitize(r[0]), tblX + 3, ry + rowH / 2 + 1.5);
    // Value (o'ng ustun)
    doc.setFont("times", "bold");
    doc.setFontSize(10);
    if (r[0] === "Originallik darajasi") {
      const c: [number, number, number] = data.originalityPercent >= 70
        ? [25, 110, 50]
        : data.originalityPercent >= 50
        ? [180, 110, 30]
        : [180, 30, 30];
      doc.setTextColor(c[0], c[1], c[2]);
    } else {
      doc.setTextColor(20, 20, 20);
    }
    doc.text(sanitize(r[1]), splitX + 3, ry + rowH / 2 + 1.5);
  });

  // ═══════════ 10. XULOSA ═══════════
  const concY = tblY + rowH * rows.length + 12;
  doc.setFont("times", "italic");
  doc.setFontSize(11);
  doc.setTextColor(...NAVY);
  const conclusion = data.originalityPercent >= 70
    ? `Hujjatning originallik darajasi belgilangan me'yorga (70%) javob beradi. Mazkur ish antiplagiat tekshiruvidan muvaffaqiyatli o'tdi.`
    : `Hujjatning originallik darajasi belgilangan me'yordan (70%) past. Ishni qayta ko'rib chiqish tavsiya etiladi.`;
  const concLines = doc.splitTextToSize(sanitize(conclusion), W - 60);
  doc.text(concLines, W / 2, concY, { align: "center" });

  // ═══════════ 11. PASTKI QISM: IMZO + MUHR + KATTA QR ═══════════
  const footY = H - 70;

  // ── CHAP: Imzo ──
  try {
    doc.addImage(signatureImg, "PNG", 22, footY - 12, 50, 16);
  } catch {
    // ignore
  }
  doc.setDrawColor(40, 40, 40);
  doc.setLineWidth(0.4);
  doc.line(20, footY + 4, 80, footY + 4);
  doc.setFont("times", "italic");
  doc.setFontSize(8);
  doc.setTextColor(60, 60, 60);
  doc.text("Mas'ul shaxs imzosi", 50, footY + 8, { align: "center" });
  doc.setFont("times", "normal");
  doc.setFontSize(7);
  doc.setTextColor(80, 80, 80);
  doc.text("Antiplagiat-Edu rasmiy tasdiqlovchisi", 50, footY + 11.5, { align: "center" });

  // ── MARKAZ: KATTA RASMIY MUHR ──
  const stampCx = W / 2;
  const stampCy = footY + 4;
  const stampR = 19;
  // Tashqi ikkita halqa
  doc.setDrawColor(...STAMP_RED);
  doc.setLineWidth(0.9);
  doc.circle(stampCx, stampCy, stampR, "S");
  doc.setLineWidth(0.4);
  doc.circle(stampCx, stampCy, stampR - 2, "S");
  doc.setLineWidth(0.25);
  doc.circle(stampCx, stampCy, stampR - 4.5, "S");

  // Aylanma matn (yuqori)
  doc.setFont("times", "bold");
  doc.setFontSize(5.5);
  doc.setTextColor(...STAMP_RED);
  const topText = "* ANTIPLAGIAT-EDU.UZ * RASMIY MUHR *";
  const topChars = topText.split("");
  const topRadius = stampR - 3;
  topChars.forEach((ch, i) => {
    const angle = -Math.PI / 2 + (i - topChars.length / 2 + 0.5) * 0.155;
    const cx = stampCx + Math.cos(angle) * topRadius;
    const cy = stampCy + Math.sin(angle) * topRadius;
    const rot = (angle + Math.PI / 2) * (180 / Math.PI);
    doc.text(ch, cx, cy, { align: "center", angle: -rot });
  });

  // Aylanma matn (pastki)
  const botText = "TEKSHIRUVDAN O'TGAN HUJJAT";
  const botChars = botText.split("");
  const botRadius = stampR - 3;
  botChars.forEach((ch, i) => {
    const angle = Math.PI / 2 + (i - botChars.length / 2 + 0.5) * 0.155;
    const cx = stampCx + Math.cos(angle) * botRadius;
    const cy = stampCy + Math.sin(angle) * botRadius;
    const rot = (angle - Math.PI / 2) * (180 / Math.PI);
    doc.text(ch, cx, cy, { align: "center", angle: -rot });
  });

  // Markaz: yulduzli muhr
  doc.setFont("times", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...STAMP_RED);
  doc.text("TASDIQLANDI", stampCx, stampCy - 1.5, { align: "center" });
  doc.setFontSize(6.5);
  doc.text(formatDate(data.date), stampCx, stampCy + 3, { align: "center" });
  doc.setFontSize(10);
  doc.text("*", stampCx, stampCy + 8, { align: "center" });

  // ── O'NG: KATTA QR KOD (avvalgi 24mm dan 36mm ga) ──
  const qrSize = 36;
  const qrX = W - 22 - qrSize;
  const qrY = footY - 14;
  // QR atrofida ramka — oltin
  doc.setFillColor(255, 255, 255);
  doc.rect(qrX - 2, qrY - 2, qrSize + 4, qrSize + 4, "F");
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.5);
  doc.rect(qrX - 2, qrY - 2, qrSize + 4, qrSize + 4);
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.25);
  doc.rect(qrX - 1, qrY - 1, qrSize + 2, qrSize + 2);
  doc.addImage(qrDataUrl, "PNG", qrX, qrY, qrSize, qrSize);
  // QR ostida matn
  doc.setFont("times", "normal");
  doc.setFontSize(7);
  doc.setTextColor(70, 70, 70);
  doc.text("Haqiqiyligini tekshirish:", qrX + qrSize / 2, qrY + qrSize + 4, { align: "center" });
  doc.setFont("times", "bold");
  doc.setFontSize(7);
  doc.setTextColor(...NAVY);
  doc.text("antiplagiat-edu.uz/verify", qrX + qrSize / 2, qrY + qrSize + 7.5, { align: "center" });

  // ═══════════ 12. PASTKI BO'LIM: COPYRIGHT + SECURITY ═══════════
  // Oltin chiziq
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.5);
  doc.line(20, H - 22, W - 20, H - 22);
  doc.setLineWidth(0.15);
  doc.line(20, H - 21.2, W - 20, H - 21.2);

  doc.setFont("times", "italic");
  doc.setFontSize(7);
  doc.setTextColor(100, 100, 100);
  doc.text(
    "(C) 2024-2026, ANTIPLAGIAT-EDU MCHJ. Mazkur sertifikat elektron tarzda tasdiqlangan va qo'l imzosi talab etilmaydi.",
    W / 2,
    H - 18,
    { align: "center" },
  );
  doc.setFont("times", "normal");
  doc.text(
    "Hujjat haqiqiyligini QR kod yoki Reg. raqam orqali rasmiy saytda tekshiring.",
    W / 2,
    H - 15,
    { align: "center" },
  );

  if (!options?.skipDownload) {
    doc.save(`sertifikat-${data.certificateId}.pdf`);
  }
  const blob = doc.output("blob");
  return { certificateId: data.certificateId, verifyUrl, blob };
};
