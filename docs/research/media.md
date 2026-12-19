# What films are made of

The style library ([looks.md](looks.md)) first described how a film is dressed: its world, type, pace, cuts, camera and texture. All
twelve looks still had one hand. Whatever the colours and the font, crisp shapes glided over a flat ground at 30 pictures a second. So two
films in different looks could still feel like one film.

The missing dimension is the **medium**: what the picture is made of, and who or what moves it. It decides four things at once, which is
why changing it changes everything:

| | edge | timing | light | sound |
|---|---|---|---|---|
| **Screen** | exact | smooth | none | felt, glass, plastic |
| **Real object** | bevelled, catches light | smooth, with weight | shaped studio lights | steel, glass, air |
| **Liquid gloss** | soft folds, hard highlights | smooth, plus a lens that reacts | inside the material | glass, bubbles, a swell |
| **Drawn by hand** | swells, wavers, overshoots | 12 drawings a second | none | the pen, plucked strings |
| **Printed** | speckled, out of register | 8 to 12 prints a second | none: ink on paper | paper, wood, drum skin |
| **Made by hand** | thick, paler than the face | 12 photographs a second, smooth camera | one warm lamp | the materials, in a small wooden room |
| **Sewn** | stitch ends, a little ragged | row after row, 12 pictures a second | a window: thread shines across its length | a needle through tight cloth, a tight thread |

Launch films mostly use the first three, and those are measured from the 32 films. The last four come from older crafts. Here is what each
one is, from people who make it, and what our tools do about it. `mgs guide style` has the method for anything that is not on the list.

## Ink

Drawn animation: pen, marker, pencil, chalk or brush, one drawing after another.

- **Timing.** Most drawn animation is shot on twos: one drawing for two frames of film, so 12 drawings a second. Ones are for fast action and
  camera moves ([Brian Lemay](https://www.brianlemay.com/Pages/animationschool/animation/lipsyncbook/timing.html)).
- **Boil.** A character at rest is never still. A few tracings of the same drawing, usually 3 to 8, play in a loop, and the line quivers
  ([Zemni Moving Image](https://movingimage.zemniimages.info/principles-3)). Without it figures look frozen; with too much the work looks
  sloppy ([TV Tropes, Line Boil](https://tvtropes.org/pmwiki/pmwiki.php/Main/LineBoil)).
- **Acting.** Poses carry the thought. A move starts with a small move the other way, so the eye is ready for it
  ([Zemni, animation principles](https://movingimage.zemniimages.info/animation-principles)). Half a second is just about enough for an
  expression to register, and a hold is kept alive with two drawings in turn (Lemay).
- **Sound.** Small and close. We use the tool itself (a marker's rub follows the pen's own speed), plucked strings for feet, wood and
  small bubbles.

In the engine: `packages/motion/src/hand.tsx`.

## Gloss

Wet, shiny gradients that flow like silk, in one brand's colours, with words as big as the frame. From Lovable 2.0, Lovable's growth
tools film and Google's Gemini Era film (sheets in [sheets/](sheets/)), plus how the picture is made:

- **The flow** is a noise field whose coordinates are bent by itself before it is read: domain warping
  ([GameDev.net](https://gamedev.net/shaderlab/23-domain-warped-noise/)).
- **The shine** is a highlight computed from the slope of that field: the sharper the highlight, the wetter it looks
  ([LearnWebGPU](https://eliemichel.github.io/LearnWebGPU/basic-3d-rendering/lighting-and-material/specular.html)). A gradient without it is the
  flat two-colour fade of every template.
- **The lens.** A long horizontal streak comes from light reflected inside an anamorphic lens
  ([Unique Photo](https://www.uniquephoto.com/community/qa/why-do-anamorphic-lenses-create-horizontal-flare-streaks)). Flares, leaks, split
  colours, crash zooms and whips are all reactions to light or force, so they belong on hits and die within a few frames.
- **The colours stay the brand's.** Violet into blue into cyan is still the look of a thousand AI products; the checks allow only the hues
  between the brand's own.

In the engine: `packages/motion/src/gloss.tsx`.

## Print

A risograph or a screen print, and films made of them, where every moment is printed, scanned and played back.

- **Inks.** One drum and one stencil for each colour, so a print has a few flat inks, laid down one after another. They are partly
  see-through: where two overlap there is a third colour
  ([MCAD](https://intranet.mcad.edu/sites/default/files/docs/riso-info.pdf),
  [SAIC](https://sites.saic.edu/servicebureau/wp-content/uploads/sites/20/2025/03/EverythingRiso_2024.pdf)).
- **Register.** Passes never line up exactly; a shift of up to about 3 mm is normal, and the more inks, the more of it.
- **Tones** are dots or a fine random grain, not lighter ink.
- **Animation.** One published method brings the film in at 10 pictures a second, separates each into four inks, prints many to a sheet,
  scans them and puts them back in order. In Hiromu Oka's printed films for television about half of the schedule is printing and scanning
  ([It's Nice That](https://www.itsnicethat.com/articles/hiromu-oka-hodo-station-process-animation-051222)). We found no standard rate;
  8 to 12 a second is what the method allows and what we use.
- **Sound.** Cassini Sound scored a film made entirely of woodblock prints mostly with wooden instruments, and left silence around the sounds
  ([case study](https://www.cassinisound.com/casestudy-picturesoffloatingworld)). Ours is the press: paper, wood and drum skin, on worn tape.

In the engine: `packages/motion/src/print.tsx`.

## Craft

Stop-motion and practical effects: a small set on a table, moved by hand between photographs.

- **Timing.** Shaun the Sheep is shot at 24 a second on twos, Robot Chicken at 30 on twos
  ([Scott Daros](https://www.scottdaros.com/claymation-help.html)). Aardman's animators favour twos because they keep the action lively
  (Susannah Shaw, *Stop Motion: Craft Skills for Model Animation*).
- **The camera does not step.** If the camera tracks while the puppet is on twos and steps with it, the picture strobes
  ([Bloomsbury](https://www.bloomsburyvisualarts.com/app/downloadpdf?chapterPdfId=9781315771366.ch-011.pdf)). So objects change 12 times a second,
  and the camera runs smoothly.
- **Scale.** A shallow depth of field makes a set look like a miniature; a deep one hides that it is one (same source).
- **Flicker.** Lamps and the hand that moves things leave small differences between photographs. Professionals fight them; a trace of them is what
  tells the eye it was made.
- **Practical effects.** Cotton wool pulled along a thread is smoke, and flames are paper shapes swapped for one another
  ([Laura Tofarides](https://www.skillshare.com/en/classes/animating-fire-in-stop-motion/1319592268)).
- **Sound.** Beast Animation made the sounds of their paper film with paper and cardboard
  ([Dragonframe](https://www.dragonframe.com/blog/mr-paper-by-beast-animation/)). The paper world of *The Little Prince* got its own foley in
  paper, apart from the computer-drawn worlds ([A Sound Effect](https://www.asoundeffect.com/little-prince-sound-design/)). For a puppet film
  of the Moomins the voices were mixed closer and much drier than usual ([A Sound Effect](https://www.asoundeffect.com/moomins-sound/)).

In the engine: `packages/motion/src/craft3d.tsx`.

## Thread

Embroidery: satin stitch for shapes and big letters, cross-stitch for small words, buttons, and a needle that does it while you watch.

- **Stitches have a length.** Wilcom, whose software digitizes much of the world's machine embroidery, keeps a satin stitch within about 10 mm and splits
  anything longer, because long threads lie loose and snag ([Wilcom](https://wilcom.com/resources/blog/embroidery-stitch-techniques),
  [satin and tatami](https://wilcom.com/resources/blog/mastering-basic-stitch-types-satin-stitch-and-tatami-stitch)). So wide shapes are filled with split rows,
  and narrow ones with single threads. A letter filled with stitches as long as itself looks wrong at once.
- **The shine.** Satin is dense and smooth and throws light back (same source). We let a stitch shine when it lies across the light and go dull when it lies along
  it, so two directions of one thread are two colours, and light that moves makes a finished piece answer. That part is our own observation, not a source's.
- **The cloth is tight.** A hooped cloth should sound like a drum when it is tapped ([Needle 'n Thread](https://www.needlenthread.com/2009/07/embroidery-hoop.html),
  [DMC](https://www.dmc.com/technique-embroidery-use-hoop)). That is the sound we give a needle going in, with the thread drawn through after it; and a thread
  pulled tight is a string.
- **What it means.** Sewn things are badges: every NASA crewed mission since Gemini 5 has had a patch of its own
  ([Mission patch](https://en.wikipedia.org/wiki/Mission_patch)). It suits something earned, joined or made to last.

In the engine: `packages/motion/src/thread.tsx`. It began as a film made with no tools at all, to try the method below, and became a kit when a second film needed it.

## Own

Any other medium. The library will always be shorter than the world, so this one is open on purpose: the scenes make it, and the checks
judge only what holds in every style (words can be read, stay inside the frame and stand out; nothing flashes; a moment is drawn the same way
twice). The method, nine questions about a style's causes, is in [scenes.md](../scenes.md#any-style) and `mgs guide style`. It was first tried on
embroidery, when that had no tools of ours: see [progress.md](../progress.md).

## Sound palettes

When a score follows the picture, the medium also picks what it is played on (`music.palette` overrides it). In a film that changes style from shot to
shot (`shots[].style`), each shot is played in its own, and a cut to another style is a cut to another room:

| palette | what it is | for |
|---|---|---|
| `studio` | low strings, a big dark room | screen, object |
| `hall` | the same strings far off, wide and airy | by choice |
| `glow` | a soft bright pad, good over a beat | gloss |
| `table` | no strings under it, a small dry room close to the ear | ink, own |
| `stage` | no strings, a small wooden room, warm | craft |
| `cloth` | no strings and next to no room, the top taken off as fabric takes it | thread |
| `tape` | narrow, warm, unsteady, with hiss | print |
