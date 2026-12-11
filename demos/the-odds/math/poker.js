/* ==========================================================================
   THE ODDS — Poker 7-Card Evaluator, 13x13 Range Matrix, Outs & Web Worker
   Supports Random, Exact Known, and 13x13 Hand-Range Opponents with Blockers.
   ========================================================================== */

window.Odds = window.Odds || {};

(function (Odds) {
  'use strict';

  const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'];
  const SUITS = ['s', 'h', 'd', 'c'];
  const SUIT_SYM = ['♠', '♥', '♦', '♣'];
  const CAT_NAMES = [
    'High Card',
    'One Pair',
    'Two Pair',
    'Three of a Kind',
    'Straight',
    'Flush',
    'Full House',
    'Four of a Kind',
    'Straight Flush'
  ];

  // Exact 5-card combinatorics reference (sums to 2,598,960)
  const FIVE_CARD_REF = [
    { name: 'Royal Flush',     count: 4,       formula: '4',                           prob: 4 / 2598960 },
    { name: 'Straight Flush',  count: 36,      formula: '9 · 4',                       prob: 36 / 2598960 },
    { name: 'Four of a Kind',  count: 624,     formula: '13 · C(4,4) · 12 · 4',        prob: 624 / 2598960 },
    { name: 'Full House',      count: 3744,    formula: '13 · C(4,3) · 12 · C(4,2)',   prob: 3744 / 2598960 },
    { name: 'Flush',           count: 5108,    formula: '4 · C(13,5) − 40',            prob: 5108 / 2598960 },
    { name: 'Straight',        count: 10200,   formula: '10 · 4⁵ − 40',                prob: 10200 / 2598960 },
    { name: 'Three of a Kind', count: 54912,   formula: '13 · C(4,3) · C(12,2) · 4²',  prob: 54912 / 2598960 },
    { name: 'Two Pair',        count: 123552,  formula: 'C(13,2) · C(4,2)² · 11 · 4',  prob: 123552 / 2598960 },
    { name: 'One Pair',        count: 1098240, formula: '13 · C(4,2) · C(12,3) · 4³',  prob: 1098240 / 2598960 },
    { name: 'High Card',       count: 1302540, formula: '(C(13,5) − 10)(4⁵ − 4)',      prob: 1302540 / 2598960 }
  ];

  // Card ID: 0..51 where rank = id % 13 (0=2 .. 12=A), suit = (id / 13) | 0 (0=s,1=h,2=d,3=c)
  function cardToObj(id) {
    if (id == null || Number.isNaN(id)) return null;
    return { id, rank: id % 13, suit: (id / 13) | 0 };
  }

  function cardToStr(id) {
    return RANKS[id % 13] + SUIT_SYM[(id / 13) | 0];
  }

  function parseCards(str) {
    const cleaned = String(str).replace(/[^2-9tjqkaTJQKAshdcSHDC♠♥♦♣]/g, '');
    const out = [];
    const seen = new Set();
    for (let i = 0; i + 1 < cleaned.length; i += 2) {
      let rCh = cleaned[i].toUpperCase();
      let sCh = cleaned[i + 1].toLowerCase();
      if (sCh === '♠') sCh = 's';
      if (sCh === '♥') sCh = 'h';
      if (sCh === '♦') sCh = 'd';
      if (sCh === '♣') sCh = 'c';
      const r = RANKS.indexOf(rCh);
      const s = SUITS.indexOf(sCh);
      if (r >= 0 && s >= 0) {
        const id = s * 13 + r;
        if (!seen.has(id)) {
          seen.add(id);
          out.push(id);
        }
      }
    }
    return out;
  }

  /* ---------- Fast Bitmask 5/6/7-Card Hand Evaluator ---------- */
  // Returns integer score: (category << 20) | kickers (strictly comparable)
  // Also serialized cleanly into the Web Worker!

  const EVALUATOR_SOURCE = `
    const STRAIGHT_LUT = new Int8Array(8192);
    (function buildStraightLut() {
      STRAIGHT_LUT.fill(-1);
      // Wheel A-2-3-4-5 -> bit 12 + bits 0,1,2,3 = 0x100F -> high card 3 (five)
      for (let mask = 0; mask < 8192; mask++) {
        let best = -1;
        for (let hi = 12; hi >= 4; hi--) {
          const pat = 0x1F << (hi - 4);
          if ((mask & pat) === pat) { best = hi; break; }
        }
        if (best === -1 && (mask & 0x100F) === 0x100F) best = 3;
        STRAIGHT_LUT[mask] = best;
      }
    })();

    const TOP5_LUT = new Int32Array(8192);
    (function buildTop5Lut() {
      for (let mask = 0; mask < 8192; mask++) {
        let score = 0, cnt = 0;
        for (let r = 12; r >= 0 && cnt < 5; r--) {
          if (mask & (1 << r)) { score = (score << 4) | r; cnt++; }
        }
        TOP5_LUT[mask] = score;
      }
    })();

    function evalCards(cards, len) {
      let s0 = 0, s1 = 0, s2 = 0, s3 = 0;
      let c0 = 0, c1 = 0, c2 = 0, c3 = 0;
      let rCounts0 = 0, rCounts1 = 0; // packed 3-bit counts for ranks 0..12
      const rc = new Uint8Array(13);
      let allMask = 0;

      for (let i = 0; i < len; i++) {
        const c = cards[i];
        const r = c % 13;
        const s = (c / 13) | 0;
        const bit = 1 << r;
        allMask |= bit;
        rc[r]++;
        if (s === 0) { s0 |= bit; c0++; }
        else if (s === 1) { s1 |= bit; c1++; }
        else if (s === 2) { s2 |= bit; c2++; }
        else { s3 |= bit; c3++; }
      }

      // Check flush & straight flush
      let flushMask = 0;
      if (c0 >= 5) flushMask = s0;
      else if (c1 >= 5) flushMask = s1;
      else if (c2 >= 5) flushMask = s2;
      else if (c3 >= 5) flushMask = s3;

      if (flushMask) {
        const sf = STRAIGHT_LUT[flushMask];
        if (sf >= 0) return (8 << 20) | sf;
      }

      let quad = -1, trips1 = -1, trips2 = -1, pair1 = -1, pair2 = -1;
      for (let r = 12; r >= 0; r--) {
        const cnt = rc[r];
        if (cnt === 4) quad = r;
        else if (cnt === 3) { if (trips1 < 0) trips1 = r; else if (trips2 < 0) trips2 = r; }
        else if (cnt === 2) { if (pair1 < 0) pair1 = r; else if (pair2 < 0) pair2 = r; }
      }

      if (quad >= 0) {
        let kick = 0;
        for (let r = 12; r >= 0; r--) if (r !== quad && rc[r] > 0) { kick = r; break; }
        return (7 << 20) | (quad << 4) | kick;
      }

      if (trips1 >= 0 && (trips2 >= 0 || pair1 >= 0)) {
        const p = trips2 >= 0 ? Math.max(trips2, pair1) : pair1;
        return (6 << 20) | (trips1 << 4) | p;
      }

      if (flushMask) {
        return (5 << 20) | TOP5_LUT[flushMask];
      }

      const st = STRAIGHT_LUT[allMask];
      if (st >= 0) return (4 << 20) | st;

      if (trips1 >= 0) {
        let k1 = 0, k2 = 0;
        for (let r = 12; r >= 0; r--) {
          if (r !== trips1 && rc[r] > 0) {
            if (!k1 && k1 !== r) { k1 = r; }
            else { k2 = r; break; }
          }
        }
        // cleaner loop for exact top 2 kickers
        let found = 0; k1 = 0; k2 = 0;
        for (let r = 12; r >= 0; r--) {
          if (r !== trips1 && rc[r] > 0) {
            if (found === 0) { k1 = r; found = 1; }
            else { k2 = r; break; }
          }
        }
        return (3 << 20) | (trips1 << 8) | (k1 << 4) | k2;
      }

      if (pair1 >= 0 && pair2 >= 0) {
        let k = 0;
        for (let r = 12; r >= 0; r--) if (r !== pair1 && r !== pair2 && rc[r] > 0) { k = r; break; }
        return (2 << 20) | (pair1 << 8) | (pair2 << 4) | k;
      }

      if (pair1 >= 0) {
        let score = pair1 << 12;
        let shift = 8;
        for (let r = 12; r >= 0 && shift >= 0; r--) {
          if (r !== pair1 && rc[r] > 0) {
            score |= (r << shift);
            shift -= 4;
          }
        }
        return (1 << 20) | score;
      }

      return TOP5_LUT[allMask];
    }
  `;

  // Compile local evaluator function
  const evalCards = (new Function(EVALUATOR_SOURCE + '\nreturn evalCards;'))();

  /* ---------- 13x13 Hand Range Matrix & Blocker Combinatorics ---------- */

  // Matrix index: row r1 (0=A .. 12=2), col r2 (0=A .. 12=2)
  // r1 === r2 -> pocket pair (6 combos)
  // r1 < r2   -> suited (4 combos)
  // r1 > r2   -> offsuit (12 combos)
  function cellLabel(row, col) {
    const rA = RANKS[12 - row];
    const rB = RANKS[12 - col];
    if (row === col) return rA + rB;
    if (row < col) return rA + rB + 's';
    return rB + rA + 'o';
  }

  // Approximate Chen-style strength ordering of all 169 starting hands for "Top X%" slider
  const HAND_STRENGTH_ORDER = (function buildOrder() {
    const list = [];
    for (let row = 0; row < 13; row++) {
      for (let col = 0; col < 13; col++) {
        const hi = 12 - Math.min(row, col); // 12=A..0=2
        const lo = 12 - Math.max(row, col);
        const isPair = row === col;
        const isSuited = row < col;
        const gap = hi - lo;
        let score = 0;
        if (isPair) {
          score = 18 + hi * 2.15 + (hi >= 9 ? 4 : 0);
        } else {
          score = hi * 1.45 + lo * 0.72 + (isSuited ? 3.4 : 0) - Math.min(gap, 5) * 0.65;
          if (hi === 12 && lo >= 9) score += 3.5; // AK, AQ, AJ
          if (gap === 1 && lo >= 4 && isSuited) score += 1.6; // suited connectors
        }
        const combos = isPair ? 6 : (isSuited ? 4 : 12);
        list.push({ key: cellLabel(row, col), row, col, score, combos });
      }
    }
    list.sort((a, b) => b.score - a.score);
    return list;
  })();

  function getTopPctRange(pct) {
    const targetCombos = (pct / 100) * 1326;
    const set = new Set();
    let acc = 0;
    for (const h of HAND_STRENGTH_ORDER) {
      if (acc >= targetCombos && set.size > 0) break;
      set.add(h.key);
      acc += h.combos;
    }
    return set;
  }

  const RANGE_PRESETS = {
    'Top 10%':       () => getTopPctRange(10),
    'Tight UTG':     () => getTopPctRange(14),
    'Button Open':   () => getTopPctRange(42),
    'Pairs & Bway':  () => {
      const s = new Set();
      for (let r = 0; r < 13; r++) s.add(cellLabel(r, r));
      for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) s.add(cellLabel(r, c));
      return s;
    },
    'Suited Conn':   () => {
      const s = new Set();
      for (let r = 0; r < 12; r++) {
        s.add(cellLabel(r, r + 1));
        if (r + 2 < 12) s.add(cellLabel(r, r + 2));
      }
      return s;
    }
  };

  // Expand a Set of matrix keys into exact [c1, c2] pairs, filtering out dead/blocker cards
  function expandRangeCombos(rangeSet, deadSet) {
    const combos = [];
    let unblockedTotal = 0;
    for (let row = 0; row < 13; row++) {
      for (let col = 0; col < 13; col++) {
        const key = cellLabel(row, col);
        if (!rangeSet.has(key)) continue;
        const rHi = 12 - Math.min(row, col);
        const rLo = 12 - Math.max(row, col);
        if (row === col) {
          unblockedTotal += 6;
          for (let s1 = 0; s1 < 4; s1++) {
            for (let s2 = s1 + 1; s2 < 4; s2++) {
              const c1 = s1 * 13 + rHi, c2 = s2 * 13 + rHi;
              if (!deadSet.has(c1) && !deadSet.has(c2)) combos.push([c1, c2]);
            }
          }
        } else if (row < col) {
          unblockedTotal += 4;
          for (let s = 0; s < 4; s++) {
            const c1 = s * 13 + rHi, c2 = s * 13 + rLo;
            if (!deadSet.has(c1) && !deadSet.has(c2)) combos.push([c1, c2]);
          }
        } else {
          unblockedTotal += 12;
          for (let s1 = 0; s1 < 4; s1++) {
            for (let s2 = 0; s2 < 4; s2++) {
              if (s1 === s2) continue;
              const c1 = s1 * 13 + rHi, c2 = s2 * 13 + rLo;
              if (!deadSet.has(c1) && !deadSet.has(c2)) combos.push([c1, c2]);
            }
          }
        }
      }
    }
    return { combos, unblockedTotal, blockedCount: unblockedTotal - combos.length };
  }

  /* ---------- Exact Outs Inspector (Flop / Turn) ---------- */

  function computeOuts(heroCards, boardCards) {
    if (heroCards.length !== 2 || (boardCards.length !== 3 && boardCards.length !== 4)) {
      return { currentCat: -1, outs: [], byCat: {}, nextCardProb: 0, riverProb: 0, rule24: 0 };
    }
    const dead = new Set([...heroCards, ...boardCards]);
    const currentScore = evalCards([...heroCards, ...boardCards], heroCards.length + boardCards.length);
    const currentCat = currentScore >> 20;

    const outs = [];
    const byCat = {};
    const buf = [...heroCards, ...boardCards, 0];
    const len = buf.length;

    for (let c = 0; c < 52; c++) {
      if (dead.has(c)) continue;
      buf[len - 1] = c;
      const sc = evalCards(buf, len);
      const cat = sc >> 20;
      if (cat > currentCat) {
        outs.push({ card: c, newCat: cat });
        byCat[cat] = (byCat[cat] || 0) + 1;
      }
    }

    const unseen = 52 - dead.size;
    const nOuts = outs.length;
    const nextCardProb = nOuts / unseen;
    const riverProb = boardCards.length === 3
      ? 1 - ((unseen - nOuts) / unseen) * ((unseen - 1 - nOuts) / (unseen - 1))
      : nextCardProb;
    const rule24 = Math.min(1, (boardCards.length === 3 ? nOuts * 4 : nOuts * 2) / 100);

    return { currentCat, outs, byCat, nextCardProb, riverProb, rule24 };
  }

  /* ---------- Blob Web Worker for Equity (Exact + Progressive Monte Carlo) ---------- */

  const WORKER_SCRIPT = `
    ${EVALUATOR_SOURCE}

    self.onmessage = function(e) {
      const { jobId, hero, board, numOpponents, oppMode, knownOpp, rangeCombos, maxTrials } = e.data;
      const dead = new Uint8Array(52);
      for (const c of hero) dead[c] = 1;
      for (const c of board) dead[c] = 1;
      if (oppMode === 'known' && knownOpp && knownOpp.length === 2) {
        dead[knownOpp[0]] = 1; dead[knownOpp[1]] = 1;
      }
      const deck = [];
      for (let c = 0; c < 52; c++) if (!dead[c]) deck.push(c);

      const boardNeed = 5 - board.length;
      const heroBuf = new Int32Array(7);
      const oppBuf  = new Int32Array(7);
      heroBuf[0] = hero[0]; heroBuf[1] = hero[1];
      for (let i = 0; i < board.length; i++) { heroBuf[2 + i] = board[i]; oppBuf[2 + i] = board[i]; }

      let wins = 0, ties = 0, losses = 0, trials = 0;
      const heroCats = new Int32Array(9);

      // Exact enumeration when Heads-Up + Known (or Flop/Turn/River small state space)
      if (numOpponents === 1 && oppMode === 'known' && knownOpp && knownOpp.length === 2 && boardNeed <= 2) {
        oppBuf[0] = knownOpp[0]; oppBuf[1] = knownOpp[1];
        if (boardNeed === 0) {
          const hs = evalCards(heroBuf, 7);
          const os = evalCards(oppBuf, 7);
          heroCats[hs >> 20]++;
          if (hs > os) wins = 1; else if (hs === os) ties = 1; else losses = 1;
          trials = 1;
        } else if (boardNeed === 1) {
          for (let i = 0; i < deck.length; i++) {
            heroBuf[6] = oppBuf[6] = deck[i];
            const hs = evalCards(heroBuf, 7), os = evalCards(oppBuf, 7);
            heroCats[hs >> 20]++;
            if (hs > os) wins++; else if (hs === os) ties++; else losses++;
            trials++;
          }
        } else {
          for (let i = 0; i < deck.length; i++) {
            heroBuf[5] = oppBuf[5] = deck[i];
            for (let j = i + 1; j < deck.length; j++) {
              heroBuf[6] = oppBuf[6] = deck[j];
              const hs = evalCards(heroBuf, 7), os = evalCards(oppBuf, 7);
              heroCats[hs >> 20]++;
              if (hs > os) wins++; else if (hs === os) ties++; else losses++;
              trials++;
            }
          }
        }
        self.postMessage({ jobId, exact: true, done: true, wins, ties, losses, trials, heroCats: Array.from(heroCats) });
        return;
      }

      // Exact enumeration for Heads-Up vs Random or Range on River (boardNeed === 0)
      if (numOpponents === 1 && boardNeed === 0 && (oppMode === 'random' || oppMode === 'range')) {
        const hs = evalCards(heroBuf, 7);
        if (oppMode === 'range' && rangeCombos && rangeCombos.length > 0) {
          for (let i = 0; i < rangeCombos.length; i++) {
            oppBuf[0] = rangeCombos[i][0]; oppBuf[1] = rangeCombos[i][1];
            const os = evalCards(oppBuf, 7);
            heroCats[hs >> 20]++;
            if (hs > os) wins++; else if (hs === os) ties++; else losses++;
            trials++;
          }
        } else {
          for (let i = 0; i < deck.length; i++) {
            oppBuf[0] = deck[i];
            for (let j = i + 1; j < deck.length; j++) {
              oppBuf[1] = deck[j];
              const os = evalCards(oppBuf, 7);
              heroCats[hs >> 20]++;
              if (hs > os) wins++; else if (hs === os) ties++; else losses++;
              trials++;
            }
          }
        }
        self.postMessage({ jobId, exact: true, done: true, wins, ties, losses, trials, heroCats: Array.from(heroCats) });
        return;
      }

      // Fast Progressive Monte Carlo batches
      const totalTarget = maxTrials || 16000;
      const batchSize = 2000;
      const deckLen = deck.length;
      const workDeck = deck.slice();
      const useRange = (oppMode === 'range' && rangeCombos && rangeCombos.length > 0);
      const useKnown = (oppMode === 'known' && knownOpp && knownOpp.length === 2);

      // Fast xorshift32 PRNG
      let seed = (Date.now() ^ (jobId * 2654435761)) >>> 0 || 123456789;
      function randInt(n) {
        seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
        return ((seed >>> 0) % n);
      }

      for (let b = 0; b < totalTarget; b += batchSize) {
        const end = Math.min(totalTarget, b + batchSize);
        for (let t = b; t < end; t++) {
          let v1 = -1, v2 = -1;
          if (useRange) {
            const pick = rangeCombos[randInt(rangeCombos.length)];
            v1 = pick[0]; v2 = pick[1];
          } else if (useKnown) {
            v1 = knownOpp[0]; v2 = knownOpp[1];
          }

          // Partial Fisher-Yates for needed cards
          const extraOpps = numOpponents - (useRange || useKnown ? 1 : 0);
          const needDraw = boardNeed + extraOpps * 2;
          let drawn = 0;
          let ptr = 0;
          const drawnCards = [];
          while (drawn < needDraw && ptr < deckLen) {
            const j = ptr + randInt(deckLen - ptr);
            const tmp = workDeck[ptr]; workDeck[ptr] = workDeck[j]; workDeck[j] = tmp;
            const c = workDeck[ptr++];
            if (useRange && (c === v1 || c === v2)) continue;
            drawnCards.push(c);
            drawn++;
          }

          // Fill board
          for (let i = 0; i < boardNeed; i++) {
            const bc = drawnCards[i];
            heroBuf[2 + board.length + i] = bc;
            oppBuf[2 + board.length + i] = bc;
          }

          const hs = evalCards(heroBuf, 7);
          heroCats[hs >> 20]++;

          let bestOpp = -1;
          if (useRange || useKnown) {
            oppBuf[0] = v1; oppBuf[1] = v2;
            const os = evalCards(oppBuf, 7);
            if (os > bestOpp) bestOpp = os;
          }
          let idx = boardNeed;
          for (let o = 0; o < extraOpps; o++) {
            oppBuf[0] = drawnCards[idx++];
            oppBuf[1] = drawnCards[idx++];
            const os = evalCards(oppBuf, 7);
            if (os > bestOpp) bestOpp = os;
          }

          if (hs > bestOpp) wins++;
          else if (hs === bestOpp) ties++;
          else losses++;
          trials++;
        }

        self.postMessage({
          jobId, exact: false, done: end >= totalTarget,
          wins, ties, losses, trials, heroCats: Array.from(heroCats)
        });
      }
    };
  `;

  let worker = null;
  let currentJob = 0;
  let activeCallback = null;

  function ensureWorker() {
    if (worker) return worker;
    try {
      const blob = new Blob([WORKER_SCRIPT], { type: 'application/javascript' });
      worker = new Worker(URL.createObjectURL(blob));
      worker.onmessage = (e) => {
        if (e.data.jobId === currentJob && activeCallback) {
          activeCallback(e.data);
        }
      };
      return worker;
    } catch (err) {
      return null;
    }
  }

  function runEquity(params, onProgress) {
    currentJob++;
    const jobId = currentJob;
    activeCallback = onProgress;
    const w = ensureWorker();
    if (w) {
      w.postMessage(Object.assign({ jobId }, params));
      return;
    }
    // Inline fallback if Worker creation is restricted
    const { hero, board, numOpponents, oppMode, knownOpp, rangeCombos } = params;
    const dead = new Set([...hero, ...board]);
    if (oppMode === 'known' && knownOpp && knownOpp.length === 2) {
      dead.add(knownOpp[0]); dead.add(knownOpp[1]);
    }
    const deck = [];
    for (let c = 0; c < 52; c++) if (!dead.has(c)) deck.push(c);
    const boardNeed = 5 - board.length;
    const heroBuf = [hero[0], hero[1], ...board, 0, 0, 0, 0, 0].slice(0, 7);
    const oppBuf = [0, 0, ...board, 0, 0, 0, 0, 0].slice(0, 7);
    let wins = 0, ties = 0, losses = 0, trials = 0;
    const heroCats = new Array(9).fill(0);
    const useRange = oppMode === 'range' && rangeCombos && rangeCombos.length > 0;
    const useKnown = oppMode === 'known' && knownOpp && knownOpp.length === 2;

    for (let t = 0; t < 4000; t++) {
      const work = deck.slice();
      for (let i = 0; i < Math.min(work.length, 24); i++) {
        const j = i + Math.floor(Math.random() * (work.length - i));
        const tmp = work[i]; work[i] = work[j]; work[j] = tmp;
      }
      let v1 = -1, v2 = -1;
      if (useRange) { const p = rangeCombos[Math.floor(Math.random() * rangeCombos.length)]; v1 = p[0]; v2 = p[1]; }
      else if (useKnown) { v1 = knownOpp[0]; v2 = knownOpp[1]; }
      const filtered = useRange ? work.filter(c => c !== v1 && c !== v2) : work;
      for (let i = 0; i < boardNeed; i++) heroBuf[2 + board.length + i] = oppBuf[2 + board.length + i] = filtered[i];
      const hs = evalCards(heroBuf, 7);
      heroCats[hs >> 20]++;
      let bestOpp = -1;
      if (useRange || useKnown) { oppBuf[0] = v1; oppBuf[1] = v2; bestOpp = Math.max(bestOpp, evalCards(oppBuf, 7)); }
      const extra = numOpponents - (useRange || useKnown ? 1 : 0);
      let idx = boardNeed;
      for (let o = 0; o < extra; o++) {
        oppBuf[0] = filtered[idx++]; oppBuf[1] = filtered[idx++];
        bestOpp = Math.max(bestOpp, evalCards(oppBuf, 7));
      }
      if (hs > bestOpp) wins++; else if (hs === bestOpp) ties++; else losses++;
      trials++;
    }
    onProgress({ jobId, exact: false, done: true, wins, ties, losses, trials, heroCats });
  }

  Odds.Poker = {
    RANKS, SUITS, SUIT_SYM, CAT_NAMES, FIVE_CARD_REF,
    cardToObj, cardToStr, parseCards, evalCards,
    cellLabel, HAND_STRENGTH_ORDER, getTopPctRange, RANGE_PRESETS,
    expandRangeCombos, computeOuts, runEquity
  };
})(window.Odds);
