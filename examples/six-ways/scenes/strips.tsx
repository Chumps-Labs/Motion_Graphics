// All six styles at once: one face, head on, cut into six upright strips, one for each bar. A strip is a piano key: the Thing in it dips when its note is played.
import { held, Sketch } from 'mgs';
import { Ground as Ink, Thing as InkThing } from './draw.tsx';
import { Ground as Cloth, Thing as ThreadThing, type Pen } from './sew.tsx';
import { Ground as Paper, Thing as PrintThing } from './print.tsx';
import { Thing as CardThing } from './build.tsx';
import { Ground as Pink, Thing as GlossThing } from './pour.tsx';
import { Ground as Dark, Thing as SteelThing } from './machine.tsx';
import type { Look } from './thing.ts';

export const FACE = { x: 960, y: 610, w: 1200 };
/** Where the strips are cut. */
export const CUTS = [0, 560, 760, 960, 1160, 1360, 1920];
const only = (i: number, v: number[]) => v.map((b, k) => (k === i ? b : 0));
export interface StripProps {
	t: number; now: number; look: Look; lids: number; bars: number[]; fins?: number;
	/** how far each key is down, px */
	dip: number[];
	/** something in place of each bar: what each medium adds for its own strip */
	ink?: React.ReactNode; thread?: (g: Pen) => void; print?: (ink: 0 | 1 | 2) => React.ReactNode; card?: React.ReactNode; gloss?: React.ReactNode; steel?: React.ReactNode; steelRing?: number;
}
export function Strips({ t, now, look, lids, bars, fins = 0, dip, ink, thread, print, card, gloss, steel, steelRing = 0 }: StripProps) {
	const k = held(now);
	const p = { ...FACE, look, lids, fins };
	const strip = (i: number, ground: React.ReactNode, thing: React.ReactNode) => (
		<div key={i} style={{ position: 'absolute', inset: 0, clipPath: `inset(0 ${1920 - CUTS[i + 1]}px 0 ${CUTS[i]}px)` }}>
			{ground}<div style={{ position: 'absolute', inset: 0, transform: `translateY(${dip[i].toFixed(2)}px)` }}>{thing}</div>
		</div>
	);
	return (
		<div style={{ position: 'absolute', inset: 0, background: '#000' }}>
			{strip(0, <Ink />, <Sketch w={1920} h={1080}><InkThing t={k} {...p} bars={only(0, bars)} />{ink}</Sketch>)}
			{strip(1, <Cloth />, <ThreadThing t={k} {...p} bars={only(1, bars)} more={thread} />)}
			{strip(2, <Paper t={k} />, <PrintThing t={k} {...p} bars={only(2, bars)} more={print} />)}
			{strip(3, null, <CardThing t={k} {...p} bars={only(3, bars)} sky={{ drift: 0 }}>{card}</CardThing>)}
			{strip(4, <Pink t={t} />, <GlossThing t={t} {...p} bars={only(4, bars)}>{gloss}</GlossThing>)}
			{strip(5, <Dark />, <SteelThing t={t} {...p} bars={only(5, bars)} more={{ nozzle: fins, ring: [0, 0, 0, 0, 0, steelRing], letters: !!steel }}>{steel}</SteelThing>)}
			{/* the knife: a hair of shadow where two strips meet */}
			{CUTS.slice(1, -1).map((x) => <div key={x} style={{ position: 'absolute', left: x - 1, top: 0, width: 2, height: 1080, background: 'rgb(0 0 0 / .5)' }} />)}
		</div>
	);
}
/** A key going down at each `at` and coming back up. */
export const key = (t: number, ats: number[], deep = 34) => ats.reduce((m, at) => { const s = t - at; return s < 0 ? m : m + deep * Math.exp(-s * 8) * Math.cos(s * 17) * Math.min(1, s * 40); }, 0);
