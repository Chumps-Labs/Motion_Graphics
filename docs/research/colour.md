# Colour in 32 craft films, measured (2026-12-16)

The codex's colour entries and the colour rules in `mgs check` come from here (M5.5). The films are the bar the owner set on
2026-12-16: the 32 short craft films in [`tools/research/fetch_motion_set.py`](../../tools/research/fetch_motion_set.py).
Their videos were deleted after the motion pass, so colour is read from each film's contact sheets from the first research
pass: 977 frames, about 30 a film, spread through each film.

## How

[`tools/research/colour.py`](../../tools/research/colour.py) measures each frame in OKLab, a perceptual colour space, at 160
px wide, with the timestamp labels masked. Chroma under 0.03 reads as no colour; over 0.12 as vivid.

## What the films do

| Measure | Median | 90th percentile |
|---|---|---|
| Share of a frame with almost no colour | 90% | |
| Share of a frame in vivid colour | 0% | 6% |
| Vivid hues in a frame (30-degree bands filling at least 2%) | 0 | 2 |
| The ground's chroma (its largest flat area) | 0.006 | 0.049 |
| Hue sweep in smooth, coloured areas (degrees) | | 21.5 |

- **Frames with a coloured ground** (chroma over 0.06): 5%.
- **Frames with a colour gradient** (smooth colour over 20% of the frame, sweeping over 25 degrees of hue): 3%.

Top films build a neutral world and spend colour in small accents. Their grounds are near-white, near-black or grey;
gradients through several hues are almost absent.

## Our round 0, by the same measures

| | Bar | Qwen | Sonnet |
|---|---|---|---|
| Neutral share of a frame, median | 90% | 43% | 58% |
| Vivid share, 90th percentile | 6% | 94% | 93% |
| Frames with a coloured ground | 5% | 34% | 17% |

The cause was the engine: statements, devices and props defaulted to a ground of the full brand colour, and every ground swirled
other hues through it. Since 2026-12-16: grounds are flat (paper and ink made neutral, lightness the only variation), only the
end card defaults to the brand colour, and `mgs check` refuses films flooded with colour, multi-colour gradients in frames or
scene code, and slop palettes.

## Limits

- Contact sheets are JPEG at about 380 px a frame: fine colour detail and exact hues of thin lines are lost.
- "Vivid" and "neutral" are thresholds on chroma, not on what a viewer calls colourful; the ground is the most common coarse
  colour cell, which a large product can win.
- The gradient test looks for smooth, coloured areas whose hue spreads; a photograph of a sunset would count.
