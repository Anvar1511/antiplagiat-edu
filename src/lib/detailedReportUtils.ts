export const sanitize = (value: string): string =>
  (value || "")
    .replace(/[\u2018\u2019\u02BB\u02BC`']/g, "'")
    .replace(/[\u201C\u201D\u201E]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u00A0/g, " ");

export const formatDate = (raw: string): string => {
  const match = raw.match(/(\d{4})[^\d]?(\d{1,2})[^\d]?(\d{1,2})/);
  if (match) return `${match[3].padStart(2, "0")}.${match[2].padStart(2, "0")}.${match[1]}`;
  return raw;
};

const normalize = (value: string): string =>
  sanitize(value)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

export const isLikelyHeading = (value: string): boolean => {
  const text = value.trim();
  if (!text) return false;
  if (text.length <= 70 && /^[A-ZА-Я0-9\s'"().,:-]+$/u.test(text)) return true;
  if (/^(kirish|xulosa|foydalanilgan adabiyotlar|mundarija|reja|annotatsiya)$/i.test(text)) return true;
  if (/^([ivxlcdm]+|\d+(?:\.\d+)*)[.)\s-]/i.test(text) && text.length <= 120) return true;
  if (/\b(bob|reja|mavzu)\b/i.test(text) && text.length <= 120) return true;
  return false;
};

// Split full text into paragraphs (preserving structure, not destroying sentences)
export const splitParagraphs = (text: string): string[] => {
  const normalized = sanitize(text)
    .replace(/\r/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!normalized) return [];

  return normalized
    .split(/\n{2,}|\n(?=\s*[А-ЯA-Z0-9IVXivx])/u)
    .map((p) => p.replace(/\n+/g, " ").replace(/\s+/g, " ").trim())
    .filter(Boolean);
};

// Split a paragraph into sentences while keeping punctuation
export const splitSentences = (paragraph: string): string[] => {
  const text = paragraph.trim();
  if (!text) return [];
  // Split after . ! ? followed by space + capital
  const parts = text.split(/(?<=[.!?])\s+(?=[A-ZА-ЯO'O‘"«])/u);
  return parts.map((s) => s.trim()).filter(Boolean);
};

const tokenSet = (text: string): Set<string> => {
  const t = normalize(text);
  if (!t) return new Set();
  const words = t.split(" ").filter((w) => w.length > 2);
  return new Set(words);
};

const jaccardLike = (a: Set<string>, b: Set<string>): number => {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  const small = a.size < b.size ? a : b;
  const big = small === a ? b : a;
  for (const w of small) if (big.has(w)) inter++;
  return inter / small.size;
};

export interface SentenceAnnotation {
  text: string;
  sourceIndex: number; // -1 if no match
  match: number;
  sourceTitle?: string;
}

export interface ParagraphAnnotation {
  isHeading: boolean;
  sentences: SentenceAnnotation[];
  raw: string;
}

export const annotateDocument = (
  fullText: string,
  matched: Array<{
    sentence: string;
    match: number;
    sourceUrl: string;
    sourceTitle: string;
    module?: string;
  }>,
  sourceUrlToIndex: Map<string, number>,
): ParagraphAnnotation[] => {
  const paragraphs = splitParagraphs(fullText);

  const lookup = matched.map((item) => ({
    ...item,
    sourceIndex: sourceUrlToIndex.get(item.sourceUrl) ?? -1,
    tokens: tokenSet(item.sentence),
    normalized: normalize(item.sentence),
  }));

  return paragraphs.map((paragraph) => {
    const heading = isLikelyHeading(paragraph);
    if (heading) {
      return {
        isHeading: true,
        raw: paragraph,
        sentences: [{ text: paragraph, sourceIndex: -1, match: 0 }],
      };
    }

    const sentences = splitSentences(paragraph);
    const annotated = sentences.map<SentenceAnnotation>((sent) => {
      const sentTokens = tokenSet(sent);
      const sentNorm = normalize(sent);
      let best = { score: 0, sourceIndex: -1, match: 0, sourceTitle: "" };

      for (const cand of lookup) {
        if (cand.sourceIndex < 0) continue;
        // Either jaccard similarity OR substring containment
        const j = jaccardLike(sentTokens, cand.tokens);
        const contains = sentNorm && cand.normalized && (sentNorm.includes(cand.normalized) || cand.normalized.includes(sentNorm));
        const score = contains ? Math.max(j, 0.7) : j;
        if (score > best.score) {
          best = {
            score,
            sourceIndex: cand.sourceIndex,
            match: cand.match,
            sourceTitle: cand.sourceTitle,
          };
        }
      }

      const matched = best.score >= 0.55;
      return {
        text: sent,
        sourceIndex: matched ? best.sourceIndex : -1,
        match: matched ? best.match : 0,
        sourceTitle: matched ? best.sourceTitle : undefined,
      };
    });

    return { isHeading: false, raw: paragraph, sentences: annotated };
  });
};
