/* ==========================================================================
   THE ODDS — Main Ledger Router & Controller
   Mounts chapters, builds right-edge thumb tabs & mobile bookmark ribbon,
   coordinates GLSL ink-bleed transitions and keyboard navigation.
   ========================================================================== */

(function (Odds) {
  'use strict';

  let activeIdx = -1;
  let unmountCurrent = null;

  function init() {
    const chapters = Odds.Chapters || [];
    if (!chapters.length) return;

    Odds.Stage.init();

    const thumbNav = document.getElementById('thumb-tabs');
    const mobNav = document.getElementById('mobile-tabs');

    // Build Desktop Index-Card Thumb Tabs + Mobile Bookmark Ribbon
    thumbNav.innerHTML = chapters.map((ch, idx) => `
      <button class="thumb-tab" data-idx="${idx}" title="Chapter ${ch.num}: ${ch.title}" aria-label="Chapter ${ch.num}: ${ch.short}">
        <span class="thumb-tab-inner">
          <span class="tab-num">${ch.num}</span>
          <span>${ch.short}</span>
        </span>
      </button>
    `).join('');

    mobNav.innerHTML = chapters.map((ch, idx) => `
      <button class="mob-tab" data-idx="${idx}">${ch.num}. ${ch.short}</button>
    `).join('');

    const onSelect = (idx) => switchChapter(idx, true);

    thumbNav.querySelectorAll('.thumb-tab').forEach(btn => {
      btn.addEventListener('click', () => onSelect(+btn.dataset.idx));
    });
    mobNav.querySelectorAll('.mob-tab').forEach(btn => {
      btn.addEventListener('click', () => onSelect(+btn.dataset.idx));
    });

    // Keyboard shortcuts: [ and ] to flip chapters when not typing in an input, Escape to close info modal
    document.addEventListener('keydown', (e) => {
      const modal = document.getElementById('info-modal');
      if (e.key === 'Escape' && modal && !modal.hidden) {
        closeInfoModal();
        return;
      }
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === ']') switchChapter((activeIdx + 1) % chapters.length, true);
      else if (e.key === '[') switchChapter((activeIdx - 1 + chapters.length) % chapters.length, true);
    });

    // Chapter info button & modal wiring
    const infoBtn = document.getElementById('chapter-info-btn');
    if (infoBtn) infoBtn.addEventListener('click', openInfoModal);
    const infoClose = document.getElementById('info-modal-close');
    if (infoClose) infoClose.addEventListener('click', closeInfoModal);
    document.querySelectorAll('[data-close-info]').forEach(el => {
      el.addEventListener('click', closeInfoModal);
    });

    // Minimal +/- zoom controls (defaults slightly zoomed in at 110%)
    const shell = document.querySelector('.ledger-shell');
    let zoomLevel = parseFloat(localStorage.getItem('odds_zoom') || '1.1');
    if (!isFinite(zoomLevel) || zoomLevel < 0.85 || zoomLevel > 1.35) zoomLevel = 1.1;
    const applyZoom = () => {
      if (shell) shell.style.zoom = String(zoomLevel);
      localStorage.setItem('odds_zoom', zoomLevel.toFixed(2));
      if (Odds.Stage && Odds.Stage.resize) Odds.Stage.resize();
    };
    const zOut = document.getElementById('zoom-out');
    const zIn = document.getElementById('zoom-in');
    if (zOut) zOut.addEventListener('click', () => { zoomLevel = Math.max(0.85, +(zoomLevel - 0.05).toFixed(2)); applyZoom(); });
    if (zIn) zIn.addEventListener('click', () => { zoomLevel = Math.min(1.35, +(zoomLevel + 0.05).toFixed(2)); applyZoom(); });
    applyZoom();

    // Initial chapter from URL hash (e.g. #poker, #monty, #dilemma)
    const hash = (window.location.hash || '').replace(/^#/, '').toLowerCase();
    const initial = Math.max(0, chapters.findIndex(c => c.id === hash));
    switchChapter(initial, false);

    window.addEventListener('hashchange', () => {
      const h = (window.location.hash || '').replace(/^#/, '').toLowerCase();
      const idx = chapters.findIndex(c => c.id === h);
      if (idx >= 0 && idx !== activeIdx) switchChapter(idx, true);
    });
  }

  function switchChapter(idx, animate) {
    const chapters = Odds.Chapters;
    if (idx < 0 || idx >= chapters.length || idx === activeIdx) return;

    const doSwap = () => {
      if (typeof unmountCurrent === 'function') {
        try { unmountCurrent(); } catch (e) { console.warn(e); }
        unmountCurrent = null;
      }

      Odds.Stage.clearOverlay();
      activeIdx = idx;
      const ch = chapters[idx];

      // Update running header & folios
      const runEl = document.getElementById('running-chapter');
      if (runEl) runEl.textContent = `Chapter ${ch.num}: ${ch.short}`;
      const fL = document.getElementById('folio-left');
      const fR = document.getElementById('folio-right');
      if (fL) fL.textContent = `p. ${idx * 2 + 2}`;
      if (fR) fR.textContent = `p. ${idx * 2 + 3}`;

      // Highlight active thumb tab & mobile tab
      document.querySelectorAll('.thumb-tab').forEach((el, i) => el.classList.toggle('active', i === idx));
      document.querySelectorAll('.mob-tab').forEach((el, i) => {
        el.classList.toggle('active', i === idx);
        if (i === idx && el.scrollIntoView) {
          el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        }
      });

      const leftEl = document.getElementById('left-page');
      const rightEl = document.getElementById('table-body');
      leftEl.scrollTop = 0;
      document.getElementById('right-page').scrollTop = 0;

      unmountCurrent = ch.mount(leftEl, rightEl, Odds.Stage);
      Odds.Stage.resize();

      if (window.location.hash !== '#' + ch.id) {
        history.replaceState(null, '', '#' + ch.id);
      }
    };

    if (animate) {
      Odds.Stage.playInkTransition(doSwap);
    } else {
      doSwap();
    }
  }

  function openInfoModal() {
    const chapters = Odds.Chapters || [];
    const ch = chapters[activeIdx];
    const info = ch && Odds.ChapterInfo && Odds.ChapterInfo[ch.id];
    const modal = document.getElementById('info-modal');
    if (!modal || !info) return;

    document.getElementById('info-modal-kicker').textContent = `Chapter ${ch.num} · Reference Guide`;
    document.getElementById('info-modal-title').textContent = info.title;
    document.getElementById('info-modal-body').innerHTML = `
      <p class="info-summary">${info.summary}</p>
      <div class="info-section-label">Step-by-Step Breakdown</div>
      <ol class="info-steps">
        ${info.steps.map(s => `
          <li>
            <strong>${s.heading}</strong>
            <p>${s.body}</p>
          </li>
        `).join('')}
      </ol>
      <div class="info-section-label">Further Reading (Wikipedia)</div>
      <ul class="info-links">
        ${info.links.map(l => `
          <li><a href="${l.url}" target="_blank" rel="noopener noreferrer">${l.label} <span aria-hidden="true">↗</span></a></li>
        `).join('')}
      </ul>
    `;
    modal.hidden = false;
  }

  function closeInfoModal() {
    const modal = document.getElementById('info-modal');
    if (modal) modal.hidden = true;
  }

  document.addEventListener('DOMContentLoaded', init);
})(window.Odds);
