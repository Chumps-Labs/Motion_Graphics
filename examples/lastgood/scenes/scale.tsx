import { ease, Fill, leave, lerp, prog, scene, Scenery, Text, tint } from 'mgs';
import { chartY } from './fix.tsx';
import { GREEN, INK, lay, MIST, Svg } from './parts.tsx';
import type { Frame } from 'mgs';

// Two lines, really to scale. 40 seconds is `short` px long, so 3 hours, 270 times as much, is a dozen screens away.
const S = {
	wide: { short: 86, x: 124, top: 372, low: 820, size: 240, name: 64, label: 36, view: 1560 },
	tall: { short: 64, x: 64, top: 560, low: 1060, size: 150, name: 46, label: 30, view: 820 },
};
/** Where the second line lies; the next shot picks it up there. */
export const low = (f: Frame) => (f.format === '16:9' ? S.wide : S.tall).low;
/** Three whips, each landing on a beat, an hour further on. */
const WHIPS = [[1.75, 3], [3.15, 4], [4.15, 5]];

export default scene({
	cues: ({ b }) => [
		{ kind: 'pop', at: 0.42, gain: 0.8, x: 0.1 }, ...WHIPS.flatMap(([from, to], i) => [{ kind: 'swish' as const, at: b((from + to) / 2 + 0.1), gain: 1.6 + i * 0.3, x: 0.7 - i * 0.1 }, { kind: 'pop' as const, at: b(to), gain: 0.7 + i * 0.2, x: 0.3 }]),
	],
	music: ({ b }) => ({ energy: [[0, 2], [b(2), 3], [b(5), 1]] }),
	draw: ({ t, b, f, len, wide }) => {
		const { short: SHORT, x: X, top: TOP, low: LOW, size, name, label, view } = wide ? S.wide : S.tall;
		const LONG = SHORT * 270;
		const stop = (hour: number) => (hour ? (LONG * hour) / 3 - view : 0); // where the camera stands then
		const line = lay(f).line.w;
		const Pair = ({ x, name: who, time, color, at }: { x: number; name: string; time: string; color: string; at: number }) => (
			<div style={{ position: 'absolute', left: x, top: TOP - size * 0.79, opacity: at, filter: at < 1 ? `blur(${(1 - at) * 8}px)` : undefined }}>
				<Scenery><Text size={name} color={MIST} weight={560}>{who}</Text></Scenery>
				<Text size={size} color={color} weight={680} track={-0.045}>{time}</Text>
			</div>
		);
		const into = prog(t, 0, 0.44, ease.move); // the long green line becomes a very short one
		const gone = WHIPS.map(([from, to]) => prog(t, b(from), b(to) - b(from), ease.camera));
		const cam = gone.reduce((x, p, i) => x + (stop(i + 1) - stop(i)) * p, 0);
		const tip = (LONG * gone.reduce((x, p) => x + p, 0)) / 3;
		const y = lerp(chartY(f), TOP + size * 0.98, into);
		return (
			<Fill color={INK}>
				<div style={{ position: 'absolute', inset: 0, ...leave(t, len, 'up') }}>
					<div style={{ position: 'absolute', inset: 0, transform: `translateX(${-cam}px)` }}>
						<Pair x={X} name="Lastgood" time="40 seconds" color={GREEN} at={t > 0.14 ? Math.min(1, (t - 0.14) / 0.14) : 0} />
						{[1, 2].map((n) => <Scenery key={n}><Pair x={stop(n) + X} name="By hand" time={n === 1 ? '1 hour' : '2 hours'} color="#fff" at={1} /></Scenery>)}
						<Pair x={stop(3) + X} name="By hand" time="3 hours" color="#fff" at={1} />
					</div>
				</div>
				<div style={{ position: 'absolute', inset: 0, transform: `translateX(${-cam}px)` }}>
					<Svg f={f}>
						<path d={`M${lerp(-20, X + 8, into)} ${y}H${lerp(f.w + 20, X + SHORT - 8, into)}`} stroke={GREEN} strokeWidth={line} strokeLinecap="round" />
						{t > b(1.5) && <path d={`M${X + 8} ${LOW}H${X + Math.max(9, tip)}`} stroke="#fff" strokeWidth={line} strokeLinecap="round" />}
						{/* One small mark for every 40 seconds, a longer one for every 10 minutes. */}
						{Array.from({ length: 270 }, (_, i) => i + 1).map((i) => ({ x: X + SHORT * i, long: i % 15 === 0 })).filter(({ x }) => x < X + tip && x > cam - 900 && x < cam + f.w + 900).map(({ x, long }) => <path key={x} d={`M${x} ${LOW + 36}V${LOW + (long ? 74 : 50)}`} stroke={long ? MIST : tint(INK, GREEN, 0.75)} strokeWidth={6} strokeLinecap="round" />)}
					</Svg>
					{Array.from({ length: 17 }, (_, i) => ({ x: X + (LONG * (i + 1)) / 18, text: (i + 1) % 6 ? `${((i + 1) % 6) * 10} min` : `${(i + 1) / 6} h` })).filter(({ x }) => x < X + tip && x > cam - 400 && x < cam + f.w + 400).map(({ x, text }) => <Scenery key={x} style={{ position: 'absolute', left: x - 60, top: LOW + 90, width: 120, textAlign: 'center' }}><Text size={label} color={MIST}>{text}</Text></Scenery>)}
				</div>
			</Fill>
		);
	},
});

