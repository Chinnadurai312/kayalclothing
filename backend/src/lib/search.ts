// Typo-tolerant matching for product search.
// "chandheri", "chanderi" and "chandery" all match the same products.

/** Folds common Indian-English spelling variants together. */
export function phonetic(word: string): string {
  return word
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]/g, '')
    .replace(/([bcdgkpt])h/g, '$1') // dh→d, th→t, bh→b, kh→k ...
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/y$/g, 'i')
    .replace(/w/g, 'v')
    .replace(/z/g, 's')
    .replace(/(.)\1+/g, '$1'); // collapse doubled letters
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 0);
}

/** How well one query word matches one product word. 0 = no match. */
function wordScore(q: string, w: string): number {
  if (w === q) return 3;
  if (w.startsWith(q) && q.length >= 2) return 2.5;
  const pq = phonetic(q);
  const pw = phonetic(w);
  if (pq && pw === pq) return 2.5;
  if (pq.length >= 3 && pw.startsWith(pq)) return 2;
  const allowed = pq.length >= 7 ? 2 : pq.length >= 4 ? 1 : 0;
  if (allowed && Math.abs(pq.length - pw.length) <= allowed && levenshtein(pq, pw) <= allowed) return 1.5;
  return 0;
}

/**
 * Scores a product's searchable text against the query. Every query word must
 * match something, otherwise the score is 0.
 */
export function matchScore(query: string, haystack: string, titleText = ''): number {
  const qWords = tokenize(query);
  if (!qWords.length) return 0;
  const words = tokenize(haystack);
  const titleWords = new Set(tokenize(titleText));
  let total = 0;
  for (const q of qWords) {
    let best = 0;
    for (const w of words) {
      const s = wordScore(q, w) * (titleWords.has(w) ? 1.5 : 1);
      if (s > best) best = s;
    }
    if (best === 0) return 0;
    total += best;
  }
  return total;
}
