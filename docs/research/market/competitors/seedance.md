# ByteDance Seedance (2.0, 2.5, 2.5 Flash)
> Generative AI video model family · https://seed.bytedance.com (research), https://dreamina.capcut.com (consumer), https://www.byteplus.com (ModelArk API) · ByteDance's multi-reference, long-clip audio-video model, leader on reference-driven control · researched 2026-12-10

## Facts
- Company: ByteDance (Seed team). Consumer surfaces: Dreamina/CapCut (global), Jimeng and Doubao (China). API: BytePlus ModelArk; US access routed through partners (Atlas Cloud, fal, Higgsfield) (SaaSCRMReview, secondary).
- **Seedance 2.0** launched 2026-02-12 (FrameSurfer, secondary). Global rollout paused in March after cease-and-desists from Disney, WBD, Paramount, Netflix, resumed via CapCut late March with face-blocking, C2PA, character detection (TNW).
- **Seedance 2.5** announced by ByteDance Seed 2026-07-31: 30 s single-pass audio-video clips (2.0 was 15 s), up to 30 images + 10 video + 10 audio references per pass, timestamp-level edits, green-screen background replacement, camera-perspective editing, rollout on Jimeng and Doubao Pro; API "coming soon" at the time (Seed blog). Dreamina/CapCut global launch also dated 2026-07-31; they say up to 50 multimodal references; native 4K and stereo audio, 10-bit colour per TNW (enterprise beta first).
- BytePlus post (2026-08-06): Seedance 2.5 on ModelArk in "supported markets globally", **BytePlus not available in the US**; also via Higgsfield, Runway, others; visible watermark plus C2PA Content Credentials; restrictions on real faces in inputs; verified clients may use library of 10,000+ virtual humans.
- **Seedance 2.5 Flash**: ModelArk model, 480p/720p only, accepts 1–30 reference images, cheaper (SaaSCRMReview, FrameSurfer). 2.0 Fast and Mini also exist (480p/720p).
- Rollout of Dreamina 2.5: subscribers aged 16+ in Europe, Asia, Middle East, South America; US not mentioned (CapCut newsroom).
- Target users: creators, advertisers, filmmakers (CapCut pages for ads, demos, client work).

## Making a launch video with it today
1. In Dreamina (or via Higgsfield/Atlas/fal if you are in the US), upload product screenshots, logo, brand voice sample/music as references.
2. Prompt up to 30 s with audio in one pass; use timestamp edit to fix one beat without regenerating everything.
- Length: up to 30 s native (2.5); ModelArk extension for longer.
- Resolution: 480p–1080p; 4K added to ModelArk pricing Nov 2026 (FrameSurfer); Flash is 480p/720p.
- Consistency: strongest in class by spec (50 references, character/ingredient references, edit mode). Independent verification: YouTube "Tested Seedance 2.5 for Product Ads" https://www.youtube.com/watch?v=y6Zw5WFs62k (107k views; not watched in full).
- **Text rendering:** Seed blog says nothing about on-screen text and claims it minimizes uncontrolled subtitles. Text/translation strengths are claimed only for the companion image model **Dola Seedream 5.0 Pro** (10+ languages, charts, diagrams) (CapCut newsroom). Practical route: render exact text/UI in Seedream or in code, then feed as reference/first frame.
- **Real UI/logo:** accepts image, video, 3D white-model references; fidelity of small UI text unverified.
- Camera control: perspective editing, 3D white-box preview for drafting (TNW), prompt-based moves.
- Native audio: yes, jointly generated; up to 10 audio references.
- Examples: https://www.youtube.com/watch?v=y6Zw5WFs62k ; https://www.youtube.com/watch?v=mCmcNP5gHPs (Dreamina consistent ads) ; https://www.youtube.com/watch?v=xbs8f4LcNuk (test + pricing).

## Pricing
| Plan / API | Price | What it buys | Watermark | Commercial rights | Source |
|---|---|---|---|---|---|
| Dreamina Basic | $15/mo | 1,575 credits | not stated | not found | SaaSCRMReview (secondary) |
| Dreamina Standard | $36/mo | 3,885 credits | – | – | same |
| Dreamina Advanced | $159/mo | 17,600 credits | – | – | same |
| Dreamina Ultra | $520/mo | 59,000 credits | – | – | same |
| Dreamina free | $0 | daily credits, vary by region | likely visible | not found | same |
| ModelArk Seedance 2.5 | $0.103 / $0.231 / $0.569 / $0.914 per s at 480p/720p/1080p/4K | tokens: $10.70/M (480p,720p), $11.70/M (1080p), $4.70/M (4K) | visible + C2PA | per BytePlus terms (not read) | FrameSurfer; framesurfer cites BytePlus page of 2026-11-24 (secondary) |
| ModelArk Seedance 2.5 Flash | $0.07 (480p), $0.15 (720p) per s | $7.00/M tokens | – | – | same |
| ModelArk Seedance 2.0 | $0.07 / $0.15 / $0.37 / $0.78 per s | – | – | – | same |
| 2.0 Fast / Mini | $0.06/$0.12 ; $0.04/$0.08 per s (480p/720p) | – | – | – | same |
| Via Higgsfield API | Seedance 2.5 $0.1177/s; 2.0 $0.0804/s | – | – | – | Higgsfield API page |
| Via Higgsfield sub | 2.5 720p 5 s = 35 credits (Plus ≈ $0.34/s) | – | none (paid) | Yes (paid) | Higgsfield blog |

Notes: BytePlus requires balance over $30 (or savings plan/resource pack) to activate Seedance 2.0 and sells packs at $4.30/M tokens min 7M; failed generations not charged (FrameSurfer). Reseller 10 s 1080p quotes range $3.82–$11.64 vs $5.69 BytePlus (search summary).

**Derived cost per finished second** (assume 1 usable in 3):
- ModelArk 2.5 720p: $0.231 x 3 = **~$0.69**; 1080p $0.569 x 3 = ~$1.71; Flash 720p $0.15 x 3 = $0.45.
- Draft at 480p ($0.103) then rerun keeper at 720p: roughly 2 drafts + 1 final = 2 x 0.103 + 0.231 = ~$0.44 per finished second.
- Higgsfield API $0.1177 x 3 = ~$0.35 (resolution unspecified).
- Dreamina credits per second: not found, so no derived figure.

## Fit for launch videos (1–5; judgment)
- Brand exactness: **3** (best reference system of the generative set; no proof for logos/wordmarks).
- Product UI fidelity: **2** (references help, text still unreliable).
- Kinetic typography: **1** (model suppresses subtitles/music by design).
- Motion quality: **4** (30 s coherent shots; 10-bit/4K claims are vendor claims).
- Audio: **4** (joint audio-video generation with audio references).
- Lengths, ratios, export: **4** (30 s, up to 4K, edit mode).
- Speed and cost per finished video: **3** ($0.10–0.57/s raw; US access friction).

## Agent and developer access
- ModelArk API (BytePlus docs); token-based billing (formula: (input + output video seconds) x width x height x fps / 1,024). Rate limits and commercial-use terms: not found in sources read.
- US teams cannot use BytePlus; use Atlas Cloud, fal or Higgsfield (BytePlus post; SaaSCRMReview). Higgsfield API has Python/TS SDKs and an MCP server (see higgsfield.md).
- Provenance: visible watermark plus C2PA on ModelArk outputs; invisible watermarks and visible AI labels on CapCut surfaces (BytePlus post; CapCut newsroom). Check whether watermark can be removed in paid tiers (not found).
- Terms: restrictions on real faces; Hollywood IP disputes unresolved (TNW), a legal risk for resellers.
- Pipeline verdict: **yes for b-roll/hero shots via a partner API**, ~$0.12/s (Higgsfield) to $0.23/s (BytePlus 720p) raw, ~$0.35–0.70 per finished second. Pre-render exact text/UI in code and pass as references.

## Traction signals
- Seedance 2.5 launch coverage: 107k-view YouTube product-ad test (Thomas Lundstrom channel). Official usage numbers: not found.
- Distribution: BytePlus lists Higgsfield and Runway as channels (2026-08-06); Krea and FrameSurfer list it; third-party price comparisons of 6–9 API providers exist (ArgoLink, BeatAPI).

## Gaps we could exploit
- Designed to suppress subtitles/music (Seed blog), so it will not do on-screen copy, UI or kinetic type; we must.
- US access friction and legal overhang (cease-and-desist from four studios; face restrictions) make direct reliance risky for American SaaS founders (TNW; BytePlus).
- Visible watermarks and C2PA on API outputs (BytePlus), which complicates brand-clean hero loops; no consumer plan watermark info found.
- Opaque, token-based billing and regional price variance; reseller markups up to 2x (search summary).
- Rapid version churn (2.0 Feb, 2.5 Jul, Flash Nov): reproducibility is poor.

## Sources (read 2026-12-10)
- https://seed.bytedance.com/en/blog/one-take-creation-flexible-referencing-introducing-seedance-2-5
- https://byteplus.com/en/blog/dreamina-seedance2-5 (2026-08-06)
- https://www.capcut.com/newsroom/giving-creators-more-control-with-dreamina-seedance-2-5-and-dola-seedream-5-0-pro
- https://thenextweb.com/news/bytedance-seedance-2-5-ai-video-4k-30-seconds
- https://framesurfer.com/blogs/seedance-2-0-pricing (secondary; competitor; relays BytePlus price table)
- https://saascrmreview.com/seedance-pricing/ (secondary; Dreamina plans)
- https://higgsfield.ai/higgsfield-api and https://higgsfield.ai/blog/higgsfield-pricing-explained
- Search summaries: beatapi.io, argolink.io, aifreeapi.com (provider comparisons, not opened)
- YouTube: https://www.youtube.com/watch?v=y6Zw5WFs62k , https://www.youtube.com/watch?v=mCmcNP5gHPs , https://www.youtube.com/watch?v=xbs8f4LcNuk
- Not read: docs.byteplus.com / byteplus.com/pricing (official prices unverified)
