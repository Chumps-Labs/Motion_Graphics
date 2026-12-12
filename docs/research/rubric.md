# Launch-video rubric v0

Scores any launch video, ours or a competitor's, on the craft items that the Phase 1 corpus links to hype,
plus delivery gates and provisional pattern checks. It estimates craft. It does not predict sales.

**Status: v0, provisional.** Built from 56 short launch videos (≤ 240 s) that have both a blind breakdown sheet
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

## 3. Composite (v0)

Composite = weighted mean of the five items below plus `overall_craft ÷ 2` (so every term is on the 1–5 scale).

| Item | Weight |
|---|---|
| `ending` | 0.26 |
| `product_shown` | 0.21 |
| `overall_craft` (÷ 2) | 0.18 |
| `sound` | 0.15 |
| `motion` | 0.12 |
| `clarity` | 0.09 |

**Where the weights come from:** the partial correlations with hype, controlling for channel size (ending 0.46,
product shown 0.38, overall 0.32, sound 0.27, motion 0.21, clarity 0.16), normalised. Weights are fitted on
the same 56 videos, so the in-sample fit is optimistic. Checks:

| Version | ρ with hype | Note |
|---|---|---|
| Weighted (fitted) | **0.66** | in-sample |
| Equal weights, no fitting | 0.61 | the honest test of the composite's structure |
| Five items only, equal weights | 0.60 | without the 1–10 overall |

**Corpus distribution** (weighted composite, 1–5): median 3.30, quartiles 3.16 and 3.61, range 2.25–4.50. Videos
with hype of 60 or more have a median composite of 3.65, against 3.19 for videos with hype under 40. The bar is **≥ 3.6**.

**Known problem:** the 1–10 overall score is compressed (34 of 61 sheets score 7 or higher). Item scores
on the 1–5 scale spread a little more. For v1, add a pairwise comparison rater (which of two videos is better?),
which separates close films better than an absolute scale.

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

- **v0 (now):** the items, gates, composite and tags above. Calibrated on 56 videos; no holdout yet.
- **v1 (next):** a holdout (split the corpus, fit on half, test on the other); a pairwise rater; the hook
  retested on a sample built to vary the opening; long-form videos added once their sheets exist.
- **Not in the rubric:** views and follower counts (not craft); the 16 videos with a paid-view flag stay in the
  corpus but get the lowest weight in the hype target.
