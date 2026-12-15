# The craft codex

What top editors, motion designers, 3D artists and colourists actually do, and why, written as decisions a model can act on
(M5.5, part T1). The entries live in [`packages/studio/craft/`](../../packages/studio/craft/), one file per trade, checked by
the `CraftEntry` schema in [`packages/spec/src/craft.ts`](../../packages/spec/src/craft.ts).

## Why it exists

Models, especially small local ones, write weak copy and can't make good 3D or shaders, but they read a harness well and act
on guidance. So the craft is captured once, as reasons, and handed to the model at the moment it decides: planning a
transition, it gets the entries for `transition`, not the whole guide. The harness's own parts (the director, the style packs,
the checks) are built from the same entries, so the guidance and the machine never disagree.

## One entry

| Field | What it holds |
|---|---|
| `situation` | when it applies, in one sentence |
| `do` | what top artists do |
| `why` | what it does for the viewer |
| `numbers` | the values, with units in their names |
| `examples` | where it happens in our research films, with times |
| `avoid` | the mistake it prevents, as it looks on screen |
| `check` | how a film can be measured against it |
| `harness` | where mgs already does it, so a model need not |
| `evidence` | `measured` (our research films), `practice` (established craft), `official` (a published spec), `owner` (the owner's pick) |
| `sources` | research film sheets, craft.md rule ids, books, pages |

Everything is in our own words. Sources are named; nothing is copied from them.

## Using it

- `mgs craft transition` (or `pace,entrance`, or any of the decisions `mgs craft --help` lists): the entries for those
  decisions, as a model reads them best.
- `mgs guide craft`: all of it, by decision.
- In code: `craftFor('transition')`, `craftGuide([...])` from `@mgs/studio`.

## Where the entries come from

- **Measured:** the 75 research films. Their breakdown sheets ([`../research/sheets/`](../research/sheets/)) record what
  happens when, and the corpus numbers ([`../research/craft.md`](../research/craft.md) section 0) compare tiers. Motion itself
  (speed curves, easing, holds, camera moves) is measured frame by frame by
  [`tools/research/motion.py`](../../tools/research/motion.py).
- **Practice:** the established craft of each trade: animation principles (Thomas and Johnston, *The Illusion of Life*),
  editing (Walter Murch, *In the Blink of an Eye*), motion specs (Material Design 3, Apple), photography and product lighting.
- **The owner:** verdicts on our own films, and each round of the taste bench.

## The bench

The same five briefs ([`../../bench/briefs/`](../../bench/briefs/)) are made by the local Qwen and by Antigravity, round
after round, and shown side by side: `node tools/bench/bench.ts page <round>`. The page shows counts, never scores; the owner
judges.
