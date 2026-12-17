# Variety: one harness, many looks (2026-12-17)

The owner found every film in one look: the Chumps Motion teasers (and the Tallyport films before them) copied one or two
reference films shot for shot. Why, and the style library that answers it: [docs/research/looks.md](../../docs/research/looks.md).
This round tests that the harness now makes different films. It shows what was made and how it looks, never a score: the
owner is the only judge.

## 1. The same film in all twelve looks

`node tools/bench/variety.ts looks D:\MotionSaaS\tmp\looks-demo D:\MotionSaaS\bench\looks-12`. One five-shot Chumps Motion
film (two statements, the storyboard screen clicked through, the editor pulled apart in layers, the end card), with nothing
changed but `"style": {"look": "<id>"}`. Storyboard strips on `D:\MotionSaaS\bench\looks-12\index.html`.

| Look | What changed on screen |
|---|---|
| gallery | near-white ground, small centred grotesk coming into focus, the words that aren't emphasised in grey, a slow drift; the end card stays white |
| night-ui | near-black ground, quiet type, held shots on a tilted plane, shots defocusing into each other, bloom |
| neon | black ground with a streak of the brand yellow sweeping across it and a faint edge light, dips through black at the turns |
| gradient-pop | a moving field of the brand's own yellow and red behind giant centred words that punch in; the product on black chapters |
| colour-block | statements and the end card on flat brand yellow, the product on white, giant words |
| manifesto | ink ground, lowercase serif with italic emphasis, film grain, dips through black where the ground changes |
| type-essay | white ground with ruler ticks and grid lines, quiet type, lines swapped in place without a cut |
| hardware-night | black void with a spotlight, wide heavy capitals (Archivo expanded), emphasis in red, grain; the end card black |
| warm-material | warm oat ground, plain sans with italic serif keywords, grain; the end card stays in the warm world |
| signal | black void, dot-matrix letters typed out behind a block cursor, glitch tears at the turns, static at the ends |
| playful | white ground, heavy rounded type that rises with overshoot, punch-ins |
| burst | ink ground, condensed capitals (Anton) swapped in, punch-ins, burst pace when the director times it |

Seen while making it: giant words at -0.045 em squeezed the gaps between words (loosened to -0.03); most films end inside their
own world, so the end card now stays on the world's ground except in colour block and gradient field; storyboards drawn
while another job draws can fail (twelve redrawn one at a time: all drawn).

## 2. Qwen 4 35B chooses (guided plan)

`node tools/bench/variety.ts plan looks-qwen`: the five bench briefs, one after another, each planned by the local model with
`mgs plan --guided`. The first stage shows every look in a shuffled order, the mixing options, and the looks used lately.

| Brief | Look chosen | Mix | Qwen's reason (short) |
|---|---|---|---|
| even (bill splitting) | playful | world gradient, pace brisk | a friendly consumer app sold on Instagram and TikTok; the brand's violet and lime as fields; a quick social pace |

(The rest are filled in as the run finishes.)
