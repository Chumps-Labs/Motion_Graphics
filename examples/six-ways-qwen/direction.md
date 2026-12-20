# Launch it

A launch film for Chumps Motion. 16:9, 1920 x 1080, 30 frames a second, 120 beats a minute (a beat is 0.5 s). About 85 seconds.

Chumps Motion makes launch films in any style you can name. This film proves it by doing it: one character goes through six styles, and each
style gives it one thing a launch needs.

## The idea

A launch needs a plan, a mission patch, a poster, a rocket, fuel and an engine. People draw plans, sew patches, print posters, build rockets, pour
fuel and machine engines. So the film changes its style six times, and every change has a reason.

The words are orders, one a style: **Draw it. Sew it. Print it. Build it. Pour it. Machine it.** Then **LAUNCH**, which has six letters, one for each.

## The character: the Thing

The Thing is whatever you made: an app window with two big eyes on its top edge and six chart bars inside. The bars look like a toothy grin. The two
eyes are the Chumps logo, and at the end they are all that is left.

It has the same shape in every style; only what it is made of changes. Measure everything in `w`, the width of its window. `(x, y)` is the middle of the window.

| Part | Where | Size |
|---|---|---|
| Window | a rounded rectangle, its middle at (x, y) | w wide, 0.6w high, corners 0.07w |
| Eyes | two circles, their middles at x - 0.137w and x + 0.137w, both at y - 0.285w (so they sit on the top edge, half above it) | radius 0.15w; the right eye lies in front of the left |
| Pupils | a dark circle in each eye, moved by `look` (x right, y down, -1 to 1) times 0.066w | radius 0.078w |
| Bars | six, standing on a line at y + 0.24w. Bar i (0 to 5) has its middle at x - 0.5w + w * (i + 0.5) / 6 | 0.1w wide; full heights 0.144, 0.223, 0.18, 0.31, 0.26, 0.36 times w |
| Fins (only once it is a rocket) | a triangle on each side: from the window's side at y, out to 0.15w beyond it at y + 0.37w, back to the side at y + 0.28w | |

It acts with three things only: where it looks, its eyelids, and its bars. Bars at 0.2 of their height is a closed mouth; full height is singing.

## The tune

The film is in F major. The six bars are six notes of it. The Thing sings by raising its bars one after another, left to right:

| bar | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| note (semitones above F) | 0 | 4 | 2 | 9 | 7 | 12 |
| when, in seconds from the start of the tune | 0 | 0.25 | 0.5 | 0.75 | 1.0 | 1.5 |

Every style plays this same tune on its own materials, exactly when you see each bar move. That is how the sound changes with the style and the film stays one
piece of music.

Played backwards (bars 5, 4, 3, 2, 1, 0: notes 12, 7, 9, 2, 4, 0) it is the **answer**, which comes home to F. The film holds the answer back: in "Build it" it
starts and stops one note short, with a joke. It is finished once, at the launch. That last note is the lift-off.

## Rules for every shot

- **One thing at a time.** One line of words, short, never over the Thing's face.
- **Each style is made properly:** its edges, its light, its hand. Drawn and handmade things change 12 times a second; the camera is smooth.
- **Nothing is heard that is not seen.** Every sound belongs to something that moves, touches or lights up, in that style's materials.
- **Silence is a tool.** The quiet moments are in the tables. Keep them really quiet.
- **Hand over on purpose.** The end of each shot causes the next one. Never a fade.

## The shots

### 0. `open`, 6 beats (3 s). All six styles at once

One Thing, head on, very large: w = 1200, middle at (960, 610). The frame is cut into six upright strips, one for each bar; the cuts are at x = 560, 760, 960, 1160
and 1360. Each strip is a different style, with its own ground: ink, thread, print, card, gloss, steel, left to right. The face runs straight across all six.

| s | seen | heard |
|---|---|---|
| 0.0 | the whole face is there in the first frame, mouth closed, looking at us | nothing |
| 0.15 to 1.65 | it sings the tune. Its eyes follow the bars | each note in its own strip's material: plucked string, needle drum, wood, music box, wet glass, steel |
| 2.0 | it blinks, all six styles together | a small click |
| 2.2 to 3.0 | it looks up, as if something big were coming | something gathers, and is cut off. Silence |

### 1. `draw`, 24 beats (12 s). Ink on white paper

Black pen on off-white (#FBFAF5), and one red (#E2452F) for the pencil only. A stick figure, the Maker, is you.

| s | seen | heard |
|---|---|---|
| 0.0 to 0.4 | empty paper | silence |
| 0.4 to 2.4 | a pen line runs along the ground, and the Maker walks in from the left pushing an empty window (no eyes, no bars; w = 520) | the pen; two plucked low strings for the feet |
| 2.4 | it is in place, right of the middle. The Maker lets go | a wooden thud |
| 2.7 to 3.6 | written at the top: **You made a thing.** | the pen, letter by letter |
| 3.8 to 4.6 | they both just stand there. The Maker looks at it, then at us, and shrugs | silence |
| 4.7 | an idea. The words change to **Draw it.** | a small pop; the pen |
| 5.0 to 6.2 | with a red pencil the Maker draws two eyes on it: circle, circle, dot, dot | the pencil; a bubble for each dot |
| 6.5 | the eyes blink. It is alive, and looks at the Maker, who jumps | two quick strings |
| 7.0 to 8.5 | the Maker draws its six bars, one stroke on each note of the tune | the tune, plucked, with a pencil scratch on every note |
| 8.9 to 10.4 | it sings the tune by itself, hopping on each note. The Maker cheers | the tune again, brighter |
| 10.6 | a steel needle, which does not belong here, comes in from the right, and takes hold of the loose end of the ground line | a tiny steel ring |
| 10.9 to 12.0 | it pulls. The whole drawing was one line, and it runs out of the frame to the right until only a straight, tight line is left across the paper at y = 560 | a rub that rises with the pull, ending in one low plucked string on the cut |

### 2. `sew`, 18 beats (9 s). Thread on cloth

A mission patch, sewn on dark green cloth (#1D4236) in lime (#CBF53A) and cream (#FBF3E0) thread.

| s | seen | heard |
|---|---|---|
| 0.0 | the tight line is now lime thread on cloth, at the same place (y = 560), trembling | the low string rings on |
| 0.5 to 1.5 | the needle sews along it, a running stitch from left to right | a small drum for every stitch, faster and faster |
| 1.2 to 2.2 | below, with its top at y = 925, cross by cross: **SEW IT** | small taps |
| 1.5 to 3.4 | from that line a round patch grows, up and down, row by row: a thick lime ring 740 across, its middle at (960, 500), and the Thing inside it (w = 500, its middle at (960, 530)), its window filled with cream stitches | thread drawn through cloth; low strings climbing with the rows |
| 3.5 to 5.0 | its six bars are sewn in dark green, one on each note of the tune | the tune on tight low strings, a needle drum under each note |
| 5.3, 5.6 | two big cream buttons are put on for eyes, each with a dark button on top | a wooden click each |
| 6.0 to 7.6 | window light moves over the patch and the stitches answer in turn. The Thing looks around | soft glass notes as the light passes |
| 7.8 to 9.0 | it looks left. Something heavy is coming | a low rolling from the left |

### 3. `print`, 18 beats (9 s). Three inks on paper

A space poster on cream paper. Yellow #FFC400, pink #FF4B70, blue #1A37B4. Nothing else.

| s | seen | heard |
|---|---|---|
| 0.0 to 1.0 | a wide yellow roller crosses from left to right. Ahead of it is still the cloth with the patch; behind it is paper, printed yellow: a great sun and the body of the Thing | rolling; it stops at the right with a wooden clunk and one note |
| 1.3 to 2.1 | a pink roller comes back from right to left: a sky of dots, the bars | rolling, a clunk, a second note that clashes |
| 2.4 to 3.2 | a blue roller, left to right: outlines, pupils, stars, a small moon under it, and **PRINT IT.** Now it is a picture | rolling, a clunk, and a third note that makes it a chord |
| 3.6 to 6.0 | the press runs, every print is the next drawing, twelve a second: on its little moon the Thing crouches, then leaps and turns over in front of the sun. The inks change places on each note of the tune (at 4.5, 4.75, 5.0, 5.25, 5.5, 6.0) | the press as a drum kit: paper, wood, skin; the tune on wood |
| 6.0 to 6.6 | it hangs at the top of its leap | everything stops |
| 6.6 to 8.2 | it falls towards us, larger in every print, until its face fills the sheet | the press, faster; a falling whistle |
| 8.2, 8.6 | it knocks on the paper from behind, twice. The paper cracks in the middle | two paper thumps |

### 4. `build`, 24 beats (12 s). Cut card, on a table, at night

A small set under one warm lamp: a launch pad, a tower with six paper lamps, card hills, cotton clouds, a paper moon, a dark blue paper sky with pinhole stars. The
Thing is thick cream card with coral edges, teal bars, and paper googly eyes that wobble.

| s | seen | heard |
|---|---|---|
| 0.0 to 0.9 | the poster tears open from the middle and the Thing bursts through it, swinging on two threads: it is solid now. The rest of the sheet falls away | a long paper tear |
| 0.9 to 2.0 | it swings, and is set down on the pad. Its eyes go on wobbling | air; wood on wood |
| 2.2 to 3.2 | cut-out letters stand up along the front of the table: **Build it.** | a wooden tap for each |
| 3.2, 3.6, 4.0 | a fin swings in on a thread and sticks to its left side, then one to its right, then a foil nozzle below. It is a rocket | card clacks, a foil tick |
| 4.5 to 6.0 | its bars rise out of slots on the tune, and each one lights a lamp on the tower | the tune on a music box |
| 6.5 to 7.5 | countdown: the bars drop from right to left, and the lamps go out with them | the answer, one note short: 12, 7, 9, 2, 4 |
| 8.0 | the last bar shakes. *Pffft.* One small ball of cotton rolls out of the nozzle | a paper puff where the last note should be |
| 8.2 to 10.2 | nothing. A fin drops off and rocks to a stop. The Thing looks down at it, then up at us, and blinks | silence, and small wooden knocks |
| 10.4 | a fat drop of pink falls on its head. It looks up | a wet plop |
| 10.8 to 12.0 | glossy pink pours down the whole frame in long drips until nothing else is left | thick bubbles, and a note sliding down |

### 5. `pour`, 18 beats (9 s). Wet pink gloss

The loudest, fastest and brightest part. Hot pink and orange silk, white highlights, a lens that flares on the hits. There is a beat here. It comes back only once, in the ascent.

| s | seen | heard |
|---|---|---|
| 0.0 | it lands: the whole frame is moving pink silk. **POUR** fills the frame | the beat drops |
| 1.0 | **IT.** | on the beat |
| 2.0 to 3.5 | the Thing, round and shiny as a balloon, bounces on every beat. Its six bars are six tanks, and they fill with fuel one after another on the tune | the tune on wet glass over the beat |
| 4.0 to 5.5 | again, quicker and higher; glossy balls fly past the lens | the same, an octave up |
| 5.5 to 8.4 | it is full. It swells and shakes harder and harder, and we go closer and closer | everything rises |
| 8.4 to 8.6 | it holds its breath | nothing at all |
| 8.6 to 9.0 | the light goes out. Black | one deep, short thud |

### 6. `machine`, 20 beats (10 s). Steel and glass in the dark

Very slow, very exact, very quiet. Black, steel, black glass, and one colour of light, acid (#D7FF3A).

| s | seen | heard |
|---|---|---|
| 0.0 to 0.8 | black | silence |
| 0.8 to 3.0 | close up: one strip of light slides along steel edges. Small, below: **Machine it.** | a low chord that opens as the light does; slow air |
| 3.0 to 6.0 | six steel bars come down into their slots, one on each note of the tune, at half speed (3.0, 3.5, 4.0, 4.5, 5.0, 6.0) | the tune in steel, in a huge room; a low thud under the last one |
| 6.4 | two dark lenses turn and lock into place | fine clicks as they turn |
| 7.0, 7.3 | the left one lights up in acid, then the right. They look at us | two glass notes a fifth apart: the logo's own sound |
| 7.6 to 10.0 | the camera draws back until the whole rocket stands before us, head on, steel fins and all: w = 1200, middle at (960, 610) | strings rise; the engine starts to hum |

### 7. `launch`, 8 beats (4 s). All six styles at once, again

The very same picture as `open`, the six strips, now with fins. The last frame of `machine` and the first of this one fit exactly.

| s | seen | heard |
|---|---|---|
| 0.0 to 1.5 | on each note of the tune a bar turns into a letter, each made of its own strip's material: **L A U N C H** | the tune, each note in its own material, over held strings |
| 2.0 to 3.0 | countdown: the letters drop from right to left, H C N U A | the answer: 12, 7, 9, 2, 4 |
| 3.0 to 4.0 | only the L is left. The eyes look at us, then up | a held breath. Silence |

### 8. `ascent`, 20 beats (10 s). Up through all six

The last note of the answer, home at last, is the lift-off. One shot: the Thing, w = 460, stays near the middle (960, 560) and the six worlds fall past behind it, one above
another. As the edge between two worlds passes over the Thing, it is remade in the next style from the top down.

| s | seen | heard |
|---|---|---|
| 0.0 | lift-off from the ink ground line on a scribbled flame; the Maker is blown over, then waves | the biggest landing of the film, on F; a roar, and the beat is back |
| 0.0 to 1.4 | ink sky: drawn clouds and birds | the tune, at double speed, on strings and pencil |
| 1.4 to 2.5 | thread: stitched clouds and stars on green | the same on tight strings and drum |
| 2.5 to 3.5 | print: the sun, dots | on wood and paper |
| 3.5 to 4.5 | card: cotton clouds, the moon, pinhole stars | on the music box |
| 4.5 to 5.4 | gloss: pink silk and balls | on wet glass |
| 5.4 to 6.0 | black space. Steel. The flame goes out | everything, then nothing: space is silent |
| 6.4 to 8.0 | it lets go of what it no longer needs, like a rocket: the fins drift off, then the six bars one after another, then the window turns away. Only the two eyes are left, unlit | a small, far steel click for each |
| 8.0 to 10.0 | the eyes float to the middle and stop | silence |

### 9. `logo`, 16 beats (8 s). Acid on black

| s | seen | heard |
|---|---|---|
| 0.3, 0.65 | the left eye lights up in acid, then the right | the two glass notes |
| 1.2, 1.4 | each pupil drops to its place in the logo, like a toy's | a small tick each |
| 1.9 | the eyes rise and the name comes in below: **chumps motion** | a quiet chord, home |
| 2.8 | **Launch films in any style you can name.** | nothing new |
| 3.6 | small: **Coming soon to Chumps Lab** | nothing new |
| to 8.0 | it stays. Near the end the eyes blink once | the chord fades to nothing |
