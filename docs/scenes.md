# Custom shots: how to write a scene

(The built-in shot types still cover common moments without code: `statement`, `ui` with `"device": "phone"` for mobile apps,
`ui-layers`, `metric`, `clip`, `code` for a diff, and `end-card`. `mgs schema` lists them.)

The built-in shot types cover common moments. When a film needs a picture that only makes sense for this one product, use a
`custom` shot: the spec says when it plays and what it's for, and a file in the project folder draws it.

```json
{ "id": "hook", "type": "custom", "beats": 8, "scene": "hook", "shows": "One dot becomes the logo." }
```

```tsx
// scenes/hook.tsx
import { ease, Fill, lerp, prog, scene, Title } from 'mgs';

export default scene({
  cues: ({ b }) => [{ kind: 'impact', at: b(4) }],           // sounds, on the same times as the picture
  music: ({ b }) => ({ hush: [[b(3.5), b(4)]], home: b(4) }), // a gap before the hit, then the home chord
  draw: ({ t, b, c, wide }) => {
    const p = prog(t, b(4) - 0.4, 0.4, ease.exit);
    return (
      <Fill color={c.ink}>
        <div style={{ position: 'absolute', left: lerp(200, 900, p), top: 500, width: 80, height: 80, borderRadius: 40, background: c.accent }} />
        <Title lines="One *dot*." x={120} y={90} w={wide ? 1680 : 840} h={300} size={160} t={t} at={b(1)} color="#fff" em={c.accent} />
      </Fill>
    );
  },
});
```

## Start with the story

1. **Choose the look first** (`mgs looks`): what the film is made of, and how it is dressed. Take one, mix your own, or make a style that
   isn't there ([Any style](#any-style)). Choose for the brief, not the look you used last, however well that film went.
2. **Find the through-line, of the kind the brief suits:** a thing that travels and changes, one sentence split across cards,
   a repeated word, a character who opens and closes it, one continuous camera, or a rhythm that builds into silence.
3. **Take the rhythm from the product.** If it does eight checks, give each one a beat.
4. **Write it down first:** one row per shot, with what the viewer sees and what it turns into.

## Any style

The looks are starting points. A film can be made in any style, also one nobody has put in the library, as long as you know what
it is made of. Never begin with the look of the last film, however well it went: take what made it work, not how it looked.

**Take a style apart.** Answer these nine before you draw anything, in `treatment.md`. Answer from how the thing is really made
(look it up: how a riso prints, how a puppet is moved), not from how a filter imitates it.

1. **What is it made of?** Thread, light in glass tubes, wet paint, pixels, cut paper.
2. **What does its edge look like, close up?** Fuzzy, pressed, bevelled, stepped, bleeding. The edge gives a fake away first.
3. **What hand moves it, and how often?** A computer, 30 times a second. A drawing hand, 12. A press, 10. A puppet, 12, under a smooth camera.
4. **What lights it?** Nothing (ink), a lamp, itself, the studio. Where is the shadow?
5. **What does the camera do?** Locked, held by a person, on a rail, a macro lens, none at all.
6. **How is type made in it?** Stitched, written, cut out, printed, lit. Never a font laid over the top.
7. **Which few colours can it have?** The inks, the threads, the glazes there are. Then which of them are the brand's.
8. **What does it sound like** when it is touched, moved, put down? Make the film's sounds from that, in a room of its size.
9. **What would someone who makes it laugh at?** Leave exactly that out.

Then **find the idea only this medium can have**: a print that means nothing until the third ink; a drawing that draws its own legs. If the
film would be the same in another medium, the medium is only a costume.

**Start from the nearest look** and swap what differs: `"style": { "look": "sketchbook", "mix": { "medium": "own", "type": "cut-out" } }`. With
`"medium": "own"` the checks judge only what holds in every style: words can be read, stand out and stay in the frame, nothing flashes, and a
moment is drawn the same way twice.

**Rules every medium shares in a scene:**

- What a hand moves or draws gets stepped time from **`held(now)`** (12 a second; `held(now, 8)` for slower). `now` holds still inside a frame, so
  motion blur never mixes two drawings. The camera gets plain `t`.
- Nothing a hand made is ever quite still: redraw it, nudge it, let the lamp breathe. A little.
- Draw it, don't filter it. Build the thing from its parts (stitches, dots, tubes) and light each part.
- Words that are not set in type (stitched, printed, cut out, standing in 3D) get a **`Said`** over them: it shows nothing, and tells the checks what they say
  and where, so they are read and timed like any other.

**Tools that exist.** Use them, mix them, or write your own next to them in the project:

### Drawn by hand (`mgs`)

```tsx
draw: ({ now, f }) => { const t = held(now); return (
  <Sketch w={f.w} h={f.h}>
    <Wash t={t} d="M300 400h600v300h-600Z" color="#E2452F" />
    <Stroke t={t} tool="marker" pts={[[280, 760], [960, 752], [1640, 764]]} drawn={prog(t, 0, 0.8, stroke)} />
    <Figure t={t} x={960} y={750} h={420} pose={act(t, [[0, POSES.stand], [1, POSES.think], [2.2, POSES.cheer]])} paper="#fff" />
  </Sketch>); }
```

- **Lines:** `Stroke` (tools `pen`, `marker`, `pencil`, `chalk`, `brush`; a path `d` or points `pts`; `drawn` 0 to 1 draws it on), `Wash` (colour that never
  quite fits its line), `Hatch` (shading), `box`, `circle`, `curve`, `walk` (points along a path).
- **Writing:** `Write` writes a line as you watch; `penAlong` is the pen's way, for `rub`.
- **Acting:** `Figure` takes a `Pose`: hands, feet and hips in heights of the figure, and a face. `act` goes from pose to pose with a gather, an
  overshoot and a settle; `step` walks or runs (`footfalls` gives the moments its feet land); `reach` puts a hand on something, `handAt` says where it is.
- **`bones(pose)`** gives the joints without the drawing, so the same actor can be flat ink (`taper` makes limbs with flesh on them), cut paper or clay.

### Liquid gloss and the lens (`mgs`)

- **Shine:** `Silk` (folds of wet colour from up to four brand colours), `Balls` (glossy, in and out of focus), `CutOut` (letters made of whatever you put
  behind them), `Shader` (your own fragment shader, in step with the film).
- **Lens:** `Flare`, `Leak`, `Split` (colour fringes), `Smear` (a whip), `Rush` (a crash zoom), `handheld`. Each takes one strength: drive it from the hit.
- **`wide(text, style)`** measures type as the page sets it: `size = 1700 / wide(text, style) * 100` fills the frame and never runs off it.
- **`Pour`** is a wet sheet of it that runs down over the picture in drips (`level` 0 to 1): a way from any style into this one.

### Printed (`mgs`)

```tsx
<Stock w={f.w} h={f.h} seed={n}>
  <Pass ink="#FFC400" off={misprint(n, 0)}><svg>{/* black prints, white is knocked out */}</svg></Pass>
  <Pass ink="#FF4B70" off={misprint(n, 1)}><Dots w={f.w} h={f.h} angle={22} tone={(x, y) => y} /></Pass>
</Stock>
```

- Inks multiply: plan the overlaps, and knock light inks out from under a colour that must stay clean. `to` inks a pass from one side to the other, and
  `Roller` is what does it. A new `seed` and `misprint` for each print, 12 a second, makes it printed animation.
- **`Torn`** is a sheet torn open from one place (`open`, px), its flaps curling towards us and whatever lies behind it showing through.

### Sewn (`mgs`)

```tsx
<Sewing w={f.w} h={f.h} cloth="#23395B" paint={(g) => {
  lay(g, satin('leaf', (q) => { q.beginPath(); q.ellipse(700, 500, 160, 60, -0.4, 0, 7); q.fill(); }, { angle: 0.5 }), { colour: '#7BC96F', when: (s) => s.x < edge });
  crossStitch(g, 'SEW IT', 960, 900, { colour: '#FBF3E0', drawn });
  needle(g, edge, 500, 0.3, 210);
}} />
```

- Everything is painted on one canvas in frame pixels. `satin` finds the stitches of any shape once, under the name you give it; `lay` sews those that are there
  yet (`when`), in a colour, under a light (`sun`). `stitch` is a single one, `running` a dashed line of them, `cord` a thread that lies loose or tight.
- `crossStitch` writes small words, `button` sews on a button, and `needle` is the steel one that does it: put it where the next stitch is.

### Made by hand on a table (`mgs/3d`)

- **Stuff:** `Made of="paper | card | wood | felt | cloth | clay | cotton | foil"` goes inside a `<mesh>` in place of a material. One unit is a few centimetres.
- **Shapes:** `Cut` (an outline or SVG path as card, its edge paler than its face), `Letters` (any font cut out, each letter hung or thrown by `each`), `Printed`
  (words on a card), `Rod` (sticks, tubes, limbs), `Thread`, `Puff` (cotton wool), `Flap` (a hinge: pop-ups, doors).
- **The set:** `Lamp` (one warm bulb with a soft shadow), `Macro` (a shallow lens, last in `<Three>`), `touch` and `flicker` (what a hand and a lamp do between
  photographs). Stars are small `meshBasicMaterial` discs on dark paper: holes with a lamp behind them.

### How each one sounds

A film of real objects can run on recorded sounds alone: read **Recorded sounds** in `mgs guide scenes`. What follows is for
films with a beat or a score written to picture.

**`"design": {}` in `music` turns this on.** New projects start with it. A film without it keeps the sound it was made with, so
opening an old film with a newer engine never changes how it sounds.

**Choose the action you want people to hear.** Let one contact, gesture or musical phrase lead. A background shape can
move quietly. Give a drawing its actual path, a lock its contact time and a heavy object its size. The engine uses
these events to play the material in either score. Custom code still needs `sound` or `cues` for actions to make sound.

The default follows the shot's medium. Choices are `ink`, `thread`, `print`, `craft`, `liquid`, `mechanical` and
`interface`. An `own` medium uses evidence in the shot such as cloth or a pencil, then falls back to the room.
For a new style, start with the closest action and tune it. For example, a miniature paper city with a heavy gate
could use this block in `video.json`.

```json
"music": {
  "score": "picture",
  "palette": "table",
  "design": { "character": "print", "body": 0.8, "detail": 1.25, "space": 0.5 }
}
```

On the gate shot, merge this into its `style`. The visual look stays in place.

```json
"style": {
  "palette": "stage",
  "design": { "character": "mechanical", "body": 1.4, "resonanceHz": 125, "decayMs": 60, "textureHz": 1500 }
}
```

Each field is optional. Shot settings override individual film settings, in a film that has `music.design`. `character: "auto"` restores inference.
`body` controls weight, `detail` controls texture, `focus` makes music dip for firm contacts and softens rapid repeats,
and `space` controls the room send. All four accept 0 to 2 and default to 1. A custom surface can set
`resonanceHz` (65–1200 before object size), `decayMs` (4–160, the time for resonance to fall to about 37%),
and `textureHz` (300–9000, the centre of the contact texture). The pitched note keeps its key.

Run `pnpm mgs soundtrack examples/six-ways -o mix.wav` for the stereo master and each shot's character and room.
Use `--json` for the controls. `--designed` lets you hear a film with the design on and `--original` with it off, and neither
changes the project. See [the listening guide](research/sound-design.md) for what to check.

With `"score": "picture"` a film is played on what belongs to its medium (`music.palette` overrides it): `studio` (low strings, a big room), `hall` (far and wide), `glow`
(a bright pad, good over a beat), `table` (no strings, small and dry), `stage` (a small wooden room), `cloth` (next to no room, the top taken off), `tape` (narrow,
warm, worn). Two sounds were made for these media: `strike` also takes `string` (plucked), `skin` (a drum), `paper`, `clay`, `bubble` and `tine` (a music box), and **`rub(from, to, 'marker', path)`** is one thing drawn over another (`pencil`, `marker`,
`chalk`, `brush`, `paper`, `cloth`): as loud and bright as it is fast, so a pen scratches exactly when you see it move.

### A film that changes style

Most films keep to one style. When the idea is the change itself, give each shot its own: `"style": { "look": "needlework" }` on the shot, with `colours` where it
has inks of its own. Its pictures, its sounds and its checks follow it. Then:

- **One thing stays the same** in all of them: the same character, in the same proportions, doing the same small thing. Keep its measures in one file that every
  scene imports, and let each scene export the character and its ground, so another shot can show several styles at once.
- **Something in the picture causes every change.** A line pulled out of a drawing is the thread that gets sewn; a roller prints over the cloth; a fist comes
  through the paper; paint pours down over the set. No dissolves.
- **Each style has a job** in the story that only it can do, and is judged by its own rules: what is drawn is funny, what is machined is precise.
- **One tune, in every style's own material.** A shot's sounds are played in its own room, and the room changes with the cut. A picture made of several styles
  gives each sound its room: `strike(t, 'string', { semi: 7, room: 'cloth' })`.
- **The styles differ in loudness too.** In a scene's `music`: `beat: 'driving'` puts drums and bass under this shot only (`beatTo` stops them dead), `fader: [[0, 0.7],
  [3, 1]]` sets it against the others, `hush` is silence. `mgs hear` shows the whole film; look for one summit, and a real silence before it.

### Letting a model write a scene

A small local model can write scenes like these when it is told exactly what exists and exactly what is wrong. Put the film into words first, in `direction.md`:
what holds for all of it, then one part per shot, `### 2. \`sew\`, 18 beats (9 s). Thread on cloth`, with a table of when, seen and heard. Then:

- `mgs outline <project>` has the model write `video.json` from it.
- `mgs write <project> <shot>` has it write that shot's scene. It gets the direction, the exact tools of the medium with a finished example on another subject, and
  the film's other files. What it writes is type-checked, run and drawn; what is wrong goes back to it in words, and when nothing is, it sees its own frames beside
  the direction and may improve them. Every version is kept in `written/<shot>/`.
- `--notes "..."` is the director's word on the last version. Say what is wrong on screen, and the cause if you can find it; not what to type. Few points, the worst
  first. When a scene gets worse with each correction, go back to its best version in `written/` and ask for less.
- Say everything the film shares in the direction: its key (major or minor), its measures, what each scene hands to the next.

## Craft rules

Most of these come from [HyperFrames](https://github.com/heygen-com/hyperframes)' guides (Apache-2.0), which measured them on
finished films. Break one on purpose, not by accident.

- **A title arrives, then stands still** until it leaves. No slow zoom or drift. The motion moves on to something else.
- **Vary the entrance** (`enter`: rise, blur, ink, waterfall, slam). The same one everywhere looks generated.
- **The cut lands in mid-motion.** What leaves and what arrives move the same way at the same speed: `leave` before the cut,
  `arrive` after it. Growing is answered by growing, shrinking by shrinking. Built-in shots do this on their own at every cut; a scene
  moves its own content (it paints its own ground), or says `seams: 'engine'` to have the engine move all of it.
- **Every object becomes the next thing.** A button grows into a background; a number on the page becomes the giant number.
- **The product works on screen,** close up: at least 1.6 times its real size, text 26 px or more. A camera moving over a still
  screenshot isn't the product doing something.
- **The pointer is big** (`Hand`), comes in from outside the frame, and its click causes the next thing on the same frame.
- **A short gap before the payoff,** 0.3 to 0.75 s, in picture and music. Then the biggest moment of the film, once, 60 to 80%
  of the way in.
- **Titles:** at most 6 words a line, one line at a time, no full stop. Time to read: 0.3 s a word plus 0.5 s.
- **Sounds have a cause on screen.** Few and exact. Recordings beat computer tones.
- **Nothing on screen for over 3 s without a change.** If a shot has time left, it needs more story, not a floating loop.

## Colour

Colour belongs to the film's look ([research/looks.md](research/looks.md)). The 32 films the owner set as the bar spend colour
in very different ways: most keep a neutral world and spend colour in small accents (AirPods, Linear, OP-1), but colour blocks
(Superlist, Arc Max), gradient fields in the brand's own colours (Lovable) and neon light on black (Framer) are in the bar
too. So `mgs check` holds a film to its look's world, and these are **errors**, so the film is not rendered:

- **Vivid colour filling the frame** (over 40% of it) for more of the film than the world allows: a gallery 10%, ink 12%, a
  tinted dark 25%, neon 35%, colour block 60%, a gradient field 75% (the end card is free).
- **A gradient through hues the brand doesn't own**, in scene code or in any frame. In the gradient and neon worlds a gradient
  through the brand's primary and accent and the hues between them is the look; in every other world, go from light to dark
  in one hue (`tint(c.primary, c.ink, 0.4)`).
- **A slop palette**, in every look: electric violet with a neon accent, or an ink or paper that is a colour rather than a
  neutral. Unless `brand.json` has `"owned": true` (the company's own published colours), which turns the palette rules into
  warnings.

In a scene: draw on the world's grounds (`c.paper`, `c.ink`, `c.primary`), and spend colour the way the look's films do
(`mgs looks` names them).

## Every format

Scenes get `f` and `wide`. Keep one table of positions per format at the top of a scene and pick one with `wide`; draw the
same story in both. In 9:16 text must stay inside `f.safe` (above y 1248): the bottom of the frame belongs to the apps' buttons,
but pictures may run under them. `mgs check` and `mgs sheet --format 9:16` cover the vertical version.

## The rules

- **`draw` depends only on the time it's given.** Frames are drawn in any order, by several browsers at once. Clocks, random
  numbers, timers and the network throw an error. For fixed variety use `rand(n)`.
- **Use `now`, not `t`, for things that change without moving**, like digits, and for anything stepped (`held(now)`). Otherwise motion blur mixes
  two numbers, or two drawings.
- **Imports:** `mgs`, `react` (no state, no effects) and files in the project folder. SVG, PNG and JPG files can be imported too.
- **No markers needed.** The engine finds everything that moves and adds motion blur. The checker finds every text.
- **Text that's part of a picture** (a mock file, a chart label) goes into `<Scenery>`, so the reading checks skip it.
- **Marks inside a word take `currentColor`.** To see what lies behind the letters, the check makes `color` transparent; a caret,
  an icon or a pair of eyes standing in for letters vanishes with them only if its fill or background is `currentColor` (set
  its colour with `color`). Anything else in the word's box counts as background.
- **Measure text in the page, not on a canvas:** `wide(text, style)`. A canvas can't set a variable font's axes, so `measureText` is wrong for
  Fraunces at its optical sizes (opsz 36 runs about a tenth wider than the canvas measures) and for any `fontVariationSettings`.

## What `draw` gets

| | |
|---|---|
| `t`, `now` | seconds since the shot began; `now` holds still for a whole frame |
| `b(n)` | the second of beat n in this shot; `len` is its length |
| `f`, `wide` | the canvas: `f.w`, `f.h` (1920 x 1080 in 16:9, 1080 x 1920 in 9:16, 1080 x 1080 in 1:1, 1080 x 1350 in 4:5), `f.safe`, `f.minText`; `wide` is true in 16:9 |
| `c`, `brand`, `screens` | brand colours (`c.primary`, `c.accent`, `c.ink`, `c.paper`), the brand, and the captured product screens |

A scene is `scene({ draw, cues?, sound?, music? })`. `cues` returns sounds: `{ kind, at, gain?, x?, step? }` (`x` 0 left to 1 right).
`music` returns `{ energy?: [at, level][], hush?: [from, to][], silence?: [from, to][], home?: at, final?: at }`. Times are seconds into the shot.

`Title` takes `lines` (a string, or a list of lines, with `*stars*` for emphasis), a box (`x`, `y`, `w`, `h`), `size` (the
largest it may be; it shrinks to fit), `t`, `at` (when it arrives, or one time per line), `out` (when it leaves), `enter` (`rise`,
`blur`, `ink`, `waterfall` or `slam`), `by` (`word` or `letter`), `align`, `valign`, `color`, `em` (the emphasis colour), and
`weight`. Text is checked against the safe area at the size it ends up, so give the box room in 9:16.

## The toolkit

- **Time:** `prog(t, at, seconds, ease.move)` from 0 to 1, `keys(t, [[0, 10], [1, 50]])`, `pop('saas')`, `lerp`, `clamp`. Easings:
  `enter`, `expo`, `exit`, `move`, `camera`, `pop`, `linear`.
- **Moves:** `spring(seconds, damping)`, `nudge` (slow, fast, slow), `land` (glides its last pixels), `leave` and `arrive` (left,
  right, up, down, push, pull, whip), `press(t, at)`.
- **Type:** `Title` fits its box and arrives by word or letter in one of five ways. `Text` is one plain line.
- **Product:** `Product` is the whole window, and can swap to another screen region by region. `Piece` is one region on its own.
  `regionRect` says where a region is. `Hand` is a large pointer with a path and clicks. `screen.texts` says where every text on
  the page is, so a live copy can take over from the picture.
- **Camera:** `cameraPath(t, start, stops)` goes from stop to stop with straight zooms; `onScreen` says where a world point lands.
  `PageText` draws a text of a captured screen live, exactly where the picture has it, so the camera can dive far into it.
- **Frame:** `Fill`, `Camera`, `Flood` (a circle of colour opening from a point), `rounded` (a line through points), `Svg`,
  `Logo`, `tint`, `contrast`.
- **Sounds:** `whoosh`, `swish`, `click`, `pop`, `tick`, `riser`, `impact`, `chime`, `confirm`, `bloom`, `note` (climbs with `step`),
  `alert`, `drop` (falls with `step`). `at` is when the sound is loudest.
- **Sound from the picture** (with `"score": "picture"`): `strike`, `air`, `glow`, `tone`, `notches`, `hit`, `gather`; see
  [A score written to picture](#a-score-written-to-picture).
- **Music:** `energy` (0 sparse to 4 full, over time), `hush` (pause the backing on a beat, or everything on a picture score), `silence` (pause all audio), `home` (land the home chord on a downbeat) and
  `final` (the last chord, at the end of the video).

## 2D or 3D: how to choose

A film mixes both, shot by shot. The model making it decides, by these rules:

- **3D where depth tells something:** the product as an object (a phone or laptop with the real screen: the `device` shot), the
  logo as an object at the end (`end-card` with `"look": "3d"`), or a custom scene whose idea is physical: pieces that fall,
  stack, lock or open.
- **2D for everything read or explained:** headlines (`statement`), clicks and zooms in the product (`ui`), numbers (`metric`),
  code, diagrams and charts. Type stays 2D even over a 3D layer: it's sharper, and the reading checks can see it.
- **Few 3D moments, and big ones:** usually one or two shots in a 20-35 s film, the hero look and the logo. 3D everywhere stops
  feeling special and renders 3 to 5 times slower; the checker warns when built-in 3D fills over half the film.
- **Hand over cleanly:** cut or push into and out of 3D shots; keep the same backdrop colour on both sides of the cut, so the
  move into depth reads as the same world.
- **No 3D for its own sake:** if the shot would say the same thing flat, make it flat.

Example: [`examples/tallyport-mixed`](../examples/tallyport-mixed/brief.md) is the Tallyport film with a 3D laptop for the
product's hero look and a 3D logo tile; the rest stays 2D.

## 3D

`import { Three, ... } from 'mgs/3d'` puts a 3D layer in a scene: three.js through React Three Fiber, set from `t` like the
rest. It's transparent, so a DOM backdrop can sit under it and type over it, which stays sharp and checked. What it gives:

- **The layer:** `<Three f={f} t={t}>` with React Three Fiber elements inside (`<mesh>`, lights, `<PerspectiveCamera makeDefault>`).
  Nothing runs on its own clock; a frame looks the same whenever it's drawn.
- **Studio light:** `Environment` with `Lightformer`s (soft boxes, strips, rings) makes reflections without any files; move a
  narrow strip across for a highlight that runs over glass and metal. Add a key `directionalLight` so brand colours read true.
- **Materials:** `meshPhysicalMaterial` (clearcoat plastic, metal, glass), `MeshTransmissionMaterial`.
- **Props:** `Studio` (the light, with a highlight that sweeps), `Phone` and `Laptop` (with a captured screen), `LogoTile` (the
  brand's logo raised on a tile), `phoneSize`, `laptopSize`.
- **Helpers:** `screenTexture(screens.x)` (a captured screen as one texture, for a 3D phone or monitor), `picture(key)`,
  `roundedRect`, `roundedPlane` (a screen-shaped plane), `gradient` (a backdrop), `memo` (build a geometry once, not every frame),
  `RoundedBox`, `Center`, `ContactShadows`, and a `shadowMaterial` plane just behind things for a soft drop shadow.
- **Effects:** `EffectComposer` with `DepthOfField`, `Bloom`, `N8AO`, `Vignette`, and `<ToneMapping mode={TONE.neutral} />`,
  which keeps brand colours true. Use `multisampling={4}`: 8 runs a laptop GPU out of memory when two browsers render at once.
- **Checks and blur see it:** each mesh's place on the screen is mirrored as a hidden element, so the checker counts 3D movement
  and the renderer gives it motion blur.

Text belongs in the DOM over the layer, not in 3D, so the reading checks keep working. Example: [`examples/even-3d`](../examples/even-3d/brief.md).

## The asset library

Free assets from the internet, fetched the first time a project uses them and kept in the cache: 3D models (glTF, made in
Blender and other tools), HDRI light, physical materials, icons, open fonts and GLSL shader code. Only what may be sold is
offered: CC0, MIT, Apache, BSD, ISC and OFL, and CC-BY with a credit. Sources: Poly Haven, ambientCG, the Khronos glTF
samples, Iconify, Fontsource and webgl-noise.

1. Find: `mgs library "office chair" --kind model` (kinds: `model`, `hdri`, `material`, `icon`, `font`, `glsl`).
2. Add: `mgs use <project> polyhaven:model/ArmChair_01 --as chair` fetches it, checks its licence, and names it in the
   project's `assets.json` (the lock file records exactly what was fetched). Add `@2k` to a reference for more detail.
3. Use it in a scene, by its name:
   - `mgs/3d`: `<Model name="chair" size={1.5} stand />` (fits its longest side to `size`, stands on the floor),
     `<Hdri name="studio" />` (light and reflections; `background` to see it), and a material inside a mesh:
     `<mesh><boxGeometry /><Material name="wood" repeat={2} /></mesh>`.
     A prop the project made (see "Making 3D props") goes in the same way: `<Prop name="trophy" size={2} stand />`.
   - `mgs`: `<Icon name="rocket" size={96} color={c.accent} />`, any added font by its family (`<Title font="Space Grotesk">`),
     and `glsl('noise')`, the source of shader functions to put in a `ShaderMaterial` (webgl-noise gives `snoise(vec3)`).
4. `mgs assets <project>` lists what a project uses and the credits a video owes; put those in the post's description.

**Look before you use:** a free licence covers copyright, not trademarks. Some models copy real products (a camera may carry
its maker's name), and the films must show no real brands, so look at a model in a still before keeping it. A model that has
no glTF, or a source that is down, gives a clear error: pick another.

## Making 3D props

When the library has no model of what a film needs (the product as an object, a symbol of the idea, an icon in 3D), make a
prop: `props/<name>.json`, a list of simple parts with soft edges, each with a material preset and a brand colour. You fill
in numbers; every number is checked, and the result always looks finished.

**The way to work**

1. `mgs library <words> --kind model` first: a real model may already exist.
2. `mgs props` lists the templates. Pick the closest: `mgs prop <project> <name> --from <template>`.
3. Change it: colours (brand roles), text, sizes; add or remove parts. Keep its proportions unless you have a reason.
4. Or ask a model: `mgs make <project> <name> --about "..."` writes a prop from one sentence. Any model works: weak ones get
   the guide and the schema, and a few rounds to fix what the checks find. Always follow it with `mgs look`.
5. `mgs look <project> <name>` and open the picture: eight views, one whole turn. Check every view. Fix, and look again.
6. Use it: a `prop` shot in video.json (`"move"`: turn, spin, rise, float or drop), or `<Prop name="..." size={2} />` in a scene.

**What makes a prop look made by a studio**

1. **Soft edges everywhere.** `round` 0.1 to 0.3 on boxes and cylinders, `bevel` 0.3 to 0.5 on shapes. Nothing sharp.
2. **Two or three colours.** The brand's primary for the body, the accent for one detail, then white, ink, chrome or gold.
   Use roles (`primary`, `accent`, `ink`, `paper`), not hex, so the prop follows the brand.
3. **One main material and one contrast.** A glossy body with a chrome or gold detail; soft or clay for a calm look; glass and
   glow sparingly.
4. **Chunky and simple.** Thick shapes (depth at least a sixth of the size), rounded and short: toy-like reads better at video
   size than realistic thinness.
5. **A few small details.** A rim, ridges around an edge (`around`), a row of dots or bolts (`repeat`), a label. Between 3 and
   30 parts.
6. **Parts touch.** Nothing floats, nothing is buried: let neighbours overlap by about 0.02. An `around` ring is centred on
   the part's `at`: put `at` at the centre of the surface the copies sit on, and its radius on that surface.
7. **Built around the middle.** y is up, the front faces +z (labels go on +z faces, 0.01 in front), the whole prop about 2
   units across, positions within ±2.
8. **Labels only on flat faces**, and only words the film needs: never the brand's name unless asked. On a round thing (a cup,
   a pot, a bottle), put a thin flat `box` plate on its front first and the label on the plate, or leave the label out.

**Recipes**

- Round things (cups, bottles, bulbs, vases, buttons, nose cones): `lathe`, 5 to 9 `[radius, height]` points from the bottom
  to the top. Start and end at radius 0 to close it; go up the outside and back down the inside for a rim with thickness.
- Flat icons (badges, coins, hearts, stars, logo marks): `shape` with depth and bevel; put a smaller shape in front of it
  (z = half the depth) for an emblem. Any outline is a `path` (SVG, about 100 wide, y down).
- Handles, cables, arches, shackles: `tube` through 3 to 7 points.
- Rings, rims, wheels, portholes: `torus`; `turn: [90, 0, 0]` stands it up facing the front.
- Rows (stars, bars, keys): `repeat`. Circles of details (gear teeth, coin ridges, bolts, fins): `around`.
- Writing on a thing: `label` on its front face.

## Recorded sounds

**Automatic product sound.** Set `"music":{"score":"auto","bpm":120}` in video.json. Import `foley` from
`mgs` and return events in your scene's `cues`, at the animation's own times. Name the recording if one of them is right:
**`mgs sounds` lists all 35 and says what each really is.** Otherwise describe the physical action in plain English and the
engine picks the nearest. Then run `mgs sounds <project>`: it says what every action really plays. Skip decorative cuts and text.

```ts
cues: () => [
  foley(0.35, 'small plastic button clicks in'),
  foley(0.42, 'motor spins up', { duration: 2.6, motion: [0, 0.65, 1, 1, 0.4, 0] }),
]
```

Give a continuing action a `duration` in seconds. Optional `motion` is speed or intensity at evenly spaced points in
that interval from 0 (stopped) to 1 (full). Other optional controls are `x` (left to right), `distance` (close to far),
`energy` (gentle to forceful), each 0 to 1, and `role` (`detail`, `hero` or `bed`). For JSON use
`style.foley` with `at` and `action` on each event. Use one action per event. Check `mgs soundtrack --json`
for choices and gaps. Keep silent objects out of the cue sheet. One cue per stop keeps a ratchet in sync.
If the scene already reports timed `strike` or `rub` gestures, auto can reuse their contact times, material and
speed. A directed physical cue sheet takes priority in its shot. Auto adds a low room bed unless the film already
has one. Use `foley(0, 'room.quiet', { gain: 0 })` to suppress it.

The matcher uses words and mechanisms. For a new product, describe what physically happens, including the
material and the type of sound when useful. It is a word matcher, in English only, so the check warns about two things: an action that
plays only the nearest recording there is ("car door slams" plays a washing machine door), and one that matches nothing and stays silent.
A film with no matches at all stops for review. Auto does not inspect pixels.

**Rendering and checking never go online.** `mgs sounds <project> --find` looks for the silent ones, in the public-domain PDSounds
archive and, with `--sources online`, among CC0 sounds on Wikimedia Commons. What it finds is kept in the project, in `sounds/found`, with its
licence and source, so the film sounds the same on every computer and next year. [How it looks](research/automatic-foley.md#find-a-missing-sound).

**Exact recordings.** Listen for what actually happens. Use `"music": {"score":"foley","bpm":120}` in video.json
for recordings alone. This mode ignores automatic swishes, generated tones, `sound()` synthesis and music. It needs recorded
cues. You can also add the same recorded actions to a `picture` or `beat` score. Keep the recording at its natural pitch.

Import `foley` from `mgs` in a custom scene. Return it in `cues`, using the same times that drive the drawing.
For example, for a mechanism that has three stops at unequal intervals, share one list of times with the motion.

```tsx
const stops = [0.48, 0.75, 1.04]
const travel = [0.22, 0.15, 0.18]
// inside scene({ ... })
cues: ({ len }) => [
  foley(0, 'room.quiet', { duration: len, gain: 0.65 }),
  ...stops.flatMap((at, i) => [
    foley(at - travel[i], 'washer.turn', { duration: travel[i], gain: 0.5, x: 0.62 }),
    foley(at, 'washer.detent', { gain: [0.9, 0.75, 0.95][i], x: 0.62 }),
  ]),
]
```

Some of the included field recordings (`mgs sounds` lists every one)

| Action | Play it when |
| --- | --- |
| `clock.tick` | A stepped clock hand advances. Use the same instant as the visible step. Alternating real takes. A smooth sweep needs no ticks. |
| `washer.turn` | Quiet handling texture over the actual turn. Give it the duration of the movement. Use one continuous cue if the hand turns through several positions in one motion. |
| `washer.detent` | A modern program selector settles. Five short variations. Place one at each visible index change. |
| `washer.ratchet` | A heavier, older mechanical program control steps. This is the original pair of selector recordings. |
| `washer.start` | A firm mechanical start switch latches. |
| `washer.door` | The loading door closes. |
| `washer.spin` | The drum starts turning. Set duration in seconds. |
| `room.quiet` | Very quiet indoor air, one long duration across the edit. Already attenuated. |
| `keyboard.key` | A physical key goes down and springs back. Use on presses, including deliberate spaces. |
| `bottle.pour` | A short pour from a bottle, with the air bubbling back in. |

`foley(at, action, { gain, x, distance, duration, take })` takes seconds into this shot. Position x and distance run
from 0 to 1. Distance 0 is a macro close-up, 1 is across the room. Gain 1 is normal. Duration is mainly for continuous
sounds. Take is a zero-based variation, automatic by default. For any shot type, a JSON alternative is
`"style":{"foley":[{"at":0.6,"action":"washer.start"}]}`. Use either form once for each event.
Keep room tone continuous across a camera cut. Frame a meaningful change with quiet. Avoid an effect on every word.

For a different product, add your recording in `sounds/` and a row in `sounds/manifest.json` with
`{"action":"camera.shutter","file":"shutter.wav","syncMs":23,"source":"own field session","licence":"own"}`.
Use the true source and licence. `syncMs` gives the exact contact in the file. Omit it for automatic onset detection.
Use `loop:true` for sustained textures. A named project recording takes priority over a bundled recording.
An unknown action stops the render so it can be corrected.

**Generic replacements**

`sounds/manifest.json` replaces our effects with recordings, kind by kind. Each entry names its source and licence. The engine trims
them, matches their loudness and puts their hit on the cue. If a file is missing, our own effect plays and the checker says so, so
a recording that may not be shared can stay out of git.

```json
[{ "kind": "pop", "file": "pop.wav", "gain": 1.2, "length": 0.5, "source": "where it's from", "licence": "CC0" }]
```

## A score written to picture

`"music": { "score": "picture", "key": "D minor" }` in video.json. There is no track and no beat: what moves, shines and touches on
screen makes every sound, over low strings. Use it for serious, precise, cinematic films; use the default (`"beat"`) when the film is cut
to a groove. Why, with measurements: [research/sound.md](research/sound.md).

Return sounds from `sound`, and give them **the function you draw with**, never a copy of its timing:

```tsx
const y = (t: number) => 0.8 - 0.5 * ease.move(clamp(t / 1.2));          // draws the ball
export default scene({
  sound: ({ len }) => [
    air(0, 1.2, (t) => [0.5, y(t)], { size: 0.3 }),                      // its own speed, as moving air
    strike(1.2, 'glass', { size: 0.3, force: 0.6, x: 0.5 }),             // it touches down, on a note of the chord
    tone(0, 1.4, { level: (t) => clamp(t * 5), pitch: (t) => 36 - 24 * y(t) }), // as high as it stands
    glow(1.2, len, (t) => light(t)),                                     // the chord opens as the light does
    notches(2, 3.5, angle, 15, 'steel'),                                 // a click every 15 degrees, as fast as it turns
    hit(4, 1, { build: 1.6, breath: 0.25 }),                             // gathers, stops everything, lands
  ],
  music: () => ({ chords: [[0, [0, 7, 12, 14]], [4, [0, 7, 12, 16, 19]]], energy: [[0, 1], [4, 4]] }),
  draw: ...
});
```

- **Materials:** glass, steel, wood, stone, plastic, felt (a soft hammer on a string), string (plucked), skin (a drum), paper, clay, bubble. Choose three
  or four for the film, the ones its picture is made of; `rub` draws one over another. `size` 0 (a bead)
  to 1 (a door) sets the pitch; `tone` counts up the chord from there; `semi` asks for an exact note above the key.
- **`x`** is 0 left to 1 right, **`z`** 0 near to 1 far: far things are quieter, darker and more of the room.
- **`chords`** are semitones above the key, bass first. Turn them where the story turns, and come home once, on the peak.
- **Look at it:** `mgs hear <project> -o sound.png` draws the sound under the film's own frames (its notes, its loudness, what made each
  sound) and names what numbers can find: a landing no louder than its build, a silence nobody asked for, a beat where there should be none.
- **`hush`** pauses everything on a picture score. With a beat or a recorded track, it leaves the foreground effects playing.
  Use `music: () => ({ silence: [[1.3, 1.5]] })` to pause the whole mix in either mode. `gather` builds towards a later `hit`.

## Recorded music

Instead of our own music, a video can use a recorded track: `"music": { "bpm": 120, "track": "song.mp3" }` in video.json, and
an entry in `music/manifest.json` with its tempo, first downbeat, key, source and licence (CC0 only for now). The engine stretches it
to the video's tempo without changing its pitch, puts its downbeats on the video's, and follows the scenes' plan: quieter where they
ask for less, silent in their pauses, fading at the end. Our effects are tuned to its key.

## Look at it

Look at the motion, not just one frame a shot: most faults are in how things move and in the half second between two shots.

```bash
pnpm mgs check my-project --quick                          # 2 s, no browser: timing, reading time, structure. While writing
pnpm mgs storyboard my-project --strip 5                   # five frames across every shot, one row a shot: its motion
pnpm mgs storyboard my-project --strip 5 --shots demo,end  # only the shots you changed
pnpm mgs sheet my-project --cuts -o cuts.jpg               # every cut, 0.2 s either side
pnpm mgs sheet my-project --from 4 --to 5 --every 0.07 -o fast.jpg  # one fast moment, frame by frame
pnpm mgs check my-project                                  # the full check, before you finish: contrast, safe areas, clutter too
```

**How long things take.** Commands that draw frames start a browser: about 25 s on a quiet machine, more when the machine is
busy, and the first run in a project also photographs its screens, which can take a minute or two. `check --quick` draws
nothing and takes seconds. If your tool stops commands after two minutes, run the slow ones in the background and wait for
them. Never pipe them through `tail`, which hides everything until they end.

**What to look for in a strip:** does each shot arrive, hold and leave, or sit still for its last seconds (nothing should stay
unchanged for over 3 s)? Is the product big enough to read? Does the motion at the end of one row continue at the start of the
next (`mgs craft transition`)?
