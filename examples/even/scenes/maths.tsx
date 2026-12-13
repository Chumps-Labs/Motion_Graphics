import { ease, Fill, leave, prog, scene, Scenery, spring, Text, Title } from 'mgs';
import { Face, INK, lay, Receipt, SEAT } from './parts.tsx';

// Everyone does a different sum.
const SUMS = ['86.40 / 4 = ?', 'I only had gyoza', '+ tip?', 'who had the mochi?'];

export default scene({
	cues: ({ b, len }) => [
		...[0.5, 1, 1.5, 2].flatMap((n, i) => [{ kind: 'pop' as const, at: b(n), gain: 0.8, x: [0.2, 0.8, 0.8, 0.2][i] }, { kind: 'swish' as const, at: b(n) + 0.2, gain: 0.4, x: [0.2, 0.8, 0.8, 0.2][i] }]),
		{ kind: 'bloom', at: b(2.6), gain: 0.8 }, { kind: 'whoosh', at: len - 0.25, gain: 0.7 },
	],
	music: () => ({ energy: [[0, 2]] }),
	draw: ({ t, b, f, len, wide }) => {
		const L = lay(f);
		const out = prog(t, len - 0.42, 0.3, ease.exit);
		// Each new sum tugs at the receipt.
		const tug = [0.5, 1, 1.5, 2].reduce((v, n, i) => v + (t > b(n) ? Math.exp(-(t - b(n)) / 0.12) * Math.sin((t - b(n)) * 40) * (i % 2 ? 1.2 : -1.2) : 0), 0);
		return (
			<Fill color={INK}>
				<div style={{ position: 'absolute', left: L.receipt.x - 30, top: L.receipt.y - 14, width: L.receipt.w + 60, height: 26, borderRadius: 13, background: '#2C2748', opacity: 1 - out }} />
				<Receipt {...L.receipt} seen style={{ transform: `rotate(${tug}deg)` }} />
				{L.faces.map(([x, y], seat) => {
					const at = b([0.5, 1, 1.5, 2][seat]);
					const pop = spring(t - at, 0.6, 16) * (1 - out);
					const bubble = spring(t - at - 0.18, 0.7, 16) * (1 - out);
					// 16:9: a bubble over or under each friend. 9:16: a group chat under the receipt.
					const above = wide && y < 540;
					const bw = wide ? 330 : 560;
					const bx = wide ? Math.max(24, Math.min(f.w - bw - 24, x - bw / 2)) : x + L.face * 0.62;
					return (
						<div key={seat}>
							{pop > 0.01 && <Face x={x} y={y} d={wide ? L.face : 110} who={SEAT[seat]} scale={pop} />}
							{bubble > 0.01 && (
								<div style={{ position: 'absolute', left: bx, top: wide ? (above ? y - L.face * 0.5 - 116 : y + L.face * 0.5 + 24) : y - 44, width: wide ? bw : undefined, padding: '16px 24px', borderRadius: wide ? 22 : '30px 30px 30px 8px', background: '#FFFFFF', transform: `scale(${bubble})`, transformOrigin: wide ? `${x - bx}px ${above ? '100%' : '0%'}` : '0 50%', boxShadow: '0 14px 30px -14px rgb(0 0 0 / .5)', textAlign: wide ? 'center' : 'left' }}>
									<Scenery><Text size={wide ? 32 : 40} font="JetBrains Mono" weight={600} color={INK} track={0} style={{ whiteSpace: 'nowrap' }}>{SUMS[SEAT[seat]]}</Text></Scenery>
								</div>
							)}
						</div>
					);
				})}
				<div style={{ position: 'absolute', inset: 0, ...leave(t, len, 'up') }}>
					<Title lines={wide ? ['Who owes', 'what?'] : 'Who owes what?'} x={L.title.x} y={wide ? L.title.y + 40 : L.title.y} w={L.title.w} h={wide ? 300 : 200} size={L.title.size} t={t} at={b(2.6)} enter="waterfall" color="#fff" />
				</div>
			</Fill>
		);
	},
});
