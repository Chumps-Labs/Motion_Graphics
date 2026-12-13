import { Camera, cameraPath, clamp, ease, Fill, lerp, leave, onScreen, prog, scene, spring, Svg, Text, Title } from 'mgs';
import { BLUE, INK, lay, LIGHT, listView, onPage, Slider, Teeth, when, Window, windowOf, YELLOW } from './parts.tsx';

const ROWS = 7; // the list's rows on the page, 75 px apart from y 342
const RUN = [3, 7.4]; // the beats the slider runs
const PULL = [0.35, 1.3]; // seconds the camera pulls back
const TEETH = 700; // in 9:16, the teeth show below this line, under the title and the count

/** Everything in world (canvas at z 1) pixels: the zipper's line, its first row, a pair's step and a tooth's width. */
function geometry(f: Parameters<typeof lay>[0], wide: boolean) {
	const W = windowOf(f);
	const x = onPage(f, 510, 0).x;
	const y0 = onPage(f, 0, 342).y;
	const step = 75 * W.k;
	const z = wide ? 1 : 1.3;
	const view = { x: wide ? x - (1340 - f.w / 2) / z : x, y: onPage(f, 0, 605).y - (wide ? 0 : (1300 - f.h / 2) / z), z };
	// The pairs on screen once pulled back, plus one each side.
	const top = view.y - f.h / 2 / z, bottom = view.y + f.h / 2 / z;
	// Where the slider starts: above the frame in 16:9; in 9:16 just under the counter, where the teeth begin to show.
	const start = wide ? top - step : view.y + (TEETH - f.h / 2) / z;
	return { W, x, y0, step, w: 92 * W.k, view, first: Math.floor((top - y0) / step) - 1, last: Math.ceil((bottom - y0) / step) + 1, top, bottom, start };
}

export default scene({
	cues: ({ b, f, len, wide }) => {
		const g = geometry(f, wide);
		const n = g.last - g.first;
		const run = b(RUN[1]) - b(RUN[0]);
		// One tick for every other pair the slider passes, on the moment it passes.
		const ticks = Array.from({ length: Math.floor(n / 2) }, (_, i) => ({ kind: 'tick' as const, at: b(RUN[0]) + run * when(ease.camera, (i * 2 + 1) / n), gain: 0.55 + 0.4 * (i / n), x: 0.65 }));
		return [{ kind: 'swish', at: 0.15, gain: 0.7 }, { kind: 'whoosh', at: PULL[0] + 0.3, gain: 0.8 }, { kind: 'riser', at: b(RUN[0]) - 0.1, gain: 0.5 }, ...ticks, { kind: 'confirm', at: b(RUN[1]) + 0.05, gain: 1 }, { kind: 'whoosh', at: len - 0.12, gain: 0.7 }];
	},
	music: ({ b }) => ({ energy: [[0, 2], [b(RUN[0]), 3]] }),
	draw: ({ t, now, b, f, len, wide, screens, brand }) => {
		const L = lay(f);
		const g = geometry(f, wide);
		const cam = cameraPath(t, listView(f), [{ from: PULL[0], to: PULL[1], ...g.view }]);
		const shift = prog(t, 0.1, 0.5, ease.move); // the cells become teeth
		const gone = prog(t, 0.15, 0.4, ease.linear);
		const run = prog(t, b(RUN[0]), b(RUN[1]) - b(RUN[0]), ease.camera);
		const slider = lerp(g.start, g.bottom + g.step * 2, run);
		// The count follows the slider, a whole frame at a time.
		const held = lerp(g.start, g.bottom + g.step * 2, prog(now, b(RUN[0]), b(RUN[1]) - b(RUN[0]), ease.camera));
		const matched = Math.round(132 + 82 * clamp((held - g.start) / (g.bottom - g.start)));
		// In 9:16 the title sits above the zipper: the teeth fade out before they reach it.
		const fade = (y: number) => (wide ? 1 : clamp((onScreen(f, cam, { x: 0, y }).y - TEETH + 60) / 60));
		const pairs = [];
		for (let i = g.first; i < g.last; i++) {
			const y = g.y0 + (i + 0.5) * g.step;
			const lock = clamp((slider - y) / (g.step * 1.2));
			const gap = g.w * lerp(0.2, 0.9, clamp((y - slider) / (g.step * 5)));
			const row = i >= 0 && i < ROWS;
			// The rows on the page are already there; the rest grow outward from them.
			const far = row ? 0 : i < 0 ? -i : i - ROWS + 1;
			const o = row ? clamp(shift * 2.5) : spring(t - 0.45 - far * 0.035, 0.8, 16);
			if (row && shift < 1) {
				// An invoice cell and a payment cell shrink into the two teeth.
				const top = g.y0 + i * g.step;
				const cell = (from: number, to: number, ty: number, tx: number, color: string) => {
					const [a, z] = [onPage(f, from, 0).x, onPage(f, to, 0).x];
					const h = lerp(g.step * 0.62, g.step * 0.42, shift);
					return <rect x={lerp(a, tx, shift)} y={lerp(top + g.step * 0.19, ty - g.step * 0.21, shift)} width={lerp(z - a, g.w, shift)} height={h} rx={h * 0.4} fill={color} opacity={o} />;
				};
				pairs.push(<g key={i}>{cell(293, 504, y - g.step / 4, g.x - 1.45 * g.w, BLUE)}{cell(516, 727, y + g.step / 4, g.x + 0.45 * g.w, YELLOW)}</g>);
			} else if (o > 0.01) pairs.push(<Teeth key={i} x={g.x} y={y} step={g.step} w={g.w} lock={lock} gap={gap} o={o * fade(y)} />);
		}
		return (
			<Fill color={LIGHT}>
				<div style={{ position: 'absolute', inset: 0, ...leave(t, len, 'up', true) }}>
					<Camera f={f} z={cam.z} cx={cam.x} cy={cam.y}>
						{gone < 1 && <Window f={f} screen={screens.open} brand={brand} style={{ opacity: 1 - gone }} />}
						<Svg f={f}>
							{pairs}
							{run > 0 && run < 1 && <Slider x={g.x} y={slider} w={g.w} step={g.step} o={fade(slider - g.step)} />}
						</Svg>
					</Camera>
					<Title lines={['Every payment', '*finds its invoice*']} x={L.title.x} y={L.title.y} w={L.title.w} h={wide ? 300 : 250} size={L.title.size * (wide ? 0.82 : 0.9)} t={t} at={[0.55, 0.8]} enter="ink" color={INK} em={BLUE} />
					<div style={{ position: 'absolute', left: L.title.x, top: wide ? 640 : 560, opacity: clamp((t - b(RUN[0]) + 0.6) / 0.3) }}>
						<Text size={wide ? 64 : 56} font="Inter" weight={650} track={-0.03} color={INK} reads="214 of 214 matched">{`${matched} of 214 matched`}</Text>
					</div>
				</div>
			</Fill>
		);
	},
});
