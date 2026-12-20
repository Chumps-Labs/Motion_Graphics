import { clamp, ease, held, scene, strike, tone } from 'mgs';
import { Ground as GD, Thing as TD } from './draw';
import { Ground as GS, Thing as TS } from './sew';
import { Ground as GP, Thing as TP } from './print';
import { Ground as GB, Thing as TB } from './build';
import { Ground as GQ, Thing as TQ } from './pour';
import { Ground as GM, Thing as TM } from './machine';

const INK = '#16161A';
const CH = ['L', 'A', 'U', 'N', 'C', 'H'];
const TUNE = [0, 0.25, 0.5, 0.75, 1.0, 1.5];
const SEMI = [0, 4, 2, 9, 7, 12];
const DROP: (number | null)[] = [null, 3.0, 2.75, 2.5, 2.25, 2.0]; // H C N U A, right to left
const MAT = ['paper', 'string', 'wood', 'clay', 'felt', 'steel'] as const;
const RISE = 3.6;
const BAND_Y = 540, BAND_H = 360;

// The letters: one per strip, standing where that strip's bar stands, in that strip's stuff.
const LX = [460, 660, 860, 1060, 1260, 1460];
const FEET = 898, CAP = 300;
const FONT = { fontFamily: 'Anton', fontSize: 400, textAnchor: 'middle' as const };

function LetterArt(i: number) {
	const t = { ...FONT, x: 120, y: 300 };
	// Each letter: one <text> element only, with solid high-contrast fill and stroke where needed.
	if (i === 0) return ( // L: black pen outline with hatching
		<svg width={240} height={320} viewBox="0 0 240 320">
			<defs><pattern id="hL" width={13} height={13} patternUnits="userSpaceOnUse" patternTransform="rotate(-55)">
				<line x1={0} y1={0} x2={0} y2={13} stroke={INK} strokeWidth={3} />
			</pattern></defs>
			<text {...t} fill="url(#hL)" stroke={INK} strokeWidth={9} strokeLinejoin="round">L</text>
		</svg>
	);
	if (i === 1) return ( // A: bright lime green solid, dark stroke for contrast
		<svg width={240} height={320} viewBox="0 0 240 320">
			<text {...t} fill="#C9F25B" stroke="#1E4D2B" strokeWidth={6} strokeLinejoin="round">A</text>
		</svg>
	);
	if (i === 2) return ( // U: solid blue print
		<svg width={240} height={320} viewBox="0 0 240 320">
			<text {...t} fill="#1A37B4">U</text>
		</svg>
	);
	if (i === 3) return ( // N: dark teal card, clear of the tan behind it
		<svg width={240} height={320} viewBox="0 0 240 320">
			<text {...t} fill="#0F4644">N</text>
		</svg>
	);
	if (i === 4) return ( // C: deep red-orange gloss, one white gleam
		<svg width={240} height={320} viewBox="0 0 240 320">
			<defs><linearGradient id="gC" x1={0} y1={0} x2={1} y2={1}>
				<stop offset={0} stopColor="#B23A0E" /><stop offset={0.5} stopColor="#8E1F05" /><stop offset={1} stopColor="#4A1204" />
			</linearGradient></defs>
			<text {...t} fill="url(#gC)" stroke="#2B0A02" strokeWidth={8} paintOrder="stroke">C</text>
			<text {...t} fill="#FFE9D6" opacity={0.9} style={{ clipPath: 'inset(8% 62% 66% 20%)' }}>C</text>
		</svg>
	);
	return ( // H: bright steel
		<svg width={240} height={320} viewBox="0 0 240 320">
			<defs><linearGradient id="gH" x1={0} y1={0} x2={0} y2={1}>
				<stop offset={0} stopColor="#F2F4F6" /><stop offset={0.5} stopColor="#B9BFC6" /><stop offset={1} stopColor="#6E757C" />
			</linearGradient></defs>
			<text {...t} fill="url(#gH)" stroke="#23262A" strokeWidth={4} paintOrder="stroke">H</text>
		</svg>
	);
}

const BOUNDS = [0, 560, 760, 960, 1160, 1360, 1920];
const GROUNDS = [GD, GS, GP, GB, GQ, GM];
const THINGS = [TD, TS, TP, TB, TQ, TM];

export default scene({
	sound: ({ len }) => [
		...TUNE.map((at, i) => strike(at, MAT[i], { semi: SEMI[i], size: 0.55, force: 0.7, x: 0.08 + i * 0.16 })),
		...DROP.flatMap((at, i) => at === null ? [] : [strike(at, MAT[i], { semi: [4, 2, 9, 7, 12][i], size: 0.6, force: 0.55, x: 0.92 - i * 0.16 })]),
		tone(0, 2.9, { level: (t) => 0.14, pitch: 0, edge: 0.35, gain: 0.6 }),
		tone(3.0, len, { level: (t) => 0.03 * clamp(1 - (t - 3) / 0.5), pitch: -12, edge: 0.2, gain: 0.3 }),
	],
	music: () => ({
		chords: [[0, [0, 7, 12, 16, 19]]],
		energy: [[0, 2], [3.0, 0]],
		hush: [[3.0, 4.0]],
	}),
	draw: ({ t, now, f }) => {
		const h = held(now);
		const look: [number, number] = t < RISE ? [0, 0] : [0, -1];

		return (
			<div style={{ position: 'absolute', inset: 0, background: '#000' }}>
				{/* the six strips, each with its own ground and its own Thing, cut exactly where the last shot cut */}
				<div style={{ position: 'absolute', left: 0, top: BAND_Y, width: f.w, height: BAND_H, background: '#111' }} />
				{BOUNDS.slice(0, -1).map((left, i) => {
					const width = BOUNDS[i + 1] - left;
					const G = GROUNDS[i];
					const T = THINGS[i];
					return (
						<div key={i} style={{ position: 'absolute', left, top: 0, width, height: f.h, overflow: 'hidden' }}>
							<div style={{ position: 'absolute', left: -left, width: f.w, height: f.h, background: '#000' }}><G t={h} /></div>
							<div style={{ position: 'absolute', left: -left, width: f.w, height: f.h }}>
								{i === 4
									? <TQ t={h} x={960} y={610} w={1200} look={look} lids={0} bars={[0, 0, 0, 0, 0, 0]} fins={1} tanks={0} />
									: <T t={h} x={960} y={610} w={1200} look={look} lids={0} bars={[0, 0, 0, 0, 0, 0]} fins={1} />}
							</div>
						</div>
					);
				})}

				{/* the letters: each turns into its letter on its note, in its own strip's stuff, and hides the bar behind it */}
				{[0, 1, 2, 3, 4, 5].map((i) => {
					const on = ease.pop(clamp((t - TUNE[i]) / 0.18));
					const at = DROP[i];
					const fall = at === null ? 0 : ease.move(clamp((t - at) / 0.3));
					if (on <= 0 || fall >= 1) return null;
					return (
						<div key={i} style={{
							position: 'absolute', left: LX[i] - 120, top: BAND_Y + (BAND_H - CAP) / 2, width: 240, height: 320,
							transform: `translateY(${1600 * fall * fall}px) scale(${0.5 + 0.5 * on})`,
							opacity: on * (1 - fall), transformOrigin: '50% 100%',
						}}>
							{LetterArt(i)}
						</div>
					);
				})}
			</div>
		);
	},
});
