// Example, printed: a hill, a house and a sun in three inks. Inks are see-through, so plan where they overlap: yellow under pink is orange, and
// white shapes inside a pass are holes that keep the paper (or an earlier ink) clean. One roller lays each pass down; after that, every new
// `seed` is a new print, so it lives.
import { clamp, Dots, ease, held, lerp, misprint, Pass, Roller, rub, Said, scene, Stock, strike, wide } from 'mgs';

const YELLOW = '#FFC400', PINK = '#FF4B70', BLUE = '#1A37B4';
const ROLL = [0.2, 1.4, 2.6], TIME = 0.8, WORDS = 3.7; // seconds into the shot
const across = (t: number, i: number) => ease.move(clamp((t - ROLL[i]) / TIME)); // how far roller i has come, 0 to 1
const BIG = { fontFamily: '"Anton"', whiteSpace: 'pre' } as const;

export default scene({
	sound: () => [
		...ROLL.flatMap((at, i) => [rub(at, at + TIME, 'cloth', (t) => across(t, i), { gain: 0.9 }), strike(at + TIME, 'wood', { size: 0.85, force: 0.7, x: 0.9 }), strike(at + TIME, 'string', { semi: [12, 16, 19][i], size: 0.6, force: 0.6 })]),
		strike(WORDS, 'skin', { size: 0.9, force: 0.7 }), strike(WORDS, 'paper', { size: 0.6, force: 0.6 }),
	],
	music: () => ({ chords: [[0, [0, 7, 12, 16]]], energy: [[0, 0]] }),
	draw: ({ t, now, f }) => {
		const sheet = now > ROLL[2] + TIME ? Math.floor(held(now, 8) * 8) : 1; // once it is complete, eight prints a second
		const art = (shapes: React.ReactNode) => <svg width={f.w} height={f.h} style={{ position: 'absolute', inset: 0 }}>{shapes}</svg>;
		const title = <div style={{ position: 'absolute', left: 0, right: 0, top: 850, textAlign: 'center', fontSize: (900 / wide('GOOD MORNING', BIG)) * 100, lineHeight: 1.1, color: '#000', ...BIG }}>GOOD MORNING</div>;
		return (
			<div style={{ position: 'absolute', inset: 0, background: '#F3EDE0' }}>
				<Stock w={f.w} h={f.h} seed={sheet % 5}>
					<Pass ink={YELLOW} off={misprint(sheet, 0)} to={[0, across(t, 0)]} seed={sheet}>{art(<circle cx={1300} cy={380} r={210} />)}</Pass>
					<Pass ink={PINK} off={misprint(sheet, 1)} to={[0, across(t, 1)]} seed={sheet + 10}>
						<Dots w={f.w} h={760} angle={22} pitch={15} tone={(_x, y) => 0.75 * y ** 1.5} />
						{art(<rect x={620} y={560} width={260} height={210} fill="#fff" />)}
					</Pass>
					<Pass ink={BLUE} off={misprint(sheet, 2)} to={[0, across(t, 2)]} seed={sheet + 20}>
						{art(<><path d="M0 800C400 640 900 720 1200 780S1700 760 1920 700V830H0Z" /><path d="M590 570L750 440L910 570Z" /><rect x={700} y={640} width={80} height={110} fill="#fff" /></>)}
						{t > WORDS && title}
					</Pass>
				</Stock>
				{ROLL.map((at, i) => t > at && t < at + TIME && <Roller key={i} x={lerp(0, f.w, across(t, i))} h={f.h} ink={[YELLOW, PINK, BLUE][i]} />)}
				{/* shows nothing: tells the checks what is printed here, so they can read it */}
				{t > WORDS && <Said text="GOOD MORNING" x={510} y={860} w={900} h={150} />}
			</div>
		);
	},
});
