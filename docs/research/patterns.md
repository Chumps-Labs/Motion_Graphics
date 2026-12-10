# Pattern vocabulary (v0)

Every sheet tags its video with these IDs, and only with what is **visible or audible in the video**.
Consistent tags are what let us correlate patterns with hype, so don't invent synonyms. If nothing fits,
propose a new tag in the sheet's "Proposed tags" line with a one-line definition. The lead merges
proposals into the next version of this file.

## hook — the first 1–3 seconds
| Tag | Meaning |
|---|---|
| `hook:product-hero` | The product is shown whole within the first second |
| `hook:ui-in-motion` | Product UI is already moving in the first second |
| `hook:bold-claim` | Opens on a big text statement |
| `hook:problem` | Opens on the pain point or the "before" state |
| `hook:question` | Opens on a rhetorical question |
| `hook:number` | Opens on a stat or metric |
| `hook:result-first` | Shows the outcome before the how |
| `hook:mystery-tease` | Withholds the product (silhouette, macro detail, darkness) |
| `hook:pattern-interrupt` | An unexpected visual or sound built to stop the scroll |
| `hook:face-to-camera` | A person speaks to camera |
| `hook:sound-led` | A distinctive sound or music hit carries the open |
| `hook:logo-first` | Opens on the logo or brand |
| `hook:text-only` | Opens on a static text card with no product visual |

## src — what the pictures are (tag all that fill ≥ 15% of the runtime)
`src:motion-design` (designed 2D/2.5D graphics) · `src:cg-render` (3D product or abstract CG) ·
`src:live-action` · `src:generated-footage` (AI video) · `src:stock-footage` · `src:keynote-stage` ·
`src:talking-head`. Screen capture is already `ui:screen-recording`; rebuilt UI is `ui:rebuilt-vector`.

## arc — narrative shape
`arc:problem-solution-cta` · `arc:feature-montage` · `arc:demo-walkthrough` (one flow, end to end) ·
`arc:manifesto` (vision or values over visuals) · `arc:teaser` (withhold, then a date or waitlist) ·
`arc:story` (characters and narrative) · `arc:before-after` · `arc:list` (n features, one card each) ·
`arc:changelog` · `arc:prompt-then-result` (each output is preceded by the input that made it)

## pace — rhythm (back it with the measured numbers)
| Tag | Meaning |
|---|---|
| `pace:accelerating` | Cuts speed up into the climax |
| `pace:breathing` | Deliberate fast–slow–fast, with holds |
| `pace:constant-fast` | Above 40 cuts per minute throughout |
| `pace:long-takes` | Median shot longer than 4 s |
| `pace:beat-locked` | Cuts land on musical beats (measured alignment clearly above chance) |

## cam — camera language
`cam:push-pull-2d` · `cam:pan` · `cam:ui-zoom-to-detail` · `cam:3d-tilt-ui` (UI planes in perspective) ·
`cam:3d-orbit` · `cam:fly-through` (through layers or UI) · `cam:parallax-layers` · `cam:depth-of-field` ·
`cam:macro` (hardware close-ups) · `cam:whip` · `cam:handheld-sim`

## ui — how the product's UI is treated
`ui:device-mockup` · `ui:floating-panels` (UI cards floating in space) · `ui:exploded-layers` ·
`ui:rebuilt-vector` (UI recreated in a motion tool) · `ui:screen-recording` (real capture) ·
`ui:morph` (one state morphs into the next) · `ui:spotlight` (everything dimmed except the feature) ·
`ui:callouts` (annotations, labels, arrows) · `ui:data-animating` (charts, counters) ·
`ui:zoom-out-reveal` (the canvas or app is revealed by pulling back)

## cursor
`cursor:choreographed` (smooth, eased, intentional paths) · `cursor:click-feedback` (ripple or press) ·
`cursor:oversized` · `cursor:multiplayer` · `cursor:none`

## type — typography
`type:kinetic-word-by-word` · `type:letter-stagger` · `type:mask-reveal` (text rises out of a mask) ·
`type:scale-punch` (words punch in on beats) · `type:full-screen-statement` · `type:typewriter` ·
`type:text-morph` · `type:on-ui-labels` · `type:serif-display` · `type:mono-accent` ·
`type:minimal-copy` (≤5 words per card)

## col — colour
`col:dark-premium` (near-black background, one accent) · `col:light-minimal` · `col:brand-gradient` ·
`col:glow-bloom` · `col:saturated-pop` · `col:mono-plus-accent`

## tr — transitions
`tr:hard-cut` · `tr:match-cut` · `tr:zoom-through` · `tr:whip` · `tr:mask-wipe` · `tr:shape-morph` ·
`tr:element-carryover` (an element persists across the cut) · `tr:flash` · `tr:crossfade` · `tr:glitch`

## ease — easing and timing
`ease:expo-out` (fast start, long settle) · `ease:spring-overshoot` · `ease:anticipation` ·
`ease:linear-drift` · `ease:stagger-cascade` · `ease:motion-blur`

## 3d
`3d:hardware-render` (photoreal product CG) · `3d:ui-in-space` · `3d:abstract-shapes` · `3d:particles`

## snd — sound
`snd:cut-on-beat` · `snd:riser-to-reveal` · `snd:impact-on-logo` · `snd:ui-foley` (synced clicks and typing) ·
`snd:whoosh-on-transition` · `snd:silence-drop` (music cuts out for emphasis) · `snd:music-only` ·
`snd:licensed-hit-song` · `snd:silent` (no audio at all)

## vo — voice
`vo:none` · `vo:founder` · `vo:pro-narrator` · `vo:tts` · `vo:dialogue` · `vo:burned-captions`

## proof
`proof:customer-logos` · `proof:metrics` · `proof:testimonials` · `proof:press` · `proof:creator`

## human
`human:none` · `human:hands-on-product` · `human:lifestyle-actors` · `human:founder-on-camera` · `human:humour-skit` ·
`human:generated-people` (only AI-generated figures)

## end — ending and CTA
`end:logo-sting` · `end:url` · `end:cta-button` · `end:date-reveal` · `end:price` · `end:qr` ·
`end:waitlist` · `end:available-now` · `end:handle`

## fmt — format
`fmt:16x9` · `fmt:9x16` · `fmt:1x1` · `fmt:4x5` · `fmt:seamless-loop` · `fmt:silent-autoplay-ready`
(it reads fully with the sound off)
