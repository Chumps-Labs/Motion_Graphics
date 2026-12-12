# Launch-video rubric v0.1

Scores any launch video, ours or a competitor's, on the craft items that the Phase 1 corpus links to hype,
plus delivery gates and provisional pattern checks. It estimates craft. It does not predict sales.

> **Owner's decision, 2026-12-12:** the owner alone judges which video is better. This rubric is a checklist for making videos, not
> a verdict. Nothing is accepted or rejected on its score.

**Status: v0.1, provisional.** Built from 56 short launch videos (≤ 240 s) that have both a blind breakdown sheet
and a hype score. Evidence and caveats: [`hype-corpus.md`](hype-corpus.md). Re-fit when the corpus reaches
about 100 analysed videos, and validate on a holdout before treating any weight as fixed.

## Procedure

1. **Measure.** `tools/research/analyze.py run --id <id> --url <url>`, then `digest --id <id>`. The digest
   is hype-blind by design, so popularity can't leak into the rating.
2. **Gates** (section 1). Any failure must be fixed before the video ships.
3. **Rate blind.** One analyst writes a sheet from the packet (`analyze.py packet --id <id>`), and the local
   model rates the same inputs. Use the mean of the two. Where they differ by more than 1 point on
   overall craft, a second analyst rates the video.
4. **Composite** (section 3) and **bar**: at least 3.6 places a video in the top quarter of the corpus.
5. **Pattern checks** (section 4). Report which are present. Don't score them.

## 1. Gates

Pass/fail. Gates G1–G4 come from craft rules; G5–G6 are delivery rules, not hype predictors.

| ID | Gate | Threshold | Source | Check |
|---|---|---|---|---|
| G1 | Legibility, 9:16 | every text ≥ 48 px at 1080×1920; headlines 7–10% of height | craft §7 (secondary) | frame measure |
| G2 | Legibility, 16:9 | every text ≥ 32 px | craft §7 (heuristic) | frame measure |
| G3 | Contrast | body and captions ≥ 4.5:1; headlines ≥ 3:1; scrim if below | craft C-1 (WCAG, official) | luminance sample of the worst frame |
| G4 | Safe zones | text inside the 5% title-safe rect; 9:16 overlay zones clear (top 270, bottom 672, or 1014 with captions) | craft L-2, L-4 | layout check |
| G5 | Delivery | H.264, tagged BT.709, requested aspect ratio; App Store previews 15–30 s, ≤ 30 fps, ≤ 500 MB | craft §9 | ffprobe |
| G6 | Audio | track present, or silent with burned-in captions (autoplay) | craft §9; `fmt:silent-autoplay-ready` | ffprobe, then a visual check |
| G7 | Loudness (report only) | our master at −14 LUFS integrated, ≤ −1 dBTP | craft B-7 (platform convention, not verified per platform) | `analyze.py` loudness |

G7 is reported, not gated. Corpus videos were −19 LUFS on median, and loudness did not predict hype there (ρ = −0.08).

## 2. Blind craft scorecard

Score each item 1–5 on the anchors below. `overall_craft` is 1–10. The anchors are the ones the sheet
analysts used, so ratings from the two sources are comparable.

| Item | 5 | 3 | 1 |
|---|---|---|---|
| `product_shown` | the real product, crisp, working, in its best light | shown plainly | barely shown, or not at all (null if there is nothing to show) |
| `ending` | a memorable sting and a clear next step | a plain logo card | the video just stops |
| `sound` | music and effects designed to the picture | a music bed under the pictures | clashing or poor (null if silent by design) |
| `motion` | custom easing and layered choreography; motion carries meaning | standard fades and slides, consistent | static or jerky |
| `clarity` | a stranger knows what it is and why it matters within 10 s | understood by the end | unclear |
| `hook` | motion or a clear promise within 1 s | a competent opener | a static card or dead time (see section 5: not predictive in v0) |
| `typography` | deliberate hierarchy, always legible | a readable default | cramped or unreadable (null if no text) |
| `pacing` | rhythm with intent, breathing or accelerating | steady | drags or frantic (see section 5) |
| `overall_craft` (1–10) | 10 = a top-agency showpiece | 6 = solid in-house work | 3 = amateur |

## 3. Composite (v0.1)

Composite = **plain mean** of six items: `product_shown`, `ending`, `sound`, `motion`, `clarity`, and `overall_craft ÷ 2`
(so every term is on the 1–5 scale). Skip a null item and average the rest.

**The bar is ≥ 3.6.** For software launches, also aim for `sound` and `product_shown` of 4 or more.

| Equal-weight composite | 25th | median | 75th | 90th | at or above 3.6 |
|---|---|---|---|---|---|
| All 56 videos | 3.08 | 3.25 | 3.62 | 4.04 | 14 |
| 36 software launches | 3.06 | 3.21 | 3.35 | 3.67 | 4 |

**Why equal weights (changed 2026-12-12).** v0 weighted the items by their fitted correlations. The Phase 3 re-check
([`_work/recheck.md`](_work/recheck.md)) found that the weights don't generalise to the videos we make:

| ρ with hype | All 56 | Software only (36) |
|---|---|---|
| v0 weights, in-sample | 0.66 | 0.52 |
| Weights refitted, tested on held-out videos (5-fold) | 0.61 | **0.32** |
| Equal weights, nothing fitted | 0.62 | **0.50** |

**What holds for software launches:** sound (ρ 0.47, 95% interval 0.19 to 0.67) and product shown (0.42, 0.11 to 0.67).
Ending, motion, clarity and overall craft have intervals that include zero there; much of their link comes from hardware
films. Sound deserves a caution: 30 of the 36 software videos scored exactly 3, so its link rests on six videos.

**Known problem:** ratings bunch around 3. Pairwise comparison ("which of these two is better made?") is the main measure
from Phase 4 on; the composite is the floor.

## 4. Pattern checks (provisional, do not score)

Tags from [`patterns.md`](patterns.md), tested with Mann–Whitney on hype and Benjamini–Hochberg correction across 83 tags.
Only `human:hands-on-product` reaches q < 0.1. Treat all as leads.

| Present, linked to more hype | n | Difference in median hype | q |
|---|---|---|---|
| `human:hands-on-product` | 18 | +28 | 0.06 |
| `vo:pro-narrator` | 7 | +36 | 0.17 |
| `ease:linear-drift` | 8 | +34 | 0.17 |
| `ui:device-mockup` | 7 | +33 | 0.16 |
| `vo:dialogue` | 15 | +22 | 0.17 |
| `cam:macro` | 24 | +21 | 0.17 |

| Absent, or linked to less hype | n | Difference | q |
|---|---|---|---|
| `hook:ui-in-motion` | 10 | −31 | 0.17 |
| `snd:music-only` | 22 | −27 | 0.17 |

`snd:music-only` agrees with the sound rating: music alone, without designed sound, does not earn hype here.
`hook:ui-in-motion` is mostly in small-product launches (8 of 10 score below 41). That may be a product-size effect.

## 5. What the corpus does not support (yet)

- **Hook.** The hook rating does not predict hype (ρ = −0.07). The hook is still a craft requirement, but
  don't treat it as a hype lever until a retest. Our hook ratings may be too uniform to separate videos, and
  many films open on an unavoidable brand card.
- **Pacing and beat sync.** Neither predicts hype (pacing ρ = 0.03; edit-to-beat lift ρ = 0.12).
- **Loudness, duration.** Duration correlates (ρ = 0.47), but it is probably confounded by brand and format.
  Don't write a length rule from it.
- **Typography.** No signal (ρ = 0.00). Keep it as a legibility gate only (G1–G3).

## 6. Versions

- **v0:** fitted weights.
- **v0.1 (now):** equal weights, after the Phase 3 re-check (§3). Items, gates and tags unchanged.
- **v1 (next):** a holdout (split the corpus, fit on half, test on the other); a pairwise rater; the hook
  retested on a sample built to vary the opening; long-form videos added once their sheets exist.
- **Not in the rubric:** views and follower counts (not craft); the 16 videos with a paid-view flag stay in the
  corpus but get the lowest weight in the hype target.
