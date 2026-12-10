# Pika
> Generative AI video/creative hub · https://pika.art · Once a standalone video model, now a multi-model creator studio and API aggregator ("API Club") with its own audio models, an MCP and product-ad apps · researched 2026-12-10

Confidence note: pricing from pika.art/pricing (summarising fetcher) and a pricing tracker; model descriptions from Pika's blog. No generation or sign-up done. Much "Pika" video quality is now actually third-party models.

## Facts
- Company: Pika Labs, founded by Demi Guo and Chenlin Meng (ex-Stanford AI Lab PhD students). HQ reported as Palo Alto (one source says Mountain View) (search summary 2026-12-10; Bloomberg 2024 https://www.bloomberg.com/news/articles/2024-06-05/spark-capital-jared-leto-back-ai-video-startup-pika).
- Funding: $55M Nov 2023 (Lightspeed-led), $80M June 2024 led by Spark Capital at a Pika-stated $470M valuation; totals reported variously as $115M to $135M. No newer round found. Sources: https://techcrunch.com/2023/11/28/pika-labs-which-is-building-ai-tools-to-generate-and-edit-videos-raises-55m , https://the-decoder.com/ai-video-generator-pika-labs-raises-80-million-us-dollars/
- Revenue/users: not found as sourced numbers (Sacra has pages, https://sacra.com/c/pika/, not read in detail).
- Current models on its nav (https://pika.art/blog, read 2026-12-10): own Pika H3 Flex (Oct 29, 2026: post-trained MiniMax H3, up to 12 references, up to 4K, synchronized stereo audio up to 15 s, open weights per Pika's post) and Pika 2.5 / Pikaframes; hosted third-party Kling 4.0, Seedance 2.5, MiniMax H3, Wan 3.0, HappyWan, Gemini Omni 1.1 Flash. Own audio family (Aug 2026): Pika Soundtrack, Music, SFX, Speech. Image: Nano Banana 3, Ideogram 4.5, GPT Image 2.6, Seedream 5.5.
- Apps: Video Studio Pro, Dynamic Captions, Product Ad, Swap Anything, Motion Transfer, Extend Video, Character Studio. Also real-time video chat avatars (April 2026), "Pika inside ChatGPT" (Oct 16, 2026).
- Target users: social creators and marketers, increasingly developers/agents.

## Making a launch video with it today
- Flow: use "Product Ad" or Video Studio Pro with a product image or URL; pick a model (Seedance 2.5 or Kling 4.0 for quality, H3 Flex for fast iteration with many references); add Soundtrack/SFX/Speech from the in-house audio models; Dynamic Captions adds text overlay as a deterministic feature (https://pika.art/blog nav).
- Pika MCP skills (May 28, 2026 post "Get Your Product Out There") cover brand, app-store screens and videos for product promotion (https://pika.art/blog).
- Clip length: model-dependent. Seedance 2.5 via Pika: 5 s 720p example; Wan 3.0 up to 30 s claimed; H3 Flex up to 15 s with audio (Pika posts). 
- Resolution: H3 Flex up to 4K per Pika; plan page gives no per-plan resolution. Seedance 2.5 pricing at 480p/720p/1080p (52/116/285 credits per clip per pricing tracker, clip length assumed 5 s).
- Consistency: up to 12 references on H3 Flex; Wan 3.0 up to 20 references (aggregator claim).
- Text rendering accuracy: not found for any of Pika's models. Dynamic Captions is a post-process overlay and sidesteps the problem.
- Real UI / logo: reference-image inputs exist; no tests on UI fidelity found.
- Camera control: not found.
- Audio: strong. Native stereo audio on H3 Flex and several hosted models, plus separate Soundtrack/Music/SFX/Speech models (48 kHz TTS with voice cloning).
- Examples: https://www.youtube.com/watch?v=-R2ftjEOSX0 (Introducing Pika H3 Flex, official).

## Pricing
Source: https://pika.art/pricing (read 2026-12-10); team plans and Seedance credit changes from https://pricingsaas.com/companies/pika/diffs/2026D344 (dated 2026-12-10).

| Plan | Monthly | Annual (per month) | Credits and what they buy | Resolution / watermark | Commercial rights | Source |
|---|---|---|---|---|---|---|
| Free | $0 | n/a | Not stated | No watermark listed | Not stated | pika.art/pricing |
| Starter | $10 | $8 ($96/yr) | 600 credits/mo. Seedance 2.5 5 s 720p = 116 credits, so about 5 clips (about 26 s) | Not stated per plan; no watermark | Included | pika.art/pricing |
| Creator | $35 | $28 ($336/yr) | 2,600/mo, about 22 clips of 5 s 720p (about 112 s) | as above | Included | pika.art/pricing |
| Fancy | from $95 | from $76 | 8,550+/mo, about 73 clips (about 368 s) | as above | Included | pika.art/pricing |
| Team Creator / Pro | $35 / $95 per seat | n/a | 5,200 / 17,100 credits per seat; 2-seat minimum on Creator | n/a | n/a | pricingsaas.com |
| Enterprise | Custom | Custom | Custom | n/a | Custom | pika.art/pricing |
Top-ups: 60 credits per $1, from $25, expire after 365 days. Credits per clip are model-specific; I only have Seedance 2.5 figures (480p 52, 720p 116, 1080p 285).

Derived cost per second of generated video (Seedance 2.5 720p, 116 credits per 5 s clip, 23.2 credits/s):
- Top-up rate: $1/60 credits = $0.0167 per credit, so $1.93 per 5 s clip = $0.387/s.
- Starter annual: $8/600 = $0.0133, so $1.55/clip = $0.309/s. Creator annual: $28/2600 = $0.01077, so $1.25/clip = $0.250/s. Fancy annual: $76/8550 = $0.00889, so $1.03/clip = $0.206/s.
- 1080p: 285 credits per clip; at top-up rate $4.75 per 5 s = $0.95/s.
- Finished-second, derived, assuming 3 takes per keeper (assumption): about $0.62 to $1.16/s at 720p.

## Fit for launch videos (1-5)
- Brand exactness: 2. Multi-reference helps; no exactness evidence.
- Product UI fidelity: 2. Same limits as other generative models; the "Product Ad" and "app store screens" skills are promising but untested here.
- Kinetic typography: 2. Dynamic Captions is a captioning overlay, not designed kinetic type.
- Motion quality: 3. Mostly depends on hosted models (Seedance 2.5, Kling 4.0); Pika's own models not independently benchmarked in sources found.
- Audio: 5. Best of the four on breadth: own music, SFX, speech and soundtrack models.
- Lengths, aspect ratios, export: 3. Up to 30 s on some hosted models, up to 4K claimed; export formats not documented in what I read.
- Speed and cost per finished video: 3. H3 Flex pitched as fast iteration (six denoising steps per Pika); credits cost higher per second than the Runway/Kling API.

## Agent and developer access
- Pika API Club: one API key, 100+ video/image/audio/LLM models; prepaid balance; prices quoted in micro-USD per operation; free price quotes; webhooks; OpenAPI at https://dev.pika.art/openapi.json; support api@pika.art (https://dev.pika.art/, read 2026-12-10). Member pricing and per-second rates not captured (catalog is behind the API).
- No test environment; every generation runs in production. Provider moderation applies. Concurrency/rate limits not found.
- MCP: Pika MCP exists (nav and May 28 post); Pika for ChatGPT plugin. Terms on resale: not found.
- Pipeline use: viable as an aggregator behind one key, but we would likely call the underlying providers directly. Exact per-second price: not found; Seedance 2.5 720p equals about $0.387/s at consumer top-up rates.

## Traction signals
- Funding history only (see Facts). H3 Flex intro video 5.5k YouTube views (2026-12-10 search). Pricing tracker logged 17 pricing-page changes in 90 days (pricingsaas), a sign of rapid repositioning. No user or revenue numbers found.

## Gaps we could exploit
- Pika has pivoted into a model reseller; its identity as a video model is weak and quality depends on third parties.
- Frequent pricing churn (17 changes in 90 days, Black Friday discount added and removed) hurts predictability for budgeting.
- Credit cost per clip is high at 1080p (285 credits for one clip).
- Captions are the only deterministic text feature; no brand-exact kinetic typography, no UI capture/animation pipeline.
- Reviews: none sourced from Reddit/G2 in this pass; gap to fill.

## Sources
All read 2026-12-10.
- https://pika.art/pricing
- https://pika.art/blog
- https://dev.pika.art/
- https://pricingsaas.com/companies/pika/diffs/2026D344
- https://techcrunch.com/2023/11/28/pika-labs-which-is-building-ai-tools-to-generate-and-edit-videos-raises-55m
- https://the-decoder.com/ai-video-generator-pika-labs-raises-80-million-us-dollars/
- https://www.bloomberg.com/news/articles/2024-06-05/spark-capital-jared-leto-back-ai-video-startup-pika
- https://alternativeto.net/news/2026/4/pika-labs-launches-real-time-video-chat-with-an-ai-avatar-version-of-yourself-in-meetings/
- https://www.youtube.com/watch?v=-R2ftjEOSX0
