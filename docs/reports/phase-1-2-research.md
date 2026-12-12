# Report: Phase 1 (hype corpus) and Phase 2 (craft and market), 2026-12-12

For the owner. Research is done to a first draft. Design (Phase 3) and build (Phase 4) have not started.
Nothing public, paid or account-based has been done.

## What we found

1. **Showing the product well is the strongest link to hype** (ρ = 0.57 with hype; 0.38 after channel size is
   controlled). Ending (0.41) and designed sound (0.45) follow. Hook, pacing and beat-locked cutting show no link
   in our sample. Details and caveats: [`docs/research/hype-corpus.md`](../research/hype-corpus.md).
2. **The rubric's composite holds up without fitting.** Equal weights on the craft items reach ρ = 0.61 with hype, and
   a free local model agrees with the Sonnet analysts (ρ = 0.71). [`docs/research/rubric.md`](../research/rubric.md).
3. **Human-made launch videos cost from $30 (freelance marketplaces) to about $25,000 (premium studios), and take 1–6 weeks.** Self-serve AI and template tools cost $15–150 a
   month and can't show a real product's UI faithfully. Nobody sells agency-grade, UI-exact, on-brand launch videos
   in minutes at a transparent price. [`docs/research/market.md`](../research/market.md) §1–2.
4. **The biggest threat is HyperFrames** (HeyGen, Apache-2.0, about 98K GitHub stars), which already advertises
   "launch video from your website". Jitter (Claude connector since 2026-12-01) and Tella (agent editing since
   2026-10-30) are close behind. Our defensible layer is launch-specific craft and automatic QA, not generic
   generation.
5. **Launch-video conversion evidence is weak.** Unbounce found no lift across about 35,000 landing pages, and
   Apple's own App Store test had the video variant losing. We should sell speed, cost and consistency, not lift.
6. **Sora is shut down** (API off 2026-09-24, no replacement, per OpenAI's deprecation page). Generative models
   are optional add-ons behind one interface, never the core.

## What was produced

| Item | Status |
|---|---|
| Corpus: 77 videos, 69 hype-measurable, 11 controls | done; `docs/research/corpus.json` |
| Breakdown sheets | 62 done (61 short videos plus the pilot). 12 long-form videos (>240 s, mostly livestreams) deferred |
| Metrics, uniform, with sources and dates | done (YouTube and X); Product Hunt and press data partial |
| Local-model second rating of all 74 analysed videos | done |
| Craft drafts (tools, easing, type, sound) and craft synthesis | done: `docs/research/craft.md` (rules with IDs) |
| Market: prices (freelance, agency), 34 competitor profiles, buyers and channels, wedge | done: `docs/research/market.md` |
| Rubric v0 | done, provisional: `docs/research/rubric.md` |

## Decisions I made (no owner input needed)

- **Hype measure:** likes and engagement relative to each channel's own reach, not views (views can be bought).
  Known biases are listed in `hype-corpus.md` §2. A v2 would need early-engagement snapshots.
- **Dropped:** three keynote sections (Vision Pro, M1, Rabbit R1). Their downloads failed, and their views belong
  to whole events anyway.
- **Deferred:** 12 long-form videos. None is in the correlation (it uses videos of 240 s or less), so the
  findings aren't affected. Their sheets would cost about 1M tokens for low analytic value.
- **Models:** breakdown sheets were written by Sonnet subagents, as KICKOFF specifies. The findings and rubric
  were written by Haiku, and the earlier synthesis (craft and market) on Sonnet. **KICKOFF assigns synthesis
  to Opus.** Please have Opus re-check `hype-corpus.md` and `rubric.md` before Phase 3 uses them.
- **Raw videos deleted** after their sheets were written, as KICKOFF asks. Frames, analysis JSON and transcripts
  are kept. Research folder on D: is 1.3 GB.

## What needs your call

1. **Pricing structure** (`market.md` §7.2): A) hybrid, $49 per launch video plus $99/mo Pro (my recommendation);
   B) subscription only; C) usage only. Plus the price points themselves.
2. **Engine direction for Phase 3.** Two candidates: Remotion (free for teams of up to 3; from 4 people,
   $0.01 per render with a $100/mo minimum, and Remotion 5.0 will require a licence key and may change fees)
   or HyperFrames (Apache-2.0, no per-render fee, but a competitor). My recommendation: test both with the same
   scene on Phase 3's first milestone. That needs Opus.
3. **Music licence.** Epidemic Sound and Soundstripe offer platform APIs, but both are quote-only. Asking for
   quotes is outreach, so it needs your OK.
4. **Public steps** (`market.md` §6), each needing your OK: a demo gallery, listing on MCP registries and connector
   directories, and outreach to Product Hunt and YC launchers.
5. **GitHub.** KICKOFF says to create a private repo only after approval. Everything is committed locally; nothing is pushed.
6. **Sheets for the 12 long-form videos.** Accept the gap (my recommendation), or request them.

## Gaps and risks

- **Small sample:** 56 short launch videos carry both a craft rating and a hype score. Eight tags pass a loose
  correction, and only one passes a stricter one. Treat all findings as leads.
- **Brand halo:** analysts saw company names, so famous brands may score higher on craft.
- **Compressed craft scale:** 46 of 61 sheets score 6 or 7 overall. A finer rater is needed for v1.
- **Product Hunt and X coverage** is thin (4 X posts; few Product Hunt ranks; no press or signup data).
- **Research spend:** web search ran out per turn several times, so some competitor and price data rests on
  secondary sources. Each is marked in its file. Re-verify before any external use.
- **Long sheets:** most run 1,500–1,800 words against a 900-word target. Not a quality problem, but it costs tokens.

## Next steps

1. **Phase 3 (design)**, on Opus once you switch: write `docs/plan.md` with the engine choice, the milestones and
   the measurable definition of "top-notch" (rubric score ≥ 3.6; render speed; cost per video).
2. Validate rubric v1 on a holdout, with a pairwise rater and the hook retested.
3. Phase 4 (build), after the Phase 3 plan and your approvals on items 1–5 above.

## Owner decisions, 2026-12-12

1. **Pricing:** decided later. Nothing is finalised.
2. **Engines:** both Remotion and HyperFrames may be tested or used.
3. **Music:** decided later. For now, only free music, with each track's licence checked for commercial
   video use and recorded in a manifest.
4. **Public steps:** left to me. No public step is due yet, because there is no product to show. No outreach,
   listings, emails or posts until a demo exists and you approve each step.
5. **Repo:** use https://github.com/ParthVarekar/Motion_Graphics. It is currently **public**, with one unrelated
   "Initial commit" containing only a README. KICKOFF requires a private repo, so nothing has been pushed. Needed
   from you: make it private (then I push the local `main` without overwriting their commit), or confirm that
   public is acceptable.
6. **Long-form gap:** accepted. The 12 videos over 240 s stay without sheets.

**Update:** you accepted public. Local `main` was merged with the repo's existing README commit (no force-push) and pushed.
