// The scene spec, version 1: what an agent writes and the web app edits. One JSON file per video.
// It says what each shot shows and for how many beats. It never holds seconds, pixels, colours, fonts or easing:
// those come from the brand kit, the style and the shot types. What no shot type can show goes into a `custom` shot, whose
// picture is code in the project folder; the spec still says when it plays and what it's for.
import { z } from 'zod';
import { CAMERAS, CUTS, FONTS, LOOKS, MEDIA, PACES, SOUNDS, TEXTURES, TYPES, WORLDS } from './looks.ts';

export const SPEC_VERSION = 1 as const;

export const Format = z.enum(['16:9', '9:16', '1:1', '4:5']);
export type Format = z.infer<typeof Format>;

const id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'use lowercase letters, digits and dashes').describe('unique name of this shot');
const beats = z.int().min(2).max(48).describe('length in beats of the music; multiples of 4 put the next shot on a downbeat');
const copy = (max: number, what: string) => z.string().min(1).max(max).describe(`${what}. Put *stars* around words to emphasise them`);
const name = (what: string) => z.string().min(1).describe(what);
const backdrop = z.enum(['brand', 'paper', 'ink']).optional().describe('background: brand colour, light paper or dark ink. Each shot type has a default');
const TRANSITIONS = ['cut', 'swap', 'dip', 'blur', 'glitch', 'zoom', 'push', 'wipe'] as const;
const transition = z.enum(TRANSITIONS).optional().describe('how this shot takes over from the one before it: cut (hard, on motion), swap (in place, no movement), dip (through black), blur (defocus into it), glitch (a tear of signal), zoom (fly through), push or wipe (the whole frame slides). The default comes from the look');

const look = z.enum(Object.keys(LOOKS) as [keyof typeof LOOKS, ...(keyof typeof LOOKS)[]]);
const mix = z.strictObject({
	medium: z.enum(Object.keys(MEDIA) as [keyof typeof MEDIA, ...(keyof typeof MEDIA)[]]).optional().describe('what the film is made of; `own` is anything not in the library, drawn by the film\'s own scenes (mgs guide style)'),
	world: z.enum(Object.keys(WORLDS) as [keyof typeof WORLDS, ...(keyof typeof WORLDS)[]]).optional(),
	type: z.enum(Object.keys(TYPES) as [keyof typeof TYPES, ...(keyof typeof TYPES)[]]).optional(),
	pace: z.enum(Object.keys(PACES) as [keyof typeof PACES, ...(keyof typeof PACES)[]]).optional(),
	cut: z.enum(Object.keys(CUTS) as [keyof typeof CUTS, ...(keyof typeof CUTS)[]]).optional(),
	camera: z.enum(Object.keys(CAMERAS) as [keyof typeof CAMERAS, ...(keyof typeof CAMERAS)[]]).optional(),
	texture: z.enum(Object.keys(TEXTURES) as [keyof typeof TEXTURES, ...(keyof typeof TEXTURES)[]]).optional(),
});
const colour = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'use a six-digit hex colour such as #1B34E8');
/** Mix direction is independent of the room. Keep every field optional for shot overrides. */
const amount = z.number().min(0).max(2).optional();
export const SoundDesign = z.strictObject({
	character: z.enum(['auto', 'interface', 'mechanical', 'liquid', 'ink', 'print', 'craft', 'thread']).optional().describe('sound of the action, inferred from the medium by default. auto restores inference on an individual shot'),
	detail: amount.describe('contact, release and motion textures, 0 to 2, default 1'),
	body: amount.describe('physical weight of the contact, 0 to 2, default 1'),
	space: amount.describe('send to the room, 0 dry, 1 normal, 2 distant'),
	focus: amount.describe('clear space in the score for action and soften crowded repeats, 0 off to 2 strong, default 1'),
	resonanceHz: z.number().min(65).max(1200).optional().describe('base resonance of the surface under a contact, before scaling for object size'),
	decayMs: z.number().min(4).max(160).optional().describe('decay time constant of the surface resonance in milliseconds'),
	textureHz: z.number().min(300).max(9000).optional().describe('centre frequency of the contact texture, also colours motion'),
});
export type SoundDesign = z.infer<typeof SoundDesign>;
const actionId = z.string().regex(/^[a-z][a-z0-9_-]*(?:\.[a-z0-9_-]+)+$/, 'use object.action, for example clock.tick');
export const Spot = z.strictObject({
	action: z.string().trim().min(1).max(220).describe('object.action or, in auto, one physical action in plain English'),
	role: z.enum(['hero', 'detail', 'bed']).optional(),
	energy: z.number().min(0).max(1).optional(),
	motion: z.array(z.number().min(0).max(1)).min(2).max(4096).optional(),
	at: z.number().nonnegative(), gain: z.number().min(0).max(4).optional(),
	x: z.number().min(0).max(1).optional(), distance: z.number().min(0).max(1).optional(),
	duration: z.number().positive().max(600).optional(), take: z.int().nonnegative().optional(),
});
export type Spot = z.infer<typeof Spot>;
/** A shot in a look of its own, in a film that changes style as it goes. */
const style = z.strictObject({
	look: look.optional(), mix: mix.optional(),
	colours: z.strictObject({ primary: colour.optional(), accent: colour.optional(), ink: colour.optional(), paper: colour.optional() }).optional().describe('this shot\'s own colours, such as the inks of a printed shot; the rest stay the brand\'s'),
	palette: z.enum(SOUNDS).optional().describe('what this shot\'s sounds are played in; the default belongs to its medium'),
	design: SoundDesign.optional().describe('override selected music.design controls on this shot, in a film that has music.design'),
	foley: z.array(Spot).optional().describe('place recorded actions by name or description at seconds into this shot, independent of visual style'),
}).optional().describe('only for a film that changes style from shot to shot: the look this one shot is made in. Its pictures, its sounds and the checks follow it. Change style for a reason the viewer can see');

export const Action = z.union([
	z.strictObject({
		click: name('region to click, by name'),
		to: name('screen that the click leads to').optional(),
		caption: copy(60, 'headline shown from this action on; without one, the caption before it stays').optional(),
		beats: z.int().min(2).optional().describe('how long this action lasts; actions without beats share what the others leave'),
	}).describe('the cursor travels to a region and clicks it, and the camera moves in on it, so put a button near what it changes; with `to`, the UI changes to another captured screen'),
	z.strictObject({
		zoom: z.union([name('region or group'), z.array(name('region or group')).min(2).max(4)]).describe('region or group to zoom into, or "out" for the whole screen. With a list, the camera frames them all and lights only them, so name every region to light (a group is easier), not the two ends of a range'),
		caption: copy(60, 'headline shown from this action on; without one, the caption before it stays').optional(),
		beats: z.int().min(2).optional().describe('how long this action lasts; actions without beats share what the others leave'),
	}).describe('the camera moves to a region and everything else dims'),
]);
export type Action = z.infer<typeof Action>;

export const Statement = z.strictObject({
	id, type: z.literal('statement'), beats, backdrop, transition, style,
	lines: z.array(copy(40, 'one line of big type, 1-5 words')).min(1).max(3),
	cards: z.strictObject({ screen: name('captured screen'), group: name('group whose regions stream past, e.g. the rows of a list') }).optional().describe('real pieces of the product streaming past beside the type'),
}).describe('big kinetic type: a hook, a problem or a claim');

export const Ui = z.strictObject({
	id, type: z.literal('ui'), beats, backdrop, transition, style,
	screen: name('captured screen to show first'),
	caption: copy(60, 'headline above the window').optional(),
	enter: z.enum(['tilt', 'rise']).default('tilt').describe('how the window arrives'),
	device: z.enum(['window', 'phone']).default('window').describe('a desktop window, or a phone for a mobile app\'s screens'),
	actions: z.array(Action).max(6).default([]),
}).describe('the real product UI in a window, with a cursor, clicks and zooms. The window arrives with the opening caption (it gets at least 4 beats), then the actions play in turn; if their beats ask for more than the shot has, they shrink to fit');

export const UiLayers = z.strictObject({
	id, type: z.literal('ui-layers'), beats, backdrop, transition, style,
	screen: name('captured screen to pull apart'),
	lines: z.array(copy(40, 'one line of type beside the layers')).min(1).max(3),
}).describe('the screen comes apart into floating layers in 3D, one per region');

export const Metric = z.strictObject({
	id, type: z.literal('metric'), beats, backdrop, transition, style,
	value: z.number(),
	from: z.number().default(0).describe('number the count starts at'),
	decimals: z.int().min(0).max(2).default(0),
	prefix: z.string().max(4).default(''),
	suffix: z.string().max(8).default('').describe('after the number, with its own space if it needs one: " h", "%", " K"'),
	grouping: z.boolean().default(true).describe('thousands separators (12,000); turn off for years, kelvin or model numbers (2700 K)'),
	label: copy(70, 'what the number means'),
}).describe('one number counting to its value');

export const Clip = z.strictObject({
	id, type: z.literal('clip'), beats, backdrop, transition, style,
	src: name('video file, relative to the project folder'),
	from: z.number().min(0).default(0).describe('second of the recording to start at'),
	caption: copy(60, 'headline above the recording').optional(),
}).describe('a screen recording in a window');

export const Code = z.strictObject({
	id, type: z.literal('code'), beats, backdrop, transition, style,
	file: z.string().min(1).max(60).optional().describe('file name shown above the code'),
	before: z.string().min(1).max(1500).describe('the code before, lines separated by newlines; keep it short, 3-12 lines. Change 1 to 3 lines between before and after: many lines opening at once overlap'),
	after: z.string().min(1).max(1500).describe('the code after'),
	caption: copy(60, 'headline above the code').optional(),
}).describe('a change to code: removed lines turn red and close up, added lines open in green');

export const Device = z.strictObject({
	id, type: z.literal('device'), beats, backdrop, transition, style,
	screen: name('captured screen shown on the device'),
	device: z.enum(['auto', 'phone', 'laptop']).default('auto').describe('the 3D device; auto picks a phone for a mobile screen and a laptop for a desktop one'),
	move: z.enum(['rise', 'orbit', 'open']).default('rise').describe('rise: the device rises into the light and turns to face us. orbit: the camera circles it. open: a laptop opens, then the camera moves in (laptops only)'),
	lines: z.array(copy(40, 'one line of type beside the device, 1-5 words')).max(3).default([]),
}).describe('3D: the real product on a 3D phone or laptop in a lit studio, with reflections and depth of field. For the hero look at the product, once or twice a film. To show clicks and zooms, use `ui`');

export const PropShot = z.strictObject({
	id, type: z.literal('prop'), beats, backdrop, transition, style,
	prop: name('a prop in the project\'s props folder, by name'),
	move: z.enum(['turn', 'spin', 'rise', 'float', 'drop']).default('turn').describe('turn: it turns slowly to show its shape. spin: one whole turn. rise: it rises into the light. float: it bobs gently. drop: it falls into place and settles'),
	lines: z.array(copy(40, 'one line of type beside the prop, 1-5 words')).max(3).default([]),
}).describe('3D: one prop the project made (props/<name>.json) in a lit studio, with type beside it. For an object that stands for the idea: a reward, a lock, a gift, a key, the product itself');

export const EndCard = z.strictObject({
	id, type: z.literal('end-card'), beats, backdrop, transition, style,
	cta: copy(50, 'the one next step, e.g. "Try it free at acme.com"'),
	tagline: copy(60, 'short line under the logo').optional(),
	gather: name('captured screen whose regions fly together and become the logo').optional(),
	look: z.enum(['2d', '3d']).default('2d').describe('3d: the logo tile is a 3D object, the logo raised on its face, that flies in, lands and catches the light. Not with `gather`'),
}).describe('logo sting and one clear next step; use it last');

export const Custom = z.strictObject({
	id, type: z.literal('custom'), transition, style,
	beats: z.int().min(2).max(96).describe('length in beats of the music; multiples of 4 put the next shot on a downbeat'),
	scene: z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'use lowercase letters, digits and dashes').describe('file in the project\'s scenes folder: "hook" is scenes/hook.tsx'),
	shows: z.string().min(1).max(240).describe('what the viewer sees and what it tells them, in a sentence or two'),
}).describe('a picture made for this one video, drawn by code in the project folder, in 2D, or in 3D with `mgs/3d`. Use it when the idea needs something the other shots can\'t show');

export const Shot = z.discriminatedUnion('type', [Statement, Ui, UiLayers, Metric, Clip, Code, Device, PropShot, EndCard, Custom]);
export type Shot = z.infer<typeof Shot>;
export type ShotType = Shot['type'];

export const Video = z.strictObject({
	spec: z.literal(SPEC_VERSION).describe('spec version'),
	title: z.string().min(1).max(100),
	formats: z.array(Format).min(1).default(['16:9']),
	fps: z.union([z.literal(24), z.literal(30), z.literal(60)]).default(30),
	style: z.strictObject({
		look: look.optional().describe('the look the film is made in, from the style library (mgs looks): what it is made of, its world, type, pace, cuts, camera and texture. Choose for the brief; without one the film has the plain classic look'),
		mix: mix.optional().describe('swap any dimension of the look for another option (mgs looks lists them): your own mix'),
		tone: z.enum(['corporate', 'saas', 'playful']).optional().describe('how much motion overshoots; the default comes from the look'),
		transition: z.enum(TRANSITIONS).optional().describe('how shots hand over, for every shot; the default comes from the look (its cut: most cuts one way, chapter turns another)'),
	}).prefault({}),
	music: z.strictObject({
		bpm: z.int().min(80).max(140).default(120),
		mood: z.enum(['bright', 'calm', 'driving']).default('bright'),
		seed: z.int().default(1).describe('change it for a different arrangement'),
		track: z.string().min(1).optional().describe('a recorded track from music/manifest.json, by file name, instead of our own music'),
		score: z.enum(['beat', 'picture', 'foley', 'auto']).default('beat').describe('beat for a groove, picture for a motion-led score, foley for explicit recordings, auto for physical descriptions and a motion-controlled mix'),
		discovery: z.enum(['offline', 'archive', 'online']).optional().describe('auto score only: how far `mgs sounds <project> --find` may look for a sound nothing matches. archive (the default) downloads from the public-domain PDSounds archive, online also asks Wikimedia Commons with a keyword, offline looks only on this computer. Rendering and checking never go online'),
		design: z.union([SoundDesign, z.literal(false)]).default(false).describe('sound design that follows the material of each shot, for beat and picture scores: {} turns it on with its defaults, and new projects start with it. A film that says nothing keeps the sound it was made with'),
		palette: z.enum(SOUNDS).optional().describe('what the sound is made of, for sounds that come from the picture; the default belongs to the film\'s medium. studio: low strings, a big dark room. hall: the same strings far off, wide and airy. table: no strings, a small dry room close to the ear, for things drawn by hand. stage: a small wooden room, warm, for puppets and paper sets. cloth: no room at all, soft and near, for thread and fabric. glow: a soft synthetic pad, bright and wide, good over a beat. tape: narrow, warm and worn, for print and retro looks'),
		key: z.string().regex(/^[A-G][#b]? (major|minor)$/, 'like "D minor"').optional().describe('the key of a score written to picture'),
	}).prefault({}),
	shots: z.array(Shot).min(1).max(30),
}).describe('A launch video');
export type Video = z.infer<typeof Video>;

export { FONTS };

export const Brand = z.strictObject({
	name: z.string().min(1).max(40),
	logo: name('SVG or PNG file with the logo mark, relative to the project folder'),
	colours: z.strictObject({
		primary: colour.describe('main brand colour; fills brand backdrops'),
		accent: colour.describe('second colour for emphasis and the button'),
		ink: colour.describe('near-black for text and dark backdrops'),
		paper: colour.describe('near-white for light backdrops'),
	}),
	owned: z.boolean().optional().describe('true when the colours are the company\'s own published brand colours: the palette rules then only warn. How colour is spent (no floods, no multi-colour gradients) is checked either way'),
	fonts: z.strictObject({
		display: z.enum(FONTS).default('Instrument Sans'),
		body: z.enum(FONTS).default('Inter'),
	}).prefault({}),
});
export type Brand = z.infer<typeof Brand>;

/** Where each named screen comes from. Captured by the studio package into ScreenMap. */
export const Screens = z.record(z.string(), z.union([
	z.strictObject({
		html: name('HTML file to capture, relative to the project folder'),
		state: z.string().optional().describe('passed to the page as its #hash, so one page can have several states'),
		width: z.int().min(320).max(2560).default(1440),
		height: z.int().min(320).max(2560).default(900),
	}),
	z.strictObject({ capture: name('folder with a capture made by `mgs capture`, relative to the project folder') }),
]));
export type Screens = z.infer<typeof Screens>;

export const CueKind = z.enum(['whoosh', 'swish', 'click', 'pop', 'tick', 'riser', 'impact', 'chime', 'confirm', 'bloom', 'note', 'alert', 'drop']);
export type CueKind = z.infer<typeof CueKind>;

/** sounds/manifest.json: recordings that replace our own effects, each with a record of where it's from. */
export const Sounds = z.array(z.strictObject({
	kind: CueKind.optional().describe('the generic effect it replaces, or specify an action instead'),
	action: actionId.optional().describe('a recording for one specific action, e.g. camera.shutter'),
	syncMs: z.number().min(0).max(10000).optional().describe('exact contact in the original recording in ms, before trimming'),
	loop: z.boolean().optional().describe('allow this ambience or motor to repeat for a duration'),
	file: name('audio file in the sounds folder'),
	gain: z.number().min(0).max(4).optional().describe('louder or softer than our own effect'),
	length: z.number().min(0.05).max(10).optional().describe('cut after this many seconds'),
	source: name('where it comes from'),
	licence: name('its licence'),
}).refine(s => !!s.kind !== !!s.action, 'give exactly one of kind or action'));
export type Sounds = z.infer<typeof Sounds>;

/** music/manifest.json: recorded tracks a video may use, each with what the engine needs to fit it, and where it's from. */
export const Tracks = z.array(z.strictObject({
	file: name('audio file in the music folder'),
	title: name('its title'),
	bpm: z.number().min(40).max(220).describe('its tempo; the engine stretches it to the video\'s, keeping the pitch'),
	downbeat: z.number().min(0).describe('the second of its first downbeat'),
	key: z.string().regex(/^[A-G][#b]? (major|minor)$/, 'like "A minor" or "F# major"').describe('its key, so effects are in tune with it'),
	skip: z.int().min(0).default(0).describe('bars to skip before the video starts'),
	source: name('where it comes from'),
	creator: name('who made it'),
	licence: z.literal('CC0').describe('only CC0 for now: nothing to credit, nothing to ask'),
}));
export type Tracks = z.infer<typeof Tracks>;

export const videoJsonSchema = () => z.toJSONSchema(Video, { io: 'input' });
export const brandJsonSchema = () => z.toJSONSchema(Brand, { io: 'input' });
