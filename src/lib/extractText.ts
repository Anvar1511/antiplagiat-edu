// ─────────────────────────────────────────────────────────────
// extractText — PDF/DOCX/PPTX va boshqa fayllardan matn ajratish.
// CheckPage va topshiriq (assignment) sahifasi birgalikda ishlatadi.
// ─────────────────────────────────────────────────────────────

export const ACCEPTED_EXTENSIONS = [".pdf", ".docx", ".doc", ".ppt", ".pptx", ".odt", ".rtf", ".txt"];
// Mobil brauzerlar ko'pincha faqat extension ro'yxatini tushunmaydi —
// MIME turlarini ham qo'shamiz.
export const ACCEPT_ATTR = [
  ...ACCEPTED_EXTENSIONS,
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.oasis.opendocument.text",
  "application/rtf",
  "text/rtf",
  "text/plain",
].join(",");

export const MAX_ANALYSIS_TEXT_CHARS = 200000;
export const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50MB
const MAX_PDF_PAGES = 200; // dissertatsiyalar uchun yetarli

// Brauzerga UI ni yangilashga imkon berish uchun
const yieldToUI = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

export async function extractTextFromFile(file: File): Promise<string> {
    if (file.name.toLowerCase().endsWith(".pdf")) {
      const pdfjs = await import("pdfjs-dist");
      let workerOk = false;
      try {
        // @ts-ignore - worker URL import
        const workerSrc = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
        pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
        workerOk = true;
      } catch (workerErr) {
        console.warn("PDF worker yuklashda xatolik, fallback rejimida ishlaymiz:", workerErr);
      }

      const arrayBuffer = await file.arrayBuffer();
      // disableWorker holatida ham ishlaydi (mobil brauzerlar uchun fallback)
      const loadingTask = pdfjs.getDocument({
        data: arrayBuffer,
        disableAutoFetch: true,
        disableStream: true,
        // Agar worker URL yuklanmagan bo'lsa — main thread'da o'qiymiz.
        // Bu sekinroq, lekin ishonchli (mobil/sekin tarmoq uchun).
        disableWorker: !workerOk,
      } as any);
      const pdf = await loadingTask.promise;
      const totalPages = Math.min(pdf.numPages, MAX_PDF_PAGES);
      const Y_TOLERANCE = 3;
      let fullText = "";

      for (let i = 1; i <= totalPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        const items = (content.items as any[])
          .filter((item) => item.str?.trim())
          .map((item) => ({
            str: item.str,
            x: item.transform?.[4] ?? 0,
            y: item.transform?.[5] ?? 0,
            width: item.width || item.str.length * 5,
          }));

        const midX = page.getViewport({ scale: 1 }).width / 2;
        const columns = [
          items.filter((item) => item.x <= midX + 20),
          items.filter((item) => item.x > midX + 20),
        ].filter((column) => column.length > 0);

        const pageText = columns
          .map((column) => {
            const lineMap = new Map<number, Array<{ str: string; x: number; width: number }>>();
            column.forEach((item) => {
              const y = Math.round(item.y / Y_TOLERANCE) * Y_TOLERANCE;
              if (!lineMap.has(y)) lineMap.set(y, []);
              lineMap.get(y)!.push({ str: item.str, x: item.x, width: item.width });
            });

            return Array.from(lineMap.entries())
              .sort((a, b) => b[0] - a[0])
              .map(([, lineItems]) => {
                lineItems.sort((a, b) => a.x - b.x);
                let line = "";
                for (let j = 0; j < lineItems.length; j++) {
                  if (j > 0 && lineItems[j].x - (lineItems[j - 1].x + lineItems[j - 1].width) > 10) {
                    line += "  ";
                  }
                  line += lineItems[j].str;
                  if (j < lineItems.length - 1) line += " ";
                }
                return line.trim();
              })
              .filter(Boolean)
              .join("\n");
          })
          .join("\n\n");

        fullText += pageText + "\n\n";
        // Har sahifadan keyin UI ga nafas beramiz — mobilda qotishni oldini oladi
        await yieldToUI();
        // Yetarli matn to'plansa to'xtaymiz
        if (fullText.length > MAX_ANALYSIS_TEXT_CHARS * 3) break;
      }

      return fullText.replace(/\n{3,}/g, "\n\n").trim();
    }

    if (file.name.toLowerCase().endsWith(".docx")) {
      // Mammoth.extractRawText jadval, footnote, header/footer va textbox
      // ichidagi matnlarni o'tkazib yuboradi — bu 50-sahifalik BMI ni 1300
      // so'zga aylantirib qo'yadi. Shuning uchun DOCXni o'zimiz aniq parse
      // qilamiz: JSZip orqali ochib, barcha XML qismlardan matnni yig'amiz.
      const JSZip = (await import("jszip")).default;
      const arrayBuffer = await file.arrayBuffer();
      const zip = await JSZip.loadAsync(arrayBuffer);

      // Qaysi XML fayllarni o'qiymiz:
      //  - document.xml  (asosiy matn)
      //  - footnotes.xml / endnotes.xml  (izohlar)
      //  - header*.xml / footer*.xml      (yuqori/quyi qatorlar)
      //  - comments.xml                   (sharhlar)
      // Bularning HAR BIRIDA jadval, textbox va boshqa elementlar ichida
      // <w:p> paragraflari joylashgan — biz ularning ichidagi <w:t> matnlarini
      // ketma-ket o'qib chiqamiz.
      // Eng keng yondashuv: /word/ ichidagi har qanday .xml fayldan matnni
      // chiqaramiz. <w:t> bo'lmagan fayllar (styles.xml, settings.xml)
      // umuman matn qo'shmaydi — xavfsiz.
      const targetNames: string[] = [];
      for (const name of Object.keys(zip.files)) {
        if (name.startsWith("word/") && name.endsWith(".xml")) {
          targetNames.push(name);
        }
      }
      // document.xml birinchi bo'lsin, qolganlari alfavit tartibida
      targetNames.sort((a, b) => {
        if (a === "word/document.xml") return -1;
        if (b === "word/document.xml") return 1;
        return a.localeCompare(b);
      });

      const decode = (s: string) =>
        s
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .replace(/&quot;/g, '"')
          .replace(/&apos;/g, "'")
          .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
          .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(parseInt(d, 10)))
          .replace(/&amp;/g, "&");

      const extractTextFromXml = (xml: string): string => {
        // Paragraflar va qator uzilishlarini ¶ va \n bilan belgilab,
        // <w:t>...</w:t> matn parchalarini ketma-ket yig'amiz.
        const out: string[] = [];
        // Tokenizer: <w:p ...> | </w:p> | <w:br ...> | <w:tab ...> | <w:t ...>...</w:t>
        const re = /<w:p\b[^>]*\/?>|<\/w:p>|<w:br\b[^>]*\/?>|<w:tab\b[^>]*\/?>|<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g;
        let m: RegExpExecArray | null;
        while ((m = re.exec(xml)) !== null) {
          const tag = m[0];
          if (tag.startsWith("<w:p") && !tag.startsWith("</w:p")) {
            out.push("\n");
          } else if (tag === "</w:p>") {
            out.push("\n");
          } else if (tag.startsWith("<w:br")) {
            out.push("\n");
          } else if (tag.startsWith("<w:tab")) {
            out.push("\t");
          } else if (m[1] !== undefined) {
            out.push(decode(m[1]));
          }
        }
        return out.join("").replace(/\n{3,}/g, "\n\n").trim();
      };

      const parts: string[] = [];
      for (const name of targetNames) {
        const f = zip.file(name);
        if (!f) continue;
        try {
          const xml = await f.async("string");
          const txt = extractTextFromXml(xml);
          if (txt) parts.push(txt);
        } catch (e) {
          console.warn(`DOCX extract failed for ${name}:`, e);
        }
        // UI ga nafas beramiz
        await yieldToUI();
      }

      let extracted = parts.join("\n\n").trim();

      // Quvvatlangan fallback: mammoth.convertToHtml — jadval va ro'yxatlarni
      // qo'shimcha ravishda chiqaradi. Agar manual parse natijasi fayl o'lchamiga
      // mos kelmasa (juda kichik bo'lsa), HTMLdan ham urinib ko'ramiz va
      // qaysi biri ko'proq matn bersa, shuni olamiz.
      const fileSizeKb = arrayBuffer.byteLength / 1024;
      const expectedMinChars = Math.max(500, Math.floor(fileSizeKb * 8)); // taxminan 8 belgi/KB
      if (extracted.length < expectedMinChars) {
        try {
          const mammoth = await import("mammoth");
          // 1) Avval raw text
          const rawResult = await mammoth.extractRawText({ arrayBuffer });
          if (rawResult.value.length > extracted.length) {
            extracted = rawResult.value.trim();
          }
          // 2) HTMLdan ham urinish — jadval ichidagi matnlar ko'proq olinishi mumkin
          const htmlResult = await mammoth.convertToHtml({ arrayBuffer });
          const htmlText = (htmlResult.value || "")
            .replace(/<\/(p|li|h\d|td|th|tr|div)>/gi, "$&\n")
            .replace(/<[^>]+>/g, "")
            .replace(/&nbsp;/gi, " ")
            .replace(/&amp;/gi, "&")
            .replace(/&lt;/gi, "<")
            .replace(/&gt;/gi, ">")
            .replace(/&quot;/gi, '"')
            .replace(/&apos;|&#39;/gi, "'")
            .replace(/\n{3,}/g, "\n\n")
            .trim();
          if (htmlText.length > extracted.length * 1.1) {
            extracted = htmlText;
          }
        } catch (e) {
          console.warn("Mammoth fallback failed:", e);
        }
      }

      console.log(`DOCX extracted: ${extracted.length} chars from ${targetNames.length} XML parts (file ${fileSizeKb.toFixed(0)} KB)`);
      return extracted;
    }

    if (file.name.toLowerCase().endsWith(".pptx")) {
      const JSZip = (await import("jszip")).default;
      const arrayBuffer = await file.arrayBuffer();
      const zip = await JSZip.loadAsync(arrayBuffer);
      const slideFiles = Object.keys(zip.files)
        .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
        .sort();
      let text = "";
      for (const name of slideFiles) {
        const xml = await zip.files[name].async("string");
        const matches = xml.match(/<a:t[^>]*>([^<]*)<\/a:t>/g) || [];
        text += matches.map((m) => m.replace(/<[^>]+>/g, "")).join(" ") + "\n\n";
      }
      return text.trim();
    }

    // .doc / .ppt / .rtf / .odt / .txt — try basic text extraction
    return await file.text();
}


