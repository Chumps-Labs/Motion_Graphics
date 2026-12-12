# Report: Phase 3 (design), 2026-12-12

For the owner. The design is decided and written in [`../plan.md`](../plan.md). Nothing was spent, published or signed up
for. The build (Phase 4) hasn't started.

## What you should know first

**HyperFrames now sells most of what we planned to sell.** Paste a URL and its Studio app builds a launch video from the real
screens, with brand kits, a storyboard step and cut-downs for each channel. It's free, or $25 a month for Pro. Our market
research called that combination uncovered, and that is no longer true ([their page](https://hyperframes.studio/tools/product-launch-video-maker)).

I still recommend going ahead, with a changed bet: **better videos, more reliably**, instead of being first. That has to be
proven early and cheaply, so the second milestone is a stop-or-go gate. We finish one demo, then compare it blind with real
launch videos and with a HyperFrames video made from the same brief. You're one of the three judges. If we lose, we stop before
building the web app.

## What I decided

1. **Our own render engine.** I ran the same scene through all three options. The picture looks identical in each.

   | 30-second video | With your GPU | Without a GPU | Licence |
   |---|---|---|---|
   | **Ours** | **22 s** | 74 s | none |
   | Remotion | 29 s | 76 s | free up to 3 people, then at least $100 a month |
   | HyperFrames | 45 s | 62 s | free, but it's our rival |

   The motion code runs unchanged in all of them, so switching later is cheap. The main risk is that playing screen
   recordings inside a video is untested in our engine. That's the first thing to prove, with Remotion as the fallback.
2. **AI agents write a short scene description, not code.** They choose from shot types that are already tuned, so a weak
   model can still make a good video.
3. **Sound gets extra effort.** Among software launch videos it has the strongest link to hype, and only 4 of 36 do better
   than plain background music. The evidence is thin, but it's a cheap way to stand out.
4. **The scoring rule changed.** Your brief assigns the research conclusions to Opus, so I re-checked them. One needed a fix:
   part of the old scoring came from hardware films and doesn't hold for software. The bar stays at 3.6 out of 5,
   which only 4 of the 36 software launches reach.
5. **GSAP is banned.** Most HyperFrames content uses this animation library, but its free licence bars tools that compete
   with Webflow's animation builder, and our web app could count as one.

## What it should cost to run

About **7 cents of computing per video** for all four formats, plus 10–60 cents of AI calls. Both are estimates. The first
comes from measured render times at Amazon's list price.

## What I need from you

Nothing blocks the next step. Later:
- **At the gate (M2):** pick the better video in a few blind pairs, then say go or stop.
- **Music:** listen to the first generated tracks and decide whether to license a catalogue.
- **Pricing:** still yours. It now has to make sense next to free and $25 a month.
- **The public repo:** this plan, including how we'd compete with HyperFrames, becomes public if it's pushed. It's
  committed on your PC only, until you say so. The repo also has no licence file, so others can read the code but not reuse it.

## What I'm unsure about

- The research sample is small: 36 software videos. I use the score as a minimum, and blind comparisons as the real test.
- The speed test used a 10-second scene, looped for the longer runs, on one laptop. The no-GPU figures are single runs.
- I haven't judged HyperFrames' finished videos yet, only its engine and its claims. The gate does that.

## Next

Milestone 1: one JSON file in, a 20-second video out in 16:9 and 9:16, with automatic sound and layout checks.
