// The style library (docs/research/looks.md). Our first bar was the median of 32 craft films, enforced as a rule, and every
// film came out in one look. The 32 films are not one look: they run from no cuts at all to 64 a minute, from white galleries
// to black voids, from one quiet grotesk to giant gradient words. So a film picks a LOOK, or mixes its own: each look is a
// choice along seven dimensions (medium, world, type, pace, cut, camera, texture), and any of them can come from another look.
// Every option is taken from at least two of the films or, for crafts launch films rarely use, from a studied practice
// (docs/research/media.md). The engine draws the choice; the checks and the director hold a film to the range of the films its
// look comes from, not to the average of all of them. The library is a set of starting points, never a limit: the medium `own`
// is for whatever is not in it.
import { fromLab, grounds, hexRgb, hue, oklab, rgbHex } from './colour.ts';

export const FONTS = ['Instrument Sans', 'Inter', 'JetBrains Mono', 'Instrument Serif', 'Fraunces', 'Archivo', 'Anton', 'Doto', 'Nunito', 'Space Grotesk', 'Unbounded', 'Shantell Sans', 'Caveat'] as const;
export type FontName = typeof FONTS[number];

type Ground = 'paper' | 'ink' | 'brand';
/** A ground as OKLCH: lightness 0-1, chroma, and a hue in degrees or the brand's own. */
interface Lch { L: number; C: number; h: number | 'brand' }

/** The crafts studied in docs/research/media.md, for options that come from outside launch films. */
export type Practice = 'ink' | 'gloss' | 'print' | 'craft' | 'thread' | 'own';
/** What a score written to picture is played on (schema.ts, engine/sound/picture.ts). */
export const SOUNDS = ['studio', 'hall', 'table', 'stage', 'cloth', 'glow', 'tape'] as const;
export type SoundPalette = typeof SOUNDS[number];

/** What a film is made of and by what hand. The other dimensions say how it is dressed; this one says what it is. */
export interface Medium {
	name: string; about: string; from: string[]; practice?: Practice;
	/** how many times a second what is drawn or moved by hand changes; 30 is as smooth as the film. The camera always runs smoothly */
	hand: number;
	/** what makes it believable, and what gives it away */
	tells: string; breaks: string;
	/** what draws it in a scene: exports of 'mgs' and of 'mgs/3d' */
	kit: string[]; kit3d?: string[];
	/** what a score written to picture is played on, and what its sounds are made of */
	sound: SoundPalette; heard: string;
	/** the colours a smooth area may sweep through: as its world allows, the brand's own hues, or any (its tones are light or ink, not a gradient) */
	tones: 'world' | 'own' | 'any';
	/** a hand or a lens is never quite still, so words may keep breathing after they arrive */
	alive: boolean;
	/** the built-in shots can carry it; otherwise the film is made of custom scenes */
	builtIn: boolean;
}

export interface World {
	name: string; about: string; from: string[]; practice?: Practice;
	paper: Lch; ink: Lch;
	/** use the brand kit's own paper and ink, made neutral (the classic look) */
	own?: boolean;
	/** how a brand-colour ground is drawn: flat, a field of the brand's colours, or lit from within on black */
	field: 'flat' | 'gradient' | 'glow';
	/** a dark ground lit by a soft pool, or by a spotlight from above */
	light: 'pool' | 'spot';
	/** the share of the film's time, outside the end card, the brand colour may fill the ground */
	flood: number;
	/** gradients in the brand's own colours belong to the look (only its own colours, never others) */
	gradients: boolean;
	/** a faint light of the brand's colour at the edges of every dark ground (0 none) */
	edge: number;
	/** the ground each kind of shot stands on unless the shot says; most films end inside their own world, only colour blocks
	 * and gradient fields end on a flood of the brand colour */
	grounds: Partial<Record<string, Ground>> & { default: Ground };
}

export interface TypeLook {
	name: string; about: string; from: string[]; practice?: Practice;
	/** 'brand' takes the brand kit's display font */
	font: FontName | 'brand';
	weight: number;
	case: 'as-is' | 'upper' | 'lower';
	/** letter spacing in em */
	track: number;
	/** headline size against the original statement's */
	scale: number;
	align: 'left' | 'center';
	enter: 'rise' | 'blur' | 'ink' | 'waterfall' | 'slam' | 'type' | 'swap';
	by: 'letter' | 'word';
	leading: number;
	stretch?: 'expanded';
	/** how the emphasised words differ: in the accent colour, set in an italic serif, or the rest goes grey */
	em: 'colour' | 'serif' | 'grey';
}

export interface Pace {
	name: string; about: string; from: string[];
	/** cuts a minute in the films with this pace */
	cuts: [number, number];
	/** seconds a held flat shot (a statement, a number) runs: shortest, longest */
	flat: [number, number];
	/** the longest stretch without movement the films allow, in seconds */
	still: number;
	/** seconds a hero shot (the product in 3D) holds */
	hero: [number, number];
}

export type Transition = 'cut' | 'swap' | 'dip' | 'blur' | 'glitch' | 'zoom' | 'push' | 'wipe';
export interface Cut { name: string; about: string; from: string[]; /** most cuts */ main: Transition; /** where the ground changes: a new chapter */ turn: Transition }
export interface CameraLook { name: string; about: string; from: string[]; /** what the camera does on a held flat shot */ flat: 'push' | 'drift' | 'punch' | 'tilt' }
export interface Texture { name: string; about: string; from: string[]; /** film grain, as a share of full brightness */ grain: number; overlay: 'none' | 'static' | 'dots' | 'lines'; /** glow around emphasised type and light */ bloom: number }

export const MEDIA = {
	screen: { name: 'Screen', about: 'made on a computer and proud of it: real captured screens, crisp type, flat shapes that glide', from: ['vercel-v0-generative-ui-2023', 'attio-ask-attio-2026', 'openai-gpt-5-launch-2025', 'linear-releases-2025'], hand: 30, tells: 'the product\'s own pixels, exact alignment, one family of easings', breaks: 'wobble or paper grain put on to look "organic"', kit: ['Product', 'Piece', 'Title', 'Camera', 'Hand'], sound: 'studio', heard: 'felt, glass and plastic touched; air for what travels', tones: 'world', alive: false, builtIn: true },
	object: { name: 'Real object', about: 'a thing in a studio, lit and filmed: glass, metal, wood or cloth, with a camera that has weight and the screens set into it', from: ['apple-iphone-17-pro-2025', 'apple-airpods-max-2-2026', 'nothing-phone-3-2025', 'linear-linear-agent-2026'], hand: 30, tells: 'a shaped light sliding over an edge, one unbroken camera, a lens that has to focus', breaks: 'parts floating with no light on them, a camera that stops dead at every stop', kit: ['flow', 'flowTo', 'snap'], kit3d: ['Three', 'View', 'AreaLight', 'ScreenPart', 'slab', 'TrueTone'], sound: 'studio', heard: 'steel and glass struck, air as the camera moves, light as harmony', tones: 'world', alive: false, builtIn: true },
	gloss: { name: 'Liquid gloss', about: 'wet, shiny gradients in the brand\'s own colours, flowing like silk, with words the size of the frame and a lens you can feel: flares, leaks, zooms', from: ['lovable-lovable-2-0-2025', 'lovable-growth-tools-2026', 'google-gemini-era-io-2024'], practice: 'gloss', hand: 30, tells: 'sharp white highlights that travel over soft folds, balls that fall out of focus, a flare on the hit and not between', breaks: 'a flat two-colour fade, words lost in the shine, every effect on all the time', kit: ['Silk', 'Balls', 'Pour', 'CutOut', 'Flare', 'Leak', 'Split', 'Smear', 'Rush', 'handheld', 'wide'], sound: 'glow', heard: 'glass and bubbles, light that swells, over a beat', tones: 'own', alive: true, builtIn: true },
	ink: { name: 'Drawn by hand', about: 'lines on paper in pen, marker, pencil, chalk or brush, drawn anew twelve times a second; often a simple figure that acts', from: ['notion-notion-3-0-agents-2025'], practice: 'ink', hand: 12, tells: 'lines that swell and waver, corners that overshoot, poses that gather before they go and settle after', breaks: 'perfect circles, a drawing that slides like a sticker, a face that never changes', kit: ['Sketch', 'Stroke', 'Wash', 'Hatch', 'Write', 'Figure', 'act', 'step', 'held'], sound: 'table', heard: 'the pen itself on the paper, plucked strings for feet, wood, small bubbles', tones: 'any', alive: true, builtIn: false },
	print: { name: 'Printed', about: 'two to four flat inks pressed on paper one after another, as a risograph does; every moment is another print', from: [], practice: 'print', hand: 12, tells: 'inks that overlap into a third colour, passes that miss each other by a hair, speckled solids, dots for tones', breaks: 'a paper texture laid over a digital picture, seven colours, perfect register', kit: ['Stock', 'Pass', 'Dots', 'Roller', 'misprint', 'Torn', 'tear', 'taper'], sound: 'tape', heard: 'paper, wood and drum skin: the press is the rhythm; plucked strings, on worn tape', tones: 'any', alive: true, builtIn: false },
	craft: { name: 'Made by hand', about: 'a small set on a table: cut paper and card, clay, felt, wood, cotton smoke and lamps, moved between photographs', from: ['apple-hello-macbook-neo-2026'], practice: 'craft', hand: 12, tells: 'cut edges paler than the face, one warm lamp, a focus a few centimetres deep, wires you can see', breaks: 'smooth digital sliding, everything in focus, smoke that is not made of something', kit: ['held'], kit3d: ['Made', 'Cut', 'Letters', 'Printed', 'Flap', 'Rod', 'Thread', 'Puff', 'Lamp', 'Macro', 'touch', 'flicker'], sound: 'stage', heard: 'the materials themselves in a small wooden room; a music box (tine), plucked strings', tones: 'any', alive: true, builtIn: false },
	thread: { name: 'Sewn', about: 'embroidery on cloth: satin stitch for shapes and big letters, cross-stitch for small words, buttons, a needle that does it while you watch', from: [], practice: 'thread', hand: 12, tells: 'thread that shines across its length, so two directions of stitch are two colours; ragged edges made of stitch ends; rows that arrive one after another', breaks: 'a fabric texture behind ordinary type, stitches as long as a finger, every stitch lying the same way', kit: ['Sewing', 'stitch', 'satin', 'lay', 'running', 'cord', 'crossStitch', 'button', 'needle', 'held'], sound: 'cloth', heard: 'a needle through tight cloth, which is a small drum; thread drawn through; a tight thread, which is a string', tones: 'any', alive: true, builtIn: false },
	own: { name: 'Your own', about: 'anything that is not on this list: pixels, embroidery, neon tubes, stained glass, collage, shadow puppets. The scenes make it; mgs guide style is the method', from: [], practice: 'own', hand: 12, tells: 'whatever a maker of it would notice first: study that before drawing', breaks: 'a filter over an ordinary picture', kit: ['held', 'rand'], sound: 'table', heard: 'the thing it is made of', tones: 'any', alive: true, builtIn: false },
} satisfies Record<string, Medium>;

const brandHue = 'brand' as const;
export const WORLDS = {
	classic: { name: 'Classic', about: 'our first look: neutral paper and ink, the brand colour once for the end card', from: [], own: true, paper: { L: 0.965, C: 0.006, h: brandHue }, ink: { L: 0.16, C: 0.012, h: brandHue }, field: 'flat', light: 'pool', flood: 0.2, gradients: false, edge: 0, grounds: { default: 'paper', custom: 'ink', code: 'ink', metric: 'ink', 'end-card': 'brand' } },
	gallery: { name: 'Gallery white', about: 'a white gallery: the product or the words alone on near-white, colour only from the product', from: ['apple-airpods-pro-3-2025', 'teenage-engineering-op-1-field-2022', 'openai-gpt-5-launch-2025', 'vercel-v0-generative-ui-2023', 'attio-ask-attio-2026'], paper: { L: 0.978, C: 0.003, h: brandHue }, ink: { L: 0.17, C: 0.006, h: brandHue }, field: 'flat', light: 'pool', flood: 0.1, gradients: false, edge: 0, grounds: { default: 'paper', code: 'ink', 'end-card': 'paper' } },
	studio: { name: 'Studio grey', about: 'a soft grey studio sweep with a strong vignette, as behind a product on a turntable', from: ['apple-airpods-max-2-2026', 'teenage-engineering-op-1-field-2022'], paper: { L: 0.905, C: 0.004, h: brandHue }, ink: { L: 0.2, C: 0.006, h: brandHue }, field: 'flat', light: 'spot', flood: 0.1, gradients: false, edge: 0, grounds: { default: 'paper', code: 'ink', 'end-card': 'paper' } },
	warm: { name: 'Warm material', about: 'warm oat, wood and olive: a near-monochrome world of real materials', from: ['oura-ring-4-2024', 'the-browser-company-dia-2025', 'apple-hello-macbook-neo-2026'], paper: { L: 0.9, C: 0.032, h: 75 }, ink: { L: 0.23, C: 0.026, h: 55 }, field: 'flat', light: 'pool', flood: 0.15, gradients: false, edge: 0, grounds: { default: 'paper', code: 'ink', metric: 'ink', 'end-card': 'paper' } },
	ink: { name: 'Ink', about: 'near-black, low-key: light comes from the product and the type', from: ['linear-linear-agent-2026', 'raycast-raycast-focus-2025', 'anthropic-keep-thinking-brand-2025', 'linear-releases-2025'], paper: { L: 0.955, C: 0.005, h: brandHue }, ink: { L: 0.135, C: 0.008, h: brandHue }, field: 'flat', light: 'pool', flood: 0.12, gradients: false, edge: 0, grounds: { default: 'ink', 'end-card': 'ink' } },
	void: { name: 'Black void', about: 'pure black with a spotlight: the product or one big word lit in the dark', from: ['apple-iphone-17-pro-2025', 'nothing-phone-3-2025', 'dji-osmo-pocket-3-2023', 'tesla-cybercab-the-future-is-autonomous-2024'], paper: { L: 0.95, C: 0.003, h: brandHue }, ink: { L: 0.07, C: 0.0, h: 0 }, field: 'flat', light: 'spot', flood: 0.1, gradients: false, edge: 0, grounds: { default: 'ink', 'end-card': 'ink' } },
	tinted: { name: 'Tinted dark', about: 'a dark ground tinted with the brand hue (navy, deep green), with one bright accent', from: ['github-copilot-coding-agent-2025', 'superlist-1-0', 'spec-linear-concept-kroma'], paper: { L: 0.96, C: 0.01, h: brandHue }, ink: { L: 0.2, C: 0.05, h: brandHue }, field: 'flat', light: 'pool', flood: 0.25, gradients: false, edge: 0, grounds: { default: 'ink', 'end-card': 'ink' } },
	block: { name: 'Colour block', about: 'flat cards of the saturated brand colour for questions and turns, between neutral or dark ones', from: ['superlist-1-0', 'the-browser-company-arc-max-2023', 'the-browser-company-arc-1-0-2023', 'notion-notion-3-0-agents-2025'], paper: { L: 0.965, C: 0.006, h: brandHue }, ink: { L: 0.17, C: 0.012, h: brandHue }, field: 'flat', light: 'pool', flood: 0.6, gradients: false, edge: 0, grounds: { default: 'paper', statement: 'brand', metric: 'brand', code: 'ink', 'end-card': 'brand' } },
	gradient: { name: 'Gradient field', about: 'soft fields of the brand\'s own colours behind giant words, switching between light and dark chapters', from: ['lovable-lovable-2-0-2025', 'lovable-growth-tools-2026', 'google-gemini-era-io-2024'], paper: { L: 0.965, C: 0.012, h: 75 }, ink: { L: 0.1, C: 0.006, h: brandHue }, field: 'gradient', light: 'pool', flood: 0.75, gradients: true, edge: 0.35, grounds: { default: 'paper', statement: 'brand', metric: 'brand', ui: 'ink', 'ui-layers': 'ink', code: 'ink', 'end-card': 'brand' } },
	neon: { name: 'Neon edge', about: 'black, and one saturated hue used as light: edges traced in it, glows and streaks, nothing else coloured', from: ['framer-framer-3-0-2026', 'spec-linear-concept-kroma', 'lovable-growth-tools-2026'], paper: { L: 0.95, C: 0.004, h: brandHue }, ink: { L: 0.085, C: 0.02, h: brandHue }, field: 'glow', light: 'pool', flood: 0.35, gradients: true, edge: 0.55, grounds: { default: 'ink', 'end-card': 'ink' } },
	stock: { name: 'Paper stock', about: 'uncoated, off-white paper with ink soaked into it; the colours are inks, and there is no black ground at all', from: [], practice: 'print', paper: { L: 0.945, C: 0.022, h: 85 }, ink: { L: 0.24, C: 0.012, h: brandHue }, field: 'flat', light: 'pool', flood: 0.7, gradients: false, edge: 0, grounds: { default: 'paper', 'end-card': 'paper' } },
} satisfies Record<string, World>;

export const TYPES = {
	'bold-left': { name: 'Bold left', about: 'our first type: big bold grotesk rising letter by letter from the left', from: [], font: 'brand', weight: 700, case: 'as-is', track: -0.035, scale: 1, align: 'left', enter: 'rise', by: 'letter', leading: 1.02, em: 'colour' },
	quiet: { name: 'Quiet grotesk', about: 'a modest, centred grotesk in sentence case that comes into focus; the product stays the hero', from: ['apple-airpods-pro-3-2025', 'attio-ask-attio-2026', 'linear-linear-agent-2026', 'apple-airpods-max-2-2026'], font: 'Inter', weight: 560, case: 'as-is', track: -0.025, scale: 0.5, align: 'center', enter: 'blur', by: 'word', leading: 1.12, em: 'grey' },
	giant: { name: 'Giant words', about: 'one to three words filling the frame, slammed or swapped in place, a sentence carried across cards', from: ['lovable-lovable-2-0-2025', 'lovable-growth-tools-2026', 'spec-linear-concept-kroma'], font: 'Instrument Sans', weight: 720, case: 'as-is', track: -0.03, scale: 1.3, align: 'center', enter: 'slam', by: 'word', leading: 0.98, em: 'colour' },
	'heavy-caps': { name: 'Heavy wide caps', about: 'wide, heavy capitals set huge, the product name as architecture', from: ['apple-iphone-17-pro-2025', 'pika-1-0-idea-to-video-2023', 'tesla-cybercab-the-future-is-autonomous-2024'], font: 'Archivo', weight: 850, case: 'upper', track: -0.01, scale: 1.05, align: 'center', enter: 'rise', by: 'letter', leading: 0.96, stretch: 'expanded', em: 'colour' },
	condensed: { name: 'Condensed caps', about: 'tall condensed capitals, quick and loud, cut hard', from: ['meta-ray-ban-collection-2023', 'anthropic-keep-thinking-brand-2025', 'pika-1-0-idea-to-video-2023'], font: 'Anton', weight: 400, case: 'upper', track: 0.005, scale: 1.2, align: 'center', enter: 'swap', by: 'word', leading: 0.95, em: 'colour' },
	serif: { name: 'Serif display', about: 'a soft, bookish serif in lowercase for the thesis words, slow and literary', from: ['the-browser-company-arc-1-0-2023', 'anthropic-keep-thinking-brand-2025', 'raycast-raycast-focus-2025'], font: 'Instrument Serif', weight: 400, case: 'lower', track: -0.01, scale: 1.0, align: 'center', enter: 'ink', by: 'word', leading: 1.0, em: 'serif' },
	'serif-keyword': { name: 'Serif keyword', about: 'a plain sans line with one keyword set in an italic serif', from: ['oura-ring-4-2024', 'spec-linear-launch-film-bhaskar'], font: 'Inter', weight: 480, case: 'as-is', track: -0.02, scale: 0.6, align: 'center', enter: 'blur', by: 'word', leading: 1.1, em: 'serif' },
	mono: { name: 'Mono typewriter', about: 'monospace capitals typed out behind a block cursor, terminal culture', from: ['linear-releases-2025', 'lovable-lovable-2-0-2025', 'pika-1-0-idea-to-video-2023'], font: 'JetBrains Mono', weight: 500, case: 'upper', track: 0.06, scale: 0.42, align: 'center', enter: 'type', by: 'letter', leading: 1.2, em: 'colour' },
	'dot-matrix': { name: 'Dot matrix', about: 'dot-matrix letters, few and light, like a device display', from: ['nothing-phone-1-2022', 'anthropic-keep-thinking-brand-2025'], font: 'Doto', weight: 700, case: 'as-is', track: 0.02, scale: 0.62, align: 'center', enter: 'type', by: 'letter', leading: 1.1, em: 'colour' },
	rounded: { name: 'Rounded friendly', about: 'a heavy rounded sans that bounces in, friendly and playful', from: ['notion-notion-3-0-agents-2025', 'google-gemini-era-io-2024'], font: 'Nunito', weight: 850, case: 'as-is', track: -0.025, scale: 0.85, align: 'center', enter: 'rise', by: 'word', leading: 1.04, em: 'colour' },
	handwritten: { name: 'Handwritten', about: 'a marker or a pen that writes while you watch, every letter a little different', from: [], practice: 'ink', font: 'Shantell Sans', weight: 520, case: 'as-is', track: 0, scale: 0.7, align: 'center', enter: 'waterfall', by: 'letter', leading: 1.12, em: 'colour' },
	stitched: { name: 'Stitched', about: 'fat letters in satin stitch, with a border; small words in cross-stitch on the weave', from: [], practice: 'thread', font: 'Unbounded', weight: 900, case: 'upper', track: 0, scale: 0.9, align: 'center', enter: 'rise', by: 'letter', leading: 1.05, em: 'colour' },
	'cut-out': { name: 'Cut letters', about: 'letters as solid things: cut from card, hung on threads, stood up like scenery', from: [], practice: 'craft', font: 'Fraunces', weight: 900, case: 'as-is', track: -0.01, scale: 1, align: 'center', enter: 'rise', by: 'letter', leading: 1, em: 'colour' },
} satisfies Record<string, TypeLook>;

export const PACES = {
	'one-take': { name: 'One take', about: 'almost no cuts: one continuous camera through the product, changes happen in place', from: ['vercel-v0-generative-ui-2023', 'linear-releases-2025', 'attio-ask-attio-2026', 'apple-hello-macbook-neo-2026'], cuts: [0, 4], flat: [3.5, 12], still: 3.5, hero: [5, 12] },
	calm: { name: 'Calm', about: 'long, breathing shots; speed only into the peak', from: ['apple-airpods-max-2-2026', 'notion-notion-3-0-agents-2025', 'linear-linear-agent-2026', 'openai-gpt-5-launch-2025'], cuts: [5, 12], flat: [2.4, 6], still: 2.5, hero: [4, 7] },
	steady: { name: 'Steady', about: 'a shot every two to four seconds, lengths varied', from: ['apple-airpods-pro-3-2025', 'framer-framer-3-0-2026', 'lovable-lovable-2-0-2025', 'github-copilot-coding-agent-2025'], cuts: [13, 25], flat: [1.6, 4], still: 1.8, hero: [3.5, 6] },
	brisk: { name: 'Brisk', about: 'quick shots of one to two and a half seconds, often on the beat', from: ['apple-iphone-17-pro-2025', 'oura-ring-4-2024', 'superlist-1-0', 'google-gemini-era-io-2024'], cuts: [26, 40], flat: [1, 2.6], still: 1.5, hero: [2.5, 4.5] },
	burst: { name: 'Burst', about: 'a storm of short shots (half a second to one and a half), threaded by one word or motif, then a sudden quiet', from: ['anthropic-keep-thinking-brand-2025', 'pika-1-0-idea-to-video-2023', 'the-browser-company-arc-max-2023', 'raycast-raycast-focus-2025'], cuts: [40, 65], flat: [0.5, 1.6], still: 1.2, hero: [1.5, 3] },
} satisfies Record<string, Pace>;

export const CUTS = {
	'on-motion': { name: 'On motion', about: 'hard cuts in the middle of a move, what leaves and what arrives moving the same way', from: ['apple-airpods-pro-3-2025', 'framer-framer-3-0-2026', 'apple-iphone-17-pro-2025'], main: 'cut', turn: 'cut' },
	'in-place': { name: 'In place', about: 'no cut at all for words: the line is replaced where it stands, a word swapped, a tail greyed', from: ['attio-ask-attio-2026', 'openai-gpt-5-launch-2025', 'lovable-growth-tools-2026', 'framer-framer-3-0-2026'], main: 'swap', turn: 'cut' },
	dip: { name: 'Dip', about: 'hard cuts, with a quick dip through black where a chapter turns', from: ['pika-1-0-idea-to-video-2023', 'framer-framer-3-0-2026', 'spec-linear-concept-kroma', 'the-browser-company-arc-1-0-2023'], main: 'cut', turn: 'dip' },
	blur: { name: 'Blur', about: 'one picture defocuses into the next, soft and slow', from: ['linear-linear-agent-2026', 'spec-linear-launch-film-bhaskar', 'spec-linear-concept-kroma'], main: 'blur', turn: 'blur' },
	glitch: { name: 'Glitch', about: 'hard cuts, broken by a frame or two of signal tearing at the turns', from: ['pika-1-0-idea-to-video-2023', 'spec-linear-concept-kroma', 'the-browser-company-arc-max-2023'], main: 'cut', turn: 'glitch' },
	zoom: { name: 'Zoom-through', about: 'the camera flies through the frame into the next shot', from: ['lovable-lovable-2-0-2025', 'google-gemini-era-io-2024', 'dji-osmo-pocket-3-2023'], main: 'cut', turn: 'zoom' },
} satisfies Record<string, Cut>;

export const CAMERAS = {
	push: { name: 'Slow push', about: 'held shots creep in, about 1% of the frame a second', from: ['apple-airpods-pro-3-2025', 'notion-notion-3-0-agents-2025'], flat: 'push' },
	drift: { name: 'Drift', about: 'held shots slide slowly sideways, as a camera on a slider', from: ['teenage-engineering-op-1-field-2022', 'nothing-phone-1-2022', 'apple-airpods-max-2-2026'], flat: 'drift' },
	tilt: { name: 'Tilted plane', about: 'the picture lies on a plane tilted away from the viewer, edges falling into the dark, drifting', from: ['linear-linear-agent-2026', 'spec-linear-concept-kroma', 'superlist-1-0', 'lovable-lovable-2-0-2025'], flat: 'tilt' },
	punch: { name: 'Punch-in', about: 'a sudden zoom as the words land, then still', from: ['lovable-growth-tools-2026', 'pika-1-0-idea-to-video-2023', 'the-browser-company-arc-max-2023'], flat: 'punch' },
} satisfies Record<string, CameraLook>;

export const TEXTURES = {
	clean: { name: 'Clean', about: 'no texture: flat, crisp digital surfaces', from: ['notion-notion-3-0-agents-2025', 'openai-gpt-5-launch-2025', 'vercel-v0-generative-ui-2023'], grain: 0.014, overlay: 'none', bloom: 0 },
	grain: { name: 'Film grain', about: 'visible grain, as on film', from: ['the-browser-company-arc-1-0-2023', 'anthropic-keep-thinking-brand-2025', 'oura-ring-4-2024'], grain: 0.05, overlay: 'none', bloom: 0 },
	bloom: { name: 'Bloom', about: 'light glows: emphasised words and highlights bloom softly', from: ['framer-framer-3-0-2026', 'spec-linear-concept-kroma', 'spec-linear-launch-film-bhaskar'], grain: 0.02, overlay: 'none', bloom: 1 },
	static: { name: 'Static', about: 'TV static opens and closes the film and tears through the turns', from: ['the-browser-company-arc-max-2023', 'pika-1-0-idea-to-video-2023'], grain: 0.03, overlay: 'static', bloom: 0 },
	dots: { name: 'Dots', about: 'a faint dot grid on the ground, like a display\'s pixels', from: ['nothing-phone-1-2022', 'anthropic-keep-thinking-brand-2025'], grain: 0.02, overlay: 'dots', bloom: 0 },
	lines: { name: 'Lines', about: 'thin ruler ticks and grid lines on the ground, an instrument\'s precision', from: ['attio-ask-attio-2026', 'linear-releases-2025'], grain: 0.014, overlay: 'lines', bloom: 0 },
} satisfies Record<string, Texture>;

export type MediumId = keyof typeof MEDIA;
export type WorldId = keyof typeof WORLDS;
export type TypeId = keyof typeof TYPES;
export type PaceId = keyof typeof PACES;
export type CutId = keyof typeof CUTS;
export type CameraId = keyof typeof CAMERAS;
export type TextureId = keyof typeof TEXTURES;
export interface Mix { medium?: MediumId; world?: WorldId; type?: TypeId; pace?: PaceId; cut?: CutId; camera?: CameraId; texture?: TextureId }

export interface LookDef {
	name: string;
	/** the feeling, in a line */
	feel: string;
	/** what it suits */
	suits: string;
	/** the films it comes from, and what each gives it */
	from: { film: string; what: string }[]; practice?: Practice;
	medium: MediumId; world: WorldId; type: TypeId; pace: PaceId; cut: CutId; camera: CameraId; texture: TextureId;
	tone: 'corporate' | 'saas' | 'playful';
	/** story shapes that fit it */
	arcs: string[];
	/** `score`: written to picture where at least half of its films are (docs/research/sound.md), else cut to a beat */
	music: { mood: 'bright' | 'calm' | 'driving'; bpm: number; score?: 'picture' };
}

export const LOOKS = {
	gallery: { name: 'Gallery', feel: 'calm, exact, expensive: one thing at a time on white', suits: 'a physical product, or software that wants to feel effortless', from: [{ film: 'apple-airpods-pro-3-2025', what: 'white studio, small type beside the product' }, { film: 'teenage-engineering-op-1-field-2022', what: 'tiny lowercase cards, macro drifts, a hush' }, { film: 'openai-gpt-5-launch-2025', what: 'UI floating on seamless white' }, { film: 'vercel-v0-generative-ui-2023', what: 'one take on white' }], medium: 'screen', world: 'gallery', type: 'quiet', pace: 'calm', cut: 'on-motion', camera: 'drift', texture: 'clean', tone: 'corporate', arcs: ['hero reveal', 'one flow demo', 'feature montage'], music: { mood: 'calm', bpm: 96 } },
	'night-ui': { name: 'Night UI', feel: 'cinematic, quiet confidence in the dark', suits: 'a tool for experts; a prompt-and-result product; a feature with depth', from: [{ film: 'linear-linear-agent-2026', what: 'tilted UI in the dark, a focus band' }, { film: 'linear-releases-2025', what: 'one continuous camera, luminous lines' }, { film: 'spec-linear-launch-film-bhaskar', what: 'defocus transitions, a word becoming the logo' }], medium: 'screen', world: 'ink', type: 'quiet', pace: 'calm', cut: 'blur', camera: 'tilt', texture: 'bloom', tone: 'corporate', arcs: ['prompt-then-result', 'one flow demo', 'teaser'], music: { mood: 'calm', bpm: 100, score: 'picture' } },
	neon: { name: 'Neon edge', feel: 'electric, precise, new', suits: 'a big version launch; a design or developer tool', from: [{ film: 'framer-framer-3-0-2026', what: 'electric blue edge light on black, lines replaced in place' }, { film: 'spec-linear-concept-kroma', what: 'periwinkle glow, dips and a glitch' }, { film: 'github-copilot-coding-agent-2025', what: 'navy dark with one cyan accent' }], medium: 'screen', world: 'neon', type: 'quiet', pace: 'steady', cut: 'dip', camera: 'push', texture: 'bloom', tone: 'saas', arcs: ['feature montage', 'teaser'], music: { mood: 'driving', bpm: 118 } },
	'gradient-pop': { name: 'Gradient pop', feel: 'loud, warm, optimistic, the words are the show', suits: 'a consumer or creator product with a bright brand; a feature list told as one sentence', from: [{ film: 'lovable-lovable-2-0-2025', what: 'giant single words on gradient fields, one sentence across cards' }, { film: 'lovable-growth-tools-2026', what: 'heavy words on black with an edge glow, a giant cursor' }, { film: 'google-gemini-era-io-2024', what: 'big words, cascades, swaps in place' }], medium: 'gloss', world: 'gradient', type: 'giant', pace: 'steady', cut: 'in-place', camera: 'punch', texture: 'clean', tone: 'playful', arcs: ['feature montage', 'list', 'manifesto'], music: { mood: 'bright', bpm: 122 } },
	'colour-block': { name: 'Colour block', feel: 'bold, graphic, direct', suits: 'a product with a strong single brand colour; a question-and-answer story', from: [{ film: 'superlist-1-0', what: 'coral question cards between navy ones, a typed thesis' }, { film: 'the-browser-company-arc-max-2023', what: 'flat electric-blue tagline cards after warm screens' }, { film: 'notion-notion-3-0-agents-2025', what: 'windows on a flat blue ground' }], medium: 'screen', world: 'block', type: 'giant', pace: 'brisk', cut: 'on-motion', camera: 'push', texture: 'clean', tone: 'saas', arcs: ['problem-solution-next-step', 'manifesto', 'feature montage'], music: { mood: 'bright', bpm: 120 } },
	manifesto: { name: 'Serif manifesto', feel: 'thoughtful, literary, a stance more than a feature list', suits: 'a company with a point of view; a product that changes a habit', from: [{ film: 'the-browser-company-arc-1-0-2023', what: 'serif thesis words between fast images, colour withheld until the product' }, { film: 'anthropic-keep-thinking-brand-2025', what: 'one word threading a fast montage, serif lockup' }, { film: 'raycast-raycast-focus-2025', what: 'cuts speeding into a sudden quiet, a serif end line' }], medium: 'screen', world: 'ink', type: 'serif', pace: 'brisk', cut: 'dip', camera: 'push', texture: 'grain', tone: 'corporate', arcs: ['manifesto', 'teaser', 'problem-solution-next-step'], music: { mood: 'calm', bpm: 104 } },
	'type-essay': { name: 'Type essay', feel: 'intelligent, spare, an argument made in words', suits: 'an AI or data product whose idea is abstract; few screens to show', from: [{ film: 'attio-ask-attio-2026', what: 'two-tone lines swapped in place, a tick ruler, one dark turn' }, { film: 'openai-gpt-5-launch-2025', what: 'statements typed and erased on white' }, { film: 'superlist-1-0', what: 'a typed thesis that builds word by word' }], medium: 'screen', world: 'gallery', type: 'quiet', pace: 'one-take', cut: 'in-place', camera: 'push', texture: 'lines', tone: 'corporate', arcs: ['manifesto', 'prompt-then-result', 'list'], music: { mood: 'calm', bpm: 92 } },
	'hardware-night': { name: 'Hardware night', feel: 'powerful, premium, engineered', suits: 'a device or a performance claim; a product with one big name', from: [{ film: 'apple-iphone-17-pro-2025', what: 'giant heavy caps on black, macro and orbit, match cuts' }, { film: 'tesla-cybercab-the-future-is-autonomous-2024', what: 'night details first, the whole by day' }, { film: 'nothing-phone-3-2025', what: 'a cold spotlight reveal' }, { film: 'dji-osmo-pocket-3-2023', what: 'black CG bookends' }], medium: 'object', world: 'void', type: 'heavy-caps', pace: 'brisk', cut: 'on-motion', camera: 'drift', texture: 'grain', tone: 'corporate', arcs: ['hero reveal', 'feature montage', 'teaser'], music: { mood: 'driving', bpm: 112, score: 'picture' } },
	'warm-material': { name: 'Warm material', feel: 'human, tactile, quietly luxurious', suits: 'wellness, home, craft; a product people touch', from: [{ film: 'oura-ring-4-2024', what: 'oat and olive materials, an italic serif keyword per line' }, { film: 'the-browser-company-dia-2025', what: 'a warm grade, black text cards' }, { film: 'apple-hello-macbook-neo-2026', what: 'hands, real objects, morphs' }], medium: 'object', world: 'warm', type: 'serif-keyword', pace: 'steady', cut: 'on-motion', camera: 'drift', texture: 'grain', tone: 'corporate', arcs: ['feature montage', 'story', 'hero reveal'], music: { mood: 'calm', bpm: 100 } },
	signal: { name: 'Signal', feel: 'raw, technical, a transmission', suits: 'a developer or hardware product with an edge; a teaser', from: [{ film: 'nothing-phone-1-2022', what: 'dot-matrix words on black and white' }, { film: 'the-browser-company-arc-max-2023', what: 'TV static bookends' }, { film: 'pika-1-0-idea-to-video-2023', what: 'a glitch at the turn, typed prompts' }, { film: 'linear-releases-2025', what: 'a block-cursor typewriter sign-off' }], medium: 'screen', world: 'void', type: 'dot-matrix', pace: 'brisk', cut: 'glitch', camera: 'punch', texture: 'static', tone: 'saas', arcs: ['teaser', 'prompt-then-result', 'list'], music: { mood: 'driving', bpm: 124, score: 'picture' } },
	playful: { name: 'Playful', feel: 'friendly, light, a little funny', suits: 'a product for everyone; a character or a mascot; a big cursor', from: [{ film: 'notion-notion-3-0-agents-2025', what: 'a drawn agent, a flat blue ground, a typed prompt' }, { film: 'google-gemini-era-io-2024', what: 'bright colours, oversized cursor, swaps' }, { film: 'apple-hello-macbook-neo-2026', what: 'hands playing with the product' }], medium: 'screen', world: 'gallery', type: 'rounded', pace: 'steady', cut: 'on-motion', camera: 'punch', texture: 'clean', tone: 'playful', arcs: ['one flow demo', 'story', 'feature montage'], music: { mood: 'bright', bpm: 124 } },
	burst: { name: 'Burst', feel: 'urgent, kinetic, a lot happening', suits: 'a teaser; a launch with many uses; a montage of what people make', from: [{ film: 'anthropic-keep-thinking-brand-2025', what: '97 shots in 90 s threaded by one word' }, { film: 'pika-1-0-idea-to-video-2023', what: 'quick results, heavy caps cards' }, { film: 'the-browser-company-arc-1-0-2023', what: 'fast archive cards in one frame' }, { film: 'tesla-cybercab-the-future-is-autonomous-2024', what: 'one use per shot, cut hard' }], medium: 'screen', world: 'ink', type: 'condensed', pace: 'burst', cut: 'on-motion', camera: 'punch', texture: 'grain', tone: 'saas', arcs: ['teaser', 'feature montage', 'manifesto'], music: { mood: 'driving', bpm: 128 } },
	machined: { name: 'Machined', feel: 'serious, exact, expensive: the product as one object, and every move heard', suits: 'a professional tool, or a launch that has to be taken seriously', from: [{ film: 'apple-iphone-17-pro-2025', what: 'a light along an edge, macro and orbit' }, { film: 'linear-linear-agent-2026', what: 'the interface as planes in the dark, a band of focus' }, { film: 'linear-releases-2025', what: 'one continuous camera' }, { film: 'nothing-phone-3-2025', what: 'a reveal in silence' }], medium: 'object', world: 'void', type: 'quiet', pace: 'one-take', cut: 'on-motion', camera: 'drift', texture: 'bloom', tone: 'corporate', arcs: ['hero reveal', 'one flow demo', 'manifesto'], music: { mood: 'calm', bpm: 120, score: 'picture' } },
	sketchbook: { name: 'Sketchbook', feel: 'warm, witty, human: somebody is drawing this for you', suits: 'a product for everyone; an idea easier to act out than to show; a story with a character', from: [{ film: 'notion-notion-3-0-agents-2025', what: 'a drawn character that does the work' }], practice: 'ink', medium: 'ink', world: 'gallery', type: 'handwritten', pace: 'one-take', cut: 'in-place', camera: 'drift', texture: 'clean', tone: 'playful', arcs: ['story', 'problem-solution-next-step', 'before-after'], music: { mood: 'bright', bpm: 120, score: 'picture' } },
	handmade: { name: 'Handmade', feel: 'cosy, crafted, a little magical: a small world somebody built', suits: 'a story with a setting; a season or a celebration; a product that wants to feel cared for', from: [{ film: 'apple-hello-macbook-neo-2026', what: 'software made into things that hands move' }], practice: 'craft', medium: 'craft', world: 'warm', type: 'cut-out', pace: 'calm', cut: 'on-motion', camera: 'drift', texture: 'grain', tone: 'playful', arcs: ['story', 'teaser', 'list'], music: { mood: 'calm', bpm: 100, score: 'picture' } },
	needlework: { name: 'Needlework', feel: 'patient, proud, made to last: every mark cost somebody a stitch', suits: 'a badge, a club or a community; something earned; an idea about care or about one thread running through everything', from: [], practice: 'thread', medium: 'thread', world: 'tinted', type: 'stitched', pace: 'calm', cut: 'in-place', camera: 'push', texture: 'clean', tone: 'playful', arcs: ['hero reveal', 'story', 'teaser'], music: { mood: 'calm', bpm: 100, score: 'picture' } },
	'print-shop': { name: 'Print shop', feel: 'graphic, confident, made with ink', suits: 'an idea that builds in steps; a culture, design or community launch; a poster that comes alive', from: [], practice: 'print', medium: 'print', world: 'stock', type: 'condensed', pace: 'steady', cut: 'in-place', camera: 'push', texture: 'grain', tone: 'playful', arcs: ['list', 'manifesto', 'before-after'], music: { mood: 'bright', bpm: 96, score: 'picture' } },
} satisfies Record<string, LookDef>;
export type LookId = keyof typeof LOOKS;

/** A film's look, resolved: every dimension's option written out, so the page and the checks need no tables. */
export interface Look {
	/** the look it starts from, or 'classic' */
	id: LookId | 'classic';
	/** the option chosen along each dimension */
	ids: { medium: MediumId; world: WorldId; type: TypeId; pace: PaceId; cut: CutId; camera: CameraId; texture: TextureId };
	medium: Medium; world: World; type: TypeLook; pace: Pace; cut: Cut; camera: CameraLook; texture: Texture;
	tone: 'corporate' | 'saas' | 'playful';
}
const CLASSIC = { medium: 'screen', world: 'classic', type: 'bold-left', pace: 'steady', cut: 'on-motion', camera: 'push', texture: 'clean' } as const;

/** The look a film's style asks for: a look from the library, with any dimensions swapped for another option. */
export function resolveLook(style: { look?: LookId; mix?: Mix; tone?: 'corporate' | 'saas' | 'playful' } = {}): Look {
	const base = style.look ? LOOKS[style.look] : undefined;
	const ids = { ...CLASSIC, ...(base && { medium: base.medium, world: base.world, type: base.type, pace: base.pace, cut: base.cut, camera: base.camera, texture: base.texture }), ...style.mix };
	return {
		id: style.look ?? 'classic', ids,
		medium: MEDIA[ids.medium], world: WORLDS[ids.world], type: TYPES[ids.type], pace: PACES[ids.pace], cut: CUTS[ids.cut], camera: CAMERAS[ids.camera], texture: TEXTURES[ids.texture],
		tone: style.tone ?? base?.tone ?? 'saas',
	};
}

const lch = (c: Lch, brand: string) => {
	const h = c.h === 'brand' ? hue(oklab(hexRgb(brand))) : c.h;
	const r = (h * Math.PI) / 180;
	return rgbHex(fromLab({ L: c.L, a: c.C * Math.cos(r), b: c.C * Math.sin(r) }));
};
/** The grounds a world paints with these brand colours: its own paper and ink, and the brand colour flat. */
export function worldGrounds(colours: { primary: string; ink: string; paper: string }, world: World): { paper: string; ink: string; brand: string } {
	if (world.own) return grounds(colours);
	return { paper: lch(world.paper, colours.primary), ink: lch(world.ink, colours.primary), brand: colours.primary.toUpperCase() };
}

/** The ground a shot stands on in a world, unless it says. */
export const groundFor = (world: World, type: string): Ground => world.grounds[type] ?? (type === 'end-card' ? 'brand' : world.grounds.default);

/** One line per look, for a model choosing: its dimensions, feel, what it suits and where it comes from. */
export function lookCard(id: LookId): string {
	const l = LOOKS[id];
	return `${id} (${l.name}): ${l.feel}. Suits ${l.suits}. Made of ${MEDIA[l.medium].name.toLowerCase()}${MEDIA[l.medium].builtIn ? '' : ' (custom scenes)'}, world ${WORLDS[l.world].name.toLowerCase()}, type ${TYPES[l.type].name.toLowerCase()}, pace ${PACES[l.pace].name.toLowerCase()}, cuts ${CUTS[l.cut].name.toLowerCase()}, camera ${CAMERAS[l.camera].name.toLowerCase()}, texture ${TEXTURES[l.texture].name.toLowerCase()}, music ${l.music.mood} at ${l.music.bpm} BPM, ${'score' in l.music ? 'score written to picture' : 'cut to a beat'}. From ${[...l.from.map((f) => `${f.film} (${f.what})`), ...('practice' in l ? [`the craft itself (docs/research/media.md, ${l.practice})`] : [])].join('; ')}.`;
}

/** Every option along every dimension, for a model mixing its own look. */
export function mixCard(): string {
	const dim = (name: string, t: Record<string, { name: string; about: string }>) => `${name}: ${Object.entries(t).filter(([k]) => k !== 'classic' && k !== 'bold-left').map(([k, v]) => `${k} (${v.about})`).join('; ')}`;
	return [dim('medium (what the film is made of)', MEDIA), dim('world', WORLDS), dim('type', TYPES), dim('pace', PACES), dim('cut', CUTS), dim('camera', CAMERAS), dim('texture', TEXTURES)].join('\n');
}

/** Whether the hues of a smooth area belong to the brand: within reach of the arc between its primary and accent hues. */
export function brandHues(colours: { primary: string; accent: string }, reach = 35): (h: number) => boolean {
	const [a, b] = [hue(oklab(hexRgb(colours.primary))), hue(oklab(hexRgb(colours.accent)))];
	const gap = ((b - a + 540) % 360) - 180; // the shorter way from a to b, signed
	return (h: number) => {
		const d = ((h - a + 540) % 360) - 180; // h from a, signed
		const along = gap >= 0 ? d : -d;
		const span = Math.abs(gap);
		if (along >= 0 && along <= span) return true;
		return Math.min(Math.abs(d), Math.abs(((h - b + 540) % 360) - 180)) <= reach;
	};
}
