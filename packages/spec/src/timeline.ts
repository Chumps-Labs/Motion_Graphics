// compile(): spec + brand + screens + format -> timeline. The timeline has exact times (seconds, snapped to frames),
// camera moves and sound cues. The renderer, the sound mixer and the checker all read this one object.
import { frameFor, frameRegion, HOME, moveSeconds, phoneRect, through, toStage, union, windowRect, type Camera, type Frame, type Rect } from './layout.ts';
import type { Action, Brand, CueKind, Format, Shot, SoundDesign, Spot, Video } from './schema.ts';
import type { Prop } from './prop.ts';
import { groundFor, resolveLook, type Look, type SoundPalette, type Transition } from './looks.ts';

// ---------------------------------------------------------------- captured screens
export interface Region { name: string; /** regions that belong together, like the rows of a list; usable as a target */ group?: string; rect: Rect; /** asset key of the region's own picture */ layer: string; /** what the picture covers: the region plus room for its shadow, within the page */ pic: Rect }
export interface ScreenText { text: string; px: number; rect: Rect; /** as the page drew it, so a live copy can take over from the picture */ font?: string; weight?: number; color?: string; track?: number }
export interface Screen { name: string; width: number; height: number; /** captured pixels per CSS px */ scale: number; base: string; regions: Region[]; texts: ScreenText[] }
export type ScreenMap = Record<string, Screen>;
/** The regions a name in a spec stands for: one region, or a whole group. */
export const regionsOf = (s: Screen, target: string): Region[] => s.regions.filter((r) => r.name === target || r.group === target);

/** Drops the card a group lies on, which is far bigger than its members. */
function pieces(rs: Region[]): Region[] {
	const typical = rs.map((r) => r.rect.h).sort((a, b) => a - b)[Math.floor(rs.length / 2)];
	return rs.filter((r) => r.rect.h <= typical * 2);
}

export interface ClipInfo { key: string; width: number; height: number; frames: number }

// ---------------------------------------------------------------- timeline
export type { CueKind } from './schema.ts';
/** `t` is where the sound's peak lands, in seconds. */
export interface Cue { t: number; kind: CueKind; gain: number; pan: number; /** for notes: how far up the scale; for drops: how far down */ step?: number; recording?: Pick<Spot, 'action' | 'distance' | 'duration' | 'take'> }
export interface Run { text: string; em: boolean }
export interface Caption { at: number; runs: Run[] }
export interface CameraMove { at: number; dur: number; from: Camera; to: Camera; /** regions that stay lit while the rest dims */ spot?: string[] }
export interface Press { at: number; land: number; x: number; y: number; region: string }

interface Base {
	id: string;
	start: number;
	end: number;
	/** The shot stays on screen until here, under the next one's transition. */
	until: number;
	backdrop: 'brand' | 'paper' | 'ink';
	transition: { kind: Transition; dur: number };
	/** At a cut, how motion carries across it: what leaves goes this way, and what arrives keeps going the same way. */
	seam?: { in?: Seam; out?: Seam };
	/** In a film that changes style: this shot's own look, the colours that differ from the brand's, and what its sounds are played in. */
	own?: Look; colours?: Partial<Brand['colours']>; palette?: SoundPalette; design?: SoundDesign;
}
/** The direction motion takes across a cut: a short travel, towards the viewer (push) or away (pull), or a whip. */
export type Seam = 'left' | 'right' | 'up' | 'down' | 'push' | 'pull' | 'whip';
// Times inside a shot are relative to its start.
export type TStatement = Base & { type: 'statement'; lines: { at: number; runs: Run[] }[]; cards?: { screen: string; regions: string[] } };
export type TUi = Base & {
	type: 'ui'; enter: 'tilt' | 'rise'; device: 'window' | 'phone'; window: Rect; settle: number; regionsAt: number;
	/** `order` lists the regions that change, in the order they change, `step` seconds apart */
	screens: { at: number; name: string; order: string[]; step: number }[]; captions: Caption[]; moves: CameraMove[]; presses: Press[];
};
export type TLayers = Base & { type: 'ui-layers'; screen: string; explode: number; lines: { at: number; runs: Run[] }[] };
export type TMetric = Base & { type: 'metric'; value: number; from: number; decimals: number; prefix: string; suffix: string; grouping: boolean; label: Run[]; countAt: number; countDur: number };
export type TClip = Base & { type: 'clip'; window: Rect; clip: ClipInfo; captions: Caption[] };
export type TCode = Base & { type: 'code'; file?: string; lines: { text: string; kind: 'same' | 'del' | 'add' }[]; changeAt: number; captions: Caption[] };
export type TEnd = Base & { type: 'end-card'; cta: Run[]; tagline: Run[]; gather?: string; look: '2d' | '3d'; logoAt: number; nameAt: number; ctaAt: number };
/** 3D: a captured screen on a 3D device. `ready` is when the device has arrived (and a laptop has opened). */
export type TDevice = Base & { type: 'device'; screen: string; device: 'phone' | 'laptop'; move: 'rise' | 'orbit' | 'open'; ready: number; sweep: number; lines: { at: number; runs: Run[] }[] };
export type TCustom = Omit<Base, 'backdrop'> & { type: 'custom'; /** the scene paints its own */ backdrop: 'none'; scene: string; /** hash of the scene's code, so an edit redraws only its own shots */ code: string; music: MusicMarks };
/** 3D: a prop of the project's own. */
export type TProp = Base & { type: 'prop'; prop: string; move: 'turn' | 'spin' | 'rise' | 'float' | 'drop'; ready: number; lines: { at: number; runs: Run[] }[] };
export type TShot = TStatement | TUi | TLayers | TMetric | TClip | TCode | TDevice | TProp | TEnd | TCustom;
/** The device a `device` shot shows: auto picks a phone for a screen narrower than a tablet. */
export const deviceFor = (d: 'auto' | 'phone' | 'laptop', s: Screen): 'phone' | 'laptop' => (d === 'auto' ? (s.width < 700 ? 'phone' : 'laptop') : d);
/** Shots drawn with the 3D kit, which the page then loads. */
export const is3d = (s: TShot) => s.type === 'device' || s.type === 'prop' || (s.type === 'end-card' && s.look === '3d');

/** What a custom scene asks of the music. Times are seconds into the shot. */
export interface MusicMarks {
	/** how full the arrangement is from each time on: 0 sparse, 1 quiet, 2 building, 3 full, 4 everything */
	energy?: [at: number, level: number][];
	/** Pause the backing music over a beat. On a picture score this pauses the entire score. */
	hush?: [from: number, to: number][];
	/** Silence every bus, including effects and room tails, in either score. */
	silence?: [from: number, to: number][];
	/** the progression arrives at its home chord here; use a downbeat */
	home?: number;
	/** the last chord lands here and rings out; for the end of the video */
	final?: number;
	/** the harmony, where the story turns: from each time on, a chord as semitones above the key's root, bass first. For a score written to picture */
	chords?: [at: number, chord: number[]][];
	/** in a score written to picture: this shot alone has a pulse, drums and bass at the film's tempo in the chords that sound, as full as `energy` says. It begins on the shot's first beat and goes on to its end, or to `beatTo` */
	beat?: 'bright' | 'calm' | 'driving';
	/** when the pulse stops, dead, if not with the shot */
	beatTo?: number;
	/** in a score written to picture: how loud the shot is against the rest of the film, over time; 1 is as it comes, 0.5 half as loud */
	fader?: [at: number, gain: number][];
}

/** What something on screen is made of, as the ear knows it: how the notes of its ring are spaced and how fast they die. */
export type Matter = 'glass' | 'steel' | 'wood' | 'stone' | 'plastic' | 'felt' | 'string' | 'tine' | 'skin' | 'paper' | 'clay' | 'bubble';
/** What is dragged over what: a pencil or chalk on paper, a marker, a brush, a sheet of paper, cloth. */
export type Rub = 'pencil' | 'marker' | 'chalk' | 'brush' | 'paper' | 'cloth';
/** Where a sound comes from: x 0 left to 1 right, z 0 near to 1 far (further is quieter, darker and more of the room). `room` plays this one sound in another palette than its shot's. */
interface Place { gain: number; x: number; z: number; room?: SoundPalette }
/**
 * A sound with its cause on screen, in a score written to picture (docs/research/sound.md). Curves are sampled from the very
 * functions the scene draws with, so the sound moves exactly as the picture does. `at` is in seconds: into the shot when a scene
 * tells it, into the video in a timeline.
 */
export type Heard =
	/** two things touch. size 0 (a bead) to 1 (a door); force 0..1 makes it louder and brighter; tone counts up the chord that is sounding, semi is an exact note above the key */
	| ({ kind: 'strike'; at: number; of: Matter; size: number; force: number; tone?: number; semi?: number; /** rings longer (over 1) or shorter */ ring: number } & Place)
	/** something moves through air: speed in frame widths a second */
	| { kind: 'air'; at: number; rate: number; speed: number[]; x: number[]; z: number[]; size: number; gain: number; room?: SoundPalette }
	/** something is drawn or dragged: the scratch of it, at its own speed */
	| { kind: 'rub'; at: number; rate: number; of: Rub; speed: number[]; x: number[]; gain: number; room?: SoundPalette }
	/** light: the chord, opening and brightening as the light does (0..1) */
	| { kind: 'glow'; at: number; rate: number; level: number[]; x: number[]; tones?: number[]; gain: number; room?: SoundPalette }
	/** one held note that bends with the picture: pitch in semitones above the key; edge 0 is a pure tone, 1 is full of overtones */
	| { kind: 'tone'; at: number; rate: number; level: number[]; pitch: number[]; x: number[]; edge: number[]; gain: number; room?: SoundPalette }
	/** a big moment: something gathers for `build` seconds, everything holds its breath for `breath`, then it lands */
	| { kind: 'hit'; at: number; weight: number; build: number; breath: number; of: Matter; x: number; gain: number; /** false: it gathers and never lands, a promise for later */ lands?: boolean; room?: SoundPalette };

/** What a custom scene says about itself, asked for by running it in the browser. Times are seconds into the shot. */
export interface Told { cues: { kind: CueKind; at: number; gain?: number; /** 0 left edge, 1 right edge */ x?: number; step?: number; recording?: Cue['recording'] }[]; music: MusicMarks; heard?: Heard[] }

export interface Timeline {
	frame: Frame;
	fps: number;
	frames: number;
	bpm: number;
	tone: 'corporate' | 'saas' | 'playful';
	/** the film's look, every dimension resolved (docs/research/looks.md) */
	look: Look;
	brand: Brand;
	screens: ScreenMap;
	shots: TShot[];
	cues: Cue[];
	/** sounds tied to what moves, shines and touches on screen, in video time (a score written to picture) */
	heard: Heard[];
	/** asset key of the custom scenes' code */
	code?: string;
	/** the project's assets from the library, by name */
	library?: Record<string, LibraryAsset>;
	/** the project's props, by name */
	props?: Record<string, Prop>;
}

/** The look a shot asks for: a whole one of its own, or its own mix on top of the film's. Nothing when it asks for neither. */
export const ownLook = (film: Video['style'], shot?: Video['shots'][number]['style']): Look | undefined => (shot?.look ? resolveLook({ look: shot.look, mix: shot.mix }) : shot?.mix ? resolveLook({ look: film.look, mix: { ...film.mix, ...shot.mix } }) : undefined);
/** The look a shot is made in: its own, or the film's. */
export const lookOf = (tl: Pick<Timeline, 'look'>, s: Pick<TShot, 'own'>): Look => s.own ?? tl.look;
/** The film as one of its shots sees it: with the shot's own look and colours, if it has them. */
export const filmFor = <T extends Pick<Timeline, 'look' | 'brand'>>(tl: T, s: Pick<TShot, 'own' | 'colours'>): T => (s.own || s.colours ? { ...tl, look: s.own ?? tl.look, brand: { ...tl.brand, colours: { ...tl.brand.colours, ...s.colours } } } : tl);

export interface SceneCode { /** asset key of the script with all scenes */ key: string; /** scene name -> hash of its code */ hashes: Record<string, string> }
/** An asset from the library, as the page loads it: `/asset/<key>/<main>`, and for a material its maps, for a font its weights. */
export interface LibraryAsset { key: string; kind: 'model' | 'hdri' | 'material' | 'icon' | 'font' | 'glsl'; main: string; maps?: Record<string, string>; family?: string; weights?: number[] }
export interface Sources { brand: Brand; screens: ScreenMap; /** by shot id */ clips?: Record<string, ClipInfo>; scenes?: SceneCode; /** by shot id */ told?: Record<string, Told>; /** the project's assets from the library, by name */ library?: Record<string, LibraryAsset>; /** the project's props, by name */ props?: Record<string, Prop> }

/** "Close *faster*" -> runs. */
export function runs(text: string): Run[] {
	return text.split(/(\*[^*]+\*)/).filter(Boolean).map((s) => (/^\*[^*]+\*$/.test(s) ? { text: s.slice(1, -1), em: true } : { text: s, em: false }));
}
export const plain = (r: Run[]) => r.map((x) => x.text).join('');

// Each world has its grounds: which shots stand on paper, ink or the brand colour unless they say (looks.ts).
/** How long each kind of hand-over takes, in seconds: the cuts, swaps, dips and glitches are instant. */
const OVERLAP: Partial<Record<Transition, number>> = { blur: 0.45, push: 0.75, wipe: 0.75 };

/** Seconds for one clip frame range: how many composition frames a clip shot needs. */
export const clipFrames = (video: Video, shot: Shot) => Math.ceil(((shot.beats * 60) / video.music.bpm + 1) * video.fps);

export function compile(video: Video, format: Format, src: Sources): Timeline {
	const f = frameFor(format);
	const { fps } = video;
	const beat = 60 / video.music.bpm;
	const snap = (t: number) => Math.round(t * fps) / fps;
	const cues: Cue[] = [];
	const heard: Heard[] = [];
	const shots: TShot[] = [];
	let beatAt = 0;
	const look = resolveLook(video.style);

	video.shots.forEach((shot, i) => {
		const start = snap(beatAt * beat);
		beatAt += shot.beats;
		const end = snap(beatAt * beat);
		const len = end - start;
		for (const { at, x = 0.5, gain = 1, ...recording } of shot.style?.foley ?? []) {
			if (at >= len) throw new Error(`${shot.id}: ${recording.action} at ${at}s is outside the shot`);
			cues.push({ kind: 'click', t: start + at, pan: (x * 2 - 1) * 0.4, gain, recording });
		}
		const own = ownLook(video.style, shot.style);
		const backdrop = ('backdrop' in shot && shot.backdrop) || groundFor((own ?? look).world, shot.type);
		const prev = shots[i - 1];
		// The look's cut: most hand-overs one way, and another where the ground changes, which marks a new chapter.
		const turn = !!prev && prev.backdrop !== backdrop;
		const kind: Transition = i === 0 ? 'cut' : shot.transition ?? video.style.transition ?? (turn ? look.cut.turn : look.cut.main);
		const transition = { kind, dur: snap(OVERLAP[kind] ?? 0) };
		const base: Base = { id: shot.id, start, end, until: end, backdrop: backdrop as Base['backdrop'], transition, ...(own && { own }), ...(shot.style?.colours && { colours: shot.style.colours }), ...(shot.style?.palette && { palette: shot.style.palette }) };
		if (shot.style?.design) base.design = shot.style.design;
		if (prev) prev.until = Math.min(prev.end + transition.dur, end);
		const cue = (t: number, k: CueKind, gain = 1, x = f.w / 2, step?: number) => cues.push({ t: start + t, kind: k, gain, step, pan: Math.round(((x / f.w) * 2 - 1) * 40) / 100 });
		if (kind === 'push' || kind === 'wipe' || kind === 'blur' || kind === 'zoom') cue(kind === 'zoom' ? -0.1 : 0.2, 'whoosh', shot.type === 'statement' ? 0.7 : 0.85);
		if (kind === 'glitch') cue(-0.02, 'swish', 0.5);
		// A cut lands on motion: the last shot leaves along a seam and this one arrives along it (craft: cut-on-action, measured:
		// a quarter of moves in top films speed up into their end). Sideways mostly, up every third cut, and towards the viewer
		// into 3D and the end card. A short swish peaks on the cut.
		if (prev && (kind === 'cut' || kind === 'zoom')) {
			const deep = kind === 'zoom' || shot.type === 'device' || shot.type === 'prop' || shot.type === 'end-card';
			const way: Seam = deep ? 'push' : i % 3 === 2 ? 'up' : 'left';
			prev.seam = { ...prev.seam, out: way };
			base.seam = { in: way };
			// A custom scene brings its own sounds (and its own silences): no swish where one meets the cut.
			if (shot.type !== 'custom' && prev.type !== 'custom') cue(-0.04, 'swish', 0.45);
		}
		const b = (n: number) => snap(start + n * beat) - start; // beat n of this shot
		// Let a transition open the frame first. The very first shot is already moving at frame 0: it's also the thumbnail.
		const intro = i === 0 ? -0.3 : kind === 'cut' || kind === 'swap' || kind === 'glitch' || kind === 'zoom' ? 0 : kind === 'dip' ? 0.12 : 0.22;

		switch (shot.type) {
			case 'statement': {
				const gap = shot.beats >= shot.lines.length * 2 + 2 ? 1 : 0.5;
				const lines = shot.lines.map((l, n) => ({ at: snap(intro + n * gap * beat), runs: runs(l) }));
				lines.forEach((l) => cue(l.at + 0.12, l.runs.some((r) => r.em) ? 'bloom' : 'swish', 0.55));
				const cards = shot.cards && { screen: shot.cards.screen, regions: pieces(regionsOf(src.screens[shot.cards.screen], shot.cards.group)).map((r) => r.name) };
				shots.push({ ...base, type: 'statement', lines, cards });
				break;
			}
			case 'ui': {
				// The first look at the product gets a rise into it.
				if (i && !shots.some((s) => s.type === 'ui' || s.type === 'clip')) cues.push({ t: start, kind: 'riser', gain: 0.6, pan: 0 });
				const ui = compileUi(shot, base, f, src.screens, { beat, b, snap, intro, cue, len });
				shots.push(ui);
				break;
			}
			case 'ui-layers': {
				const explode = b(shot.beats >= 8 ? 2 : 1);
				cue(explode + 0.35, 'whoosh', 0.9);
				cue(explode + 0.75, 'bloom', 0.8);
				const lines = shot.lines.map((l, n) => ({ at: snap(explode + 0.6 + n * beat), runs: runs(l) })); // once the window has moved out of the way
				shots.push({ ...base, type: 'ui-layers', screen: shot.screen, explode, lines });
				break;
			}
			case 'metric': {
				const countAt = snap(intro + 0.1);
				const land = b(Math.min(3, shot.beats - 1));
				const countDur = land - countAt;
				// Ticks slow down with the count (it eases out), then the number lands with a soft hit.
				for (let n = 1; n <= 9; n++) cue(countAt + countDur * (1 - (1 - n / 10) ** 0.45), 'tick', 0.35 + n * 0.03);
				cue(land, 'impact', 0.6);
				shots.push({ ...base, type: 'metric', value: shot.value, from: shot.from, decimals: shot.decimals, prefix: shot.prefix, suffix: shot.suffix, grouping: shot.grouping, label: runs(shot.label), countAt, countDur });
				break;
			}
			case 'clip': {
				const clip = src.clips?.[shot.id];
				if (!clip) throw new Error(`shot "${shot.id}": the recording was not prepared`);
				const window = windowRect(f, clip.width, clip.height, !!shot.caption);
				shots.push({ ...base, type: 'clip', window, clip, captions: shot.caption ? [{ at: snap(intro + 0.1), runs: runs(shot.caption) }] : [] });
				break;
			}
			case 'code': {
				const lines = diffLines(shot.before, shot.after);
				const changeAt = b(shot.beats >= 6 ? 2 : 1);
				lines.filter((l) => l.kind !== 'same').forEach((l, k) => cue(changeAt + 0.06 + k * 0.09, l.kind === 'del' ? 'drop' : 'note', 0.8, f.w / 2, k));
				cue(changeAt + 0.2 + lines.filter((l) => l.kind !== 'same').length * 0.09, 'confirm', 0.8);
				shots.push({ ...base, type: 'code', file: shot.file, lines, changeAt, captions: shot.caption ? [{ at: snap(intro + 0.1), runs: runs(shot.caption) }] : [] });
				break;
			}
			case 'end-card': {
				// With `gather`, the product's pieces need two beats to fly together; the logo lands on the hit.
				const logoAt = shot.gather ? b(2) : 0;
				const ctaAt = b(Math.min(shot.gather ? 4 : 2, shot.beats - 1));
				cue(logoAt + (shot.gather ? 0 : 0.1), 'impact', 1);
				cue(logoAt + 0.3, 'chime', 0.7);
				cue(ctaAt + 0.08, 'pop', 0.8);
				if (i || shot.gather) cue(logoAt, 'riser', 0.75);
				if (shot.look === '3d') cue(0.15, 'whoosh', 0.8); // the tile flies in
				shots.push({ ...base, type: 'end-card', cta: runs(shot.cta), tagline: runs(shot.tagline ?? ''), gather: shot.gather, look: shot.look, logoAt, nameAt: snap(logoAt + (shot.gather ? 0.12 : intro + 0.1)), ctaAt });
				break;
			}
			case 'prop': {
				const ready = b(shot.move === 'drop' ? 1 : 1.5);
				cue(0.12, shot.move === 'drop' ? 'whoosh' : 'swish', 0.8, f.w * 0.65);
				if (shot.move === 'drop') cue(ready, 'impact', 0.8);
				const lines = shot.lines.map((l, n) => ({ at: snap(Math.max(intro, 0) + b(1) + n * 0.5 * beat), runs: runs(l) }));
				lines.forEach((l) => cue(l.at + 0.12, l.runs.some((r) => r.em) ? 'bloom' : 'swish', 0.5));
				shots.push({ ...base, type: 'prop', prop: shot.prop, move: shot.move, ready, lines });
				break;
			}
			case 'device': {
				const device = deviceFor(shot.device, src.screens[shot.screen]);
				const move = device === 'phone' && shot.move === 'open' ? 'rise' : shot.move;
				if (i && !shots.some((s) => s.type === 'ui' || s.type === 'clip' || s.type === 'device')) cues.push({ t: start, kind: 'riser', gain: 0.6, pan: 0 });
				// The device arrives (a laptop opens) in a beat and a half, then a light runs across it.
				const ready = b(move === 'open' ? 2 : 1.5);
				const sweep = b(Math.min(shot.beats - 2, 3));
				cue(0.12, 'whoosh', 0.9, f.w * 0.65);
				if (move === 'open') cue(ready - 0.05, 'impact', 0.5);
				cue(sweep + 0.4, 'swish', 0.5);
				const lines = shot.lines.map((l, n) => ({ at: snap(Math.max(intro, 0) + b(1) + n * 0.5 * beat), runs: runs(l) }));
				lines.forEach((l) => cue(l.at + 0.12, l.runs.some((r) => r.em) ? 'bloom' : 'swish', 0.5));
				shots.push({ ...base, type: 'device', screen: shot.screen, device, move, ready, sweep, lines });
				break;
			}
			case 'custom': {
				const told = src.told?.[shot.id];
				for (const c of told?.cues ?? []) {
					if (!c.recording) cue(c.at, c.kind, c.gain, (c.x ?? 0.5) * f.w, c.step);
					else {
						if (!Number.isFinite(c.at) || c.at < 0 || c.at >= len) throw new Error(`${shot.id}: ${c.recording.action} at ${c.at}s is outside the shot`);
						cues.push({ kind: c.kind, t: start + c.at, pan: ((c.x ?? 0.5) * 2 - 1) * 0.4, gain: c.gain ?? 1, recording: c.recording });
					}
				}
				for (const h of told?.heard ?? []) heard.push({ ...h, at: start + h.at });
				shots.push({ ...base, backdrop: 'none', type: 'custom', scene: shot.scene, code: src.scenes?.hashes[shot.scene] ?? '', music: told?.music ?? {} });
				break;
			}
		}
	});
	const frames = Math.round(beatAt * beat * fps);
	return { frame: f, fps, frames, bpm: video.music.bpm, tone: look.tone, look, brand: src.brand, screens: src.screens, shots, cues: cues.filter((c) => c.t >= 0).sort((a, b) => a.t - b.t), heard: heard.sort((a, b) => a.at - b.at), ...(src.scenes && { code: src.scenes.key }), ...(src.library && Object.keys(src.library).length && { library: src.library }), ...(src.props && Object.keys(src.props).length && { props: src.props }) };
}

/** The lines of two versions of a text, as kept, removed and added (a longest-common-subsequence diff). */
export function diffLines(before: string, after: string): TCode['lines'] {
	const [a, b] = [before.replace(/\r/g, '').split('\n'), after.replace(/\r/g, '').split('\n')];
	const L = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
	for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
	const out: TCode['lines'] = [];
	let [i, j] = [0, 0];
	while (i < a.length || j < b.length) {
		if (i < a.length && j < b.length && a[i] === b[j]) { out.push({ text: a[i], kind: 'same' }); i++; j++; }
		else if (j < b.length && (i === a.length || L[i][j + 1] >= L[i + 1][j])) out.push({ text: b[j++], kind: 'add' });
		else out.push({ text: a[i++], kind: 'del' });
	}
	// A removed line reads best right above the line that replaces it.
	for (let k = 1; k < out.length; k++) if (out[k].kind === 'del' && out[k - 1].kind === 'add') [out[k - 1], out[k]] = [out[k], out[k - 1]];
	return out;
}

interface UiTools { beat: number; len: number; intro: number; b: (n: number) => number; snap: (t: number) => number; cue: (t: number, k: CueKind, gain?: number, x?: number, step?: number) => void }

function compileUi(shot: Extract<Shot, { type: 'ui' }>, base: Base, f: Frame, screens: ScreenMap, { b, snap, intro, cue }: UiTools): TUi {
	let screen = screens[shot.screen];
	const captioned = !!shot.caption || shot.actions.some((a) => a.caption);
	const window = (shot.device === 'phone' ? phoneRect : windowRect)(f, screen.width, screen.height, captioned);
	const captions: Caption[] = shot.caption ? [{ at: snap(intro + 0.15), runs: runs(shot.caption) }] : [];
	const seen: TUi['screens'] = [{ at: 0, name: shot.screen, order: [], step: 0 }];
	const moves: CameraMove[] = [];
	const presses: Press[] = [];

	// The window arrives and settles first; the remaining beats are shared between the actions.
	const n = shot.actions.length;
	const open = shot.actions.filter((a) => !a.beats).length;
	// The opening caption is read before the first click: give it 4 beats, and if the actions' own beats leave less, shrink them
	// to fit the shot rather than run past its end.
	const asked = shot.actions.reduce((s, a) => s + (a.beats ?? 0), 0);
	const room = shot.beats - (shot.caption ? 4 : 2) - open * 2;
	const squeeze = asked > room && asked ? Math.max(0, room) / asked : 1;
	const beatsOf = (a: Action) => (a.beats ? Math.max(2, Math.round(a.beats * squeeze)) : 0);
	const fixed = shot.actions.reduce((s, a) => s + beatsOf(a), 0);
	const lead = !n ? shot.beats : open ? Math.max(2, Math.min(4, shot.beats - fixed - open * 3)) : Math.max(2, shot.beats - fixed);
	const share = open ? Math.max(2, Math.floor((shot.beats - lead - fixed) / open)) : 0;
	const settle = snap(intro + 0.95);
	const regionsAt = snap(intro * 0.5); // the window arrives with its content
	for (let i = 0; i < Math.min(3, screen.regions.length); i++) cue(regionsAt + 0.1 + i * 0.09, 'tick', 0.4);

	let cam = HOME(f);
	let at = lead;
	const rectOf = (...names: string[]) => toStage(window, screen.width, union(names.flatMap((n) => regionsOf(screen, n)).map((r) => r.rect)));
	const maxZoom = (screen.scale * screen.width) / window.w; // one captured pixel per output pixel
	const go = (t: number, to: Camera, spot?: string[]) => {
		const dur = snap(moveSeconds(f, cam, to));
		moves.push({ at: t, dur, from: cam, to, spot });
		cue(t + dur * 0.5, 'whoosh', 0.5);
		cam = to;
	};
	for (const a of shot.actions) {
		const t = b(at);
		const beats = a.beats ? beatsOf(a) : share;
		if (a.caption) captions.push({ at: snap(t + 0.1), runs: runs(a.caption) });
		if ('click' in a) {
			const r = rectOf(a.click);
			const view = through(f, cam, r);
			const inside = view.x >= f.safe.x && view.x + view.w <= f.safe.x + f.safe.w && view.y >= f.caption.y + f.caption.h && view.y + view.h <= f.h * 0.94;
			if (!inside) {
				// Show the button with its surroundings, not alone: at least half the window's width, kept inside the window.
				const w = Math.min(window.w, Math.max(r.w, window.w * 0.5));
				const h = Math.max(r.h, w * 0.5);
				const x = Math.min(Math.max(window.x, r.x + r.w / 2 - w / 2), window.x + window.w - w);
				go(t, frameRegion(f, { x, y: Math.max(window.y, r.y + r.h / 2 - h / 2), w, h }, maxZoom));
			}
			const press = b(at + (beats >= 4 ? 2 : 1));
			presses.push({ at: t, land: snap(press - 0.1), x: r.x + r.w * 0.62, y: r.y + r.h * 0.6, region: a.click });
			cue(press, 'click', 1, through(f, cam, r).x);
			if (a.to) {
				const old = new Map(screen.regions.map((x) => [x.name, x.layer]));
				screen = screens[a.to];
				// The change ripples outwards from the click.
				const near = (x: Region) => { const c = toStage(window, screen.width, x.rect); return Math.hypot(c.x + c.w / 2 - (r.x + r.w / 2), (c.y + c.h / 2 - (r.y + r.h / 2)) * 1.6); };
				const changed = screen.regions.filter((x) => old.get(x.name) !== x.layer);
				// The card under a list changes just before the first of its rows.
				const rank = new Map(changed.map((x) => [x.name, near(x)]));
				for (const x of changed) if (x.group) {
					const card = screen.regions.find((c) => c.group === x.group)!.name;
					if (rank.has(card)) rank.set(card, Math.min(rank.get(card)!, near(x) - 1));
				}
				const order = changed.sort((x, y) => rank.get(x.name)! - rank.get(y.name)!).map((x) => x.name);
				const step = Math.min(0.1, 1.1 / Math.max(1, order.length));
				const at0 = snap(press + 0.1);
				seen.push({ at: at0, name: a.to, order, step });
				if (order.length > 3) order.slice(1).forEach((x, k) => cue(at0 + (k + 1) * step + 0.06, 'note', 0.75, through(f, cam, rectOf(x)).x, k));
				cue(at0 + order.length * step + 0.12, 'confirm', 0.9);
			}
		} else if (a.zoom === 'out') go(t, HOME(f));
		else {
			const names = [a.zoom].flat();
			go(t, frameRegion(f, rectOf(...names), maxZoom), names.flatMap((n) => regionsOf(screen, n)).map((x) => x.name));
		}
		at += beats;
	}
	return { ...base, type: 'ui', enter: shot.enter, device: shot.device, window, settle, regionsAt, screens: seen, captions, moves, presses };
}
