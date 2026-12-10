# Craft: sound (music, SFX, voiceover, loudness, licensing)

Researcher: Claude, 2026-12-10. All "read" dates are 2026-12-10. Not legal advice.

Conventions in this file:
- **[S]** = sourced claim (URL given). **[P]** = PROPOSED DEFAULT: my engineering suggestion, not found in any source. It needs a listening test before it is treated as fact.
- "not found" = I searched and could not verify it. Many vendor pages blocked fetching (403/404/429 or JS-only), so some items rest on search-result summaries. These are marked *(search summary)* and should be re-read by hand before a licensing decision.

---

## 1. Music in launch videos

### 1.1 Genre and tempo

No systematic analysis of tempos in popular launch videos was found. The only evidence is library listings and vendor guides, which are marketing sources. Treat it as convention, not measurement.

| Fact | Source |
|---|---|
| Guide: corporate/brand 100-120 BPM; product demo 100-115 BPM [S] | https://artlist.io/blog/music-bpm/ (read 2026-12-10, via search summary) |
| Library listings for tech/corporate/product cluster at 100, 120, 125, 127, 128 BPM [S] | audiojungle.net/item/corporate-team-kit/59552110 and /tech-video-kit/61268364; tunepocket.com corporate pages (search summary, 2026-12-10) |
| One "new product launch" electro listing is 160 BPM (outlier) [S] | same search, 2026-12-10 |
| Lower end suits narration-heavy videos [S, vendor] | same Artlist guide |

Rules (program-facing):

| Rule | Value | Basis |
|---|---|---|
| Accepted BPM window, VO video | 95-115 | [P], narrowed from the sourced 100-115 demo range |
| Accepted BPM window, music-only launch | 100-128 | [S] convention above |
| Half-time/double-time | Treat a 140-160 BPM track as 70-80 or 140-160 and report both; pick by cut density | [P] |
| Time signature | 4/4 only | [S] Final Cut Pro recommends 4/4 for the most accurate beat grid: https://support.apple.com/guide/final-cut-pro/ver65b55a2b7/mac |
| Genres to tag | corporate-pop, electronic/tech-house-lite, cinematic-pulse, minimal/ambient-pulse, upbeat indie-electronic | [P] from the listing categories above |

### 1.2 Structure and edit mapping

Final Cut Pro marks "song parts" (large structural changes) and builds a beat grid. VideoProc highlights every 4 beats by default and has an offset control for markers that land early or late.
Sources (read 2026-12-10): https://support.apple.com/guide/final-cut-pro/ver65b55a2b7/mac ; https://www.videoproc.com/video-editing-software/guide-free-win/edit-to-the-beat.htm

Beat-cutting guidance from one third-party CapCut guide (single source, treat as a starting point): major scene changes on downbeats, smaller changes on beats 2 and 4, a new shot about every 4 beats with motion inside each shot, a short burst of cuts on every beat (4-8 beats) before a drop, a repeated transition every 8 beats as a motif, and at least 16 beats marked to establish the pattern.
Source: https://cursa.app/en/page/beat-based-editing-in-capcut-syncing-cuts-transitions-and-motion-to-music (read 2026-12-10, search summary).

Mapping table. Section names are standard; the cut rates are [P] except where noted.

| Section | Typical length (bars) [P] | Cut grid | Motion/SFX |
|---|---|---|---|
| Intro | 2-4 | 1 cut per 4 beats (1 bar) [S-ish] | slow reveal, ambient layer, one logo/title hit on bar 1 beat 1 |
| Build | 2-4 | 1 per 2 beats, last 1-2 bars 1 per beat [S for the 4-8 beat burst] | riser ends exactly on the drop downbeat |
| Drop / hero | 4-8 | 1 per 2 or 4 beats | impact + sub-drop on the drop downbeat; hero product reveal here |
| Breakdown | 2-4 | 1 per 4 beats | thinning of SFX, VO-friendly |
| Outro | 2-4 | 1 per 4 beats, final hit on a downbeat | stinger/logo, music ends on a bar line with a tail |

Rules:
- Every hard cut, title in, or SFX anchor is snapped to a beat grid position. Allowed grid levels: 1/4 bar (per beat), 1/2 bar (per 2 beats), 1 bar, 2 bars.
- Hero events (reveal, logo, CTA) go on downbeats (beat 1 of a bar). Secondary events go on beats 2 and 4. [S, single guide]
- Beat-timestamps are computed in seconds as `t = offset + n * 60 / BPM`. Frame-quantise to the video's fps afterwards, rounding to the nearest frame. [P]
- Track-end: cut the track at a bar boundary and add a tail (reverb or a crossfade). Do not hard-trim mid-bar. [P]
- "Create versions" (recuts of a track to a target length that keep builds and drops intact) is offered by the Epidemic Sound API. This is relevant to the beat-sync feature (see 5.1): https://www.epidemicsound.com/business/developers/ (read 2026-12-10).

### 1.3 Stingers
Practitioner definitions for stinger timing were not found. [P]: a stinger is a 0.5-2 s hit + tail placed on a downbeat at the start (brand sting) or end (logo) of the video. The tail should end on a bar line.

---

## 2. Sound design

### 2.1 SFX categories and placement

| Category | Use | Anchor (relative to the visual event) | Source |
|---|---|---|---|
| Whoosh/swish | movement, wipes, slides | Peak lined up with the cut/transition point [S]; start early so the peak lands on the first frame of the new shot [S] | https://pixflow.net/blog/cinematic-whoosh-sound-effects/ ; https://www.flexclip.com/learn/transition-sound-effects.html ; https://community.adobe.com/t5/premiere-pro-discussions/attaching-a-sound-effect-to-a-transition-with-or-without-plugins/m-p/12726192 (search summary, 2026-12-10) |
| Riser | tension into a reveal | Ends (stops dead) at the peak; the cut lands in the silence right after, which hits harder [S] | same search, 2026-12-10 |
| Impact/hit | landing a title or reveal | Short hit at the end of the whoosh gives a landing point [S] | same |
| Sub-drop | drop emphasis | [P] same frame as the impact, below ~80 Hz | not found |
| UI click/tap | UI element appears or is pressed | [P] on the frame the cursor/element state changes | not found |
| Typing | text appears per character | [P] one tick per character or per 2-3 characters, with random pitch variation | not found |
| Glitch, shimmer | glitch cuts, sparkle accents | [P] on the glitch frame / the sparkle peak | not found |

Whoosh/riser lengths (one source, search summary): 1.5-3 s for a cut, 4-6 s when building anticipation. A whoosh that outlasts its transition is the most common reason one feels wrong. A transition placed entirely after the cut feels late.

What was **not found**: precise millisecond/frame offsets from practitioners. The sourced rule is qualitative (peak on the cut, begin early). The program should therefore compute `sfx_start = event_time - time_to_peak(sfx)`, with the peak time measured by analysing the file's envelope. This is [P], and avoids needing a fixed offset.

### 2.2 Layering and levels
- Proposed defaults [P], to be tuned by listening: 1 primary SFX per event. Layer at most 3 (a transient, a body, a tail) on hero events only. No two whooshes overlapping within 1 beat.
- Level order, loudest first [P]: VO > hero impact > music > whoosh/UI > ambience. Levels relative to music were not found in any source. A starting point is SFX peaks at about -6 dB relative to the music peak, with hero hits equal to the music peak. This is unverified.
- Mixing in a "swiss-army-knife" fashion: leave 20-80 Hz free for music + sub-drop only on hero events [P].

---

## 3. Voiceover

| Item | Value | Source |
|---|---|---|
| Explainer baseline | about 150 wpm; dense content 130-145 | https://typecast.ai/learn/words-per-minute-voice-over-script-length/ (search summary, 2026-12-10) |
| Animated/promo VO | 150-160 wpm | https://speechify.com/blog/create-voice-over-animated-video/ (search summary) |
| High-energy ads | about 165-180 wpm (single vendor) | typecast.ai, as above |
| Words per 60 s at 150 wpm | about 150 words before pauses (about 2.5 words/s) | same |
| Ducking depth | Audacity default -12 dB; guidance range -12 to -20 dB reduction | https://manual.audacityteam.org/man/auto_duck.html ; https://www.soundonsound.com/techniques/duck-tales (search summary, 2026-12-10) |
| Ducking timing | attack about 10-20 ms; release about 200-700 ms (a long release avoids pumping) | Sound on Sound + other practitioner posts in that search |

Rules:
- Launch-video VO is used for explainer-led demos; music-only plus on-screen text suits short social cuts. That split is [P]; no study was found.
- Default for the tool: VO 140-155 wpm, music ducked -12 dB while VO is active, attack 15 ms, release 400 ms. [P], built from the sourced ranges.
- Cut density under VO: 1 cut per 4 beats (see 1.2) and a BPM <= 115. [P]
- Recording vs TTS: no comparative source was found. Own-voice recording means no licence issue. For TTS, check the licence of the engine and its voices separately. The owner's prior notes say Kokoro's phonemizer chain is GPL and recommend keeping TTS out of the paid app (see section 6).

---

## 4. Loudness and delivery

**Warning: no official TikTok, Instagram or X loudness spec was found.** YouTube's figure is widely cited but not in an official document I could read. Official-looking sources found: EBU R128 and ATSC A/85.

| Target | Integrated | True peak | Source |
|---|---|---|---|
| EBU R128 (broadcast, reference) | -23 LUFS, tolerance ±0.5 LU (±1 LU live) | -1 dBTP | ITU-R BS.2434 table: https://www.itu.int/dms_pub/itu-r/opb/rep/R-REP-BS.2434-2018-PDF-E.pdf ; EBU doc: https://tech.ebu.ch/docs/r/r128v4_0.pdf (search summary, 2026-12-10; tolerance wording varies between secondary sources) |
| ATSC A/85 (US broadcast, reference) | -24 LKFS ±2 | -2 dBTP | same BS.2434; current document is A/85:2026-07 at https://www.atsc.org/wp-content/uploads/2026/07/A85-2026-07.pdf (values not checked against the primary text) |
| YouTube | most sources say -14 LUFS (one says -13 to -15); YouTube does not turn quiet uploads up | -1 dBTP (secondary) | https://www.sweetwater.com/insync/how-to-master-audio-for-youtube/ ; https://productionadvice.co.uk/youtube-loudness/ ; https://www.meterplugs.com/blog/2019/09/18/youtube-changes-loudness-reference-to-14-lufs.html |
| Instagram, TikTok | unconfirmed. Secondary sources say -14 (some -16) | -1 dBTP (secondary) | https://www.forasoft.com/learn/audio-for-video/articles-audio/lufs-targets-per-platform-2026 ; https://opus.pro/blog/best-loudness-normalizers (one outlier says -10 to -12) |
| X, LinkedIn | not found | not found | no source found |

Delivery rules for the tool [P], built from the above:
- Master: -14 LUFS integrated, true peak <= -1 dBTP, for all social presets. This is the most common value in secondary sources. Mark the preset "unverified for IG/TikTok/X/LinkedIn" in docs.
- Broadcast preset: -23 LUFS / -1 dBTP (EBU) or -24 LKFS / -2 dBTP (ATSC).
- Measure with ITU-R BS.1770 (ffmpeg `loudnorm`/`ebur128` or an equivalent). Two-pass normalisation, not a clipper.
- Audio codec: AAC-LC, 48 kHz, stereo. Platforms re-encode uploads to AAC (secondary sources), so keep a high bitrate and headroom. The sample rate and bitrate figures in secondary guides (44.1/48 kHz, about 128 kbps) are not from a platform document. A specific bitrate recommendation is not found. [P] 192-320 kbps.
- Mono compatibility: check that the downmix stays within 3 LU of the stereo mix [P]. Keep VO, kick and sub centred.

---

## 5. Licensing for a platform that puts music/SFX into CUSTOMERS' videos

**The question for each source: can a SaaS embed or redistribute tracks so that end users publish them in their own commercial videos?**
Consumer licences are written for the person who downloads, not for a platform that re-delivers to others. Most free sources do not address this at all. A platform needs an explicit API/platform grant or a licence that clearly allows it.

### 5.1 Comparison table

| Source | Platform embedding / redistribution to end users | API / platform licence and cost | Content ID | Attribution |
|---|---|---|---|---|
| **Epidemic Sound** | **Yes, by design.** The API page says "Sublicensing for users is supported"; users need no account. | Free tier: $0, prototyping only, 25,000 credits (about 25 music + 250 SFX downloads), cannot publish. **Scale: custom, by download volume**: sublicensing for end users who are individuals/businesses under $25M annual revenue. **Enterprise: tailored contract.** No dollar figure found. | Safelisting system for YouTube, Instagram, TikTok, Facebook, Twitch; safelisting is a **paid add-on** on Scale, included on Enterprise | not required (not mentioned) |
| **Artlist** | Standard licence restricts standalone packaging/redistribution (search summary). Enterprise plan covers apps and platforms via the Artlist Music API | Enterprise: custom quote; plan aimed at apps, software and teams over 7 seats. **Music API only documented; SFX API not found.** | not found | not found |
| **Soundstripe** | Yes via API: the platform is responsible for its users; rights tied to a user "Project"; audio served from Soundstripe's CDN; keys server-side | Negotiated with partnerships team; 30-day trial key returns watermarked files. No price found. Consumer plan prices exist but are not API terms | Claims are cleared with a release code your product requests | not found |
| **Musicbed** | not found | not found | not found | not found |
| **PremiumBeat** (Shutterstock) | Not a platform licence. Apps/software allowed only up to 1,000 downloads in aggregate (English agreement; a Danish page says 50,000, conflict). Reselling or making available in a competing product/library is barred; sublicensing barred | Premium licence $199 (per track). No API found | not found | not found |
| **Uppbeat** | not found (fetch blocked, 429) | not found | not found | not found |
| **Envato Elements** | Not found for audio in SaaS. ThemeForest app terms bar redistributing a tool inside an end product, but that is for software items | not found | not found | not found |
| **Pixabay Music** | Terms (updated 2026-10-20) bar selling/distributing content on a **standalone basis**; combining into a new creative work is not standalone. Platform embedding not addressed. Content is from a Canva brand; the terms say the licence can change | No API/platform licence found | Some tracks are registered in Content ID (third-party blog); Pixabay says not all contributors flag their tracks | not required |
| **YouTube Audio Library** | Not for redistribution. Licence per track; CC-BY tracks need credit; standard-licence tracks reportedly restricted to YouTube (third party, not confirmed on Google's page) | none | Google says copyright-safe downloads will not be claimed via Content ID | CC tracks: credit in description |
| **Freesound** | CC0: yes. CC-BY: allowed with credit. CC-BY-NC: **no** for commercial. The uploader picks the licence per sound | Freesound API licence terms not found | not found | CC-BY: credit required; CC0: none |
| **Sonniss GDC bundles** | Free bundle: royalty-free, commercial, no credit needed. Third-party says SFX may be redistributed only when embedded in a project, not standalone; this is unconfirmed for the free bundles. GDC 2024 banned AI training use | none | not found | not required |
| **Mixkit** | Free licences for music and SFX; text could not be fetched. One search summary says the licence covers commercial video projects, no attribution. A second review contradicts this for SFX. Redistribution rules not found | none found | not found | not required (summary) |
| **Suno** | Consumer terms. Paid-plan downloads carry commercial rights; free-plan songs are non-commercial. Embedding in a third-party app: not addressed | No API/platform licence found | not found | not found |
| **Udio** | After the UMG settlement the product moved toward a closed "walled garden" and downloads were cut. Output rights unclear | none found | not found | not found |
| **Stable Audio** | Community licence under $1M annual revenue; Enterprise licence above it, which also covers API providers | Enterprise: not priced | not found | not found |
| **ElevenLabs Music** | Plan table: commercial use allowed except film/TV/radio/studio games. **Model resale and music libraries barred** on Free-Business. Embedding for third-party end users is not explicitly addressed | API access on Starter and up; Enterprise terms custom. Prices differ between sources, not verified | not mentioned | Free plan only (label as Eleven Music) |
| **Mubert** | Business-type tier lists "apps & games", API access | Custom plan/API for apps; tier prices conflict between cached pages | **Not licensed for Content ID** on any plan | not found |
| **Beatoven.ai** | not found (API output said to be commercially cleared; no terms) | no API price published | not found | not found |
| **Soundraw** | Needs an API licence once distributed through your app | API Pro $300/month, up to 1,000 songs/month, 6-month minimum (official API page via search summary) | not found | not found |

### 5.2 Key licence text (each under 15 words)

- Epidemic Sound API: "Sublicensing for users is supported" ([page](https://www.epidemicsound.com/business/developers/), read 2026-12-10).
- Epidemic Sound Scale: "Sub-licensing for your end-users" (https://developers.epidemicsound.com/, read 2026-12-10). The same page excludes advertising agencies producing client campaigns and users above $25M revenue.
- Epidemic Sound free tier: "Free is for prototyping" (same page).
- Pixabay: "You cannot sell or distribute the Content" in standalone form (https://pixabay.com/service/terms/, read 2026-12-10). Combining into a "new" creative work is not standalone.
- YouTube Audio Library: copyright-safe downloads "won't be claimed" through Content ID (https://support.google.com/youtube/answer/3376882).
- ElevenLabs Music Terms Exhibit A: model resale and music libraries are not permitted on self-serve plans (https://elevenlabs.io/eleven-music-model-specific-terms, read 2026-12-10).
- PremiumBeat: apps may not exceed "1000 individual downloads (in the aggregate)" (https://www.premiumbeat.com/music-agreement, search summary).
- Suno help: free-plan songs are "limited to non-commercial use" (https://help.suno.com/en/articles/2416769-do-i-own-the-songs-i-create-with-suno, search summary). Paid-plan downloads carry commercial rights (https://help.suno.com/en/articles/9601665).

### 5.3 AI music notes
- Suno: sources conflict on whether paid users "own" songs. Third-party posts say a September 2026 change limits commercial rights to downloaded songs (20/month Pro, 60/month Premier). That is unverified. Rights are per-account and per-download, so a platform cannot pass them on to its users on the strength of one subscription.
- Udio: product direction and terms unsettled (UMG settlement 2025-10-29 per https://tools.prnewswire.com/en-us/live/20813/release/20251029EN10848). Do not rely on it.
- AI music generally: Mubert says its tracks are not licensed for Content ID. Copyright registrability of AI output is for the user's own jurisdiction (Suno help says so).
- Only vendors that sell an explicit API/enterprise licence (Soundraw, Mubert, Stability Enterprise, ElevenLabs Enterprise) can be used for a SaaS, and only after getting the contract to name "in-app distribution to end users."

### 5.4 Reuse from the owner's prior notes (read-only)
Source: `C:\Users\Parth\Desktop\vid_editor_claude\docs\legal\licensing.md` (read 2026-12-10).
- Owner's app ships 206 sound effects in 9 packs, "All CC0 or our own generated CC0 foley"; "Nothing" needs to happen, credits are a courtesy.
- 31 reaction stickers are CC-BY-4.0 with per-item credits in `library/memes/CREDITS.md`; videos using them need credits in the description or end card. The same logic applies to any CC-BY audio.
- Brand logos (Simple Icons) are CC0 data but trademarks.
- Kokoro TTS (Apache-2.0) uses a GPL-3.0 phonemizer and a GPL espeak-ng DLL, so the owner recommends keeping TTS out of the paid app.
- Parakeet ASR is CC-BY-4.0 with an open training-data question; download on first run.
- These notes concern a desktop app. A SaaS that serves audio to customers has a different exposure (see 5.5).

### 5.5 Risks to design around
- **Redistribution risk:** a SaaS that bundles CC0 SFX and hosts them is safest. CC0 has no attribution or standalone restriction in the owner's notes. CC-BY items force a credit string into every customer video (store a credit field per asset and emit it).
- **Per-asset licence check (Freesound, Mixkit, Sonniss):** the licence is per sound. The pipeline must store `license`, `source_url`, `date_checked` per file and block CC-BY-NC.
- **Content ID:** only Epidemic Sound (safelisting add-on) and Soundstripe (release codes) describe a mechanism. For everything else, Content ID claims on customer videos are an unquantified risk. For CC0 SFX no registration risk was found, but I cannot guarantee it. Pixabay explicitly notes some tracks are registered.
- **Terms change:** Pixabay and Suno terms changed during 2026. Pin the licence text with a date at ingest.

### 5.6 Ranked shortlist for day one

1. **Own CC0 SFX pack (owner's 206 files, plus Sonniss/Freesound CC0 only after a per-file check).** Zero cost, no sublicence needed, and the owner's notes already cover it. Keep a licence manifest. Do not use Sonniss free bundles until the redistribution clause for the specific year is read.
2. **Epidemic Sound API, Scale tier**: the only vendor with a clearly stated end-user sublicence, music + SFX in one catalog, Content ID safelisting (paid add-on), and a free prototyping tier. Price is "custom", so request a quote. Mind the $25M end-user revenue cap, the exclusion for agencies, and the fact that the free tier cannot publish.
3. **Soundstripe API**: explicit platform model and Content ID release codes; pricing negotiated; verify SFX scope and terms directly.
4. **Artlist Enterprise / Music API**: explicit platform route but custom pricing, and music only is documented; ask about SFX and Content ID.
5. **Soundraw API ($300/month, 1,000 songs/month, 6-month minimum)**: published price and a perpetual-use licence for generated tracks; get written confirmation that in-app delivery to end users is covered, and the Content ID position.
6. **Not on day one:** consumer libraries (Pixabay, Mixkit, YouTube Audio Library, Uppbeat, PremiumBeat, Envato, Musicbed) because the platform-redistribution right is not granted or not found; Suno and Udio (per-account consumer terms, unsettled); ElevenLabs (resale/libraries barred below Enterprise; revisit with an Enterprise quote); Mubert (no Content ID licence); Stable Audio and Beatoven (no verified platform terms).

---

## 6. Gaps and doubts

- No source-backed ms/frame offsets for SFX; use envelope-peak alignment (2.1).
- No official loudness spec for Instagram, TikTok, X or LinkedIn. "-14 LUFS / -1 dBTP" is a secondary-source convention.
- No empirical BPM study of launch videos; ranges come from library marketing.
- SFX-to-music level ratios not found. Treat 2.2 as a starting point.
- Not fetchable: Artlist license (403), Uppbeat (429), Mixkit license text, Soundstripe API page, Suno ToS. Entries for these rest on search summaries or "not found". Re-read by hand before any contract.
- Epidemic Sound Scale price, Artlist Enterprise price, Soundstripe API price: all "not found" (quote-only).
- The Pixabay ToS page I fetched says it was last updated 2026-10-20 and says nothing about platform embedding. Ask Pixabay (a Canva brand) in writing if it is considered.
- Exa fetching hit its rate limit; most reads used WebFetch/WebSearch.
