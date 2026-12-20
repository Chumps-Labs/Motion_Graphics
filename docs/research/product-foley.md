# Recording the product in a motion ad

For a physical product, start with the object and the action. A moving second hand might step with a quartz motor or sweep continuously. A program selector can move through five stops while its indicator changes six times including its initial position. Those differences determine whether the film needs twelve ticks, five detents or no sound at all.

## How production teams approach it

- **Record the identity of the product.** In [Chiara Luzzana's work for Swatch](https://chiaraluzzana.com/work/swatch), model-specific samples and the sounds of manufacturing became musical material. Preserve a clean, recognizable version first. Let the mechanism establish rhythm before deciding whether the film needs music.
- **Isolate small sounds.** [Abbey Road's Vacheron Constantin session](https://www.abbeyroad.com/news/abbey-road-studios-record-some-of-the-worlds-rarest-watches-in-studio-two-2638) combined a microphone on the watch with sensitive low-noise microphones. For a new product, record several clean performances, then record the space separately. Keep the sound just before the mechanism engages and enough of the decay after it.
- **Perform distinct layers.** In [Fonic's Chipotle spots](https://fonic.co.uk/press-releases/how-fonic-sound-design-used-their-sound-knowledge-to-help-bring-chipotles-award-winning-adverts-to-life/), recorded movement and the rhythm of closing windows gave stylised animation physical weight. Separate continuous activity, a foreground contact and its release. Let them share timing when they belong to the same movement. Avoid a second hit if the recording already contains both press and release.
- **Change perspective across the cut.** [Foley artist Ronnie van der Veer describes the mixer changing microphone perspective](https://www.euronews.com/2023/07/31/movie-magic-how-foley-artists-create-the-sounds-behind-your-favourite-films). Here, a single take can move back through attenuation, treble loss and a quiet early reflection. This approximates perspective with one recording. Where a client provides separate microphones, name the close and wide recordings separately.
- **Listen for the story with the monitor off.** [David Kamp discusses building from silence and balancing Foley and music](https://www.shortoftheweek.com/news/the-importance-of-sound-david-kamp/). Check that the action remains identifiable, that pauses have a purpose and that the final reveal earns any added sound.

## How to spot a film

1. Make a list of visible state changes. Use the same values in the drawing and the sound cues. A resting selector stays quiet. For a spinning drum, place one continuous recording at motor start and let it survive the cut.
2. Audition the recording against the object. A sound title can mislead. The recording called *washmachine start* is described by its recordist as an AEG door closing, so it is assigned to `washer.door`. The start button comes from a separate washer setup recording. The button excerpt ends before the appliance's confirmation melody.
3. Mark the contact inside the file. For a latch, mark the point of engagement. For a clock, mark the small mechanical impulse that reads as a step. Preserve the sound leading up to it. The mixer subtracts that offset from the visual event time. Repeats cycle through takes of the same action at the original speed.
4. Shape the edit. Keep a quiet bed through the cut. Pull the close-up back when the lens widens. Layer only what belongs to the action. Avoid playing a sound for an editorial camera move unless the brief calls for it.
5. Render the [recorded score](../scenes.md#recorded-sounds) on its own. Use `mgs soundtrack <project> -o mix.wav --json` to inspect the event, source file, sync offset, gain and distance. Listen at low volume, in mono, and with the picture. Check the encoded MP4. Our working target for a sparse Foley commercial is −20 LUFS with true peak below −1 dBTP. This is an engineering choice for these mixes.
6. For a client product, capture its own selector, casing, latch and motor. Add a row per take to `sounds/manifest.json`. A project recording of a specific action supersedes its library version. Unknown actions stop with a diagnostic. Generic effects and musical cues remain available in other score modes.

## Source ledger

The [machine-readable manifest](../../packages/engine/assets/foley/manifest.json) contains the original URLs, licence declarations, cut regions and sample offsets. The Freesound excerpts derive from the publicly available high-quality Ogg copies. All edits are mono 48 kHz PCM16. Converting an existing compressed recording to PCM preserves the edited waveform and does not restore lost detail.

| Action | Recording | Use in this library |
| --- | --- | --- |
| `clock.tick` | [natalie, Clock ticking](https://commons.wikimedia.org/wiki/File:Clock_ticking.ogg), public domain | Eight consecutive impulses from one close recording of a plastic clock, high-passed to reduce the knock of the case. |
| `washer.detent` | [samplecat, washmachine regulate](https://freesound.org/people/samplecat/sounds/11575/) and [binxa, washer controls](https://freesound.org/people/binxa/sounds/595829/), both CC0, with [stephan, metal rotary knob](https://commons.wikimedia.org/wiki/File:Metal_rotary_knob.ogg), public domain | Five edited combinations of a short washer control contact, a damped oven selector and the light return of an appliance control. |
| `washer.turn` | [binxa, Setting Up Washing Machine](https://freesound.org/people/binxa/sounds/595829/), CC0 | Five handling textures, shaped by the duration of visible travel. |
| `washer.ratchet` | [samplecat, washmachine regulate](https://freesound.org/people/samplecat/sounds/11575/), CC0 | The original two heavier program control contacts. |
| `washer.start` | [binxa, Setting Up Washing Machine](https://freesound.org/people/binxa/sounds/595829/), CC0 | A washer control press and release, used as the start key. The recordist did not identify the individual button. |
| `washer.door` | [samplecat, washmachine start](https://freesound.org/people/samplecat/sounds/11576/), CC0 | The earlier contact leads into the door catching. |
| `washer.spin` | [afnan808, washing machine Slow Spin](https://freesound.org/people/afnan808/sounds/384119/), CC0 | Drum motion and load movement. |
| `room.quiet` | [kyles, room tone small space quiet](https://freesound.org/people/kyles/sounds/637808/), CC0 | Low-level ambience with a crossfade for long shots. |
| `keyboard.key` | [teto_yasha, Typing hunt and peck](https://commons.wikimedia.org/wiki/File:Typing_hunt_and_peck.ogg), public domain | Four key presses including natural returns. |
| `bottle.pour` | [stephan, Pouring water bottles](https://commons.wikimedia.org/wiki/File:Pouring_water_bottles.ogg), public domain | Two short bottle pours. |

## Blind briefs

Two separate agents received independent product briefs, the engine location and access to the guide. Neither received the earlier discussion, an existing film or instructions specifying the sound cues. Both chose the recorded score. The 12-second clock uses a tick at each 0.4-second offset into the second. The 13-second washer uses five selector detents, a control press and a slow spin. Both keep a quiet room underneath the action. These are two checks of how easily a creator can find and use the workflow. The recordings are representative references for fictional products.
