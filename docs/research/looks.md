# Looks: why our films all looked alike, and the style library that fixes it

Written 2026-12-17, after the owner saw that the Chumps Motion teasers (and, before them, the Tallyport films) copied one or
two reference films almost shot for shot, while 32 films were in the research. All 32 films were looked at for this: every
breakdown sheet in `docs/research/sheets/`, every film's two timeline contact sheets (16 frames each), and the measured
colour and motion data (`docs/research/colour.json`, `docs/research/motion/motion.json`).

## 1. Why it happened

The films came out the same because the harness, the codex and my own prompts each narrowed the space to one style, and
the narrowings stacked. In order of weight:

1. **The bar averaged 32 films into one.** The bar was taken as the median of all 32 films, and the median was then enforced
   as a rule. But the films differ by an order of magnitude on every axis: pace runs from 0 cuts a minute (Vercel v0, Linear
   Releases: one continuous take) to 64 (Anthropic, Keep Thinking); 11 films are bright worlds and 14 are dark; 5 films
   spend colour boldly (vivid colour over 20% of the frame in their most colourful tenth). A median of that is no film at
   all. Enforcing it turned a range into one point, and **the colour rule fails three of the bar's own films** (Lovable 2.0's
   gradient fields, Superlist's coral cards, Arc Max's electric-blue cards).
2. **The codex wrote one style's habits as laws.** Entries said "Use a neutral paper ground by default", "one brand hue",
   "flat grounds", "never a gradient", "calm, not fast", "hold shots about three seconds", "pick one thing that travels".
   These are true of Apple and Linear films, not of Lovable, Superlist, Arc, Pika or Anthropic. Only 15 of the 32 films were
   ever cited as examples, and Apple alone was a third of the citations; half the bar (Superlist, Pika, Vercel, Attio, DJI,
   Meta, Gemini, Tesla, both spec films, Nothing Phone 1, Linear Releases, Lovable Growth, Arc Max, Dia, Screen Studio,
   Copilot) never reached a model.
3. **The engine had one look.** Three fonts (two of them plain grotesques), three grounds (paper, ink, and the brand colour
   for the end card), one statement layout (big bold type rising letter by letter from the left), one cut (on motion), one
   camera (a slow push). Whatever a model planned, it came out in that look.
4. **The guided plan forced one treatment.** The treatment stage required "the one thing that travels through the film".
   Every film then had a travelling motif (a yellow line, a red playhead) because the form asked for one, not because the
   brief did.
5. **My prompts to the agents narrowed it further.** The brief I gave the Opus agent repeated the averaged rules ("a neutral
   world, the brand colours as accents, flat grounds", "nothing still for more than about 1.5 s") and I had looked closely at
   only two films that session (AirPods Pro 3 and Linear Agent). The Opus teaser's typed brief, caret-as-playhead and lit 3D
   layers on black is the Linear Agent film's grammar. The narrowing came from me as much as from the code.

What was right, and stays: legibility (reading time, contrast, type size), physics of motion (ease by role, overshoot never
on colour), cutting on action, one focus at a time. These hold in every one of the 32 films. Everything else is a choice
between looks.

## 2. The 32 films, one style card each

Measured: cuts a minute (from the sheets), the median ground lightness (0 black to 1 white), the share of frames with a
coloured ground, and the vivid share of the frame in the film's most colourful tenth (from `colour.json`).

| Film | World | Type | Pace (cuts/min) | Cuts | Camera | Texture | Signature |
|---|---|---|---|---|---|---|---|
| AirPods Pro 3 | gallery white, black silhouettes (L 0.96) | quiet grotesk, words build as spacing closes | 16 | hard, match, warps | flat, macro | prismatic glass | one material stands for sound |
| AirPods Max 2 | studio grey (L 0.88) | quiet grotesk, gradient-filled words | 8 | hard, fades | orbit, macro | clean | colourways fanned out as the finale |
| iPhone 17 Pro | black void, orange product (L 0.00) | wide heavy caps at 16 to 23% of the frame | 34 | hard, 9 match cuts, dips | orbit, macro | smoke, metal | the title rises from behind the product |
| MacBook Neo | gallery white, hands (L 0.96) | almost none | 4 | morphs, colour swaps inside spins | locked plate | clean | magic-trick morphs of the object |
| Oura Ring 4 | warm oat and olive (L 0.60) | sans with one italic serif keyword | 28 | hard; a word carries over the cut | still; objects move | warm grade | one sentence across shots |
| Nothing Phone (1) | white, then black (L 0.98) | dot-matrix, one light weight | 16 | hard, a dip | orbit, linear drift | mechanical | dot-matrix copy, two words a card |
| Nothing Phone (3) | low-key warm room, cool reveal (L 0.18) | none | 36, accelerating | hard | locked overhead | warm grade | a story skit, then the reveal |
| OP-1 Field | gallery white seamless (L 0.96) | tiny light lowercase | 17 | hard, fade | slow macro drift | vignette | copy builds cumulatively, a hush |
| Notion 3.0 | off-white with a flat blue ground (L 0.99) | bold grotesk, typewriter | 9 | hard; the avatar carries over | 2D push and pan | illustration | a drawn mascot agent |
| Linear Agent | ink, a tilted UI (L 0.19) | quiet, small | 9 | soft cut-ins out of blur | tilted plane, depth of field | depth | a typed prompt drives every scene |
| Linear Releases | ink void, luminous lines (L 0.13) | mono caps, block-cursor typewriter | 0 | one take, a few cuts to black | 3D fly-through | depth, light lines | the product as an abstract branching graph |
| Framer 3.0 | black with electric-blue light (L 0.09) | geometric, the line replaced in place | 21 | hard, dips, carry-overs | 2D push, a glass 3D finale | bloom | edge light traces each panel |
| Lovable 2.0 | brand gradient fields, light and dark (L 0.92) | giant single words, typewriter, blur-in | 16 | hard, zoom-through, carry-overs | push-through, tilted UI | gradient blobs | one sentence split across giant word cards |
| Lovable Growth | black with an iridescent edge glow (L 0.23) | heavy giant words | 21 | hard, swaps in place | punch-ins | glow | a giant cursor as the character |
| Arc 1.0 | archival black and white, then a flat blue (L 0.50) | serif display, lowercase | 38 | hard, dips | locked | film grain | a serif thesis; colour withheld to the end |
| Arc Max | photo backdrops, flat electric-blue cards (L 0.50) | small geometric | 43 | hard | push-ins | TV static | static bookends |
| Dia | warm teal and amber grade (L 0.50) | small sans on black cards | 36 | hard, dips | handheld, tilted screens | warm bloom | a story: before and after |
| Raycast Focus | dark tungsten, red accent (L 0.18) | serif end card | 44, accelerating | hard, one fade | macro, depth of field | low-key | a red motif; cuts speed up into silence |
| GPT-5 | white seamless (L 1.00) | grotesk typed and erased | 8 (long calm, one burst) | swaps in place | UI floating | clean | the interface acts out the claim |
| Keep Thinking | dark cool grade, teal (L 0.20) | bitmap caps and serif | 64 | hard, match | live action | grain | one word threads 97 shots |
| Screen Studio 4 | tungsten live action (L 0.21) | sans | 42 | hard | depth of field | warm | a story, then the product |
| Copilot Agent | navy-to-black, cyan accent (L 0.17) | geometric caption cards | 16 | hard, dips | tight crops of real UI | particles | a mascot bookends it |
| Pika 1.0 | black and cream (L 0.23) | heavy caps, typed prompts | 45 | hard, dips, glitch, zoom-through | punch-ins | glitch | the caret chase: prompt, then result |
| Superlist 1.0 | navy with coral floods (L 0.27) | semibold typed thesis | 30, on the beat | hard | tilted UI | clean | coral links the thread to the end |
| Ray-Ban Meta | warm cinematic, oxblood CG (L 0.19) | condensed bold caps | 32 | hard, match | orbit | cobalt glass | UI composited into life |
| Gemini I/O | white and black, Google colours (L 0.79) | big geometric, cascades, gradient wipe | 30 | swaps, spin-matched swaps, zoom-throughs, whip | fly-through | gradient | the spark recoloured per context |
| Cybercab | night black, champagne (L 0.19) | hand lettering, wide caps | 43 | hard, match | macro | night | night details first, the whole car by day |
| Linear (Kroma, spec) | black with periwinkle glow (L 0.20) | huge-to-tiny scale punch | 31 | hard, dips, glitch, blur | tilted, depth of field | bloom | a fake loader as the hook |
| Linear (Bhaskar, spec) | monochrome CG, dark then light (L 0.30) | letter blur-in, small italic taglines | 9 | blur, a tonal flip | fly-through | bloom | a word becomes a dot becomes the logo |
| Osmo Pocket 3 | daylight live action, black CG (L 0.61) | sans | 23 | hard, zoom-through | orbit | natural | location vignettes, one feature each |
| Ask Attio | white, one dark turn (L 0.99) | quiet grotesk, two-tone in-place swaps | 3 | swaps in place, a mask wipe | 2D push | tick-ruler lines | a grey tail swapped while the name stays |
| v0 | white (L 1.00) | UI typewriter prompts | 0 | one take, zooms between states | zooms | clean | a carousel of prompts |

## 3. The style library

A film picks one **look**, or builds its own by **mixing**: each look is a set of choices along seven dimensions, and any
dimension can be swapped for another look's choice ("Gradient pop, with Serif manifesto's type, at Burst pace"). Every option
comes from at least two of the 32 films or, since 2026-12-19, from a craft studied in [media.md](media.md). The library lives in `packages/spec/src/looks.ts`; `mgs looks` lists it.

### The dimensions

| Dimension | Options (films) |
|---|---|
| world: the ground and how colour is spent | gallery white (AirPods Pro 3, OP-1, GPT-5, v0, Attio); studio grey (AirPods Max 2, OP-1); warm (Oura, Dia); ink (Linear Agent, Raycast, Keep Thinking); void with a spotlight (iPhone 17 Pro, Nothing 3, Osmo); tinted dark (Copilot, Superlist, Kroma); colour block (Superlist, Arc Max, Arc 1.0, Notion); gradient field (Lovable 2.0, Lovable Growth, Gemini); neon glow (Framer, Kroma, Lovable Growth) |
| type | quiet (AirPods, Attio, Linear Agent); giant (Lovable, Lovable Growth, Kroma); heavy caps (iPhone 17 Pro, Pika); condensed caps (Ray-Ban Meta, Keep Thinking); serif (Arc 1.0, Keep Thinking, Raycast); serif keyword (Oura, Bhaskar); mono (Linear Releases, Lovable's /dev mode); dot matrix (Nothing Phone 1, Keep Thinking's bitmap caps); rounded (Notion, Gemini); bold left (our original) |
| pace | one take, 0 to 4 cuts/min (v0, Linear Releases, Attio, MacBook Neo); calm, 5 to 12 (AirPods Max 2, Notion, Linear Agent, GPT-5); steady, 13 to 25 (AirPods Pro 3, Framer, Lovable, Copilot); brisk, 26 to 40 (iPhone 17 Pro, Oura, Superlist, Gemini); burst, over 40 (Keep Thinking, Pika, Arc Max, Raycast, Cybercab) |
| cut | on motion (AirPods, Framer); in place (Attio, GPT-5, Lovable Growth); dip through black (Pika, Framer, Kroma, Arc 1.0); blur (Linear Agent, Bhaskar, Kroma); glitch (Pika, Kroma, Arc Max); zoom-through (Lovable 2.0, Gemini, Osmo) |
| camera | flat push (AirPods, Notion); drift (OP-1, Nothing 1); tilted plane (Linear Agent, Kroma, Superlist, Lovable); punch-in (Lovable Growth, Pika, Arc Max) |
| texture | clean (Notion, GPT-5, v0); grain (Arc 1.0, Keep Thinking, Oura); bloom (Framer, Kroma, Bhaskar); static (Arc Max, Pika); dots (Nothing 1, Keep Thinking); lines (Attio, Linear Releases) |

The seventh dimension, the **medium**, came last and weighs most (2026-12-19). The twelve looks below differed in six ways and still had
one hand: crisp shapes gliding over a flat ground. [media.md](media.md) says what a film can be made of (a screen, a real object, liquid
gloss, ink, print, thread, a table-top set, or anything of its own), and what each does to edges, timing, light and sound.

### The looks

Made of a screen, unless it says otherwise.

| Look | world, type, pace, cut, camera, texture | From |
|---|---|---|
| Gallery | gallery, quiet, calm, on motion, drift, clean | AirPods Pro 3, OP-1 Field, GPT-5, v0 |
| Night UI | ink, quiet, calm, blur, tilted, bloom | Linear Agent, Linear Releases, Bhaskar |
| Neon edge | neon, quiet, steady, dip, flat, bloom | Framer 3.0, Kroma, Copilot |
| Gradient pop | gradient field, giant, steady, in place, punch, clean | Lovable 2.0, Lovable Growth, Gemini |
| Colour block | colour block, giant, brisk, on motion, flat, clean | Superlist, Arc Max, Notion |
| Serif manifesto | ink, serif, brisk, dip, flat, grain | Arc 1.0, Keep Thinking, Raycast |
| Type essay | gallery, quiet, one take, in place, flat, lines | Attio, GPT-5, Superlist's opening |
| Hardware night | void, heavy caps, brisk, on motion, drift, grain | iPhone 17 Pro, Cybercab, Nothing 3, Osmo |
| Warm material | warm, serif keyword, steady, on motion, drift, grain | Oura Ring 4, Dia, MacBook Neo |
| Signal | void, dot matrix, brisk, glitch, punch, static | Nothing Phone 1, Arc Max, Pika, Linear Releases |
| Playful | gallery, rounded, steady, on motion, punch, clean | Notion 3.0, Gemini, Lovable's cursor, MacBook Neo |
| Burst | ink, condensed caps, burst, on motion, punch, grain | Keep Thinking, Pika, Arc 1.0, Cybercab |
| Machined (a real object) | void, quiet, one take, on motion, drift, bloom | iPhone 17 Pro, Linear Agent, Linear Releases, Nothing 3 |
| Sketchbook (drawn by hand) | gallery, handwritten, one take, in place, drift, clean | Notion 3.0, and drawn animation |
| Handmade (a table-top set) | warm, cut letters, calm, on motion, drift, grain | MacBook Neo, and stop-motion |
| Print shop (printed) | paper stock, condensed caps, steady, in place, flat, grain | risograph and screen print |
| Needlework (sewn) | tinted, cross-stitch, calm, in place, flat, clean | embroidery, and mission patches |

Gradient pop is made of liquid gloss; Hardware night and Warm material of real objects.

### What changed in the harness

- The bar is per look. The colour budget, the pace and the stills a check accepts come from the film's look, taken from the
  films that look comes from, not from the median of all 32. The rules every film shares (reading time, contrast, type size,
  motion physics) still apply to all.
- Slop stays banned in every look: the electric-violet-and-neon pair, gradients through hues the brand doesn't own, colour
  that isn't the brand's. A gradient field is allowed only in a look that owns one, and only in the brand's own colours.
- The codex is tagged by look: an entry that holds for some looks only (neutral world, flat grounds, calm pace, the hero
  hold, the travelling motif) reaches a model only when its film is in one of those looks; new entries come from the films
  that were never cited.
- The guided plan's first decision is the look, chosen from the whole library in a shuffled order, with the looks recently
  used listed so they are not repeated without a reason. A through-line is one option among several, not a requirement.
- The engine draws each option: ten fonts, nine worlds, ten type treatments with the typewriter and in-place swaps, six cuts,
  four cameras and six textures.

### Keeping it from narrowing again (2026-12-19)

The second Chumps Motion launch film (serious, metallic, one take in the dark) went down very well with the owner, who asked for its lessons to
be kept and its look not to spread: "make sure that every single video that we make from here on forth does not look like this". Averaging was the
first way to end up with one style; praising one film is the second. So:

- **What made it good is for every film; what it looked like is one look.** A reason for every element, one idea driving picture and sound, and sound
  from the function that draws are in the codex for all looks. The one take, the object and the light along an edge belong to Machined and Hardware
  night only (`looks` on the entry).
- **Nothing from it is a default.** A film that asks for nothing gets the plain look, a beat, and no palette of its own. A test holds that.
- **The checks ask what a film is made of.** Three rules were one style's habits in disguise: a halftone sunset was called a gradient, a sentence
  across one-word cards was too fast to read, and a drawing that is redrawn was called unrepeatable. What still holds for every film: words can be
  read, stand out and stay in the frame, nothing flashes, and a moment is drawn the same way twice.
- **The library remembers what was made.** Every finished render counts towards the looks used lately, whoever chose it. Two films in a row in one
  look and medium bring up a question (`same-again`): chosen for this brief, or only nearest to hand?
- **A film may have several.** When the change of style is the idea, each shot takes its own look (`shots[].style`), and is drawn, heard and checked by it; the
  film counts as all of them among the looks used lately ([scenes.md](../scenes.md#a-film-that-changes-style)).
- **The library is not the limit.** `"medium": "own"` with `mgs guide style` is the way to a style nobody has put in yet.
