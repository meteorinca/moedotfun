# Hand Artwork Needed

These demos currently use placeholders (text codes, no images, or basic generated SVG) where hand-drawn art would make them much better.

**Shared style notes**
- Pick one consistent style for the whole site (for example, flat vector with soft outlines).
- Preferred format: **SVG** (scales cleanly, small files). Use PNG/WebP at 2x size only for painted art.
- Put files in `assets/demos/<demo-name>/` and use the kebab-case file names listed below.
- Transparent backgrounds unless noted.

---

## 🔴 High priority

### Deep Sea — `demos/deep-sea/index.html`
**Placeholder now:** each creature shows a 3-letter text code (`.creature-glyph`, line ~386, and the modal `#m-glyph`, line ~445).
**Needed:** 16 illustrations, ~256×256, light or glowing linework that reads on dark blue/black backgrounds.

| File | Subject | Zone |
|---|---|---|
| `bottlenose-dolphin.svg` | Bottlenose Dolphin | Sunlit |
| `dive-limit.svg` | Recreational Dive Limit (scuba diver) | Sunlit |
| `blue-whale.svg` | Blue Whale | Sunlit |
| `great-white-shark.svg` | Great White Shark | Twilight |
| `giant-pacific-octopus.svg` | Giant Pacific Octopus | Twilight |
| `giant-squid.svg` | Giant Squid | Twilight |
| `coelacanth.svg` | Coelacanth | Midnight |
| `anglerfish.svg` | Anglerfish (with glowing lure) | Midnight |
| `vampire-squid.svg` | Vampire Squid | Midnight |
| `titanic-wreck.svg` | Wreck of the Titanic | Midnight |
| `dumbo-octopus.svg` | Dumbo Octopus | Abyss |
| `hydrothermal-vents.svg` | Hydrothermal Vents | Abyss |
| `giant-sea-spider.svg` | Giant Sea Spider | Abyss |
| `barreleye-fish.svg` | Barreleye Fish (see-through head) | Trenches |
| `mariana-snailfish.svg` | Mariana Snailfish | Trenches |
| `challenger-deep.svg` | Challenger Deep (trench floor or marker) | Trenches |

Optional: 5 subtle background layers for the zones (Sunlit, Twilight, Midnight, Abyss, Trenches).

### Spend Billions — `demos/spend-billions/index.html`
**Placeholder now:** item cards show only text (tier, name, cost). There is no image slot (lines ~495–500).
**Needed:** 18 item icons, ~200×200, all in the same framing. Add an `<img class="item-art">` to the card template.

`big-mac`, `flip-flops`, `video-game`, `airpods-max`, `gaming-rig-pc`, `rolex-watch`, `cybertruck`, `suburban-home`, `mcdonalds-franchise`, `super-bowl-ad`, `private-island`, `falcon-heavy`, `boeing-747`, `mona-lisa`, `nba-franchise`, `aaa-game-studio`, `ai-supercomputer`, `moon-base`

> ⚠️ Draw generic or parody versions. Don't copy trademarked logos (McDonald's, Rolex, Tesla, Apple, NBA, Boeing) or the actual Mona Lisa painting.

---

## 🟡 Medium priority

### Design a Robot — `demos/design-robot/index.html`
**Placeholder now:** parts are simple geometric inline SVG (`faces` / `arms` / `bases`, lines ~405–600). It works, but it's basic.
**Needed:** hand-drawn SVG parts that line up with the existing `viewBox="0 0 220 370"` anchors, so they can be swapped in without layout changes.
- **Faces (6):** Standard, Alert, Scan, Glitch, Cyclops, Night
- **Arms (5):** Standard, Claw, Blade, Shield, Multi-Joint
- **Bases (5):** Wheel Drive, Rocket Jets, Hover Disk, Bipedal, Tank Treads
- Plus the body/torso piece.

### Life Checklist — `demos/life-checklist/index.html`
**Placeholder now:** text only.
**Needed:** 5 category badges, ~128×128 (Early Wonders & Childhood, Tech Craft & Ingenuity, Adventure & World Exploration, Creativity & Mastery, Epic Life Achievements). Optional: a badge for each rank.

---

## 🟢 Low priority / nice to have

- **Coinflip:** hand-drawn heads and tails coin faces (currently drawn on canvas).
- **Lofi Beat Maker:** cozy lofi scene illustration for the header or background.
- **Planet Generator, Boids Lab, Time Progress:** fully generated, so no art is needed. They could still use a thumbnail or cover image for the demo index.
- **All demos:** one 1200×630 social/OG preview image each.
