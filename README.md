# ⚔️ git-hero

**An animated pixel-art RPG hero card for your GitHub profile that levels up with your history.**

<p align="center">
  <img src="examples/epic-warrior.svg" width="768" alt="A level 82 warrior with a crown and a slime pet in a snowy forest clearing, next to a status window" />
</p>

Your hero stands in a forest clearing, idles, then does their class move every few seconds:
the Warrior swings a sword, the Mage thrusts a staff, the Archer draws and fires, and the Thief slashes with a dagger.
The forest follows the calendar: cherry blossom in spring, fireflies in summer, falling leaves in autumn, snow in winter.
The status window shows your level, EXP, streak and stats, plus the gear you've earned and what's still locked.

<p align="center">
  <img src="examples/sprout-mage.svg" width="384" alt="A level 6 mage in spring" />
  <img src="examples/golden-thief.svg" width="384" alt="A level 47 thief with a cape and a bat pet in autumn" />
</p>

## How your hero grows

| Your history | Your hero |
|---|---|
| Account age + total contributions | **Level** and **EXP** |
| Level 10 / 25 / 50 | Gear: **Wooden → Iron → Golden → Epic** (armour, staffs and bows upgrade) |
| Top language (by bytes) | **Class**: Warrior (Java, Go, Kotlin, C#…) · Mage (Python, R, Ruby…) · Archer (JS, TS, HTML, CSS…) · Thief (C, C++, Rust, Shell…) |
| Current / best streak | **HP** bar |
| Commits · PRs · reviews · stars | **STR · DEX · INT · LUK** |
| 7-day best streak | ✨ sparkles |
| 30-day best streak | a cape |
| 100-day best streak | a pet: slime, bee or bat |
| 365-day best streak | a crown 👑 |

## Character creation

Your username picks a look that's yours alone. Prefer to choose? Every piece can be set:

<p align="center"><img src="examples/wardrobe.svg" width="896" alt="Eight heroes with different bodies, hairstyles, classes and gear" /></p>

| Input | Options |
|---|---|
| `body` | female, male |
| `skin` | light, amber, olive, bronze, brown, black |
| `hair` | bangs, bob, long, pixie, ponytail, pigtails, spiked, messy1, princess, curly_short |
| `hair-color` | blonde, dark brown, black, pink, violet, blue, platinum, ginger, rose, green |
| `eyes` | blue, brown, green, purple, gray |
| `glasses` | none, round |
| `pet` | slime, bee, bat |

## Use it on your profile

In your `<username>/<username>` repo, add `.github/workflows/hero.yml`:

```yaml
name: hero
on:
  schedule: [{ cron: '0 3 * * *' }]   # level up daily
  workflow_dispatch:
  push: { branches: [main] }
permissions:
  contents: write
jobs:
  hero:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: javierchanj/git-hero@main
        with:
          github-token: ${{ secrets.HERO_TOKEN || github.token }}  # a PAT lets private contributions count
          # body: female
          # hair: pigtails
          # hair-color: pink
```

Then show it in your README:

```html
<p align="center"><img src="output/hero.svg" width="768" alt="my git-hero" /></p>
```

## Art and licences

All the pixel art is from the **[Liberated Pixel Cup](https://lpc.opengameart.org/)** (LPC), made by many artists and shared under
CC-BY-SA 3.0 / GPL 3.0 (some pieces also OGA-BY or CC0). Characters come via the
[Universal LPC Spritesheet Character Generator](https://github.com/sanderfrenken/Universal-LPC-Spritesheet-Character-Generator);
the forest tiles and pets from the [LPC Base Assets](https://opengameart.org/content/liberated-pixel-cup-lpc-base-assets-sprites-map-tiles).
Every artist is credited in [`assets/lpc/CREDITS.md`](assets/lpc/CREDITS.md) and [`assets/lpc-base/CREDITS.TXT`](assets/lpc-base/CREDITS.TXT).
The hero cards git-hero makes are built from that art, so they carry the same terms; each card names its source in its SVG description.

The code (everything in `src/` and `scripts/`) is MIT licensed.

## Develop

Zero dependencies, Node 20+.

```sh
npm test                      # art is all there, stats maths, every class/tier/body composes, every season renders
npm run preview               # redraws examples/
node scripts/fetch-lpc.mjs    # re-download the character art from the LPC generator (maintainers only)
```
