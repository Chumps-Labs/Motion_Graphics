# Luma
> Generative AI video/image and "Luma Agents" creative platform · https://lumalabs.ai · Pro-oriented video model (Ray3.2) with keyframes, HDR/EXR and reframe, now wrapped in an agent that orchestrates many models · researched 2026-12-10

Confidence note: plan and credit tables from lumalabs.ai pages (summarising fetcher); the page does not say whether the video credit table applies to the app, the API, or both.

## Facts
- Company: Luma AI, founded 2021 by Amit Jain and Alex Yu; HQ Redwood City, California (https://lumalabs.ai/about, read 2026-12-10).
- Funding: Series A $20M (Mar 2023), Series B $43M (Jan 2024), Series C $900M led by HUMAIN (Nov 2025; AMD, a16z and others participating); FAQ says over $1.1B raised across five rounds. Valuation not stated on the page.
- Revenue/users: not found.
- Current models: Ray3.2 video (announced 9 June 2026: up to 20 s clips, 1080p, up to 16 keyframes, native HDR, 16-bit EXR export, enhanced Reframe, performance tracking for up to 8 faces; API availability for the first time) (https://lumalabs.ai/news/introducing-ray-3-2). Ray3.14 (Jan 2026, per secondary). UNI-1.1 image model (up to 9 references via API). Dream Machine brand and Ray2 deprecated (https://lumalabs.ai/llm-info).
- Hub: the Plus plan includes third-party models; cost tables list Veo 3.1, Kling 3.0/4.0, Seedance 2.0/2.5, MiniMax H3, Gemini Omni, GPT Image 2, Nano Banana, Seedream, ElevenLabs and others (https://lumalabs.ai/pricing; page does not label them as third-party, inference).
- Luma Agents: app agent that plans and iterates across video, image and audio, multi-model, shared context (llm-info page). Pro gets 4x and Ultra 15x agent usage.
- Target users: studios, agencies, brands; Team/Enterprise via sales.

## Making a launch video with it today
- Flow: Luma Agent for brief-to-campaign (secondary description), or direct Ray3.2: text/image-to-video with up to 16 keyframes to pin start/mid/end states (good for a product screenshot as first and last frame). Reframe changes aspect ratio and extends or swaps backgrounds after generation.
- Clip length: up to 20 s per Luma's release. Pricing table lists 5 s and 10 s generations; one reviewer says 20 s applies to Modify/V2V only (https://adamusesai.com/en/news/what-is-luma-ai, via search summary). Conflict, treat 10 s as safe.
- Resolution: 1080p native; HDR and 16-bit EXR for grading and compositing (strongest post-production hand-off of the four).
- Consistency: keyframes plus performance tracking carry actors across shots; no explicit character-reference feature described in the Ray3.2 announcement. Images support references via UNI-1.1.
- Text rendering accuracy: not found. Not mentioned by Luma and no independent test located.
- Real UI / logo: keyframes from your own screenshot are the mechanism; no evidence of stable UI in motion.
- Camera control: via keyframes and prompt; no dedicated controls verified.
- Audio: not mentioned for Ray3.2 in the release; audio models (ElevenLabs etc.) appear in the credit tables. Not found whether Ray3.2 generates sound.
- Aspect ratios: not listed; Reframe adapts after generation.
- Examples: https://www.youtube.com/watch?v=qfWoP7wNVJY (Introducing Ray 3.2, official), https://www.youtube.com/watch?v=5K4UMtOgvS8 (Ray 3.2 vs other generators, third-party).

## Pricing
Source: https://lumalabs.ai/pricing (read 2026-12-10).

| Plan | Monthly | Annual (per month) | Credits and what they buy | Resolution / watermark | Commercial rights | Source |
|---|---|---|---|---|---|---|
| Plus | $30 | $25 ($300/yr) | 10,000 credits. Ray3.2 720p 5 s = 100 credits, so 100 clips; 1080p 5 s = 400, so 25 clips (125 s) | Not stated per plan; watermark not mentioned | "Commercial use" listed | lumalabs.ai/pricing |
| Pro | $90 | $75 ($900/yr) | 40,000 (about 100 x 5 s 1080p clips); Agents 4x | as above | Everything in Plus | lumalabs.ai/pricing |
| Ultra | $300 | $250 ($3,000/yr) | 150,000; Agents 15x | as above | Everything in Plus | lumalabs.ai/pricing |
| Team / Enterprise | Contact sales | | | | | lumalabs.ai/pricing |
Ray3.2 credit table (T2V/I2V): 360p 20 / 5 s; 540p 50 / 5 s; 720p 100 / 5 s (300 / 10 s); 1080p 400 / 5 s (1,200 / 10 s). V2V per second 36 / 48 / 72 / 144. HDR is 2x, HDR+EXR 3x, no-keyframe generations +30 credits.

Derived cost per generated second (assuming the app credit table and plan rates):
- Plus monthly: $30 / 10,000 = $0.003 per credit. 720p 5 s = $0.30, or $0.06/s. 1080p 5 s = $1.20, or $0.24/s. 1080p HDR = $0.48/s.
- Plus annual: $25 / 10,000 = $0.0025. 1080p = $0.20/s. Ultra annual: $250 / 150,000 = $0.00167, so 1080p $0.133/s.
- Finished second, derived, assuming 3 takes per keeper (assumption): about $0.72/s at 1080p on Plus monthly; $0.18/s at 720p.

## Fit for launch videos (1-5)
- Brand exactness: 3. Keyframes from your own assets pin start/end states.
- Product UI fidelity: 2. Keyframe pinning helps for the first/last frame only; no UI tests found.
- Kinetic typography: 1. Nothing found about text.
- Motion quality: 4. Reviewers compare it favourably with Seedance 2.0 in at least one video (title claim only, not verified).
- Audio: 2. Not documented for Ray3.2 itself.
- Lengths, aspect ratios, export: 4. 20 s, 1080p, HDR/EXR (best grading hand-off), aspect ratio via Reframe.
- Speed and cost per finished video: 3. Cheap at 720p draft, expensive at 1080p.

## Agent and developer access
- API: Luma API platform (platform.lumalabs.ai), Python and JS/TS SDKs, tiers Build (usage-based) and Scale (dedicated capacity, throughput/latency SLA). Ray3.2 with multi-keyframe (up to 16), V2V up to 20 s, Reframe; UNI-1.1 images. Docs: https://docs.agents.lumalabs.ai (not opened) (https://lumalabs.ai/llm-info).
- API pricing page lists credits only: same Ray3.2 numbers as above, UNI-1.1 14 credits per 2K image (Max 34). USD per credit for the API not found; a client-side reference in the FAQ gave different numbers (e.g. 0.15 at 540p, 1.20 at 1080p, units unstated), so API USD cost is unconfirmed. If the 1.20 figure means dollars per 5 s 1080p clip, it matches $0.24/s, a plausible but unverified reading (https://lumalabs.ai/api/pricing).
- MCP: not found. Rate limits: not found. Terms on automated or resold use: not found (check ToS; Build/Scale tiers imply enterprise integration is intended).
- Pipeline use: reasonable for 1080p HDR hero shots driven by our own keyframes at about $0.24/s per take (derived, unconfirmed API pricing); 720p drafts at about $0.06/s.

## Traction signals
- $900M Series C Nov 2025, over $1.1B total raised. YouTube: Ray 3.2 vs every generator 43k views, official Ray 3.2 intro 10k (2026-12-10 search). No user or revenue numbers found.

## Gaps we could exploit
- No documented text or logo handling; no audio story for Ray3.2 itself.
- Credit pricing is steep at 1080p (400 credits per 5 s clip) and HDR doubles it; the cost-per-finished-second at 1080p is the highest of the four on consumer plans.
- Ambiguity over whether the credit tables apply to the API and no USD-per-credit published.
- Rebrand from Dream Machine to "Luma"/Agents and deprecations of Ray2/Dream Machine may confuse buyers.
- No Reddit/G2 review evidence gathered in this pass.
- Strength to learn from: keyframe control, reframe and EXR export, which suit compositing with deterministic layers.

## Sources
All read 2026-12-10.
- https://lumalabs.ai/pricing
- https://lumalabs.ai/api/pricing
- https://lumalabs.ai/llm-info
- https://lumalabs.ai/about
- https://lumalabs.ai/news/introducing-ray-3-2
- https://docs.lumalabs.ai/docs/api
- https://adamusesai.com/en/news/what-is-luma-ai
- https://www.aimiracle.ai/ai-tool-review/luma-ai-review
- YouTube: https://www.youtube.com/watch?v=qfWoP7wNVJY , https://www.youtube.com/watch?v=5K4UMtOgvS8
