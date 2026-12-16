# Bench round 0: the baseline (2026-12-15)

Five briefs, each made by the local Qwen 4 35B (through `mgs plan`) and by a Sonnet agent at medium reasoning with only the
harness (`mgs guide`, the commands, the examples). Before any M5.5 change. The films and each agent's report are in
`D:\MotionSaaS\bench\round-0\{qwen,sonnet}\<brief>\` (`REPORT.md` for Sonnet); the side-by-side page is
`D:\MotionSaaS\bench\round-0\index.html`. The owner judges the films; below is only what the makers ran into.

## What the makers did

- **Qwen** wrote built-in shots only and leaned on statements (the earlier Ledgerly plan was 7 statements of 9). Plans took
  2 to 6 minutes. Two of its films (Forgeline, Halo) render with check errors the planner cannot see, because those checks
  need a browser (contrast, safe areas).
- **Sonnet** stayed on built-in shots where the brief had screens (Tallyport, Even), and wrote code where it had none: four
  custom 3D scenes for Halo (it built the lamp itself), three custom 2D scenes and a rebuilt card prop for Tandem, one custom
  2D scene and a code diff for Forgeline. Every film passed `check`. **No agent watched its own motion**: each looked at one
  storyboard frame per shot and nothing else.

## What got in the way, by how many of the five Sonnet agents hit it

| # | Problem | Hit by |
|---|---|---|
| 1 | `check` and `storyboard` take 2 to 5 minutes, past an agent's tool timeout; no progress shown; the guide doesn't warn | 5 |
| 2 | No cheap way to see motion: storyboard frames sit mid-animation, one per shot; nothing shows a shot's moves | 5 |
| 3 | Contrast fails pairs the brand itself provides (paper or accent on the primary); default backdrops trip it; on custom 3D it samples the render and its fix ("change the backdrop") doesn't apply | 4 |
| 4 | The `prop` example in `guide spec` is an empty block | 4 |
| 5 | `guide all` is about 1,300 lines, truncated in a terminal, with a section repeated | 3 |
| 6 | The canvas size (1920x1080, 1080x1920) is never stated; `Scenery`, `Title` box sizing, `Logo`, `Icon` and `Svg` in scenes are thin | 3 |
| 7 | No built-in way to show a physical product that isn't a phone or laptop; prop parts look too limited for premium metal and glow | 2 |
| 8 | No recipe for a brief with no screens ("show the idea with objects and code"); the guide pushes `ui` and `device` | 2 |
| 9 | `ui` shots: how a click's `to` swaps screens, how beats are shared, how much actions shrink; regions can't be listed before a video exists | 2 |
| 10 | `metric` formatting: currency, thousands separators ("2,700 K"); only the end value is seen | 3 |
| 11 | Custom 3D: no camera recipe (lookAt, placing an object on screen), no exposure guidance for self-lit objects | 1 |
| 12 | `code` diffs: many added lines opening at once overlap; say to add 1 to 3 lines | 1 |
| 13 | The `card` prop template has its stripe and number on the front (a card's back) | 1 |
| 14 | The 3D end card can't take a backdrop, so it can break a film's palette | 1 |

## What this means for M5.5

- **Seeing comes before taste.** Problems 1 and 2 stop every maker, strong or weak, from judging its own motion. A fast,
  frame-free check and a cheap motion strip per shot come first (T3, T6).
- **Where taste lives in code, a weak model cannot follow.** Sonnet got its most designed moments by writing scenes; Qwen
  cannot. The ready-made parts of T5 (a product hero with a light sweep, objects that act out an idea) are how both get there.
- **Small, certain fixes:** 4, 5, 6, 10, 12, 13 and 14 are guide and template fixes, done before round 1.

## Measured against the bar (2026-12-16)

The owner set the bar on 2026-12-16: **all 32 measured craft films**; ours are not close to them yet. Our ten films were
measured with the same tool as the bar (`tools/bench/measure.py`; full table in `D:\MotionSaaS\bench\round-0\measured.md`).

| Measure | Bar (32 films) | Qwen | Sonnet |
|---|---|---|---|
| Moves that speed up into their end (exits, into a cut) | 26% | 2% | 6% |
| Still stretch, 90th percentile | 1.5 s | 2.8 s | 3.3 s |
| Share of time fully still | 16% | 19% | 32% |
| Median shot | 1.4 s | 4.0 s | 4.0 s |
| Neighbouring shots within 10% of each other's length | 16% | 47% | 44% |
| Picture speed, median (frame widths a second) | 0.028 | 0.013 | 0.024 |
| A move's length, median | 0.5 s | 0.4 s | 0.47 s |

**Both makers share every gap, so the gaps are in the engine, not the model:**

1. **Nothing leaves with energy.** Our shots arrive, settle and wait for the cut; the bar's films carry motion out of a shot
   and into the next one.
2. **Holds are dead.** Stillness lasts twice as long as in the bar; the custom 3D and statement-heavy films are the stillest
   (Sonnet's Halo 69% still, Forgeline 76%).
3. **Shots are long and the same length.** Every film's median shot is 4.0 s; the shot types' beat counts make neighbours
   equal.

So the first work after round 0 is in the engine and the director, which every model gets for free: exits that accelerate
and carry into the next shot, holds that stay alive (a slow push of about 1% a second, parallax, light), and lengths that vary
on the music. Guidance for the model (T3) comes after: no prompt can make a model fix motion the engine doesn't make.
