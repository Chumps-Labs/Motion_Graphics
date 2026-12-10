---
id: <id>                      # kebab-case <company>-<product-or-event>-<year>; matches corpus.json
title: ""
company: ""
product: ""
category: saas | consumer-app | dev-tool | ai-product | hardware | dtc
format: launch-film | keynote-segment | feature-announcement | changelog | ph-launch | social-post | hero-loop | app-store-preview | teaser | brand-film
release_date: YYYY-MM-DD
primary_url: ""
section: ""                   # "start-end" seconds if only part of a longer video is analysed
duration_s: 0
aspect_ratios: ["16:9"]
made_by: ""                   # in-house | <agency> (source URL) | unknown
control: false                # true = a well-made video that did NOT take off
analysed_from: ""             # e.g. "720p download; hook strip; 3 contact sheets; transcript; 2 extra frame strips"
analyst: ""                   # e.g. "sonnet subagent, 2026-12-10"
reviewed_by: ""               # the lead fills this in
---

# <Title> — <Company> (<YYYY>)

## 1. Snapshot
Two to four sentences: what the video is, what it launches, who made it, and why it's in the corpus.

## 2. Hype numbers
<!-- HYPE:AUTO -->
Filled by `tools/research/build_corpus.py` from the metrics pull. Analysts are not shown these numbers, so
popularity can't bias the craft ratings.

## 3. Structure
**Measured** (copied from `analysis.json`, not eyeballed): duration · shots · cuts/min ·
median / p10 / p90 shot length · cuts in the first 5 s · time of the first cut.

**Hook (0–3 s):** a frame-by-frame account with timestamps. Hook tags: `hook:…`
- First product visual at _ s · first readable text at _ s · first logo at _ s

**Narrative arc:** one line, plus its `arc:` tag.

| # | Start–end (s) | Section | Beats (what changes) | On screen | Notes |
|---|---|---|---|---|---|

**Energy curve:** where it peaks and where it breathes (cite activity-curve peaks with timestamps).

## 4. Motion
- **Camera:** 2D and 3D moves, UI zooms (scale change and duration), parallax, depth of field.
- **Product UI treatment:** mockups, rebuilt vs recorded UI, exploded layers, morphs, highlights, cursor choreography.
- **Typography:** typeface (identified, or its class), weights, size as % of frame height, kinetic
  techniques, words per card, hold time per card (s), case, alignment, position.
- **Colour:** background, palette (approximate hex values from frames), use of the accent, contrast.
- **Transitions:** counted by type (e.g. 14 hard cuts, 3 zoom-throughs, 2 mask wipes).
- **Easing and timing:** curve shapes seen, move durations (frames at fps), amount of overshoot, stagger
  offsets, anticipation, motion blur, frame rate. Name the frame strips you used.
- **Signature moves:** two to four techniques worth learning as patterns (not cloning).

## 5. Sound
- **Music:** genre, measured BPM (and whether it sounds right), energy arc, drops and hits (timestamps).
- **Cut-to-beat (measured):** _% of cuts within ±100 ms of a beat vs _% expected by chance → lift _.
- **Sound design:** whooshes, clicks, risers, impacts, and how they sync to motion (timestamps).
- **Voice:** none / VO / dialogue / captions; words per minute (from the transcript); tone.
- **Loudness (measured):** integrated LUFS, true peak.

## 6. Ending
CTA text and timing, end-card duration, logo sting, URL / handle / QR / price / date, aspect ratio(s)
and the platform versions known to exist.

## 7. Craft assessment
- **Strongest craft moments:** the specific moments that would stop a viewer, with timestamps.
- **Weakest points:** what a top motion studio would fix, with timestamps.
- **Likely non-craft factors** (from the content only, no numbers): product novelty, brand, timing or
  controversy that is visible or audible in the video itself.

## 8. Pattern tags
Tags from [`../patterns.md`](../patterns.md), comma-separated; only what is visible or audible.

Proposed tags: `new:tag` — one-line definition.

## 9. Evidence
- Local frames: `D:\MotionSaaS\research\videos\<id>\` (hook strip, contact sheets, extra strips). Research
  only, never redistributed.
- Timestamps are seconds from the start of the primary URL's video (or of `section`, if set).
- Open questions the frames couldn't settle:

## 10. Scorecard
Fill every field; use `null` only when the dimension doesn't apply. Anchors are in the sheet brief.

```json
{"hook": 0, "clarity": 0, "motion": 0, "product_shown": 0, "typography": 0, "sound": 0, "pacing": 0,
 "ending": 0, "overall_craft": 0, "style": "", "best_moment_s": 0, "weakest": ""}
```
