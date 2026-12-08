(function (root) {
  "use strict";

  const namespace = (root.SamadLauncher = root.SamadLauncher || {});

  const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
  const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

  function toAsciiDigits(input) {
    return input
      .replace(/[۰-۹]/g, (ch) => String(PERSIAN_DIGITS.indexOf(ch)))
      .replace(/[٠-٩]/g, (ch) => String(ARABIC_DIGITS.indexOf(ch)));
  }

  /**
   * Normalizes Persian/Arabic text for deterministic matching against DOM labels.
   */
  function normalize(rawText) {
    if (typeof rawText !== "string") {
      return "";
    }

    return toAsciiDigits(rawText)
      .replace(/\u064A|\u0649/g, "\u06CC")
      .replace(/\u0643/g, "\u06A9")
      .replace(/[\u064B-\u065F\u0670]/g, "")
      .replace(/[\u200C\u00A0]/g, " ")
      .replace(/\s*([()،,])\s*/g, "$1")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function matches(candidateText, targetText, matchMode = "exact") {
    const normalizedCandidate = normalize(candidateText);
    const normalizedTarget = normalize(targetText);

    if (!normalizedCandidate || !normalizedTarget) {
      return false;
    }

    if (matchMode === "contains") {
      return normalizedCandidate.includes(normalizedTarget);
    }

    return normalizedCandidate === normalizedTarget;
  }

  namespace.TextNormalizer = Object.freeze({
    normalize,
    matches
  });
})(globalThis);