# ⚔️ git-hero

**A cute pixel-art RPG hero that lives on your GitHub profile and levels up with your history.**

<p align="center">
  <img src="examples/golden-thief.svg" width="800" alt="A level 47 thief with golden gear, a cape and a pet on a floating island in autumn, next to a status window" />
</p>

Every hero is drawn from scratch, pixel by pixel, from your GitHub data. It stands on a floating island,
breathes, blinks and lives through the seasons: cherry petals in spring, fireflies in summer, falling leaves
in autumn, and snow in winter. The status window shows your level, EXP, streak and stats, plus the gear
you've unlocked and what's still locked.

<p align="center">
  <img src="examples/sprout-mage.svg" width="395" alt="A level 6 mage in spring" />
  <img src="examples/iron-archer.svg" width="395" alt="A level 26 archer in summer" />
</p>

## How your hero grows

| Your history | Your hero |
|---|---|
| Account age + total contributions | **Level** and **EXP** |
| Level 10 / 25 / 50 | Gear: **Wooden → Iron → Golden → Epic** |
| Top language (by bytes) | **Class**: Warrior (Java, Go, Kotlin, C#…) · Mage (Python, R, Ruby…) · Archer (JS, TS, HTML, CSS…) · Thief (C, C++, Rust, Shell…) |
| Current / best streak | **HP** bar |
| Commits · PRs · reviews · stars | **STR · DEX · INT · LUK** |
| 7-day best streak | ✨ sparkles |
| 30-day best streak | a cape |
| 100-day best streak | a mochi pet |
| 365-day best streak | a crown 👑 |
| A quiet gap of 60+ days | a cheek plaster, worn with honour |

## Character creation

Your username picks a look that's yours alone: hairstyle, hair colour, skin, eyes, accessories, shoes and pet.
Prefer to dress your hero yourself? Every piece can be chosen:

<p align="center">
  <img src="examples/wardrobe.svg" width="736" alt="Eight heroes with different hairstyles, classes, accessories and gear" />
</p>

| Input | Options |
|---|---|
| `hair` | fluffy, long, twintails, spiky, bob |
| `hair-color` | brown, black, blonde, pink, lavender, mint, ginger, silver |
| `skin` | porcelain, fair, tan, brown |
| `eyes` | brown, blue, green, purple, amber |
| `hair-accessory` | none, ahoge, ribbon, flower, star |
| `face-accessory` | none, hearts, star, glasses |
| `shoes` | brown, red, blue, white, black, pink |
| `pet` / `pet-color` | cat, bunny, none, leaf / snow, peach, mint, butter, lilac |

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
          # hair: twintails
          # hair-color: pink
```

Then show it in your README:

```html
<p align="center"><img src="output/hero.svg" width="800" alt="my git-hero" /></p>
```

## Develop

Zero dependencies, Node 20+.

```sh
npm test          # sprites line up, stats maths, every class/tier/season draws
npm run preview   # redraws examples/
```

Sprites are text grids in [`src/hero.mjs`](src/hero.mjs), one character per pixel, drawn as fills only:
outlines are added per part, which draws the soft lines between hair, face and clothes. New hair, hats,
pets or weapons are just new grids.

The art is original. It's inspired by the chibi style of classic 2D MMOs but contains no assets from any game.
