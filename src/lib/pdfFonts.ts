import type jsPDF from "jspdf";

// Noto Sans (Latin + Cyrillic) — yengil va keng qoplama
const FONT_URLS: Record<string, string> = {
  normal:
    "https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts/hinted/ttf/NotoSans/NotoSans-Regular.ttf",
  bold:
    "https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts/hinted/ttf/NotoSans/NotoSans-Bold.ttf",
  italic:
    "https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts/hinted/ttf/NotoSans/NotoSans-Italic.ttf",
  bolditalic:
    "https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts/hinted/ttf/NotoSans/NotoSans-BoldItalic.ttf",
};

const FAMILY = "NotoSans";

let cache: Promise<Record<string, string>> | null = null;

const arrayBufferToBase64 = (buffer: ArrayBuffer): string => {
  let binary = "";
  const bytes = new Uint8Array(buffer);
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(
      null,
      Array.from(bytes.subarray(i, i + chunk)) as unknown as number[],
    );
  }
  return btoa(binary);
};

const loadAll = (): Promise<Record<string, string>> => {
  if (cache) return cache;
  cache = (async () => {
    const entries = await Promise.all(
      Object.entries(FONT_URLS).map(async ([style, url]) => {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Font yuklanmadi: ${style}`);
        const buf = await res.arrayBuffer();
        return [style, arrayBufferToBase64(buf)] as const;
      }),
    );
    return Object.fromEntries(entries);
  })().catch((e) => {
    cache = null;
    throw e;
  });
  return cache;
};

/**
 * Unicode (kirill/lotin) shriftlarni jsPDF hujjatga yuklaydi va
 * doc.setFont chaqiriqlarini avtomatik NotoSans ga yo'naltiradi.
 * Shu tarzda mavjud setFont("helvetica"|"times", style) kodi ishlayveradi.
 */
// Qaytaradi: shriftlar yuklandimi. FALSE bo'lsa jsPDF o'zining ichki
// (WinAnsi) shriftlariga qaytadi — ular KIRILL harflarini KODLAY OLMAYDI.
// Chaqiruvchi buni tekshirib, rus tilidagi hujjat uchun ochiq xato
// ko'rsatishi kerak: jim ravishda buzuq PDF berish mumkin emas.
export const useUnicodeFonts = async (doc: jsPDF): Promise<boolean> => {
  try {
    const fonts = await loadAll();
    const map: Array<[string, string, string]> = [
      ["NotoSans-Regular.ttf", "normal", fonts.normal],
      ["NotoSans-Bold.ttf", "bold", fonts.bold],
      ["NotoSans-Italic.ttf", "italic", fonts.italic],
      ["NotoSans-BoldItalic.ttf", "bolditalic", fonts.bolditalic],
    ];
    for (const [file, style, b64] of map) {
      doc.addFileToVFS(file, b64);
      doc.addFont(file, FAMILY, style);
    }
    // setFont ni o'rab olamiz — har qanday family ni NotoSans ga aylantiradi
    const orig = doc.setFont.bind(doc);
    (doc as unknown as { setFont: (a?: string, b?: string) => jsPDF }).setFont = (
      _family?: string,
      style?: string,
    ) => {
      const s = (style || "normal").toLowerCase();
      const norm =
        s === "bolditalic" || s === "italicbold"
          ? "bolditalic"
          : s === "bold"
            ? "bold"
            : s === "italic" || s === "oblique"
              ? "italic"
              : "normal";
      return orig(FAMILY, norm);
    };
    doc.setFont(FAMILY, "normal");
    return true;
  } catch (e) {
    console.warn("Unicode shriftlarni yuklab bo'lmadi, standart shriftga qaytildi", e);
    return false;
  }
};