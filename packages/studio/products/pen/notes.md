# The rollerball

A 12-second film for a 16:9 frame at 30 fps. The camera follows the light along the clip, cuts to the click, then follows the ball across warm cotton paper. The closing shot gives the signature and the instrument a moment together.

## Direction

Edit `scenes/direction.ts` to change the film. The starting settings are saved in `product.json`.

- `name` drives the barrel engraving, ink and caption. Use 2–12 uppercase English letters or digits, with a single space between words. ORLO keeps its original engraved mark, continuous cursive signature and model number 01. Other names use hand-drawn italic capitals and digits. Four to seven characters give the pen room to pause. Longer names fit the same writing time, so the strokes are faster and smaller.
- `line` is the caption after the slash. Use 2–32 printable ASCII characters. The closing shot measures the text and scales it to fit one line.
- `finish` changes the enamel and engraving. Choose `original` for vermilion, or `ocean`, `forest`, `graphite`, `plum` or `copper`. The steel, paper and ink keep their colours.
- `intensity` ranges from 0.6 to 1.4. It changes camera travel, pen tilt, glints and the landing. The default is 1. The tip and the clicks stay on the same clock.

The original pairing is **ORLO** with **0.5 mm retractable rollerball**. The pen geometry and the landscape framing are fixed. For a new identity or a new project title, generate a fresh project so the brand files and title also match.

## Timing

The four cuts use 4, 3, 10 and 7 beats at 120 BPM. Times below run from the start of the film.

| Shot | Seconds | Action and sound |
| --- | --- | --- |
| Crown | 0–2 | Track the engraving to the button. Start pressing at 1.78. |
| Point | 2–3.5 | The ball clicks into place at 2.067. Pull back along the machined tip. |
| Sign | 3.5–8.5 | Contact at 3.78. Finish writing at 7.38 and tap the dot at 7.72. |
| End | 8.5–12 | Retract at 8.9. Land at 9.57 and let the caption settle by 9.98. |

## How the shot works

`scenes/ink.tsx` uses one timed centreline for the drawn edge and the ball. The downstrokes press harder. Between strokes the ball lifts, its shadow softens and the ink stops growing. `scenes/letters.ts` holds the alternate glyphs. The writing sound spans the full gesture, including those brief lifts.

`scenes/studio.tsx` combines separate enamel and metal layers with a moving strip light and a paper texture. The PNGs ship with the film. To rebuild the six textures from source, run `node build-materials.mjs` in the repository's `packages/studio/products/pen` directory.

If you change shot lengths or BPM, adjust the scene times and sound cues together. In particular, keep the writing and final dot inside the Sign shot.
