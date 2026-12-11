/* ==========================================================================
   THE ODDS — Hand-Rolled MathML + SVG Mathematical Typesetter
   Zero external libraries. Crisp fractions, tall SVG binomials/multisets,
   oxblood factorial cancellation strokes, summations & conditional notation.
   ========================================================================== */

window.Odds = window.Odds || {};

(function (Odds) {
  'use strict';

  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  // Tall SVG parenthesis (single for binomial, double for multiset)
  function svgParen(side, double) {
    if (!double) {
      const d = side === 'l'
        ? 'M 9 2 C 2 10, 2 30, 9 38'
        : 'M 2 2 C 9 10, 9 30, 2 38';
      return `<svg class="math-paren" viewBox="0 0 11 40" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`;
    }
    const d1 = side === 'l' ? 'M 9 2 C 2 10, 2 30, 9 38' : 'M 2 2 C 9 10, 9 30, 2 38';
    const d2 = side === 'l' ? 'M 14 2 C 7 10, 7 30, 14 38' : 'M 7 2 C 14 10, 14 30, 7 38';
    return `<svg class="math-paren double" viewBox="0 0 16 40" preserveAspectRatio="none" aria-hidden="true"><path d="${d1}"/><path d="${d2}"/></svg>`;
  }

  const T = {
    // Wrap display formula
    display(html) {
      return `<div class="math-display">${html}</div>`;
    },

    // Native MathML fragment wrapper
    math(inner) {
      return `<math xmlns="http://www.w3.org/1998/Math/MathML">${inner}</math>`;
    },

    mi(v) { return `<mi>${esc(v)}</mi>`; },
    mn(v) { return `<mn>${esc(v)}</mn>`; },
    mo(v) { return `<mo>${esc(v)}</mo>`; },

    frac(numHtml, denHtml) {
      return `<math xmlns="http://www.w3.org/1998/Math/MathML"><mfrac><mrow>${numHtml}</mrow><mrow>${denHtml}</mrow></mfrac></math>`;
    },

    // Plain HTML fraction (supports mixed SVG/strike elements cleanly)
    htmlFrac(numHtml, denHtml) {
      return `<span style="display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;margin:0 4px;line-height:1.15;">` +
        `<span style="padding:0 5px 2px;border-bottom:1.3px solid var(--ink);">${numHtml}</span>` +
        `<span style="padding:2px 5px 0;">${denHtml}</span></span>`;
    },

    sup(base, exp) {
      return `<math xmlns="http://www.w3.org/1998/Math/MathML"><msup><mrow>${base}</mrow><mrow>${exp}</mrow></msup></math>`;
    },

    sub(base, idx) {
      return `<math xmlns="http://www.w3.org/1998/Math/MathML"><msub><mrow>${base}</mrow><mrow>${idx}</mrow></msub></math>`;
    },

    // Tall SVG-parenthesized binomial coefficient (n choose k)
    binom(n, k) {
      return `<span class="math-binom" aria-label="${esc(n)} choose ${esc(k)}">` +
        svgParen('l', false) +
        `<span class="math-binom-stack"><span>${n}</span><span>${k}</span></span>` +
        svgParen('r', false) +
        `</span>`;
    },

    // Tall double-parenthesized multiset coefficient ((n choose k))
    multiset(n, k) {
      return `<span class="math-binom" aria-label="${esc(n)} multichoose ${esc(k)}">` +
        svgParen('l', true) +
        `<span class="math-binom-stack"><span>${n}</span><span>${k}</span></span>` +
        svgParen('r', true) +
        `</span>`;
    },

    strike(inner) {
      return `<span class="math-strike">${inner}</span>`;
    },

    accent(inner) {
      return `<span class="math-accent">${inner}</span>`;
    },

    brass(inner) {
      return `<span class="math-brass">${inner}</span>`;
    },

    sum(lower, upper) {
      return `<math xmlns="http://www.w3.org/1998/Math/MathML"><munderover><mo>&sum;</mo><mrow>${lower}</mrow><mrow>${upper}</mrow></munderover></math>`;
    },

    prod(lower, upper) {
      return `<math xmlns="http://www.w3.org/1998/Math/MathML"><munderover><mo>&prod;</mo><mrow>${lower}</mrow><mrow>${upper}</mrow></munderover></math>`;
    },

    prob(inner) {
      return `<em>P</em>(${inner})`;
    },

    cond(a, b) {
      return `<em>P</em>(${a} &thinsp;|&thinsp; ${b})`;
    }
  };

  Odds.Typeset = T;
})(window.Odds);
