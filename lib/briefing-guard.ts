/**
 * Enforces the publishing agent's "no fabricated indexing, metrics, fees or guarantees" policy
 * on model output. The prompt asks the model not to make these claims; this module makes sure
 * none reach the user even if the model ignores the prompt or the manuscript text tries to
 * override it.
 */

type ForbiddenClaim = { label: string; pattern: RegExp };

export const forbiddenBriefingClaims: ForbiddenClaim[] = [
  { label: "quartile ranking", pattern: /\bQ[1-4]\b|\b(?:first|second|third|fourth|top|bottom)[- ]quartile\b|\bquartile\s*[1-4]\b/i },
  { label: "journal metric", pattern: /\bimpact[- ]factor\b|\bJIF\b|\bcite[- ]?score\b|\bSJR\b|\bSNIP\b|\bh[- ]?(?:5[- ])?index\b/i },
  { label: "Scopus indexing assertion", pattern: /\bScopus[- ](?:indexed|listed|covered)\b|\b(?:indexed|listed|covered)\s+(?:in|by|on)\s+Scopus\b|\bScopus[- ](?:ready|approved|accredited|certified)\b/i },
  { label: "guarantee", pattern: /\bguarantee(?:d|s|ing)?\b/i },
  { label: "acceptance rate", pattern: /\baccept(?:ance)?\s+(?:rate|ratio)\b|\d+(?:\.\d+)?\s*%[^.\n]{0,40}\baccept|\baccept[^.\n]{0,40}\d+(?:\.\d+)?\s*%/i },
  {
    label: "fee amount",
    pattern: /(?:[$€£₦¥]|\bUS\$|\b(?:USD|EUR|GBP|NGN|INR)\s?)\s?\d|\b\d[\d,.]*\s?(?:USD|EUR|GBP|NGN|INR|naira|dollars?|euros?|pounds?)\b/i,
  },
];

export type BriefingScreenResult = {
  /** The briefing with offending sentences removed, or null when it should not be shown at all. */
  text: string | null;
  /** Labels of the claim types that were found. */
  violations: string[];
  removedSentences: number;
};

/** Above this share of removed sentences the remainder is too fragmentary to trust; drop it. */
const MAX_REMOVED_SHARE = 0.25;
const MIN_REMAINING_CHARS = 200;

function splitSentences(line: string) {
  return line.split(/(?<=[.!?])\s+/).filter((sentence) => sentence.trim());
}

export function screenAiBriefing(raw: string | null | undefined): BriefingScreenResult {
  const text = raw?.trim();
  if (!text) return { text: null, violations: [], removedSentences: 0 };

  const violations = new Set<string>();
  let total = 0;
  let removed = 0;
  const keptLines = text.split("\n").map((line) => {
    const sentences = splitSentences(line);
    total += sentences.length;
    const kept = sentences.filter((sentence) => {
      const hits = forbiddenBriefingClaims.filter((claim) => claim.pattern.test(sentence));
      hits.forEach((hit) => violations.add(hit.label));
      if (hits.length) removed += 1;
      return hits.length === 0;
    });
    // A line that only held forbidden claims disappears; blank spacing lines are preserved.
    return sentences.length && !kept.length ? null : kept.join(" ");
  });

  if (!removed) return { text, violations: [], removedSentences: 0 };

  const cleaned = keptLines.filter((line): line is string => line !== null).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  const dropAll = removed / Math.max(total, 1) > MAX_REMOVED_SHARE || cleaned.length < MIN_REMAINING_CHARS;
  return { text: dropAll ? null : cleaned, violations: [...violations], removedSentences: removed };
}
