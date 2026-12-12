# Phase 1: what makes a launch video hyped

Findings v0, 2026-12-12. Built from [`corpus.json`](corpus.json) (77 videos), 62 breakdown sheets
([`sheets/`](sheets/)), uniform metrics ([`_work/metrics/`](_work/metrics/)) and the correlation run
([`_work/correlations.md`](_work/correlations.md)). Rubric built from these results: [`rubric.md`](rubric.md).

**Read this first:** the sample is small (56 short launch videos carry both a craft rating and a hype score),
the craft ratings are compressed, and brand and product size confound most of what we see. The results below
are leads to test, not laws.

## Summary

- **Product visibility is the strongest link to hype.** A blind rating of "how well the product is shown"
  correlates with hype at ρ = 0.57 (p < 0.001). It still correlates at ρ = 0.38 after controlling for channel
  size.
- **The ending and the sound design follow.** An ending with a clear sting or next step (ρ = 0.41; 0.46 after
  the size control) and sound that is designed to the picture (ρ = 0.45; 0.27) both link to hype.
- **The opening does not predict hype in this sample.** The hook rating has ρ = −0.07 (p = 0.61). Our hook
  ratings may be too uniform to show a signal, so this needs a retest before anyone drops hook work.
- **Beat-locked cutting does not predict hype.** Edit-to-beat lift has ρ = 0.12 (p = 0.37). Pacing (cuts per
  minute, shot length) shows no link either.
- **Longer videos get more hype here** (ρ = 0.47), but the link may be an artifact: longer films are mostly big
  brands, and the score rewards likes, which long films collect more of. Treat it as a confound until tested.

### Re-checked on 2026-12-12: software launches behave differently

We make software launch videos, and 20 of the 56 scored videos are hardware or DTC films, which also score higher on hype
(median 65, against 42). Splitting them ([`_work/recheck.md`](_work/recheck.md)):

| Rating | All 56 | Software only (36), with 95% interval | Hardware and DTC (20) |
|---|---|---|---|
| Sound | 0.45 | **0.47** (0.19 to 0.67) | 0.03 |
| Product shown | 0.57 | **0.42** (0.11 to 0.67) | 0.35 |
| Clarity | 0.34 | 0.31 (−0.02 to 0.62) | 0.34 |
| Ending | 0.41 | 0.25 (−0.07 to 0.54) | 0.71 |
| Overall craft | 0.40 | 0.23 (−0.11 to 0.52) | 0.41 |
| Motion | 0.29 | 0.17 (−0.23 to 0.52) | 0.44 |

Only sound and product shown clearly hold for software. The ending result comes mostly from hardware films. Dropping the
control films doesn't change the picture. The rubric now uses equal weights because of this.

## 1. The corpus

| Dimension | Count |
|---|---|
| Videos | 77 |
| Hype-measurable | 69 (excludes six keynote sections, whose views belong to the whole event, and two spec films) |
| Controls (well-made films that did not take off, plus two spec films) | 11 (9 measurable, 2 spec) |
| Categories | hardware 23 · AI products 15 · SaaS 15 · dev tools 13 · consumer apps 8 · DTC 3 |
| Formats | launch films 54 · feature announcements 9 · keynote segments 7 · teasers 2 · changelogs 2 · other 3 |
| Hype score computed | 68 (the 9 without: the 8 non-measurable records, plus Sora 2, which has no like count) |
| Score confidence | high 43 · medium 12 · low 13 (low = fewer than 500 likes) |
| Breakdown sheets | 62 (61 short videos plus the Sora pilot) |

The target was at least 60 videos across SaaS, consumer, dev tools, AI, hardware and DTC: met. Twelve long-form
videos (more than 240 s, mostly livestreams and keynotes) have no sheet yet; most have hype data, and all are excluded from craft analysis. Three keynote
sections failed to download and are dropped.

## 2. How hype is measured (v1)

Hype score = 35% percentile of log likes + 40% percentile of *engagement outperformance* + 25% percentile of
likes per day since publish. Engagement outperformance is likes divided by what the channel's typical reach
would earn (median views of about 15–30 neighbouring uploads, times the corpus median like rate). Tiers: S
(top 15%), A, B, C. Method and code: [`tools/research/build_corpus.py`](../../tools/research/build_corpus.py).

**Why likes, not views:** views can be bought, and the corpus has 16 videos with a suspicious like rate
(under 0.25% on 500k+ views). Likes are harder to buy.

**Known biases to fix in v2:**
- *Likes per day* favours recent uploads, because the denominator grows with age. Early-engagement snapshots
  would fix this, but we don't have them.
- *X posts* use today's follower count as the baseline, not the count when they were posted.
- *Thirteen videos* have fewer than 500 likes, so their score is noise. They are flagged `hype_confidence: low`.

## 3. What we found

### 3.1 Blind craft ratings against hype (56 short launch videos)

Each sheet was written by an analyst who saw the video's measurements and frames, but not its views, likes or
rank. The analysts did see the company name, so brand halo is possible (see §4).

| Rating | ρ with hype | p | ρ, channel size held constant |
|---|---|---|---|
| Product shown | **0.57** | < 0.001 | **0.38** |
| Ending | 0.41 | 0.002 | **0.46** |
| Sound (designed to picture) | 0.45 | < 0.001 | 0.27 |
| Overall craft (1–10) | 0.40 | 0.002 | 0.32 |
| Clarity (understood in 10 s) | 0.34 | 0.009 | 0.16 |
| Motion | 0.29 | 0.03 | 0.21 |
| Hook (first 3 s) | −0.07 | 0.61 | −0.18 |
| Pacing | 0.03 | 0.81 | −0.03 |
| Typography | 0.00 | 0.98 | 0.02 |

An equal-weight composite of the six positive ratings (no fitting) reaches ρ = 0.61. That is the basis for the
rubric.

### 3.2 Measured features against hype

| Feature | ρ | p | Reading |
|---|---|---|---|
| Duration | 0.47 | < 0.001 | Longer films are hyped more here. Probably brand and format, not craft (§4). |
| Cuts in first 5 s | −0.25 | 0.06 | Weak: openings without a cut are slightly more hyped. |
| Edit-to-beat lift | 0.12 | 0.37 | No link. Beat sync is polish, not a hype lever. |
| Cuts per minute | −0.11 | 0.42 | No link. Pacing measured by cuts doesn't predict hype. |
| Loudness | −0.08 | 0.57 | No link. Corpus median −19 LUFS, not the −14 convention. |
| Frame brightness | 0.22 | 0.10 | Weak. Brighter films, slightly more hype. |

### 3.3 Pattern tags

83 tags were tested where at least five videos carry them. Eight pass a false-discovery correction at q < 0.2.
Only one (human:hands-on-product) reaches q < 0.1.

| Tag | n | Median hype with / without | Difference | q |
|---|---|---|---|---|
| `human:hands-on-product` | 18 | 71 / 44 | **+28** | **0.06** |
| `vo:pro-narrator` | 7 | 80 / 45 | +36 | 0.17 |
| `ease:linear-drift` | 8 | 79 / 45 | +34 | 0.17 |
| `ui:device-mockup` | 7 | 78 / 45 | +33 | 0.16 |
| `vo:dialogue` | 15 | 66 / 44 | +22 | 0.17 |
| `cam:macro` | 24 | 63 / 42 | +21 | 0.17 |
| `hook:ui-in-motion` | 10 | 29 / 59 | **−31** | 0.17 |
| `snd:music-only` | 22 | 37 / 63 | **−27** | 0.17 |

Tags describe what is on screen; hype differences are not causes. The negative ones may mark small-team demos
(8 of the 10 videos tagged hook:ui-in-motion score below 41). Retest on the next batch before using them.

### 3.4 Controls and within-brand spread

- **Controls** (nine measurable films chosen because they did not take off) have a median hype of 17, against 59
  for the rest. This is partly built in, because controls were picked for low performance, so it is not
  evidence on its own.
- **Within brands, hype varies widely.** Apple ranges from 44 to 84 across seven films, Google from 23 to 82,
  Linear from 14 to 45 and The Browser Company from 15 to 30. Brand explains part of hype, but the same brand
  makes both hits and misses, so the craft signal is worth testing inside brands.
- **Top ten by hype:** Framework Laptop 13 Pro, Tesla Optimus Gen 2, GPT-4o, Sora, MacBook Neo, NEO home robot,
  Google's Gemini-era film, iPhone Duo, Ray-Ban Meta, DJI Osmo Pocket 3. The Framework film is the instructive
  case: it has the top hype score and a middling craft rating (6/10), with a long, quiet, talking-head edit.
  Product, brand and audience did the work, not craft.

### 3.5 Sound and the cross-check

The local Qwen model (a second, blind rater, run in full on all 74 videos) agrees with the Sonnet analysts on
overall craft: Spearman ρ = 0.71, 94% within one point. Its ratings also link to hype (ρ = 0.33, p = 0.01).
That gives us a free second rater for the QA step later.

## 4. How far to trust this

- **Small sample.** 56 short launch videos, eight tags at q < 0.2, and one below 0.1. Treat every number here
  as a lead.
- **Brand halo.** Analysts saw company names. A famous brand may lift every rating, which would inflate the
  craft-to-hype link.
- **Reverse causation.** Big products get good films, and good films make products bigger. The data can't tell
  which came first.
- **Compressed scale.** Of 61 blind sheets, 46 score 6 or 7 overall. Thirty-four of 61 score 7 or higher, so
  the top-quartile cut of 7 is not a useful bar. Item ratings spread a little more (product shown SD 1.0; sound SD 0.5). A finer rater is needed for v1 (pairwise comparison).
- **Long analysis.** Most sheets run 1,500–1,800 words against a 900-word target. The extra length is mostly
  table detail, not new findings, but it costs tokens.
- **Missing data.** Product Hunt ranks exist for only a few launches, X metrics for four, and press pickup
  and signups for none. The long-form videos (>240 s) are not in any craft analysis.
- **Hype score v1 biases** (§2) and the paid-view heuristic (16 flags) are not validated against ground truth.

## 5. What this means for the rubric

Rubric v0 ([`rubric.md`](rubric.md)) uses the four positive craft items with the strongest links (product
shown, ending, sound, overall craft), plus motion and clarity, with weights from the partial correlations.
The hook and typography ratings stay as craft floors, not hype predictors, until a retest. The rubric
also lists the tags above as provisional checks.

## Files

- [`corpus.json`](corpus.json): one record per video; metrics with sources and retrieval dates, derived
  ratios, the measured analysis, the scorecard and tags.
- [`sheets/`](sheets/): 62 breakdown sheets. §2 is generated from the metrics; the scorecard is in §10.
- [`_work/correlations.md`](_work/correlations.md): every correlation and tag test (regenerate with
  `tools/research/correlate.py`).
- [`_work/local_ratings/`](_work/local_ratings/): the local model's second ratings (74).
- [`patterns.md`](patterns.md): the tag vocabulary.
