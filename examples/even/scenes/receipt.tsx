import { clamp, Fill, scene, Title } from 'mgs';
import { INK, lay, LINES, Receipt } from './parts.tsx';

/** Line k prints at this second; the total, the last line, lands on beat 4. */
export const printed = (k: number, b: (n: number) => number) => b(4) - (LINES - 1 - k) * 0.24;

export default scene({
	cues: ({ b }) => [
		...Array.from({ length: LINES - 1 }, (_, k) => ({ kind: 'tick' as const, at: printed(k, b), gain: 1.1, x: 0.62 })),
		{ kind: 'impact', at: b(4), gain: 1 }, { kind: 'pop', at: b(4) + 0.05, gain: 0.6, x: 0.7 },
	],
	music: ({ b }) => ({ energy: [[0, 1], [b(4), 2]], hush: [[0, b(4)]] }),
	draw: ({ t, b, f, wide }) => {
		const L = lay(f);
		const R = L.receipt;
		// How many lines are out: each one appears whole, as a printer does it.
		const lines = Array.from({ length: LINES }, (_, k) => k).filter((k) => t >= printed(k, b) - 0.02).length;
		const total = clamp((t - b(4)) / 0.3);
		return (
			<Fill color={INK}>
				<div style={{ position: 'absolute', left: R.x - 30, top: R.y - 14, width: R.w + 60, height: 26, borderRadius: 13, background: '#2C2748' }} />
				<Receipt {...R} lines={Math.max(1, lines)} total={total} />
				<Title lines={wide ? ['Dinner', 'was great'] : 'Dinner was great'} x={L.title.x} y={L.title.y} w={L.title.w} h={wide ? 360 : 200} size={L.title.size} t={t} at={0.08} enter="blur" color="#fff" />
			</Fill>
		);
	},
});
