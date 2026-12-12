# Craft: how launch videos are made, as rules a program can follow

Phase 2 synthesis by the lead, 2026-12-11. It merges four drafts in [`craft/`](craft/) (each carries the full
tables and reading dates) with measurements from the Phase 1 corpus. Machine-readable values:
[`craft/motion-presets.json`](craft/motion-presets.json) (144 presets) and
[`craft/layout-presets.json`](craft/layout-presets.json).

**Evidence tags:** `official` (standard or vendor design system), `practitioner` (motion designers, UI
researchers; often small blogs), `derived` (our arithmetic), `heuristic` (our default with no source, to be
tuned against the rubric), `corpus` (measured on our videos). Source keys such as [M3] are listed at the end.
Rule IDs (E-1, T-5, …) are stable: the QA checker cites them.

---

## 0. What the corpus says first (preliminary)

Medians over the 56 short videos (≤ 240 s) with hype data. Tiers come from likes relative to what the
channel's reach would predict ([`../../tools/research/build_corpus.py`](../../tools/research/build_corpus.py)).

| Measure | Top (S/A, n=22) | Middle (B, n=20) | Bottom (C, n=14) |
|---|---|---|---|
| Duration | 104 s | 67 s | 50 s |
| Hard cuts per minute | 12.7 | 17.7 | 25.5 |
| Median shot | 3.15 s | 2.10 s | 1.44 s |
| Visual changes per minute | 21 | 25 | 42 |
| Cuts in the first 5 s | 0 | 1 | 1 |
| Frame brightness (0–1) | 0.53 | 0.30 | 0.32 |
| Seconds with speech | 53% | 7% | 46% |
| Edits locked to the beat (lift ≥ 1.3) | 6 of 21 | 1 of 19 | 2 of 14 |

- **Top videos are calmer, not faster.** They are longer, cut less and hold shots longer.
- **Beat-locked cutting is not what separates the tiers** (median lift 1.07 / 1.03 / 0.95, where 1.0 is chance).
  Beat sync is polish, not a hype lever.
- **Frame rate:** 24 fps (23 videos) and 30 fps (21) dominate; 60 fps is rare (4).
- **Loudness:** median −19 LUFS (quartiles −21 to −17), quieter than the −14 convention.
- **Caveat:** tiers are confounded by brand and format (big brands make long, calm films).
  [`hype-corpus.md`](hype-corpus.md) tests these within brands.

## 1. How these videos are made

**Pipeline** (agency process pages [MG] [REP] [WAS] [CLR]):
brief → script (130–170 words per 60 s) → storyboard and style frames (**approval gate**) → design → animation
→ music, SFX, mix → 1–2 consolidated review rounds → 16:9 master plus 9:16 and 1:1 cut-downs, captions,
thumbnails. Takes 2–6 weeks, finished about two weeks before launch day.

**Tools:** After Effects is the hub (96–98% in motion-designer surveys), then Cinema 4D (~33%) and Blender
(~21%) for 3D [SURVEY]. UI gets from Figma into AE with Overlord or AEUX. Screen Studio and Rotato cover screen
captures and device shots.

**Getting product UI on screen** (and our equivalent):

| Studio route | Used for | Our engine |
|---|---|---|
| Rebuild UI as vector layers | hero beats: staggered entrances, presses, charts building | DOM/SVG components animated per layer |
| Screen capture plus zoom and cursor | proof of the real product | captured video or 2–3× stills, with a synthetic cursor and zooms |
| 3D tilt or exploded layers | depth, the "hero shot" | CSS 3D / WebGL planes with a camera |
| Device mockup | social, App Store | device frame components |

**Crispness (derived):** render UI at output resolution; any raster asset must be at least
`max camera scale × displayed width` wide.

## 2. Time base

| ID | Rule | Tag |
|---|---|---|
| F-1 | Author times in seconds; snap each to a frame with `round(s × fps)` | derived |
| F-2 | One frame rate per video: 30 for social and web, 24 for a film register, 60 only for UI-heavy loops | practitioner [CRAFT], corpus |
| F-3 | Motion blur: 180° shutter (exposure 1/(2·fps)), centred (phase −90°). Apply to fast moves, whips and camera moves; not to static text or fades | derived [PVC] |

## 3. Easing and springs

| ID | Preset | Use | cubic-bezier | Source |
|---|---|---|---|---|
| E-1 | `enter` | anything arriving | 0.05, 0.7, 0.1, 1 (or 0.16, 1, 0.3, 1 expo-out) | official [M3] [EZ] |
| E-2 | `exit` | anything leaving | 0.3, 0, 0.8, 0.15 | official [M3] |
| E-3 | `move` | repositioning on screen | 0.2, 0, 0, 1 | official [M3] |
| E-4 | `camera` | pans, zooms, stage moves | 0.76, 0, 0.24, 1 (in-out quart) | official [EZ], practitioner [CRAFT] |
| E-5 | `pop` | UI pop-in with one small overshoot | 0.38, 1.21, 0.22, 1 (≈1.4%); playful only: 0.34, 1.56, 0.64, 1 (≈10%) | official [M3] [EZ] |
| E-6 | `drift` | slow life during holds | linear scale 1.00 → 1.04–1.08 | practitioner [SHOW] |

**Spring rules**

| ID | Rule | Tag |
|---|---|---|
| S-1 | Only position and scale may overshoot. Never opacity, numbers, bars or blocks of text | practitioner [CRAFT] [SHOW] |
| S-2 | Cap overshoot by tone: corporate ≤ 2%, SaaS 4–7%, playful ≤ 10%. Overshoot = exp(−πζ/√(1−ζ²)) | practitioner, derived |
| S-3 | **Never use Remotion's `spring()` defaults**: ζ = 0.50, which overshoots 16%. Use `{damping: 200}` (no bounce) or `{stiffness: 200, damping: 20}` (ζ 0.71, ≈4%) | official [REM] + derived |
| S-4 | Apple-style presets at 0.5 s: smooth ζ 1.0 (0%), snappy ζ 0.85 (0.6%), bouncy ζ 0.70 (4.6%) | official [APL] + derived |

## 4. Timing

| ID | Rule | Value | Tag |
|---|---|---|---|
| T-1 | Element entrance | 0.3–0.6 s (urgent 0.15–0.3, luxury 0.5–0.8); small UI feedback ≈0.1 s | practitioner [SHOW] [NNG] |
| T-2 | Exit | 60–80% of the entrance | practitioner [SHOW] [NNG] |
| T-3 | Scene or layout move | 0.5–0.8 s | practitioner [SHOW] |
| T-4 | After a cut | first motion within 0.1–0.3 s; hero element visible by 0.5 s | practitioner [SHOW] |
| T-5 | Text hold | `max(0.83 s, words × 0.343 s, characters / 20 s)`, plus the entrance | derived from [BBC] 175 wpm and [NFX] 20 cps |
| T-6 | Stagger | letters 15–25 ms, words 30–60 ms, list items 60–100 ms; whole group ≤ 0.5 s; over 9 items use one wipe | practitioner [SHOW] |
| T-7 | UI zoom | to a target 1.5–2×, never over 2.8×; duration `0.6 + 0.55·ln(zoom)` s (2× ≈ 0.98 s); start 0.15–0.4 s before the action; hold ≥ 1.2 s | practitioner [SHOW] |
| T-8 | Push-in over a shot | 1.00 → 1.04–1.08; under 5% reads as static | practitioner [SHOW] |
| T-9 | Transitions | mask wipe 0.5–0.9 s; push to next shot ≈0.33 s; whip and zoom-through 0.25–0.4 s | practitioner [IART] [CRAFT]; last is heuristic |
| T-10 | Logo | scale 0.88–0.95 → 1 over 10–18 frames at 30 fps, never from 0%; hold ≥ 0.5 s; end card with text ≥ 1.5 s | practitioner [SDF] [IART] |
| T-11 | Anticipation | 2–4 frames | practitioner [SHOOT] |

## 5. Beat sync and sound

| ID | Rule | Tag |
|---|---|---|
| B-1 | Beat grid `t = offset + n·60/BPM` (4/4 tracks only); quantise to frames, carrying the rounding error | derived [FCP] |
| B-2 | Tempo 95–115 BPM under voiceover, 100–128 music-only | heuristic (library marketing) |
| B-3 | Reveal, logo and CTA land on downbeats; secondary events on beats 2 and 4 | practitioner, single source [CURSA] |
| B-4 | Cut grid: intro and outro every 4 beats; build every 2, then every beat for the last 4–8 | practitioner, single source [CURSA] |
| B-5 | `sfx_start = event_time − time_to_peak(file)`: whoosh peaks on the cut; a riser stops dead on the reveal; 1 SFX per event, ≤ 3 layers on hero moments | practitioner + heuristic |
| B-6 | Voiceover 140–155 wpm; duck music 12 dB (range 12–20), attack 15 ms, release 400 ms | [AUD] [SOS] |
| B-7 | Master −14 LUFS integrated, ≤ −1 dBTP, AAC-LC 48 kHz stereo. Broadcast: −23 LUFS (EBU) / −24 LKFS (ATSC) | convention; official for broadcast [ITU] |

## 6. Layout and safe areas

| ID | Rule | Tag |
|---|---|---|
| L-1 | Canvases: 16:9 1920×1080, 9:16 1080×1920, 1:1 1080×1080, 4:5 1080×1350 | — |
| L-2 | Text inside the title-safe rect (5% margins); other action inside action-safe (3.5%) | official for 16:9 [EBU95]; derived for others |
| L-3 | Grids: 16:9 12 columns (margin 96); 9:16 4 columns (margin 54); 1:1 and 4:5 6 columns (margin 54); gutter 24 | heuristic |
| L-4 | 9:16 social overlays: keep clear top 270, bottom 672 (1014 with captions or an anchor card), sides 120, and a 180 px right rail over the lower 1080 px | secondary [TT] [IG] |
| L-5 | Device frames 60–85% of safe height; bleed off at most one edge | heuristic |
| L-6 | UI text ≥ 2.5% of canvas height (27 px at 1080): zoom into a region instead of shrinking the screen | derived |

## 7. Type

| Ratio | Headline height | Minimum legible | Tag |
|---|---|---|---|
| 9:16 | 7–10% (134–192 px) | 48 px | secondary |
| 16:9 | 8–12% (86–130 px) | 32 px | heuristic |
| 1:1 | 8–12% (86–130 px) | 36 px | heuristic |
| 4:5 | 8–12% (108–162 px) | 40 px | heuristic |

| ID | Rule | Tag |
|---|---|---|
| Y-1 | 9:16 captions ≤ 35–42 characters a line; headlines 1–3 words a line | secondary + derived |
| Y-2 | 3–7 words per card; headline weight 600–800, body 400–500, nothing under 400; all caps only for short labels with +0.04–0.1 em tracking | heuristic |
| Y-3 | Fonts: OFL 1.1 only unless the customer owns a licence. Verified OFL: Inter, Geist, Manrope, Space Grotesk, IBM Plex (reserved name), Instrument Serif, JetBrains Mono. Never bundle SF Pro, Söhne or Graphik | official (upstream licence files) |

## 8. Colour and delivery

| ID | Rule | Tag |
|---|---|---|
| C-1 | Contrast ≥ 4.5:1 for body and captions; ≥ 3:1 for headlines (aim 4.5). Check each frame against the sampled background; add a 40–70% scrim on failure | official [WCAG], applied to video by derivation |
| C-2 | Dark: near-black (not #000), white text, one accent. Light: off-white, near-black. 60/30/10. **Don't default to dark**: top-tier videos are brighter (corpus §0) | heuristic, corpus |
| C-3 | Glows: blur 120–300 px at 15–40% opacity; 1–3% grain; render 10-bit or float and dither before 8-bit | heuristic |
| C-4 | H.264 MP4, tagged BT.709 | official [YT] |

## 9. Export presets

| Target | Key limits | Source |
|---|---|---|
| YouTube | H.264 High; 1080p 8 Mbps (24–30 fps) or 12 (48–60); AAC 48 kHz | official [YT] |
| LinkedIn | MP4 H.264/AAC; 16:9, 1:1, 4:5 or 9:16; 3 s–30 min (15–30 s advised) | official [LI] |
| X | H.264; up to 60 fps; up to 2 min 20 s | secondary [X] |
| Product Hunt | video by link; gallery images 1270×760 | official [PH] |
| Instagram Reels / TikTok | 1080×1920; TikTok ≤ 500 MB | secondary [IG] [TT] |
| App Store preview | 15–30 s; ≤ 30 fps; H.264 10–12 Mbps; AAC 256 kbps; exact device size (e.g. 886×1920); ≤ 500 MB; ≤ 3 per size and language | official [APP] |
| Google Play | a YouTube URL; only the first 30 s autoplay; show the app within 10 s | official [PLAY] |
| Web hero loop | `autoplay muted loop playsinline`; ≤ 5 MB; 10–15 s (≈2.7–4 Mbps); last frame leads into the first | official [CHROME] + secondary |

## 10. Music and SFX licences (what a SaaS may ship)

A consumer licence covers the person who downloads, not a platform that re-delivers audio to customers.

| Rank | Source | Why / catch |
|---|---|---|
| 1 | Own and CC0 SFX (the owner's 206-file pack; others only after a per-file check) | free, no sub-licence needed; store licence, source and date per file |
| 2 | Epidemic Sound API (Scale) | the clearest end-user sub-licence, music and SFX, Content ID safelisting; quote only; excludes agencies and end users over $25M revenue |
| 3 | Soundstripe API | explicit platform model with Content ID release codes; quote only |
| 4 | Artlist Enterprise Music API | platform route, music only; quote only |
| 5 | Soundraw API | $300/month, 6-month minimum; get in-app delivery confirmed in writing |
| — | Pixabay, Mixkit, YouTube Audio Library, Uppbeat, PremiumBeat, Envato, Musicbed, Suno, Udio, ElevenLabs self-serve, Mubert | platform redistribution not granted or not found, or no Content ID licence |

Asking Epidemic or Soundstripe for a quote is outreach and needs the owner's OK. Details and quoted terms:
[`craft/sound.md`](craft/sound.md) §5.

## 11. What the engine must do

- **Frame-pure rendering** (each frame a function of the frame number): no CSS animations or timers [REM].
- JSON scene spec → components; springs and beziers from this file; per-letter and per-word text.
- Masks and blend modes; motion blur by sub-frame sampling; a 3D camera, with depth of field as the hard part.
- Glow, grain and colour grading in WebGL passes; UI as DOM/SVG for crisp text.
- **Remotion licence:** free for individuals and companies of up to 3; otherwise Automators $0.01 per render
  with a $100/month minimum (checked on remotion.pro, 2026-12-11). **Decided in Phase 3:** our own renderer, after a
  test of all three ([`plan.md`](../plan.md) §3).
- **Render on this laptop:** in the owner's earlier project, CPU encoding was 2.8× faster than NVENC while a
  local LLM held the VRAM (`vid_editor_claude/docs/launch/launch-video.md`).

Capability-by-engine matrix: [`craft/tools-and-pipelines.md`](craft/tools-and-pipelines.md) §4.

## 12. Evidence gaps

- No sourced SFX offsets, whip or zoom-through durations, or agency end-card hold: heuristics above.
- No official loudness spec for Instagram, TikTok, X or LinkedIn.
- Tempo ranges come from library marketing; the best practitioner timing sources are small blogs.
- Frame-count real studio work before treating the practitioner timings as fixed (the corpus strips can do this).

## Sources

Read 2026-12-10 or 11. Full reading notes are in the four drafts.

- [M3] https://m3.material.io/styles/motion/easing-and-duration/tokens-specs and /overview/specs
- [EZ] https://raw.githubusercontent.com/ai/easings.net/master/src/easings.yml
- [APL] https://developer.apple.com/documentation/swiftui/animation
- [REM] https://www.remotion.dev/docs/spring · /docs/troubleshooting/css-animations · https://www.remotion.pro/pricing
- [NNG] https://www.nngroup.com/articles/animation-duration/
- [BBC] https://www.bbc.co.uk/rd/blog/2015-09-how-fast-should-subtitles-be
- [NFX] https://partnerhelp.netflixstudios.com/hc/en-us/articles/217350977-English-Timed-Text-Style-Guide
- [SHOW] https://faviovazquez.github.io/showtime/docs/motion-craft.html
- [CRAFT] https://craftingui.com/motion/primitives
- [SDF] https://www.samedaysforever.com/logo-animation-basics-in-after-effects-how-to-animate-a-wordmark-in-6-steps/
- [IART] https://github.com/iart-ai/motion-design-skills/blob/main/skills/logo-animation/references/logo-patterns.md
- [SHOOT] https://www.shootfirst.art/motion-graphics
- [PVC] https://www.provideocoalition.com/tip_create_cinematic_motion_blur_in_after_effects_and_in_life/
- [FCP] https://support.apple.com/guide/final-cut-pro/ver65b55a2b7/mac
- [CURSA] https://cursa.app/en/page/beat-based-editing-in-capcut-syncing-cuts-transitions-and-motion-to-music
- [AUD] https://manual.audacityteam.org/man/auto_duck.html · [SOS] https://www.soundonsound.com/techniques/duck-tales
- [ITU] https://www.itu.int/dms_pub/itu-r/opb/rep/R-REP-BS.2434-2018-PDF-E.pdf
- [EBU95] https://tech.ebu.ch/docs/r/r095.pdf
- [TT] https://www.manypixels.co/blog/social-media-design/tiktok-ad-specs · [IG] https://www.hopperhq.com/blog/instagram-reel-size/
- [WCAG] https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
- [YT] https://support.google.com/youtube/answer/1722171
- [LI] https://www.linkedin.com/help/linkedin/answer/85306
- [X] https://business.x.com/en/help/campaign-setup/creative-ad-specifications (page returned 403; secondary)
- [PH] http://help.producthunt.com/en/articles/17834537-4-build-your-product-page
- [APP] https://developer.apple.com/help/app-store-connect/reference/app-preview-specifications/
- [PLAY] https://support.google.com/googleplay/android-developer/answer/9866151
- [CHROME] https://developer.chrome.com/blog/autoplay
- [SURVEY] https://clarapetiteau.com/wp-content/uploads/2025/02/Le-marche-du-motion-design-2024-2025_web.pdf
- [MG] https://motiongraphix.io/saas-video-production/ · [REP] https://www.representstudio.com/services/product-launch-video ·
  [WAS] https://www.whatastory.agency/blog/saas-explainer-video-process · [CLR] https://clearly.design/projects/product-launch-videos
