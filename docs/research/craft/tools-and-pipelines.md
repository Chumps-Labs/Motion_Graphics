# Craft: tools, pipelines, UI-to-motion, and what a code engine must replicate

All sources were read on 2026-12-10. "[est.]" marks an engineer's estimate or inference that is not in a source. "not found" means I searched and did not find a figure. Several vendor pages (Adobe US, Cavalry docs, Video Copilot, aescripts product pages) returned 403/404 to the fetcher, so some prices come from search-result summaries and are flagged.

Evidence quality note: process/timeline claims in section 2 come from agency marketing pages, not neutral studies. Treat them as ranges, not standards.

---

## 1. Tools

### 1.1 How common is each tool? (the only quantitative evidence found)

| Source | Sample | Finding |
|---|---|---|
| Clara Petiteau, freelance motion survey, Jan 2025 (https://clarapetiteau.com/wp-content/uploads/2025/02/Le-marche-du-motion-design-2024-2025_web.pdf) | 181 French freelancers, self-selected, 2D-heavy | After Effects 97.8%, Cinema 4D 32.6%, Procreate 22.2%, Blender 21%, Redshift/Octane 19.9%, Figma 13.3%, Cavalry 9.4%, Houdini 4.4%, Rive 2.4% |
| "State of Motion 26" German report, as read out in a video review dated 2026-02-24 (https://www.youtube.com/watch?v=av0WyR6uz68) | 170 professionals | After Effects 96%; Houdini 8% (per a commenter in that video) |
| School of Motion 2019 survey via https://blog.robenkleene.com/2019/09/21/motion-graphics-software-market-share/ | 1,000+ | Most-used app: After Effects 77%, Cinema 4D 10%. Apple Motion did not appear. Old, but shows the same shape. |

Bottom line: After Effects is the near-universal compositing/animation hub. Cinema 4D (+Redshift/Octane) is the leading 3D add-on, Blender is rising. Cavalry, Rive and Jitter are minority tools. Caveat: these are surveys of motion designers in general, not SaaS-launch studios specifically. I found no survey specific to launch videos.

### 1.2 After Effects and plugins

| Tool | Role in launch videos | Strengths / limits | Price (source) | Programmable? | Studio use |
|---|---|---|---|---|---|
| **After Effects** | Hub: UI animation, type, compositing, final render | Deep layer model, expressions, huge plugin ecosystem. Raster-first: vectors pixelate above 100% comp zoom unless handled (see 3.3). Heavy, slow previews. | Conflicting. Adobe fragment lists US$22.99/mo promo (US$15.99 alt) annual-billed-monthly; other sources list US$34.49/mo month-to-month and one review US$38/mo (search summary of https://www.adobe.com/products/aftereffects/plans.html and Capterra/TechRadar). Fetched Adobe page in a JP locale showed 3,280 JPY/mo. Treat US price as "about US$23-38/mo, plan-dependent". | Yes, partly. `aerender` CLI renders a project/comp headlessly; it does not run ExtendScript, which needs the full app (https://helpx.adobe.com/after-effects/using/automated-rendering-network-rendering.html; Adobe forum thread via search). nexrender wraps aerender for job farms and asset replacement (https://github.com/inlife/nexrender). | ~97% in surveys |
| **Overlord** (Battle Axe) | Illustrator and Figma to native AE shape layers, push/pull | Figma push/pull added in 2.4.0; "Scale art to comp width" avoids blurry import when the AE comp is larger than the Figma frame (https://battleaxe.co/docs/figma via search, https://battleaxe.co/help/pixelated-art-from-figma). Price: not found. | not found | Panel inside AE/Figma, no public API found | Cited in a real launch-suite case study (Contra, Adrian Cespedes, 2025-06, https://contra.com/p/bY7clAN2-ui-to-after-effects-motion-graphics-for-product-launch) |
| **AEUX** (Google-originated, open source) | Figma/Sketch to AE shape+text layers | Free; needs layer hygiene (see 3.2) (https://google.github.io/AEUX/, Codrops case study below) | free (open source) | Panel | Used in Codrops "Habit Hustle" UI animation (https://tympanus.net/codrops/2024/09/25/habit-hustle-the-creative-process-behind-a-ui-animation/) |
| **Flow** (Zack Lovatt) | Graph-editor easing curves | Replaces AE's cumbersome graph editor | US$35 (https://aescripts.com/ via search, 2026-12-10) | AE panel | Named in Codrops case |
| **Motion Tools Pro** | Script/widget "command center", expressions editor | One-time licence (Maxon plugin guide, 2026-07-31, https://www.maxon.net/en/article/best-after-effects-plugins) | US$40 (https://aescripts.com/motion-tools-pro/) | Panel with expressions | Not found (no usage data) |
| **Motion 4 / Ease and Wizz** | Helper scripts (anchor, stagger, text break) / easing presets | Motion 4 named in Codrops case. Ease and Wizz price/usage: not found. | not found | Scripts | Codrops |
| **Plexus 3** (Rowbyte) | Connected-point network visuals | Narrow look (data/tech networks) | US$249.99 (https://aescripts.com/plexus/) | Plugin | niche |
| **Trapcode Suite** (Particular, Form...) | Particles, glow-y abstract motion | Subscription-only now: Red Giant Complete about US$639/yr ($53.25/mo), Maxon One about $105/mo (VFXER, 2026-12-01, https://www.vfxer.com/trapcode-suite-download/) | see left | Plugin | "default answer" for 3D particles per Maxon's own (self-interested) guide |
| **Deep Glow** (Plugin Everything) | Physically-plausible glow | Not in the Adobe subscription. Aescripts listing: US$25 if bought after 2024-08-01 as read in search summary; Toolfarm shows MSRP US$49.95 (conflict) | US$25-49.95 | Plugin | not found |
| **Element 3D** (Video Copilot) | GPU 3D object/extrusion inside AE | Perpetual; Video Copilot page showed prices but not which product they belonged to | not found | Plugin | Maxon guide lists it among one-time-licence tools |
| **Bodymovin / Lottie export** | Export AE shape animation as JSON for web/app | Narrow: effects are mostly dropped, expressions rarely survive, so keyframes need baking (https://help.lottiefiles.com/supported-after-effects-features, search summary). Not a launch-video format; it serves in-product animation. | Free plugin | Run in AE | Product teams, not video studios [est.] |

### 1.3 Other animation tools

| Tool | Used for | Strengths / limits | Price | Formats | Programmable? | Commonality |
|---|---|---|---|---|---|---|
| **Cavalry** | Procedural 2D motion design, data-driven | Natively optimised for macOS+Windows; Lottie export listed. Individuals: "completely free" per the vendor home page (https://cavalry.studio/); older Pro/Teams prices not found; the pricing page redirected. | Free for individuals; enterprise via Canva sales | Video, Lottie | Scripting exists (JavaScript) but I could not fetch its docs: unverified | 9.4% in the French freelance survey |
| **Rive** | Interactive animation for apps/web/games | MIT-licensed runtimes on Web, iOS, Android, Flutter, React, Unity etc.; state machines; AnimaScript (TypeScript syntax compiled to WASM, headless tests with `rive --test`). Page does not mention video export. (https://rive.app/) | Free; Cadet $9; Voyager $32; Enterprise $120 per seat/month (billing term unclear); free exports carry a splash screen (https://rive.app/pricing) | .riv | Yes: CLI and publishing, scripting | 2.4% survey; in-product, not launch video |
| **Lottie / dotLottie** | Lightweight vector animation embedded in apps/sites | `.lottie` is a compressed package holding multiple animations, shared assets, themes and state machines (https://dotlottie.io/). No effects/3D | Open | .json, .lottie | Yes (players) | Product use, not video |
| **Jitter** | Browser motion tool, Figma import, template-style UI animation | Free export 720p/30fps (MP4, GIF, Lottie); Pro to 1080p/60 with ProRes+WebM; Max/Ultra to 4K/120fps with alpha, frame-by-frame, batch export. Seat prices were shown as "--" so not found (https://jitter.video/pricing/) | not found | MP4, GIF, Lottie, ProRes, WebM | No API found | not in surveys |
| **Motion Canvas** | Code-animated vector explainers synced to voice-over | TypeScript library using generators plus a live editor; 2D package default; MIT (https://github.com/motion-canvas/motion-canvas) | Free | Video via editor export | Library, but render needs UI press | Niche |
| **Revideo** (fork of Motion Canvas) | Headless programmatic version of the above | Adds `renderVideo()`, rendering endpoint via CLI, parallel render, audio; MIT (https://docs.re.video/, https://github.com/redotvideo/revideo, via search) | Free | MP4 | Yes, library API | Niche |
| **Remotion** | React-driven video | See 1.5 and section 4 | Free for individuals and companies up to 3 people; Creators $25/seat/mo; Automators $0.01/render with $100/mo minimum; Enterprise from $500/mo (https://www.remotion.dev/docs/license/pricing, https://www.remotion.dev/docs/license/pricing.md) | MP4, WebM, image sequences etc. | Yes: CLI, Node API, Lambda | Not in surveys; the engine here is built on this class of tool |
| **Figma prototype / Smart Animate** | Quick UI transition mock, storyboards | Matches layers by name and hierarchy; animates scale, position, opacity, rotation, fills; no shape morph; no shadow/inner-shadow animation; unsupported properties dissolve (https://help.figma.com/hc/en-us/articles/360039818874-Smart-animate-layers-between-frames). No frame-accurate video export in this source. | n/a | Prototype only | Plugin API only (not verified here) | Design side, not final render |

### 1.4 3D and device tools

| Tool | Used for | Strengths / limits | Price | Programmable? |
|---|---|---|---|---|
| **Cinema 4D + Redshift/Octane** | Hero 3D: devices, glass, abstract shapes, camera moves | Industry-standard mograph 3D. C4D is no longer sold standalone from Sept 2024; bundled with Redshift (CGChannel, 2024-08-05). Maxon One renews at US$1,199/yr per Maxon's FAQ; other listings differ (https://maxon.net/frequently-asked-questions, https://www.cgchannel.com/2024/08/maxon-to-raise-subscription-prices-in-september-2024/). Octane Studio+ about 19.99 EUR/mo annual per OTOY purchase page (undated, https://home.otoy.com/render/octane-render/purchase). | as left | Python scripting exists [est., not sourced]; heavy GUI app |
| **Blender** | 3D when cost matters: gem materials, loops, Cycles renders | GPL, free, "free to sell your work"; your output files are yours (https://www.blender.org/about/license/). Python API (`bpy`) fetch failed (403); command-line background render is known but not sourced here. Cycles glass renders took hours in the Codrops case. | free | Yes [est., unsourced here] |
| **Spline** | Real-time 3D for web; occasional video | Paid tiers: Hobby $6, Pro $12.50, Max $30 per seat/mo with first-year promo; list $12/$25/$60. Video export starts at Pro; code export (Pro) (https://www.spline.design/pricing). The Spline MCP connector failed to connect in this session. | see left | MCP tool calls listed; no render CLI found |
| **Rotato** | Fast 3D device mockups, camera/rotation animation | 30+ devices, custom models, Figma plugin, 8K export claimed, timeline editor; macOS desktop plus web version; price not stated (https://rotato.app) | not found | No API found |
| **Screen Studio** | Screen recordings with auto-zoom, smoothed cursor, motion blur | macOS only; $9/mo yearly or $29/mo monthly; MP4 up to 4K/60, GIF; editable project files (https://screen.studio) | as left | None found |

### 1.5 Editors / compositors

| Tool | Notes | Price | Programmable? |
|---|---|---|---|
| **DaVinci Resolve + Fusion** | Colour grade and node compositing; Fusion largely in the free edition. As of v21.1 Python scripting moved to Studio only (Puget Systems via search) | Studio about US$295-300 one-time (search summaries; not verified on Blackmagic's store) | Yes, Studio only |
| **Apple Motion / Final Cut Pro** | Motion graphics templates for FCP. Apple now sells Final Cut Pro in Apple Creator Studio at $12.99/mo or $129/yr (new subscriber; trial) (https://www.apple.com/apple-creator-studio/). Whether Motion is in the bundle: not stated on the fetched page excerpt; the page mentions "Motion in Apple Creator Studio". Not seen in surveys | $12.99/mo bundle | No public render API found |
| **Premiere Pro** | Assembly, captions, delivery. Not researched in depth | not researched | - |

---

## 2. Pipelines

### 2.1 Stage model (consolidated from agency pages)

| Stage | What happens | Typical time | Approval gate | Source |
|---|---|---|---|---|
| Brief / discovery | One-pager: product, viewer, single job of the video, three must-show moments, CTA, references, deadline, screen recording | 1 call to 1 week | Client signs brief | Motion Graphix (https://motiongraphix.io/saas-video-production/); Represent (https://www.representstudio.com/services/product-launch-video) |
| Script | 130-170 words per 60 s; Represent writes several variants to test hooks | 2-3 days (What a Story, https://www.whatastory.agency/blog/saas-explainer-video-process); week 1 (Clearly, https://clearly.design/projects/product-launch-videos) | Script approved before any drawing | all four |
| Storyboard / style frames | One frame per scene with its VO line; several style options shown | storyboard 1-2 d; visual styles 2-3 d | Approved before animation | What a Story; Clearly (week 2, includes VO recording to lock timing) |
| Designboard (final UI/illustration frames) | Match product design system; simplify UI where it helps | 5-7 days | Reviewed before animation | What a Story |
| Voice-over | 2-3 samples, pick one; AI or human | 1-2 days | Pick | What a Story; Motion Graphix |
| Animation | Real UI captured and rebuilt so it can move, or a recording cleaned and edited | 7-10 days | Draft review | What a Story; Motion Graphix |
| Music, SFX, mix, grade | Audio and finishing | 1-2 days (What a Story); week 4 (Clearly) | Final | - |
| Review | One consolidated round (Motion Graphix); up to 2 rounds after post plus 30 days minor fixes (Clearly); "unlimited" (What a Story); time-stamped video comments (Represent) | - | - | as listed |
| Delivery | See 2.3 | - | - | - |

Total: 2-6 weeks overall (Motion Graphix); Represent 3-4 weeks and "final video about two weeks before launch day"; What a Story 4-5 weeks for 60 s; Clearly 4 weeks as two 2-week sprints. My own sum of What a Story's stage ranges is about 19-29 working days [est.]. A fixed-process studio can hit 10-15 working days; agencies 4-8 weeks (Motion Graphix). Product demo/feature video: 1-2 weeks.

Sources are vendor marketing; none discloses team size. Roles are generally not named; the functional roles implied are producer/strategist, scriptwriter, designer, animator, (3D artist), voice talent, sound designer. Represent says it covers script, shoot and cut in-house and advises the client to appoint one feedback owner.

Prices quoted by Motion Graphix (2026, USD, a studio self-report): homepage explainer $1,450-5,000 (specialist) or $5,000-15,000 (agency); product demo/feature video $500-2,500; ad cutdown $150-500.

### 2.2 Case-study pipeline (an actual UI animation)

Codrops "Habit Hustle" (https://tympanus.net/codrops/2024/09/25/habit-hustle-the-creative-process-behind-a-ui-animation/): Figma layout, AEUX into AE, rough timing in AE first, 3D reference plane in Blender for scroll timing, Workbench test renders into AE to sync easing (Flow), final Cycles render (hours with glass), seamless loop built in a parent comp, final cleanup in AE. No durations given.

Contra, Qualifyze suite (2025-06, https://contra.com/p/bY7clAN2-ui-to-after-effects-motion-graphics-for-product-launch): scripts co-developed with the client marketing team; all animation built from the client's full Figma designs via Overlord; every screen animated; modular rigs with JavaScript expressions; Essential Graphics templates for repeated headers/menus; graphs rigged so a single percentage value drives the animation. Deliverables: teaser, flagship launch video, website product loops, two internal videos.

### 2.3 Delivery formats (what the sources say)

| Item | Detail | Source |
|---|---|---|
| Master | 16:9, 1080p and 4K | Clearly; Motion Graphix |
| Cutdowns | 9:16 and 1:1; ad cutdowns 6-30 s; "three ad cutdowns" at Represent | Motion Graphix; Represent |
| Containers | MP4, MOV, WebM | Clearly |
| Extras | Captions/SRT, thumbnails, GIFs, source files for later edits, localised versions | Clearly; Motion Graphix; What a Story |
| Length | Founder-led 60-120 s; motion graphics 45-90 s; commercials 30-60 s plus cutdowns | Represent |

Not found: frame-rate conventions, safe-zone rules, loudness targets from agency pages. (The owner's own launch report used 30 fps and -14.5 LUFS, see section 5.)

---

## 3. UI-to-motion workflows

### 3.1 Four routes

| Route | How | Good for | Risks |
|---|---|---|---|
| A. Rebuild as vector layers | Figma, then AEUX/Overlord to AE shape + text layers, animate each layer | Hero UI beats: staggered entrances, button presses, chart builds | Layer hygiene; fonts; 1x vs target resolution |
| B. Flat screenshots / screen recordings | High-res captures as images or video in comp, zoom/pan with a cursor overlay | Fast demos; real product proof | Softness on zoom; cursor often added in post (Screen Studio does auto-zoom, smoothed cursor, motion blur) |
| C. 3D tilt / exploded layers | UI planes placed in AE 3D or C4D/Blender, camera moves, layers separated in Z | "Hero shot" and depth | Collapse transformations needed for sharpness inside precomps |
| D. Device mockup tools | Rotato/Spline mapping a recording onto a device | Social posts, App Store style | Limited control of the UI itself |

### 3.2 Keeping UI crisp, as practitioners describe it

- Set the AE comp to the intended output, then scale imported art to comp width. Overlord's docs say a vector can be scaled infinitely in a comp, but above 100% comp zoom AE is raster and pixelates, so enlarge the comp and let the plugin scale (https://battleaxe.co/help/pixelated-art-from-figma). Example from that page: iPhone frame 390x844 times 3 is 1170x2532.
- Export raster at a multiplier covering the maximum camera zoom: a tool page gives the rule "export at 1170 px wide so a 150% push-in stays sharp in a 1920 px comp" (https://trydemotion.com/tools/figma-to-after-effects-scale-calculator; vendor tool page, not an independent study).
- Use "Continuously Rasterize"/"Collapse Transformations" on vector layers and on precomps, and make precomp layers 3D if the precomp is rotated (Valeri Visuals Skillshare lesson, https://www.skillshare.com/en/classes/the-perfect-shine-effect-in-adobe-after-effects/1834973065). Crop the precomp to the screen bounds.
- Parent all UI layers to the background layer to scale a whole screen at once (same lesson).
- AEUX hygiene (Codrops): name layers; group or hide unused elements; flatten complex vectors but keep rects/circles as shapes; recreate page backgrounds; fix type that lands 5-10 px high; prefix a layer name with an asterisk to rasterize static type.
- Rebuilding a bare screenshot as vectors: hand rebuild 1-3 h per screen, auto-trace gives messy paths (a vendor tutorial, https://olafmotion.com/tutorials/screenshot-to-vector-figma-after-effects/). After Effects 26.0 can import SVG and paste SVG as shape layers per the same page; SVG text is not editable [vendor page].
- 4K comp for 1080p delivery is common in tutorials (one SaaS tutorial sets a 4K comp: https://www.youtube.com/watch?v=Jccbzpicst8). Pixel snapping: no source found beyond Olafmotion's "snaps edges to pixel boundaries" for its converter. [gap]

### 3.3 Implication for a code engine

Rendering UI as DOM/SVG at the target resolution (or at a 2x supersample) avoids the whole "sharpness at 100% zoom" problem that exists in AE. The engine should treat UI as resolution-independent vectors/DOM plus pre-exported 2x/3x assets, with a rule such as: raster asset width >= max-camera-scale x output width [est., follows from the sources above].

---

## 4. What a code-based engine must replicate

Difficulty scale: Easy / Moderate / Hard / Very hard. All entries are the author's assessment [est.] unless a source is cited. Remotion = React/CSS/Canvas/WebGL on headless Chrome; MC = Motion Canvas (or Revideo); GL = raw WebGL/Skia.

Remotion facts used below: every frame must be a pure function of `useCurrentFrame()`; CSS animations/transitions/timers break because frames render independently (https://www.remotion.dev/docs/troubleshooting/css-animations). GPU content: WebGL, 2D canvas, box/text shadow, gradients, blur filter (https://www.remotion.dev/docs/gpu). Three.js needs `--gl=angle` (https://www.remotion.dev/docs/three, https://www.remotion.dev/docs/gl-options). Integrations exist for GSAP, Lottie, Rive, Skia, Three (https://www.remotion.dev/docs/third-party). Motion blur: `HtmlInCanvasMotionBlur` samples subframes (`samples`, `shutterAngle`), supported in server rendering, preview needs Chrome HTML-in-canvas; older methods not recommended (https://www.remotion.dev/docs/motion-blur).

| Capability (as AE offers) | Remotion | Motion Canvas | Raw WebGL/Skia |
|---|---|---|---|
| Springs / easing / keyframes | Easy (`spring()`, `interpolate()`) | Easy (tweens, generators) | Easy (own math) |
| Expression-style linking, rigs | Moderate: React props/derived values replace expressions; no graph editor | Moderate: signals | Moderate: own system |
| Per-layer motion blur | Moderate-Hard: now built in via subframe sampling, but cost multiplies by sample count and applies per wrapped element; accuracy vs AE unknown | Hard: own sampling | Moderate: accumulate subframes, or velocity buffer per-pass |
| Masks / track mattes / blend modes | Moderate: CSS `mask`, `clip-path`, `mix-blend-mode` work in the full-browser render; the client-side renderer supports only a subset and not `backdrop-filter` (https://www.remotion.dev/docs/client-side-rendering/limitations) | Moderate | Moderate: shader compositing, but a custom layer pipeline |
| 3D camera + DoF | Hard: `@remotion/three` gives camera; DoF needs postprocessing; mixing DOM and 3D in perspective requires CSS 3D (supported) but no true DoF for DOM | Very hard (2D-centric package) | Moderate-Hard: render planes, blur by depth |
| Text on path, text animators (per-char/word) | Moderate: SVG `textPath` plus manual per-character split | Moderate | Hard: shaping and glyph layout |
| Shape morphing | Moderate: path interpolation libs; `@remotion/paths` exists [est., not verified] | Easy-Moderate (path tweening built-in [est.]) | Moderate |
| Glow / bloom / grain / vignette | Moderate: CSS blur/drop-shadow or SVG filters; quality below Deep Glow; grain by canvas noise | Hard | Easy-Moderate: bloom and noise passes are standard |
| Colour grade / LUT | Moderate: SVG filter or canvas; accurate LUT requires WebGL | Hard | Easy |
| Particles / procedural | Moderate: canvas/Three, deterministic seeds | Moderate | Moderate |
| UI crispness / fonts | Easy: DOM text and SVG at output resolution | Easy-Moderate | Hard (text) |
| Lottie / Rive embed | Easy: official packages | Hard | Moderate |
| Video/audio layers, speed ramps | Moderate: `@remotion/media`; performance tips note old video tags are slow (https://www.remotion.dev/docs/performance) | Hard: audio out of scope in MC; Revideo adds it | Hard |
| Determinism and farm rendering | Moderate: GPU `angle` has memory leaks; split big renders (https://www.remotion.dev/docs/gl-options) | Revideo: parallel workers | Moderate |
| Declarative scene spec to engine | Easy-Moderate: JSON-driven React components; this is the natural fit | Moderate | Moderate: own interpreter |

---

## 5. Prior work by the owner (read-only)

Files read: `C:\Users\<you>\Desktop\vid_editor_claude\docs\blueprint\01-style-study.md`, `...\docs\style\catalogue\README.md`, `...\docs\launch\launch-video.md`.

| Reusable item | Where | Use here |
|---|---|---|
| Method for measuring editorial pacing: FFmpeg scene-change scores, hard cuts/min, median gap, share of gaps over 2 s and 5 s; script `docs/blueprint/evidence/cutrate.py` named in the study | `docs/blueprint/01-style-study.md` sections 1.1-1.2 | Re-use the same metrics to QA our output against reference launch videos. The five measured references are YouTube creators (Chumps Lab, Fireship, bog, colsto), not SaaS launches, so targets need re-measuring on launch videos |
| Principles: accumulate rather than replace, tie every addition to a spoken word, one accent colour per idea, consistent verb per element type | same file, section 1.4 | Directly transferable to launch-video scene grammar; word-level timestamps are a requirement |
| Pacing profiles (dense vs standard) rather than one rule | same file, 1.2/1.6 | Add launch-specific profiles (hero loop vs feature explainer) |
| Taxonomy: 10 families, 39 presets, 52 traits; includes `pro-saas-launch`, `pro-product-demo`, `short-micro-tutorial` (9:16, 1.8x-2.8x UI spotlight zooms, CursorGlide) as estimated profiles | `docs/style/catalogue/README.md` (and `docs/style/drafts/presets/*.json`) | Start from the `pro-*` presets for traits; they are marked estimated, not measured |
| Production report of a rendered Remotion-based launch video: 1920x1080 at 30 fps, 86.8 s master, 9:16 cut 1080x1920 at 42 s, loudness -14.5 LUFS, poster stills; h264_nvenc (GL angle, concurrency 1) 519 s vs CPU h264_mf (concurrency 6) 187 s, so CPU was 2.78x faster when a local LLM occupied VRAM; GPU/CPU PSNR 49.2 dB average | `docs/launch/launch-video.md` section 1 | Real render-time and parity data for planning render farms; supports the Remotion `angle` caveats above |
| Offline pipeline: Kokoro TTS voice-over, Parakeet ASR for word timestamps, deterministic synthesised music bed (112 BPM, normalised -3 dBFS peak) | same file, section 3 | Reusable zero-cost audio and caption-timing chain |
| Pitfall: TTS read "Qwen" as "QN"; fixed by phonetic spelling in TTS input while captions kept the real spelling | same file, section 3 | Need a pronunciation-override field separate from display text |

Not reused: the owner's material is about screen-recording tutorial editing, not agency-grade motion design; it says nothing on 3D, glow or colour work.

---

## 6. Gaps and doubts

- No source on how common each tool is specifically at SaaS-launch studios; only general motion-design surveys.
- Process pages are agency marketing; team sizes and real revision counts are unknown.
- Search budget ran out mid-task: not verified are Cavalry scripting/CLI, Blender `bpy` docs, Apple Motion price, Remotion's shapes/paths/noise packages, Ease and Wizz, Element 3D price, Overlord price, current US After Effects price.
- YouTube breakdown transcripts were not available (no auto-subs for the two videos tried: zCX8fKqE9GQ, Nyn2qJR9ujw), so practitioner detail comes from the Codrops, Contra, Overlord, Skillshare and Olafmotion pages instead.
- Remotion difficulty ratings in section 4 are my assessment, not benchmarked.
