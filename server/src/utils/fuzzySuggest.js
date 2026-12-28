/**
 * Pencocokan typo ringan (Fuzzy Search Suggestion — "Mungkin maksud Anda...")
 * Menggunakan Damerau-Levenshtein distance + pencocokan token kata (zero dependency).
 */

function normalizeText(str = '') {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Damerau-Levenshtein distance (menangani huruf hilang, berlebih, salah ketik, atau tertukar).
 */
export function damerauLevenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1][j] + 1,      // deletion
        dp[i][j - 1] + 1,      // insertion
        dp[i - 1][j - 1] + cost // substitution
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + 1); // transposition
      }
      dp[i][j] = val;
    }
  }
  return dp[m][n];
}

function tokenSimilarity(qToken, cToken) {
  if (!qToken || !cToken) return 0;
  if (qToken === cToken) return 1;

  // Prefix / substring ringan untuk kata minimal 3 huruf
  if (qToken.length >= 3 && cToken.startsWith(qToken)) {
    return 0.92;
  }
  if (qToken.length >= 4 && cToken.includes(qToken)) {
    return 0.88;
  }

  const maxLen = Math.max(qToken.length, cToken.length);
  const minLen = Math.min(qToken.length, cToken.length);
  if (maxLen - minLen > 4) return 0;

  const dist = damerauLevenshtein(qToken, cToken);
  // Untuk kata pendek (<= 4 huruf), maksimal beda 1 karakter
  if (qToken.length <= 4 && dist > 1) return 0;
  // Untuk kata sedang (5-7 huruf), maksimal beda 2 karakter
  if (qToken.length <= 7 && dist > 2) return 0;
  // Untuk kata panjang (>= 8 huruf), maksimal beda 3 karakter
  if (dist > 3) return 0;

  let sim = 1 - dist / maxLen;
  // Bonus kecil jika huruf awal sama (pola typo manusia yang sangat umum)
  if (qToken[0] === cToken[0]) sim = Math.min(0.99, sim + 0.04);
  return sim;
}

/**
 * Mencari saran terbaik untuk kata kunci yang salah ketik.
 * @param {string} rawQuery Kata kunci yang diketik user
 * @param {Array<{ label: string, query?: string, sub?: string, keywords?: string[] }>} candidates
 * @param {number} maxResults
 * @returns {Array<{ label: string, query: string, sub?: string }>}
 */
export function findFuzzySuggestions(rawQuery, candidates = [], maxResults = 4) {
  const normQuery = normalizeText(rawQuery);
  if (normQuery.length < 3) return [];

  const qTokens = normQuery.split(' ').filter((t) => t.length >= 2);
  if (qTokens.length === 0) return [];

  const scored = [];
  const seen = new Set();

  for (const cand of candidates) {
    const label = String(cand?.label || '').trim();
    const queryVal = String(cand?.query || label).trim();
    if (!label || !queryVal) continue;

    const dedupeKey = queryVal.toLowerCase();
    if (seen.has(dedupeKey)) continue;

    const corpusParts = [label, ...(Array.isArray(cand.keywords) ? cand.keywords : [])];
    const cTokens = Array.from(
      new Set(
        corpusParts
          .map((p) => normalizeText(p))
          .join(' ')
          .split(' ')
          .filter((t) => t.length >= 2)
      )
    );
    if (cTokens.length === 0) continue;

    // Rata-rata kecocokan terbaik dari setiap kata yang diketik user
    let totalScore = 0;
    let minTokenScore = 1;
    for (const qt of qTokens) {
      let best = 0;
      for (const ct of cTokens) {
        const s = tokenSimilarity(qt, ct);
        if (s > best) best = s;
        if (best >= 0.99) break;
      }
      totalScore += best;
      if (best < minTokenScore) minTokenScore = best;
    }

    let avgScore = totalScore / qTokens.length;

    // Cek juga kecocokan langsung terhadap frasa utuh (tanpa spasi) untuk kasus salah spasi
    const flatQ = normQuery.replace(/\s+/g, '');
    const flatL = normalizeText(label).replace(/\s+/g, '');
    if (flatQ.length >= 4 && Math.abs(flatQ.length - flatL.length) <= 3) {
      const flatDist = damerauLevenshtein(flatQ, flatL);
      const flatSim = 1 - flatDist / Math.max(flatQ.length, flatL.length);
      if (flatSim > avgScore) avgScore = flatSim;
    }

    // Ambang ketelitian: hindari saran ngawur
    if (avgScore >= 0.64 && (qTokens.length === 1 || minTokenScore >= 0.45)) {
      seen.add(dedupeKey);
      scored.push({
        label,
        query: queryVal,
        sub: cand.sub || '',
        score: avgScore,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.label.length - b.label.length);
  return scored.slice(0, maxResults).map(({ label, query, sub }) => ({ label, query, sub }));
}
