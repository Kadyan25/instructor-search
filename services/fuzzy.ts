/** Edit distance where swapping two neighbouring letters counts as one mistake. */
function editDistance(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
      }
    }
  }
  return rows[a.length][b.length];
}

/** Real words one typo away from a city or day. They only count when spelled exactly. */
const ORDINARY_WORDS = new Set(["reading", "money", "sunny"]);

/** Short words must match exactly, or "ai" would match half the dictionary. */
const allowedMistakes = (length: number) => (length <= 3 ? 0 : length <= 6 ? 1 : 2);

/** Finds the candidate that best matches any run of words in the text. */
export function findFuzzy(words: string[], candidates: string[]): string | undefined {
  let best: { candidate: string; score: number; length: number } | undefined;
  for (const candidate of candidates) {
    const target = candidate.toLowerCase();
    const size = target.split(" ").length;
    for (let i = 0; i + size <= words.length; i++) {
      const phrase = words.slice(i, i + size).join(" ");
      const score = editDistance(phrase, target);
      const allowed = ORDINARY_WORDS.has(phrase) ? 0 : allowedMistakes(target.length);
      if (score > allowed) continue;
      const better =
        !best || score < best.score || (score === best.score && target.length > best.length);
      if (better) best = { candidate, score, length: target.length };
    }
  }
  return best?.candidate;
}
