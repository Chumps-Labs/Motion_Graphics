// Decide what gets the listener's attention before synthesizing any samples.
import type { Heard, Matter, MediumId, SoundDesign, SoundPalette, Timeline, TShot, Video } from '@mgs/spec';
import { SR } from './dsp.ts';

export type Character = Exclude<SoundDesign['character'], 'auto' | undefined>;
export type Direction = SoundDesign & Required<Pick<SoundDesign, 'body' | 'detail' | 'focus' | 'space'>> & { character: Character };
type Music = Video['music'];
const medium: Record<Exclude<MediumId, 'own'>, Character> = {
	screen: 'interface', object: 'mechanical', gloss: 'liquid', craft: 'craft', ink: 'ink', print: 'print', thread: 'thread',
};
const inRoom: Record<SoundPalette, Character> = {
	studio: 'mechanical', hall: 'mechanical', glow: 'liquid', stage: 'craft', tape: 'print', table: 'ink', cloth: 'thread',
};

/** For an unregistered medium use physical evidence before falling back to its space. */
function infer(tl: Timeline, s: TShot, music: Music): Character {
	const look = s.own ?? tl.look;
	if (look.ids.medium !== 'own') {
		if (look.ids.medium === 'screen' && (s.type === 'prop' || s.type === 'device')) return 'mechanical';
		return medium[look.ids.medium];
	}
	const events = tl.heard.filter(h => h.at >= s.start && h.at < s.end);
	const count = (of: string) => events.filter(h => 'of' in h && h.of === of).length;
	if (count('cloth') && count('string')) return 'thread';
	if (count('pencil') || count('marker') || count('chalk')) return 'ink';
	if (count('clay')) return 'craft';
	if (count('bubble')) return 'liquid';
	if (count('steel') + count('stone') > count('paper')) return 'mechanical';
	if (count('paper')) return 'print';
	if (count('cloth') || count('string')) return 'thread';
	return inRoom[s.palette ?? s.own?.medium.sound ?? music.palette ?? look.medium.sound];
}

export function directionFor(tl: Timeline, music: Music, s: TShot): Direction | undefined {
	if (music.design === false) return;
	const d = { detail: 1, body: 1, focus: 1, space: 1, ...music.design, ...s.design };
	const character = d.character && d.character !== 'auto' ? d.character : infer(tl, s, music);
	return { ...d, character };
}

export const shotAt = (tl: Timeline, t: number) => tl.shots.findLast(s => t >= s.start - 1e-6) ?? tl.shots[0];
export const material: Record<Character, Matter> = {
	interface: 'plastic', mechanical: 'steel', liquid: 'bubble', ink: 'wood', print: 'paper', craft: 'wood', thread: 'skin',
};

export interface Treatment extends Direction { trim: number; seed: number }

/** Stable with respect to unrelated insertions. Only simultaneous contacts and rapid repeats
 * share headroom. Preserve the first attack, the chord and the director's actual timing. */
export function treatments(tl: Timeline, music: Music, events: Heard[]): Treatment[] | undefined {
	if (music.design === false) return;
	const directions = new Map(tl.shots.map(s => [s, directionFor(tl, music, s)!]));
	const last = new Map<string, { at: number; load: number }>();
	const serial = new Map<number, number>();
	return events.map(h => {
		const s = shotAt(tl, h.at);
		const d = directions.get(s)!;
		const choice = s.design?.character ?? (music.design || {}).character ?? 'auto';
		const character = h.room && choice === 'auto' ? inRoom[h.room] : d.character;
		const frame = Math.round(h.at * SR);
		const n = serial.get(frame) ?? 0;
		serial.set(frame, n + 1);
		const seed = Math.imul(frame, 0x85ebca6b) + music.seed * 101 + n * 7919;
		let trim = 1;
		if (h.kind === 'strike' && h.gain > 0) {
			const key = character + h.of;
			const prev = last.get(key);
			const load = prev ? prev.load * Math.exp(-Math.max(0, h.at - prev.at) / 0.075) : 0;
			last.set(key, { at: h.at, load: load + Math.min(1, h.gain) });
			trim = 1 / Math.sqrt(1 + d.focus * Math.min(2, load * (h.semi != null ? 0.2 : 0.48)));
		}
		return { ...d, character, trim, seed };
	});
}

/** A linked, feed-forward fader. Short accents part the music gently, sustained
 * friction and strings do not make the whole score pump. Never sum overlapping dips. */
export function focusCurve(events: Heard[], plans: Treatment[] | undefined, N: number): Float32Array | undefined {
	if (!plans) return;
	const curve = new Float32Array(N).fill(1);
	for (const [i, h] of events.entries()) {
		if (h.kind !== 'strike') continue;
		const strength = Math.min(0.48, (h.force - 0.32) * 0.43 * h.gain * plans[i].focus * plans[i].trim / (1 + h.z));
		if (strength < 0.035) continue;
		const at = Math.round(h.at * SR);
		const attack = Math.round(0.012 * SR);
		const release = Math.round((0.08 + 0.15 * h.size) * SR);
		for (let j = Math.max(0, at - attack); j < Math.min(N, at + release); j++) {
			const v = j < at ? (at - j) / attack : (j - at) / release;
			curve[j] = Math.min(curve[j], 1 - strength * (1 - v * v * (3 - 2 * v)));
		}
	}
	return curve;
}
