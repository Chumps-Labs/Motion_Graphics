# Sound and picture as one (2026-12-18)

Why this exists: the owner said our launch film's sound "feels like it's just background music for the motion graphics video. But it
should be like the audio and video are one, and the audio should have some intent behind it." This is what launch films actually do,
measured, what the people who score them say, what hearing research says about binding a sound to a sight, and what the engine now does.

## 1. Measured: two ways to score a film

The soundtracks of the 32 craft films ([motion.md](motion.md)) were fetched again (sound only), set against the cuts and the motion
already measured, and deleted. Tool: [`tools/research/sound.py`](../../tools/research/sound.py); numbers per film:
[`sound/sound.json`](sound/sound.json). "Chance" is the same test with the picture's times shifted around the film, 300 times.

The films fall into two groups by one number, how regular their onsets are (the peak of the onset autocorrelation between 60 and 180
BPM): **nine have no steady beat at all** (under 0.2) and 23 run on a track (0.25 to 0.86).

| Median (quartiles) | Written to picture, 9 films | On a track, 23 films | Our first launch film |
|---|---|---|---|
| Steady beat, 0 to 1 | 0.04 (0.03-0.10) | 0.50 (0.44-0.63) | **0.73** |
| Loudness range, LU | 11.3 (8.2-13.1) | 4.2 (3.0-6.8) | 6.0 |
| Deep hits a minute (20-60 Hz) | 16 (12-24) | 36 (15-47) | **82** |
| Cuts with a hit on them | 32% (27-33) | 23% (19-32) | **69%** |
| Sound level follows the speed of the picture, best band, r | 0.14 (0.11-0.32) | 0.12 (0.07-0.17) | 0.05, below chance |
| Last tenth of the film against its loudest | -15 dB | -5 dB | -4 dB |
| Loudness, LUFS | -14.8 (-17.7 to -12.6) | -15.2 (-16.4 to -12.8) | -14.1 |

Written to picture: MacBook Neo, Attio, DJI Osmo Pocket 3, Linear Agent, Linear Releases, Nothing Phone (1) and (3), Raycast Focus, and
the Linear spec film by Bhaskar. Sound follows motion most in Tesla Cybercab (r 0.36
in its best band), Nothing Phone (1) (0.34) and (3) (0.33), and Attio (0.32).

What it says:

1. **Ours was background music, measurably.** It had the steadiest beat of nearly all, a kick on every beat, a hit on seven cuts in ten,
   and no relation to what moved.
2. **More sync on cuts is not more craft.** Even the films scored to picture put a hit on one cut in three. The rest of the cuts go
   quietly, so the hits mean something.
3. **Deep notes are rare** where the score follows the picture, and they arrive with something big.
4. **The level travels**: up, down into a valley, up again, and it falls well away at the end. A track holds one level.

Limits: optical flow counts camera and compression noise as motion, so the follow numbers are low across the board and only compare films
with each other; nine films is a small group; nothing here says which way is better liked.

## 2. What the people who do it say

- Dan Mufson on the iPhone 16 Pro score: written "in lockstep with the story", in chapters, with percussion made from his father's clocks
  and a recorded marble for the one big impact; the opening motif returns at the end. [danmufson.com](https://www.danmufson.com/iphone-16-pro)
- Cypher (Figure F.03, Samsung, Verizon 5G): start from sounds that belong to the subject, then bend them without losing the link; a single
  chord moved up and down through one piece; one scale, so everything that overlaps agrees. [cypher.audio](https://www.cypher.audio/project/figure-f-03/)
- Kevin Pollard (Ventete helmet): "I've scored the light"; three or four good ingredients, given room; drums kept dry so the far, quiet
  sounds have somewhere to be. [kevinpollard.com](https://www.kevinpollard.com/projects/ventete/)
- Apple's "Start Up": every sound in the piece is a sound of the products. [oneclub.org](https://www.oneclub.org/awards/theoneshow/-award/44347/start-up-45-years-of-apple-sounds/)
- A big moment has three stages, and skipping one loses half of it: something gathers; 60 to 250 ms of nothing; then a hit made of layers
  (crack, body, material, low note), one job each, all on the same instant, and a tail. The low note is tuned to the music and stays in
  the middle; the music ducks 2 to 4 dB for it; the longest silence is saved for the biggest hit. [stradal-audio.com](https://stradal-audio.com/en/tutorials/sound-design/how-to-make-high-impact-sounds-for-movies-and-trailers/), [musicradar.com](https://www.musicradar.com/how-to/8-widescreen-cinematic-sound-design-tips)

## 3. What binds a sound to a sight

| Finding | So the engine | Source |
|---|---|---|
| High pitch goes with small, bright, high things; rising pitch is seen as rising motion, if it starts within about 100 ms | a thing's size sets its note; a line's height is its pitch; light opens overtones | [Spence 2011](https://link.springer.com/article/10.3758/s13414-010-0073-7) |
| Matching pairs fuse even when slightly out of time; mismatched ones come apart | every sound takes place, size, speed and material from what makes it | same |
| A growing image goes with growing loudness | nearer is louder, drier, brighter | same (Kitagawa & Ichihara 2002) |
| Sound and sight read as one event within roughly 100 ms before to 300 ms after | strikes sit on the exact contact, computed, not placed by hand | [Chen & Vroomen 2013](https://doi.org/10.3758/s13414-013-0475-4) |
| Moving air sounds at a pitch proportional to speed over thickness (Strouhal, about 0.2 v/d), and grows steeply with speed | `air` takes the object's own path | [Selfridge, Moffat & Reiss 2017](https://mdpi.com/2076-3417/7/11/1177) |
| We hear what a thing is made of by how fast its ring dies, whatever its shape | materials are a ring spacing and a damping | [Klatzky, Pai & Krotkov 2000](https://www.cs.ubc.ca/labs/lci/papers/docs2000/pai-KlaPai00.pdf) |

## 4. What the engine does now

`"music": { "score": "picture", "key": "D minor" }` writes the whole sound from the film instead of laying a track under it
(`packages/engine/src/sound/picture.ts`, `voices.ts`, `space.ts`). Scenes pass **the same functions they draw with**:

| In the scene | Heard |
|---|---|
| `strike(at, 'steel', { size, force, x, z })` | two things touch; tuned to the chord that is sounding |
| `air(from, to, path)` | the path's own speed, as moving air |
| `glow(from, to, level)` | the chord, opening its overtones as the light does |
| `tone(from, to, { level, pitch })` | one note as high as something stands |
| `notches(from, to, value, every, 'steel')` | a click each time an angle or a count passes a notch, as fast as it turns |
| `hit(at, weight, { build, breath })` | gather, hold the breath, land; `gather` promises without landing |
| `music: { chords, energy, hush, final }` | harmony that turns where the story does, over low strings |

Everything shares one room. A breath stops all of it, the room included. The mix is bent towards the tonal balance of the nine films
above and sits at -16 LUFS, so big moments keep their size. Built-in shots are translated too, so a film without scenes also works.
`"score": "beat"` (the default) is the other way, for looks that run on a track.

Not known: how it sounds to a person. The numbers find mistakes (a promise that landed, a camera nobody heard, a landing no louder than
its build: all found this way on the first film made with it); only the owner's ears judge.
