// Resolve the action, then direct it. No product or brand registration.
// A precise local name wins. Never guess an object from a camera move or a cut.
import type { Cue, Spot, Timeline } from '@mgs/spec';
import type { SoundFile } from './recordings.ts';

const roots = (text: string) => new Set(text.toLowerCase().match(/[a-z]+/g)?.flatMap(w => {
	const root = w.replace(/(ing|ed|s)$/, '');
	return [w, root, root.replace(/(.)\1$/, '$1'), root + 'e', w.replace(/(ss|ch|sh|x)es$/, '$1')];
}) ?? []);

const LIQUID = 'water coffee tea milk juice wine beer soda oil drink liquid syrup sauce perfume serum paint';

/** What each bundled recording really is, the words that make it the right one, and the words that rule it out.
 * A description that matches without any of `when` gets the nearest recording there is, and is told so. */
const TRUE_OF: Record<string, { is: string; when: string; not?: string }> = {
	'clock.tick': { is: 'a clock ticking', when: 'clock watch timepiece metronome' },
	'washer.ratchet': { is: 'the heavy selector of an old washing machine', when: 'washer washing ratchet' },
	'washer.door': { is: 'a washing machine door closing', when: 'washer washing' },
	'washer.start': { is: 'the start switch of a washing machine', when: 'washer washing' },
	'washer.spin': { is: 'a washing machine drum turning', when: 'washer washing laundry' },
	'washer.detent': { is: 'a dial clicking into its notch', when: 'dial selector knob detent notch' },
	'washer.turn': { is: 'a hand turning a dial', when: 'dial selector knob' },
	'room.quiet': { is: 'a small quiet room', when: 'room ambience ambiance roomtone' },
	'keyboard.key': { is: 'a computer key', when: 'keyboard key keypress keystroke' },
	'bottle.pour': { is: 'water poured from a bottle', when: LIQUID + ' bottle' },
	'grain.pour': { is: 'grain poured out', when: 'beans bean rice seed sand grains grain particle pellet cereal' },
	'pump.spray': { is: 'one press of a pump spray', when: 'spray spritz mist sprayer atomizer' },
	'aerosol.hiss': { is: 'a deodorant can spraying', when: 'aerosol deodorant spray' },
	'air.jet': { is: 'a burst from a can of compressed air', when: 'air gas pneumatic pressure steam' },
	'cap.pop': { is: 'a lip balm lid popping off', when: 'cap stopper cork jar tube bottle' },
	'switch.click': { is: 'a small switch', when: 'button switch toggle mouse' },
	'switch.snap': { is: 'a larger switch snapping over', when: 'switch toggle rocker' },
	'spring.click': { is: 'a retractable pen clicking', when: 'pen ballpoint plunger' },
	'clasp.latch': { is: 'a seatbelt buckle closing', when: 'buckle clasp belt clip seatbelt' },
	'metal.tap': { is: 'a thin metal object put down', when: 'metal metallic steel brass chrome aluminum aluminium copper titanium' },
	'glass.clink': { is: 'a glass struck lightly', when: 'glass crystal' },
	'wood.knock': { is: 'a wooden drawer knocking shut', when: 'wood wooden timber bamboo oak' },
	'wood.snap': { is: 'two halves of a wooden doll closing', when: 'wood wooden' },
	'surface.land': { is: 'a paperback dropped on a floor', when: 'book table desk surface floor shelf counter ground', not: 'ball basketball football glass metal' },
	'surface.tap': { is: 'a pen tip touching paper', when: 'pen tip paper nib' },
	'motor.rotate': { is: 'an electric hand mixer running', when: 'motor mixer beater' },
	'rotor.whir': { is: 'a table fan', when: 'fan blade rotor ventilator' },
	'air.flow': { is: 'air drawn through a cooker hood', when: 'air airflow breeze draft fan' },
	'mill.grind': { is: 'a coffee grinder', when: 'grind grinder mill burr coffee pepper' },
	'ink.write': { is: 'an ink pen writing', when: 'pen ink nib ballpoint write writing handwriting signature' },
	'felt.draw': { is: 'a felt pen writing', when: 'felt marker' },
	'graphite.scratch': { is: 'a pencil scratching on paper', when: 'pencil graphite' },
	'fabric.rustle': { is: 'laundry being hung up', when: 'fabric cloth ribbon silk textile linen cotton wool fleece laundry curtain sleeve flag' },
	'paper.turn': { is: 'a page turning', when: 'page paper book sheet', not: 'web website app screen browser' },
	'foil.crinkle': { is: 'a food wrapper crumpling', when: 'foil wrapper wrap crinkle' },
};
/** Every bundled recording by the name `foley()` takes, and what it really is. */
export const recordings = () => Object.entries(TRUE_OF).map(([action, { is }]) => ({ action, is }));

/** What plays, when it is only the nearest thing to what was asked for. Exact names and a project's own recordings are never that. */
export function standIn(text: string, action: string): string | undefined {
	const known = TRUE_OF[action];
	if (!known || text === action) return undefined;
	const words = roots(text);
	const has = (list?: string) => !!list?.split(' ').some(s => words.has(s));
	return has(known.when) && !has(known.not) ? undefined : known.is;
}

function family(text: string) {
	const words = roots(text);
	const has = (list: string) => list.split(' ').some(s => words.has(s));
	// Things with a sound of their own that nothing here comes near. Silence and a warning beat a wrong sound.
	if (has('cheer crowd applause applaud audience rain hail thunder')) return undefined;
	const dial = has('dial selector knob bezel crown ratchet detent notch');
	const move = has('turn rotate sweep twist travel roll slide spin move wind tighten');
	const contact = has('click clicker tick clack snap tap press push depress engage retract extend release pop lock unlock latch catch seat close switch toggle flick button');
	const hard = has('metal metallic steel brass chrome aluminum aluminium copper titanium');
	if (has('room ambience ambiance roomtone') && !contact && !has('motor whir grind')) return 'room.quiet';
	if (has('dial crown wheel') && has('wind tick tighten')) return 'washer.detent';
	if (has('keyboard keypress keystroke') || /\b(typing|typed|types (on|in|out))\b/i.test(text)) return 'keyboard.key';
	if (has('clock timepiece metronome watch second') && has('tick tock')) return 'clock.tick';
	if (dial) {
		if (has('ratchet') || (has('heavy') && (move || contact))) return has('tiny small light plastic') ? 'washer.detent' : 'washer.ratchet';
		if (contact || has('detent notch stop')) return 'washer.detent';
		if (move) return 'washer.turn';
	}
	if (has('cap lid stopper cork cover') && !has('laptop notebook computer piano suitcase car') && (contact || has('lift remove open uncap pull off fit out extract unscrew'))) return 'cap.pop';
	if (has('door hatch') && has('shut close slam latch')) return 'washer.door';
	if (has('buckle clasp clip latch dock plug connector carabiner') && (contact || has('insert attach connect fasten'))) return 'clasp.latch';
	if (has('pen ballpoint spring plunger clicker nib') && contact && !has('paper land touch')) return 'spring.click';
	if (has('button switch toggle trigger') && contact && !has('squeeze spray spritz')) {
		if (has('washer washing') && has('start power')) return 'washer.start';
		return has('heavy toggle rocker') ? 'switch.snap' : 'switch.click';
	}
	if (has('spray spritz mist atomize atomise squirt sprayer aerosol') || (has('puff burst') && has('air gas powder ' + LIQUID))) {
		if (has('compress gas air pneumatic')) return 'air.jet';
		return has('aerosol continuous sustained hiss') ? 'aerosol.hiss' : 'pump.spray';
	}
	if (has('hiss steam pneumatic decompress jet') || (has('air gas pressure') && has('release escape vent deflate'))) return 'air.jet';
	if (has('pour trickle glug') || (has('stream') && has(LIQUID))) return has('beans bean rice seed sand grains grain particle pellet cereal') ? 'grain.pour' : 'bottle.pour';
	if (has('write writing scribble scrawl sketch sign trace draw stroke scratch glide drag ink letter underline') && !has('tap land touch')) {
		if (has('pencil graphite chalk')) return 'graphite.scratch';
		if (has('felt marker brush')) return 'felt.draw';
		if (has('pen ink paper nib ballpoint write handwriting stroke signature')) return 'ink.write';
	}
	if (has('page paper sheet book') && has('flip turn rustle slide riffle fold')) return 'paper.turn';
	if ((has('flutter flap swish') || (has('fabric cloth ribbon silk textile linen cotton wool fleece nylon strap sleeve flag') && (move || has('rub brush rustle ripple stroke pull fold drag brush')))) && !has('land place impact')) return 'fabric.rustle';
	if (has('crinkle crumple wrapper foil unwrap')) return 'foil.crinkle';
	if (has('grind crush') || (has('grinder mill burr') && has('run start spin turn whir'))) return 'mill.grind';
	if (has('airflow breeze whoosh wind blow draft') && !has('motor rotor spin blade')) return 'air.flow';
	if (has('whir whirr hum buzz vibration vibrate rev') ||
		(has('motor rotor ventilator compressor engine washer drum blade turbine impeller spindle propeller') && has('spin rotate run turn accelerate coast start stop spool power ramp slow')) ||
		(has('turbine machine impeller') && has('on start run slow speed stop')) || (/\bfan\b/i.test(text) && has('spin rotate run turn on accelerate coast start stop spool power ramp slow speed')) || (has('fan') && has('spin rotate'))) {
		if (has('washer washing drum laundry tumble')) return 'washer.spin';
		return has('rotor fan blade ventilator impeller propeller turbine') ? 'rotor.whir' : 'motor.rotate';
	}
	if (has('knock clink chink clang strike tap hit bump land contact touch place impact thud settle') ||
		(has('set put') && has('down onto on')) || (has('drop') && !/\bdrop of\b/i.test(text))) {
		if (has('glass crystal ceramic clink chink') && !has('land place thud set')) return 'glass.clink';
		if (has('wood wooden timber bamboo oak')) return 'wood.knock';
		if (hard && !has('thud heavy')) return 'metal.tap';
		if (has('tap touch') && has('pen tip paper nib tiny small')) return 'surface.tap';
		return 'surface.land';
	}
	if (contact && has('click clicker clack tick snap lock unlock latch press button switch toggle')) {
		if (has('wood wooden')) return 'wood.snap';
		if (has('start power') && has('washer washing')) return 'washer.start';
		if (has('snap hard heavy')) return 'switch.snap';
		return 'switch.click';
	}
}

/** Match descriptive recording names in a project or a shared licensed collection.
 * Require two meaningful tokens including an action, or an exact action ID. */
function local(text: string, sounds: SoundFile[]) {
	const words = roots(text);
	let best = 0, action: string | undefined;
	for (const s of sounds) {
		if (!s.action) continue;
		const name = s.action.split(/[._-]/).filter(w => w.length > 2 && !['wav', 'mp3', 'the', 'and', 'for', 'loop', 'take'].includes(w));
		const matches = (w: string) => words.has(w) || [...roots(w)].some(s => s.length >= 3 && words.has(s));
		const hits = name.filter(matches);
		if (hits.length < 2 || !matches(name.at(-1)!) || hits.length / name.length < 0.66) continue;
		const score = hits.length / name.length + hits.length + (s.collection ? 0 : 10);
		if (score > best) { action = s.action; best = score; }
	}
	return action;
}

export function resolveAction(text: string, actions: string[], sounds: SoundFile[]) {
	if (actions.includes(text) || sounds.some(s => s.action === text)) return text;
	if (/^[a-z0-9_-]+(\.[a-z0-9_-]+)+$/i.test(text)) return undefined;
	if (/\b(silent|silently|noiseless|noiselessly|inaudible|without sound|no sound)\b/i.test(text)) return undefined;
	return local(text, sounds) ?? family(text);
}

export interface Treatment {
	description: string;
	role: NonNullable<Spot['role']>;
	energy: number;
	profile: 'room' | 'click' | 'body' | 'drive' | 'flow' | 'texture';
	edgeDb: number;
	trimDb: number;
}

export function direct(r: NonNullable<Cue['recording']>, action: string, loop: boolean): Treatment {
	const words = roots(r.action);
	const has = (list: string) => list.split(' ').some(s => words.has(s));
	const profile = action === 'room.quiet' ? 'room'
		: /\.(spin|rotate|whir|grind)$/.test(action) || (loop && has('motor engine machine drill turbine rotor')) ? 'drive'
		: /^(air|bottle|aerosol|pump|grain)\./.test(action) ? 'flow'
		: loop || /^(paper|foil)\./.test(action) || has('creak scrape zip squeak rasp rub scratch') ? 'texture'
		: /\.(land|knock|door|latch|clink)$/.test(action) ? 'body' : 'click';
	const role = r.role ?? (profile === 'room' || has('ambient background distant') ? 'bed'
		: profile === 'click' || action === 'washer.turn' || has('subtle faint tiny') ? 'detail' : 'hero');
	const soft = has('soft softly padded muffled rubber velvet damped felt distant');
	const hard = has('glass steel hard crisp sharp metal metallic bright');
	const energy = r.energy ?? (has('forceful slam heavy intense powerful fast hard') ? 0.88
		: soft || has('quiet gently gentle delicate light lightly small') ? 0.32 : 0.62);
	const edgeDb = (profile === 'click' ? 2.6 : profile === 'drive' ? -1 : 0) +
		(soft ? -5 : hard ? 1.5 : 0) + (energy - 0.5) * 3;
	const trimDb = (profile === 'room' ? -2 : role === 'bed' ? -14 : role === 'detail' ? -8 : 1)
		+ (energy - 0.6) * 9 - (profile === 'click' ? role === 'hero' ? 5 : 6 : 0)
		- (action === 'surface.land' && has('pen light slim tiny small') ? 6 : 0);
	return { description: r.action, profile, role, energy, edgeDb, trimDb };
}

/** Infer a short change of speed only if the description gives a direction.
 * Sampled animation data always wins. */
export function speedCurve(r: NonNullable<Cue['recording']>, action: string) {
	if (!r.duration || r.motion || (!/\.(spin|whir|rotate|flow|grind|jet)$/.test(action) && !action.startsWith('found.'))) return r.motion;
	const up = /\b(spin\w* up|start\w*|accelerat\w*|ramp\w* up|power\w* on)\b/i.test(r.action);
	const down = /\b(stop\w*|slow\w* down|coast\w*|decelerat\w*|fad\w*|power\w* off|wind\w* down)\b/i.test(r.action);
	if (!up && !down) return undefined;
	const duration = r.duration;
	const ramp = Math.min(duration / (up && down ? 2 : 1), 1.3);
	const n = Math.min(4096, Math.max(12, Math.ceil(duration * 20)));
	return Array.from({ length: n }, (_, i) => {
		const t = duration * i / (n - 1);
		const u = Math.min(1, up ? t / ramp : 1, down ? (duration - t) / ramp : 1);
		return u * u * (3 - 2 * u);
	});
}

// A complementary layer has the same spatial perspective and clock as the
// movement. Keep it secondary. Don't add material resonance to every landing.
export function support(action: string, r: NonNullable<Cue['recording']>) {
	if (action === 'rotor.whir') return { action: 'air.flow', level: 0.86, duration: r.duration, motion: r.motion };
	if (action === 'surface.land' && /\b(glass|crystal|ceramic)\b/i.test(r.action))
		return { action: 'glass.clink', level: 0.29, duration: Math.min(0.105, r.duration ?? 1) };
	return undefined;
}

/** Reuse timed physical gestures already supplied by the drawing. A hand-authored
 * cue sheet for that shot takes precedence. Ignore purely graphic gestures. */
export function physicalCues(tl: Timeline): Cue[] {
	const cues = tl.cues.filter(c => c.recording);
	for (const shot of tl.shots) {
		const inShot = (t: number) => t >= shot.start && t < shot.end;
		if (cues.some(c => inShot(c.t) && c.recording && family(c.recording.action) !== 'room.quiet')) continue;
		for (const h of tl.heard) {
			if (!inShot(h.at)) continue;
			if (h.kind === 'strike') cues.push({ t: h.at, gain: h.gain, pan: (h.x - 0.5) * 0.8, kind: 'click',
				recording: { action: h.of + ' tap', distance: h.z, energy: h.force } });
			if (h.kind === 'rub' && h.speed.some(v => v > 0)) {
				const top = h.speed.reduce((a, b) => Math.max(a, b), 0.001);
				const n = Math.min(4096, Math.max(2, h.speed.length));
				const motion = Array.from({ length: n }, (_, i) => Math.max(0, h.speed[Math.round(i * (h.speed.length - 1) / (n - 1))] / top));
				cues.push({ t: h.at, gain: h.gain, pan: ((h.x[0] ?? 0.5) - 0.5) * 0.8, kind: 'click',
					recording: { action: h.of + (h.of === 'paper' ? ' slide' : ' stroke'), duration: h.speed.length / h.rate, motion } });
			}
		}
	}
	return cues.sort((a, b) => a.t - b.t);
}
