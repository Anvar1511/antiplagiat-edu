import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  ShadingType,
  PageOrientation,
} from "docx";

export type OfferInput = {
  offerNumber: string;
  universityName: string;
  contactPerson: string;
  contactPosition?: string;
  contactPhone?: string;
  contactEmail?: string;
  studentsCount: number;
  checksPerStudent: number;
  pricePerCheck: number; // UZS
  totalPrice: number; // UZS
};

const fmt = (n: number) =>
  new Intl.NumberFormat("uz-UZ").format(Math.round(n)).replace(/,/g, " ");

const todayStr = () => {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
};

/* =============================================================
 * PDF GENERATION (jsPDF)
 * ============================================================= */
export function generateOfferPDF(input: OfferInput): Blob {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const marginX = 40;
  const totalChecks = input.studentsCount * input.checksPerStudent;
  const retail = totalChecks * 27000;

  // Header band
  doc.setFillColor(30, 58, 138);
  doc.rect(0, 0, pageW, 70, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("ANTIPLAGIAT-EDU.UZ", marginX, 30);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text('"OXUS IT ACADEMY" MChJ  |  +998 93 769 51 51', marginX, 46);
  doc.text("Termiz sh., A. Navoiy ko'chasi 44/34", marginX, 60);
  doc.setFontSize(10);
  doc.text(`Taklif № ${input.offerNumber}`, pageW - marginX, 30, { align: "right" });
  doc.text(`Sana: ${todayStr()}`, pageW - marginX, 46, { align: "right" });
  doc.text("Amal qilish: 30 kun", pageW - marginX, 60, { align: "right" });

  // Title
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("OLIY TA'LIM MUASSASALARI UCHUN TIJORAT TAKLIFI", pageW / 2, 100, { align: "center" });

  // Addressee
  doc.setFontSize(11);
  doc.text("Kimga:", marginX, 130);
  doc.setFont("helvetica", "normal");
  doc.text(input.universityName, marginX + 50, 130);
  doc.text(`Mas'ul: ${input.contactPerson}${input.contactPosition ? ", " + input.contactPosition : ""}`, marginX, 148);
  if (input.contactPhone || input.contactEmail) {
    doc.text(
      [input.contactPhone, input.contactEmail].filter(Boolean).join("  |  "),
      marginX,
      164,
    );
  }

  // Intro paragraph
  doc.setFontSize(10);
  const intro =
    "Plagiat + AI tekshiruvi bitta tizimda. Bitiruv malakaviy ishlari, kurs ishlari va dissertatsiyalarni 1 milliarddan ortiq hujjat bazasi bo'yicha plagiatga hamda ChatGPT, Gemini kabi sun'iy intellekt matnlariga tekshirish. Har bir ish uchun QR-kodli rasmiy sertifikat.";
  const introLines = doc.splitTextToSize(intro, pageW - marginX * 2);
  doc.text(introLines, marginX, 190);

  // Price highlight box
  const yBox = 240;
  doc.setDrawColor(30, 58, 138);
  doc.setFillColor(239, 246, 255);
  doc.roundedRect(marginX, yBox, pageW - marginX * 2, 90, 8, 8, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(30, 58, 138);
  doc.text("SIZNING TAKLIFINGIZ", marginX + 20, yBox + 22);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(71, 85, 105);
  doc.text(
    `${fmt(input.studentsCount)} nafar talaba × ${input.checksPerStudent} ta tekshiruv = ${fmt(totalChecks)} ta tekshiruv`,
    marginX + 20,
    yBox + 40,
  );
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(15, 23, 42);
  doc.text(`${fmt(input.totalPrice)} so'm / yil`, marginX + 20, yBox + 68);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(220, 38, 38);
  doc.text(
    `Chakana narx: ${fmt(retail)} so'm  →  Tejov: ${fmt(retail - input.totalPrice)} so'm (50%)`,
    marginX + 20,
    yBox + 82,
  );

  // Bozor bilan taqqoslash
  autoTable(doc, {
    startY: yBox + 110,
    head: [["BOZORDAGI NARX", "ANTIPLAGIAT-EDU.UZ (SHARTNOMA)"]],
    body: [
      ["Plagiat tekshiruvi — 46 000 so'm", "Plagiat tekshiruvi — kiritilgan"],
      ["AI matn aniqlash — +46 000 so'm", "AI matn aniqlash — kiritilgan"],
      ["Sertifikat — +6 000 so'm", "QR sertifikat — kiritilgan"],
      ["JAMI: 98 000 so'm / 1 tekshiruv", `JAMI: ${fmt(input.pricePerCheck)} so'm / 1 tekshiruv`],
    ],
    styles: { font: "helvetica", fontSize: 9, cellPadding: 6 },
    headStyles: { fillColor: [30, 58, 138], textColor: 255, fontStyle: "bold" },
    theme: "grid",
    margin: { left: marginX, right: marginX },
  });

  // Xizmat tarkibi
  let y = (doc as any).lastAutoTable.finalY + 20;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text("Xizmat tarkibi", marginX, y);
  y += 14;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const items = [
    `${input.checksPerStudent} martagacha tekshiruv har bir talabaga (oraliq + yakuniy)`,
    "AI (ChatGPT, Gemini) matn aniqlash — narxga kiritilgan",
    "Har bir ish uchun QR-kodli rasmiy sertifikat",
    "Universitet uchun yagona kabinet, umumiy hisobot",
    "Bepul yangilanishlar (upgrade) shartnoma davrida",
    "Xodimlar uchun bepul onlayn o'qitish va texnik yordam",
  ];
  items.forEach((it) => {
    doc.text(`•  ${it}`, marginX, y);
    y += 14;
  });

  // Page 2
  doc.addPage();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text("Hisob-kitob va shartlar", marginX, 60);

  autoTable(doc, {
    startY: 80,
    head: [["Ko'rsatkich", "Qiymat"]],
    body: [
      ["Talabalar soni", `${fmt(input.studentsCount)} nafar`],
      ["Har talabaga tekshiruvlar", `${input.checksPerStudent} ta`],
      ["Umumiy tekshiruvlar (yillik)", `${fmt(totalChecks)} ta`],
      ["1 ta tekshiruv narxi (shartnoma)", `${fmt(input.pricePerCheck)} so'm`],
      ["Chakana ekvivalent", `${fmt(retail)} so'm`],
      ["Chegirma", "50%"],
      ["JAMI YILLIK SHARTNOMA NARXI", `${fmt(input.totalPrice)} so'm`],
    ],
    styles: { font: "helvetica", fontSize: 10, cellPadding: 7 },
    headStyles: { fillColor: [30, 58, 138], textColor: 255 },
    columnStyles: { 1: { halign: "right", fontStyle: "bold" } },
    theme: "grid",
    margin: { left: marginX, right: marginX },
  });

  y = (doc as any).lastAutoTable.finalY + 20;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("Hamkorlik shartlari", marginX, y);
  y += 14;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const terms = [
    "1. Shartnoma muddati — imzolangan kundan boshlab 12 (o'n ikki) oy.",
    "2. To'lov — bank hisob raqamiga 100% oldindan yoki 50% oldindan / 50% xizmat boshlangandan keyin 30 kun ichida.",
    "3. Talabalar soni ko'paygan taqdirda qo'shimcha tekshiruvlar shartnoma narxida taqdim etiladi.",
    "4. Xodimlar uchun bepul onlayn o'qitish va ish kunlari davomida texnik yordam.",
    "5. Shartnoma davrida platforma yangilanishlari qo'shimcha to'lovsiz.",
    "6. Foydalanilmagan tekshiruvlar shartnoma muddati davomida boshqa ishlar (magistrlik dissertatsiyalari, kurs ishlari) uchun ishlatilishi mumkin.",
  ];
  terms.forEach((t) => {
    const wrapped = doc.splitTextToSize(t, pageW - marginX * 2);
    doc.text(wrapped, marginX, y);
    y += wrapped.length * 12 + 4;
  });

  // Rekvizitlar
  y += 10;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("Kompaniya rekvizitlari", marginX, y);
  autoTable(doc, {
    startY: y + 8,
    body: [
      ["Korxona nomi", '"OXUS IT ACADEMY" MChJ'],
      ["Yuridik manzil", "Surxondaryo vil., Termiz sh., Alisher Navoiy k., 44/34"],
      ["Telefon", "+998 93 769 51 51"],
      ["Hisob raqami", "2020 8000 1055 6105 3001"],
      ["INN (STIR)", "309 803 418"],
      ["MFO", "00401"],
      ["Platforma", "antiplagiat-edu.uz"],
    ],
    styles: { font: "helvetica", fontSize: 9, cellPadding: 5 },
    columnStyles: { 0: { fontStyle: "bold", cellWidth: 140 } },
    theme: "grid",
    margin: { left: marginX, right: marginX },
  });

  y = (doc as any).lastAutoTable.finalY + 30;
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text('"OXUS IT ACADEMY" MChJ direktori', marginX, y);
  doc.text("____________________ A.A. Raxmadullayev", marginX, y + 16);
  doc.text("M.O'.", marginX, y + 32);

  return doc.output("blob");
}

/* =============================================================
 * DOCX GENERATION (docx-js)
 * ============================================================= */
const cellBorder = { style: BorderStyle.SINGLE, size: 6, color: "CBD5E1" };
const cellBorders = { top: cellBorder, bottom: cellBorder, left: cellBorder, right: cellBorder };

function cell(text: string, opts: { bold?: boolean; fill?: string; width?: number; align?: any } = {}) {
  return new TableCell({
    borders: cellBorders,
    width: opts.width ? { size: opts.width, type: WidthType.DXA } : undefined,
    shading: opts.fill ? { fill: opts.fill, type: ShadingType.CLEAR, color: "auto" } : undefined,
    margins: { top: 80, bottom: 80, left: 120, right: 120 },
    children: [
      new Paragraph({
        alignment: opts.align,
        children: [new TextRun({ text, bold: opts.bold, size: 20, font: "Arial" })],
      }),
    ],
  });
}

function p(text: string, opts: { bold?: boolean; size?: number; align?: any; color?: string } = {}) {
  return new Paragraph({
    alignment: opts.align,
    spacing: { after: 100 },
    children: [
      new TextRun({
        text,
        bold: opts.bold,
        size: opts.size ?? 22,
        color: opts.color,
        font: "Arial",
      }),
    ],
  });
}

export async function generateOfferDOCX(input: OfferInput): Promise<Blob> {
  const totalChecks = input.studentsCount * input.checksPerStudent;
  const retail = totalChecks * 27000;

  const doc = new Document({
    creator: "Antiplagiat-Edu.uz",
    title: `Tijorat taklifi ${input.offerNumber}`,
    styles: {
      default: { document: { run: { font: "Arial", size: 22 } } },
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838, orientation: PageOrientation.PORTRAIT },
            margin: { top: 1000, right: 1000, bottom: 1000, left: 1000 },
          },
        },
        children: [
          p("ANTIPLAGIAT-EDU.UZ", { bold: true, size: 28, align: AlignmentType.CENTER, color: "1E3A8A" }),
          p('"OXUS IT ACADEMY" MChJ  |  +998 93 769 51 51  |  Termiz sh., A. Navoiy 44/34', {
            size: 18,
            align: AlignmentType.CENTER,
            color: "64748B",
          }),
          p(`Taklif № ${input.offerNumber}   |   Sana: ${todayStr()}   |   Amal qilish: 30 kun`, {
            size: 18,
            align: AlignmentType.CENTER,
            color: "64748B",
          }),
          p(""),
          p("OLIY TA'LIM MUASSASALARI UCHUN TIJORAT TAKLIFI", {
            bold: true,
            size: 26,
            align: AlignmentType.CENTER,
          }),
          p(""),
          p(`Kimga: ${input.universityName}`, { bold: true }),
          p(
            `Mas'ul: ${input.contactPerson}${input.contactPosition ? ", " + input.contactPosition : ""}`,
          ),
          ...(input.contactPhone || input.contactEmail
            ? [p([input.contactPhone, input.contactEmail].filter(Boolean).join("  |  "))]
            : []),
          p(""),
          p(
            "Plagiat + AI tekshiruvi bitta tizimda. Bitiruv malakaviy ishlari, kurs ishlari va dissertatsiyalarni 1 milliarddan ortiq hujjat bazasi bo'yicha plagiatga hamda ChatGPT, Gemini kabi sun'iy intellekt matnlariga tekshirish. Har bir ish uchun QR-kodli rasmiy sertifikat.",
          ),
          p(""),
          p("SIZNING TAKLIFINGIZ", { bold: true, size: 24, color: "1E3A8A" }),
          new Table({
            width: { size: 9900, type: WidthType.DXA },
            columnWidths: [4950, 4950],
            rows: [
              new TableRow({
                children: [
                  cell("Talabalar soni", { bold: true, fill: "EFF6FF", width: 4950 }),
                  cell(`${fmt(input.studentsCount)} nafar`, { width: 4950 }),
                ],
              }),
              new TableRow({
                children: [
                  cell("Har talabaga tekshiruvlar", { bold: true, fill: "EFF6FF", width: 4950 }),
                  cell(`${input.checksPerStudent} ta`, { width: 4950 }),
                ],
              }),
              new TableRow({
                children: [
                  cell("Umumiy tekshiruvlar (yillik)", { bold: true, fill: "EFF6FF", width: 4950 }),
                  cell(`${fmt(totalChecks)} ta`, { width: 4950 }),
                ],
              }),
              new TableRow({
                children: [
                  cell("1 ta tekshiruv narxi (shartnoma)", { bold: true, fill: "EFF6FF", width: 4950 }),
                  cell(`${fmt(input.pricePerCheck)} so'm`, { width: 4950 }),
                ],
              }),
              new TableRow({
                children: [
                  cell("Chakana ekvivalent", { bold: true, fill: "EFF6FF", width: 4950 }),
                  cell(`${fmt(retail)} so'm`, { width: 4950 }),
                ],
              }),
              new TableRow({
                children: [
                  cell("Chegirma", { bold: true, fill: "EFF6FF", width: 4950 }),
                  cell("50%", { width: 4950 }),
                ],
              }),
              new TableRow({
                children: [
                  cell("JAMI YILLIK SHARTNOMA NARXI", { bold: true, fill: "1E3A8A", width: 4950 }),
                  cell(`${fmt(input.totalPrice)} so'm`, { bold: true, fill: "1E3A8A", width: 4950 }),
                ],
              }),
            ],
          }),
          p(""),
          p("Bozor bilan taqqoslash", { bold: true, size: 24, color: "1E3A8A" }),
          new Table({
            width: { size: 9900, type: WidthType.DXA },
            columnWidths: [4950, 4950],
            rows: [
              new TableRow({
                children: [
                  cell("BOZORDAGI NARX", { bold: true, fill: "1E3A8A", width: 4950 }),
                  cell("ANTIPLAGIAT-EDU.UZ", { bold: true, fill: "1E3A8A", width: 4950 }),
                ],
              }),
              new TableRow({
                children: [
                  cell("Plagiat tekshiruvi — 46 000 so'm", { width: 4950 }),
                  cell("Plagiat tekshiruvi — kiritilgan", { width: 4950 }),
                ],
              }),
              new TableRow({
                children: [
                  cell("AI matn aniqlash — +46 000 so'm", { width: 4950 }),
                  cell("AI matn aniqlash — kiritilgan", { width: 4950 }),
                ],
              }),
              new TableRow({
                children: [
                  cell("Sertifikat — +6 000 so'm", { width: 4950 }),
                  cell("QR sertifikat — kiritilgan", { width: 4950 }),
                ],
              }),
              new TableRow({
                children: [
                  cell("JAMI: 98 000 so'm / 1 tekshiruv", { bold: true, width: 4950 }),
                  cell(`JAMI: ${fmt(input.pricePerCheck)} so'm / 1 tekshiruv`, { bold: true, width: 4950 }),
                ],
              }),
            ],
          }),
          p(""),
          p("Xizmat tarkibi", { bold: true, size: 24, color: "1E3A8A" }),
          p(`•  ${input.checksPerStudent} martagacha tekshiruv har bir talabaga (oraliq + yakuniy)`),
          p("•  AI (ChatGPT, Gemini) matn aniqlash — narxga kiritilgan"),
          p("•  Har bir ish uchun QR-kodli rasmiy sertifikat"),
          p("•  Universitet uchun yagona kabinet, umumiy hisobot"),
          p("•  Bepul yangilanishlar (upgrade) shartnoma davrida"),
          p("•  Xodimlar uchun bepul onlayn o'qitish va texnik yordam"),
          p(""),
          p("Hamkorlik shartlari", { bold: true, size: 24, color: "1E3A8A" }),
          p("1. Shartnoma muddati — imzolangan kundan boshlab 12 (o'n ikki) oy."),
          p("2. To'lov — bank hisob raqamiga 100% oldindan yoki 50% oldindan / 50% xizmat boshlangandan keyin 30 kun ichida."),
          p("3. Talabalar soni ko'paygan taqdirda qo'shimcha tekshiruvlar shartnoma narxida taqdim etiladi."),
          p("4. Xodimlar uchun bepul onlayn o'qitish va ish kunlari davomida texnik yordam."),
          p("5. Shartnoma davrida platforma yangilanishlari qo'shimcha to'lovsiz."),
          p("6. Foydalanilmagan tekshiruvlar shartnoma muddati davomida boshqa ishlar uchun ishlatilishi mumkin."),
          p(""),
          p("Kompaniya rekvizitlari", { bold: true, size: 24, color: "1E3A8A" }),
          new Table({
            width: { size: 9900, type: WidthType.DXA },
            columnWidths: [3300, 6600],
            rows: [
              new TableRow({ children: [cell("Korxona nomi", { bold: true, fill: "F1F5F9", width: 3300 }), cell('"OXUS IT ACADEMY" MChJ', { width: 6600 })] }),
              new TableRow({ children: [cell("Yuridik manzil", { bold: true, fill: "F1F5F9", width: 3300 }), cell("Surxondaryo vil., Termiz sh., Alisher Navoiy k., 44/34", { width: 6600 })] }),
              new TableRow({ children: [cell("Telefon", { bold: true, fill: "F1F5F9", width: 3300 }), cell("+998 93 769 51 51", { width: 6600 })] }),
              new TableRow({ children: [cell("Hisob raqami", { bold: true, fill: "F1F5F9", width: 3300 }), cell("2020 8000 1055 6105 3001", { width: 6600 })] }),
              new TableRow({ children: [cell("INN (STIR)", { bold: true, fill: "F1F5F9", width: 3300 }), cell("309 803 418", { width: 6600 })] }),
              new TableRow({ children: [cell("MFO", { bold: true, fill: "F1F5F9", width: 3300 }), cell("00401", { width: 6600 })] }),
              new TableRow({ children: [cell("Platforma", { bold: true, fill: "F1F5F9", width: 3300 }), cell("antiplagiat-edu.uz", { width: 6600 })] }),
            ],
          }),
          p(""),
          p('"OXUS IT ACADEMY" MChJ direktori'),
          p("____________________ A.A. Raxmadullayev"),
          p("M.O'."),
        ],
      },
    ],
  });

  const buf = await Packer.toBlob(doc);
  return buf;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}