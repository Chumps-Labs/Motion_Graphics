# Motion (by Mosaic)
> AI video agent incl. motion design and launch videos · https://motion.so (also motion.mosaic.so) · "the general video agent" from Mosaic (YC W25); agent-first with API and MCP · researched 2026-12-10

Note: not the calendar company Motion (usemotion). motion.so footer reads Mosaic AI Labs, Inc. [motion.so](https://motion.so), 2026-12-10.

## Facts
- Company: Mosaic AI Labs, Inc. Mosaic is YC W25 ("Launch HN: Mosaic (YC W25)"), founders Adish Jain and Kyle Wade, ex-Tesla engineers per the HN thread. [HN](https://hn.svelte.dev/item/45980760), 2026-12-10. HQ and funding amount: not found.
- Mosaic core product is a node-based canvas of video-editing agents (Rough Cut, Montage, Clips, Motion Graphics tiles); Motion appears to be the newer motion-design-focused front end.
- Traction (self-reported): "1,000+ users"; logos The Sun, News UK, talkSPORT, New York Post, News Corp. Not independently verified. [motion.so](https://motion.so)
- Target users: news/media publishers, marketers, product teams.

## Making a launch video with it today
1. Give Motion a brief, product context, brand cues and source assets (screenshots, brand files, public URLs); choose duration bucket (10-30s teaser, 30s-1min explainer). [Motion Learn guide, 2026-06-10](https://motion.so/learn/ai-product-demo-video)
2. The agent plans the video, builds shots and self-checks the cut.
3. Iterate by chat, drawing on the frame, comments, or manual timeline trims.
4. Export download or hand off to Premiere Pro, After Effects, DaVinci Resolve, Remotion or HyperFrames. [motion.so](https://motion.so)
5. Result: stylised motion-design video, not a literal UI walkthrough; vendor guide itself says use screen recording when you need every click shown. No independent example outputs reviewed.

## Pricing
| Plan | Monthly | Annual | Limits | Commercial rights | Source |
|---|---|---|---|---|---|
| Flex | none; $6 per pack | n/a | 200 credits, credits never expire | not found | [motion.so/pricing](https://motion.so/pricing) |
| Pro | from $29 | not listed (annual available) | 1,000 credits/month | not found | same |
| Enterprise | custom | custom | 50,000+ credits/month | not found | same |
Credits per video: not found. Resolution: not found.

## Fit for launch videos (1-5)
- Brand exactness: 3. Brand cues and files are inputs; no evidence of strict token enforcement.
- Product UI fidelity: 3. Uses screenshots/URLs as source; vendor says best when demo is "UI moments", not exact walkthroughs.
- Kinetic typography: 4. Motion-design focus, motion graphics tile.
- Motion quality: 3. Unverified; HN commenters called an early Mosaic demo basic (no transitions or music) before extra tiles.
- Audio: 3. Mosaic covers dubbing, captions; music in Motion not verified.
- Lengths, aspect ratios, export: 4. Pro-editor export (Premiere, AE, Resolve, Remotion).
- Speed and cost per finished video: 3. Credit pricing is cheap at entry but per-video credit use unknown.

## Agent and developer access
- API: yes (MotionAPI; docs list agents, runs, assets, credits, webhooks, a "Create a video with Motion" endpoint). [docs.mosaic.so/llms.txt](https://docs.mosaic.so/llms.txt)
- MCP: yes, for Claude (read-only access to saved videos), ChatGPT, Cursor per [motion.so](https://motion.so) (one search snippet claims full text-to-video via MCP; not confirmed).
- CLI: not found. API price: credit-based; details not found.

## Traction signals
- Product Hunt (Mosaic, 2026-03-02, "Zapier for Video Editing"): two unlabeled numbers 31 and 191 (probably upvotes and comments, unconfirmed); 5.0 from 2 reviews. [PH](https://www.producthunt.com/products/mosaic-so/launches)
- HN launch: 148 points. Moderator flagged suspicious praise from new accounts. [HN](https://hn.svelte.dev/item/45980760)
- 1,000+ users (self-reported).

## Gaps we could exploit
- HN critique: repeat runs vary in clip selection and B-roll placement (not deterministic); brand consistency across a release series is a weak point.
- Broad "general video agent" positioning (news clips, avatars, multicam) rather than product-launch specific.
- Credit model without per-video price; no Product-Hunt/App-Store/changelog presets seen.
- No CLI found; MCP read-only for Claude per site.

## Sources
- https://motion.so, https://motion.so/pricing, https://motion.so/learn/ai-product-demo-video (read 2026-12-10)
- https://hn.svelte.dev/item/45980760 (2026-12-10)
- https://www.producthunt.com/products/mosaic-so/launches (2026-12-10)
- https://docs.mosaic.so/llms.txt (2026-12-10)
