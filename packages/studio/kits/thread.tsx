// Example, sewn: a stem is stitched upwards, two leaves fill row by row, and a button is put on for a flower. Everything is painted on one canvas, in
// frame pixels. `satin` finds the stitches of a shape once (give each shape its own key); `lay` puts down those that are there yet.
import { button, clamp, crossStitch, crossWide, ease, held, lay, lerp, needle, type P2, passes, rub, running, Said, satin, scene, Sewing, strike, stroke } from 'mgs';

const CLOTH = '#23395B', GREEN = '#7BC96F', CREAM = '#FBF3E0', CORAL = '#FF7A59';
const STEM = 0.3, LEAVES = 1.5, BUTTON = 2.9, WORDS = 0.6, LIGHT = 3.2; // seconds into the shot
const STALK: P2[] = Array.from({ length: 40 }, (_, i) => [960 + 46 * Math.sin(i / 9), lerp(800, 330, i / 39)]);
const LEAF = ['M985 640C1080 520 1220 520 1300 560C1240 680 1100 720 985 640Z', 'M930 560C840 430 700 430 620 470C680 590 820 640 930 560Z'];
const sewnUp = (t: number) => stroke((t - STEM) / 1.1); // how much of the stem is there
const grown = (t: number) => ease.move(clamp((t - LEAVES) / 1.3)); // how much of the leaves

export default scene({
	sound: () => [
		...passes(STEM, STEM + 1.1, sewnUp, 10).flatMap(([at, i]) => [strike(at, 'skin', { semi: 12 + (i % 2) * 7, size: 0.35, force: 0.5, ring: 0.5 }), strike(at + 0.01, 'paper', { size: 0.15, force: 0.2 })]),
		rub(LEAVES, LEAVES + 1.3, 'cloth', (t) => 1.2 * grown(t), { gain: 1.1 }),
		...passes(LEAVES, LEAVES + 1.3, grown, 8).map(([at, i]) => strike(at, 'string', { semi: [0, 4, 7, 12, 16, 19, 24, 28][i], size: 0.6, force: 0.5, x: 0.35 + 0.04 * i })),
		strike(BUTTON, 'wood', { size: 0.35, force: 0.6 }), strike(BUTTON, 'plastic', { size: 0.2, force: 0.5 }),
	],
	music: () => ({ chords: [[0, [0, 7, 12, 16, 19]]], energy: [[0, 0]] }),
	draw: ({ now, f }) => {
		const t = held(now);
		const edge = 330 * grown(t); // px from the stem: the rows grow outwards
		// Late on, the window light comes round: every stitch answers when it passes.
		const sun = (x: number) => -2.3 + 0.8 * ease.move(clamp((t - LIGHT - (x / 1920) * 0.5) / 0.4));
		return (
			<div style={{ position: 'absolute', inset: 0, background: CLOTH }}>
				<Sewing w={f.w} h={f.h} cloth={CLOTH} paint={(g) => {
					const tip = running(g, STALK, { colour: GREEN, w: 11, long: 34, gap: 16, drawn: sewnUp(t) });
					LEAF.forEach((d, i) => {
						lay(g, satin(`leaf border ${i}`, (p) => { p.lineWidth = 20; p.stroke(new Path2D(d)); }, { angle: 1.2, longest: 30 }), { colour: CREAM, pale: 0.2, when: (s) => Math.abs(s.x - 960) < edge, sun: (s) => sun(s.x) });
						lay(g, satin(`leaf ${i}`, (p) => p.fill(new Path2D(d)), { angle: i ? 0.5 : -0.5 }), { colour: GREEN, when: (s) => Math.abs(s.x - 960) < edge - 10, sun: (s) => sun(s.x) });
					});
					if (t > BUTTON - 0.2) button(g, 985, 300, 78, CORAL, { thread: CREAM, high: 1 + 5 * clamp((BUTTON - t) / 0.2) });
					crossStitch(g, 'ONE STITCH', 960, 900, { colour: CREAM, drawn: clamp((t - WORDS) / 0.9) });
					if (t > STEM && t < STEM + 1.1) needle(g, tip[0] + 10, tip[1] - 60, -1.4, 150);
				}} />
				{/* the sewn words as plain text too, unseen, so the checks can read them */}
				{t > WORDS + 0.5 && <Said text="ONE STITCH" x={960 - crossWide('ONE STITCH') / 2} y={896} w={crossWide('ONE STITCH')} h={84} />}
			</div>
		);
	},
});
