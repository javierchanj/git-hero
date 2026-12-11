# ⚔️ git-hero

**A cute pixel-art RPG hero that levels up from your GitHub history.**

<p align="center">
  <img src="examples/newbie.svg" width="216" alt="A level 6 mage with wooden gear" />
  <img src="examples/archer.svg" width="216" alt="A level 21 archer with iron gear and sparkles" />
  <img src="examples/thief.svg" width="216" alt="A level 34 thief with golden gear" />
  <img src="examples/legend.svg" width="216" alt="A level 82 legendary warrior with a crown, cape and pet" />
</p>

Your username is the seed, so your hero's hair, eyes and pet are yours alone. Everything else is earned.

## How your hero grows

| Your history | Your hero |
|---|---|
| Account age + total contributions | **Level** and **EXP bar** |
| Level 10 / 25 / 50 | Gear upgrades: **Wooden → Iron → Golden → Legendary** |
| Top language (by bytes) | **Class**: Warrior (Java, Go, Kotlin, C#…), Mage (Python, R, Ruby…), Archer (JS, TS, HTML, CSS…), Thief (C, C++, Rust, Shell…) |
| 7-day best streak | ✨ sparkles |
| 30-day best streak | a cape |
| 100-day best streak | a mochi pet |
| 365-day best streak | a crown 👑 |
| A quiet gap of 60+ days | a cheek plaster (worn with honour) |

The hero bobs, blinks, and the clouds drift. It's a plain animated SVG, no GIFs.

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
          github-token: ${{ secrets.HERO_TOKEN || github.token }}  # a PAT counts private contributions
```

Then put it in your README:

```html
<p align="center"><img src="output/hero.svg" width="432" alt="my git-hero" /></p>
```

## Develop

Zero dependencies. `npm test` checks the sprites and stat maths; `npm run preview` redraws `examples/`.
Sprites are text grids in [`src/sprites.mjs`](src/sprites.mjs): one character per pixel, so new hair, weapons or pets are just new grids.
