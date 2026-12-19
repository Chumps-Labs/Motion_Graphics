// Example, drawn by hand: somebody draws a cup, it steams, and they are pleased. Three habits to copy: every moment has a name and is
// written once, so the sound and the picture can't drift apart; everything drawn gets held(now), 12 drawings a second; a sound takes the same
// function the line is drawn with.
import { act, Figure, Hatch, held, penAlong, POSES, rub, scene, Sketch, strike, Stroke, stroke, Wash, Write, writtenBy, type P2 } from 'mgs';

const INK = '#17161A', PAPER = '#FBFAF5', BLUE = '#2F6FDE';
const GROUND = 850;
const CUP = 0.5, HANDLE = 1.7, STEAM = 2.4; // seconds into the shot
const SAY = { text: 'Tea first.', at: 2.9, cps: 14 };
const SIDE = 'M1040 610C1040 800 1080 846 1180 846C1280 846 1320 800 1320 610';
const drawn = (t: number, at: number, dur: number) => stroke((t - at) / dur);
const wisp = (x: number, t: number): P2[] => Array.from({ length: 7 }, (_, i) => [x + 22 * Math.sin(i * 1.2 + t * 4), 570 - i * 34]);

export default scene({
	sound: () => [
		rub(CUP, CUP + 1.1, 'marker', (t) => 1.1 * drawn(t, CUP, 1.1), { x: 0.6 }),
		rub(HANDLE, HANDLE + 0.4, 'marker', (t) => 0.4 * drawn(t, HANDLE, 0.4), { x: 0.7 }),
		strike(STEAM, 'bubble', { semi: 24, size: 0.3, force: 0.6, x: 0.6 }),
		...[12, 16, 19].map((n, i) => strike(STEAM + i * 0.05, 'string', { semi: n, size: 0.5, force: 0.6, x: 0.35 })),
		rub(SAY.at, writtenBy(SAY), 'marker', penAlong(SAY, 0.25), { x: 0.5 }),
	],
	music: () => ({ chords: [[0, [0, 7, 12, 16, 19]]], energy: [[0, 0]] }),
	draw: ({ now, f }) => {
		const t = held(now);
		const pose = act(t, [[0, POSES.think], [CUP - 0.2, { ...POSES.point, handR: [0.3, 0.55] }], [STEAM, POSES.cheer]]);
		return (
			<div style={{ position: 'absolute', inset: 0, background: PAPER }}>
				<Sketch w={f.w} h={f.h}>
					<Stroke t={t} seed={1} color={INK} pts={[[120, GROUND], [900, GROUND + 5], [1800, GROUND - 2]]} />
					{t > CUP + 1.2 && <Wash t={t} d={`${SIDE}Z`} color={BLUE} />}
					<Stroke t={t} seed={2} width={9} color={INK} d={SIDE} drawn={drawn(t, CUP, 0.8)} />
					<Stroke t={t} seed={3} width={9} color={INK} d="M1030 610C1130 636 1230 636 1330 610" drawn={drawn(t, CUP + 0.8, 0.3)} />
					<Stroke t={t} seed={4} width={9} color={INK} d="M1316 660C1410 640 1410 770 1300 760" drawn={drawn(t, HANDLE, 0.4)} />
					<Hatch t={t} seed={5} color={INK} width={4} gap={14} d="M1230 640H1316C1316 790 1290 830 1230 836Z" drawn={drawn(t, HANDLE + 0.3, 0.4)} />
					{[1120, 1180, 1240].map((x, i) => <Stroke key={x} t={t} seed={10 + i} color={INK} pts={wisp(x, t)} drawn={drawn(t, STEAM + i * 0.1, 0.5)} />)}
					<Figure t={t} x={760} y={GROUND} h={430} pose={pose} hair="bun" paper={PAPER} color={INK} />
				</Sketch>
				<Write t={t} {...SAY} x={f.w / 2} y={150} size={112} color={INK} align="center" />
			</div>
		);
	},
});
