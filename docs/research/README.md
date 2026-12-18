# Research (Phases 1–2)

## Deliverables

| File | Phase | What it is |
|---|---|---|
| [`hype-corpus.md`](hype-corpus.md) | 1 | Findings: what makes a launch video hyped, craft vs non-craft, ranked patterns and anti-patterns |
| [`corpus.json`](corpus.json) | 1 | One record per video; every number has a source and a retrieval date. Schema: [`corpus.schema.json`](corpus.schema.json) |
| [`sheets/<id>.md`](sheets/) | 1 | Per-video breakdowns, written to [`sheets/_TEMPLATE.md`](sheets/_TEMPLATE.md) |
| [`patterns.md`](patterns.md) | 1 | Controlled vocabulary of craft patterns; every sheet is tagged with it so patterns can be correlated with hype |
| [`rubric.md`](rubric.md) | 1 | Scores any launch video on the patterns that matter; the quality bar for later phases |
| [`craft.md`](craft.md) + [`craft/`](craft/) | 2 | How motion graphics are made, written as rules a program can follow |
| [`sound.md`](sound.md) | 5.5 | How launch films fit sound to picture, measured, and the engine built on it |
| [`market.md`](market.md) + [`market/`](market/) | 2 | Prices, competitors and their gaps, buyers, the wedge, a pricing proposal |
| `_work/` | 1–2 | Intermediate data: candidate lists, scripted metric pulls, per-video analysis JSON |

## Method

1. **Discovery** (Haiku subagents): candidate lists in `_work/candidates/*.json`, ≥100 candidates → ≥60 corpus videos, plus a control group.
2. **Metrics**: YouTube and X numbers are pulled **uniformly by script** (`tools/research/`), so every video is measured the same way on the same day. Numbers a script can't reach (Product Hunt rank, press pickup, signups) are found by agents, with sources.
3. **Analysis** (scripted): each video is downloaded at ≤720p to `D:\MotionSaaS\research\videos\<id>\`. The script measures shot cuts, pacing, BPM, cut-to-beat alignment and loudness, and saves the transcript, a hook frame strip and contact sheets. The raw video is deleted once its sheet is written; small frames are kept for later side-by-side comparisons.
4. **Breakdown** (one Sonnet subagent per video): `sheets/<id>.md`, built from the measured data plus the frames.
5. **QA** (lead): a sample of every agent batch is checked by hand; thin work is redone with Sonnet or Opus.
6. **Synthesis** (lead): the hype measure, separating craft from non-craft, the control-group comparison, ranked patterns, the rubric.

## Hype measure (v0, refined during synthesis)

- **Reach:** views per platform, reposts and quote-posts.
- **Velocity:** views per day since publish; first-24 h and first-week numbers where publicly reported.
- **Outperformance:** views ÷ the channel's median views for its neighbouring uploads. This separates the video from the brand's usual distribution.
- **Engagement:** likes/view, comments/view, reposts/view.
- **Outcomes:** Product Hunt rank and upvotes, press pickup, public signup or waitlist numbers.

## Rules for numbers

- Never invent a number. Unknown → `null`, with a note.
- Estimates are labelled `estimate` and say how they were derived.
- Every number carries its source URL and retrieval date (YYYY-MM-DD).
- Research footage is never redistributed; quotes from sources stay under 15 words.
