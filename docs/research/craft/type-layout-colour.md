# Typography, layout, colour and platform rules for the motion engine

Read date for every URL below: **2026-12-10**. Tags: **[S]** sourced from a page I read; **[S2]** secondary source (blog, vendor, search-result summary, not the platform's own page); **[D]** derived (method given); **[H]** heuristic / engine default with no authoritative source. Machine-readable values: `layout-presets.json`.

## 1. Kinetic typography

### Techniques (engine vocabulary)
All of these are **[H]**: I found no authoritative source that prescribes timings, so they are engine vocabulary, not standards. Values are for the tuning pass.
- Word-by-word: one word per beat, synced to narration; reveal each word 0 to 0.5 s before it is spoken (the sibling project's compiler uses a 0.5 s lead; see `C:\Users\Parth\Desktop\vid_editor_claude\docs\style\design.md`, `leadSec`).
- Mask reveal: text slides up from a clip rectangle that equals the line box.
- Letter stagger: per-character offset, keep total stagger under about 0.4 s per line.
- Scale punch: overshoot then settle (for example 0.9 to 1.06 to 1.0).
- Tracking animation: animate `letter-spacing` from a wide value to the resting value.
- Variable-font animation: animate `wght` (and `wdth` where present). Axis ranges of each font were **not verified** here; read them from the font file before animating.
- One rule from the guides I scanned **[S2]**: if the type is not legible when frozen, motion will not fix it; with voice-over, use motion text to summarise rather than repeat. Source: search summary of cursa.app and open-design.ai guides (open-design.ai page timed out).

### Size as % of frame height
No authoritative source. Vendor blogs **[S2]** (https://blitzcutai.com/blog/best-caption-size-tiktok-2026 and search summaries) say: minimum readable caption about 2.5 to 2.9% of height at 1080x1920 (48 to 55 px) and a practical range of 7 to 10% for 9:16 headlines. I did not verify on a device.

| Ratio | Canvas | Headline % of height | Headline px | Min legible px | Status |
|---|---|---|---|---|---|
| 9:16 | 1080x1920 | 7 to 10 (default 7.5) | 134 to 192 (144) | 48 (2.5%) | [S2] range |
| 16:9 | 1920x1080 | 8 to 12 | 86 to 130 (96) | 32 (3%) | [H] |
| 1:1 | 1080x1080 | 8 to 12 | 86 to 130 (104) | 36 | [H] |
| 4:5 | 1080x1350 | 8 to 12 | 108 to 162 (120) | 40 | [H] |

Full five-step scales (caption, body, subhead, headline, display) are in the JSON. **[H]**, anchored on the 48 px floor.

### Line length, words per card, case, weight
- Line length in 9:16: 35 to 42 characters **[S2]**. At 144 px with an average glyph of about 0.55 em (**assumption**), the 972 px title-safe width fits about 12 characters, so headline lines are 1 to 3 words **[D]**.
- Max words per card: **not found**. Engine default **[H]**: 3 to 7 words for a headline card; hold at least about 0.3 s per word read (tune against pacing).
- Case and weight: **not found** in a source. Heuristic: headlines in sentence or title case at weight 600 to 800; all caps only for short labels with added tracking (+0.04 to +0.1 em); body weight 400 to 500; avoid weights under 400 on video because compression thins strokes.

### Fonts: commonly seen versus OFL alternatives
"Commonly seen in launch videos" was **not verified by a source**. From general knowledge, many launch videos use SF Pro (Apple licence, not OFL), Inter-like grotesques, and commercial faces such as Sohne or Graphik, which you must not bundle. Treat that as unverified.

OFL 1.1 licence confirmed from each project's licence file (copyright line shown). Summary of OFL, from https://openfontlicense.org/ (redirect target): free to use, modify and redistribute, may not be sold on its own.

| Font | Licence | Evidence (read 2026-12-10) | Feel |
|---|---|---|---|
| Inter | OFL 1.1, "The Inter Project Authors" 2016 | https://raw.githubusercontent.com/rsms/inter/master/LICENSE.txt | neutral UI grotesque |
| Geist | OFL 1.1, "The Geist Project Authors" 2026 | https://raw.githubusercontent.com/vercel/geist-font/main/OFL.txt | Vercel-style sharp sans |
| Manrope | OFL 1.1, 2018 | https://raw.githubusercontent.com/google/fonts/main/ofl/manrope/OFL.txt | geometric, friendly |
| Space Grotesk | OFL 1.1, 2020 | https://raw.githubusercontent.com/floriankarsten/space-grotesk/master/OFL.txt | quirky technical |
| IBM Plex | OFL 1.1, Reserved Font Name "Plex" | https://raw.githubusercontent.com/IBM/plex/master/LICENSE.txt | engineered, editorial |
| Instrument Serif | OFL 1.1, 2022 | https://raw.githubusercontent.com/google/fonts/main/ofl/instrumentserif/OFL.txt | condensed display serif accent |
| JetBrains Mono | OFL 1.1, 2020 | https://raw.githubusercontent.com/JetBrains/JetBrainsMono/master/OFL.txt | code and data labels |

Notes: the Google Fonts licence pages are script-rendered and returned no licence text to my fetcher, so the upstream files above are the evidence. Reserved Font Name clauses (IBM Plex) mean a modified copy must be renamed. Also check `C:\Users\Parth\Desktop\vid_editor_claude\docs\legal\licensing.md` (fonts section), which I did not open.

## 2. Layout

### Title and action safe areas
- EBU R 95 (https://tech.ebu.ch/docs/r/r095.pdf, text extracted from the PDF): **action safe 3.5%, graphics (title) safe 5%** margin on each side, for 16:9 full-screen. **[S]**
- SMPTE equivalent, via the Netflix summary in a search result (https://partnerhelp.netflixstudios.com/hc/en-us/articles/4406208331923): title safe 90%, action safe 93% of the frame. **[S2]** The two agree (7% / 2 = 3.5%; 10% / 2 = 5%).
- At 1920x1080 **[D]**: action margins 67 px sides, 38 px top/bottom (inner rect 67,38,1786,1004); title margins 96 px / 54 px (rect 96,54,1728,972).
- For 9:16, 1:1 and 4:5 the same percentages are applied to each canvas **[D]** (R 95 does not define them). See JSON for pixel rects.

### Grids **[D/H]**
Margin = title-safe 5%; gutter 24 px.
- 16:9: 12 columns, margin 96, column 122.
- 9:16: 4 columns, margin 54, column 225.
- 1:1 and 4:5: 6 columns, margin 54, column 142.
Column counts are a heuristic; the margins and column widths follow from them.

### Social UI overlay zones (at 1080x1920 unless stated)
No platform publishes official pixels except where noted; all figures below are **[S2]** and disagree across sources.
- **TikTok** (measured by https://www.manypixels.co/blog/social-media-design/tiktok-ad-specs from TikTok's In-Feed template): top 240, bottom 660, left/right 120, right button column 180 wide over the lower 1080 px. Worst case with anchor card plus 4-line caption: bottom 1014, column 240 wide from 360 px down. Other tools give 538/653 bottom (https://admanage.ai/tiktok-safe-zone, search summary).
- **Instagram Reels** (https://www.hopperhq.com/blog/instagram-reel-size/, attributed to Meta ad guidance, Meta page body unreadable): top 14% (about 270), bottom 35% (about 670; 40% with disclaimer), sides 6% (about 65), action rail about 230 px on the right. Organic-Reels blogs give 250 top / 340 bottom (https://www.lilachbullock.com/instagram-reels-safe-zone/, search summary).
- **YouTube Shorts, LinkedIn, X:** overlay pixel margins **not found**. Shorts: vertical, up to 3 minutes, 1080p max (https://support.google.com/youtube/answer/10059070 **[S]**).
- **1080x1350 (4:5 feed):** overlay margins **not found**. Profile grid crops to 3:4 (1080x1440), so 4:5 is not cropped in feed (hopperhq **[S2]**).
- **Cross-platform vertical default [D]:** per-edge max of TikTok standard and Meta values: top 270, bottom 672, sides 120, plus a 180 px right rail over the lower 1080 px; use bottom 1014 when an anchor or long caption may appear.

### Device mockups and UI screenshots
No source found for placement conventions. Engine defaults **[H]**:
- Device frame height 60 to 85% of the safe-title height; centre or a rule-of-thirds offset; bleed off-frame at most one edge.
- Render UI captures so that on-screen UI body text is at least about 2.5% of canvas height (27 px at 1080 tall) **[D]**: scale factor = 27 / native font px. Where that would crop too much, zoom to a region (crop-in) instead of shrinking.
- Keep UI captures in sRGB/Rec.709 with no extra tone-mapping; add a 1 to 2 px outline or a shadow to separate light UIs from light backgrounds.

## 3. Colour

### Contrast (WCAG 2.2; https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html **[S]**)
- Normal text 4.5:1; large text 3:1. Large = at least 18 pt or 14 pt bold; at 1 pt = 1.333 px, about 24 px or 18.7 px bold.
- Exceptions: logotypes, pure decoration, incidental text in pictures, inactive UI.
- UI components and graphical objects 3:1 (https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html **[S]**).
- Application to video **[D]**: WCAG is for static content. Over video, sample the luminance behind the text box across the clip (use the worst frame) and compute the ratio with the WCAG relative-luminance formula (formula not re-fetched this session). If it fails, add a scrim (a black or brand-dark layer at 40 to 70% opacity **[H]**), a blurred backdrop plate, or move the text.
- Engine targets **[D/H]**: captions and body 4.5:1; headlines (all well above 24 px) have a legal floor of 3:1; aim for 4.5:1 to leave room for compression and phone dimming.

### Dark versus light, brand colour, gradients **[H]**
No source read. Engine defaults: dark treatment = near-black canvas (not pure #000) with white text and one accent; light treatment = off-white canvas with near-black text. 60-30-10: 60% neutral background, 30% secondary surface, 10% accent (a design convention, not a standard). SaaS glows: radial or conic gradients in two adjacent hues, blur 120 to 300 px, opacity 15 to 40%, grain 1 to 3% to prevent banding. Tune visually.

### Delivery
- Rec.709: YouTube's SDR settings call for BT.709 primaries, transfer and matrix (H.273 value 1) and say to avoid the RGB matrix (https://support.google.com/youtube/answer/1722171 **[S]**). sRGB shares Rec.709 primaries (general knowledge, no page fetched this session). Tag the output file.
- Banding: no authoritative source. Practice **[H]**: render and composite in 10-bit or float, apply 1 LSB dither/grain right before the 8-bit H.264 conversion; avoid long, low-contrast dark gradients; do not rely on 8-bit H.264 alone to keep gradients smooth.

## 4. Platform specs

| Platform | Key values | Source and status |
|---|---|---|
| YouTube | MP4, H.264 High, 4:2:0, closed GOP (half the frame rate), 2 B-frames, CABAC, moov first. SDR 1080p: 8 Mbps at 24 to 30 fps, 12 Mbps at 48 to 60; 1440p 16/24; 4K 35 to 45 / 53 to 68; 720p 5/7.5. Audio AAC-LC 48 kHz, stereo 384 kbps. BT.709 | https://support.google.com/youtube/answer/1722171 [S] |
| YouTube Shorts | vertical, up to 3 min, uploads max 1080p | https://support.google.com/youtube/answer/10059070 [S] |
| X | MP4/MOV, 1 GB max (under 30 MB recommended), H.264 4:2:0, up to 60 fps, vertical 720x1280 to 1080x1920, up to 2 min 20 s (15 s or less recommended); bitrate not found | search summary of https://business.x.com/en/help/campaign-setup/creative-ad-specifications; page returned 403; [S2], versions disagree |
| LinkedIn | MP4, H.264 or VP8, AAC, below 30 fps, 75 KB to 500 MB, 3 s to 30 min (15 to 30 s recommended), 16:9 up to 1920x1080, 1:1 up to 1920x1920, 4:5 up to 1080x1350, 9:16 up to 1080x1920; SRT captions; no bitrate | https://www.linkedin.com/help/linkedin/answer/85306 [S] |
| Product Hunt | gallery image 1270x760 recommended, at least 1 and 3 or more recommended; video added by link with no stated limits; logo 240x240, 2 MB | http://help.producthunt.com/en/articles/17834537-4-build-your-product-page [S] |
| Instagram | Reels 1080x1920, uploads to 4 GB, length limits vary by account (90 s to 3 min in app, up to 15 to 20 min upload); feed 4:5 or 1:1 | https://www.hopperhq.com/blog/instagram-reel-size/ [S2] |
| TikTok | MP4/MOV, 500 MB, min 540x960 / 960x540 / 640x640, in-feed at least 516 kbps, in-feed up to 10 min, TopView 5 to 60 s (9 to 15 recommended) | https://www.manypixels.co/blog/social-media-design/tiktok-ad-specs [S2] |
| App Store previews | 15 to 30 s, up to 3 per device size and language, max 500 MB, poster frame default 5 s; H.264 (.mov/.m4v/.mp4) at 10 to 12 Mbps, progressive, up to High Profile L4.0, max 30 fps; or ProRes 422 HQ (~220 Mbps); audio stereo AAC 256 kbps 44.1/48 kHz. iPhone 886x1920 (portrait) or 1920x886; 5.5"/4" 1080x1920; 4.7" 750x1334; iPad 13/11/10.5/12.9" 1200x1600; 9.7" 900x1200; Mac and Apple TV 1920x1080; Vision Pro 3840x2160. iOS may be portrait or landscape; others landscape only | https://developer.apple.com/help/app-store-connect/reference/app-preview-specifications/ [S] (last 207 characters unread) |
| Google Play | YouTube URL (public or unlisted, embeddable, not age-restricted, monetisation off); only the first 30 s autoplay; show real app use within 10 s; at least 80% representative; landscape or portrait with no bars; avoid pricing, ranking claims and CTAs in text | https://support.google.com/googleplay/android-developer/answer/9866151 [S] |

App Store audio rule: the page gives audio format only; it does not state mute or content rules in what I read (**not found**).

### Landing-page hero loops
- Muted autoplay is always allowed in Chrome; autoplay with sound needs interaction or engagement (https://developer.chrome.com/blog/autoplay **[S]**). Use `autoplay muted loop playsinline`; add a poster. iOS Low Power Mode may block autoplay (**community reports only [S2]**).
- Size target under 5 MB and a loop of 10 to 15 s **[S2]** (search summary of mux.com, wpzoom.com). Bitrate **[D]**: size_MB x 8 / seconds, so 5 MB over 10 s is 4.0 Mbps and over 15 s is 2.67 Mbps, with no audio track.
- Codec: MP4 H.264 is the universal fallback; WebM optional **[S2]**. web.dev's GIF-replacement page returned 404, so no codec bitrate guidance was read.
- Seamless loop **[H]**: the last frame must lead into the first; export N frames where frame N would equal frame 0; end every animated property on its start value; avoid cuts and audio.

## 5. Five rules for the engine
1. Clamp all text boxes to the title-safe rect (5%) and keep non-text action inside the action-safe rect (3.5%); derive px from the canvas.
2. For vertical output use the universal vertical zone: top 270, bottom 672 (1014 when captions/anchors may appear), sides 120, right rail 180 wide over the lower 1080 px.
3. Verify text contrast per frame against sampled luminance: 4.5:1 for body and captions, never below 3:1 for headlines; insert a scrim when failing.
4. Minimum text in 9:16 is 48 px (2.5% of height); headlines 7 to 10% of height; 35 to 42 chars per line.
5. Deliver per platform: H.264 MP4, BT.709 tagged, 10-bit internal with dither; App Store previews at the exact per-device resolution, 15 to 30 s, 30 fps max.

## 6. Gaps and doubts
- All social overlay pixel values are secondary and disagree. YouTube Shorts, LinkedIn and X overlay margins and 4:5 feed margins: not found.
- Headline % per ratio, words per card, case/weight and glow values are heuristics, not sourced.
- Kinetic timing values and variable-font axes not verified.
- Fonts "commonly seen in launch videos" not verified.
- X specs via search summary only; official page blocked (403). Meta and Netflix pages unreadable.
- EBU R 95 percentages were extracted from the PDF text stream (confirms 3.5% and 5%), but I did not read the full document.
- Not opened: vid_editor_claude `docs\legal\licensing.md`.
