# Kling
> Generative AI video (Kuaishou) · https://kling.ai · Longest single-pass clips (30 s), native 4K claims, stereo audio and multi-reference control at aggressive prices · researched 2026-12-10

Confidence note: Kling's own pricing pages rendered mostly empty to the fetcher, so plan, credit and API figures come from third-party trackers (FrameSurfer, TechPilot) that cite Kling pages. Treat as provisional; sources conflict on the API unit price.

## Facts
- Company: Kling AI is a product of Kuaishou (Beijing-based short-video company, founded 2011). Launched in beta 10 June 2024 (https://en.wikipedia.org/wiki/Kling_AI, read 2026-12-10).
- Version timeline: 1.6 (Dec 2024), 2.0 (Apr 2025), 2.1 (May 2025), 3.0 (early 2026), Kling 4.0 Flash early access 28 Sep 2026, Kling 4.0 general availability 15 Oct 2026 (Wikipedia; https://techpilot.ai/tools/kling-4/). Also Kling Image 4.0 and "O3" omni variants (via Runway model list).
- Funding: n/a (division of a listed company, HKEX:1024).
- Revenue: Q1 2026 Kling revenue above RMB 650M, up 300% YoY, annualised run rate approaching $500M as of March 2026 (Kuaishou disclosure reported in secondary coverage). Q3 2026: no revenue figure disclosed; management said paying users, revenue and ARPU grew after Kling 4.0; Kuaishou R&D up 41.9% YoY to RMB 5.2B, tied mainly to Kling (https://ecommercechina.agency/kuaishou-q3-2026-results-ads-kling-ai/ via search summary; primary deck: https://ir.kuaishou.com/system/files-encrypted/nasdaq_kms/assets/2026/11/19/17-01-24/3Q26%20Kuaishou%20MP_EN_FINAL.pdf, not read). Kling-specific user count: not found.
- Current models: Kling 4.0 (3 to 30 s, 720p/1080p/4K), Kling 4.0 Flash (up to 20 s, 720p), Kling 3.0 (Standard 720p, Pro 1080p, 4K variant; 3 to 15 s), O3 omni variants. Sources: https://techpilot.ai/tools/kling-4/ , https://docs.dev.runwayml.com/guides/models/
- Target users: creators, marketers, studios, API developers; strong Asia base.

## Making a launch video with it today
- Flow: Omni Reference lets you attach up to 15 refs per task (10 images, 5 videos totalling 30 s, voice refs, up to 7 subjects/"elements"), up to 10 keyframes, prompts up to 8,000 tokens (TechPilot citing Kling release notes, 2026-12-10). Multi-shot prompting is supported on 3.0/4.0 per Runway's model list.
- Clip length: 3 to 30 s single pass on 4.0; Flash 20 s. 2-minute extension listed as "coming soon".
- Resolution and aspect: 720p, 1080p, 4K; 21:9, 16:9, 1:1, 9:16. 10-bit HDR at native 1080p/4K was still "coming soon" at the time of the sources (TechPilot; MyClaw review).
- Consistency: reference "elements" and keyframes are the main lever; claims of cross-shot character stability are Kling's, not independently measured here.
- Text rendering: Kling says on-screen text, logos and emoji stay stable through motion in 9 languages. One hands-on blog (YouArt) reports readable, correctly spelled title cards and labels on 4.0, whereas 3.0 often distorted letters (https://youart.ai/blog/kling-4-0-vs-kling-3-0). Another test says it tends to fill unspecified text with plausible invented text (https://note.com/noel_ai_lab/n/ne71f632443c9). Still the best text claims of the four, but anecdotal.
- Real UI / logo: image-to-video and reference inputs available; no UI or screen-recording test found for Kling 4.0 (my search found none).
- Camera control: prompt and keyframe driven; dedicated camera tools not verified here.
- Audio: two-channel stereo with lip sync and dialogue in 9 languages (TechPilot).
- Examples: https://www.youtube.com/watch?v=Wsddp8zf8qc (Kling 4.0 on motion design), https://www.youtube.com/watch?v=pKbkAegthyQ (Kling 4.0 vs Seedance 2.5, same 5 prompts). Third-party.

## Pricing
Source: FrameSurfer, updated 2026-12-09 (https://framesurfer.com/blogs/kling-ai-pricing), cross-checked against YouArt and search summaries. Kling's own plan page was not readable.

| Plan | Monthly | Annual | Credits and what they buy | Resolution / watermark | Commercial rights | Source |
|---|---|---|---|---|---|---|
| Basic (free) | $0 | n/a | Amount not listed; 66 daily credits per YouArt (3.0 era) | No 4.0, no 1080p/4K; watermark | No | FrameSurfer |
| Standard | $8.80 (first month $6.99) | $79.20/yr | 660/mo | 1080p/4K, no watermark | Yes | FrameSurfer |
| Pro | $32.56 | $293.04/yr | 3,000/mo | same | Yes | FrameSurfer |
| Premier | $80.96 for 8,000, up to $181.99 for 18,000 | n/a | 8,000 to 38,000 selectable | same | Yes | FrameSurfer |
| Ultra+ | $544.99 | $4,902.99/yr | 57,000/mo | same plus beta invites | Yes | FrameSurfer |
Standalone credits: $1 = 66 credits (Sep 2026). Monthly credits expire in 31 days; purchased credits last 2 years. Kling 3.0 credit cost per second: 720p 6 (silent) / 9 (audio); 1080p 8 / 12; 4K 30. Kling 4.0 per-clip app credit costs: not found published; an ad quoted "720p as low as $0.035/s" at a launch discount (FrameSurfer, unverified).

Derived cost per generated second:
- Kling 3.0 1080p with audio (12 credits/s): Standard $8.80/660 = $0.0133/credit, so $0.16/s. Pro $32.56/3000 = $0.01085, so $0.130/s. Top-up $1/66 = $0.01515, so $0.18/s.
- Kling 4.0 via API at 1.5 units/s for 1080p: at $0.14/unit = $0.21/s; at the $0.157/unit other sources use = $0.235/s (see API).
- Finished second, derived, assuming 3 takes per keeper (assumption): Kling 3.0 1080p audio on Pro about $0.39/s; Kling 4.0 1080p API about $0.63 to $0.71/s.

## Fit for launch videos (1-5)
- Brand exactness: 3. Reference elements and claimed logo stability; unverified on real brands.
- Product UI fidelity: 2. No tests found; generative drift likely on dense UI.
- Kinetic typography: 3. Best claims for legible in-scene text; still not controllable animation.
- Motion quality: 4. Strong in comparison videos; consensus reviews place it near the top (not independently benchmarked here).
- Audio: 4. Stereo, lip sync, multilingual dialogue.
- Lengths, aspect ratios, export: 5. 30 s single pass, 4K, four aspect ratios; HDR pending.
- Speed and cost per finished video: 3. Cheapest per second of the four on the API; reviews mention slower rendering and long peak queues on 4.0.

## Agent and developer access
- API at https://kling.ai/dev (pricing page rendered empty to the fetcher). Per TechPilot and FrameSurfer: prepaid units; Kling 3.0 at 720p $0.084/s silent and $0.126/s with audio at $0.14/unit; Kling 4.0 1 unit/s at 720p, 1.5 units/s at 1080p, 3.5 units/s at 4K (about $0.157, $0.235 and $0.55 at the $0.157 conversion); video-input 4.0 at 0.6 / 0.9 units/s; Flash 0.6 units/s at 720p. The two sources disagree on unit price ($0.14 vs about $0.157); the 4.0 API price was labelled "coming soon" on one. Trial package $9.80 for 100 units (30 days).
- Also available through Runway (kling4.0 about 23.6 credits/s = $0.236/s API-equivalent) and Pika, so third-party routes exist.
- SDK, MCP, rate limits, terms on resale: not found.
- Pipeline use: plausible for 10 to 30 s b-roll or hero shots at about $0.21 to $0.24/s (1080p) per take; confirm price directly before committing.

## Traction signals
- Q1 2026 revenue above RMB 650M (+300% YoY), run rate near $500M annualised (reported). Kuaishou group DAU 417M, MAU 819M in Q3 2026 (platform, not Kling). Kling 4.0 comparison videos 48k views (YouTube, 2026-12-10).

## Gaps we could exploit
- Credit loss on failed generations and weak support: Trustpilot reviewer (June 2026) reported failed jobs still consuming credits; an Adobe community post (Apr 2026) reports repeated errors with no credit restoration (https://www.sikayetvar.com/en/kling-ai-us/kling-ai-keeps-charging-credits-for-failed-renders-how-can-i-stop-losing-credits-q-35923 , https://community.adobe.com/bug-reports-403/attempt-failures-generating-video-w-kling-3-0-omni-1641306). Some of these sources are competitor-adjacent; low weight.
- Billing and cancellation complaints (charged after cancel, Trustpilot June 2026).
- Opaque Kling 4.0 credit pricing; conflicting API unit prices across sources.
- Headline 4.0 features (HDR, 2-minute extension) were still "coming soon".
- No UI-fidelity evidence; UI and brand typography still need a deterministic layer.
- Data/region risk for some Western B2B buyers (Chinese parent); I did not research terms.

## Sources
All read 2026-12-10.
- https://en.wikipedia.org/wiki/Kling_AI
- https://framesurfer.com/blogs/kling-ai-pricing
- https://techpilot.ai/tools/kling-4/
- https://youart.ai/blog/kling-4-0-vs-kling-3-0
- https://note.com/noel_ai_lab/n/ne71f632443c9
- https://docs.dev.runwayml.com/guides/models/
- https://runway.com/pricing
- https://ecommercechina.agency/kuaishou-q3-2026-results-ads-kling-ai/
- https://ir.kuaishou.com/system/files-encrypted/nasdaq_kms/assets/2026/11/19/17-01-24/3Q26%20Kuaishou%20MP_EN_FINAL.pdf (not opened)
- https://www.sikayetvar.com/en/kling-ai-us/kling-ai-keeps-charging-credits-for-failed-renders-how-can-i-stop-losing-credits-q-35923
- https://community.adobe.com/bug-reports-403/attempt-failures-generating-video-w-kling-3-0-omni-1641306
- YouTube: https://www.youtube.com/watch?v=Wsddp8zf8qc , https://www.youtube.com/watch?v=pKbkAegthyQ
- https://kling.ai/dev/pricing (page content not readable)
