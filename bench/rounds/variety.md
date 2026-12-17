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

| Brief | Look chosen | Mix | Through-line (Qwen's own) | Arc |
|---|---|---|---|---|
| even (bill splitting) | playful | world gradient, pace brisk | the receipt travels: photographed, read, split into four shares, each turning into a paid tick | one flow demo |
| halo (desk lamp of aluminium and oak) | warm material | pace calm | the light travels: cool morning white to low amber, one day over one object | hero reveal |
| tallyport (month-end close) | colour block | none | one figure, $107,377.50, until one click zeroes it; one sentence split across blue cards | problem, solution, next step |
| tandem (shared bank account) | gradient pop | type rounded, texture grain | pairs (two cards, two receipts), and the word "ours" | manifesto with a feature spine |
| forgeline (live previews per pull request) | night UI (third run) | type mono, pace brisk, cut glitch, texture lines | one violet line: typed as `git push`, becomes the 40-second count, the preview link, and is erased on merge | prompt, then result |

Five briefs, five looks, four of them mixed; through-lines of four kinds (an object that travels, light, a figure and a sentence, pairs); four story shapes. Forgeline was planned three times (the first stopped, the second gave an empty film) and chose neon, then signal, then night UI, each mixed with mono type: Qwen holds to what the brief needs (terminal culture) and varies the rest. Each
reason names the product and its audience ("a friendly consumer app sold on Instagram and TikTok", "a touchable object in
aluminium and oak", "finance leads scrolling X, LinkedIn and Product Hunt"). Storyboards on
`D:\MotionSaaS\bench\looks-qwen\index.html`.

Seen in the run:

- **The shot-list stage had no schema**, so one prose answer stopped Forgeline. Now it has one, and every stage asks once
  more when an answer has no JSON.
- **Qwen's look at its own storyboard answered in prose every time** (five of five, Forgeline even when asked twice): no
  changes came from it. Open: probably the picture and the schema together; the stage is not fatal.
- **A valid but empty film passed:** Forgeline's second run wrote two shots (a typed line and a code shot changing "x" to
  "x") where its shot list had twelve. A guided film must now carry its shot list (at least 60% of it), last 15 s, end on an
  end card, and a code shot must change something; the third run wrote all twelve.
- **3D shots kept the old type** (a bold grotesk caption next to a mono film): their captions now take the look's type.
- **A number with a word after it overflowed** ("9 seconds" in Even): the fitter treated the no-break space as a space and
  sized the number for two lines. Fixed for every look; numbers like "40%" never showed it.
- **Qwen misread one colour:** it called Even's lavender accent "lime". The engine draws from brand.json, so the film is right.
- **Slow:** 16 to 52 minutes a brief, mostly writing the whole video.json (up to 26 minutes for one round of Tallyport) and
  looking at the storyboard (8 to 14 minutes).
