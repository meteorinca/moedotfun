/* ==========================================================================
   THE ODDS — Chapters V–X
   V.   Switch or Keep ("The Goat Behind the Door" — Monty Hall & Bayes)
   VI.  Birthday Room ("The Paradox")
   VII. Galton Board & CLT ("The Bell Emerges")
   VIII.Lottery & Long Shots ("Measures of Unlikely")
   IX.  Gambler's Ruin ("Bankroll & House Edge")
   X.   Prisoner's Dilemma ("Tit for Tat & Trust")
   ========================================================================== */

window.Odds = window.Odds || {};
window.Odds.Chapters = window.Odds.Chapters || [];

(function (Odds) {
  'use strict';

  const M = Odds.Math;
  const T = Odds.Typeset;
  const GT = Odds.GameTheory;

  /* ========================================================================
     CHAPTER V — SWITCH OR KEEP ("The Goat Behind the Door")
     ======================================================================== */

  const MontyChapter = {
    id: 'monty',
    num: 'V',
    short: 'Doors',
    title: 'The Goat Behind the Door',
    sub: 'Why Always Switching doubles your odds — and how conditional information rewires chance.',
    mount(leftEl, rightEl, Stage) {
      Stage.setFeltHeight('');
      let subMode = 'monty'; // 'monty' | 'bayes'
      let nDoors = 3;
      let cluelessHost = false;

      // Interactive game state (for 3 doors, or generalized N doors)
      let prizeDoor = Math.floor(Math.random() * 3);
      let pickedDoor = -1;
      let openedDoors = new Set();
      let phase = 'pick'; // 'pick' | 'decide' | 'reveal'
      let lastOutcome = '';
      let stats = { switchW: 0, switchN: 0, keepW: 0, keepN: 0, randW: 0, randN: 0 };

      // Bayes medical test state
      let prevPct = 1.0, sensPct = 95, specPct = 95;
      let smoothPost = 0.161;

      function resetRound() {
        prizeDoor = Math.floor(Math.random() * nDoors);
        pickedDoor = -1;
        openedDoors = new Set();
        phase = 'pick';
        lastOutcome = '';
      }

      function pickDoor(idx) {
        if (phase !== 'pick') { resetRound(); return; }
        pickedDoor = idx;
        openedDoors = new Set();
        // Host opens N - 2 goat doors (leaving player's pick + 1 other closed door)
        const candidates = [];
        for (let i = 0; i < nDoors; i++) {
          if (i !== pickedDoor && i !== prizeDoor) candidates.push(i);
        }
        // Shuffle candidates
        for (let i = candidates.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
        }
        // If player picked prize, leave 1 random goat closed; if player picked goat, open all other goats
        const toOpen = nDoors - 2;
        for (let i = 0; i < toOpen && i < candidates.length; i++) openedDoors.add(candidates[i]);
        phase = 'decide';
        updateRightStrip();
      }

      function resolveChoice(doSwitch) {
        if (phase !== 'decide') return;
        let finalDoor = pickedDoor;
        if (doSwitch) {
          for (let i = 0; i < nDoors; i++) {
            if (i !== pickedDoor && !openedDoors.has(i)) { finalDoor = i; break; }
          }
        }
        const won = finalDoor === prizeDoor;
        if (doSwitch) { stats.switchN++; if (won) stats.switchW++; }
        else { stats.keepN++; if (won) stats.keepW++; }
        pickedDoor = finalDoor;
        phase = 'reveal';
        lastOutcome = won
          ? `WON THE PRIZE (${doSwitch ? 'Switched' : 'Kept'})!`
          : `GOAT! (${doSwitch ? 'Switched' : 'Kept'})`;
        updateRightStrip();
      }

      function runTrials(count) {
        for (let t = 0; t < count; t++) {
          const prize = Math.floor(Math.random() * nDoors);
          const pick = Math.floor(Math.random() * nDoors);

          if (!cluelessHost) {
            // Standard Monty: host knows where prize is & always opens N-2 goats
            const keepWin = (pick === prize);
            const switchWin = !keepWin;
            const randWin = Math.random() < 0.5 ? switchWin : keepWin;
            stats.keepN++; if (keepWin) stats.keepW++;
            stats.switchN++; if (switchWin) stats.switchW++;
            stats.randN++; if (randWin) stats.randW++;
          } else {
            // Clueless Monty: opens N-2 random other doors; condition on none revealing the prize
            const others = [];
            for (let i = 0; i < nDoors; i++) if (i !== pick) others.push(i);
            // Pick 1 remaining door uniformly among others
            const remaining = others[Math.floor(Math.random() * others.length)];
            // Host accidentally revealed prize unless prize is pick or remaining
            if (prize === pick || prize === remaining) {
              const keepWin = (pick === prize);
              const switchWin = (remaining === prize);
              const randWin = Math.random() < 0.5 ? switchWin : keepWin;
              stats.keepN++; if (keepWin) stats.keepW++;
              stats.switchN++; if (switchWin) stats.switchW++;
              stats.randN++; if (randWin) stats.randW++;
            }
          }
        }
        updateRightStrip();
      }

      const renderLeft = () => {
        const pSwitch = cluelessHost ? 0.5 : (nDoors - 1) / nDoors;
        const pKeep = cluelessHost ? 0.5 : 1 / nDoors;

        if (subMode === 'bayes') {
          const prev = prevPct / 100, sens = sensPct / 100, spec = specPct / 100;
          const tp = prev * sens;
          const fp = (1 - prev) * (1 - spec);
          const post = (tp + fp) > 0 ? tp / (tp + fp) : 0;
          leftEl.innerHTML = `
            <div class="chapter-kicker">Chapter V &middot; Bayes’ Theorem</div>
            <h1 class="chapter-title">The Base-Rate Trap</h1>
            <p class="chapter-sub">Why a 95% accurate test on a rare condition is mostly false alarms.</p>
            <div class="rule-box">
              <div class="rule-box-label">Bayes’ Rule</div>
              ${T.display(`${T.cond('Sick', '+')} = ${T.htmlFrac(`${T.cond('+', 'Sick')} &middot; ${T.prob('Sick')}`, `${T.prob('+')}`)} = ${T.accent(M.formatPct(post, 1))}`)}
              <p class="rule-prose">Out of <strong>1,000</strong> people: <strong>${(prev * 1000).toFixed(1)}</strong> are sick (catching <strong>${(tp * 1000).toFixed(1)}</strong> true positives), while <strong>${((1 - prev) * 1000).toFixed(1)}</strong> are healthy — generating <strong>${(fp * 1000).toFixed(1)}</strong> false positives.</p>
              <div class="margin-note">Even when you test positive, the chance you are actually sick is only <strong>${M.formatPct(post, 1)}</strong>.</div>
            </div>
          `;
          return;
        }

        leftEl.innerHTML = `
          <div class="chapter-kicker">Chapter V &middot; Conditional Probability</div>
          <h1 class="chapter-title">${this.title}</h1>
          <p class="chapter-sub">${this.sub}</p>

          <div class="rule-box">
            <div class="rule-box-label">${cluelessHost ? 'Clueless Host (No Information)' : `Standard Monty Hall (${nDoors} Doors)`}</div>
            ${T.display(`${T.prob('Win | Switch')} = ${T.htmlFrac(cluelessHost ? '1' : `${nDoors - 1}`, cluelessHost ? '2' : `${nDoors}`)} = ${T.accent(M.formatPct(pSwitch, 1))}`)}
            <div style="margin-top:4px;">
              ${T.display(`${T.prob('Win | Keep')} = ${T.htmlFrac('1', cluelessHost ? '2' : `${nDoors}`)} = ${T.brass(M.formatPct(pKeep, 1))}`)}
            </div>
            <div style="margin-top:8px;display:flex;align-items:center;justify-content:space-between;">
              <span class="rule-prose" style="margin:0;font-size:13.5px;">Optimal Verdict:</span>
              <span class="ink-stamp ${cluelessHost ? 'brass' : 'call'}">${cluelessHost ? '50 / 50 TIE' : 'ALWAYS SWITCH'}</span>
            </div>
          </div>

          <div class="rule-box">
            <div class="rule-box-label">Why Switching Wins ${nDoors - 1}/${nDoors} (3-Branch Proof)</div>
            <p class="rule-prose" style="font-size:13.5px;">
              Your initial door only has a <strong>1/${nDoors}</strong> chance of holding the prize. The remaining <strong>${nDoors - 1} doors</strong> collectively hold <strong>${nDoors - 1}/${nDoors}</strong> of the probability.
              When the knowledgeable host opens <strong>${nDoors - 2} goats</strong>, all <strong>${nDoors - 1}/${nDoors}</strong> concentrates onto the single unopened door!
            </p>
            <svg viewBox="0 0 320 96" style="width:100%;height:auto;margin-top:4px;">
              <g font-family="Courier Prime, monospace" font-size="10.5" fill="#1E1B16">
                <line x1="12" y1="48" x2="96" y2="18" stroke="#B08A3E" stroke-width="1.5"/>
                <line x1="12" y1="48" x2="96" y2="48" stroke="#8C2B23" stroke-width="1.5"/>
                <line x1="12" y1="48" x2="96" y2="78" stroke="#8C2B23" stroke-width="1.5"/>
                <text x="102" y="21">Pick Prize (1/3) → Keep WINS · Switch loses</text>
                <text x="102" y="51" fill="#8C2B23" font-weight="700">Pick Goat A (1/3) → Host shows B · Switch WINS</text>
                <text x="102" y="81" fill="#8C2B23" font-weight="700">Pick Goat B (1/3) → Host shows A · Switch WINS</text>
              </g>
            </svg>
            <div class="margin-note">
              Try sliding the door count up to <strong>100 doors</strong> on the right: you pick 1, host reveals 98 goats — would you ever keep your 1% door over the 99% door?
            </div>
          </div>
        `;
      }

      function renderRight() {
        if (subMode === 'bayes') {
          const prev = prevPct / 100, sens = sensPct / 100, spec = specPct / 100;
          const total = 500; // 500 clean icons (25x20) scaled to represent 1,000
          const nSick = Math.round(total * prev);
          const nTP = Math.round(nSick * sens);
          const nFN = nSick - nTP;
          const nFP = Math.round((total - nSick) * (1 - spec));
          let dots = '';
          for (let i = 0; i < total; i++) {
            let cls = '';
            if (i < nTP) cls = 'tp';
            else if (i < nTP + nFN) cls = 'fn';
            else if (i < nTP + nFN + nFP) cls = 'fp';
            dots += `<span class="bayes-dot ${cls}"></span>`;
          }
          rightEl.innerHTML = `
            <div class="ctrl-row" style="justify-content:space-between;">
              <div class="seg-group">
                <button class="seg-btn" id="mh-tab-m">Goat Behind Door</button>
                <button class="seg-btn active" id="mh-tab-b">Bayes Medical Test</button>
              </div>
              <div style="font-family:var(--font-mono);font-size:11px;color:var(--ink-muted);">
                <span style="color:var(--oxblood);">● True Pos</span> &nbsp;
                <span style="color:var(--brass-dark);">● False Pos</span> &nbsp;
                <span style="color:var(--felt);">● Missed</span>
              </div>
            </div>
            <div class="ctrl-row">
              <div class="ctrl-group" style="flex:1;">
                <div class="ctrl-label"><span>Prevalence</span><strong>${prevPct.toFixed(1)}%</strong></div>
                <input type="range" id="by-prev" min="0.2" max="20" step="0.2" value="${prevPct}">
              </div>
              <div class="ctrl-group" style="flex:1;">
                <div class="ctrl-label"><span>Sensitivity</span><strong>${sensPct}%</strong></div>
                <input type="range" id="by-sens" min="50" max="99" value="${sensPct}">
              </div>
              <div class="ctrl-group" style="flex:1;">
                <div class="ctrl-label"><span>Specificity</span><strong>${specPct}%</strong></div>
                <input type="range" id="by-spec" min="50" max="99" value="${specPct}">
              </div>
            </div>
            <div class="bayes-grid">${dots}</div>
          `;
          rightEl.querySelector('#mh-tab-m').addEventListener('click', () => {
            subMode = 'monty';
            Stage.setMode('felt');
            renderLeft();
            renderRight();
          });
          rightEl.querySelector('#by-prev').addEventListener('input', (e) => { prevPct = +e.target.value; renderLeft(); renderRight(); });
          rightEl.querySelector('#by-sens').addEventListener('input', (e) => { sensPct = +e.target.value; renderLeft(); renderRight(); });
          rightEl.querySelector('#by-spec').addEventListener('input', (e) => { specPct = +e.target.value; renderLeft(); renderRight(); });
          return;
        }

        rightEl.innerHTML = `
          <div class="ctrl-row" style="justify-content:space-between;">
            <div class="seg-group">
              <button class="seg-btn active" id="mh-tab-m">Goat Behind Door</button>
              <button class="seg-btn" id="mh-tab-b">Bayes Medical Test</button>
            </div>
            <div class="seg-group">
              <button class="seg-btn ${!cluelessHost ? 'active' : ''}" id="mh-host-std">Standard Host</button>
              <button class="seg-btn ${cluelessHost ? 'active' : ''}" id="mh-host-clue">Clueless Host</button>
            </div>
          </div>

          <div class="ctrl-row">
            <div class="ctrl-group" style="flex:1;min-width:160px;">
              <div class="ctrl-label"><span>Number of Doors</span><strong id="mh-n-val">${nDoors} Doors</strong></div>
              <input type="range" id="mh-n" min="3" max="100" value="${nDoors}">
            </div>
            <div class="ctrl-row" style="gap:6px;">
              <button class="btn btn-primary" id="mh-switch-btn" ${phase !== 'decide' ? 'disabled' : ''}>Switch Door</button>
              <button class="btn btn-oxblood" id="mh-keep-btn" ${phase !== 'decide' ? 'disabled' : ''}>Keep Door</button>
              <button class="btn btn-sm" id="mh-new-btn">New Round</button>
            </div>
          </div>

          <div class="ctrl-row" style="gap:6px;">
            <button class="btn btn-sm btn-brass" id="mh-run-100">Simulate +100</button>
            <button class="btn btn-sm btn-brass" id="mh-run-10k">Simulate +10,000</button>
            <button class="btn btn-sm" id="mh-reset-stats">Reset Tallies</button>
            <span id="mh-status" style="font-family:var(--font-mono);font-size:12px;color:var(--oxblood);font-weight:700;margin-left:auto;"></span>
          </div>

          <div class="ledger-strip" id="mh-strip"></div>
        `;

        rightEl.querySelector('#mh-tab-b').addEventListener('click', () => {
          subMode = 'bayes';
          Stage.setMode('bayes');
          renderLeft();
          renderRight();
        });
        rightEl.querySelector('#mh-host-std').addEventListener('click', () => {
          cluelessHost = false; stats = { switchW: 0, switchN: 0, keepW: 0, keepN: 0, randW: 0, randN: 0 };
          renderLeft(); renderRight();
        });
        rightEl.querySelector('#mh-host-clue').addEventListener('click', () => {
          cluelessHost = true; stats = { switchW: 0, switchN: 0, keepW: 0, keepN: 0, randW: 0, randN: 0 };
          renderLeft(); renderRight();
        });
        rightEl.querySelector('#mh-n').addEventListener('input', (e) => {
          nDoors = +e.target.value;
          stats = { switchW: 0, switchN: 0, keepW: 0, keepN: 0, randW: 0, randN: 0 };
          resetRound(); renderLeft(); renderRight();
        });
        rightEl.querySelector('#mh-switch-btn').addEventListener('click', () => { resolveChoice(true); renderRight(); });
        rightEl.querySelector('#mh-keep-btn').addEventListener('click', () => { resolveChoice(false); renderRight(); });
        rightEl.querySelector('#mh-new-btn').addEventListener('click', () => { resetRound(); renderRight(); });
        rightEl.querySelector('#mh-run-100').addEventListener('click', () => runTrials(100));
        rightEl.querySelector('#mh-run-10k').addEventListener('click', () => runTrials(10000));
        rightEl.querySelector('#mh-reset-stats').addEventListener('click', () => {
          stats = { switchW: 0, switchN: 0, keepW: 0, keepN: 0, randW: 0, randN: 0 };
          updateRightStrip();
        });

        updateRightStrip();
      }

      function updateRightStrip() {
        const strip = rightEl.querySelector('#mh-strip');
        if (!strip) return;
        const swRate = stats.switchN ? stats.switchW / stats.switchN : null;
        const kpRate = stats.keepN ? stats.keepW / stats.keepN : null;
        const rdRate = stats.randN ? stats.randW / stats.randN : null;
        strip.innerHTML = `
          <div class="ledger-cell"><span class="ledger-cell-label">Always Switch</span><span class="ledger-cell-val felt">${swRate !== null ? M.formatPct(swRate, 1) : '—'}</span></div>
          <div class="ledger-cell"><span class="ledger-cell-label">Always Keep</span><span class="ledger-cell-val oxblood">${kpRate !== null ? M.formatPct(kpRate, 1) : '—'}</span></div>
          <div class="ledger-cell"><span class="ledger-cell-label">Random 50/50</span><span class="ledger-cell-val brass">${rdRate !== null ? M.formatPct(rdRate, 1) : '—'}</span></div>
          <div class="ledger-cell"><span class="ledger-cell-label">Simulated Trials</span><span class="ledger-cell-val">${Math.max(stats.switchN, stats.keepN).toLocaleString()}</span></div>
        `;
        const st = rightEl.querySelector('#mh-status');
        if (st) {
          st.textContent = phase === 'pick'
            ? 'Click any door on the felt to choose.'
            : phase === 'decide'
              ? `Host revealed ${openedDoors.size} goat${openedDoors.size > 1 ? 's' : ''}! Switch or Keep?`
              : lastOutcome;
        }
        const swBtn = rightEl.querySelector('#mh-switch-btn');
        const kpBtn = rightEl.querySelector('#mh-keep-btn');
        if (swBtn) swBtn.disabled = phase !== 'decide';
        if (kpBtn) kpBtn.disabled = phase !== 'decide';
      }

      // Pointer click handler on felt canvas to pick doors directly
      const onCanvasClick = (e) => {
        if (subMode !== 'monty') return;
        const r = Stage.canvas2d.getBoundingClientRect();
        const mx = e.clientX - r.left;
        const my = e.clientY - r.top;
        if (phase === 'reveal') { resetRound(); renderRight(); return; }
        if (nDoors <= 5) {
          const w = Stage.width, h = Stage.height;
          const dw = Math.min(92, (w - 90) / nDoors - 14);
          const dh = Math.min(148, h * 0.56);
          const gap = 18;
          const totalW = nDoors * dw + (nDoors - 1) * gap;
          const startX = (w - totalW) / 2;
          const topY = 46;
          for (let i = 0; i < nDoors; i++) {
            const dx = startX + i * (dw + gap);
            if (mx >= dx && mx <= dx + dw && my >= topY && my <= topY + dh) {
              if (phase === 'pick') { pickDoor(i); renderRight(); }
              else if (phase === 'decide' && !openedDoors.has(i)) {
                resolveChoice(i !== pickedDoor);
                renderRight();
              }
              break;
            }
          }
        } else {
          // Many-door grid click -> pick door 0 or switch
          if (phase === 'pick') { pickDoor(0); renderRight(); }
          else if (phase === 'decide') { resolveChoice(true); renderRight(); }
        }
      };
      Stage.canvas2d.addEventListener('click', onCanvasClick);

      renderLeft();
      renderRight();

      Stage.onFrame = (t, ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);

        if (subMode === 'bayes') {
          if (Stage.mode !== 'bayes') Stage.setMode('bayes');
          const prev = prevPct / 100, sens = sensPct / 100, spec = specPct / 100;
          const tp = prev * sens, fp = (1 - prev) * (1 - spec);
          const post = (tp + fp) > 0 ? tp / (tp + fp) : 0;
          smoothPost += (post - smoothPost) * (Odds.REDUCED_MOTION ? 1 : 0.12);
          Stage.setShaderParam(smoothPost, tp + fp, 0, 0);

          // Crisp minimal territory overlays on top of the WebGL2 Bayesian territory partition
          ctx.fillStyle = 'rgba(14, 28, 20, 0.72)';
          ctx.fillRect(18, 12, w - 36, 26);
          ctx.strokeStyle = 'rgba(212, 178, 106, 0.55)';
          ctx.lineWidth = 1;
          ctx.strokeRect(18, 12, w - 36, 26);

          ctx.fillStyle = '#FDF9EE';
          ctx.font = '700 10.5px "Courier Prime", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`BAYESIAN POSITIVE-TEST TERRITORIES  ·  P(+ TEST) = ${M.formatPct(tp + fp, 1)} OF POPULATION`, w / 2, 25);

          // Floating engraved territory badges anchored inside each live territory
          const drawBadge = (cx, cy, title, val, bg, border) => {
            const bw = 152, bh = 46;
            const x = Math.max(24 + bw / 2, Math.min(w - 24 - bw / 2, cx));
            ctx.fillStyle = bg;
            ctx.strokeStyle = border;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.roundRect(x - bw / 2, cy - bh / 2, bw, bh, 3);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#FDF9EE';
            ctx.font = '700 10px "Courier Prime", monospace';
            ctx.fillText(title, x, cy - 9);
            ctx.font = '700 15px "Playfair Display SC", serif';
            ctx.fillText(val, x, cy + 10);
          };

          const splitX = 28 + (w - 56) * smoothPost;
          if (post >= 0.04) {
            drawBadge(Math.max(96, splitX * 0.5), h * 0.50, 'TRULY SICK P(S|+)', M.formatPct(post, 1), 'rgba(92, 26, 21, 0.84)', '#E8C5B8');
          }
          if (1 - post >= 0.04) {
            drawBadge(Math.min(w - 96, splitX + (w - splitX) * 0.5), h * 0.50, 'FALSE ALARM P(H|+)', M.formatPct(1 - post, 1), 'rgba(30, 27, 22, 0.78)', '#D4B26A');
          }

          ctx.fillStyle = 'rgba(14, 28, 20, 0.76)';
          ctx.fillRect(18, h - 36, w - 36, 24);
          ctx.fillStyle = '#E8E2CF';
          ctx.font = 'italic 13px "Spectral", serif';
          ctx.fillText(`Out of every 100 positive results, ~${Math.round(post * 100)} are truly sick and ~${100 - Math.round(post * 100)} are false alarms.`, w / 2, h - 24);
          ctx.textBaseline = 'alphabetic';
          return;
        }
        if (Stage.mode !== 'felt') Stage.setMode('felt');

        // Draw Monty Hall Parlor Doors on Felt
        if (nDoors <= 5) {
          const dw = Math.min(92, (w - 90) / nDoors - 14);
          const dh = Math.min(148, h * 0.54);
          const gap = 18;
          const totalW = nDoors * dw + (nDoors - 1) * gap;
          const startX = (w - totalW) / 2;
          const topY = 42;

          for (let i = 0; i < nDoors; i++) {
            const dx = startX + i * (dw + gap);
            const isOpen = openedDoors.has(i) || phase === 'reveal';
            const isPicked = i === pickedDoor;
            const isPrize = i === prizeDoor;

            // Door arch frame
            ctx.save();
            ctx.fillStyle = isOpen ? '#10261C' : '#3C2719';
            ctx.strokeStyle = isPicked ? '#D4B26A' : 'rgba(212,178,106,0.55)';
            ctx.lineWidth = isPicked ? 3 : 1.4;
            ctx.beginPath();
            ctx.roundRect(dx, topY, dw, dh, [dw * 0.45, dw * 0.45, 2, 2]);
            ctx.fill();
            ctx.stroke();

            if (isOpen) {
              // Revealed interior: Engraved Goat or Brass Prize
              ctx.fillStyle = isPrize ? '#D4B26A' : '#E8E2CF';
              ctx.font = `700 ${isPrize ? 28 : 26}px Georgia, serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(isPrize ? '♛' : '🐐', dx + dw / 2, topY + dh * 0.46);
              ctx.font = '700 10.5px "Courier Prime", monospace';
              ctx.fillStyle = isPrize ? '#D4B26A' : '#C9493E';
              ctx.fillText(isPrize ? 'PRIZE' : 'GOAT', dx + dw / 2, topY + dh * 0.72);
            } else {
              // Closed engraved parlor panel + brass knocker
              ctx.strokeStyle = 'rgba(212,178,106,0.38)';
              ctx.lineWidth = 1;
              ctx.strokeRect(dx + 10, topY + 34, dw - 20, dh - 48);
              ctx.fillStyle = '#D4B26A';
              ctx.beginPath();
              ctx.arc(dx + dw - 16, topY + dh * 0.56, 4, 0, Math.PI * 2);
              ctx.fill();

              ctx.fillStyle = '#E8E2CF';
              ctx.font = '700 15px "Playfair Display SC", serif';
              ctx.textAlign = 'center';
              ctx.fillText(`DOOR ${i + 1}`, dx + dw / 2, topY + 26);

              if (phase === 'decide' && !isPicked) {
                ctx.fillStyle = '#D4B26A';
                ctx.font = '700 10px "Courier Prime", monospace';
                ctx.fillText(`SWITCH (${M.formatPct(cluelessHost ? 0.5 : (nDoors - 1) / nDoors, 0)})`, dx + dw / 2, topY + dh - 14);
              } else if (isPicked) {
                ctx.fillStyle = '#E8C5B8';
                ctx.font = '700 10px "Courier Prime", monospace';
                ctx.fillText(`YOUR PICK (${M.formatPct(cluelessHost ? 0.5 : 1 / nDoors, 0)})`, dx + dw / 2, topY + dh - 14);
              }
            }
            ctx.restore();
          }
        } else {
          // N-Door Grid (6 to 100 doors!) — instant intuition builder
          const cols = Math.min(20, Math.ceil(Math.sqrt(nDoors * 2.2)));
          const rows = Math.ceil(nDoors / cols);
          const cw = Math.min(24, (w - 64) / cols);
          const ch = Math.min(26, (h - 115) / rows);
          const sx = (w - cols * cw) / 2;
          const sy = 36;
          for (let i = 0; i < nDoors; i++) {
            const c = i % cols, r = Math.floor(i / cols);
            const x = sx + c * cw, y = sy + r * ch;
            const isOpen = openedDoors.has(i) || phase === 'reveal';
            const isPick = i === pickedDoor;
            const isPrize = i === prizeDoor;
            ctx.fillStyle = isOpen
              ? (isPrize ? '#D4B26A' : 'rgba(140,43,35,0.35)')
              : (isPick ? '#8C2B23' : '#B08A3E');
            ctx.fillRect(x + 1.5, y + 1.5, cw - 3, ch - 3);
            if (!isOpen && !isPick && phase === 'decide') {
              ctx.strokeStyle = '#FDF9EE';
              ctx.lineWidth = 1.5;
              ctx.strokeRect(x + 1.5, y + 1.5, cw - 3, ch - 3);
            }
          }
          ctx.fillStyle = '#E8E2CF';
          ctx.font = '600 11px "Courier Prime", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`${nDoors} DOORS — CLICK STAGE TO PICK 1 & WATCH HOST ELIMINATE ${nDoors - 2} GOATS`, w / 2, 22);
        }

        // Bottom comparison bars: Always Switch vs Always Keep convergence
        const barY = h - 78, barX = 40, barW = w - 80;
        const swP = stats.switchN ? stats.switchW / stats.switchN : (cluelessHost ? 0.5 : (nDoors - 1) / nDoors);
        const kpP = stats.keepN ? stats.keepW / stats.keepN : (cluelessHost ? 0.5 : 1 / nDoors);

        ctx.fillStyle = 'rgba(12, 28, 20, 0.72)';
        ctx.fillRect(barX, barY, barW, 18);
        ctx.fillStyle = '#B08A3E';
        ctx.fillRect(barX, barY, barW * swP, 18);
        ctx.strokeStyle = '#E8E2CF';
        ctx.lineWidth = 1;
        ctx.strokeRect(barX, barY, barW, 18);
        ctx.fillStyle = '#FDF9EE';
        ctx.font = '700 10.5px "Courier Prime", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`ALWAYS SWITCH: ${M.formatPct(swP, 1)}`, barX + 6, barY + 12.5);

        ctx.fillStyle = 'rgba(12, 28, 20, 0.72)';
        ctx.fillRect(barX, barY + 26, barW, 18);
        ctx.fillStyle = '#8C2B23';
        ctx.fillRect(barX, barY + 26, barW * kpP, 18);
        ctx.strokeStyle = '#E8E2CF';
        ctx.strokeRect(barX, barY + 26, barW, 18);
        ctx.fillStyle = '#FDF9EE';
        ctx.fillText(`ALWAYS KEEP:   ${M.formatPct(kpP, 1)}`, barX + 6, barY + 38.5);
      };

      return () => {
        Stage.onFrame = null;
        Stage.setMode('felt');
        Stage.canvas2d.removeEventListener('click', onCanvasClick);
      };
    }
  };

  /* ========================================================================
     CHAPTER VI — BIRTHDAY ROOM ("The Paradox")
     ======================================================================== */

  const BirthdayChapter = {
    id: 'birthday',
    num: 'VI',
    short: 'Birthday',
    title: 'The Birthday Paradox',
    sub: 'Pairwise collisions grow quadratically — why 23 strangers clear 50%.',
    mount(leftEl, rightEl, Stage) {
      Stage.setFeltHeight('');
      let n = 23, days = 365;
      let samplePins = [];
      let collisions = [];
      let simTrials = 0, simHits = 0;

      function dealRoom() {
        samplePins = [];
        const seen = new Map();
        collisions = [];
        for (let i = 0; i < n; i++) {
          const d = Math.floor(Math.random() * days);
          samplePins.push({ day: d, idx: i });
          if (seen.has(d)) collisions.push([seen.get(d), i, d]);
          else seen.set(d, i);
        }
        simTrials++;
        if (collisions.length > 0) simHits++;
        updateStrip();
      }

      function simMany(k) {
        for (let t = 0; t < k; t++) {
          const s = new Set();
          let hit = false;
          for (let i = 0; i < n; i++) {
            const d = Math.floor(Math.random() * days);
            if (s.has(d)) { hit = true; break; }
            s.add(d);
          }
          simTrials++;
          if (hit) simHits++;
        }
        dealRoom();
      }

      const renderLeft = () => {
        const pCol = M.birthdayCollisionProb(n, days);
        const pairs = (n * (n - 1)) / 2;
        const n50 = Math.ceil(0.5 + Math.sqrt(0.25 + 2 * days * Math.LN2));
        leftEl.innerHTML = `
          <div class="chapter-kicker">Chapter VI &middot; Collision Counting</div>
          <h1 class="chapter-title">${this.title}</h1>
          <p class="chapter-sub">${this.sub}</p>

          <div class="rule-box">
            <div class="rule-box-label">Complement Formula (${n} Guests, ${days} Slots)</div>
            ${T.display(`${T.prob('shared')} = 1 &minus; ${T.htmlFrac(`${days}!`, `${days}<sup>${n}</sup>(${days}&minus;${n})!`)} = ${T.accent(M.formatPct(pCol, 2))}`)}
            <p class="rule-prose">Rather than checking ${n} dates against <em>your</em> birthday, you are comparing all <strong>C(${n}, 2) = ${pairs.toLocaleString()}</strong> distinct pairs in the room.</p>
            <div class="margin-note">For ${days} possible buckets, the 50% threshold arrives at just <strong>n = ${n50}</strong> guests.</div>
          </div>

          <table class="ledger-table">
            <thead><tr><th>Room Size</th><th class="num">Pairs C(n,2)</th><th class="num">P(Match)</th></tr></thead>
            <tbody>
              ${[10, 20, 23, 30, 50, 70].map(sz => `
                <tr style="${sz === n ? 'background:rgba(176,138,62,0.18);font-weight:700;' : ''}">
                  <td>${sz} people</td>
                  <td class="num">${(sz * (sz - 1) / 2).toLocaleString()}</td>
                  <td class="num">${M.formatPct(M.birthdayCollisionProb(sz, days), 2)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `;
      }

      rightEl.innerHTML = `
        <div class="ctrl-row">
          <div class="ctrl-group" style="flex:1;min-width:150px;">
            <div class="ctrl-label"><span>People in Room n</span><strong id="bd-n-val">${n}</strong></div>
            <input type="range" id="bd-n" min="2" max="100" value="${n}">
          </div>
          <div class="seg-group" id="bd-days">
            <button class="seg-btn active" data-d="365">365 Days</button>
            <button class="seg-btn" data-d="100">Phone Last 2 (100)</button>
            <button class="seg-btn" data-d="52">Card Deck (52)</button>
          </div>
        </div>
        <div class="ctrl-row" style="gap:6px;">
          <button class="btn btn-primary" id="bd-deal">Sample Room</button>
          <button class="btn" id="bd-sim-1k">Simulate +1,000 Rooms</button>
          <button class="btn btn-sm" id="bd-reset">Clear</button>
        </div>
        <div class="ledger-strip" id="bd-strip"></div>
      `;

      function updateStrip() {
        const pCol = M.birthdayCollisionProb(n, days);
        rightEl.querySelector('#bd-strip').innerHTML = `
          <div class="ledger-cell"><span class="ledger-cell-label">Theory P(Match)</span><span class="ledger-cell-val oxblood">${M.formatPct(pCol, 2)}</span></div>
          <div class="ledger-cell"><span class="ledger-cell-label">This Room Matches</span><span class="ledger-cell-val brass">${collisions.length}</span></div>
          <div class="ledger-cell"><span class="ledger-cell-label">Simulated Rate</span><span class="ledger-cell-val felt">${simTrials ? M.formatPct(simHits / simTrials, 1) : '—'}</span></div>
          <div class="ledger-cell"><span class="ledger-cell-label">Rooms Tested</span><span class="ledger-cell-val">${simTrials.toLocaleString()}</span></div>
        `;
      }

      rightEl.querySelector('#bd-n').addEventListener('input', (e) => {
        n = +e.target.value;
        rightEl.querySelector('#bd-n-val').textContent = n;
        simTrials = 0; simHits = 0;
        renderLeft(); dealRoom();
      });
      rightEl.querySelectorAll('#bd-days .seg-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          days = +btn.dataset.d;
          rightEl.querySelectorAll('#bd-days .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
          simTrials = 0; simHits = 0;
          renderLeft(); dealRoom();
        });
      });
      rightEl.querySelector('#bd-deal').addEventListener('click', dealRoom);
      rightEl.querySelector('#bd-sim-1k').addEventListener('click', () => simMany(1000));
      rightEl.querySelector('#bd-reset').addEventListener('click', () => { simTrials = 0; simHits = 0; dealRoom(); });

      renderLeft();
      dealRoom();

      Stage.onFrame = (t, ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);

        // Left half: 365-Day Calendar Ring + Inner Guest Pairwise Chord Web C(n, 2)
        const cx = w * 0.28, cy = h * 0.53, R = Math.min(h * 0.40, w * 0.22);
        const rGuest = R * 0.54;
        ctx.strokeStyle = 'rgba(212,178,106,0.65)';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(232,226,207,0.20)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(cx, cy, rGuest, 0, Math.PI * 2); ctx.stroke();

        // Month/sector ticks on outer calendar ring
        const ticks = days === 365 ? 12 : 10;
        ctx.strokeStyle = 'rgba(212,178,106,0.5)';
        for (let i = 0; i < ticks; i++) {
          const a = -Math.PI / 2 + (i / ticks) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * R * 0.90, cy + Math.sin(a) * R * 0.90);
          ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
          ctx.stroke();
        }

        // Guest seat coordinates on inner ring
        const guestPts = samplePins.map((p, idx) => {
          const ga = -Math.PI / 2 + (idx / Math.max(1, samplePins.length)) * Math.PI * 2;
          return { x: cx + Math.cos(ga) * rGuest, y: cy + Math.sin(ga) * rGuest, day: p.day };
        });

        // Subtle C(n, 2) pairwise chord web between guests (visualizing quadratic pair growth)
        const gCount = guestPts.length;
        if (gCount >= 2) {
          const stride = gCount > 45 ? 2 : 1;
          const alpha = Math.max(0.025, Math.min(0.16, 2.2 / gCount));
          ctx.strokeStyle = `rgba(212, 178, 106, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          for (let i = 0; i < gCount; i += stride) {
            for (let j = i + 1; j < gCount; j += stride) {
              ctx.moveTo(guestPts[i].x, guestPts[i].y);
              ctx.lineTo(guestPts[j].x, guestPts[j].y);
            }
          }
          ctx.stroke();
        }

        const collidedDays = new Set(collisions.map(c => c[2]));
        const collidedGuests = new Set();
        collisions.forEach(c => { collidedGuests.add(c[0]); collidedGuests.add(c[1]); });

        // Glowing crimson chords between matching guest pairs + arcs out to shared calendar date
        const pulse = 0.75 + 0.25 * Math.sin(t * 3.2);
        for (const [g1, g2, day] of collisions) {
          if (!guestPts[g1] || !guestPts[g2]) continue;
          const calA = -Math.PI / 2 + (day / days) * Math.PI * 2;
          const calX = cx + Math.cos(calA) * R;
          const calY = cy + Math.sin(calA) * R;

          // Pairwise match chord across inner guest circle
          ctx.strokeStyle = `rgba(232, 92, 78, ${0.9 * pulse})`;
          ctx.lineWidth = 2.1;
          ctx.beginPath();
          ctx.moveTo(guestPts[g1].x, guestPts[g1].y);
          ctx.lineTo(guestPts[g2].x, guestPts[g2].y);
          ctx.stroke();

          // Arcs from both matching guests to their shared birthday on the outer ring
          ctx.strokeStyle = 'rgba(212, 178, 106, 0.55)';
          ctx.lineWidth = 1.1;
          ctx.setLineDash([3, 2]);
          ctx.beginPath();
          ctx.moveTo(guestPts[g1].x, guestPts[g1].y);
          ctx.lineTo(calX, calY);
          ctx.moveTo(guestPts[g2].x, guestPts[g2].y);
          ctx.lineTo(calX, calY);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Draw guest nodes on inner circle
        for (let i = 0; i < gCount; i++) {
          const gp = guestPts[i];
          const isMatch = collidedGuests.has(i);
          ctx.fillStyle = isMatch ? '#E85C4E' : 'rgba(232, 226, 207, 0.78)';
          ctx.beginPath();
          ctx.arc(gp.x, gp.y, isMatch ? 3.8 : 2.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Draw birthday pins on outer calendar ring
        for (const p of samplePins) {
          const a = -Math.PI / 2 + (p.day / days) * Math.PI * 2;
          const isHit = collidedDays.has(p.day);
          const px = cx + Math.cos(a) * R;
          const py = cy + Math.sin(a) * R;
          ctx.fillStyle = isHit ? '#E85C4E' : '#D4B26A';
          ctx.beginPath();
          ctx.arc(px, py, isHit ? 5 : 2.8, 0, Math.PI * 2);
          ctx.fill();
          if (isHit) {
            ctx.strokeStyle = '#FDF9EE';
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }
        }

        ctx.fillStyle = '#E8E2CF';
        ctx.font = '600 10px "Courier Prime", monospace';
        ctx.textAlign = 'center';
        const pairsCount = (n * (n - 1)) / 2;
        ctx.fillText(`${pairsCount.toLocaleString()} PAIRS · ${collisions.length ? `${collisions.length} MATCH!` : 'NO MATCH'}`, cx, 20);

        // Right half: Exact S-Curve of P(shared) vs n
        const gx = w * 0.56, gy = 38, gw = w * 0.40, gh = h - 78;
        ctx.strokeStyle = 'rgba(232,226,207,0.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(gx, gy, gw, gh);

        // 50% horizontal dashed line
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = 'rgba(212,178,106,0.5)';
        ctx.beginPath(); ctx.moveTo(gx, gy + gh * 0.5); ctx.lineTo(gx + gw, gy + gh * 0.5); ctx.stroke();
        ctx.setLineDash([]);

        const maxN = Math.min(100, Math.max(50, Math.round(Math.sqrt(days) * 4)));
        ctx.strokeStyle = '#E8E2CF';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 1; i <= maxN; i++) {
          const px = gx + (i / maxN) * gw;
          const py = gy + gh * (1 - M.birthdayCollisionProb(i, days));
          if (i === 1) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Current n marker
        const curX = gx + (Math.min(n, maxN) / maxN) * gw;
        const curY = gy + gh * (1 - M.birthdayCollisionProb(n, days));
        ctx.fillStyle = '#C9493E';
        ctx.beginPath(); ctx.arc(curX, curY, 5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#FDF9EE'; ctx.lineWidth = 1.4; ctx.stroke();

        ctx.fillStyle = '#E8E2CF';
        ctx.font = '600 10px "Courier Prime", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`n=${n}: ${M.formatPct(M.birthdayCollisionProb(n, days), 1)}`, gx + 6, gy + 14);
        ctx.textAlign = 'right';
        ctx.fillText(`D=${days}`, gx + gw - 4, gy + gh + 14);
      };

      return () => { Stage.onFrame = null; };
    }
  };

  /* ========================================================================
     CHAPTER VII — GALTON BOARD & CENTRAL LIMIT THEOREM ("The Bell Emerges")
     ======================================================================== */

  const GaltonChapter = {
    id: 'galton',
    num: 'VII',
    short: 'Galton',
    title: 'The Bell Emerges',
    sub: 'Beads cascading through pegs, and the Central Limit Theorem from any starting shape.',
    mount(leftEl, rightEl, Stage) {
      Stage.setFeltHeight('tall');
      let mode = 'galton'; // 'galton' | 'clt'
      let rows = 10, bias = 0.5, dropping = true;
      let bins = new Array(rows + 1).fill(0);
      let beads = [];
      let totalDropped = 0;

      // CLT state
      let srcKind = 'uniform'; // 'uniform' | 'exp' | 'bimodal' | 'custom'
      let sampleN = 6;
      let customWeights = [0.9, 0.7, 0.2, 0.05, 0.05, 0.1, 0.3, 0.6, 0.9, 1.0];
      let cltBins = new Array(40).fill(0);
      let cltSamples = 0;

      function resetGalton() {
        bins = new Array(rows + 1).fill(0);
        beads = [];
        totalDropped = 0;
        Stage.setParticles(0);
      }

      function getSourcePMF() {
        const B = 10;
        const w = new Array(B);
        if (srcKind === 'uniform') w.fill(1);
        else if (srcKind === 'exp') { for (let i = 0; i < B; i++) w[i] = Math.exp(-i * 0.45); }
        else if (srcKind === 'bimodal') { for (let i = 0; i < B; i++) w[i] = Math.pow(Math.abs(i - 4.5) / 4.5, 2.2) + 0.05; }
        else { for (let i = 0; i < B; i++) w[i] = Math.max(0.02, customWeights[i]); }
        const s = w.reduce((a, b) => a + b, 0);
        return w.map(x => x / s);
      }

      function sampleFromSource(pmf) {
        let u = Math.random(), acc = 0;
        for (let i = 0; i < pmf.length; i++) {
          acc += pmf[i];
          if (u <= acc) return (i + Math.random()) / pmf.length;
        }
        return 0.99;
      }

      function runCltBatch(k) {
        const pmf = getSourcePMF();
        for (let t = 0; t < k; t++) {
          let sum = 0;
          for (let i = 0; i < sampleN; i++) sum += sampleFromSource(pmf);
          const mean = sum / sampleN;
          const idx = Math.min(cltBins.length - 1, Math.floor(mean * cltBins.length));
          cltBins[idx]++;
          cltSamples++;
        }
        updateStrip();
      }

      const renderLeft = () => {
        if (mode === 'galton') {
          const mu = rows * bias, sig = Math.sqrt(rows * bias * (1 - bias));
          leftEl.innerHTML = `
            <div class="chapter-kicker">Chapter VII &middot; Bean Machine</div>
            <h1 class="chapter-title">${this.title}</h1>
            <p class="chapter-sub">${this.sub}</p>
            <div class="rule-box">
              <div class="rule-box-label">Galton Board Law</div>
              ${T.display(`${T.prob('Bin = <em>k</em>')} = ${T.binom(rows, '<em>k</em>')} (${bias.toFixed(2)})<sup><em>k</em></sup>(${(1 - bias).toFixed(2)})<sup>${rows}&minus;<em>k</em></sup>`)}
              <p class="rule-prose">Each bead makes <strong>${rows}</strong> independent left/right bounces. Countless paths lead to the center; only one extreme path reaches each edge.</p>
              <div class="margin-note">Mean slot <strong>&mu; = ${mu.toFixed(2)}</strong> &middot; Spread <strong>&sigma; = ${sig.toFixed(2)}</strong>. Tilt the peg bias <em>p</em> to skew the distribution.</div>
            </div>
          `;
        } else {
          leftEl.innerHTML = `
            <div class="chapter-kicker">Chapter VII &middot; Central Limit Theorem</div>
            <h1 class="chapter-title">Order From Any Chaos</h1>
            <p class="chapter-sub">Average <em>n</em> draws from any shape and their means converge to a Gaussian bell.</p>
            <div class="rule-box">
              <div class="rule-box-label">Central Limit Theorem</div>
              ${T.display(`<span style="text-decoration:overline;"><em>X</em></span><sub>${sampleN}</sub> &nbsp;~&nbsp; &Nu;(&mu;, ${T.htmlFrac('&sigma;<sup>2</sup>', sampleN)})`)}
              <p class="rule-prose">Even if the source is <strong>U-shaped, skewed, or hand-drawn</strong>, the average of <strong>n = ${sampleN}</strong> independent draws converges to a Normal curve whose spread shrinks by &radic;${sampleN} = <strong>${Math.sqrt(sampleN).toFixed(2)}&times;</strong>.</p>
              <div class="margin-note">Click or drag across the source bars on the right to draw your own distribution.</div>
            </div>
          `;
        }
      }

      function renderRight() {
        if (mode === 'galton') {
          rightEl.innerHTML = `
            <div class="ctrl-row" style="justify-content:space-between;">
              <div class="seg-group">
                <button class="seg-btn active" id="gl-m-galton">Galton Board</button>
                <button class="seg-btn" id="gl-m-clt">Central Limit Theorem</button>
              </div>
              <div class="ctrl-row" style="gap:6px;">
                <button class="btn btn-primary btn-sm" id="gl-toggle">${dropping ? 'Pause' : 'Drop Grains'}</button>
                <button class="btn btn-sm" id="gl-burst">+500 Instant</button>
                <button class="btn btn-sm" id="gl-reset">Clear</button>
              </div>
            </div>
            <div class="ctrl-row">
              <div class="ctrl-group" style="flex:1;">
                <div class="ctrl-label"><span>Peg Rows</span><strong>${rows}</strong></div>
                <input type="range" id="gl-rows" min="6" max="14" value="${rows}">
              </div>
              <div class="ctrl-group" style="flex:1;">
                <div class="ctrl-label"><span>Right Bias p</span><strong>${bias.toFixed(2)}</strong></div>
                <input type="range" id="gl-bias" min="0.15" max="0.85" step="0.05" value="${bias}">
              </div>
            </div>
            <div class="ledger-strip" id="gl-strip"></div>
          `;
          rightEl.querySelector('#gl-m-clt').addEventListener('click', () => {
            mode = 'clt'; Stage.setParticles(0); cltBins.fill(0); cltSamples = 0;
            renderLeft(); renderRight(); runCltBatch(400);
          });
          rightEl.querySelector('#gl-toggle').addEventListener('click', () => { dropping = !dropping; renderRight(); });
          rightEl.querySelector('#gl-burst').addEventListener('click', () => {
            for (let i = 0; i < 500; i++) {
              let r = 0;
              for (let j = 0; j < rows; j++) if (Math.random() < bias) r++;
              bins[r]++; totalDropped++;
            }
            updateStrip();
          });
          rightEl.querySelector('#gl-reset').addEventListener('click', () => { resetGalton(); updateStrip(); });
          rightEl.querySelector('#gl-rows').addEventListener('input', (e) => { rows = +e.target.value; resetGalton(); renderLeft(); renderRight(); });
          rightEl.querySelector('#gl-bias').addEventListener('input', (e) => { bias = +e.target.value; resetGalton(); renderLeft(); renderRight(); });
        } else {
          rightEl.innerHTML = `
            <div class="ctrl-row" style="justify-content:space-between;">
              <div class="seg-group">
                <button class="seg-btn" id="gl-m-galton">Galton Board</button>
                <button class="seg-btn active" id="gl-m-clt">Central Limit Theorem</button>
              </div>
              <div class="seg-group" id="clt-src">
                ${[['uniform', 'Uniform'], ['exp', 'Skewed'], ['bimodal', 'U-Shape'], ['custom', 'Draw Own']].map(([k, lbl]) =>
                  `<button class="seg-btn ${srcKind === k ? 'active' : ''}" data-sk="${k}">${lbl}</button>`
                ).join('')}
              </div>
            </div>
            <div class="ctrl-row">
              <div class="ctrl-group" style="flex:1;">
                <div class="ctrl-label"><span>Sample Size n (averaged per draw)</span><strong>n = ${sampleN}</strong></div>
                <input type="range" id="clt-n" min="1" max="30" value="${sampleN}">
              </div>
              <div class="ctrl-row" style="gap:6px;">
                <button class="btn btn-primary btn-sm" id="clt-add">+2,000 Means</button>
                <button class="btn btn-sm" id="clt-clr">Clear</button>
              </div>
            </div>
            <div class="ledger-strip" id="gl-strip"></div>
          `;
          rightEl.querySelector('#gl-m-galton').addEventListener('click', () => { mode = 'galton'; resetGalton(); renderLeft(); renderRight(); });
          rightEl.querySelectorAll('#clt-src .seg-btn').forEach(btn => {
            btn.addEventListener('click', () => {
              srcKind = btn.dataset.sk;
              cltBins.fill(0); cltSamples = 0;
              renderLeft(); renderRight(); runCltBatch(600);
            });
          });
          rightEl.querySelector('#clt-n').addEventListener('input', (e) => {
            sampleN = +e.target.value;
            cltBins.fill(0); cltSamples = 0;
            renderLeft(); renderRight(); runCltBatch(600);
          });
          rightEl.querySelector('#clt-add').addEventListener('click', () => runCltBatch(2000));
          rightEl.querySelector('#clt-clr').addEventListener('click', () => { cltBins.fill(0); cltSamples = 0; updateStrip(); });
        }
        updateStrip();
      }

      function updateStrip() {
        const el = rightEl.querySelector('#gl-strip');
        if (!el) return;
        if (mode === 'galton') {
          const th = M.binomialDist(rows, bias);
          const tv = M.totalVariation(th, bins);
          el.innerHTML = `
            <div class="ledger-cell"><span class="ledger-cell-label">Grains Dropped</span><span class="ledger-cell-val">${totalDropped.toLocaleString()}</span></div>
            <div class="ledger-cell"><span class="ledger-cell-label">Rows / Bins</span><span class="ledger-cell-val brass">${rows} / ${rows + 1}</span></div>
            <div class="ledger-cell"><span class="ledger-cell-label">Divergence Δ</span><span class="ledger-cell-val felt">${(tv * 100).toFixed(1)}%</span></div>
          `;
        } else {
          const pmf = getSourcePMF();
          let mu = 0;
          for (let i = 0; i < pmf.length; i++) mu += ((i + 0.5) / pmf.length) * pmf[i];
          let v = 0;
          for (let i = 0; i < pmf.length; i++) v += Math.pow((i + 0.5) / pmf.length - mu, 2) * pmf[i];
          const se = Math.sqrt(v / sampleN);
          el.innerHTML = `
            <div class="ledger-cell"><span class="ledger-cell-label">Sample Means</span><span class="ledger-cell-val">${cltSamples.toLocaleString()}</span></div>
            <div class="ledger-cell"><span class="ledger-cell-label">Source Mean μ</span><span class="ledger-cell-val brass">${mu.toFixed(3)}</span></div>
            <div class="ledger-cell"><span class="ledger-cell-label">Mean Spread σ/√n</span><span class="ledger-cell-val oxblood">${se.toFixed(3)}</span></div>
          `;
        }
      }

      // Allow drawing custom source distribution directly on felt in CLT mode
      let drawingSrc = false;
      const paintSrc = (e) => {
        if (mode !== 'clt') return;
        const r = Stage.canvas2d.getBoundingClientRect();
        const mx = e.clientX - r.left, my = e.clientY - r.top;
        const bx = 24, by = 40, bw = Stage.width * 0.30, bh = Stage.height - 84;
        if (mx >= bx && mx <= bx + bw && my >= by && my <= by + bh) {
          srcKind = 'custom';
          const idx = Math.min(9, Math.max(0, Math.floor(((mx - bx) / bw) * 10)));
          customWeights[idx] = Math.max(0.02, Math.min(1, 1 - (my - by) / bh));
          cltBins.fill(0); cltSamples = 0;
          runCltBatch(600);
        }
      };
      const onDown = (e) => { drawingSrc = true; paintSrc(e); };
      const onMove = (e) => { if (drawingSrc) paintSrc(e); };
      const onUp = () => { drawingSrc = false; };
      Stage.canvas2d.addEventListener('pointerdown', onDown);
      Stage.canvas2d.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);

      renderLeft();
      renderRight();

      Stage.onFrame = (t, ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);

        if (mode === 'galton') {
          const topY = 26, pegAreaH = h * 0.50;
          const rowStep = pegAreaH / (rows + 0.5);
          const colStep = Math.min(28, (w - 80) / (rows + 2));

          // Spawn falling brass beads
          if (dropping && !Odds.REDUCED_MOTION && beads.length < 350) {
            for (let s = 0; s < 3; s++) {
              beads.push({ row: 0, right: 0, prog: 0, dir: Math.random() < bias ? 1 : 0, jitter: (Math.random() - 0.5) * 2.5 });
            }
          }

          // Draw engraved brass pegs
          ctx.fillStyle = '#D4B26A';
          for (let r = 0; r < rows; r++) {
            const py = topY + (r + 0.8) * rowStep;
            const startX = w / 2 - (r * colStep) / 2;
            for (let c = 0; c <= r; c++) {
              ctx.beginPath();
              ctx.arc(startX + c * colStep, py, 2.3, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Advance beads & upload to GPU brass sand shader
          let pCount = 0;
          for (let i = beads.length - 1; i >= 0; i--) {
            const b = beads[i];
            b.prog += 0.14;
            if (b.prog >= 1) {
              b.prog = 0;
              b.right += b.dir;
              b.row++;
              if (b.row >= rows) {
                bins[b.right]++;
                totalDropped++;
                beads.splice(i, 1);
                if (totalDropped % 25 === 0) updateStrip();
                continue;
              }
              b.dir = Math.random() < bias ? 1 : 0;
            }
            const curX = w / 2 + (b.right - b.row * 0.5) * colStep;
            const nextX = w / 2 + (b.right + b.dir - (b.row + 1) * 0.5) * colStep;
            const px = curX + (nextX - curX) * b.prog + b.jitter;
            const py = topY + (b.row + 0.8 + b.prog) * rowStep - Math.sin(b.prog * Math.PI) * 4;

            if (pCount < Stage.maxParticles) {
              const off = pCount * 4;
              Stage.particleData[off] = px / w;
              Stage.particleData[off + 1] = py / h;
              Stage.particleData[off + 2] = 4.4;
              Stage.particleData[off + 3] = 0;
              pCount++;
            }
          }
          Stage.setParticles(pCount);

          // Draw bottom histogram + binomial curve
          const th = M.binomialDist(rows, bias);
          const labels = th.map((_, i) => String(i));
          const histW = (rows + 1) * colStep;
          Odds.Engrave.distribution(
            ctx,
            { x: w / 2 - histW / 2, y: topY + pegAreaH + 14, w: histW, h: h - (topY + pegAreaH + 42) },
            th, bins, labels, Math.round(rows * bias)
          );
          Odds.Engrave.divergenceGauge(ctx, w - 48, 52, 26, M.totalVariation(th, bins));
        } else {
          // CLT Split Stage: Left = Source Distribution (clickable!), Right = Sample Means + Normal Curve
          Stage.setParticles(0);
          const pmf = getSourcePMF();
          const sx = 24, sy = 40, sw = w * 0.30, sh = h - 84;
          ctx.fillStyle = '#E8E2CF';
          ctx.font = '600 10px "Courier Prime", monospace';
          ctx.textAlign = 'left';
          ctx.fillText('SOURCE (DRAG TO SCULPT)', sx, 24);

          const maxSrc = Math.max(...pmf) * 1.15;
          const bw = sw / pmf.length;
          for (let i = 0; i < pmf.length; i++) {
            const bh = (pmf[i] / maxSrc) * sh;
            ctx.fillStyle = 'rgba(178, 62, 52, 0.78)';
            ctx.fillRect(sx + i * bw + 2, sy + sh - bh, bw - 4, bh);
            ctx.strokeStyle = '#E8E2CF';
            ctx.lineWidth = 0.8;
            ctx.strokeRect(sx + i * bw + 2, sy + sh - bh, bw - 4, bh);
          }
          ctx.strokeStyle = 'rgba(232,226,207,0.35)';
          ctx.beginPath(); ctx.moveTo(sx, sy + sh); ctx.lineTo(sx + sw, sy + sh); ctx.stroke();

          // Right: Sample Means Histogram + Exact Gaussian Overlay
          const rx = w * 0.38, ry = 40, rw = w * 0.58, rh = h - 84;
          ctx.fillStyle = '#D4B26A';
          ctx.fillText(`DISTRIBUTION OF SAMPLE MEANS (n = ${sampleN}) + NORMAL FIT`, rx, 24);

          let mu = 0;
          for (let i = 0; i < pmf.length; i++) mu += ((i + 0.5) / pmf.length) * pmf[i];
          let vr = 0;
          for (let i = 0; i < pmf.length; i++) vr += Math.pow((i + 0.5) / pmf.length - mu, 2) * pmf[i];
          const se = Math.sqrt(Math.max(1e-5, vr / sampleN));

          const theory = [];
          let tSum = 0;
          for (let i = 0; i < cltBins.length; i++) {
            const xMid = (i + 0.5) / cltBins.length;
            const p = M.normalPDF(xMid, mu, se) / cltBins.length;
            theory.push(p); tSum += p;
          }
          const normTheory = theory.map(v => v / (tSum || 1));
          const labels = cltBins.map((_, i) => (i % 8 === 0 ? (i / cltBins.length).toFixed(1) : ''));
          Odds.Engrave.distribution(ctx, { x: rx, y: ry, w: rw, h: rh }, normTheory, cltBins, labels, -1);
        }
      };

      return () => {
        Stage.onFrame = null;
        Stage.setParticles(0);
        Stage.canvas2d.removeEventListener('pointerdown', onDown);
        Stage.canvas2d.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
    }
  };

  /* ========================================================================
     CHAPTER VIII — LOTTERY & LONG SHOTS ("Measures of Unlikely")
     ======================================================================== */

  const LotteryChapter = {
    id: 'lottery',
    num: 'VIII',
    short: 'Lottery',
    title: 'Measures of Unlikely',
    sub: 'Custom lottery combinatorics and a logarithmic ruler to the edge of 52!.',
    mount(leftEl, rightEl, Stage) {
      Stage.setFeltHeight('');
      let pickK = 5, poolN = 69, bonusM = 26, ticketCost = 2, jackpotM = 200;
      let zoomExp = 12; // max log10 shown on ruler (3 .. 68)

      const LANDMARKS = [
        { name: '10 Heads in a Row',      odds: 1024,          log10: 3.01 },
        { name: '4-of-a-Kind (5 cards)',  odds: 4165,          log10: 3.62 },
        { name: 'Hole-in-One (Amateur)',  odds: 12500,         log10: 4.10 },
        { name: 'Royal Flush (5 cards)',  odds: 649740,        log10: 5.81 },
        { name: 'Struck by Lightning/yr', odds: 1222000,       log10: 6.09 },
        { name: '6/49 Lotto Jackpot',     odds: 13983816,      log10: 7.15 },
        { name: 'Powerball Jackpot',      odds: 292201338,     log10: 8.47 },
        { name: '100 Heads in a Row',     odds: 1.26e30,       log10: 30.10 },
        { name: '52-Card Deck Order (52!)', odds: 8.07e67,     log10: 67.91 }
      ];

      function calcCombos() {
        return M.nCr(poolN, pickK) * BigInt(Math.max(1, bonusM));
      }

      const renderLeft = () => {
        const combos = calcCombos();
        const oddsNum = Number(combos);
        const ev = (jackpotM * 1e6) / oddsNum - ticketCost;
        leftEl.innerHTML = `
          <div class="chapter-kicker">Chapter VIII &middot; Astronomical Odds</div>
          <h1 class="chapter-title">${this.title}</h1>
          <p class="chapter-sub">${this.sub}</p>

          <div class="rule-box">
            <div class="rule-box-label">Exact Jackpot Formula</div>
            ${T.display(`Odds = ${T.binom(poolN, pickK)}${bonusM > 1 ? ` &middot; ${bonusM}` : ''} = ${T.accent(M.formatBig(combos))}`)}
            <p class="rule-prose">Single-ticket win chance: <strong>${oddsNum > 0 ? (100 / oddsNum).toExponential(2) : '0'}%</strong>.</p>
            <p class="rule-prose" style="margin-bottom:0;">
              Raw jackpot EV on a \$${ticketCost} ticket (\$${jackpotM}M pot, ignoring split pots &amp; tax):
              <strong style="color:${ev >= 0 ? 'var(--felt)' : 'var(--oxblood)'}">${ev >= 0 ? '+' : ''}$${ev.toFixed(2)}</strong>.
            </p>
          </div>

          <div class="margin-note">
            Every time you thoroughly shuffle a standard 52-card deck, the resulting order (1 in <strong>8.07 &times; 10<sup>67</sup></strong>) has almost certainly <em>never existed before</em> in the history of the universe.
          </div>

          <table class="ledger-table">
            <thead><tr><th>Rare Event</th><th class="num">1 in …</th></tr></thead>
            <tbody>
              ${LANDMARKS.slice(0, 7).map(l => `<tr><td>${l.name}</td><td class="num">${l.odds.toLocaleString()}</td></tr>`).join('')}
              <tr><td>52! Deck Order</td><td class="num">8.07 × 10⁶⁷</td></tr>
            </tbody>
          </table>
        `;
      }

      rightEl.innerHTML = `
        <div class="ctrl-row" style="gap:6px;">
          <button class="btn btn-sm" data-lp="5,69,26">Powerball (5/69 + 26)</button>
          <button class="btn btn-sm" data-lp="5,70,25">Mega Millions (5/70 + 25)</button>
          <button class="btn btn-sm" data-lp="6,49,1">Classic 6/49</button>
          <button class="btn btn-sm" data-lp="5,50,12">EuroMillions</button>
        </div>

        <div class="ctrl-row">
          <div class="ctrl-group" style="flex:1;min-width:95px;">
            <div class="ctrl-label"><span>Balls Drawn k</span><strong id="lt-k-v">${pickK}</strong></div>
            <input type="range" id="lt-k" min="3" max="8" value="${pickK}">
          </div>
          <div class="ctrl-group" style="flex:1;min-width:95px;">
            <div class="ctrl-label"><span>Main Pool n</span><strong id="lt-n-v">${poolN}</strong></div>
            <input type="range" id="lt-n" min="20" max="80" value="${poolN}">
          </div>
          <div class="ctrl-group" style="flex:1;min-width:95px;">
            <div class="ctrl-label"><span>Bonus Ball m</span><strong id="lt-m-v">${bonusM}</strong></div>
            <input type="range" id="lt-m" min="1" max="35" value="${bonusM}">
          </div>
        </div>

        <div class="ctrl-row">
          <div class="ctrl-group" style="flex:1.4;">
            <div class="ctrl-label"><span>Logarithmic Ruler Zoom (10¹ → 10^X)</span><strong id="lt-z-v">10^${zoomExp}</strong></div>
            <input type="range" id="lt-z" min="6" max="70" value="${zoomExp}">
          </div>
          <div class="ctrl-group" style="flex:1;">
            <div class="ctrl-label"><span>Jackpot ($M)</span><strong id="lt-j-v">$${jackpotM}M</strong></div>
            <input type="range" id="lt-j" min="10" max="1500" step="10" value="${jackpotM}">
          </div>
        </div>

        <div class="ledger-strip" id="lt-strip"></div>
      `;

      function updateAll() {
        const combos = calcCombos();
        const logV = Math.log10(Math.max(1, Number(combos)));
        rightEl.querySelector('#lt-k-v').textContent = pickK;
        rightEl.querySelector('#lt-n-v').textContent = poolN;
        rightEl.querySelector('#lt-m-v').textContent = bonusM;
        rightEl.querySelector('#lt-z-v').textContent = `10^${zoomExp}`;
        rightEl.querySelector('#lt-j-v').textContent = `$${jackpotM}M`;
        rightEl.querySelector('#lt-strip').innerHTML = `
          <div class="ledger-cell"><span class="ledger-cell-label">Your Lottery Odds</span><span class="ledger-cell-val oxblood">1 in ${M.formatBig(combos)}</span></div>
          <div class="ledger-cell"><span class="ledger-cell-label">Order of Magnitude</span><span class="ledger-cell-val brass">10^${logV.toFixed(2)}</span></div>
          <div class="ledger-cell"><span class="ledger-cell-label">Tickets/Sec for 1 Yr</span><span class="ledger-cell-val felt">${Math.max(1, Math.round(Number(combos) / 31536000)).toLocaleString()}/s</span></div>
        `;
        renderLeft();
      }

      rightEl.querySelectorAll('[data-lp]').forEach(btn => {
        btn.addEventListener('click', () => {
          const [k, n, m] = btn.dataset.lp.split(',').map(Number);
          pickK = k; poolN = n; bonusM = m;
          rightEl.querySelector('#lt-k').value = k;
          rightEl.querySelector('#lt-n').value = n;
          rightEl.querySelector('#lt-m').value = m;
          updateAll();
        });
      });
      rightEl.querySelector('#lt-k').addEventListener('input', (e) => { pickK = +e.target.value; updateAll(); });
      rightEl.querySelector('#lt-n').addEventListener('input', (e) => { poolN = +e.target.value; updateAll(); });
      rightEl.querySelector('#lt-m').addEventListener('input', (e) => { bonusM = +e.target.value; updateAll(); });
      rightEl.querySelector('#lt-z').addEventListener('input', (e) => { zoomExp = +e.target.value; updateAll(); });
      rightEl.querySelector('#lt-j').addEventListener('input', (e) => { jackpotM = +e.target.value; updateAll(); });

      updateAll();

      // Felt Stage: Zoomable Engraved Logarithmic Brass Ruler
      Stage.onFrame = (t, ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        const pad = 34, yRule = h * 0.56, rw = w - pad * 2;

        ctx.fillStyle = 'rgba(232,226,207,0.78)';
        ctx.font = '600 10.5px "Courier Prime", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`LOGARITHMIC RULER (10⁰ TO 10^${zoomExp}) — SLIDE ZOOM TO SEE 52!`, pad, 24);

        // Main brass ruler bar
        ctx.fillStyle = 'rgba(176,138,62,0.22)';
        ctx.fillRect(pad, yRule - 12, rw, 24);
        ctx.strokeStyle = '#D4B26A';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(pad, yRule - 12, rw, 24);

        const tickStep = zoomExp <= 14 ? 1 : (zoomExp <= 35 ? 5 : 10);
        for (let e = 0; e <= zoomExp; e += tickStep) {
          const x = pad + (e / zoomExp) * rw;
          ctx.strokeStyle = '#D4B26A';
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(x, yRule - 12); ctx.lineTo(x, yRule + 12); ctx.stroke();
          ctx.fillStyle = '#E8E2CF';
          ctx.font = '600 9.5px "Courier Prime", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`10^${e}`, x, yRule + 26);
        }

        // Plot landmarks within zoom range
        let alt = 0;
        for (const lm of LANDMARKS) {
          if (lm.log10 > zoomExp) continue;
          const x = pad + (lm.log10 / zoomExp) * rw;
          const above = (alt++ % 2) === 0;
          const stem = above ? -44 - (alt % 3) * 18 : 48 + (alt % 2) * 18;
          ctx.strokeStyle = 'rgba(232,226,207,0.6)';
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(x, yRule + (above ? -12 : 12)); ctx.lineTo(x, yRule + stem); ctx.stroke();

          ctx.fillStyle = '#D4B26A';
          ctx.beginPath(); ctx.arc(x, yRule, 4, 0, Math.PI * 2); ctx.fill();

          ctx.fillStyle = '#E8E2CF';
          ctx.font = '600 10px "Courier Prime", monospace';
          ctx.textAlign = x > w * 0.78 ? 'right' : (x < w * 0.22 ? 'left' : 'center');
          ctx.fillText(lm.name, x, yRule + stem + (above ? -5 : 12));
        }

        // Plot user's custom lottery in oxblood
        const userLog = Math.log10(Math.max(1, Number(calcCombos())));
        if (userLog <= zoomExp) {
          const ux = pad + (userLog / zoomExp) * rw;
          ctx.strokeStyle = '#C9493E';
          ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.moveTo(ux, yRule - 28); ctx.lineTo(ux, yRule + 28); ctx.stroke();
          ctx.fillStyle = '#C9493E';
          ctx.beginPath(); ctx.arc(ux, yRule, 6, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#FDF9EE'; ctx.lineWidth = 1.4; ctx.stroke();
          ctx.fillStyle = '#FDF9EE';
          ctx.font = '700 11px "Playfair Display SC", serif';
          ctx.textAlign = 'center';
          ctx.fillText('YOUR LOTTERY', Math.min(w - 70, Math.max(70, ux)), yRule - 34);
        }
      };

      return () => { Stage.onFrame = null; };
    }
  };

  /* ========================================================================
     CHAPTER IX — GAMBLER'S RUIN ("Bankroll & House Edge")
     ======================================================================== */

  const RuinChapter = {
    id: 'ruin',
    num: 'IX',
    short: 'Ruin',
    title: 'Gambler’s Ruin',
    sub: 'Random-walk bankrolls, house edge, and why Martingale hides tail catastrophe.',
    mount(leftEl, rightEl, Stage) {
      Stage.setFeltHeight('');
      let bankroll = 20, goal = 40, winP = 0.4865, strat = 'flat'; // 'flat' | 'martingale' | 'kelly'
      let showWave = true;
      let waveHorizon = 180;
      let paths = [];
      let totalRuns = 0, ruinCount = 0, goalCount = 0;

      // Compute exact Markov probability density field P(X_t = x) across time & bankroll
      function computeMarkovField() {
        const N = goal;
        const T = Math.min(360, Math.max(80, Math.round(N * 2.8)));
        waveHorizon = T;
        const rows = N + 1;
        const bytes = new Uint8Array(T * rows * 4);
        const logNorm = Math.log(52);

        if (strat !== 'martingale') {
          let cur = new Float64Array(rows);
          let nxt = new Float64Array(rows);
          cur[bankroll] = 1.0;

          for (let t = 0; t < T; t++) {
            nxt.fill(0);
            nxt[0] += cur[0];
            nxt[N] += cur[N];
            for (let x = 1; x < N; x++) {
              const prob = cur[x];
              if (prob < 1e-12) continue;
              let stake = 1;
              if (strat === 'kelly') {
                const edge = 2 * winP - 1;
                stake = edge > 0 ? Math.max(1, Math.round(x * edge)) : 1;
              }
              const up = Math.min(N, x + stake);
              const dn = Math.max(0, x - stake);
              nxt[up] += prob * winP;
              nxt[dn] += prob * (1 - winP);
            }
            const gAbs = Math.min(1, cur[N]);
            const rAbs = Math.min(1, cur[0]);
            for (let x = 0; x <= N; x++) {
              // Average consecutive steps (cur & nxt) to remove odd/even lattice parity alternation
              const pAvg = (x === 0 || x === N) ? 0 : 0.5 * (cur[x] + nxt[x]);
              const dens = Math.min(1, Math.log(1 + pAvg * 51) / logNorm);
              const off = (x * T + t) * 4;
              bytes[off] = Math.round(dens * 255);
              bytes[off + 1] = Math.round(gAbs * 255);
              bytes[off + 2] = Math.round(rAbs * 255);
              bytes[off + 3] = 255;
            }
            const tmp = cur; cur = nxt; nxt = tmp;
          }
        } else {
          // Exact 2D state (bankroll x, doubling level k where bet = 2^k) for Martingale!
          const K = 9;
          let cur = new Float64Array(rows * K);
          let nxt = new Float64Array(rows * K);
          cur[bankroll * K + 0] = 1.0;

          for (let t = 0; t < T; t++) {
            nxt.fill(0);
            for (let k = 0; k < K; k++) {
              nxt[0 * K + 0] += cur[0 * K + k];
              nxt[N * K + 0] += cur[N * K + k];
            }
            for (let x = 1; x < N; x++) {
              for (let k = 0; k < K; k++) {
                const prob = cur[x * K + k];
                if (prob < 1e-12) continue;
                const stake = Math.min(x, 1 << k);
                const up = Math.min(N, x + stake);
                const dn = Math.max(0, x - stake);
                const nextK = Math.min(K - 1, k + 1);
                nxt[up * K + 0] += prob * winP;
                nxt[dn * K + (dn === 0 ? 0 : nextK)] += prob * (1 - winP);
              }
            }
            let gAbs = 0, rAbs = 0;
            for (let k = 0; k < K; k++) { gAbs += cur[N * K + k]; rAbs += cur[0 * K + k]; }
            gAbs = Math.min(1, gAbs); rAbs = Math.min(1, rAbs);

            for (let x = 0; x <= N; x++) {
              let pAvg = 0;
              if (x > 0 && x < N) {
                for (let k = 0; k < K; k++) pAvg += 0.5 * (cur[x * K + k] + nxt[x * K + k]);
              }
              const dens = Math.min(1, Math.log(1 + pAvg * 51) / logNorm);
              const off = (x * T + t) * 4;
              bytes[off] = Math.round(dens * 255);
              bytes[off + 1] = Math.round(gAbs * 255);
              bytes[off + 2] = Math.round(rAbs * 255);
              bytes[off + 3] = 255;
            }
            const tmp = cur; cur = nxt; nxt = tmp;
          }
        }

        const w = Math.max(200, Stage.width), h = Math.max(180, Stage.height);
        Stage.setFieldTexture(T, rows, bytes, [42 / w, 30 / h, (w - 26) / w, (h - 32) / h]);
        Stage.setMode(showWave ? 'ruin_wave' : 'felt');
      }

      const GAMES = [
        { name: 'Fair Coin',        p: 0.5000, edge: '0.00%' },
        { name: 'Blackjack Basic',  p: 0.4950, edge: '0.50%' },
        { name: 'Craps Pass Line',  p: 0.4929, edge: '1.41%' },
        { name: 'Euro Roulette',    p: 18 / 37, edge: '2.70%' },
        { name: 'US Roulette (00)', p: 18 / 38, edge: '5.26%' }
      ];

      function runWalks(count) {
        for (let k = 0; k < count; k++) {
          let cur = bankroll, bet = 1, step = 0;
          const pts = [cur];
          const maxSteps = 500;
          while (cur > 0 && cur < goal && step < maxSteps) {
            let stake = 1;
            if (strat === 'martingale') stake = Math.min(cur, bet);
            else if (strat === 'kelly') {
              const edge = 2 * winP - 1;
              stake = edge > 0 ? Math.max(1, Math.round(cur * edge)) : 1;
            }
            const won = Math.random() < winP;
            if (won) { cur += stake; bet = 1; }
            else { cur = Math.max(0, cur - stake); bet = Math.min(goal, bet * 2); }
            pts.push(cur);
            step++;
          }
          totalRuns++;
          const hitGoal = cur >= goal;
          if (hitGoal) goalCount++; else if (cur <= 0) ruinCount++;
          if (paths.length >= 24) paths.shift();
          paths.push({ pts, hitGoal, busted: cur <= 0 });
        }
        updateStrip();
      }

      const renderLeft = () => {
        const pRuin = M.gamblersRuinProb(bankroll, goal, winP);
        const expSteps = M.gamblersExpectedSteps(bankroll, goal, winP);
        const edgePct = (1 - 2 * winP) * 100;
        leftEl.innerHTML = `
          <div class="chapter-kicker">Chapter IX &middot; Random Walks</div>
          <h1 class="chapter-title">${this.title}</h1>
          <p class="chapter-sub">${this.sub}</p>

          <div class="rule-box">
            <div class="rule-box-label">Exact Probability of Going Broke ($${bankroll} → $${goal}, Flat $1 Bets)</div>
            ${Math.abs(winP - 0.5) < 0.0005
              ? T.display(`${T.prob('Ruin')} = 1 &minus; ${T.htmlFrac('<em>a</em>', '<em>N</em>')} = ${T.accent(M.formatPct(pRuin, 2))}`)
              : T.display(`${T.prob('Ruin')} = ${T.htmlFrac('<em>r</em><sup><em>N</em></sup> &minus; <em>r</em><sup><em>a</em></sup>', '<em>r</em><sup><em>N</em></sup> &minus; 1')} = ${T.accent(M.formatPct(pRuin, 2))}`)
            }
            <p class="rule-prose" style="font-size:13.5px;">
              With <em>r</em> = (1&minus;<em>p</em>)/<em>p</em> = <strong>${((1 - winP) / winP).toFixed(4)}</strong>,
              expected bets until finish: <strong>${isFinite(expSteps) ? Math.round(expSteps).toLocaleString() : '—'}</strong>.
              House edge: <strong>${edgePct.toFixed(2)}%</strong>.
            </p>
            <div class="margin-note">
              <strong>The Martingale Trap:</strong> Doubling after every loss produces many neat upward steps, until a single 5-loss streak ($1→$2→$4→$8→$16) wipes out the entire bankroll at once.
            </div>
          </div>

          <table class="ledger-table">
            <thead><tr><th>Casino Bet</th><th class="num">Win p</th><th class="num">House Edge</th></tr></thead>
            <tbody>
              ${GAMES.map(g => `<tr><td>${g.name}</td><td class="num">${(g.p * 100).toFixed(2)}%</td><td class="num">${g.edge}</td></tr>`).join('')}
            </tbody>
          </table>
        `;
      }

      rightEl.innerHTML = `
        <div class="ctrl-row" style="gap:5px;">
          ${GAMES.map(g => `<button class="btn btn-sm" data-gp="${g.p}">${g.name}</button>`).join('')}
        </div>
        <div class="ctrl-row">
          <div class="ctrl-group" style="flex:1;min-width:95px;">
            <div class="ctrl-label"><span>Start $a</span><strong id="rn-a-v">$${bankroll}</strong></div>
            <input type="range" id="rn-a" min="5" max="80" value="${bankroll}">
          </div>
          <div class="ctrl-group" style="flex:1;min-width:95px;">
            <div class="ctrl-label"><span>Goal $N</span><strong id="rn-n-v">$${goal}</strong></div>
            <input type="range" id="rn-n" min="15" max="120" value="${goal}">
          </div>
          <div class="ctrl-group" style="flex:1;min-width:105px;">
            <div class="ctrl-label"><span>Win Prob p</span><strong id="rn-p-v">${(winP * 100).toFixed(2)}%</strong></div>
            <input type="range" id="rn-p" min="0.40" max="0.56" step="0.005" value="${winP}">
          </div>
        </div>
        <div class="ctrl-row" style="justify-content:space-between;flex-wrap:wrap;gap:6px;">
          <div class="seg-group" id="rn-strat">
            <button class="seg-btn active" data-st="flat">Flat $1</button>
            <button class="seg-btn" data-st="martingale">Martingale 2×</button>
            <button class="seg-btn" data-st="kelly">Kelly</button>
          </div>
          <div class="ctrl-row" style="gap:6px;">
            <button class="btn btn-sm btn-primary" id="rn-wave-btn" title="Toggle exact Markov probability density field">Density Wave</button>
            <button class="btn btn-primary" id="rn-run-1">+1 Path</button>
            <button class="btn" id="rn-run-20">+20 Paths</button>
            <button class="btn btn-sm" id="rn-clr">Clear</button>
          </div>
        </div>
        <div class="ledger-strip" id="rn-strip"></div>
      `;

      function updateStrip() {
        const thRuin = M.gamblersRuinProb(bankroll, goal, winP);
        rightEl.querySelector('#rn-strip').innerHTML = `
          <div class="ledger-cell"><span class="ledger-cell-label">Flat Theory Ruin</span><span class="ledger-cell-val oxblood">${M.formatPct(thRuin, 1)}</span></div>
          <div class="ledger-cell"><span class="ledger-cell-label">Observed Ruin</span><span class="ledger-cell-val oxblood">${totalRuns ? M.formatPct(ruinCount / totalRuns, 1) : '—'}</span></div>
          <div class="ledger-cell"><span class="ledger-cell-label">Reached Goal</span><span class="ledger-cell-val felt">${totalRuns ? M.formatPct(goalCount / totalRuns, 1) : '—'}</span></div>
          <div class="ledger-cell"><span class="ledger-cell-label">Sessions Run</span><span class="ledger-cell-val">${totalRuns}</span></div>
        `;
      }

      function resetRuin() {
        if (goal <= bankroll + 5) { goal = bankroll + 10; rightEl.querySelector('#rn-n').value = goal; }
        rightEl.querySelector('#rn-a-v').textContent = `$${bankroll}`;
        rightEl.querySelector('#rn-n-v').textContent = `$${goal}`;
        rightEl.querySelector('#rn-p-v').textContent = `${(winP * 100).toFixed(2)}%`;
        paths = []; totalRuns = 0; ruinCount = 0; goalCount = 0;
        computeMarkovField();
        renderLeft(); runWalks(6);
      }

      rightEl.querySelectorAll('[data-gp]').forEach(btn => {
        btn.addEventListener('click', () => {
          winP = +btn.dataset.gp;
          rightEl.querySelector('#rn-p').value = winP;
          resetRuin();
        });
      });
      rightEl.querySelector('#rn-a').addEventListener('input', (e) => { bankroll = +e.target.value; resetRuin(); });
      rightEl.querySelector('#rn-n').addEventListener('input', (e) => { goal = +e.target.value; resetRuin(); });
      rightEl.querySelector('#rn-p').addEventListener('input', (e) => { winP = +e.target.value; resetRuin(); });
      rightEl.querySelectorAll('#rn-strat .seg-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          strat = btn.dataset.st;
          rightEl.querySelectorAll('#rn-strat .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
          resetRuin();
        });
      });
      rightEl.querySelector('#rn-wave-btn').addEventListener('click', (e) => {
        showWave = !showWave;
        e.currentTarget.classList.toggle('btn-primary', showWave);
        Stage.setMode(showWave ? 'ruin_wave' : 'felt');
      });
      rightEl.querySelector('#rn-run-1').addEventListener('click', () => runWalks(1));
      rightEl.querySelector('#rn-run-20').addEventListener('click', () => runWalks(20));
      rightEl.querySelector('#rn-clr').addEventListener('click', () => { paths = []; totalRuns = 0; ruinCount = 0; goalCount = 0; updateStrip(); });

      computeMarkovField();
      renderLeft();
      runWalks(6);

      Stage.onFrame = (t, ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        const gx = 42, gy = 30, gw = w - 68, gh = h - 62;
        if (showWave) {
          Stage.shaderBox[0] = gx / w;
          Stage.shaderBox[1] = gy / h;
          Stage.shaderBox[2] = (gx + gw) / w;
          Stage.shaderBox[3] = (gy + gh) / h;
        }

        // Ruled ledger grid on felt
        ctx.strokeStyle = 'rgba(232,226,207,0.14)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
          const y = gy + (i / 4) * gh;
          ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx + gw, y); ctx.stroke();
        }
        // Goal line (brass) and Ruin line (oxblood)
        ctx.strokeStyle = '#D4B26A';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + gw, gy); ctx.stroke();
        ctx.strokeStyle = '#C9493E';
        ctx.beginPath(); ctx.moveTo(gx, gy + gh); ctx.lineTo(gx + gw, gy + gh); ctx.stroke();

        // Starting bankroll dashed reference
        const startY = gy + gh * (1 - bankroll / goal);
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = 'rgba(232,226,207,0.45)';
        ctx.beginPath(); ctx.moveTo(gx, startY); ctx.lineTo(gx + gw, startY); ctx.stroke();
        ctx.setLineDash([]);

        const maxLen = showWave ? waveHorizon : Math.max(40, ...paths.map(p => p.pts.length));
        for (let pi = 0; pi < paths.length; pi++) {
          const p = paths[pi];
          const isLatest = pi === paths.length - 1;
          ctx.strokeStyle = p.hitGoal
            ? (isLatest ? '#FDF2C8' : 'rgba(232,210,145,0.52)')
            : (isLatest ? '#FF8B7E' : 'rgba(232,140,128,0.45)');
          ctx.lineWidth = isLatest ? 2.3 : 1.15;
          ctx.beginPath();
          const plen = Math.min(p.pts.length, maxLen + 1);
          for (let i = 0; i < plen; i++) {
            const x = gx + (i / maxLen) * gw;
            const y = gy + gh * (1 - Math.min(goal, p.pts[i]) / goal);
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();

          if (isLatest && plen > 0) {
            const lx = gx + ((plen - 1) / maxLen) * gw;
            const ly = gy + gh * (1 - Math.min(goal, p.pts[plen - 1]) / goal);
            ctx.fillStyle = p.hitGoal ? '#D4B26A' : '#E85C4E';
            ctx.beginPath(); ctx.arc(lx, ly, 4.5, 0, Math.PI * 2); ctx.fill();
          }
        }

        ctx.fillStyle = '#D4B26A';
        ctx.font = '700 10px "Courier Prime", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`GOAL $${goal}`, gx + 4, gy - 6);
        ctx.fillStyle = '#E8A79E';
        ctx.fillText('RUIN $0', gx + 4, gy + gh + 14);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#E8E2CF';
        ctx.fillText(`STRATEGY: ${strat.toUpperCase()}${showWave ? ' · MARKOV DENSITY WAVE' : ''} · ${maxLen} BETS`, gx + gw, gy + gh + 14);
      };

      return () => {
        Stage.onFrame = null;
        Stage.setMode('felt');
      };
    }
  };

  /* ========================================================================
     CHAPTER X — PRISONER'S DILEMMA ("Tit for Tat & Trust")
     ======================================================================== */

  const DilemmaChapter = {
    id: 'dilemma',
    num: 'X',
    short: 'Dilemma',
    title: 'Tit for Tat & Trust',
    sub: 'Iterated Prisoner’s Dilemma: head-to-head noise, Axelrod tournaments, and living evolution.',
    mount(leftEl, rightEl, Stage) {
      Stage.setFeltHeight('');
      let mode = 'h2h'; // 'h2h' | 'tourney' | 'evolve'
      let payoff = { R: 3, T: 5, P: 1, S: 0 };
      let stratA = 'tft', stratB = 'detective';
      let rounds = 60, noisePct = 5;
      let customCfg = { open: 'C', CC: 'C', CD: 'D', DC: 'C', DD: 'D' };
      let evoIds = ['tft', 'tf2t', 'allc', 'alld', 'grim', 'pavlov', 'detective'];
      let matchRes = null;
      let tourneyRes = null;
      let evoRes = null;
      let evoGenIdx = 0;
      let evoPlaying = true;

      function recompute() {
        if (mode === 'h2h') {
          Stage.setMode('felt');
          matchRes = GT.playMatch(stratA, stratB, rounds, noisePct, payoff, customCfg);
        } else if (mode === 'tourney') {
          Stage.setMode('felt');
          tourneyRes = GT.runTournament(evoIds, rounds, noisePct, payoff, customCfg);
        } else {
          Stage.setMode('population');
          const init = evoIds.map(id => id === 'alld' ? 0.24 : 0.125);
          evoRes = GT.runEvolution(evoIds, init, 45, rounds, noisePct, payoff, customCfg);
          evoGenIdx = 0;
          evoPlaying = true;
        }
        renderLeft();
        renderRightBody();
      }

      const renderLeft = () => {
        leftEl.innerHTML = `
          <div class="chapter-kicker">Chapter X &middot; Game Theory</div>
          <h1 class="chapter-title">${this.title}</h1>
          <p class="chapter-sub">${this.sub}</p>

          <div class="rule-box">
            <div class="rule-box-label">Editable Payoff Matrix (Row Player, Col Player)</div>
            <div class="payoff-grid">
              <div class="payoff-head">You \\ Opp</div>
              <div class="payoff-head" style="color:var(--brass-dark);">Cooperate</div>
              <div class="payoff-head" style="color:var(--oxblood);">Defect</div>
              <div class="payoff-head" style="color:var(--brass-dark);">Cooperate</div>
              <div>R=<input class="payoff-input" id="pd-R" type="number" value="${payoff.R}"></div>
              <div>S=<input class="payoff-input" id="pd-S" type="number" value="${payoff.S}"></div>
              <div class="payoff-head" style="color:var(--oxblood);">Defect</div>
              <div>T=<input class="payoff-input" id="pd-T" type="number" value="${payoff.T}"></div>
              <div>P=<input class="payoff-input" id="pd-P" type="number" value="${payoff.P}"></div>
            </div>
            <p class="rule-prose" style="margin:8px 0 0;font-size:13px;">
              Classic dilemma holds when <strong>T &gt; R &gt; P &gt; S</strong> (${payoff.T} &gt; ${payoff.R} &gt; ${payoff.P} &gt; ${payoff.S}) and <strong>2R &gt; T + S</strong>.
              In a <em>one-shot</em> game, Defect dominates — yet in <em>repeated</em> play, <strong>nice, retaliatory, forgiving</strong> rules win.
            </p>
          </div>

          <div class="rule-box">
            <div class="rule-box-label">Why Tit for Tat &amp; Forgiveness Rule</div>
            <p class="rule-prose" style="font-size:13.5px;">
              In Robert Axelrod’s famous tournaments, <strong>Tit for Tat</strong> beat clever exploiters by being <em>nice</em> (never defects first), <em>provocable</em> (punishes betrayal immediately), and <em>clear</em>.
            </p>
            <div class="margin-note">
              Turn up <strong>Noise %</strong> to 5–10%: strict Tit for Tat falls into endless vendettas after one accidental slip, while <strong>Tit for Two Tats</strong> forgives single errors and comes out ahead.
            </div>
          </div>

          ${(stratA === 'custom' || stratB === 'custom') ? `
            <div class="rule-box">
              <div class="rule-box-label">Custom Strategy Rule Table</div>
              <div class="ctrl-row" style="gap:8px;font-family:var(--font-mono);font-size:11.5px;">
                ${['open', 'CC', 'CD', 'DC', 'DD'].map(k => `
                  <label>${k}:
                    <select class="ledger-select" data-ck="${k}" style="padding:2px 4px;">
                      <option value="C" ${customCfg[k] === 'C' ? 'selected' : ''}>C</option>
                      <option value="D" ${customCfg[k] === 'D' ? 'selected' : ''}>D</option>
                    </select>
                  </label>
                `).join('')}
              </div>
            </div>
          ` : ''}
        `;

        ['R', 'T', 'P', 'S'].forEach(k => {
          leftEl.querySelector(`#pd-${k}`).addEventListener('change', (e) => {
            payoff[k] = +e.target.value;
            recompute();
          });
        });
        leftEl.querySelectorAll('[data-ck]').forEach(sel => {
          sel.addEventListener('change', (e) => {
            customCfg[sel.dataset.ck] = e.target.value;
            recompute();
          });
        });
      }

      function renderRightBody() {
        const stratOpts = (selected) => GT.STRATEGIES.map(s =>
          `<option value="${s.id}" ${s.id === selected ? 'selected' : ''}>${s.name}</option>`
        ).join('');

        let bottomHtml = '';
        if (mode === 'h2h' && matchRes) {
          const sA = GT.STRAT_MAP[stratA], sB = GT.STRAT_MAP[stratB];
          const showN = Math.min(48, matchRes.histA.length);
          const pipsA = matchRes.histA.slice(0, showN).map((m, i) => `<span class="move-pip ${m} ${matchRes.noisyA[i] ? 'noisy' : ''}" title="R${i + 1}: ${m}${matchRes.noisyA[i] ? ' (noise flip!)' : ''}"></span>`).join('');
          const pipsB = matchRes.histB.slice(0, showN).map((m, i) => `<span class="move-pip ${m} ${matchRes.noisyB[i] ? 'noisy' : ''}" title="R${i + 1}: ${m}${matchRes.noisyB[i] ? ' (noise flip!)' : ''}"></span>`).join('');
          bottomHtml = `
            <div class="ctrl-row">
              <label style="font-family:var(--font-mono);font-size:11px;">Player A
                <select class="ledger-select" id="pd-sa">${stratOpts(stratA)}</select>
              </label>
              <span style="font-family:var(--font-display);font-weight:700;color:var(--oxblood);">vs</span>
              <label style="font-family:var(--font-mono);font-size:11px;">Player B
                <select class="ledger-select" id="pd-sb">${stratOpts(stratB)}</select>
              </label>
              <button class="btn btn-sm btn-primary" id="pd-replay">Rematch</button>
            </div>
            <div class="ledger-strip">
              <div class="ledger-cell"><span class="ledger-cell-label">${sA.name}</span><span class="ledger-cell-val brass">${matchRes.scoreA} pts (${(matchRes.scoreA / rounds).toFixed(2)}/rd)</span></div>
              <div class="ledger-cell"><span class="ledger-cell-label">${sB.name}</span><span class="ledger-cell-val oxblood">${matchRes.scoreB} pts (${(matchRes.scoreB / rounds).toFixed(2)}/rd)</span></div>
              <div class="ledger-cell"><span class="ledger-cell-label">Mutual Coop</span><span class="ledger-cell-val felt">${matchRes.histA.filter((m, i) => m === 'C' && matchRes.histB[i] === 'C').length}/${rounds}</span></div>
            </div>
            <div class="move-tape">
              <div class="move-row"><span class="move-row-label">${sA.short}</span>${pipsA}</div>
              <div class="move-row"><span class="move-row-label">${sB.short}</span>${pipsB}</div>
            </div>
          `;
        } else if (mode === 'tourney' && tourneyRes) {
          bottomHtml = `
            <table class="ledger-table">
              <thead><tr><th>Rank</th><th>Strategy</th><th class="num">Avg Match</th><th class="num">Per Round</th></tr></thead>
              <tbody>
                ${tourneyRes.standings.map((row, idx) => `
                  <tr>
                    <td>#${idx + 1}</td>
                    <td><span style="display:inline-block;width:9px;height:9px;background:${row.strat.colorHex};margin-right:6px;border:1px solid #1E1B16;"></span><strong>${row.strat.name}</strong></td>
                    <td class="num">${row.avgScore.toFixed(1)}</td>
                    <td class="num">${row.perRound.toFixed(2)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          `;
        } else if (mode === 'evolve' && evoRes) {
          const curShares = evoRes.history[Math.min(Math.floor(evoGenIdx), evoRes.history.length - 1)];
          bottomHtml = `
            <div class="ctrl-row" style="justify-content:space-between;">
              <div class="ctrl-row" style="gap:6px;">
                <button class="btn btn-sm btn-primary" id="pd-evo-play">${evoPlaying ? 'Pause' : 'Play Evolution'}</button>
                <button class="btn btn-sm" id="pd-evo-restart">Restart Gen 0</button>
              </div>
              <span id="pd-evo-gen" style="font-family:var(--font-mono);font-size:12px;font-weight:700;">Generation 0 / ${evoRes.history.length - 1}</span>
            </div>
            <div class="ledger-strip" id="pd-evo-legend">
              ${evoRes.ids.map((id, i) => {
                const st = GT.STRAT_MAP[id];
                return `<div class="ledger-cell" style="padding:5px 7px;">
                  <span class="ledger-cell-label"><span style="display:inline-block;width:8px;height:8px;background:${st.colorHex};margin-right:4px;"></span>${st.short}</span>
                  <span class="ledger-cell-val" style="font-size:14px;" data-eshare="${i}">${(curShares[i] * 100).toFixed(1)}%</span>
                </div>`;
              }).join('')}
            </div>
          `;
        }

        rightEl.innerHTML = `
          <div class="ctrl-row" style="justify-content:space-between;">
            <div class="seg-group" id="pd-mode">
              <button class="seg-btn ${mode === 'h2h' ? 'active' : ''}" data-m="h2h">Head-to-Head</button>
              <button class="seg-btn ${mode === 'tourney' ? 'active' : ''}" data-m="tourney">Tournament</button>
              <button class="seg-btn ${mode === 'evolve' ? 'active' : ''}" data-m="evolve">Evolution Arena</button>
            </div>
          </div>

          <div class="ctrl-row">
            <div class="ctrl-group" style="flex:1;">
              <div class="ctrl-label"><span>Rounds per Match</span><strong>${rounds}</strong></div>
              <input type="range" id="pd-rounds" min="20" max="150" step="10" value="${rounds}">
            </div>
            <div class="ctrl-group" style="flex:1;">
              <div class="ctrl-label"><span>Miscommunication Noise %</span><strong>${noisePct}%</strong></div>
              <input type="range" id="pd-noise" min="0" max="20" step="1" value="${noisePct}">
            </div>
          </div>

          ${bottomHtml}
        `;

        rightEl.querySelectorAll('#pd-mode .seg-btn').forEach(btn => {
          btn.addEventListener('click', () => { mode = btn.dataset.m; recompute(); });
        });
        rightEl.querySelector('#pd-rounds').addEventListener('input', (e) => { rounds = +e.target.value; recompute(); });
        rightEl.querySelector('#pd-noise').addEventListener('input', (e) => { noisePct = +e.target.value; recompute(); });

        if (mode === 'h2h') {
          rightEl.querySelector('#pd-sa').addEventListener('change', (e) => { stratA = e.target.value; recompute(); });
          rightEl.querySelector('#pd-sb').addEventListener('change', (e) => { stratB = e.target.value; recompute(); });
          rightEl.querySelector('#pd-replay').addEventListener('click', () => recompute());
        } else if (mode === 'evolve') {
          rightEl.querySelector('#pd-evo-play').addEventListener('click', () => {
            evoPlaying = !evoPlaying;
            renderRightBody();
          });
          rightEl.querySelector('#pd-evo-restart').addEventListener('click', () => {
            evoGenIdx = 0; evoPlaying = true;
          });
        }
      }

      recompute();

      Stage.onFrame = (t, ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);

        if (mode === 'h2h' && matchRes) {
          // Dual cumulative score curves on felt
          const gx = 42, gy = 34, gw = w - 70, gh = h - 68;
          const maxScore = Math.max(10, matchRes.scoreA, matchRes.scoreB) * 1.1;
          ctx.strokeStyle = 'rgba(232,226,207,0.22)';
          ctx.strokeRect(gx, gy, gw, gh);

          const drawLine = (arr, col) => {
            ctx.strokeStyle = col;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            for (let i = 0; i < arr.length; i++) {
              const x = gx + (i / Math.max(1, arr.length - 1)) * gw;
              const y = gy + gh * (1 - arr[i] / maxScore);
              if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
            ctx.stroke();
          };
          drawLine(matchRes.cumA, '#D4B26A');
          drawLine(matchRes.cumB, '#E05A4E');

          ctx.fillStyle = '#D4B26A';
          ctx.font = '700 11px "Courier Prime", monospace';
          ctx.textAlign = 'left';
          ctx.fillText(`● ${GT.STRAT_MAP[stratA].name}: ${matchRes.scoreA}`, gx, 22);
          ctx.fillStyle = '#E8A79E';
          ctx.textAlign = 'right';
          ctx.fillText(`● ${GT.STRAT_MAP[stratB].name}: ${matchRes.scoreB}`, gx + gw, 22);
        } else if (mode === 'tourney' && tourneyRes) {
          // Pairwise payoff heatmap engraved on the felt
          const n = tourneyRes.ids.length;
          const cell = Math.min(30, (h - 68) / n, (w - 130) / n);
          const ox = (w - n * cell) / 2 + 22;
          const oy = 42;
          const maxV = Math.max(1, rounds * payoff.R);

          ctx.fillStyle = '#E8E2CF';
          ctx.font = '700 10px "Courier Prime", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('PAIRWISE TOURNAMENT PAYOFF MATRIX (ROW SCORE VS COLUMN)', w / 2, 22);

          for (let i = 0; i < n; i++) {
            ctx.fillStyle = '#E8E2CF';
            ctx.textAlign = 'right';
            ctx.fillText(GT.STRAT_MAP[tourneyRes.ids[i]].short, ox - 8, oy + i * cell + cell * 0.62);
            ctx.textAlign = 'center';
            ctx.fillText(GT.STRAT_MAP[tourneyRes.ids[i]].short, ox + i * cell + cell * 0.5, oy - 6);
            for (let j = 0; j < n; j++) {
              const v = tourneyRes.matrix[i][j];
              const ratio = Math.min(1, v / maxV);
              ctx.fillStyle = ratio > 0.65
                ? `rgba(176,138,62,${0.35 + ratio * 0.6})`
                : `rgba(140,43,35,${0.25 + (1 - ratio) * 0.6})`;
              ctx.fillRect(ox + j * cell + 1, oy + i * cell + 1, cell - 2, cell - 2);
              ctx.fillStyle = '#FDF9EE';
              ctx.font = '700 9.5px "Courier Prime", monospace';
              ctx.fillText(Math.round(v), ox + j * cell + cell * 0.5, oy + i * cell + cell * 0.62);
            }
          }
        } else if (mode === 'evolve' && evoRes) {
          // Advance generational clock & drive the HD WebGL2 population territory shader!
          if (evoPlaying && !Odds.REDUCED_MOTION) {
            evoGenIdx += 0.16;
            if (evoGenIdx >= evoRes.history.length - 1) evoGenIdx = evoRes.history.length - 1;
          }
          const gIdx = Math.min(evoRes.history.length - 1, Math.floor(evoGenIdx));
          const shares = evoRes.history[gIdx];
          const colors = evoRes.ids.map(id => GT.STRAT_MAP[id].rgb);
          Stage.setPopulation(shares, colors);

          // Update live legend numbers gently
          const genEl = rightEl.querySelector('#pd-evo-gen');
          if (genEl) genEl.textContent = `Generation ${gIdx} / ${evoRes.history.length - 1}`;
          for (let i = 0; i < shares.length; i++) {
            const cell = rightEl.querySelector(`[data-eshare="${i}"]`);
            if (cell) cell.textContent = `${(shares[i] * 100).toFixed(1)}%`;
          }

          // Overlay crisp miniature stacked river chart in bottom strip of felt
          const rx = 22, ry = h - 72, rw = w - 44, rh = 52;
          ctx.fillStyle = 'rgba(14, 30, 22, 0.78)';
          ctx.fillRect(rx, ry, rw, rh);

          const maxG = Math.max(1, gIdx);
          for (let s = 0; s < evoRes.ids.length; s++) {
            ctx.fillStyle = GT.STRAT_MAP[evoRes.ids[s]].colorHex;
            ctx.beginPath();
            for (let g = 0; g <= gIdx; g++) {
              let topAcc = 0;
              for (let k = 0; k <= s; k++) topAcc += evoRes.history[g][k];
              const x = rx + (g / (evoRes.history.length - 1)) * rw;
              const y = ry + rh * (1 - topAcc);
              if (g === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
            for (let g = gIdx; g >= 0; g--) {
              let botAcc = 0;
              for (let k = 0; k < s; k++) botAcc += evoRes.history[g][k];
              const x = rx + (g / (evoRes.history.length - 1)) * rw;
              const y = ry + rh * (1 - botAcc);
              ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.fill();
          }
          ctx.strokeStyle = '#D4B26A';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(rx, ry, rw, rh);

          ctx.fillStyle = '#FDF9EE';
          ctx.font = '700 10.5px "Courier Prime", monospace';
          ctx.textAlign = 'left';
          ctx.fillText(`REPLICATOR DYNAMICS TERRITORIES · GEN ${gIdx} · NOISE ${noisePct}%`, rx + 4, 24);
        }
      };

      return () => {
        Stage.onFrame = null;
        Stage.setMode('felt');
      };
    }
  };

  Odds.Chapters.push(MontyChapter, BirthdayChapter, GaltonChapter, LotteryChapter, RuinChapter, DilemmaChapter);
})(window.Odds);
