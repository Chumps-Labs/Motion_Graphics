# Designing sound for motion graphics

A useful first question when spotting a film is “What should I hear with my eyes closed?” Pick the action that carries each shot. Decide where the music leads, where a surface tells the story and where quiet will make the next event feel bigger.

## What working designers listen for

| Production | Practice | How to apply it here |
| --- | --- | --- |
| Motion graphics and title design | [Daruma Audio](https://motiondesign.school/blog/sound-design-by-daruma-audio/) describes combining ambience, performed Foley and designed layers to invent a convincing sound. | Give a contact a distinct attack, a surface that resonates underneath it and a short release. Set the space independently. |
| Character animation and handmade sets | [David Kamp](https://www.shortoftheweek.com/news/the-importance-of-sound-david-kamp/) describes working from silence, amplifying small details and tuning effects to work with the music. | Keep thread, drawing and clay close. Let the notes keep their pitch as a motif moves through different materials. |
| Fast typography and energetic animation | [Erik Aadahl](https://designingsound.org/2010/03/16/erik-aadahl-special-animation-sound-design-exclusive-interview/) discusses using effects as percussion and shaping movement into the hit. | Work backwards from the contact. Use a gesture whose speed follows the animation. Keep a rapid series of hits from competing with its first accent. |
| Cinematic CGI and product reveals | [XO3D's product film workflow](https://xo3d.co.uk/guides/sound-design-product-films/) connects music choice, tempo, the particular mechanism being shown and a pause ahead of a reveal. | Select the rhythm early. Put a catch just after the latch and give the reveal room to land. Use a pause only where the picture earns it. |
| Software demos | [Microsoft's historical interaction sound guidance](https://learn.microsoft.com/en-us/windows/win32/uxguide/vis-sound) advocates restraint and related sounds for related events. | Keep the click short, let confirmations share the key and leave incidental movements quiet. This is an analogy from UI design. |

Our [earlier analysis of 32 films](sound.md) found nine without a steady pulse and 23 built on a track. That work motivates keeping two scoring paths. The parameter values in this implementation are listening choices. The interviews informed the design, and the examples use existing project audio and local synthesis.

## What changed in the mixer

- A beat can change instrumentation, rhythmic spacing and the balance of drums, chords and lead notes with each material. A supplied song keeps its performance. Effects over it use the same material and room decisions as a picture score.
- A short resonating surface gives each contact weight. The release can be a second metal catch, a paper rebound, a gathering of fibres, a wooden knock or rising droplets. Motion drives the texture. A stationary path adds no continuous sound.
- On a firm strike, the score starts to move down 12 ms ahead of the contact, then comes back over roughly 80–230 ms according to size. Overlapping reductions use the strongest one. Both stereo channels move together.
- The room send and material can change independently. A cut away lets a previous room die away over up to 350 ms. A sound placed in its own room can share a frame with other materials.
- The mix uses a constant gain and a compensated lookahead limiter where needed. It measures both the 24-bit WAV and a 320 kb/s AAC encode at 48 kHz. Our working targets are −16 LUFS for picture, −14 LUFS for beat or recorded music and a true peak below −1 dBTP. Preserve peak headroom when the targets compete.

See [How each one sounds](../scenes.md#how-each-one-sounds) for shot and project settings. The engine uses timeline events. Custom footage with no declared contacts or motion paths needs a spotting pass. A new look can inherit a character, set its own surface and select a room.

## Review routine

```sh
pnpm mgs soundtrack examples/six-ways -o previous.wav
pnpm mgs soundtrack examples/six-ways --designed -o mix.wav --json
pnpm mgs hear examples/six-ways -o levels.png
```

Keep the picture, seed and listening level fixed. Switch at the same point in the phrase. The example films keep the sound they were made with, so `--designed` lets you hear the new treatment on them. The master stage is the same for both.

1. At 0:03, follow the pencil. Does it stop when the line stops? At 0:15, can you still follow the motif through the switch to cloth?
2. Listen to the transitions at 0:24, 0:33, 0:45 and 0:54. The press, set, liquid and machine should feel different even without a picture.
3. At 1:04, compare the launch with the moment before it. Listen for a clear landing, then check the logo at 1:18 for competing high notes.
4. Check the opening of `style-gloss` under the beat pause. The exposed notes should remain. Check fast repetitions in `tallyport` and audition quietly in mono for missing details.
5. Listen to the final encode on headphones and a small speaker. Numbers catch clipping, timing and level errors. The decision about whether a sound suits the shot still takes a listener.

## One gesture on four surfaces

For a quick sound study outside the six showcase looks, give four consecutive three-second shots the same eight cues.
Use a picture score, the `own` medium, a `table` palette and hard cuts. Each row describes the shot's `style.design`.
The labels describe intended impressions. They are synthetic variations.

| Impression | character | resonanceHz | decayMs | textureHz | body | detail | space |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Cork | craft | 165 | 14 | 800 | 1.6 | 0.65 | 0.1 |
| Porcelain | mechanical | 840 | 69 | 7400 | 1.15 | 0.35 | 1 |
| Plasma | liquid | 390 | 103 | 3200 | 1.05 | 1.7 | 1.75 |
| Steel | mechanical | 82 | 92 | 4100 | 2 | 1.6 | 0.65 |

```ts
cues: () => [
  { kind: 'tick', at: 0.12, gain: 0.65, x: 0.25 },
  { kind: 'click', at: 0.39, gain: 0.84, x: 0.25 },
  { kind: 'swish', at: 0.96, gain: 0.65, x: 0.52 },
  { kind: 'pop', at: 1.08, gain: 1, x: 0.79 },
  { kind: 'tick', at: 1.25, gain: 0.44, x: 0.76 },
  { kind: 'click', at: 1.67, gain: 0.7, x: 0.74 },
  { kind: 'click', at: 1.83, gain: 0.89, x: 0.65 },
  { kind: 'click', at: 2.17, gain: 1, x: 0.52 }
]
```

## Reference export checks

These are measurements, with `music.design` on, of the updated 16:9 audio paired with the existing showcase pictures. Each picture stream matched its source byte for byte. The largest difference between audio and video stream lengths was 0.67 ms. The Tallyport check used the current 29-second WAV.

| Example | Integrated LUFS | True peak dBTP |
| --- | ---: | ---: |
| Launch It, directed cut | −16.1 | −1.1 |
| Launch It, Qwen cut | −16.1 | −1.4 |
| Give It Legs | −16.2 | −1.5 |
| Pull One Thread | −16.0 | −2.4 |
| Twelve a Second | −16.0 | −3.1 |
| Once Upon a Launch | −16.2 | −1.6 |
| This One Does Not Whisper | −14.1 | −1.3 |
| Tallyport, WAV | −14.1 | −1.4 |
