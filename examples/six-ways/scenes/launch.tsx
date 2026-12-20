// 7. The same picture again, and it has fins now. Its bars turn into six letters; then it counts them off, from the right, until only the first is left.
import { clamp, ease, glow, Said, scene, snap, strike, tone } from 'mgs';
import { barX, blink, FOOT, looks, NOTE, WHEN } from './thing.ts';
import { FACE, key, Strips } from './strips.tsx';
import { CardN, GlossC, InkL, printU, sewA, SteelH } from './letters.tsx';
import { player } from './open.tsx';

const COUNT = 2, OFF = [0, 0.25, 0.5, 0.75, 1]; // H, C, N, U, A
const TALL = 0.285; // the letters, in widths of the window
const x = (i: number) => FACE.x + barX(i) * FACE.w, y = FACE.y + FOOT * FACE.w;
const come = (t: number, i: number, dur = 0.2) => ease.expo(clamp((t - WHEN[i] + 0.02) / dur));
const gone = (t: number, i: number, dur = 0.26) => (i === 0 ? 0 : clamp((t - COUNT - OFF[5 - i]) / dur));

export default scene({
	sound: ({ len }) => [
		...WHEN.flatMap((d, i) => player(i, d + 0.005, 24 + NOTE[i], 1)),
		...OFF.flatMap((d, k) => [...player(5 - k, COUNT + d, 24 + NOTE[5 - k], 0.92), strike(COUNT + d, 'skin', { size: 0.95, force: 0.5 + 0.08 * k, x: 0.5, room: 'hall' })]),
		// Held strings under it, and the engine of the last shot still running.
		glow(0, 3.0, (t) => 0.3 + 0.35 * clamp(t / 3) ** 1.5, { gain: 1, room: 'hall' }),
		tone(0, 3.0, { level: (t) => 0.4 * (0.9 + 0.1 * Math.sin(t * 47)) * Math.min(1, (3.02 - t) * 20), pitch: (t) => -12 + 0.12 * Math.sin(t * 47), edge: 0.45, room: 'hall' }),
		strike(len - 0.42, 'glass', { semi: 36, size: 0.12, force: 0.16, ring: 0.3, room: 'hall' }),
	],
	music: ({ len }) => ({ chords: [[0, [0, 7, 12, 16, 19]], [COUNT, [-5, 2, 7, 11, 14]]], energy: [[0, 2.4], [COUNT, 3.4]], fader: [[0, 0.72], [COUNT, 0.66], [3, 0.85]], hush: [[3.02, len - 0.44], [len - 0.2, len]] }),
	draw: ({ t, now, len }) => {
		const h = TALL * FACE.w, high = TALL * 10, foot = -FOOT * 10;
		const keys = WHEN.map((d, i) => key(t, [d, ...(i ? [COUNT + OFF[5 - i]] : [])], 30));
		const look = looks(t, [[0, 0, 0.15], [0.02, -0.85, 0.5], [0.25, -0.5, 0.6], [0.5, -0.1, 0.6], [0.75, 0.3, 0.6], [1.0, 0.6, 0.55], [1.4, 0.9, 0.4], [1.9, 0.9, 0.5], [COUNT + 0.2, 0.6, 0.55], [COUNT + 0.45, 0.3, 0.6], [COUNT + 0.7, -0.1, 0.6], [COUNT + 0.95, -0.5, 0.6], [COUNT + 1.3, 0, 0.05], [len - 0.42, 0, -0.95]]);
		const sheet = Math.round(now * 12);
		return (<>
			<Strips t={t} now={now} look={look} lids={blink(t, COUNT + 1.45)} bars={[0, 0, 0, 0, 0, 0]} dip={keys} fins={1}
				ink={<InkL t={Math.floor(now * 12) / 12} x={x(0)} y={y} h={h} k={come(t, 0, 0.3)} />}
				thread={(g) => { if (t > WHEN[1] - 0.05) sewA(g, { x: x(1), y, h, k: come(t, 1, 0.2), gone: gone(t, 1) }); }}
				print={(ink) => printU(ink, { x: x(2), y, h, k: come(t, 2, 0.14), gone: gone(t, 2), sheet })}
				card={<CardN at={[barX(3) * 10, foot, 0.5]} high={high} k={t < WHEN[3] ? 0 : 1 - Math.exp(-(t - WHEN[3]) * 16) * Math.cos((t - WHEN[3]) * 20)} gone={gone(t, 3)} />}
				gloss={<GlossC at={[barX(4) * 10, foot, 1.95]} high={high} k={t < WHEN[4] ? 0 : 1 - Math.exp(-(t - WHEN[4]) * 13) * Math.cos((t - WHEN[4]) * 24)} gone={gone(t, 4, 0.18)} />}
				steel={<SteelH at={[barX(5) * 10, foot, 0.6]} high={high} k={snap(t, WHEN[5], 0.26)} gone={gone(t, 5, 0.4)} ring={t < WHEN[5] ? 0 : 1.2 * Math.exp(-(t - WHEN[5]) / 0.25)} />}
			/>
			{t >= WHEN[4] && t < COUNT && <Said text="LAUNCH" x={x(0) - 100} y={y - h} w={x(5) - x(0) + 200} h={h} />}
		</>);
	},
});
