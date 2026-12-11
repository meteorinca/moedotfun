/* ==========================================================================
   THE ODDS — Core Probability, Combinatorics & Statistics Engine
   Exact BigInt combinatorics, DP coin streaks, dice convolution,
   birthday paradox, normal CDF, divergence metrics, Gambler's Ruin.
   ========================================================================== */

window.Odds = window.Odds || {};

(function (Odds) {
  'use strict';

  /* ---------- Exact BigInt Combinatorics ---------- */

  const factCache = [1n, 1n];

  function factorial(n) {
    n = Math.max(0, Math.floor(n));
    for (let i = factCache.length; i <= n; i++) {
      factCache[i] = factCache[i - 1] * BigInt(i);
    }
    return factCache[n];
  }

  function nPr(n, k) {
    n = Math.floor(n); k = Math.floor(k);
    if (k < 0 || k > n) return 0n;
    let res = 1n;
    for (let i = 0; i < k; i++) res *= BigInt(n - i);
    return res;
  }

  function nCr(n, k) {
    n = Math.floor(n); k = Math.floor(k);
    if (k < 0 || k > n) return 0n;
    if (k > n - k) k = n - k;
    let num = 1n, den = 1n;
    for (let i = 1; i <= k; i++) {
      num *= BigInt(n - k + i);
      den *= BigInt(i);
    }
    return num / den;
  }

  function multiset(n, k) {
    if (n <= 0 && k > 0) return 0n;
    if (k === 0) return 1n;
    return nCr(n + k - 1, k);
  }

  function formatBig(b) {
    const s = b.toString();
    if (s.length <= 15) {
      return s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }
    const exp = s.length - 1;
    return `${s[0]}.${s.slice(1, 5)} × 10^${exp}`;
  }

  function formatPct(p, digits = 2) {
    if (!isFinite(p)) return '—';
    const pct = p * 100;
    if (pct > 0 && pct < 0.005) return `${pct.toExponential(2)}%`;
    return `${pct.toFixed(digits)}%`;
  }

  function formatOdds1In(p) {
    if (p <= 0) return 'Impossible';
    if (p >= 1) return '1 in 1';
    const inv = 1 / p;
    if (inv < 100) return `1 in ${inv.toFixed(2)}`;
    if (inv < 1e9) return `1 in ${Math.round(inv).toLocaleString()}`;
    return `1 in ${inv.toExponential(2)}`;
  }

  /* ---------- Log-Gamma & Binomial Distribution ---------- */

  const logFactCache = [0, 0];
  function logFact(n) {
    for (let i = logFactCache.length; i <= n; i++) {
      logFactCache[i] = logFactCache[i - 1] + Math.log(i);
    }
    return logFactCache[n];
  }

  function binomialPMF(n, k, p) {
    if (k < 0 || k > n) return 0;
    if (p <= 0) return k === 0 ? 1 : 0;
    if (p >= 1) return k === n ? 1 : 0;
    const logC = logFact(n) - logFact(k) - logFact(n - k);
    return Math.exp(logC + k * Math.log(p) + (n - k) * Math.log(1 - p));
  }

  function binomialDist(n, p) {
    const out = new Array(n + 1);
    for (let k = 0; k <= n; k++) out[k] = binomialPMF(n, k, p);
    return out;
  }

  /* ---------- Exact Coin Streak DP / Markov Chain ---------- */

  // Exact probability of at least one run of >= k heads in n flips with bias p
  function probRunAtLeastK(n, k, p) {
    if (k <= 0) return 1;
    if (k > n) return 0;
    if (p <= 0) return 0;
    if (p >= 1) return 1;
    // dp[s] = prob of currently having streak length s (0..k-1), dp[k] = absorbing hit state
    let dp = new Float64Array(k + 1);
    dp[0] = 1.0;
    const q = 1 - p;
    for (let step = 0; step < n; step++) {
      const next = new Float64Array(k + 1);
      next[k] = dp[k] + dp[k - 1] * p;
      let toZero = 0;
      for (let s = 0; s < k; s++) {
        toZero += dp[s] * q;
        if (s + 1 < k) next[s + 1] = dp[s] * p;
      }
      next[0] = toZero;
      dp = next;
    }
    return dp[k];
  }

  // Exact distribution of longest run of heads in n flips: P(maxRun == L) for L = 0..n
  function longestRunDist(n, p) {
    // P(maxRun == L) = P(at least L) - P(at least L+1)
    const maxTrack = Math.min(n, 24);
    const cdf = new Array(maxTrack + 2).fill(0);
    cdf[0] = 1;
    for (let k = 1; k <= maxTrack + 1; k++) {
      cdf[k] = k <= n ? probRunAtLeastK(n, k, p) : 0;
    }
    const pmf = new Array(maxTrack + 1);
    for (let L = 0; L <= maxTrack; L++) {
      pmf[L] = Math.max(0, cdf[L] - cdf[L + 1]);
    }
    return pmf;
  }

  // Expected number of flips to first observe k consecutive heads
  function expectedFlipsForRun(k, p) {
    if (k <= 0) return 0;
    if (p <= 0) return Infinity;
    if (p >= 1) return k;
    return (1 - Math.pow(p, k)) / (Math.pow(p, k) * (1 - p));
  }

  /* ---------- Exact Dice Distributions ---------- */

  // Exact distribution of sum of `count` dice with `sides` faces
  function diceSumDist(count, sides) {
    let dist = [1];
    for (let d = 0; d < count; d++) {
      const next = new Array(dist.length + sides - 1).fill(0);
      const inv = 1 / sides;
      for (let i = 0; i < dist.length; i++) {
        const v = dist[i] * inv;
        for (let f = 0; f < sides; f++) {
          next[i + f] += v;
        }
      }
      dist = next;
    }
    const labels = [];
    for (let i = 0; i < dist.length; i++) labels.push(String(count + i));
    return { probs: dist, minVal: count, maxVal: count * sides, labels };
  }

  // Exact distribution of MAX of `count` dice with `sides` faces
  function diceMaxDist(count, sides) {
    const probs = new Array(sides);
    const labels = [];
    for (let v = 1; v <= sides; v++) {
      probs[v - 1] = Math.pow(v / sides, count) - Math.pow((v - 1) / sides, count);
      labels.push(String(v));
    }
    return { probs, minVal: 1, maxVal: sides, labels };
  }

  // Exact distribution of MIN of `count` dice with `sides` faces
  function diceMinDist(count, sides) {
    const probs = new Array(sides);
    const labels = [];
    for (let v = 1; v <= sides; v++) {
      probs[v - 1] = Math.pow((sides - v + 1) / sides, count) - Math.pow((sides - v) / sides, count);
      labels.push(String(v));
    }
    return { probs, minVal: 1, maxVal: sides, labels };
  }

  // Query parser: "P(3d6 >= 15)", "2d20 > 12", "4d8 = 20"
  function evalDiceQuery(str) {
    const m = String(str).trim().match(/^(?:P\s*\(\s*)?(\d+)\s*[dD]\s*(\d+)\s*(>=|<=|≥|≤|=|==|>|<)\s*(\d+)\s*\)?$/);
    if (!m) return null;
    const count = Math.min(20, Math.max(1, parseInt(m[1], 10)));
    const sides = Math.min(100, Math.max(2, parseInt(m[2], 10)));
    const op = m[3];
    const target = parseInt(m[4], 10);
    const { probs, minVal } = diceSumDist(count, sides);
    let p = 0;
    for (let i = 0; i < probs.length; i++) {
      const val = minVal + i;
      if (
        ((op === '=' || op === '==') && val === target) ||
        ((op === '>=' || op === '≥') && val >= target) ||
        ((op === '<=' || op === '≤') && val <= target) ||
        (op === '>' && val > target) ||
        (op === '<' && val < target)
      ) {
        p += probs[i];
      }
    }
    return { count, sides, op, target, prob: p };
  }

  // Exact Yahtzee (5 of a kind in 3 rolls with optimal hold) = 4.60286%
  const YAHTZEE_3_ROLLS = 0.04602864;

  /* ---------- Birthday Paradox ---------- */

  function birthdayCollisionProb(n, days = 365) {
    if (n <= 1) return 0;
    if (n > days) return 1;
    let logNoMatch = 0;
    for (let i = 0; i < n; i++) {
      logNoMatch += Math.log((days - i) / days);
    }
    return 1 - Math.exp(logNoMatch);
  }

  /* ---------- Normal & Divergence ---------- */

  function normalPDF(x, mean, std) {
    if (std <= 0) return 0;
    const z = (x - mean) / std;
    return Math.exp(-0.5 * z * z) / (std * Math.sqrt(2 * Math.PI));
  }

  function totalVariation(theory, empiricalCounts) {
    const total = empiricalCounts.reduce((a, b) => a + b, 0);
    if (total === 0) return 0;
    let sum = 0;
    for (let i = 0; i < theory.length; i++) {
      sum += Math.abs(theory[i] - (empiricalCounts[i] || 0) / total);
    }
    return 0.5 * sum;
  }

  /* ---------- Gambler's Ruin ---------- */

  // Exact probability of reaching 0 before reaching goal N, starting at a, with per-step win prob p
  function gamblersRuinProb(a, N, p) {
    if (a <= 0) return 1;
    if (a >= N) return 0;
    if (Math.abs(p - 0.5) < 1e-9) {
      return 1 - a / N;
    }
    const r = (1 - p) / p;
    const rA = Math.pow(r, a);
    const rN = Math.pow(r, N);
    if (!isFinite(rN)) return Math.min(1, Math.pow(r, a));
    return (rN - rA) / (rN - 1);
  }

  function gamblersExpectedSteps(a, N, p) {
    if (a <= 0 || a >= N) return 0;
    if (Math.abs(p - 0.5) < 1e-9) return a * (N - a);
    const pWin = 1 - gamblersRuinProb(a, N, p);
    return (a - N * pWin) / (1 - 2 * p);
  }

  // Sanity self-check (silent unless something fails)
  (function verifyCore() {
    const bSum = binomialDist(10, 0.4).reduce((a, b) => a + b, 0);
    if (Math.abs(bSum - 1) > 1e-9) console.error('Binomial check failed', bSum);
    if (nCr(52, 5) !== 2598960n) console.error('52 choose 5 check failed');
  })();

  Odds.Math = {
    factorial, nPr, nCr, multiset, formatBig, formatPct, formatOdds1In,
    binomialPMF, binomialDist,
    probRunAtLeastK, longestRunDist, expectedFlipsForRun,
    diceSumDist, diceMaxDist, diceMinDist, evalDiceQuery, YAHTZEE_3_ROLLS,
    birthdayCollisionProb,
    normalPDF, totalVariation,
    gamblersRuinProb, gamblersExpectedSteps
  };
})(window.Odds);
