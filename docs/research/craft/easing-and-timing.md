# Easing and timing: exact values for a code-based motion engine

All sources were read on 2026-12-10. Companion data: `motion-presets.json` (144 presets, same values, machine-readable).

Tiers used throughout:
- **official**: design-system or standards-body page (m3.material.io, carbondesignsystem.com, developer.apple.com, W3C, Microsoft Fluent source, remotion.dev, motion.dev, react-spring.dev, Netflix, BBC).
- **reference**: secondary copy of an official value (mirror, third-party package). Say so before relying on it.
- **practitioner**: a motion designer's or UI researcher's guidance. Several of these come from lesser-known blogs and GitHub docs, not the big names (see Gaps). Treat as starting points, not law.
- **derived**: computed by me. The method is stated each time.

Source key (full URLs; every one read 2026-12-10):
- M3-T https://m3.material.io/styles/motion/easing-and-duration/tokens-specs
- M3-P https://m3.material.io/styles/motion/overview/specs
- CARB https://carbondesignsystem.com/elements/motion/overview/
- FL-C https://raw.githubusercontent.com/microsoft/fluentui/master/packages/tokens/src/global/curves.ts
- FL-D https://raw.githubusercontent.com/microsoft/fluentui/master/packages/tokens/src/global/durations.ts
- FL-P https://fluent2.microsoft.design/motion
- CSS https://www.w3.org/TR/css-easing-1/
- EZ-Y https://raw.githubusercontent.com/ai/easings.net/master/src/easings.yml (cubic-bezier values)
- EZ-F https://raw.githubusercontent.com/ai/easings.net/master/src/easings/easingsFunctions.ts (Penner formulas)
- APL Apple docs JSON, e.g. https://developer.apple.com/tutorials/data/documentation/swiftui/animation/smooth(duration:extrabounce:).json (same data as developer.apple.com/documentation/swiftui/animation/...)
- REM https://www.remotion.dev/docs/spring and https://raw.githubusercontent.com/remotion-dev/remotion/main/packages/core/src/spring/spring-utils.ts
- MOT https://motion.dev/docs/spring and https://motion.dev/docs/react-transitions
- RS https://www.react-spring.dev/docs/advanced/config
- NFX https://partnerhelp.netflixstudios.com/hc/en-us/articles/217350977-English-Timed-Text-Style-Guide
- NFX-T https://partnerhelp.netflixstudios.com/hc/en-us/articles/360051554394-Timed-Text-Style-Guide-Subtitle-Timing-Guidelines
- NFX-G https://partnerhelp.netflixstudios.com/hc/en-us/articles/215758617-Timed-Text-Style-Guide-General-Requirements
- BBC https://www.bbc.co.uk/rd/blog/2015-09-how-fast-should-subtitles-be
- NNG https://www.nngroup.com/articles/animation-duration/
- YT https://support.google.com/youtube/answer/1722171
- PVC https://www.provideocoalition.com/tip_create_cinematic_motion_blur_in_after_effects_and_in_life/
- SOM https://schoolofmotion.com/blog/text-animators-after-effects
- CRAFT https://craftingui.com/motion/primitives
- SHOW https://faviovazquez.github.io/showtime/docs/motion-craft.html
- SDF https://www.samedaysforever.com/logo-animation-basics-in-after-effects-how-to-animate-a-wordmark-in-6-steps/
- SHOOT https://www.shootfirst.art/motion-graphics
- PX https://github.com/nolangz/pixel2motion/blob/main/references/twelve-principles-for-logos.md
- IART https://github.com/iart-ai/motion-design-skills/blob/main/skills/logo-animation/references/logo-patterns.md
- IBM https://www.ibm.com/design/language/animation/classic-principles
- Local code (read-only): `C:\Users\<you>\Desktop\vid_editor_claude\engine\src\seq\keyframes.ts`, `...\engine\src\element\presets.ts`

---

## 1. Easing, exact values

### 1.1 CSS named easings (CSS) , official
| keyword | cubic-bezier |
|---|---|
| ease | 0.25, 0.1, 0.25, 1 |
| ease-in | 0.42, 0, 1, 1 |
| ease-out | 0, 0, 0.58, 1 |
| ease-in-out | 0.42, 0, 0.58, 1 |
| linear | identity (no bezier in spec; [0,0,1,1] is my equivalent, derived) |
| step-start / step-end | steps(1,start) / steps(1,end) |

### 1.2 Material Design 3 legacy easing + duration tokens (M3-T), official
M3 now says the easing/duration system is "no longer maintained" in favour of springs, but it is still the best-documented set of curves.

| token | CSS cubic-bezier |
|---|---|
| easing.standard | 0.2, 0, 0, 1 |
| easing.standard.decelerate | 0, 0, 0, 1 |
| easing.standard.accelerate | 0.3, 0, 1, 1 |
| easing.emphasized.decelerate | 0.05, 0.7, 0.1, 1 |
| easing.emphasized.accelerate | 0.3, 0, 0.8, 0.15 |
| easing.emphasized | no CSS form; Android path `M0,0 C0.05,0, 0.133333,0.06, 0.166666,0.4 C0.208333,0.82, 0.25,1, 1,1` (two cubic segments). M3 says use standard as the CSS fallback. |

Durations: short1-4 = 50/100/150/200 ms; medium1-4 = 250/300/350/400; long1-4 = 450/500/550/600; extra-long1-4 = 700/800/900/1000.
M3's own pairings: selection controls 200 ms + standard; FAB to sheet 400 ms + emphasized; card to full screen 500 ms + emphasized; ambient carousel 1000 ms + emphasized. Extra-long is "for ambient transitions that don't involve user input".

### 1.3 Material 3 Expressive: springs converted to web curves (M3-P), official
This is the most useful official table for an engine because it gives both curve and duration.

| spring | cubic-bezier | duration |
|---|---|---|
| expressive fast spatial | 0.42, 1.67, 0.21, 0.90 | 350 ms |
| expressive default spatial | 0.38, 1.21, 0.22, 1.00 | 500 ms |
| expressive slow spatial | 0.39, 1.29, 0.35, 0.98 | 650 ms |
| expressive fast effects | 0.31, 0.94, 0.34, 1.00 | 150 ms |
| expressive default effects | 0.34, 0.80, 0.34, 1.00 | 200 ms |
| expressive slow effects | 0.34, 0.88, 0.34, 1.00 | 300 ms |
| standard fast / default / slow spatial | 0.27, 1.06, 0.18, 1.00 | 350 / 500 / 750 ms |
| standard fast / default / slow effects | same as expressive effects | 150 / 200 / 300 ms |

Rule hidden in the table: spatial properties (position, scale, rotation) may overshoot; effects (opacity, colour) never do (y max = 1.0 or below).
Peak overshoot of these beziers, derived by sampling the curve: fast spatial 9.2%, default 1.4%, slow 1.9%, standard 0.06%.
Secondary (reference tier) spring numbers from a third-party Flutter package: spatial default stiffness 380 / damping ratio 0.8, fast 800 / 0.6, slow 200 / 0.8; effects default 1600 / 1.0, fast 3800 / 1.0, slow 800 / 1.0. Another package lists default spatial damping 0.73, so treat these as unverified. Source: https://pub.dev/documentation/m3e_slider/0.0.2/common_m3e_common/M3EMotion-class.html (read 2026-12-10, search snippet only).

### 1.4 IBM Carbon (CARB), official
| curve | productive | expressive |
|---|---|---|
| standard | 0.2, 0, 0.38, 0.9 | 0.4, 0.14, 0.3, 1 |
| entrance | 0, 0, 0.38, 0.9 | 0, 0, 0.3, 1 |
| exit | 0.2, 0, 1, 0.9 | 0.4, 0.14, 1, 1 |

Durations: fast-01 70 ms (buttons, toggles), fast-02 110 (fades), moderate-01 150 (small expansions), moderate-02 240 (expansions, toasts), slow-01 400 (large expansions), slow-02 700 (background dimming).
Productive = efficient, in-task motion; expressive = significant or brand moments (Carbon's naming; I did not see a longer rationale). IBM's principles page (IBM) also says to avoid long exponential eases at the end of a move and avoid bounce/stretch curves in product UI. That is a product-UI stance, not a launch-video one.

### 1.5 Microsoft Fluent 2 (FL-C, FL-D, FL-P), official
Fluent's motion page gives no numbers, only principles (larger elements get more time; stagger with short offsets; shrink offsets gradually; top-level navigation uses a quick fade, not movement). The numbers live in the Fluent UI token source:

| token | cubic-bezier |
|---|---|
| curveAccelerateMin / Mid / Max | 0.8,0,0.78,1 / 1,0,1,1 / 0.9,0.1,1,0.2 |
| curveDecelerateMin / Mid / Max | 0.33,0,0.1,1 / 0,0,0,1 / 0.1,0.9,0.2,1 |
| curveEasyEase | 0.33, 0, 0.67, 1 |
| curveEasyEaseMax | 0.8, 0, 0.2, 1 |
| curveLinear | 0, 0, 1, 1 |

Durations: ultraFast 50, faster 100, fast 150, normal 200, gentle 250, slow 300, slower 400, ultraSlow 500 ms.

### 1.6 Apple (APL), official unless marked
| API | defaults | notes |
|---|---|---|
| `.smooth` / `smooth(duration:extraBounce:)` | duration 0.5, extraBounce 0, base bounce 0 | no bounce |
| `.snappy` | duration 0.5, extraBounce 0, base bounce 0.15 | small bounce |
| `.bouncy` | duration 0.5, extraBounce 0, base bounce 0.3 | higher bounce |
| `spring(duration:bounce:blendDuration:)` | 0.5, 0.0, 0 | bounce range -1 to 1; 0 = critically damped |
| `spring(response:dampingFraction:blendDuration:)` | response 0.5, dampingFraction 0.825, blend 0 | the classic SwiftUI spring |
| `Animation.default` | spring response 0.55, dampingFraction 1.0 | iOS 17+, easeInOut before. Figures came through a summariser; re-check. |

Apple defines `duration` as the "perceptual duration", about equal to settle time, but the oscillation period for very bouncy springs.
UIKit defaults (e.g. a default duration for `UIView.animate`): not found. The docs fetch returned only the page title and I will not use memory.

Derived stiffness/damping equivalents (method: mass 1; omega0 = 2*pi/duration; stiffness = omega0^2; damping ratio zeta = 1 - bounce; damping = 2*zeta*omega0; same mapping for response and dampingFraction. This is standard second-order physics, not stated by Apple):
| preset | stiffness | damping | zeta | overshoot |
|---|---|---|---|---|
| smooth | 157.9 | 25.13 | 1.00 | 0% |
| snappy | 157.9 | 21.36 | 0.85 | 0.6% |
| spring(0.5, 0.825) | 157.9 | 20.73 | 0.825 | 1.0% |
| bouncy | 157.9 | 17.59 | 0.70 | 4.6% |
Overshoot = exp(-pi*zeta/sqrt(1-zeta^2)).

### 1.7 Penner / easings.net (EZ-F formulas, EZ-Y beziers), official
Constants: c1 = 1.70158, c2 = c1*1.525, c3 = c1+1, c4 = 2*pi/3, c5 = 2*pi/4.5.
- easeOutBack(x) = 1 + c3*(x-1)^3 + c1*(x-1)^2. Peak overshoot 10.0% (derived by sampling).
- easeOutElastic(x) = 0 at 0, 1 at 1, else 2^(-10x) * sin((10x - 0.75)*c4) + 1. First peak overshoots 37% (derived by sampling), so it is far too big for UI.
- easeOutExpo(x) = 1 at x=1, else 1 - 2^(-10x).
- easeOutBounce uses n1 = 7.5625, d1 = 2.75, split points 1/d1, 2/d1, 2.5/d1.

CSS bezier forms (EZ-Y; these are approximations of the analytic functions, and easeOutBack-as-bezier overshoots 9.8%):
| easing | cubic-bezier |
|---|---|
| easeOutSine / InOutSine | 0.61,1,0.88,1 / 0.37,0,0.63,1 |
| easeOutQuad / InOutQuad | 0.5,1,0.89,1 / 0.45,0,0.55,1 |
| easeOutCubic / InCubic / InOutCubic | 0.33,1,0.68,1 / 0.32,0,0.67,0 / 0.65,0,0.35,1 |
| easeOutQuart / InQuart / InOutQuart | 0.25,1,0.5,1 / 0.5,0,0.75,0 / 0.76,0,0.24,1 |
| easeOutQuint / InQuint / InOutQuint | 0.22,1,0.36,1 / 0.64,0,0.78,0 / 0.83,0,0.17,1 |
| easeOutExpo / InExpo / InOutExpo | 0.16,1,0.3,1 / 0.7,0,0.84,0 / 0.87,0,0.13,1 |
| easeOutCirc / InOutCirc | 0,0.55,0.45,1 / 0.85,0,0.15,1 |
| easeInBack / OutBack / InOutBack | 0.36,0,0.66,-0.56 / 0.34,1.56,0.64,1 / 0.68,-0.6,0.32,1.6 |
Elastic and bounce have no CSS equivalent; the engine must evaluate the formula.

### 1.8 After Effects speed graph as cubic-bezier, **derived**
Method: for a two-keyframe segment where both keyframes have speed 0, the value-graph handles are horizontal and their length in time equals influence. Normalised to the segment, the bezier is `(i_out, 0, 1 - i_in, 1)`.

| AE setting | cubic-bezier |
|---|---|
| Easy Ease (F9): speed 0, 33.33% in/out | 0.3333, 0, 0.6667, 1 |
| 50% / 50% | 0.5, 0, 0.5, 1 |
| 70% / 70% | 0.7, 0, 0.3, 1 |
| 80% / 80% | 0.8, 0, 0.2, 1 |
| 90% / 90% | 0.9, 0, 0.1, 1 |
| out 33.33%, in 80% (fast out, slow in) | 0.3333, 0, 0.2, 1 |
| out 33.33%, in 90% | 0.3333, 0, 0.1, 1 |

Corroboration: Fluent's `curveEasyEaseMax` is exactly 0.8,0,0.2,1 and `curveDecelerateMin` is 0.33,0,0.1,1 (the last row). Caveats: the 33.33% default is as described in an Adobe community thread (https://community.adobe.com/t5/after-effects-discussions/ease-vs-eased-keyframes/td-p/7493370, search snippet only, 2026-12-10); a different thread reports AE's real Easy Ease is not bit-identical to (0.33,0,0.66,1). The "70-90% influence" habit is described in a tutorial snippet ("60%-80% for a smoother landing") and forum posts that settle on 80%; I did not find a named practitioner source giving 90%. Verify by rendering side by side. School of Motion (SOM) shows a related trick: ease high/low at 50% in a text animator to get a "nice little settling" after an overshoot, because 100% on both made it "funky".

### 1.9 Spring physics defaults across libraries
| library | defaults | source tier |
|---|---|---|
| Remotion `spring()` | mass 1, damping 10, stiffness 100, overshootClamping false | official (REM docs + spring-utils.ts source, verified both) |
| Remotion `durationInFrames` | no default; stretches curve to exactly N frames when set. `durationRestThreshold`: no default documented (docs example uses 0.001 for "99.9% there") | official |
| Motion (motion.dev) | stiffness 1, damping 10, mass 1 (generator), bounce 0.25, duration 0.3 s (0.8 s with multiple keyframes); bounce/duration are overridden if stiffness/damping/mass set | official, but stiffness 1 with damping 10 is heavily overdamped, so always set all three or use duration+bounce |
| react-spring | config default 170/26, gentle 120/14, wobbly 180/12, stiff 210/20, slow 280/60, molasses 280/120 (tension/friction), mass 1 | official |

Derived damping ratio and overshoot (zeta = damping / (2*sqrt(stiffness*mass))):
| config | zeta | overshoot | 2% settle (approx 4/(zeta*omega0), underdamped only) |
|---|---|---|---|
| Remotion default (100/10/1) | 0.50 | 16.3% | 0.8 s (24 frames at 30 fps) |
| Remotion 200/20, mass 1 | 0.71 | 4.3% | 0.4 s |
| Remotion damping 8, stiffness 100 | 0.40 | 25.4% | 1.0 s |
| Remotion 80/15, mass 2 | 0.59 | 9.9% | 1.07 s |
| react-spring default | 1.00 | 0% | n/a |
| react-spring gentle | 0.64 | 7.4% | 0.57 s |
| react-spring wobbly | 0.45 | 20.8% | 0.67 s |
| react-spring stiff | 0.69 | 5.0% | 0.40 s |
| react-spring slow / molasses | 1.8 / 3.6 | overdamped | do not use the formula |

Remotion presets from its best-practices rule (reference tier: read about via a mirror at docs.creem.io, not Remotion's own site): smooth no-bounce `{damping:200}`; snappy `{damping:20, stiffness:200}`; bouncy `{damping:8}`; heavy `{damping:15, stiffness:80, mass:2}`. Another third-party skill uses mass 0.5 for snappy. `{damping:200}` is strongly overdamped, so measure the real length with `measureSpring()` rather than assuming.

### 1.10 Cross-reference with the sibling project (read-only)
`vid_editor_claude/engine/src/seq/keyframes.ts` only has cubic easeIn/easeOut/easeInOut (`x^3`, `1-(1-x)^3`, symmetric cubic) for Premiere-style interpolation. `engine/src/element/presets.ts` uses named ease strings `'out'`, `'spring'`, `'inout-expo'` and ramp/loop kinds with typical durations 0.4-0.5 s and `delay = i*0.15/speed` for staggered bars. No numeric spring or bezier definitions were found in those two files; the named easings are defined elsewhere (not searched). Mapping suggestion: `out` -> easeOutCubic, `inout-expo` -> easeInOutExpo, `spring` -> remotion-snappy or apple-snappy.

---

## 2. Anticipation, overshoot, settle

| item | value | tier | source |
|---|---|---|---|
| Anticipation length | 2-4 frames; more reads as a mistake (about 67-133 ms at 30 fps) | practitioner | SHOOT |
| Overshoot, UI/graphics | 5-12% of total distance; larger only if deliberately cartoonish | practitioner | SHOOT |
| Pop-in overshoot | out-back 7% over 14 frames (0.47 s at 30 fps); "one overshoot, then rest" | practitioner | CRAFT |
| Logo "confident pop" | scale 88% -> 100%, 14-18 frames at 30 fps | practitioner | SDF |
| Logo "subtle settle" | 95% -> 100%, 10-14 frames | practitioner | SDF |
| Logo "overshoot bounce" | 80% -> 104% -> 100%, 20-24 frames; avoid starting from 0% scale | practitioner | SDF |
| Logo final settle | 1.04 -> 1.00 in 0.12-0.20 s, power2.out | practitioner | IART |
| Logo follow-through | scale about 1.02, translateY about -2%; elegant brands cap overshoot near 2%; playful = cubic-bezier(0.34,1.56,0.64,1) | practitioner | PX |
| Secondary bounce | each extra oscillation must be much smaller than the last | practitioner | SHOOT |
| Never overshoot | evidence: bars, numbers, text blocks; opacity | practitioner | CRAFT, SHOW |
| Spring damping | zeta 1.0 no overshoot; 0.8-0.85 about 1-2%; 0.6-0.7 playful (5-10%) | derived (overshoot formula) plus practitioner (SHOW) | section 1.6, 1.9 |
| Material spatial overshoot | default 1.4%, slow 1.9%, fast 9.2% (derived from M3 official curves) | derived | M3-P |

Typical settle times: Apple presets about 0.5 s by definition; M3 expressive spatial 350/500/650 ms; Remotion default 0.8 s envelope.

---

## 3. Timing tables

### 3.1 UI element entrances and exits
| situation | value | tier | source |
|---|---|---|---|
| Simple feedback (toggle, checkbox) | about 100 ms | practitioner (UX research) | NNG |
| Modal/panel into view | 200-300 ms | practitioner | NNG |
| Overall range | 100-400 ms typical; 500 ms "starts to feel like a real drag" | practitioner | NNG |
| Entrance vs exit | exit slightly shorter: 300 ms in, 200-250 ms out | practitioner | NNG |
| Exit ratio | 60-80% of entrance | practitioner | SHOW |
| Video entrance | 0.3-0.6 s (urgent 0.15-0.3, luxury 0.5-0.8, cinematic 0.8-2) | practitioner | SHOW |
| Object arrives (out-expo) | 18 frames = 0.60 s at 30 fps; leaves in 10 frames (in-cubic) | practitioner | CRAFT |
| Official token ladders | M3 50-1000 ms; Carbon 70-700; Fluent 50-500 | official | M3-T, CARB, FL-D |
| Scene/layout move | 0.5-0.8 s | practitioner | SHOW |
| First motion after a cut | 0.1-0.3 s; hero visible by 0.5 s | practitioner | SHOW |

### 3.2 Headline in/out
- Word landing on a voice: 8 frames (0.27 s at 30 fps), out-quint, no tail (CRAFT, practitioner).
- Headline by word or line, not letter, unless 1-3 words (SHOW).
- Wordmark/logo reveal envelope: 0.8-2.5 s total; icons 0.8-1.4 s, wordmarks 2.0-2.5 s (IART).
- Exit shorter than entrance (see 3.1).

### 3.3 Text hold time by word count
Sources: BBC R&D (BBC): preferred about 175 wpm ("about right"), 230 wpm "too fast", 115 "too slow"; Ofcom guidance max 160-180 wpm, over 200 wpm hard to follow. Netflix English (NFX): adult programs up to 20 characters per second, children's 17; 42 characters per line; minimum event 5/6 s (20 frames at 24 fps; NFX-G, though NFX-T rounds this as 20 frames / "4/5 sec"); maximum 7 s (NFX-G); minimum gap 2 frames (NFX-T).
BBC found preferred speed depends on the programme. I did not retrieve BBC's current subtitle-guidelines page (bbc.github.io returned 404), and web search budget ran out before I could fetch Brysbaert's 2019 reading-speed meta-analysis, so no general silent-reading figure is cited here.

**Derived hold formula**: hold_s = max(5/6, words * 60 / 175) (about 0.343 s/word at BBC's "about right" rate), also check hold_s >= characters / 20 (Netflix cps). Examples:
| words | at 175 wpm | at 160 wpm (max guideline) |
|---|---|---|
| 3 | 1.03 s | 1.13 s |
| 5 | 1.71 s | 1.88 s |
| 8 | 2.74 s | 3.00 s |
| 12 | 4.11 s | 4.50 s |
| 20 | 6.86 s | 7.50 s |
Caveat: subtitles must keep pace with speech, while on-screen headlines with the hold unconstrained can be a little faster; I found no source for that, so use the formula as an upper-comfort bound and shorten only after viewing tests.
Practitioner alternatives: 9 frames per word + 30 frames at 30 fps (CRAFT; "house default pending viewing tests"; gives 1.9 s for 3 words, 3.4 s for 8, 4.3 s for 11; derived arithmetic); hold = max(1.0, 0.5 + characters/13) s (SHOW, about 3 words/s). Hold after a move lands: at least 0.5 s short-form, 1 s explainer, 1.5-2.5 s for anything to read (SHOW).

### 3.4 UI zoom and camera moves
| move | value | tier | source |
|---|---|---|---|
| Zoom to UI target | scale 1.5-2x for clicks/typing, 1.3-1.5x for scroll, hard max about 2.8x; duration = 0.6 s + 0.55 s * ln(zoom); start 0.15-0.4 s before the action; hold >= 1.2 s | practitioner | SHOW |
| Computed durations | 1.5x -> 0.82 s; 2x -> 0.98 s; 2.5x -> 1.10 s; 3x -> 1.20 s (3x exceeds the source's max) | derived (plug into the formula) | SHOW |
| Punch-in (emphasis) | 1.0 -> 1.15-1.3 in 0.25-0.4 s, power3.out, hold >= 1 s; the source says never use in launch/promo films | practitioner | SHOW |
| Push-in over a whole shot | scale 1.00 -> 1.04-1.08, sine.inOut | practitioner | SHOW |
| Stage move (pan/zoom) | 36 frames = 1.2 s at 30 fps, in-out-quart | practitioner | CRAFT |
| Move to next shot | 10 frames = 0.33 s | practitioner | CRAFT |
| Hold-drift | 1.2% scale per second; 0.8%/s borderline | practitioner | SHOW |
| Perception | under 5% scale change reads static; 10-15% comfortable; over 30% dramatic | practitioner | SHOW |
| Parallax | 2-4 layers; far layers move 20-40% of near | practitioner | SHOW |
| Easing on camera | slow-start commits weight: in-out-quart; do not put the camera ease on objects inside the stage | practitioner | CRAFT |

### 3.5 Staggers
| unit | value | tier | source |
|---|---|---|---|
| per letter | 15-25 ms | practitioner | SHOW |
| per word | 30-60 ms | practitioner | SHOW |
| per list item/card | 60-100 ms | practitioner | SHOW |
| group cap | total <= 0.4-0.5 s; over about 9 items use one wipe | practitioner | SHOW |
| emotion scale | 40 ms urgent, 80 conversational, 150 deliberate, 250+ ceremonial | practitioner | SHOW |
| small group | 2-4 frames each | practitioner | SHOOT |
| siblings | 4 frames = 0.13 s at 30 fps | practitioner | CRAFT |
| logo letters | 30-60 ms (10-20% of one letter's duration), cascade cap 500-700 ms | practitioner | PX |
| wordmark | 2 frames tight, 3-4 relaxed, avoid more than 5 on a long word | practitioner | SDF |
| build-on pieces | 0.06-0.10 s | practitioner | IART |
| Fluent | qualitative: short offsets, larger gaps first then shrinking; stagger is preferred except for very large groups | official | FL-P |
Direction: left-to-right reads as sequence, centre-out as an event, random as texture (SHOOT).

### 3.6 Transitions
| transition | value | tier | source |
|---|---|---|---|
| crossfade | duration: not found; Fluent says use a quick fade for top-level navigation (no ms given) | official (qualitative) | FL-P |
| mask wipe reveal | 0.5-0.9 s, easeOutQuint (0.22,1,0.36,1) | practitioner | IART |
| push / next shot | 10 frames = 0.33 s | practitioner | CRAFT |
| scene move | 0.5-0.8 s | practitioner | SHOW |
| whip pan | not found | n/a | n/a |
| zoom-through | not found; use camera-move table above | n/a | n/a |

### 3.7 Beat-based timing (derived arithmetic)
1 beat = 60 / BPM seconds. Frames = seconds * fps.
| BPM | 1 beat (s) | frames at 24 | at 30 | at 60 | 2 beats (s) | 4 beats (s) |
|---|---|---|---|---|---|---|
| 90 | 0.667 | 16.0 | 20.0 | 40.0 | 1.333 | 2.667 |
| 100 | 0.600 | 14.4 | 18.0 | 36.0 | 1.200 | 2.400 |
| 110 | 0.545 | 13.1 | 16.4 | 32.7 | 1.091 | 2.182 |
| 120 | 0.500 | 12.0 | 15.0 | 30.0 | 1.000 | 2.000 |
| 128 | 0.469 | 11.25 | 14.1 | 28.1 | 0.938 | 1.875 |
| 140 | 0.429 | 10.3 | 12.9 | 25.7 | 0.857 | 1.714 |
Engine rule: quantise cut times to beats (or half-beats), then round to whole frames; where beats do not land on frames (e.g. 128 BPM) carry the fractional error forward rather than rounding each cut independently. Which cut density (1, 2 or 4 beats) suits which genre: no reliable source found. A practitioner rule of "something changes every 2-4 s in short-form" is in SHOW, which at 120 BPM equals every 4-8 beats for a major change.

### 3.8 Logo sting and end card
| item | value | tier | source |
|---|---|---|---|
| Logo animation, web header | 1.5-2 s with a hold frame | practitioner | SDF |
| Video intro | up to 4 s, only if it earns it; example 3 s comp: build 0-0.83 s, fill 0.73-1.26 s, tagline 1.26-1.66 s, hold 1.66-3.0 s | practitioner | SDF |
| Splash / brand intro | 1.2-2.0 s | practitioner | PX |
| Reveal envelope | 0.8-2.5 s | practitioner | IART |
| Final logo hold | >= 0.4 s (IART), >= 0.5 s (SDF) | practitioner | IART, SDF |
| Title card / end of shot | 45 frames = 1.5 s at 30 fps | practitioner | CRAFT |
| Anything to read | 1.5-2.5 s | practitioner | SHOW |
| Agency end-card hold (e.g. URL + CTA) | not found; derive from text-hold formula in 3.3 plus the 0.5 s settle | derived | n/a |

---

## 4. Frame rate and motion blur

### 4.1 Frame rate
- YouTube (YT): upload at the frame rate the content was recorded; common rates 24, 25, 30, 48, 50, 60; other rates are acceptable; 48/50/60 fps get a higher recommended bitrate tier (1080p SDR 12 vs 8 Mbps; 4K SDR 53-68 vs 35-45). Interlaced must be deinterlaced first.
- Craft-level split (CRAFT, practitioner): one rate per video, 30 fps for the web, 24 for a film register; every duration a whole number of frames.
- Convention (not sourced; flagged): 24 for cinematic, 25 for PAL regions, 30 for web/screen recordings, 60 for fluid UI. I did not find Netflix, Apple or Instagram pages stating launch-video frame-rate rules, so treat per-platform advice beyond YouTube as unverified. Netflix's subtitle guide does count 24 fps frames (e.g. 20 frames = about 0.83 s), which hints at 24 as a broadcast-film reference.
- Engine rule (derived): keep all authored times in seconds, snap each to whole frames at render fps, and compute counts from `round(seconds * fps)` so 30 and 60 fps renders look identical. A 60 fps render of 30 fps-authored timing needs interpolation (springs and beziers are continuous; frame-stepped holds are not).

### 4.2 Motion blur
- 180-degree shutter = exposure of half the frame interval. Derived exposure times: 24 fps -> 1/48 s; 25 -> 1/50; 30 -> 1/60; 60 -> 1/120. 24 fps -> 1/48 is confirmed by search snippets (StudioBinder and others).
- After Effects (PVC, read directly): Composition Settings > Advanced: Shutter Angle 180, Shutter Phase -90 (always -50% of the angle) so the blur is centred on the frame.
- The 180 rule is debated for rendered graphics (one article calls it a myth; another notes graphics are sometimes rendered with more blur). Both seen only as search snippets.
- When motion graphics use it: fast translations, whip transitions, rotation and camera pushes, spinning/orbiting elements. Skip it on static text and on slow fades (no benefit, costs render time). Fast moves at 24 fps without blur strobe. This usage guidance is derived from the shutter model, not from a retrieved source.
- Sub-frame sample counts for a code-based renderer: not researched.

---

## 5. Rules an engine can follow
1. Entrance = strong ease-out (M3 emphasized-decelerate 0.05,0.7,0.1,1 or easeOutExpo 0.16,1,0.3,1) at 300-600 ms; exit = ease-in (M3 emphasized-accelerate or Carbon exit), 60-80% of the entrance length.
2. Overshoot only on spatial properties (position, scale), capped around 2-10% by context (about 2% corporate, 4-7% agency/SaaS, up to 10% playful, never on text blocks, numbers or opacity).
3. Prefer springs with zeta 0.7-1.0; compute overshoot with exp(-pi*zeta/sqrt(1-zeta^2)) and settle with about 4/(zeta*omega0) for zeta < 1.
4. Hold text for max(5/6 s, words * 60/175) and at least characters/20 seconds; add the settle time of the entrance.
5. Stagger 15-25 ms per letter, 30-60 ms per word, 60-100 ms per item, total group <= 0.5 s; fall back to one wipe over about 9 items.
6. Zoom to UI: duration 0.6 + 0.55*ln(zoom) s (1.5x about 0.82 s, 2x about 0.98 s).
7. Snap all times to whole frames and, if used, to beats (60/BPM).
8. Motion blur at a 180-degree shutter, phase -50% of the angle.

## Gaps and doubts
- Practitioner names requested (School of Motion, Ben Marriott, Jake in Motion): only one School of Motion page was retrieved (text animators; no timing numbers except 50% ease high/low). The School of Motion anticipation article returned no numbers, and Ben Marriott / Jake in Motion pages were not found. Most practitioner numbers come from smaller sources (craftingui.com, showtime docs, samedaysforever.com, shootfirst.art, two GitHub skill docs). Their authority is lower; several are AI-skill reference files, not human tutorials. Re-verify against agency work by frame-counting reference videos.
- Not found: whip pan and zoom-through durations, crossfade ms, cut density per beat, logo-sting length in agency launch videos, end-card hold, UIKit default durations, per-platform fps recommendations beyond YouTube, BBC's current subtitle-guidelines page, Brysbaert reading speed, official M3 Expressive spring stiffness/damping (only third-party values and the official curve conversions), Remotion `durationRestThreshold` default.
- The Apple docs were read as JSON through a summarising fetch; the `Animation.default` values (0.55 / 1.0) and snappy/bouncy base bounce (0.15 / 0.3) should be spot-checked in Xcode.
- Motion's documented spring defaults (stiffness 1, damping 10) look odd; use duration+bounce or set all three.
- Netflix's minimum subtitle duration appears as 5/6 s in one article and "20 frames / 4/5 sec" in another (both about 0.8-0.83 s).
- AE influence-to-bezier is derived under an idealised two-keyframe, speed-0 model; AE can differ slightly.
- Web search quota ran out partway; some sources are search snippets only, marked "search snippet" above.
