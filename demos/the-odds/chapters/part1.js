/* ==========================================================================
   THE ODDS — Chapters I–IV
   I. Notation ("How We Write It")
   II. Coins ("Heads in a Row")
   III. Dice ("Bones")
   IV. Poker ("The Card Room")
   ========================================================================== */

window.Odds = window.Odds || {};
window.Odds.Chapters = window.Odds.Chapters || [];

(function (Odds) {
  'use strict';

  const M = Odds.Math;
  const T = Odds.Typeset;
  const P = Odds.Poker;

  /* ========================================================================
     CHAPTER I — NOTATION ("How We Write It")
     ======================================================================== */

  const GLOSSARY = [
    {
      id: 'fact', sym: 'n!', name: 'Factorial',
      formula: () => T.display(`<em>n</em>! = <em>n</em> &middot; (<em>n</em> &minus; 1) &middot; &hellip; &middot; 2 &middot; 1`),
      prose: 'Counts every possible ordering (shuffle) of <strong>n distinct items</strong>. By convention, 0! = 1 (one way to arrange nothing).',
      example: '5 cards can be shuffled in 5! = 120 orders; a full 52-card deck has 52! ≈ 8.07 × 10⁶⁷.'
    },
    {
      id: 'perm', sym: 'P(n,k)', name: 'Permutations',
      formula: () => T.display(`<em>P</em>(<em>n</em>, <em>k</em>) = ${T.sub(T.mi(''), T.mi('n'))}<em>P</em><sub><em>k</em></sub> = ${T.htmlFrac('<em>n</em>!', '(<em>n</em> &minus; <em>k</em>)!')}`),
      prose: 'Choose <strong>k</strong> items from <strong>n</strong> when <strong>order matters</strong> (gold, silver, bronze medals; PIN codes without repeats).',
      example: 'Top 3 finishers out of 8 horses: P(8,3) = 8 × 7 × 6 = 336.'
    },
    {
      id: 'comb', sym: 'C(n,k)', name: 'Combinations',
      formula: () => T.display(`${T.binom('<em>n</em>', '<em>k</em>')} = <sup><em>n</em></sup><em>C</em><sub><em>k</em></sub> = <em>C</em>(<em>n</em>, <em>k</em>) = ${T.htmlFrac('<em>n</em>!', '<em>k</em>!&thinsp;(<em>n</em> &minus; <em>k</em>)!')}`),
      prose: 'Choose <strong>k</strong> items from <strong>n</strong> when <strong>order does not matter</strong>. Divide permutations by <em>k</em>! to collapse rearrangements.',
      example: '5-card poker hands from 52 cards: C(52,5) = 2,598,960.'
    },
    {
      id: 'multi', sym: '((n k))', name: 'Multiset',
      formula: () => T.display(`${T.multiset('<em>n</em>', '<em>k</em>')} = ${T.binom('<em>n</em> + <em>k</em> &minus; 1', '<em>k</em>')}`),
      prose: 'Choose <strong>k</strong> items from <strong>n</strong> types <strong>with repetition allowed</strong>, order ignored (“stars and bars”).',
      example: 'Rolling 3 identical 6-sided dice produces ((6 3)) = C(8,3) = 56 distinct outcomes.'
    },
    {
      id: 'cond', sym: 'P(A|B)', name: 'Conditional',
      formula: () => T.display(`${T.cond('<em>A</em>', '<em>B</em>')} = ${T.htmlFrac(`${T.prob('<em>A</em> &cap; <em>B</em>')}`, `${T.prob('<em>B</em>')}`)}`),
      prose: 'Probability of <strong>A given that B has occurred</strong> — restricts the universe to the slice where B is true.',
      example: 'The heart of Monty Hall, Poker outs, and Bayes’ theorem.'
    },
    {
      id: 'ev', sym: 'E[X]', name: 'Expected Value',
      formula: () => T.display(`<em>E</em>[<em>X</em>] = ${T.sum(T.mi('x'), '')} <em>x</em> &middot; ${T.prob('<em>X</em> = <em>x</em>')}`),
      prose: 'The probability-weighted long-run average outcome. Need not be a value you can actually hit on a single trial.',
      example: 'A fair die has E[X] = 3.5 even though you can never roll 3.5.'
    },
    {
      id: 'var', sym: 'Var, σ', name: 'Variance & Spread',
      formula: () => T.display(`Var(<em>X</em>) = &sigma;<sup>2</sup> = <em>E</em>[(<em>X</em> &minus; &mu;)<sup>2</sup>]`),
      prose: 'Measures how widely outcomes scatter around the mean &mu;. Standard deviation <strong>&sigma;</strong> is in the original units.',
      example: 'Two bets can share the same E[X] yet have wildly different risk (&sigma;).'
    },
    {
      id: 'bin', sym: 'Bin(n,p)', name: 'Binomial Dist.',
      formula: () => T.display(`<em>X</em> ~ Bin(<em>n</em>, <em>p</em>) &rArr; ${T.prob('<em>X</em> = <em>k</em>')} = ${T.binom('<em>n</em>', '<em>k</em>')} <em>p</em><sup><em>k</em></sup>(1&minus;<em>p</em>)<sup><em>n</em>&minus;<em>k</em></sup>`),
      prose: 'Number of successes in <strong>n independent trials</strong>, each succeeding with fixed probability <strong>p</strong>.',
      example: 'Counting heads in 20 flips or free throws made out of 10.'
    }
  ];

  const NotationChapter = {
    id: 'notation',
    num: 'I',
    short: 'Notation',
    title: 'How We Write It',
    sub: 'The shorthand of counting, permutations, combinations, and chance.',
    mount(leftEl, rightEl, Stage) {
      Stage.setFeltHeight('compact');
      let n = 6, k = 3, orderMatters = false, activeGloss = 'comb', shadeOdd = false;
      let fractalActive = false, fractalMod = 2, fractalRows = 128, fractalReveal = 0;
      let hoverPascal = { r: 6, c: 3 };
      let mergeT = 1; // 0 = permutations fanned out, 1 = combinations collapsed

      function lucasModJS(nn, kk, p) {
        if (kk < 0 || kk > nn) return 0;
        if (p === 2) return ((kk & (nn - kk)) === 0) ? 1 : 0;
        const fact = [1, 1, 2, 6, 24, 120, 720];
        let res = 1, a = nn, b = kk;
        while (a > 0 || b > 0) {
          const ni = a % p, ki = b % p;
          if (ki > ni) return 0;
          const c = Math.floor(fact[ni] / (fact[ki] * fact[ni - ki]));
          res = (res * (c % p)) % p;
          a = Math.floor(a / p);
          b = Math.floor(b / p);
        }
        return res;
      }

      function buildExpansionHtml() {
        const permVal = M.nPr(n, k);
        const combVal = M.nCr(n, k);
        const diff = n - k;
        if (orderMatters) {
          const topTerms = [];
          for (let i = n; i > diff; i--) topTerms.push(i);
          const prodStr = topTerms.length ? topTerms.join(' &middot; ') : '1';
          return T.display(
            `<em>P</em>(${n}, ${k}) = ${T.htmlFrac(`${n}!`, `${diff}!`)} = ` +
            `${T.htmlFrac(`${prodStr}${diff > 0 ? ` &middot; ${T.strike(diff + '!')}` : ''}`, `${diff > 0 ? T.strike(diff + '!') : '1'}`)} = ` +
            `${T.accent(M.formatBig(permVal))}`
          );
        }
        const hi = Math.max(k, diff);
        const lo = Math.min(k, diff);
        const topTerms = [];
        for (let i = n; i > hi; i--) topTerms.push(i);
        const botTerms = [];
        for (let i = lo; i >= 1; i--) botTerms.push(i);
        const topStr = topTerms.length ? topTerms.join('&middot;') : '1';
        const botStr = botTerms.length ? botTerms.join('&middot;') : '1';
        return T.display(
          `${T.binom(n, k)} = ${T.htmlFrac(`${n}!`, `${k}!&thinsp;${diff}!`)} = ` +
          `${T.htmlFrac(`${topStr}${hi > 0 ? `&middot;${T.strike(hi + '!')}` : ''}`, `${botStr}${hi > 0 ? `&middot;${T.strike(hi + '!')}` : ''}`)} = ` +
          `${T.accent(M.formatBig(combVal))}`
        );
      }

      const renderLeft = () => {
        const g = GLOSSARY.find(x => x.id === activeGloss) || GLOSSARY[2];
        leftEl.innerHTML = `
          <div class="chapter-kicker">Chapter I &middot; Combinatorics</div>
          <h1 class="chapter-title">${this.title}</h1>
          <p class="chapter-sub">${this.sub}</p>

          <div class="rule-box">
            <div class="rule-box-label">Selected Symbol &mdash; ${g.name}</div>
            ${g.formula()}
            <p class="rule-prose">${g.prose}</p>
            <div class="margin-note">${g.example}</div>
          </div>

          <div class="rule-box">
            <div class="rule-box-label">Live Factorial Cancellation (n = ${n}, k = ${k})</div>
            <div id="not-live-formula">${buildExpansionHtml()}</div>
            <p class="rule-prose" style="margin:6px 0 0;font-size:13px;">
              Notice the struck-out <span class="math-accent">red term</span> cancels cleanly: every combination groups
              <strong>${k}! = ${M.formatBig(M.factorial(k))}</strong> identical orderings into a single subset.
            </p>
          </div>

          <div class="rule-box-label" style="margin-top:12px;">Field Guide &mdash; Click Any Symbol</div>
          <div class="glossary-grid">
            ${GLOSSARY.map(item => `
              <button class="glossary-card ${item.id === activeGloss ? 'active' : ''}" data-gid="${item.id}">
                <div class="glossary-sym">${item.sym}</div>
                <div class="glossary-name">${item.name}</div>
              </button>
            `).join('')}
          </div>
        `;
        leftEl.querySelectorAll('.glossary-card').forEach(btn => {
          btn.addEventListener('click', () => {
            activeGloss = btn.dataset.gid;
            renderLeft();
          });
        });
      }

      function renderPascal() {
        const wrap = rightEl.querySelector('#pascal-wrap');
        if (!wrap) return;
        const rows = 10;
        const cellW = 40, cellH = 26, svgW = rows * cellW + 40, svgH = rows * cellH + 20;
        let svg = `<svg viewBox="0 0 ${svgW} ${svgH}" style="width:100%;max-width:480px;height:auto;">`;
        for (let r = 0; r < rows; r++) {
          const y = 14 + r * cellH;
          const startX = svgW / 2 - (r * cellW) / 2;
          for (let c = 0; c <= r; c++) {
            const val = Number(M.nCr(r, c));
            const x = startX + c * cellW;
            const isHover = hoverPascal.r === r && hoverPascal.c === c;
            const isParent = hoverPascal.r === r + 1 && (hoverPascal.c === c || hoverPascal.c === c + 1);
            const isOdd = (val % 2) === 1;
            let fill = 'rgba(255,252,244,0.85)';
            let txtCol = '#1E1B16';
            if (isHover) { fill = '#8C2B23'; txtCol = '#E8E2CF'; }
            else if (isParent) { fill = '#B08A3E'; txtCol = '#1E1B16'; }
            else if (shadeOdd && isOdd) { fill = '#1F4D3A'; txtCol = '#E8E2CF'; }

            svg += `<g class="pascal-cell" data-r="${r}" data-c="${c}">
              <rect x="${x - 17}" y="${y - 10}" width="34" height="20" rx="2" fill="${fill}" stroke="rgba(30,27,22,0.38)" stroke-width="0.9"/>
              <text x="${x}" y="${y + 4}" text-anchor="middle" font-family="Courier Prime, monospace" font-size="11" font-weight="700" fill="${txtCol}">${val}</text>
            </g>`;
          }
        }
        svg += `</svg>`;
        const hv = M.nCr(hoverPascal.r, hoverPascal.c);
        const parentNote = hoverPascal.r > 0 && hoverPascal.c > 0 && hoverPascal.c < hoverPascal.r
          ? ` = C(${hoverPascal.r - 1},${hoverPascal.c - 1}) + C(${hoverPascal.r - 1},${hoverPascal.c}) = ${M.nCr(hoverPascal.r - 1, hoverPascal.c - 1)} + ${M.nCr(hoverPascal.r - 1, hoverPascal.c)}`
          : '';
        wrap.innerHTML = svg + `<div style="font-family:var(--font-mono);font-size:12px;color:var(--ink-soft);margin-top:4px;">` +
          `Hover: <strong>C(${hoverPascal.r}, ${hoverPascal.c}) = ${M.formatBig(hv)}</strong>${parentNote}</div>`;

        wrap.querySelectorAll('.pascal-cell').forEach(el => {
          el.addEventListener('mouseenter', () => {
            hoverPascal = { r: +el.dataset.r, c: +el.dataset.c };
            renderPascal();
          });
          el.addEventListener('click', () => {
            n = Math.min(12, Math.max(2, +el.dataset.r));
            k = Math.min(n, +el.dataset.c);
            syncControls();
          });
        });
      }

      rightEl.innerHTML = `
        <div class="ctrl-row">
          <div class="ctrl-group" style="flex:1;min-width:120px;">
            <div class="ctrl-label"><span>Pool Size n</span><strong id="not-n-val">${n}</strong></div>
            <input type="range" id="not-n" min="2" max="12" value="${n}">
          </div>
          <div class="ctrl-group" style="flex:1;min-width:120px;">
            <div class="ctrl-label"><span>Chosen k</span><strong id="not-k-val">${k}</strong></div>
            <input type="range" id="not-k" min="0" max="${n}" value="${k}">
          </div>
          <div class="seg-group">
            <button class="seg-btn active" id="not-mode-c">Order Ignored: C(n,k)</button>
            <button class="seg-btn" id="not-mode-p">Order Matters: P(n,k)</button>
          </div>
        </div>

        <div class="ledger-strip" id="not-strip"></div>

        <div class="rule-box" style="margin:0;">
          <div class="ctrl-row" style="justify-content:space-between;margin-bottom:4px;flex-wrap:wrap;gap:6px;">
            <div class="rule-box-label" style="margin:0;">Pascal’s Triangle (Click any cell to load n, k)</div>
            <div class="ctrl-row" style="gap:5px;">
              <button class="btn btn-sm" id="not-sierp">Shade Odd</button>
              <button class="btn btn-sm btn-brass" id="not-fractal">Sierpiński Fractal Stage</button>
            </div>
          </div>
          <div id="not-fractal-bar" class="ctrl-row" style="display:none;justify-content:space-between;margin:6px 0 8px;padding:6px 8px;background:rgba(31,77,58,0.08);border:1px solid var(--rule);">
            <div class="seg-group" id="not-fmod">
              ${[2, 3, 5, 7].map(p => `<button class="seg-btn ${p === fractalMod ? 'active' : ''}" data-p="${p}">mod ${p}</button>`).join('')}
            </div>
            <div class="seg-group" id="not-frows">
              ${[64, 128, 256].map(r => `<button class="seg-btn ${r === fractalRows ? 'active' : ''}" data-r="${r}">${r} rows</button>`).join('')}
            </div>
          </div>
          <div id="pascal-wrap" class="pascal-wrap"></div>
        </div>
      `;

      function updateStrip() {
        const el = rightEl.querySelector('#not-strip');
        el.innerHTML = `
          <div class="ledger-cell"><span class="ledger-cell-label">n! (All Orders)</span><span class="ledger-cell-val">${M.formatBig(M.factorial(n))}</span></div>
          <div class="ledger-cell"><span class="ledger-cell-label">P(${n},${k}) Ordered</span><span class="ledger-cell-val ${orderMatters ? 'oxblood' : ''}">${M.formatBig(M.nPr(n, k))}</span></div>
          <div class="ledger-cell"><span class="ledger-cell-label">C(${n},${k}) Unordered</span><span class="ledger-cell-val ${!orderMatters ? 'felt' : ''}">${M.formatBig(M.nCr(n, k))}</span></div>
          <div class="ledger-cell"><span class="ledger-cell-label">((${n} ${k})) Multiset</span><span class="ledger-cell-val brass">${M.formatBig(M.multiset(n, k))}</span></div>
        `;
      }

      function syncControls() {
        if (k > n) k = n;
        const nIn = rightEl.querySelector('#not-n');
        const kIn = rightEl.querySelector('#not-k');
        nIn.value = n;
        kIn.max = n;
        kIn.value = k;
        rightEl.querySelector('#not-n-val').textContent = n;
        rightEl.querySelector('#not-k-val').textContent = k;
        hoverPascal = { r: Math.min(9, n), c: Math.min(9, k) };
        updateStrip();
        renderLeft();
        renderPascal();
      }

      const setFractalMode = (active) => {
        fractalActive = active;
        const fBtn = rightEl.querySelector('#not-fractal');
        const fBar = rightEl.querySelector('#not-fractal-bar');
        if (fBtn) {
          fBtn.classList.toggle('btn-primary', fractalActive);
          fBtn.classList.toggle('btn-brass', !fractalActive);
          fBtn.textContent = fractalActive ? 'Back to Tokens' : 'Sierpiński Fractal Stage';
        }
        if (fBar) fBar.style.display = fractalActive ? 'flex' : 'none';
        if (fractalActive) {
          fractalReveal = 0;
          Stage.setFeltHeight('');
          Stage.setMode('pascal');
        } else {
          Stage.setFeltHeight('compact');
          Stage.setMode('felt');
        }
      };

      rightEl.querySelector('#not-n').addEventListener('input', (e) => {
        n = +e.target.value;
        if (fractalActive) setFractalMode(false);
        syncControls();
      });
      rightEl.querySelector('#not-k').addEventListener('input', (e) => {
        k = +e.target.value;
        if (fractalActive) setFractalMode(false);
        syncControls();
      });
      rightEl.querySelector('#not-mode-c').addEventListener('click', () => {
        orderMatters = false;
        if (fractalActive) setFractalMode(false);
        rightEl.querySelector('#not-mode-c').classList.add('active');
        rightEl.querySelector('#not-mode-p').classList.remove('active');
        syncControls();
      });
      rightEl.querySelector('#not-mode-p').addEventListener('click', () => {
        orderMatters = true;
        if (fractalActive) setFractalMode(false);
        rightEl.querySelector('#not-mode-p').classList.add('active');
        rightEl.querySelector('#not-mode-c').classList.remove('active');
        syncControls();
      });
      rightEl.querySelector('#not-sierp').addEventListener('click', (e) => {
        shadeOdd = !shadeOdd;
        e.target.classList.toggle('btn-primary', shadeOdd);
        renderPascal();
      });
      rightEl.querySelector('#not-fractal').addEventListener('click', () => {
        setFractalMode(!fractalActive);
      });
      rightEl.querySelectorAll('#not-fmod .seg-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          fractalMod = +btn.dataset.p;
          fractalReveal = 0;
          rightEl.querySelectorAll('#not-fmod .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
        });
      });
      rightEl.querySelectorAll('#not-frows .seg-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          fractalRows = +btn.dataset.r;
          fractalReveal = 0;
          rightEl.querySelectorAll('#not-frows .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
        });
      });

      syncControls();

      // Felt Animation: n engraved tokens on top (default), OR Lucas's Theorem Modular Pascal Fractal when toggled
      const LETTERS = 'ABCDEFGHIJKL';
      Stage.onFrame = (t, ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        if (fractalActive) {
          fractalReveal = Math.min(1, fractalReveal + (Odds.REDUCED_MOTION ? 1 : 0.016));
          Stage.setShaderParam(fractalRows, fractalMod, fractalReveal, 0);

          ctx.fillStyle = '#FDF9EE';
          ctx.font = '700 10.5px "Courier Prime", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`PASCAL’S TRIANGLE MOD ${fractalMod}  ·  ${fractalRows} ROWS (LUCAS’S THEOREM)`, w / 2, 22);

          // Live pointer inspection of (r, k) cell
          const topUv = 1 - Stage.mouse.y;
          const ty = (topUv - 0.12) / (1 - 0.12 - 0.11);
          let foot = `NON-ZERO REMAINDERS C(n, k) mod ${fractalMod} FORM SELF-SIMILAR FRACTAL SUB-TRIANGLES`;
          if (ty >= 0 && ty < 1) {
            const r = Math.floor(ty * fractalRows);
            const cw = 0.84 / fractalRows;
            const xStart = 0.5 - (r + 1) * 0.5 * cw;
            const kIdx = Math.floor((Stage.mouse.x - xStart) / cw);
            if (kIdx >= 0 && kIdx <= r) {
              const rem = lucasModJS(r, kIdx, fractalMod);
              foot = `INSPECTING C(${r}, ${kIdx}) ≡ ${rem} (mod ${fractalMod})  ·  ${rem === 0 ? 'DIVISIBLE GAP' : `REMAINDER ${rem}`}`;
            }
          }
          ctx.fillStyle = '#D4B26A';
          ctx.fillText(foot, w / 2, h - 14);
          return;
        }
        const target = orderMatters ? 0 : 1;
        mergeT += (target - mergeT) * (Odds.REDUCED_MOTION ? 1 : 0.12);

        // Top row: pool of n engraved brass/chalk tokens
        const poolY = 58;
        const spacing = Math.min(44, (w - 80) / Math.max(1, n));
        const startX = w / 2 - ((n - 1) * spacing) / 2;

        ctx.fillStyle = 'rgba(232,226,207,0.75)';
        ctx.font = '600 10.5px "Courier Prime", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`POOL OF ${n} DISTINCT TOKENS  ·  SELECTING ${k}`, w / 2, 24);

        for (let i = 0; i < n; i++) {
          const cx = startX + i * spacing;
          const chosen = i < k;
          ctx.save();
          ctx.translate(cx, poolY);
          ctx.fillStyle = chosen ? '#B08A3E' : 'rgba(232,226,207,0.14)';
          ctx.strokeStyle = chosen ? '#F2EAD8' : 'rgba(232,226,207,0.45)';
          ctx.lineWidth = chosen ? 1.8 : 1;
          ctx.beginPath();
          ctx.arc(0, 0, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = chosen ? '#1E1B16' : '#E8E2CF';
          ctx.font = '700 13px "Playfair Display SC", serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(LETTERS[i], 0, 1);
          ctx.restore();
        }

        // Bottom half: show up to 6 permutations of the first k chosen tokens collapsing into 1 set
        const shownPerms = Math.min(6, Math.max(1, Number(M.factorial(Math.min(k, 4)))));
        const sample = LETTERS.slice(0, Math.min(k, 5)).split('');
        const perms = [sample.slice()];
        if (sample.length >= 2) {
          perms.push([sample[1], sample[0], ...sample.slice(2)]);
        }
        if (sample.length >= 3) {
          perms.push([sample[0], sample[2], sample[1], ...sample.slice(3)]);
          perms.push([sample[2], sample[0], sample[1], ...sample.slice(3)]);
          perms.push([sample[1], sample[2], sample[0], ...sample.slice(3)]);
          perms.push([sample[2], sample[1], sample[0], ...sample.slice(3)]);
        }

        const baseCenterY = h * 0.65;
        const caption = orderMatters
          ? `ORDER MATTERS: EACH SUBSET FANS INTO ${k}! = ${M.formatBig(M.factorial(k))} PERMUTATIONS`
          : `ORDER IGNORED: ALL ${k}! = ${M.formatBig(M.factorial(k))} ORDERINGS COLLAPSE INTO 1 COMBINATION`;
        ctx.fillStyle = orderMatters ? '#E8C5B8' : '#D4B26A';
        ctx.font = '600 10.5px "Courier Prime", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(caption, w / 2, h - 18);

        if (k === 0) {
          ctx.fillStyle = '#E8E2CF';
          ctx.font = 'italic 15px "Spectral", serif';
          ctx.fillText('{ ∅ } — exactly 1 empty subset', w / 2, baseCenterY);
          return;
        }

        const count = Math.min(shownPerms, perms.length);
        for (let pIdx = count - 1; pIdx >= 0; pIdx--) {
          const row = perms[pIdx];
          const col = pIdx % 3;
          const rowY = Math.floor(pIdx / 3);
          const spreadX = (col - (Math.min(3, count) - 1) / 2) * 145;
          const spreadY = (rowY - (count > 3 ? 0.5 : 0)) * 46;
          const gx = w / 2 + spreadX * (1 - mergeT);
          const gy = baseCenterY + spreadY * (1 - mergeT);
          const alpha = pIdx === 0 ? 1 : Math.max(0, 1 - mergeT * 1.15);
          if (alpha <= 0.02) continue;

          ctx.save();
          ctx.globalAlpha = alpha;
          const boxW = Math.max(66, row.length * 24 + 22);
          ctx.fillStyle = pIdx === 0 ? 'rgba(30,27,22,0.55)' : 'rgba(140,43,35,0.45)';
          ctx.strokeStyle = pIdx === 0 ? '#D4B26A' : 'rgba(232,226,207,0.5)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.roundRect(gx - boxW / 2, gy - 16, boxW, 32, 16);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#E8E2CF';
          ctx.font = '700 13px "Courier Prime", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const text = orderMatters ? `(${row.join(', ')})` : `{${row.join(', ')}}`;
          ctx.fillText(text, gx, gy + 1);
          ctx.restore();
        }
      };

      return () => {
        Stage.onFrame = null;
        Stage.setMode('felt');
      };
    }
  };

  /* ========================================================================
     CHAPTER II — COINS ("Heads in a Row")
     ======================================================================== */

  const CoinsChapter = {
    id: 'coins',
    num: 'II',
    short: 'Coins',
    title: 'Heads in a Row',
    sub: 'Binomial counts, streak runs, and why true randomness looks clumpy.',
    mount(leftEl, rightEl, Stage) {
      Stage.setFeltHeight('tall');
      let N = 20, p = 0.5, k = 4;
      let viewDist = 'heads'; // 'heads' | 'longest'
      let trials = 0, streakHits = 0;
      let empHeads = new Array(N + 1).fill(0);
      let empLongest = new Array(Math.min(N, 24) + 1).fill(0);
      let lastSeq = [];
      let coinAnims = []; // 3D spinning coins on felt
      let grains = []; // GPU sand grains
      const pointer = { x: -999, y: -999, active: false };

      const updatePointer = (clientX, clientY) => {
        const rect = Stage.feltWrap.getBoundingClientRect();
        pointer.x = clientX - rect.left;
        pointer.y = clientY - rect.top;
        pointer.active = true;
      };
      const onPointerMove = (e) => updatePointer(e.clientX, e.clientY);
      const onPointerDown = (e) => updatePointer(e.clientX, e.clientY);
      const onPointerLeave = () => { pointer.active = false; };
      const onTouchStart = (e) => {
        if (e.touches && e.touches[0]) updatePointer(e.touches[0].clientX, e.touches[0].clientY);
      };
      const onTouchMove = (e) => {
        if (e.touches && e.touches[0]) updatePointer(e.touches[0].clientX, e.touches[0].clientY);
      };
      const onTouchEnd = () => { pointer.active = false; };

      Stage.feltWrap.addEventListener('pointermove', onPointerMove, { passive: true });
      Stage.feltWrap.addEventListener('pointerdown', onPointerDown, { passive: true });
      Stage.feltWrap.addEventListener('pointerleave', onPointerLeave);
      Stage.feltWrap.addEventListener('pointercancel', onPointerLeave);
      Stage.feltWrap.addEventListener('touchstart', onTouchStart, { passive: true });
      Stage.feltWrap.addEventListener('touchmove', onTouchMove, { passive: true });
      Stage.feltWrap.addEventListener('touchend', onTouchEnd, { passive: true });
      Stage.feltWrap.addEventListener('touchcancel', onTouchEnd, { passive: true });

      // Fake-or-Real game state
      let fakeGame = { active: false, seqA: '', seqB: '', realIsA: true, verdict: '' };

      function resetEmpirical() {
        trials = 0; streakHits = 0;
        empHeads = new Array(N + 1).fill(0);
        empLongest = new Array(Math.min(N, 24) + 1).fill(0);
        grains = [];
        Stage.setParticles(0);
        lastSeq = [];
      }

      function runBatch(count) {
        for (let t = 0; t < count; t++) {
          let heads = 0, curRun = 0, maxRun = 0;
          const seq = (t === count - 1) ? [] : null;
          for (let i = 0; i < N; i++) {
            const isH = Math.random() < p;
            if (isH) { heads++; curRun++; if (curRun > maxRun) maxRun = curRun; }
            else curRun = 0;
            if (seq) seq.push(isH ? 'H' : 'T');
          }
          trials++;
          if (maxRun >= k) streakHits++;
          empHeads[heads]++;
          const lIdx = Math.min(maxRun, empLongest.length - 1);
          empLongest[lIdx]++;
          if (seq) {
            lastSeq = seq;
            // Spawn 3D spinning coins for the last trial (up to 8 shown)
            const show = Math.min(8, seq.length);
            const now = performance.now();
            coinAnims = [];
            for (let i = 0; i < show; i++) {
              const startAngle = Math.PI * 2 * (2 + (i % 2)) + Math.PI * 0.3 * i;
              coinAnims.push({
                face: seq[i],
                startAngle,
                angle: startAngle,
                startTime: now + i * 50,
                duration: 650 + (i % 3) * 85,
                ox: 0,
                oy: 0,
                hoverAngle: 0
              });
            }
          }
          // Spawn GPU sand grain for visual cascade
          if (!Odds.REDUCED_MOTION && grains.length < 1800) {
            const binIdx = viewDist === 'heads' ? heads : lIdx;
            const totalBins = viewDist === 'heads' ? (N + 1) : empLongest.length;
            const normX = 0.08 + ((binIdx + 0.5 + (Math.random() - 0.5) * 0.55) / totalBins) * 0.84;
            grains.push({
              x: normX,
              y: 0.28 + Math.random() * 0.08,
              vy: 0.008 + Math.random() * 0.012,
              targetY: 0.86 - Math.random() * 0.04,
              kind: maxRun >= k ? 1 : 0
            });
          }
        }
        updateUI();
      }

      const renderLeft = () => {
        const pStreak = M.probRunAtLeastK(N, k, p);
        const expWait = M.expectedFlipsForRun(k, p);
        const meanH = N * p;
        const stdH = Math.sqrt(N * p * (1 - p));
        leftEl.innerHTML = `
          <div class="chapter-kicker">Chapter II &middot; Bernoulli Trials</div>
          <h1 class="chapter-title">${this.title}</h1>
          <p class="chapter-sub">${this.sub}</p>

          <div class="rule-box">
            <div class="rule-box-label">Binomial Count (Exact Heads)</div>
            ${T.display(`${T.prob('<em>X</em> = <em>h</em>')} = ${T.binom(N, '<em>h</em>')} (${p.toFixed(2)})<sup><em>h</em></sup> (${(1 - p).toFixed(2)})<sup>${N}&minus;<em>h</em></sup>`)}
            <p class="rule-prose">Mean <strong>&mu; = ${meanH.toFixed(2)}</strong> heads, standard deviation <strong>&sigma; = ${stdH.toFixed(2)}</strong>.</p>
          </div>

          <div class="rule-box">
            <div class="rule-box-label">Streak of ${k} Heads in ${N} Flips (Exact Markov DP)</div>
            ${T.display(`${T.prob(`run &ge; ${k}`)} = ${T.accent(M.formatPct(pStreak, 2))}`)}
            <div style="margin-top:6px;">
              ${T.display(`<em>E</em>[flips until ${k}H] = ${T.htmlFrac(`1 &minus; <em>p</em><sup>${k}</sup>`, `<em>p</em><sup>${k}</sup>(1&minus;<em>p</em>)`)} = ${T.brass(isFinite(expWait) ? expWait.toFixed(1) : '∞')}`)}
            </div>
            <div class="margin-note">
              For a fair coin, waiting for <strong>${k} heads in a row</strong> takes 2<sup>${k + 1}</sup> &minus; 2 = <strong>${(Math.pow(2, k + 1) - 2).toLocaleString()}</strong> flips on average — yet inside ${N} flips, a streak of ${k} still occurs <strong>${M.formatPct(pStreak, 1)}</strong> of the time.
            </div>
          </div>

          <div class="rule-box">
            <div class="rule-box-label">Parlor Challenge &mdash; Fake or Real?</div>
            <p class="rule-prose" style="font-size:13px;">Humans subconsciously avoid streaks of 4–6 when faking coin flips. Can you spot the genuinely random sequence?</p>
            <button class="btn btn-sm btn-brass" id="fake-new-btn">Deal Two Sequences</button>
            <div id="fake-box" style="margin-top:8px;"></div>
          </div>
        `;
        leftEl.querySelector('#fake-new-btn').addEventListener('click', dealFakeGame);
        renderFakeBox();
      }

      function makeHumanFake(len) {
        // Humans over-alternate (~62% flip rate) and cap streaks at 3
        let out = [], cur = Math.random() < 0.5 ? 'H' : 'T', run = 1;
        out.push(cur);
        for (let i = 1; i < len; i++) {
          let next;
          if (run >= 3) next = cur === 'H' ? 'T' : 'H';
          else next = Math.random() < 0.64 ? (cur === 'H' ? 'T' : 'H') : cur;
          if (next === cur) run++; else { cur = next; run = 1; }
          out.push(cur);
        }
        return out.join('');
      }

      function makeTrueRandom(len) {
        let best = '';
        for (let tries = 0; tries < 8; tries++) {
          let s = '';
          for (let i = 0; i < len; i++) s += Math.random() < 0.5 ? 'H' : 'T';
          best = s;
          if (/HHHH|TTTT/.test(s)) break;
        }
        return best;
      }

      function dealFakeGame() {
        const real = makeTrueRandom(48);
        const fake = makeHumanFake(48);
        const realIsA = Math.random() < 0.5;
        fakeGame = {
          active: true,
          seqA: realIsA ? real : fake,
          seqB: realIsA ? fake : real,
          realIsA,
          verdict: ''
        };
        renderFakeBox();
      }

      function renderFakeBox() {
        const box = leftEl.querySelector('#fake-box');
        if (!box || !fakeGame.active) return;
        const maxRun = (s) => Math.max(...(s.match(/H+|T+/g) || ['']).map(x => x.length));
        box.innerHTML = `
          <div style="display:flex;flex-direction:column;gap:6px;">
            <button class="glossary-card" data-pick="A" style="font-family:var(--font-mono);font-size:11px;letter-spacing:0.06em;word-break:break-all;">
              <strong>A:</strong> ${fakeGame.seqA}
            </button>
            <button class="glossary-card" data-pick="B" style="font-family:var(--font-mono);font-size:11px;letter-spacing:0.06em;word-break:break-all;">
              <strong>B:</strong> ${fakeGame.seqB}
            </button>
            ${fakeGame.verdict ? `<div style="font-size:12.5px;color:var(--oxblood);font-weight:700;">${fakeGame.verdict} (Longest runs: A=${maxRun(fakeGame.seqA)}, B=${maxRun(fakeGame.seqB)})</div>` : ''}
          </div>
        `;
        box.querySelectorAll('[data-pick]').forEach(btn => {
          btn.addEventListener('click', () => {
            const pickedA = btn.dataset.pick === 'A';
            const correct = pickedA === fakeGame.realIsA;
            fakeGame.verdict = correct
              ? `Correct! Sequence ${fakeGame.realIsA ? 'A' : 'B'} is genuinely random.`
              : `Fooled! Sequence ${fakeGame.realIsA ? 'A' : 'B'} was the truly random one — look for the longer streak.`;
            renderFakeBox();
          });
        });
      }

      rightEl.innerHTML = `
        <div class="ctrl-row">
          <div class="ctrl-group" style="flex:1;min-width:105px;">
            <div class="ctrl-label"><span>Flips N</span><strong id="cn-n-val">${N}</strong></div>
            <input type="range" id="cn-n" min="5" max="60" value="${N}">
          </div>
          <div class="ctrl-group" style="flex:1;min-width:105px;">
            <div class="ctrl-label"><span>Heads Bias p</span><strong id="cn-p-val">${p.toFixed(2)}</strong></div>
            <input type="range" id="cn-p" min="0.05" max="0.95" step="0.05" value="${p}">
          </div>
          <div class="ctrl-group" style="flex:1;min-width:105px;">
            <div class="ctrl-label"><span>Target Streak k</span><strong id="cn-k-val">${k}</strong></div>
            <input type="range" id="cn-k" min="2" max="12" value="${k}">
          </div>
        </div>

        <div class="ctrl-row" style="justify-content:space-between;">
          <div class="ctrl-row" style="gap:6px;">
            <button class="btn btn-primary" id="cn-flip-1">Flip 1 Trial</button>
            <button class="btn" id="cn-flip-100">+100</button>
            <button class="btn" id="cn-flip-10k">+10,000</button>
            <button class="btn btn-sm" id="cn-reset">Clear</button>
          </div>
          <div class="seg-group">
            <button class="seg-btn active" id="cn-view-h">Total Heads</button>
            <button class="seg-btn" id="cn-view-r">Longest Run</button>
          </div>
        </div>

        <div class="ledger-strip" id="cn-strip"></div>
        <div class="coin-tape" id="cn-tape">Press <em>Flip 1 Trial</em> to inspect individual coin sequences and underlined streaks.</div>
      `;

      function formatTape(seq) {
        if (!seq.length) return 'Press <em>Flip 1 Trial</em> to inspect individual coin sequences and underlined streaks.';
        let html = '';
        let i = 0;
        while (i < seq.length) {
          if (seq[i] === 'H') {
            let j = i;
            while (j < seq.length && seq[j] === 'H') j++;
            const runLen = j - i;
            const chunk = seq.slice(i, j).join('');
            html += runLen >= k
              ? `<span class="coin-run" title="Streak of ${runLen} Heads">${chunk}</span>`
              : `<span class="coin-h">${chunk}</span>`;
            i = j;
          } else {
            html += `<span class="coin-t">T</span>`;
            i++;
          }
        }
        return html;
      }

      function updateUI() {
        const pStreak = M.probRunAtLeastK(N, k, p);
        const empRate = trials > 0 ? streakHits / trials : null;
        rightEl.querySelector('#cn-strip').innerHTML = `
          <div class="ledger-cell"><span class="ledger-cell-label">Trials Run</span><span class="ledger-cell-val">${trials.toLocaleString()}</span></div>
          <div class="ledger-cell"><span class="ledger-cell-label">Theory P(≥${k}H)</span><span class="ledger-cell-val oxblood">${M.formatPct(pStreak, 2)}</span></div>
          <div class="ledger-cell"><span class="ledger-cell-label">Observed ≥${k}H</span><span class="ledger-cell-val felt">${empRate !== null ? M.formatPct(empRate, 2) : '—'}</span></div>
          <div class="ledger-cell"><span class="ledger-cell-label">Expected Wait</span><span class="ledger-cell-val brass">${M.expectedFlipsForRun(k, p).toFixed(1)}</span></div>
        `;
        rightEl.querySelector('#cn-tape').innerHTML = formatTape(lastSeq);
      }

      rightEl.querySelector('#cn-n').addEventListener('input', (e) => {
        N = +e.target.value;
        rightEl.querySelector('#cn-n-val').textContent = N;
        resetEmpirical(); renderLeft(); updateUI();
      });
      rightEl.querySelector('#cn-p').addEventListener('input', (e) => {
        p = +e.target.value;
        rightEl.querySelector('#cn-p-val').textContent = p.toFixed(2);
        resetEmpirical(); renderLeft(); updateUI();
      });
      rightEl.querySelector('#cn-k').addEventListener('input', (e) => {
        k = +e.target.value;
        rightEl.querySelector('#cn-k-val').textContent = k;
        resetEmpirical(); renderLeft(); updateUI();
      });
      rightEl.querySelector('#cn-flip-1').addEventListener('click', () => runBatch(1));
      rightEl.querySelector('#cn-flip-100').addEventListener('click', () => runBatch(100));
      rightEl.querySelector('#cn-flip-10k').addEventListener('click', () => runBatch(10000));
      rightEl.querySelector('#cn-reset').addEventListener('click', () => { resetEmpirical(); updateUI(); });
      rightEl.querySelector('#cn-view-h').addEventListener('click', () => {
        viewDist = 'heads';
        rightEl.querySelector('#cn-view-h').classList.add('active');
        rightEl.querySelector('#cn-view-r').classList.remove('active');
      });
      rightEl.querySelector('#cn-view-r').addEventListener('click', () => {
        viewDist = 'longest';
        rightEl.querySelector('#cn-view-r').classList.add('active');
        rightEl.querySelector('#cn-view-h').classList.remove('active');
      });

      renderLeft();
      updateUI();
      runBatch(1);

      Stage.onFrame = (t, ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);

        // 1. Update & upload GPU brass sand particles
        let pCount = 0;
        for (let i = grains.length - 1; i >= 0; i--) {
          const g = grains[i];
          g.y += g.vy;
          g.vy += 0.0012;
          if (g.y >= g.targetY) {
            grains.splice(i, 1);
            continue;
          }
          if (pCount < Stage.maxParticles) {
            const off = pCount * 4;
            Stage.particleData[off] = g.x;
            Stage.particleData[off + 1] = g.y;
            Stage.particleData[off + 2] = 3.2;
            Stage.particleData[off + 3] = g.kind;
            pCount++;
          }
        }
        Stage.setParticles(pCount);

        // 2. Top row: 3D spinning coins with labels underneath
        const showN = coinAnims.length;
        if (showN > 0) {
          const sp = Math.min(62, (w - 130) / showN);
          const coinR = Math.min(25, Math.max(18, (sp - 8) * 0.48));
          const coinY = 56;
          const sx = 28 + (w - 115 - (showN - 1) * sp) / 2;
          const now = performance.now();
          for (let i = 0; i < showN; i++) {
            const c = coinAnims[i];
            if (Odds.REDUCED_MOTION) {
              c.angle = 0;
            } else {
              const elapsed = Math.max(0, now - c.startTime);
              const prog = Math.min(1, elapsed / c.duration);
              const ease = 1 - Math.pow(1 - prog, 3);
              c.angle = prog >= 1 ? 0 : c.startAngle * (1 - ease);
            }
            const cx = sx + i * sp;

            // Subtle natural micro-shift & glint tilt when cursor or touch is near
            let targetOx = 0, targetOy = 0, targetHoverAngle = 0;
            if (!Odds.REDUCED_MOTION && c.angle === 0 && pointer.active) {
              const dx = cx - pointer.x;
              const dy = coinY - pointer.y;
              const dist = Math.hypot(dx, dy);
              const maxDist = coinR * 3.4;
              if (dist < maxDist) {
                const falloff = Math.pow(1 - dist / maxDist, 1.6);
                const nx = dist > 0.001 ? dx / dist : 0;
                const ny = dist > 0.001 ? dy / dist : 0;
                targetOx = nx * falloff * 3.2;
                targetOy = ny * falloff * 2.6;
                targetHoverAngle = (-dx / maxDist) * falloff * 0.28;
              }
            }
            c.ox += (targetOx - c.ox) * 0.14;
            c.oy += (targetOy - c.oy) * 0.14;
            c.hoverAngle += (targetHoverAngle - c.hoverAngle) * 0.14;

            Odds.Engrave.coin(ctx, cx + c.ox, coinY + c.oy, coinR, c.angle + c.hoverAngle, c.face, c.face === 'H');

            const labelAlpha = c.angle === 0 ? 0.95 : Math.max(0, 1 - c.angle / 2.2) * 0.7;
            if (labelAlpha > 0.02) {
              ctx.save();
              ctx.globalAlpha = labelAlpha;
              ctx.fillStyle = c.face === 'H' ? '#E8CA83' : 'rgba(232, 226, 207, 0.85)';
              ctx.font = '700 10px "Courier Prime", monospace';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'top';
              ctx.fillText(c.face === 'H' ? 'HEADS' : 'TAILS', cx + c.ox * 0.45, coinY + coinR + 7 + c.oy * 0.35);
              ctx.restore();
            }
          }
        }

        // 3. Distribution histogram + theoretical curve
        const theory = viewDist === 'heads' ? M.binomialDist(N, p) : M.longestRunDist(N, p);
        const emp = viewDist === 'heads' ? empHeads : empLongest;
        const labels = theory.map((_, i) => String(i));
        const hl = viewDist === 'longest' ? Math.min(k, theory.length - 1) : Math.round(N * p);

        Odds.Engrave.distribution(ctx, { x: 26, y: 112, w: w - 52, h: h - 142 }, theory, emp, labels, hl);

        // 4. Brass divergence gauge (top-right)
        const tv = M.totalVariation(theory, emp);
        Odds.Engrave.divergenceGauge(ctx, w - 54, 58, 28, tv);

        ctx.fillStyle = 'rgba(232,226,207,0.72)';
        ctx.font = '600 10px "Courier Prime", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(viewDist === 'heads' ? `BINOMIAL HEADS IN ${N} FLIPS` : `LONGEST HEADS STREAK IN ${N} FLIPS (k=${k} HIGHLIGHTED)`, 26, 20);
      };

      return () => {
        Stage.feltWrap.removeEventListener('pointermove', onPointerMove);
        Stage.feltWrap.removeEventListener('pointerdown', onPointerDown);
        Stage.feltWrap.removeEventListener('pointerleave', onPointerLeave);
        Stage.feltWrap.removeEventListener('pointercancel', onPointerLeave);
        Stage.feltWrap.removeEventListener('touchstart', onTouchStart);
        Stage.feltWrap.removeEventListener('touchmove', onTouchMove);
        Stage.feltWrap.removeEventListener('touchend', onTouchEnd);
        Stage.feltWrap.removeEventListener('touchcancel', onTouchEnd);
        Stage.onFrame = null;
        Stage.setMode('felt');
      };
    }
  };

  /* ========================================================================
     CHAPTER III — DICE ("Bones")
     ======================================================================== */

  const DiceChapter = {
    id: 'dice',
    num: 'III',
    short: 'Dice',
    title: 'Bones',
    sub: 'Exact convolutions, advantage rolls, and the bell curve emerging from raw dice.',
    mount(leftEl, rightEl, Stage) {
      Stage.setFeltHeight('');
      let count = 3, sides = 6, mode = 'sum'; // 'sum' | 'max' | 'min' | 'adv' | 'dis'
      let rolls = 0;
      let emp = [];
      let activeDice = [];
      let lastOutcome = null;
      let grains = [];
      let queryText = 'P(3d6 >= 15)';

      function getTheory() {
        if (mode === 'adv') return M.diceMaxDist(2, 20);
        if (mode === 'dis') return M.diceMinDist(2, 20);
        if (mode === 'max') return M.diceMaxDist(count, sides);
        if (mode === 'min') return M.diceMinDist(count, sides);
        return M.diceSumDist(count, sides);
      }

      function resetRolls() {
        const th = getTheory();
        rolls = 0;
        emp = new Array(th.probs.length).fill(0);
        lastOutcome = null;
        grains = [];
        Stage.setParticles(0);
      }

      function doRoll(times) {
        const useCount = (mode === 'adv' || mode === 'dis') ? 2 : count;
        const useSides = (mode === 'adv' || mode === 'dis') ? 20 : sides;
        const th = getTheory();
        if (emp.length !== th.probs.length) emp = new Array(th.probs.length).fill(0);

        for (let t = 0; t < times; t++) {
          let sum = 0, mx = 0, mn = useSides + 1;
          const faces = (t === times - 1) ? [] : null;
          for (let d = 0; d < useCount; d++) {
            const v = 1 + Math.floor(Math.random() * useSides);
            sum += v;
            if (v > mx) mx = v;
            if (v < mn) mn = v;
            if (faces) faces.push(v);
          }
          const out = mode === 'sum' ? sum : (mode === 'max' || mode === 'adv' ? mx : mn);
          const idx = out - th.minVal;
          emp[idx]++;
          rolls++;
          if (faces) {
            lastOutcome = out;
            activeDice = faces.map((v, i) => ({
              val: v,
              sides: useSides,
              rot: (Math.random() - 0.5) * 1.4,
              vRot: (Math.random() - 0.5) * 0.25,
              bounce: 1.0
            }));
          }
          if (!Odds.REDUCED_MOTION && grains.length < 1800) {
            const nx = 0.08 + ((idx + 0.5 + (Math.random() - 0.5) * 0.5) / th.probs.length) * 0.84;
            grains.push({ x: nx, y: 0.28, vy: 0.01 + Math.random() * 0.01, targetY: 0.86, kind: 0 });
          }
        }
        updateStrip();
      }

      const renderLeft = () => {
        const th = getTheory();
        let mean = 0;
        for (let i = 0; i < th.probs.length; i++) mean += (th.minVal + i) * th.probs[i];
        let vr = 0;
        for (let i = 0; i < th.probs.length; i++) vr += Math.pow((th.minVal + i) - mean, 2) * th.probs[i];
        const std = Math.sqrt(vr);

        const pMaxFace = 1 - Math.pow((sides - 1) / sides, count);
        const pDoubles = count >= 2 ? 1 - Number(M.nPr(sides, Math.min(count, sides))) / Math.pow(sides, count) : 0;

        const formulaHtml = mode === 'sum'
          ? T.display(`${T.prob('<em>S</em> = <em>x</em>')} = (${T.prob('<em>D</em><sub>1</sub>')} &lowast; &hellip; &lowast; ${T.prob(`<em>D</em><sub>${count}</sub>`)})(<em>x</em>)`)
          : mode === 'adv' || mode === 'max'
            ? T.display(`${T.prob('max &le; <em>x</em>')} = ${T.sup(`(${T.htmlFrac('<em>x</em>', mode === 'adv' ? 20 : sides)})`, mode === 'adv' ? 2 : count)}`)
            : T.display(`${T.prob('min &ge; <em>x</em>')} = ${T.sup(`(${T.htmlFrac(`${mode === 'dis' ? 20 : sides} &minus; <em>x</em> + 1`, mode === 'dis' ? 20 : sides)})`, mode === 'dis' ? 2 : count)}`);

        leftEl.innerHTML = `
          <div class="chapter-kicker">Chapter III &middot; Discrete Convolutions</div>
          <h1 class="chapter-title">${this.title}</h1>
          <p class="chapter-sub">${this.sub}</p>

          <div class="rule-box">
            <div class="rule-box-label">Exact Law (${mode === 'adv' ? '2d20 Advantage' : mode === 'dis' ? '2d20 Disadvantage' : `${count}d${sides} ${mode}`})</div>
            ${formulaHtml}
            <p class="rule-prose">Expected value <strong>E[X] = ${mean.toFixed(2)}</strong> &middot; Standard deviation <strong>&sigma; = ${std.toFixed(2)}</strong>.</p>
          </div>

          <div class="rule-box">
            <div class="rule-box-label">Quick Query Bar</div>
            <div class="ctrl-row" style="gap:6px;">
              <input class="ledger-input" id="dice-query" value="${queryText}" style="flex:1;" aria-label="Dice probability query">
              <button class="btn btn-sm btn-primary" id="dice-q-go">Eval</button>
            </div>
            <div id="dice-q-out" style="font-family:var(--font-mono);font-size:13px;margin-top:7px;color:var(--oxblood);font-weight:700;"></div>
          </div>

          <table class="ledger-table" style="margin-top:8px;">
            <thead><tr><th>Table Landmark</th><th class="num">Exact Probability</th></tr></thead>
            <tbody>
              <tr><td>At least one ${sides} on ${count}d${sides}</td><td class="num">${M.formatPct(pMaxFace, 2)}</td></tr>
              <tr><td>At least one matching pair (${count}d${sides})</td><td class="num">${M.formatPct(pDoubles, 2)}</td></tr>
              <tr><td>2d20 Advantage mean vs 1d20</td><td class="num">13.82 vs 10.50 (+3.32)</td></tr>
              <tr><td>Yahtzee (5-of-a-kind in 3 rolls)</td><td class="num">${M.formatPct(M.YAHTZEE_3_ROLLS, 2)}</td></tr>
            </tbody>
          </table>
        `;

        const runQ = () => {
          queryText = leftEl.querySelector('#dice-query').value;
          const res = M.evalDiceQuery(queryText);
          const outEl = leftEl.querySelector('#dice-q-out');
          if (!res) {
            outEl.textContent = 'Format: P(3d6 >= 15) or 2d20 > 12';
            return;
          }
          outEl.textContent = `P(${res.count}d${res.sides} ${res.op} ${res.target}) = ${M.formatPct(res.prob, 3)} (${M.formatOdds1In(res.prob)})`;
        };
        leftEl.querySelector('#dice-q-go').addEventListener('click', runQ);
        leftEl.querySelector('#dice-query').addEventListener('keydown', (e) => { if (e.key === 'Enter') runQ(); });
        runQ();
      }

      rightEl.innerHTML = `
        <div class="ctrl-row">
          <div class="ctrl-group" style="flex:1;min-width:110px;">
            <div class="ctrl-label"><span>Dice Count</span><strong id="dc-n-val">${count}</strong></div>
            <input type="range" id="dc-n" min="1" max="10" value="${count}">
          </div>
          <div class="ctrl-group">
            <div class="ctrl-label"><span>Die Type</span></div>
            <div class="seg-group" id="dc-sides">
              ${[4, 6, 8, 10, 12, 20].map(s => `<button class="seg-btn ${s === sides ? 'active' : ''}" data-s="${s}">d${s}</button>`).join('')}
            </div>
          </div>
        </div>

        <div class="ctrl-row" style="justify-content:space-between;">
          <div class="seg-group" id="dc-mode">
            <button class="seg-btn active" data-m="sum">Sum</button>
            <button class="seg-btn" data-m="max">Max</button>
            <button class="seg-btn" data-m="min">Min</button>
            <button class="seg-btn" data-m="adv">2d20 Adv</button>
            <button class="seg-btn" data-m="dis">2d20 Dis</button>
          </div>
          <div class="ctrl-row" style="gap:6px;">
            <button class="btn btn-primary" id="dc-roll-1">Roll</button>
            <button class="btn" id="dc-roll-200">+200</button>
            <button class="btn" id="dc-roll-5k">+5,000</button>
            <button class="btn btn-sm" id="dc-clear">Clear</button>
          </div>
        </div>

        <div class="ledger-strip" id="dc-strip"></div>
      `;

      function updateStrip() {
        const th = getTheory();
        let empMean = 0;
        if (rolls > 0) {
          for (let i = 0; i < emp.length; i++) empMean += (th.minVal + i) * emp[i];
          empMean /= rolls;
        }
        let thMean = 0;
        for (let i = 0; i < th.probs.length; i++) thMean += (th.minVal + i) * th.probs[i];
        const peakP = Math.max(...th.probs);
        const peakVal = th.minVal + th.probs.indexOf(peakP);

        rightEl.querySelector('#dc-strip').innerHTML = `
          <div class="ledger-cell"><span class="ledger-cell-label">Rolls</span><span class="ledger-cell-val">${rolls.toLocaleString()}</span></div>
          <div class="ledger-cell"><span class="ledger-cell-label">Last Roll</span><span class="ledger-cell-val oxblood">${lastOutcome ?? '—'}</span></div>
          <div class="ledger-cell"><span class="ledger-cell-label">Sample Mean</span><span class="ledger-cell-val felt">${rolls > 0 ? empMean.toFixed(2) : '—'}</span></div>
          <div class="ledger-cell"><span class="ledger-cell-label">Mode / Peak</span><span class="ledger-cell-val brass">${peakVal} (${M.formatPct(peakP, 1)})</span></div>
        `;
      }

      rightEl.querySelector('#dc-n').addEventListener('input', (e) => {
        count = +e.target.value;
        rightEl.querySelector('#dc-n-val').textContent = count;
        resetRolls(); renderLeft(); updateStrip(); doRoll(1);
      });
      rightEl.querySelectorAll('#dc-sides .seg-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          sides = +btn.dataset.s;
          rightEl.querySelectorAll('#dc-sides .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
          resetRolls(); renderLeft(); updateStrip(); doRoll(1);
        });
      });
      rightEl.querySelectorAll('#dc-mode .seg-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          mode = btn.dataset.m;
          rightEl.querySelectorAll('#dc-mode .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
          resetRolls(); renderLeft(); updateStrip(); doRoll(1);
        });
      });
      rightEl.querySelector('#dc-roll-1').addEventListener('click', () => doRoll(1));
      rightEl.querySelector('#dc-roll-200').addEventListener('click', () => doRoll(200));
      rightEl.querySelector('#dc-roll-5k').addEventListener('click', () => doRoll(5000));
      rightEl.querySelector('#dc-clear').addEventListener('click', () => { resetRolls(); updateStrip(); });

      resetRolls();
      renderLeft();
      doRoll(1);

      Stage.onFrame = (t, ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);

        // GPU sand grains
        let pCount = 0;
        for (let i = grains.length - 1; i >= 0; i--) {
          const g = grains[i];
          g.y += g.vy; g.vy += 0.0014;
          if (g.y >= g.targetY) { grains.splice(i, 1); continue; }
          if (pCount < Stage.maxParticles) {
            const off = pCount * 4;
            Stage.particleData[off] = g.x;
            Stage.particleData[off + 1] = g.y;
            Stage.particleData[off + 2] = 3.2;
            Stage.particleData[off + 3] = 0;
            pCount++;
          }
        }
        Stage.setParticles(pCount);

        // Draw tumbling engraved dice
        const dn = activeDice.length;
        if (dn > 0) {
          const dieSize = Math.min(38, Math.max(24, (w - 140) / (dn * 1.35)));
          const sp = dieSize * 1.35;
          const sx = 28 + (w - 115 - (dn - 1) * sp) / 2;
          for (let i = 0; i < dn; i++) {
            const d = activeDice[i];
            d.rot += d.vRot;
            d.vRot *= 0.90;
            d.bounce *= 0.86;
            const yOff = -Math.abs(Math.sin(d.bounce * Math.PI * 2)) * 12 * d.bounce;
            Odds.Engrave.die(ctx, sx + i * sp, 48 + yOff, dieSize, d.sides, d.val, d.rot);
          }
        }

        const th = getTheory();
        const hl = lastOutcome !== null ? (lastOutcome - th.minVal) : -1;
        Odds.Engrave.distribution(ctx, { x: 26, y: 92, w: w - 52, h: h - 122 }, th.probs, emp, th.labels, hl);

        const tv = M.totalVariation(th.probs, emp);
        Odds.Engrave.divergenceGauge(ctx, w - 54, 58, 28, tv);
      };

      return () => {
        Stage.onFrame = null;
        Stage.setMode('felt');
      };
    }
  };

  /* ========================================================================
     CHAPTER IV — POKER ("The Card Room") — Centerpiece
     ======================================================================== */

  const PokerChapter = {
    id: 'poker',
    num: 'IV',
    short: 'Poker',
    title: 'The Card Room',
    sub: 'Exact & Monte Carlo equity vs random hands, known cards, or villain ranges.',
    mount(leftEl, rightEl, Stage) {
      Stage.setFeltHeight('compact');

      // Default intriguing spot: A♠ K♠ on Q♠ J♦ 7♠ (royal/flush/broadway draw!)
      let hero = [12, 11];       // A♠, K♠
      let board = [10, 35, 5, null, null];   // Q♠ (10), J♦ (35), 7♠ (5), Turn, River
      let knownOpp = [24, 37];   // A♥ (13+11=K♥.. wait: 13+12=25 A♥, 26+12=38 A♦ -> pocket Aces!)
      knownOpp = [25, 38];       // A♥ A♦
      let numOpponents = 1;
      let oppMode = 'range';     // 'random' | 'known' | 'range'
      let rangeSet = P.RANGE_PRESETS['Tight UTG']();
      let rangeTopPct = 14;
      let activeSlot = { group: 'hero', idx: 0 };
      let potSize = 100, betToCall = 40;
      let showRefModal = false;
      let painting = null; // true = add, false = remove

      let eqResult = { exact: false, done: false, wins: 0, ties: 0, losses: 0, trials: 0, heroCats: new Array(9).fill(0) };
      let flipAnim = 0;

      const onWindowPointerUp = () => {
        if (painting !== null) {
          painting = null;
          triggerEquity();
        }
      };
      window.addEventListener('pointerup', onWindowPointerUp);

      function getDeadSet(includeKnown) {
        const s = new Set();
        hero.forEach(c => { if (c != null) s.add(c); });
        board.forEach(c => { if (c != null) s.add(c); });
        if (includeKnown && oppMode === 'known') {
          knownOpp.forEach(c => { if (c != null) s.add(c); });
        }
        return s;
      }

      function triggerEquity() {
        const hCards = hero.filter(c => c != null);
        const bCards = board.filter(c => c != null);
        const kCards = knownOpp.filter(c => c != null);
        flipAnim = 0;

        if (hCards.length < 2) {
          eqResult = { exact: false, done: true, wins: 0, ties: 0, losses: 0, trials: 0, heroCats: new Array(9).fill(0) };
          renderLeft();
          renderPokerControls();
          return;
        }

        const dead = getDeadSet(false);
        const expanded = oppMode === 'range' ? P.expandRangeCombos(rangeSet, dead) : { combos: [], unblockedTotal: 0, blockedCount: 0 };

        P.runEquity({
          hero: hCards,
          board: bCards,
          numOpponents,
          oppMode: (oppMode === 'known' && kCards.length < 2) ? 'random' : oppMode,
          knownOpp: kCards,
          rangeCombos: expanded.combos,
          maxTrials: 18000
        }, (res) => {
          eqResult = res;
          renderLeft();
        });
      }

      const renderLeft = () => {
        const hCards = hero.filter(c => c != null);
        const bCards = board.filter(c => c != null);
        const total = eqResult.trials || 1;
        const winP = eqResult.trials ? eqResult.wins / total : 0;
        const tieP = eqResult.trials ? eqResult.ties / total : 0;
        const loseP = eqResult.trials ? eqResult.losses / total : 0;
        const equity = winP + tieP * 0.5;
        const ci = (!eqResult.exact && eqResult.trials > 10)
          ? 1.96 * Math.sqrt((equity * (1 - equity)) / eqResult.trials)
          : 0;

        // Pot Odds & EV
        const reqEq = (potSize + betToCall) > 0 ? betToCall / (potSize + betToCall * 2) : 0;
        const evCall = equity * (potSize + betToCall) - (1 - equity) * betToCall;
        const isCall = equity >= reqEq;

        // Outs
        const outsData = P.computeOuts(hCards, bCards);

        // Blocker stats for range mode
        const dead = getDeadSet(false);
        const rangeInfo = P.expandRangeCombos(rangeSet, dead);

        leftEl.innerHTML = `
          <div class="chapter-kicker">Chapter IV &middot; Texas Hold’em</div>
          <h1 class="chapter-title">${this.title}</h1>
          <p class="chapter-sub">${this.sub}</p>

          <div class="rule-box">
            <div class="rule-box-label">
              Showdown Equity (${eqResult.exact ? 'Exact Enumeration' : `${eqResult.trials.toLocaleString()} Monte Carlo`}${ci > 0 ? ` ±${(ci * 100).toFixed(1)}%` : ''})
            </div>
            <div class="ledger-strip" style="margin-bottom:8px;">
              <div class="ledger-cell"><span class="ledger-cell-label">Win</span><span class="ledger-cell-val felt">${M.formatPct(winP, 1)}</span></div>
              <div class="ledger-cell"><span class="ledger-cell-label">Tie</span><span class="ledger-cell-val brass">${M.formatPct(tieP, 1)}</span></div>
              <div class="ledger-cell"><span class="ledger-cell-label">Lose</span><span class="ledger-cell-val oxblood">${M.formatPct(loseP, 1)}</span></div>
            </div>

            ${oppMode === 'range' ? `
              <div style="font-family:var(--font-mono);font-size:11.5px;color:var(--ink-soft);margin-bottom:6px;">
                Villain Range: <strong>${rangeInfo.combos.length}</strong> live combos
                (<span style="color:var(--oxblood);">${rangeInfo.blockedCount} blocked</span> by your hand &amp; board;
                ${((rangeInfo.unblockedTotal / 1326) * 100).toFixed(1)}% of all 1,326 starting hands).
              </div>
            ` : ''}

            ${outsData.outs.length > 0 ? `
              <div style="border-top:1px solid var(--rule);padding-top:7px;margin-top:6px;">
                <div class="rule-box-label">Outs Inspector (${bCards.length === 3 ? 'Flop → River' : 'Turn → River'})</div>
                <div style="font-family:var(--font-mono);font-size:12px;color:var(--ink);">
                  <strong>${outsData.outs.length} improving cards</strong>
                  (Exact: <strong>${M.formatPct(outsData.riverProb, 1)}</strong> vs Rule of ${bCards.length === 3 ? '4' : '2'}: <strong>${M.formatPct(outsData.rule24, 1)}</strong>)
                </div>
                <div style="font-size:12px;color:var(--ink-muted);margin-top:3px;">
                  ${Object.entries(outsData.byCat).sort((a, b) => b[0] - a[0]).map(([cat, cnt]) => `${cnt}→${P.CAT_NAMES[cat]}`).join(' &middot; ')}
                </div>
              </div>
            ` : ''}
          </div>

          <div class="rule-box">
            <div class="rule-box-label">Pot Odds &amp; Expected Value</div>
            <div class="ctrl-row" style="gap:8px;margin-bottom:7px;">
              <label style="font-family:var(--font-mono);font-size:11px;">Pot $
                <input class="ledger-input" id="pk-pot" type="number" min="0" value="${potSize}" style="width:68px;">
              </label>
              <label style="font-family:var(--font-mono);font-size:11px;">Call $
                <input class="ledger-input" id="pk-bet" type="number" min="0" value="${betToCall}" style="width:68px;">
              </label>
              <span class="ink-stamp ${isCall ? 'call' : 'fold'}">${isCall ? 'CALL' : 'FOLD'}</span>
            </div>
            <div style="font-family:var(--font-mono);font-size:11.5px;color:var(--ink-soft);">
              Need <strong>${M.formatPct(reqEq, 1)}</strong> equity &middot; You have <strong>${M.formatPct(equity, 1)}</strong> &middot;
              EV = <strong style="color:${evCall >= 0 ? 'var(--felt)' : 'var(--oxblood)'}">${evCall >= 0 ? '+' : ''}$${evCall.toFixed(1)}</strong>
            </div>
          </div>

          <div class="rule-box">
            <div class="ctrl-row" style="justify-content:space-between;margin-bottom:5px;">
              <div class="rule-box-label" style="margin:0;">${showRefModal ? '5-Card Combinatorics — C(52,5) = 2,598,960' : 'Your Showdown Hand Distribution'}</div>
              <button class="btn btn-sm" id="pk-ref-toggle">${showRefModal ? 'Showdown %' : '2.6M Ref Table'}</button>
            </div>
            ${showRefModal ? `
              <table class="ledger-table">
                <thead><tr><th>Hand</th><th>Derivation</th><th class="num">%</th></tr></thead>
                <tbody>
                  ${P.FIVE_CARD_REF.map(r => `<tr><td>${r.name}</td><td style="font-size:10.5px;">${r.formula}</td><td class="num">${M.formatPct(r.prob, 3)}</td></tr>`).join('')}
                </tbody>
              </table>
            ` : `
              <table class="ledger-table">
                <tbody>
                  ${P.CAT_NAMES.slice().reverse().map((name, idx) => {
                    const catIdx = 8 - idx;
                    const prob = eqResult.trials ? eqResult.heroCats[catIdx] / eqResult.trials : 0;
                    if (prob < 0.0005 && catIdx > 5) return '';
                    return `<tr>
                      <td>${name}</td>
                      <td style="width:42%;"><div class="prob-bar-track"><div class="prob-bar-fill ${catIdx >= 5 ? 'oxblood' : ''}" style="width:${(prob * 100).toFixed(1)}%"></div></div></td>
                      <td class="num">${M.formatPct(prob, 1)}</td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            `}
          </div>
        `;

        leftEl.querySelector('#pk-pot').addEventListener('change', (e) => { potSize = Math.max(0, +e.target.value); renderLeft(); });
        leftEl.querySelector('#pk-bet').addEventListener('change', (e) => { betToCall = Math.max(0, +e.target.value); renderLeft(); });
        leftEl.querySelector('#pk-ref-toggle').addEventListener('click', () => { showRefModal = !showRefModal; renderLeft(); });
      }

      function advanceActiveSlot() {
        if (activeSlot.group === 'hero') {
          if (activeSlot.idx === 0) activeSlot = { group: 'hero', idx: 1 };
          else activeSlot = { group: 'board', idx: 0 };
        } else if (activeSlot.group === 'board') {
          if (activeSlot.idx < 4) activeSlot = { group: 'board', idx: activeSlot.idx + 1 };
          else if (oppMode === 'known') activeSlot = { group: 'opp', idx: 0 };
        } else if (activeSlot.group === 'opp') {
          if (activeSlot.idx === 0) activeSlot = { group: 'opp', idx: 1 };
        }
      }

      function assignCard(cardId) {
        // Remove if already placed elsewhere
        hero = hero.map(c => c === cardId ? null : c);
        board = board.map(c => c === cardId ? null : c);
        knownOpp = knownOpp.map(c => c === cardId ? null : c);

        if (activeSlot.group === 'hero') hero[activeSlot.idx] = cardId;
        else if (activeSlot.group === 'board') board[activeSlot.idx] = cardId;
        else if (activeSlot.group === 'opp') knownOpp[activeSlot.idx] = cardId;

        advanceActiveSlot();
        renderPokerControls();
        triggerEquity();
      }

      function renderPokerControls() {
        const dead = getDeadSet(true);
        const hCards = hero.filter(c => c != null);
        const bCards = board.filter(c => c != null);
        const outsData = P.computeOuts(hCards, bCards);
        const outIds = new Set(outsData.outs.map(o => o.card));

        const slotHtml = (group, idx, cardId, placeholder) => {
          const isTarget = activeSlot.group === group && activeSlot.idx === idx;
          if (cardId == null) {
            return `<div class="card-slot ${isTarget ? 'target' : ''}" data-slot-g="${group}" data-slot-i="${idx}">${placeholder}</div>`;
          }
          const c = P.cardToObj(cardId);
          const isRed = c.suit === 1 || c.suit === 2;
          return `<div class="card-slot filled ${isRed ? 'red' : 'black'} ${isTarget ? 'target' : ''}" data-slot-g="${group}" data-slot-i="${idx}" title="Click to select, right-click to clear">
            <span>${P.RANKS[c.rank]}</span><span style="font-size:14px;line-height:1;">${P.SUIT_SYM[c.suit]}</span>
          </div>`;
        };

        // Build 4x13 deck grid
        let deckHtml = '';
        for (let s = 0; s < 4; s++) {
          const isRed = s === 1 || s === 2;
          for (let r = 12; r >= 0; r--) {
            const id = s * 13 + r;
            const isUsed = dead.has(id);
            const isOut = outIds.has(id);
            deckHtml += `<button class="mini-card ${isRed ? 'red' : 'black'} ${isUsed ? 'used' : ''} ${isOut ? 'out-card' : ''}" data-cid="${id}" ${isUsed ? 'disabled' : ''} title="${isOut ? 'Improving Out!' : ''}">
              ${P.RANKS[r]}${P.SUIT_SYM[s]}
            </button>`;
          }
        }

        // Build 13x13 villain range matrix if oppMode === 'range'
        let rangeHtml = '';
        if (oppMode === 'range') {
          let cells = '';
          const deadNoKnown = getDeadSet(false);
          const deadRanks = new Set([...deadNoKnown].map(id => id % 13));
          for (let r = 0; r < 13; r++) {
            for (let c = 0; c < 13; c++) {
              const key = P.cellLabel(r, c);
              const sel = rangeSet.has(key);
              const cls = r === c ? 'pair' : (r < c ? 'suited' : '');
              const blocked = sel && (deadRanks.has(12 - r) || deadRanks.has(12 - c));
              cells += `<div class="range-cell ${cls} ${sel ? 'selected' : ''} ${blocked ? 'blocked' : ''}" data-rkey="${key}">${key}</div>`;
            }
          }
          rangeHtml = `
            <div class="rule-box" style="margin:0;padding:9px 10px;">
              <div class="ctrl-row" style="justify-content:space-between;margin-bottom:6px;">
                <div class="rule-box-label" style="margin:0;">Villain 13×13 Hand Range (Drag to paint · underlined = blocked)</div>
                <div style="display:flex;align-items:center;gap:6px;min-width:140px;">
                  <span style="font-family:var(--font-mono);font-size:10.5px;">Top ${rangeTopPct}%</span>
                  <input type="range" id="pk-top-pct" min="2" max="100" value="${rangeTopPct}" style="width:90px;">
                </div>
              </div>
              <div class="ctrl-row" style="gap:5px;margin-bottom:6px;">
                ${Object.keys(P.RANGE_PRESETS).map(name => `<button class="btn btn-sm" data-rpreset="${name}">${name}</button>`).join('')}
                <button class="btn btn-sm" id="pk-range-clear">Clear</button>
              </div>
              <div class="range-matrix" id="pk-range-mat">${cells}</div>
            </div>
          `;
        }

        rightEl.innerHTML = `
          <div class="poker-slots-bar">
            <div class="slot-group">
              <span class="slot-group-label">Hero</span>
              ${slotHtml('hero', 0, hero[0], 'H1')}
              ${slotHtml('hero', 1, hero[1], 'H2')}
            </div>
            <div class="slot-group">
              <span class="slot-group-label">Board</span>
              ${slotHtml('board', 0, board[0], 'F1')}
              ${slotHtml('board', 1, board[1], 'F2')}
              ${slotHtml('board', 2, board[2], 'F3')}
              ${slotHtml('board', 3, board[3], 'T')}
              ${slotHtml('board', 4, board[4], 'R')}
            </div>
            ${oppMode === 'known' ? `
              <div class="slot-group">
                <span class="slot-group-label">Villain</span>
                ${slotHtml('opp', 0, knownOpp[0], 'V1')}
                ${slotHtml('opp', 1, knownOpp[1], 'V2')}
              </div>
            ` : ''}
          </div>

          <div class="ctrl-row" style="justify-content:space-between;">
            <div class="seg-group" id="pk-opp-mode">
              <button class="seg-btn ${oppMode === 'random' ? 'active' : ''}" data-om="random">vs Random</button>
              <button class="seg-btn ${oppMode === 'known' ? 'active' : ''}" data-om="known">vs Known Hand</button>
              <button class="seg-btn ${oppMode === 'range' ? 'active' : ''}" data-om="range">vs Villain Range</button>
            </div>
            <div class="ctrl-row" style="gap:6px;">
              <label style="font-family:var(--font-mono);font-size:11px;">Opponents
                <select class="ledger-select" id="pk-opps">
                  ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<option value="${n}" ${n === numOpponents ? 'selected' : ''}>${n}</option>`).join('')}
                </select>
              </label>
              <input class="ledger-input" id="pk-type" placeholder="Type e.g. AsKh QdJd7s" style="width:160px;">
              <button class="btn btn-sm" id="pk-deal-rand">Random</button>
              <button class="btn btn-sm" id="pk-clear-board">Clear Board</button>
            </div>
          </div>

          <div class="deck-grid" id="pk-deck">${deckHtml}</div>
          ${rangeHtml}
        `;

        // Slot click & right-click clear
        rightEl.querySelectorAll('.card-slot').forEach(el => {
          el.addEventListener('click', () => {
            const g = el.dataset.slotG, idx = +el.dataset.slotI;
            const cur = g === 'hero' ? hero[idx] : g === 'board' ? board[idx] : knownOpp[idx];
            if (activeSlot.group === g && activeSlot.idx === idx && cur !== null) {
              if (g === 'hero') hero[idx] = null;
              else if (g === 'board') board[idx] = null;
              else knownOpp[idx] = null;
              triggerEquity();
            }
            activeSlot = { group: g, idx };
            renderPokerControls();
          });
          el.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            const g = el.dataset.slotG, idx = +el.dataset.slotI;
            if (g === 'hero') hero[idx] = null;
            else if (g === 'board') board[idx] = null;
            else knownOpp[idx] = null;
            activeSlot = { group: g, idx };
            renderPokerControls();
            triggerEquity();
          });
        });

        // Deck clicks
        rightEl.querySelectorAll('.mini-card:not(.used)').forEach(btn => {
          btn.addEventListener('click', () => assignCard(+btn.dataset.cid));
        });

        // Opponent mode
        rightEl.querySelectorAll('#pk-opp-mode .seg-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            oppMode = btn.dataset.om;
            renderPokerControls();
            triggerEquity();
          });
        });

        rightEl.querySelector('#pk-opps').addEventListener('change', (e) => {
          numOpponents = +e.target.value;
          triggerEquity();
        });

        // Keyboard shorthand entry
        rightEl.querySelector('#pk-type').addEventListener('keydown', (e) => {
          if (e.key !== 'Enter') return;
          const ids = P.parseCards(e.target.value);
          if (ids.length >= 2) {
            hero = [ids[0], ids[1]];
            board = [ids[2] ?? null, ids[3] ?? null, ids[4] ?? null, ids[5] ?? null, ids[6] ?? null];
            e.target.value = '';
            renderPokerControls();
            triggerEquity();
          }
        });

        rightEl.querySelector('#pk-deal-rand').addEventListener('click', () => {
          const d = Array.from({ length: 52 }, (_, i) => i).sort(() => Math.random() - 0.5);
          hero = [d[0], d[1]];
          board = [d[2], d[3], d[4], null, null];
          knownOpp = [d[5], d[6]];
          renderPokerControls();
          triggerEquity();
        });

        rightEl.querySelector('#pk-clear-board').addEventListener('click', () => {
          board = [null, null, null, null, null];
          activeSlot = { group: 'board', idx: 0 };
          renderPokerControls();
          triggerEquity();
        });

        // Range matrix interactions
        if (oppMode === 'range') {
          const mat = rightEl.querySelector('#pk-range-mat');
          mat.addEventListener('pointerdown', (e) => {
            const cell = e.target.closest('.range-cell');
            if (!cell) return;
            const key = cell.dataset.rkey;
            painting = !rangeSet.has(key);
            if (painting) rangeSet.add(key); else rangeSet.delete(key);
            cell.classList.toggle('selected', painting);
          });
          mat.addEventListener('pointerover', (e) => {
            if (painting === null) return;
            const cell = e.target.closest('.range-cell');
            if (!cell) return;
            const key = cell.dataset.rkey;
            if (painting) rangeSet.add(key); else rangeSet.delete(key);
            cell.classList.toggle('selected', painting);
          });
          rightEl.querySelector('#pk-top-pct').addEventListener('input', (e) => {
            rangeTopPct = +e.target.value;
            rangeSet = P.getTopPctRange(rangeTopPct);
            renderPokerControls();
            triggerEquity();
          });
          rightEl.querySelectorAll('[data-rpreset]').forEach(btn => {
            btn.addEventListener('click', () => {
              rangeSet = P.RANGE_PRESETS[btn.dataset.rpreset]();
              renderPokerControls();
              triggerEquity();
            });
          });
          rightEl.querySelector('#pk-range-clear').addEventListener('click', () => {
            rangeSet = new Set(['AA']);
            renderPokerControls();
            triggerEquity();
          });
        }
      }

      renderPokerControls();
      triggerEquity();

      // Felt Stage: Dealt Engraved Cards + Live Converging Equity Bar with Error Whiskers
      Stage.onFrame = (t, ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        flipAnim = Math.min(1, flipAnim + (Odds.REDUCED_MOTION ? 1 : 0.08));

        const cardW = Math.min(58, w * 0.095);
        const cardH = cardW * 1.4;
        const yHero = h * 0.42;

        // Hero cards on left
        ctx.fillStyle = 'rgba(232,226,207,0.75)';
        ctx.font = '600 10px "Courier Prime", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('YOUR HAND', w * 0.16, yHero - cardH * 0.65);

        for (let i = 0; i < 2; i++) {
          const cObj = hero[i] != null ? P.cardToObj(hero[i]) : null;
          Odds.Engrave.card(ctx, w * 0.16 + (i - 0.5) * (cardW + 8), yHero, cardW, cardH, cObj, flipAnim, `H${i + 1}`);
        }

        // Community Board in center-right
        const boardX = w * 0.61;
        ctx.fillStyle = 'rgba(232,226,207,0.75)';
        ctx.fillText('COMMUNITY BOARD', boardX, yHero - cardH * 0.65);
        const labels = ['FLOP', 'FLOP', 'FLOP', 'TURN', 'RIVER'];
        for (let i = 0; i < 5; i++) {
          const cObj = board[i] != null ? P.cardToObj(board[i]) : null;
          const cx = boardX + (i - 2) * (cardW + 7);
          Odds.Engrave.card(ctx, cx, yHero, cardW, cardH, cObj, flipAnim, labels[i]);
        }

        // Bottom Equity Bar on the felt
        const barX = 28, barY = h - 54, barW = w - 56, barH = 22;
        const tot = eqResult.trials || 1;
        const wp = eqResult.trials ? eqResult.wins / tot : 0;
        const tp = eqResult.trials ? eqResult.ties / tot : 0;
        const lp = eqResult.trials ? eqResult.losses / tot : 0;

        ctx.fillStyle = 'rgba(12, 28, 20, 0.72)';
        ctx.fillRect(barX, barY, barW, barH);

        // Win (brass), Tie (chalk), Lose (oxblood)
        ctx.fillStyle = '#B08A3E';
        ctx.fillRect(barX, barY, barW * wp, barH);
        ctx.fillStyle = '#E8E2CF';
        ctx.fillRect(barX + barW * wp, barY, barW * tp, barH);
        ctx.fillStyle = '#8C2B23';
        ctx.fillRect(barX + barW * (wp + tp), barY, barW * lp, barH);

        ctx.strokeStyle = '#D4B26A';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(barX, barY, barW, barH);

        // Error whisker for Monte Carlo CI
        if (!eqResult.exact && eqResult.trials > 10) {
          const eq = wp + tp * 0.5;
          const ci = 1.96 * Math.sqrt((eq * (1 - eq)) / eqResult.trials);
          const cx = barX + barW * eq;
          const cw = barW * ci;
          ctx.strokeStyle = '#1E1B16';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx - cw, barY + barH / 2);
          ctx.lineTo(cx + cw, barY + barH / 2);
          ctx.stroke();
        }

        ctx.fillStyle = '#E8E2CF';
        ctx.font = '700 11px "Courier Prime", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`EQUITY ${M.formatPct(wp + tp * 0.5, 1)}  (WIN ${M.formatPct(wp, 1)} · TIE ${M.formatPct(tp, 1)})`, barX, barY - 8);
        ctx.textAlign = 'right';
        ctx.fillText(oppMode === 'range' ? `VS ${numOpponents} OPP (RANGE)` : oppMode === 'known' ? `VS KNOWN HAND` : `VS ${numOpponents} RANDOM`, barX + barW, barY - 8);
      };

      return () => {
        Stage.onFrame = null;
        window.removeEventListener('pointerup', onWindowPointerUp);
      };
    }
  };

  Odds.Chapters.push(NotationChapter, CoinsChapter, DiceChapter, PokerChapter);
})(window.Odds);
