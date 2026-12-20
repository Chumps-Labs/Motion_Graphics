// 0. Everything at once. One face in six materials sings one tune of six notes, each note in its own.
import { gather, scene, strike, type Heard } from 'mgs';
import { barX, blink, HIGH, looks, NOTE, WHEN } from './thing.ts';
import { FACE, key, Strips } from './strips.tsx';

const SING = 0.15, BLINK = 2.0, UP = 2.2;
/** One note of the tune in each material, each in its own room: the film's whole band, one player a note. */
export function player(i: number, at: number, semi: number, force = 1): Heard[] {
	const x = (FACE.x + barX(i) * FACE.w) / 1920;
	return [
		() => [strike(at, 'string', { semi, size: 0.5, force: 0.9 * force, ring: 1.2, x, room: 'table' as const }), strike(at, 'paper', { size: 0.12, force: 0.35 * force, x, room: 'table' as const })],
		() => [strike(at, 'string', { semi: semi - 12, size: 0.8, force: 0.95 * force, ring: 1.5, x, room: 'cloth' as const }), strike(at, 'string', { semi, size: 0.5, force: 0.6 * force, ring: 1, x, room: 'cloth' as const }), strike(at, 'skin', { semi: 24, size: 0.3, force: 0.6 * force, ring: 0.5, x, room: 'cloth' as const })],
		() => [strike(at, 'wood', { semi, size: 0.45, force: 1 * force, ring: 2.2, x, gain: 1.3, room: 'tape' as const }), strike(at, 'wood', { semi: semi - 12, size: 0.6, force: 0.7 * force, ring: 1.8, x, room: 'tape' as const }), strike(at, 'paper', { size: 0.5, force: 0.5 * force, x, room: 'tape' as const })],
		() => [strike(at, 'tine', { semi, size: 0.3, force: 0.95 * force, ring: 1.6, x, gain: 1.15, room: 'stage' as const }), strike(at, 'tine', { semi: semi + 12, size: 0.2, force: 0.4 * force, ring: 1, x, room: 'stage' as const }), strike(at, 'paper', { size: 0.2, force: 0.4 * force, x, room: 'stage' as const })],
		() => [strike(at, 'glass', { semi, size: 0.34, force: 0.95 * force, ring: 0.9, x, gain: 1.2, room: 'glow' as const }), strike(at + 0.005, 'bubble', { semi: semi - 12, size: 0.45, force: 0.95 * force, ring: 2.2, x, gain: 1.15, room: 'glow' as const })],
		() => [strike(at, 'steel', { semi: semi - 12, size: 0.6, force: 0.95 * force, ring: 1.6, x, gain: 1.1, room: 'hall' as const }), strike(at + 0.004, 'steel', { semi, size: 0.4, force: 0.55 * force, ring: 1.2, x, room: 'hall' as const }), strike(at, 'felt', { semi: 0, size: 1, force: 0.7 * force, ring: 1.3, x: 0.5, room: 'hall' as const })],
	][i]();
}

export default scene({
	sound: ({ len }) => [
		...WHEN.flatMap((d, i) => player(i, SING + d, 24 + NOTE[i])),
		strike(BLINK, 'plastic', { size: 0.12, force: 0.5, room: 'stage' }), strike(BLINK + 0.09, 'plastic', { size: 0.09, force: 0.3, room: 'stage' }),
		gather(len, 1, { build: 0.95, of: 'steel', room: 'hall' }),
	],
	music: ({ len }) => ({ chords: [[0, [0, 7, 12, 16, 19]]], energy: [[0, 0]], hush: [[len - 0.004, len]] }),
	draw: ({ t, now }) => {
		const bars = HIGH.map((_, i) => { const s = t - SING - WHEN[i]; return s < 0 ? 0.34 : 0.34 + 0.66 * (1 - Math.exp(-s * 15) * Math.cos(s * 22)); });
		const look = looks(t, [[0, 0, 0.05], [SING - 0.05, -0.85, 0.5], [SING + 0.25, -0.5, 0.6], [SING + 0.5, -0.1, 0.6], [SING + 0.75, 0.3, 0.6], [SING + 1.0, 0.6, 0.55], [SING + 1.4, 0.9, 0.4], [1.92, 0, 0.05], [UP, 0, -0.95]]);
		return <Strips t={t} now={now} look={look} lids={blink(t, BLINK)} bars={bars} dip={WHEN.map((d) => key(t, [SING + d]))} />;
	},
});
