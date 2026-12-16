# Motion in 32 craft films, measured (2026-12-16)

The craft codex's measured motion numbers come from here (M5.5, T1). The films are the short, motion-led ones from the
research corpus: product films, motion-design films and launch films with little speech, listed in
[`tools/research/fetch_motion_set.py`](../../tools/research/fetch_motion_set.py). They were fetched again at 720p with the
owner's OK, measured, and deleted; only the measurements are kept, in each film's `motion.json` (raw samples included) and in
[`motion/motion.json`](motion/motion.json) for the set.

## How

[`tools/research/motion.py`](../../tools/research/motion.py): optical flow (Farneback) 30 times a second on frames 320 px wide.
Speeds are in frame widths a second, so films of any size compare. Each shot (the cut list from the corpus analysis) is split
into camera motion (the median flow: pans; the radial part: pushes) and motion within the picture. A **motion event** is a
peak in speed found by prominence, bounded where speed falls back to 15% of the peak, at least 0.2 s long; its speed curve
between those bounds is the easing that was used, and where it peaks gives its shape.

## What the films do

| Measure | 10th percentile | Median | 90th percentile |
|---|---|---|---|
| A move's length (s), 522 moves | 0.23 | 0.50 | 1.33 |
| Where a move's speed peaks (0 start, 1 end) | 0.25 | 0.50 | 0.77 |
| Motions a shot | 0 | 1 | 3 |
| A still stretch (s) | 0.03 | 0.27 | 1.53 |
| Push rate where pushing (frame a second) | -4.7% | 1% | 7.4% |
| Shot length (s), all shots | 0.56 | 1.38 | 4.6 |
| A film's median shot (s) | 1.0 | 1.96 | 7.8 |
| Neighbouring shots differ by | 1.06x | 1.5x | 3.7x |
| Longest run of near-equal shots, a film | 1 | 2 | 4 |

- **Shapes of moves:** 29% peak early (fast start, long settle: arrivals), 44% in the middle (ease in and out: travel and
  camera), 26% late (slow start, accelerating: leaving, or carrying into a cut).
- **Time by shot kind:** 70% motion within the picture, 16% fully still, 11% pushing in or out, 3% panning.
- **Lengths vary:** only 16% of neighbouring shots are within 10% of each other.

## Limits

- Optical flow at 320 px misses fine motion (small text animating) and counts compression noise as slow motion; the still
  threshold (0.006 frame widths a second) was set by eye on a few films.
- An event is a peak in the picture's overall speed, so two elements moving at once count as one event.
- Camera and picture motion are told apart by the flow field, which a large object moving can fool (camera events share 10%).
- The set is chosen for motion design, not for hype: its shots are shorter than the hype corpus's top tier (median shot
  3.15 s there), because it includes fast montages.
