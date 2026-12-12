import { clamp, ease, Fill, leave, lerp, prog, Scenery, scene, spring } from 'mgs';
import { ALERT, Alert, Clock, GREEN, INK, LINE, path, RED, Svg } from './parts.tsx';

const JUMP = 2; // the beat on which checkout breaks
const TOP = 250;

export default scene({
	cues: ({ b }) => [
		{ kind: 'tick', at: 0.02, gain: 1.4 }, { kind: 'tick', at: b(1), gain: 1.4 },
		{ kind: 'impact', at: b(JUMP), gain: 1.1, x: 0.65 }, { kind: 'whoosh', at: b(JUMP) + 0.12, gain: 0.8 },
		{ kind: 'alert', at: b(JUMP) + 0.3, gain: 1.3 },
	],
	music: ({ b }) => ({ energy: [[0, 0], [b(JUMP), 1]], hush: [[0, b(JUMP)]] }),
	draw: ({ t, b, f, len }) => {
		const at = b(JUMP);
		const head = 900 + 380 * clamp(t / at); // the line is being written as we watch
		const up = prog(t, at - 0.03, 0.2, ease.exit);
		const run = prog(t, at + 0.1, 0.3, ease.expo);
		const flood = prog(t, at + 0.08, 0.42, ease.move);
		const pts: [number, number][] = [[-20, LINE.y], [head, LINE.y]];
		if (up > 0) pts.push([head + 46 * up, lerp(LINE.y, TOP, up)]);
		if (run > 0) pts.push([lerp(head + 46, f.w + 40, run), TOP]);
		const shake = t > at ? Math.exp(-(t - at) / 0.09) * 22 : 0;
		const turn = prog(t, at - 0.16, 0.28, ease.camera); // 3:11 becomes 3:12 as it happens
		const drop = spring(t - at - 0.08);
		// Two buzzes, like the sound.
		const buzz = [at + 0.3, at + 0.52].reduce((v, s) => (t > s && t < s + 0.15 ? Math.sin((t - s) * 150) * 0.7 : v), 0);
		return (
			<Fill color={INK} style={{ transform: `translate(${Math.sin(t * 71) * shake}px, ${Math.cos(t * 83) * shake}px)` }}>
				<Clock color="#fff" minute={1} turn={turn} seen />
				<Svg f={f}><path d={path(pts, 34)} fill="none" stroke={up > 0 ? RED : GREEN} strokeWidth={LINE.w} strokeLinecap="round" strokeLinejoin="round" /></Svg>
				{/* Red rises out of the jump and takes the frame. */}
				{flood > 0 && (
					<div style={{ position: 'absolute', overflow: 'hidden', left: lerp(head + 30, -60, flood), right: -60, top: lerp(TOP, -60, flood), bottom: -60, background: RED }}>
						<Scenery style={{ position: 'absolute', left: -lerp(head + 30, -60, flood), top: -lerp(TOP, -60, flood), width: f.w, height: f.h }}><div style={leave(t, len, 'up')}><Clock color={INK} minute={1} turn={turn} /></div></Scenery>
					</div>
				)}
				{t > at && <Alert {...ALERT} y={ALERT.y + (1 - drop) * 470} turn={buzz} />}
			</Fill>
		);
	},
});
