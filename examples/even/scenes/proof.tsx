import { cameraPath, Camera, ease, Fill, lerp, prog, regionRect, scene, Svg, Title } from 'mgs';
import { INK, lay, LIGHT, LIME, Phone, VIOLET, wedge } from './parts.tsx';

export default scene({
	cues: ({ len }) => [{ kind: 'whoosh', at: 0.25, gain: 0.8 }, { kind: 'confirm', at: 0.7, gain: 0.8 }, { kind: 'whoosh', at: len - 0.15, gain: 0.7 }],
	music: () => ({ energy: [[0, 2]] }),
	draw: ({ t, b, f, len, wide, screens, brand }) => {
		const L = lay(f);
		const P = L.phone;
		const rise = prog(t, -0.05, 0.6, ease.expo);
		// The mark from the last shot flies into the phone, into the card that says what's left to pay.
		const { x: cx, y: cy, r } = L.pie;
		const card = regionRect(screens.paid, 'total', P.w);
		const into = prog(t, 0, 0.5, ease.camera);
		const [mx, my, mr] = [lerp(cx, P.x + card.x + card.w * 0.8, into), lerp(cy, P.y + card.y + card.h * 0.5, into), lerp(r, card.h * 0.28, into)];
		// In 16:9 the camera closes in on the middle of the frame, so the phone keeps to the right of the title.
		const zoom = cameraPath(t, { x: f.w / 2, y: f.h / 2, z: 1 }, [{ from: b(1.4), to: b(2.6), x: wide ? f.w / 2 - 60 : P.x + P.w / 2, y: P.y + card.y + card.h * 0.9, z: wide ? 1.15 : 1.25 }]);
		return (
			<Fill color={LIGHT}>
				<Camera f={f} z={zoom.z} cx={zoom.x} cy={zoom.y}>
					<Phone x={P.x} y={P.y + (1 - rise) * 1300} w={P.w} screen={screens.paid} brand={brand} />
				</Camera>
				{into < 1 && <Svg f={f}>{[0, 1, 2, 3].map((i) => <path key={i} d={wedge(mx, my, mr, i, (mr / 15) * Math.SQRT2)} fill={i === 3 ? LIME : VIOLET} opacity={1 - prog(t, 0.35, 0.15, ease.linear)} />)}</Svg>}
				<Title lines={wide ? ['No maths', 'at the table'] : 'No maths at the table'} x={L.title.x} y={L.title.y} w={wide ? 760 : L.title.w} h={wide ? 360 : 200} size={L.title.size} t={t} at={b(0.9)} out={len - 0.15} enter="ink" color={INK} em={VIOLET} />
			</Fill>
		);
	},
});
