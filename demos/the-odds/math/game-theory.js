/* ==========================================================================
   THE ODDS — Prisoner's Dilemma & Evolutionary Replicator Dynamics Engine
   9 strategies (including Custom 4-state), noisy head-to-head, Axelrod
   round-robin tournament, and generational population evolution.
   ========================================================================== */

window.Odds = window.Odds || {};

(function (Odds) {
  'use strict';

  const STRATEGIES = [
    {
      id: 'tft',
      name: 'Tit for Tat',
      short: 'TFT',
      colorHex: '#B08A3E',
      rgb: [0.69, 0.54, 0.24],
      desc: 'Starts with Cooperate, then mirrors the opponent’s previous move.',
      decide(myHist, oppHist) {
        return oppHist.length === 0 ? 'C' : oppHist[oppHist.length - 1];
      }
    },
    {
      id: 'tf2t',
      name: 'Tit for Two Tats',
      short: 'TF2T',
      colorHex: '#5B8C68',
      rgb: [0.36, 0.55, 0.41],
      desc: 'Forgiving: only retaliates if the opponent defects twice in a row.',
      decide(myHist, oppHist) {
        const n = oppHist.length;
        if (n < 2) return 'C';
        return (oppHist[n - 1] === 'D' && oppHist[n - 2] === 'D') ? 'D' : 'C';
      }
    },
    {
      id: 'allc',
      name: 'Always Cooperate',
      short: 'All-C',
      colorHex: '#D8CFAF',
      rgb: [0.85, 0.81, 0.69],
      desc: 'Unconditionally trusts every opponent, every round.',
      decide() { return 'C'; }
    },
    {
      id: 'alld',
      name: 'Always Defect',
      short: 'All-D',
      colorHex: '#8C2B23',
      rgb: [0.55, 0.17, 0.14],
      desc: 'Pure short-term greed: always betrays regardless of history.',
      decide() { return 'D'; }
    },
    {
      id: 'grim',
      name: 'Grim Trigger',
      short: 'Grim',
      colorHex: '#3B342B',
      rgb: [0.23, 0.20, 0.17],
      desc: 'Cooperates until betrayed even once, then defects forever.',
      decide(myHist, oppHist) {
        return oppHist.includes('D') ? 'D' : 'C';
      }
    },
    {
      id: 'pavlov',
      name: 'Pavlov (Win-Stay)',
      short: 'Pavlov',
      colorHex: '#3F6B82',
      rgb: [0.25, 0.42, 0.51],
      desc: 'Repeats its last move if both matched (CC or DD); switches otherwise.',
      decide(myHist, oppHist) {
        const n = myHist.length;
        if (n === 0) return 'C';
        return myHist[n - 1] === oppHist[n - 1] ? 'C' : 'D';
      }
    },
    {
      id: 'detective',
      name: 'Detective',
      short: 'Probe',
      colorHex: '#8A5A32',
      rgb: [0.54, 0.35, 0.20],
      desc: 'Probes with C, D, C, C. If opponent never retaliated, exploits forever; else plays TFT.',
      decide(myHist, oppHist) {
        const seq = ['C', 'D', 'C', 'C'];
        const n = oppHist.length;
        if (n < 4) return seq[n];
        const retaliated = oppHist.slice(0, 4).includes('D');
        return retaliated ? oppHist[n - 1] : 'D';
      }
    },
    {
      id: 'random',
      name: 'Random (50/50)',
      short: 'Rand',
      colorHex: '#7A6F63',
      rgb: [0.48, 0.44, 0.39],
      desc: 'Flips a fair coin each round.',
      decide() { return Math.random() < 0.5 ? 'C' : 'D'; }
    },
    {
      id: 'custom',
      name: 'Custom Rule',
      short: 'Custom',
      colorHex: '#A84E68',
      rgb: [0.66, 0.31, 0.41],
      desc: 'Your own 4-state response table (opening move + CC / CD / DC / DD).',
      decide(myHist, oppHist, cfg) {
        if (myHist.length === 0) return cfg.open || 'C';
        const key = myHist[myHist.length - 1] + oppHist[oppHist.length - 1];
        return cfg[key] || 'C';
      }
    }
  ];

  const STRAT_MAP = {};
  for (const s of STRATEGIES) STRAT_MAP[s.id] = s;

  function scorePair(mA, mB, payoff) {
    if (mA === 'C' && mB === 'C') return [payoff.R, payoff.R];
    if (mA === 'D' && mB === 'C') return [payoff.T, payoff.S];
    if (mA === 'C' && mB === 'D') return [payoff.S, payoff.T];
    return [payoff.P, payoff.P];
  }

  function playMatch(idA, idB, rounds, noisePct, payoff, customCfg) {
    const sA = STRAT_MAP[idA], sB = STRAT_MAP[idB];
    const histA = [], histB = [];
    const noisyA = [], noisyB = [];
    const cumA = [], cumB = [];
    let scoreA = 0, scoreB = 0;
    const noise = (noisePct || 0) / 100;

    for (let r = 0; r < rounds; r++) {
      let mA = sA.decide(histA, histB, customCfg);
      let mB = sB.decide(histB, histA, customCfg);
      let nA = false, nB = false;
      if (noise > 0 && Math.random() < noise) { mA = mA === 'C' ? 'D' : 'C'; nA = true; }
      if (noise > 0 && Math.random() < noise) { mB = mB === 'C' ? 'D' : 'C'; nB = true; }
      histA.push(mA); histB.push(mB);
      noisyA.push(nA); noisyB.push(nB);
      const [pA, pB] = scorePair(mA, mB, payoff);
      scoreA += pA; scoreB += pB;
      cumA.push(scoreA); cumB.push(scoreB);
    }
    return { histA, histB, noisyA, noisyB, cumA, cumB, scoreA, scoreB };
  }

  function runTournament(ids, rounds, noisePct, payoff, customCfg) {
    const n = ids.length;
    const matrix = Array.from({ length: n }, () => new Array(n).fill(0));
    const totals = new Array(n).fill(0);

    for (let i = 0; i < n; i++) {
      for (let j = i; j < n; j++) {
        // Average over 3 runs if noisy or random for smooth stability
        const reps = (noisePct > 0 || ids[i] === 'random' || ids[j] === 'random') ? 4 : 1;
        let sumI = 0, sumJ = 0;
        for (let r = 0; r < reps; r++) {
          const res = playMatch(ids[i], ids[j], rounds, noisePct, payoff, customCfg);
          sumI += res.scoreA;
          sumJ += res.scoreB;
        }
        const avgI = sumI / reps;
        const avgJ = sumJ / reps;
        matrix[i][j] = avgI;
        matrix[j][i] = avgJ;
      }
    }

    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let j = 0; j < n; j++) s += matrix[i][j];
      totals[i] = s / n;
    }

    const standings = ids.map((id, idx) => ({
      id,
      idx,
      strat: STRAT_MAP[id],
      avgScore: totals[idx],
      perRound: totals[idx] / rounds
    })).sort((a, b) => b.avgScore - a.avgScore);

    return { ids, matrix, standings };
  }

  // Discrete replicator dynamics over generations
  function runEvolution(ids, initShares, generations, rounds, noisePct, payoff, customCfg) {
    const tourney = runTournament(ids, rounds, noisePct, payoff, customCfg);
    const M = tourney.matrix;
    const n = ids.length;
    let shares = initShares.slice();
    const norm0 = shares.reduce((a, b) => a + b, 0) || 1;
    shares = shares.map(x => x / norm0);

    const history = [shares.slice()];
    for (let g = 0; g < generations; g++) {
      const fitness = new Array(n).fill(0);
      let avgFit = 0;
      for (let i = 0; i < n; i++) {
        let f = 0;
        for (let j = 0; j < n; j++) f += M[i][j] * shares[j];
        fitness[i] = f;
        avgFit += shares[i] * f;
      }
      if (avgFit <= 0) avgFit = 1;
      const next = new Array(n);
      let sum = 0;
      for (let i = 0; i < n; i++) {
        // Gentle replicator step (blend 0.65 for smooth visual evolution)
        const target = shares[i] * (fitness[i] / avgFit);
        next[i] = Math.max(0, shares[i] * 0.35 + target * 0.65);
        sum += next[i];
      }
      shares = next.map(x => x / (sum || 1));
      history.push(shares.slice());
    }
    return { ids, history, tourney };
  }

  Odds.GameTheory = {
    STRATEGIES, STRAT_MAP, playMatch, runTournament, runEvolution
  };
})(window.Odds);
