# Crystal eau de parfum

The camera moves from a gold nameplate to the cap, the atomizer and the full bottle. The four shots run for 12.5 seconds at 24 fps in a 1920 × 1080 frame.

## Direction

Edit `scenes/direction.ts` in a generated project. Its starting values are saved in `product.json`. The defaults are **ORELLE**, **Rouge du soir**, **original** and **1**.

- `name` sets the same hand-drawn Didone outlines on the plaque and the end card. Use 2–12 uppercase English letters, digits or single spaces between words. The letters scale together to preserve the stroke contrast.
- `line` sets the italic scent name. Use 2–32 printable ASCII characters. Short phrases of up to three words suit the final hold. The layout measures the font and wraps longer lines at a word boundary when possible. Long unbroken names can split across two lines. Run a full check after changing the copy. For a dense line, shorten the text or add beats to the last shot.
- `finish` colours the liquid, glass, lacquer plaque and light on the set. The original is garnet. The other finishes are `ocean`, `forest`, `graphite`, `plum` and `copper`. The black cap and gold metal keep their own reflections.
- `intensity` sets spray pressure from 0.6 to 1.4. Pressure scales the droplet count directly. Launch speed and the energy of the pump and spray cues follow its square root. The contact times stay fixed.

## Timing

At 120 BPM the shots last 5, 4, 8 and 8 beats. All times below are seconds from the start of the film.

| Shot | Time | Action |
| --- | --- | --- |
| `rouge` | 0–2.5 | Ease out from 4.32× to 2.61× while rotating the plaque from −28° to −16°. A narrow highlight passes across the gold. |
| `lift` | 2.5–4.5 | The cap first moves at 2.86. The magnetic catch releases at 3.05. The cap clears the gold pump by 4.04. |
| `mist` | 4.5–8.5 | The button drives two bursts at 5.11 and 6.58. Each spray cue trails the press by 30 ms. The return clicks follow the presses by 460 ms. |
| `soir` | 8.5–12.5 | The wordmark moves with the camera. The glass lands at 9.22. The cap snaps shut at 9.89. The full title settles by 10.78 and holds to the cut. |

## Construction and limits

`scenes/studio.tsx` builds the bottle from clipped SVG layers. Fourteen facets on each shoulder and 57 flutes on the cap catch the moving light. The landing kicks the liquid surface into a damped oscillation. A mirrored copy of the body follows it on the floor. The only raster texture is a 256 × 256 grain tile that moves once per frame.

At normal pressure each burst emits 3,020 seeded droplets over 243 ms. The nozzle moves with the pump. Small droplets slow sooner. The spray combines twelve groups of fine strokes, 155 soft patches of vapour and 42 glints. The same action times drive nine sound cues. Offline audio depends on the recordings available to the renderer.

The bottle silhouette, floral seal, EAU DE PARFUM designation and landscape framing are fixed. The scene uses its own outlines in `scenes/lettering.tsx`, Times New Roman italic and Arial. The generated logo file does not change the bottle. Keep the first three shot lengths and tempo together because the liquid and cue clocks use these cut times.
