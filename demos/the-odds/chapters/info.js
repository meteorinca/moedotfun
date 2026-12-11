/* ==========================================================================
   THE ODDS — Chapter Info Guides (Wikipedia-style step-by-step + links)
   ========================================================================== */

window.Odds = window.Odds || {};

window.Odds.ChapterInfo = {
  notation: {
    title: 'Combinatorics & Probability Notation',
    summary: 'Combinatorics is the branch of mathematics concerned with counting finite arrangements and selections. Probability builds directly on these counts by taking the ratio of favorable outcomes to all equally likely outcomes.',
    steps: [
      {
        heading: '1. Factorials (n!)',
        body: 'Start with n distinct items. There are n choices for the first slot, n − 1 for the second, and so on down to 1, giving n! = n × (n − 1) × … × 1 total orderings.'
      },
      {
        heading: '2. Permutations P(n, k) — when order matters',
        body: 'If you only pick k items out of n and the order counts (like 1st, 2nd, and 3rd place), stop after k factors: P(n, k) = n! / (n − k)!.'
      },
      {
        heading: '3. Combinations C(n, k) — when order does not matter',
        body: 'Each unordered group of k items can be arranged in k! ways. Dividing P(n, k) by k! collapses those duplicate orderings: C(n, k) = n! / (k!(n − k)!).'
      },
      {
        heading: '4. Pascal’s Triangle & Identity',
        body: 'Every entry C(n, k) equals the sum of the two entries directly above it: C(n − 1, k − 1) + C(n − 1, k), reflecting whether a specific item is included or excluded.'
      }
    ],
    links: [
      { label: 'Combinatorics', url: 'https://en.wikipedia.org/wiki/Combinatorics' },
      { label: 'Combination', url: 'https://en.wikipedia.org/wiki/Combination' },
      { label: 'Permutation', url: 'https://en.wikipedia.org/wiki/Permutation' },
      { label: 'Pascal’s triangle', url: 'https://en.wikipedia.org/wiki/Pascal%27s_triangle' }
    ]
  },

  coins: {
    title: 'Binomial Distribution & Coin Streaks',
    summary: 'Independent coin flips are modeled as Bernoulli trials. While the total number of heads follows a binomial distribution, the probability of seeing a consecutive run of heads is governed by a finite-state Markov chain.',
    steps: [
      {
        heading: '1. Model each flip as a Bernoulli trial',
        body: 'Each flip lands heads with probability p and tails with probability 1 − p, independent of all previous flips.'
      },
      {
        heading: '2. Count total heads with the binomial formula',
        body: 'The probability of exactly h heads in N flips is C(N, h) · p^h · (1 − p)^(N − h), with mean μ = Np and standard deviation σ = √(Np(1 − p)).'
      },
      {
        heading: '3. Track streaks with a Markov chain',
        body: 'To find the exact probability of at least k heads in a row, track the current streak length (0 through k) after each flip. Once state k is reached, it stays absorbing.'
      },
      {
        heading: '4. Why real randomness looks clumpy',
        body: 'People faking coin flips alternate too often and avoid runs of 4 or 5. In 20 fair flips, a streak of 4 heads in a row actually appears more than half the time.'
      }
    ],
    links: [
      { label: 'Binomial distribution', url: 'https://en.wikipedia.org/wiki/Binomial_distribution' },
      { label: 'Bernoulli trial', url: 'https://en.wikipedia.org/wiki/Bernoulli_trial' },
      { label: 'Clustering illusion', url: 'https://en.wikipedia.org/wiki/Clustering_illusion' }
    ]
  },

  dice: {
    title: 'Dice Sums, Convolutions & Order Statistics',
    summary: 'The probability distribution of the sum of independent dice is the discrete convolution of their individual distributions, while taking the highest or lowest die (such as Advantage/Disadvantage) is an order statistic.',
    steps: [
      {
        heading: '1. Single die uniform distribution',
        body: 'A fair s-sided die gives each face 1 through s an equal probability of 1/s, with expected value (s + 1) / 2.'
      },
      {
        heading: '2. Convolving sums of multiple dice',
        body: 'For each additional die, sum the probabilities of all previous totals that can reach the new total x. As more dice are added, the triangular 2-die shape smooths into a bell curve.'
      },
      {
        heading: '3. Maximum and minimum (Advantage / Disadvantage)',
        body: 'The maximum of n dice is ≤ x only if every die is ≤ x, giving P(max ≤ x) = (x / s)^n. Subtracting P(max ≤ x − 1) yields the exact probability of each value.'
      },
      {
        heading: '4. Reading the spread',
        body: 'Variance adds across independent dice, so the standard deviation grows as √n, meaning relative spread shrinks as you roll more dice.'
      }
    ],
    links: [
      { label: 'Discrete convolution', url: 'https://en.wikipedia.org/wiki/Convolution#Discrete_convolution' },
      { label: 'Order statistic', url: 'https://en.wikipedia.org/wiki/Order_statistic' },
      { label: 'Dice', url: 'https://en.wikipedia.org/wiki/Dice#Probability' }
    ]
  },

  poker: {
    title: 'Poker Probability, Equity & Pot Odds',
    summary: 'In Texas Hold’em, equity is your share of the pot if the remaining cards are dealt out with no further betting. Combining equity with pot odds determines whether calling a bet has positive expected value (+EV).',
    steps: [
      {
        heading: '1. Count remaining deck and outs',
        body: 'From 52 cards, remove your 2 hole cards and the visible community cards. An "out" is any unseen card that improves your hand category on the next street.'
      },
      {
        heading: '2. Rule of 2 and 4 vs. exact odds',
        body: 'With 1 card to come (turn to river), multiplying outs by 2% approximates your hit chance; with 2 cards to come (flop to river), multiplying by 4% approximates it.'
      },
      {
        heading: '3. Hand ranges and blockers',
        body: 'Against an opponent’s range of hands, cards you hold or see on the board reduce the number of combinations they can have—known as card removal or blockers.'
      },
      {
        heading: '4. Pot odds and expected value (EV)',
        body: 'Calling a bet B into a pot P requires equity ≥ B / (P + 2B). If your equity exceeds that threshold, calling is profitable in the long run.'
      }
    ],
    links: [
      { label: 'Poker probability', url: 'https://en.wikipedia.org/wiki/Poker_probability' },
      { label: 'Pot odds', url: 'https://en.wikipedia.org/wiki/Pot_odds' },
      { label: 'Expected value', url: 'https://en.wikipedia.org/wiki/Expected_value' }
    ]
  },

  monty: {
    title: 'Monty Hall Problem & Bayes’ Theorem',
    summary: 'The Monty Hall problem demonstrates how conditional probability updates when new information is revealed non-randomly. Bayes’ theorem generalizes this update to medical tests, diagnostics, and evidence.',
    steps: [
      {
        heading: '1. Your initial pick has 1/N probability',
        body: 'With N doors, your first choice has a 1/N chance of hiding the prize, leaving (N − 1)/N probability across all other doors combined.'
      },
      {
        heading: '2. The host’s knowledge concentrates the odds',
        body: 'Because the host intentionally avoids the prize when opening N − 2 goat doors, the entire (N − 1)/N probability collapses onto the single remaining unopened door.'
      },
      {
        heading: '3. Why a clueless host changes the answer',
        body: 'If the host opened doors at random and merely happened not to reveal the prize, no directional information was added, and switching drops to 50/50.'
      },
      {
        heading: '4. Bayes’ Theorem and the base-rate fallacy',
        body: 'In medical testing, P(Sick | +) = P(+ | Sick)P(Sick) / P(+). When a condition is rare, false positives from the large healthy population can outnumber true positives.'
      }
    ],
    links: [
      { label: 'Monty Hall problem', url: 'https://en.wikipedia.org/wiki/Monty_Hall_problem' },
      { label: 'Bayes’ theorem', url: 'https://en.wikipedia.org/wiki/Bayes%27_theorem' },
      { label: 'Base rate fallacy', url: 'https://en.wikipedia.org/wiki/Base_rate_fallacy' }
    ]
  },

  birthday: {
    title: 'The Birthday Problem',
    summary: 'The birthday paradox asks how many people are needed in a room before there is a 50% chance that at least two share a birthday. Because matches are checked across all pairs, the threshold is only 23.',
    steps: [
      {
        heading: '1. Flip the question to the complement',
        body: 'It is much easier to compute P(all distinct) first, then subtract from 1: P(at least one match) = 1 − P(no match).'
      },
      {
        heading: '2. Multiply the no-collision probabilities',
        body: 'The first person can have any of D days (D/D), the second must avoid 1 day ((D − 1)/D), the third avoids 2 days ((D − 2)/D), and so on.'
      },
      {
        heading: '3. Count the pairs, not the people',
        body: 'With n people there are C(n, 2) = n(n − 1)/2 distinct pairs. At n = 23, there are already 253 pairs being compared.'
      },
      {
        heading: '4. Square-root scaling',
        body: 'In general, a 50% collision chance arrives around n ≈ √(2D · ln 2) ≈ 1.18√D, which is why cryptographic hash collisions occur much sooner than brute-force attacks.'
      }
    ],
    links: [
      { label: 'Birthday problem', url: 'https://en.wikipedia.org/wiki/Birthday_problem' },
      { label: 'Birthday attack', url: 'https://en.wikipedia.org/wiki/Birthday_attack' }
    ]
  },

  galton: {
    title: 'Galton Board & Central Limit Theorem',
    summary: 'A Galton board (bean machine) physically demonstrates the binomial distribution approaching a normal bell curve. The Central Limit Theorem proves that averages of independent draws converge to a normal distribution regardless of the starting shape.',
    steps: [
      {
        heading: '1. Independent left/right bounces',
        body: 'Each bead hitting a peg bounces right with probability p and left with probability 1 − p. After r rows, its final slot equals the number of right bounces.'
      },
      {
        heading: '2. Why the center fills up',
        body: 'There is only 1 path to each outer edge, but C(r, r/2) paths to the middle, naturally forming a symmetric bell shape when p = 0.5.'
      },
      {
        heading: '3. Sampling from any distribution (CLT)',
        body: 'Pick any source distribution with finite variance—uniform, skewed, or U-shaped—and take the average of n independent draws.'
      },
      {
        heading: '4. Convergence to the normal curve',
        body: 'As n grows, the distribution of sample means approaches N(μ, σ²/n): centered at the source mean μ with standard error shrinking by 1/√n.'
      }
    ],
    links: [
      { label: 'Galton board', url: 'https://en.wikipedia.org/wiki/Galton_board' },
      { label: 'Central limit theorem', url: 'https://en.wikipedia.org/wiki/Central_limit_theorem' },
      { label: 'Normal distribution', url: 'https://en.wikipedia.org/wiki/Normal_distribution' }
    ]
  },

  lottery: {
    title: 'Lottery Mathematics & Logarithmic Scales',
    summary: 'Lottery jackpots combine unordered main-ball combinations with an optional bonus ball, producing odds so large that a logarithmic scale is required to compare them alongside everyday rare events.',
    steps: [
      {
        heading: '1. Count main-ball combinations',
        body: 'Choosing k balls from a pool of n without replacement and without regard to order gives C(n, k) = n! / (k!(n − k)!) combinations.'
      },
      {
        heading: '2. Multiply by the bonus pool',
        body: 'If a separate bonus ball is drawn from m choices, multiply by m to get total jackpot combinations: C(n, k) × m.'
      },
      {
        heading: '3. Compute raw expected value',
        body: 'Jackpot EV = (Jackpot / Total Combinations) − Ticket Cost. Even huge jackpots usually have negative EV once split pots and taxes are included.'
      },
      {
        heading: '4. Reading the logarithmic ruler',
        body: 'Each step on a base-10 log scale represents a 10× jump in rarity—bridging 1-in-1,024 (10 heads) all the way to 52! ≈ 8.07 × 10⁶⁷.'
      }
    ],
    links: [
      { label: 'Lottery mathematics', url: 'https://en.wikipedia.org/wiki/Lottery_mathematics' },
      { label: 'Logarithmic scale', url: 'https://en.wikipedia.org/wiki/Logarithmic_scale' }
    ]
  },

  ruin: {
    title: 'Gambler’s Ruin & Betting Systems',
    summary: 'Gambler’s ruin models a player’s bankroll as a one-dimensional random walk with absorbing barriers at $0 (ruin) and a target goal $N. Even a small house edge makes eventual ruin overwhelmingly likely.',
    steps: [
      {
        heading: '1. Define the random walk',
        body: 'Start with bankroll a and target N. Each $1 bet moves you up by +1 with probability p or down by −1 with probability q = 1 − p.'
      },
      {
        heading: '2. Fair game (p = 0.5)',
        body: 'When the game is perfectly fair, your probability of hitting ruin before reaching N is simply 1 − a/N.'
      },
      {
        heading: '3. Biased game (house edge)',
        body: 'Let r = (1 − p)/p. The exact ruin probability becomes (r^N − r^a) / (r^N − 1), which rises steeply toward 100% as N grows.'
      },
      {
        heading: '4. Why Martingale fails',
        body: 'Doubling after every loss trades many small wins for a rare, catastrophic losing streak that hits your bankroll limit or table cap—leaving expected value unchanged.'
      }
    ],
    links: [
      { label: 'Gambler’s ruin', url: 'https://en.wikipedia.org/wiki/Gambler%27s_ruin' },
      { label: 'Martingale (betting system)', url: 'https://en.wikipedia.org/wiki/Martingale_(betting_system)' },
      { label: 'Kelly criterion', url: 'https://en.wikipedia.org/wiki/Kelly_criterion' }
    ]
  },

  dilemma: {
    title: 'Iterated Prisoner’s Dilemma & Evolutionary Game Theory',
    summary: 'In a single Prisoner’s Dilemma, defecting is the dominant strategy. When players meet repeatedly, cooperation can emerge and survive through reciprocity, retaliation, and forgiveness.',
    steps: [
      {
        heading: '1. The payoff matrix',
        body: 'Two players simultaneously choose Cooperate (C) or Defect (D). A dilemma exists when T > R > P > S (temptation > reward > punishment > sucker) and 2R > T + S.'
      },
      {
        heading: '2. Why one-shot play breaks down',
        body: 'In a single round, defecting pays more no matter what the other player does, trapping both players at mutual defection (P, P) instead of mutual cooperation (R, R).'
      },
      {
        heading: '3. Repeated play & Axelrod’s tournaments',
        body: 'In repeated matches, simple strategies like Tit for Tat succeed by being nice (cooperating first), provocable (retaliating against defection), and forgiving.'
      },
      {
        heading: '4. Noise & replicator dynamics',
        body: 'When miscommunication noise flips moves occasionally, forgiving strategies like Tit for Two Tats avoid endless retaliation cycles and dominate evolving populations.'
      }
    ],
    links: [
      { label: 'Prisoner’s dilemma', url: 'https://en.wikipedia.org/wiki/Prisoner%27s_dilemma' },
      { label: 'Tit for tat', url: 'https://en.wikipedia.org/wiki/Tit_for_tat' },
      { label: 'Replicator equation', url: 'https://en.wikipedia.org/wiki/Replicator_equation' }
    ]
  }
};
