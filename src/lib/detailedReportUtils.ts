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
  if (/^(kirish|xulosa|foydalanilgan adabiyotlar|mundarija)$/i.test(text)) return true;
  if (/^([ivxlcdm]+|\d+(?:\.\d+)*)[.)\s-]/i.test(text) && text.length <= 120) return true;
  if (/\b(bob|reja|mavzu)\b/i.test(text) && text.length <= 120) return true;
  return false;
};

export const splitTextBlocks = (text: string): string[] => {
  const normalized = sanitize(text)
    .replace(/\r/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!normalized) return [];

  const paragraphs = normalized
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  const blocks: string[] = [];

  for (const paragraph of paragraphs) {
    const singleLine = paragraph.replace(/\n+/g, " ").replace(/\s+/g, " ").trim();
    if (!singleLine) continue;

    if (isLikelyHeading(singleLine) || singleLine.length < 90) {
      blocks.push(singleLine);
      continue;
    }

    const pieces = singleLine
      .split(/(?<=[.!?])\s+|(?<=[:;])\s+(?=[A-ZА-ЯO‘O'“"])/u)
      .map((piece) => piece.trim())
      .filter((piece) => piece.length > 24 && piece.split(" ").length >= 4);

    if (pieces.length === 0) {
      blocks.push(singleLine);
    } else {
      blocks.push(...pieces);
    }
  }

  return blocks;
};

const similarityScore = (block: string, candidate: string): number => {
  if (!block || !candidate) return 0;
  if (block === candidate) return 1;

  if (block.includes(candidate) || candidate.includes(block)) {
    return Math.min(block.length, candidate.length) / Math.max(block.length, candidate.length);
  }

  const blockWords = new Set(block.split(" "));
  const candidateWords = new Set(candidate.split(" "));
  let intersection = 0;
  for (const word of blockWords) {
    if (candidateWords.has(word)) intersection++;
  }

  return intersection / Math.max(Math.min(blockWords.size, candidateWords.size), 1);
};

export interface AnnotatedBlock {
  text: string;
  sourceIndex: number;
  match: number;
  sourceTitle?: string;
  module?: string;
  isHeading: boolean;
}

export const annotateTextBlocks = (
  fullText: string,
  matched: Array<{
    sentence: string;
    match: number;
    sourceUrl: string;
    sourceTitle: string;
    module?: string;
  }>,
  sourceUrlToIndex: Map<string, number>,
): AnnotatedBlock[] => {
  const blocks = splitTextBlocks(fullText);
  const lookup = matched.map((item) => ({
    ...item,
    sourceIndex: sourceUrlToIndex.get(item.sourceUrl) ?? -1,
    normalized: normalize(item.sentence),
  }));

  return blocks.map((block) => {
    const normalizedBlock = normalize(block);
    let best = { score: 0, sourceIndex: -1, match: 0, sourceTitle: "", module: "" };

    for (const candidate of lookup) {
      const score = similarityScore(normalizedBlock, candidate.normalized);
      if (score > best.score) {
        best = {
          score,
          sourceIndex: candidate.sourceIndex,
          match: candidate.match,
          sourceTitle: candidate.sourceTitle,
          module: candidate.module || "",
        };
      }
    }

    return {
      text: block,
      sourceIndex: best.score >= 0.58 ? best.sourceIndex : -1,
      match: best.score >= 0.58 ? best.match : 0,
      sourceTitle: best.score >= 0.58 ? best.sourceTitle : undefined,
      module: best.score >= 0.58 ? best.module : undefined,
      isHeading: isLikelyHeading(block),
    };
  });
};
