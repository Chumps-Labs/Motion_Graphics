# Google Veo (Veo 3.1, Gemini Omni Flash, Flow, Gemini API / Vertex)
> Generative AI video · https://labs.google/flow · Google's text/image-to-video family with native audio, sold through the Flow app, the Gemini app and the Gemini API/Vertex · researched 2026-12-10

**Big picture for Dec 2026:** the name "Veo" is being phased out in favour of **Gemini Omni**. Flow retired Veo 3.1 Fast and Quality on 2026-12-05. Google's current recommended model is **Gemini Omni 1.2 Flash**, with **Veo 3.1 Lite** as the cheap fallback. No official "Veo 4" exists (all Veo 4 pages found are speculative; see Sources).

## Facts
- Company: Google / Google DeepMind. Veo 3 (with native audio) launched with Flow at Google I/O May 2025 (AlternativeTo, 2025-05; blog.google I/O 2025 post).
- **Veo 3.1 Lite** announced 2026-03-31: text-to-video and image-to-video, 720p and 1080p, 4/6/8 s clips, portrait and landscape, cheaper than half of Veo 3.1 Fast (The Decoder 2026-03-31).
- **Gemini Omni Flash** introduced at I/O 2026 (rollout started 2026-05-19) in Gemini app, Flow, YouTube Shorts; launch cap 10 s; all outputs SynthID-watermarked (TNW).
- **Gemini Omni 1.2 Flash** (2026-11-05): 3–15 s in 1 s steps, draft at 360p/720p then upscale to 1080p/4K, better dialogue/lip-sync, multi-turn conversational editing, GA on Gemini API and Google Cloud (Google blog 2026-11-05). API model id `gemini-omni-1.2-flash`.
- **Omni 1.1 Flash** deprecated: from 2026-12-03 requests on the API are routed to 1.2 and billed at 1.2 rates (AI Studio pricing page).
- Veo 3.1 *preview* model ids on the Gemini API (`veo-3.1-generate-preview`, `-fast-`, `-lite-`) were shut down 2026-10-22; Google says to migrate to Omni Flash or "GA Veo models" on its enterprise agent platform (AI Studio video docs). I could not confirm which GA Veo ids/prices remain on Vertex.
- Flow retirements: Veo Extend retired 2026-11-05; Veo 3.1 Fast, Veo 3.1 Quality and Omni Flash 1.1 retired 2026-12-05 (DreamDrive; Flow help page lists only Omni Flash 1.2 and Veo 3.1 Lite as current).
- Target users: consumers/creators (Flow, Shorts, Vids), advertisers (Google Ads), developers/enterprise (API, Vertex).
- Sourced usage numbers: not found.

## Making a launch video with it today
1. Founder opens Flow (or Gemini app/AI Studio). Draft at Omni 360p (1 credit/s), upscale the keeper (DreamDrive).
2. Use "Ingredients" (reference images: character, product, style) or Frames-to-Video (first, or first+last frame, web only) to anchor the shot (Flow help).
3. Generate 3–15 s clips per shot, stitch externally (Flow has no real timeline; MetaCreations review calls it a poor fit for precise shot control).
- Clip length: Omni 1.2 Flash 3–10 s free, 3–15 s on Plus/Pro/Ultra; Veo 3.1 Lite 4/6/8 s (references only at 8 s) (Flow help; DreamDrive).
- Resolution: Lite is 720p in Flow; Omni drafts 360p/720p, upscale to 1080p (free for paid, clips up to 10 s) or 4K (Ultra, 50 credits per 10 s) (DreamDrive). API: upsampled 1080p/4K are billed at higher rates.
- Consistency across shots: reusable reference "ingredients"; Google says faces, garments, packaging typography and brand colours stay consistent with product/character/style references (Google blog 2026-11-05). Independent review: motion can drift, small objects can change shape (MetaCreations).
- **Text rendering accuracy:** no independent benchmark found. Google's blog mentions "accurately spelled" callouts in one example only; MetaCreations says on-screen text needs checking. Treat as unreliable for exact headline/UI copy.
- **Real UI or logo:** can ingest a product image or logo as a reference (Omni combines character/product/style images, up to 3 s motion clips and audio cues). Fidelity of small UI text is not independently verified; assume it will warp.
- Camera control: prompt-based; first/last-frame control; edit "switch aspect ratio" via conversation. No numeric camera path found.
- Native audio: yes (Omni generates sound; voice references supported; speech modification of real people restricted per model card) (DreamDrive; Google blog).
- Examples (demos, not verified outputs): Google intro https://www.youtube.com/watch?v=KUyRq7szZsM ; "Omni 1.2 Flash for free" https://www.youtube.com/watch?v=l2mV49A8GA4 ; "Recreate viral 3D motion graphics with Omni 1.1 Flash" https://www.youtube.com/watch?v=6Tth927NQWc

## Pricing
| Plan / API | Price | What it buys | Watermark | Commercial rights | Source |
|---|---|---|---|---|---|
| Flow free | $0 | 50 credits/day, no rollover; ~50 s of 360p Omni or 5 Lite clips; 3–10 s clips; no extend/upscale | not stated (SynthID invisible on Omni) | not stated | MetaCreations; DreamDrive |
| Google AI Plus | $4.99/mo | 200 credits | SynthID | Google "won't claim ownership"; no commercial ban found (MetaCreations) | MetaCreations |
| Google AI Pro | $19.99/mo | 1,000 credits; 15 s clips, extend, upscale | SynthID | same | MetaCreations |
| Google AI Ultra | $99.99 or $199.99/mo | 10,000 or 25,000 credits; 4K upscale | SynthID | same | MetaCreations; DreamDrive |
| Flow credit rates | – | Omni 1.2 720p = 3 credits/s (6/s beyond 10 s); 360p = 1/s; Veo 3.1 Lite 8 s 720p = 10 credits (5 on Ultra) | – | – | DreamDrive |
| Gemini API Omni 1.2 Flash | ~$0.07/s at 720p (≈$12.00 per 1M output video tokens); ~$0.023/s 360p; ~$0.104/s 1080p (upsampled); ~$0.209/s 4K (upsampled) | up to 15 s with audio | SynthID | Gemini API terms (not read) | AI Studio pricing; Google blog |
| Gemini API Veo 3.1 Lite (spring 2026 rates) | $0.05/s 720p, $0.08/s 1080p | 4/6/8 s | SynthID | – | The Decoder / search summary; **preview ids shut down 2026-10-22, status of GA not confirmed** |
| Veo 3.1 Fast (spring 2026) | $0.10/$0.12/$0.30 per s at 720p/1080p/4K (cut on 2026-04-07) | – | – | – | secondary aggregator; retired from Flow |
| Veo 3.1 standard (spring 2026) | $0.40/s 720p-1080p, $0.60/s 4K | – | – | – | secondary aggregator; current status unverified |

**Effective cost per finished second (derived).** Assumption: 1 in 3 generations is usable for a hero shot (my assumption; text-heavy shots may be worse).
- Flow Pro, Omni 720p: $19.99/1000 credits x 3 credits/s = $0.060/s raw, x3 = **~$0.18 per finished second**. Plus plan: 4.99/200 x 3 = $0.075/s raw, ~$0.22 finished.
- Flow Pro, Veo 3.1 Lite 8 s: $0.02 x 10 = $0.20 per 8 s clip = $0.025/s raw, ~$0.075 finished.
- API Omni 720p: $0.07 x 3 = **~$0.21/s**; with 1080p upsample $0.104 x 3 = ~$0.31/s.
- A 30 s launch video built from ~8 hero-clip seconds of generative footage costs a few dollars in generation; the rest must be deterministic.

## Fit for launch videos (1–5; judgment from docs and reviews, not hands-on tests)
- Brand exactness: **2**. Reference images help colours/packaging (Google claim) but no independent proof of logo/wordmark accuracy.
- Product UI fidelity: **1–2**. Generative video warps small text/UI; reviewers say text needs checking (MetaCreations).
- Kinetic typography: **1**. Not a text-animation tool; no control over type, easing or exact copy.
- Motion quality: **4**. Strong realistic motion and physics claims; still drifts on complex action (Google "known limits"; MetaCreations).
- Audio: **4**. Native dialogue, SFX, lip-sync, voice references.
- Lengths, ratios, export: **3**. 3–15 s per clip, both 16:9 and 9:16, up to 4K upscale on Ultra; no timeline.
- Speed and cost per finished video: **4**. ~$0.06–0.21/s; drafts at 360p are cheap.

## Agent and developer access
- Gemini API (AI Studio) and Vertex/Google Cloud both serve `gemini-omni-1.2-flash`; Provisioned Throughput on Cloud (Google blog). Official Google SDKs (Python, JS etc.) exist for the Gemini API; exact Omni call snippets not read.
- Pricing: per-second as above, billed via output video tokens. Rate limits: not found.
- MCP: Google has no official Veo/Omni MCP found; third-party wrappers likely exist (not verified).
- Provenance: SynthID invisible watermark on all Omni outputs; verifiable in Gemini app, Chrome, Search (TNW). C2PA: not found for Veo.
- Terms on automated/resold use: not read; paid tier API is clearly meant for products. Check Gemini API Additional Terms before resale.
- Pipeline verdict: **yes, callable for b-roll/hero shots** at ~$0.07–0.10/s raw (~$0.21–0.31 per finished second after retries). Risk: model churn (Veo ids shut down Oct 22; Flow models retired Dec 5), so abstract the model id.

## Traction signals
- Flow credit economy: 50 free credits/day (DreamDrive). Omni Flash free in YouTube Shorts and YouTube Create app (TNW). Veo/Omni user or revenue numbers: not found.

## Gaps we could exploit
- Retired models in 2 months (Veo Extend 11-05, Fast/Quality 12-05, API previews 10-22) and "prompts written for retired models won't give identical results" (DreamDrive): brand-exact hero shots are not reproducible. Deterministic code is.
- "On-screen text needs checking", motion drift, shallow editing (MetaCreations): no exact type, UI or logo guarantee.
- Max 15 s, no timeline, no brand kit, no beat-sync or caption/typography system: founders must assemble clips elsewhere.
- Non-subscribers may be blocked from video ~14:00–17:00 UTC peak (DreamDrive).
- Credits expire daily/monthly with no rollover.

## Sources (all read 2026-12-10)
- https://support.google.com/flow/answer/16352836 (Flow models and features)
- https://www.dreamdrive.ai/learn/cross-platform/google-flow-after-veo-3-1-which-model-for-what/ (credits, retirements; secondary)
- https://metacreations.com/ai-video/google-flow-review/ (plan prices, review; secondary)
- https://blog.google/innovation-and-ai/technology/developers-tools/introducing-gemini-omni-1-2-flash (2026-11-05)
- https://aistudio.google.com/docs/pricing and https://aistudio.google.com/docs/video (Gemini API pricing/docs; Veo section of pricing page not reached)
- https://thenextweb.com/news/google-gemini-omni-flash-video-model-io-2026 (I/O 2026 launch)
- https://the-decoder.com/googles-veo-3-1-lite-cuts-video-generation-costs-by-more-than-half/ (2026-03-31)
- Search summary of Veo 3.1 Fast/Lite pricing citing The Decoder, forum threads and aggregators (unverified against Google's page)
- https://wavespeed.ai/blog/posts/what-is-veo-4/ and other "Veo 4" pages (speculation; no official Veo 4)
- https://www.bottlerocketcontent.com/google-flow-retires-veo-3-1-fast-quality-veo-3-1-lite-gemini-omni-flash-1-2-remain/ (retirement corroboration)
