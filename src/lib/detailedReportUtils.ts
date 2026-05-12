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

// Heuristic per-sentence AI-likelihood (used only for UI highlighting,
// not for the official AI score). Flags sentences with very common AI
// transitions, mechanical clichés, or overly uniform academic phrasing.
const AI_CLICHE_PATTERNS: RegExp[] = [
  /\b(bundan tashqari|shuningdek|xulosa qilib aytganda|avvalo|ma'lumki|shuni ta'kidlash joizki|yuqorida aytilganlardan kelib chiqib|e'tiborga molik jihat)\b/i,
  /\b(furthermore|moreover|additionally|in conclusion|it is worth noting|it is important to note|delve|tapestry|navigate|realm|landscape|underscore|pivotal)\b/i,
  /\b(кроме того|более того|следует отметить|важно подчеркнуть|таким образом|в заключение|крайне важно)\b/i,
  /\b(bo'lib hisoblanadi|hisoblanadi)\b/i,
  /\b(muhim|various|turli xil|ko'plab|many)\b.*\b(muhim|various|turli xil|ko'plab|many)\b/i,
];

export interface AISentence {
  text: string;
  isAI: boolean;
  score: number; // 0..1
}

export const detectAISentences = (
  fullText: string,
  overallAiPercent: number,
): AISentence[] => {
  const allSentences: string[] = [];
  splitParagraphs(fullText).forEach((p) => {
    splitSentences(p).forEach((s) => allSentences.push(s));
  });

  if (allSentences.length === 0) return [];

  // For each sentence, compute a 0..1 AI-likelihood score
  const scored = allSentences.map((s) => {
    const wordCount = s.split(/\s+/).filter(Boolean).length;
    let score = 0;

    // 1. AI cliché matches
    for (const re of AI_CLICHE_PATTERNS) {
      if (re.test(s)) {
        score += 0.45;
        break;
      }
    }

    // 2. Very long, comma-heavy academic sentences
    if (wordCount > 28 && (s.match(/,/g) || []).length >= 3) score += 0.2;

    // 3. Common AI-passive constructions
    if (/\b(is|are|was|were)\s+\w+(ed|en)\s+(by|as|to)\b/i.test(s)) score += 0.15;

    // 4. Mechanical Uzbek patterns
    if (/(bo'lib hisoblanadi|hisoblanadi|bo'lib qoladi)\b/i.test(s)) score += 0.25;

    // 5. Sentence-internal repetition of generic words
    if (/\b(muhim|important|various)\b.*\b\1\b/i.test(s)) score += 0.1;

    // Scale by overall AI percent (if backend says 80% AI, be more aggressive)
    const scale = 0.5 + (overallAiPercent / 100) * 0.8;
    score = Math.min(1, score * scale);

    return { text: s, isAI: score >= 0.4, score };
  });

  // Ensure the proportion of flagged sentences roughly matches the
  // backend's overall AI%. If we flagged way fewer, promote the
  // highest-scoring borderline sentences. If we flagged way more,
  // demote the lowest.
  const flaggedCount = scored.filter((x) => x.isAI).length;
  const targetCount = Math.round((overallAiPercent / 100) * scored.length);

  if (flaggedCount < targetCount) {
    const sorted = [...scored]
      .map((x, i) => ({ i, score: x.score, isAI: x.isAI }))
      .filter((x) => !x.isAI)
      .sort((a, b) => b.score - a.score);
    const need = Math.min(sorted.length, targetCount - flaggedCount);
    for (let k = 0; k < need; k++) scored[sorted[k].i].isAI = true;
  } else if (flaggedCount > targetCount + 2) {
    const sorted = [...scored]
      .map((x, i) => ({ i, score: x.score, isAI: x.isAI }))
      .filter((x) => x.isAI)
      .sort((a, b) => a.score - b.score);
    const drop = flaggedCount - targetCount;
    for (let k = 0; k < drop && k < sorted.length; k++) scored[sorted[k].i].isAI = false;
  }

  return scored;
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
