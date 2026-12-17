// The film's type, from its look (looks.ts): face, weight, case, how it enters, how emphasis shows. Pure, so the 2D shots and
// the 3D script (a bundle of its own) both use it.
import type { Run, Timeline } from '@mgs/spec';
import type { Typeset } from './type.tsx';

/** The film's type, from its look: face, weight, case, how it enters, how emphasis shows (looks.ts). */
export function typeset(tl: Timeline): Typeset {
	const ty = tl.look.type;
	const font = ty.font === 'brand' ? tl.brand.fonts.display : ty.font;
	const cased = (r: Run[]) => (ty.case === 'as-is' ? r : r.map((x) => ({ ...x, text: ty.case === 'upper' ? x.text.toUpperCase() : x.text.toLowerCase() })));
	return { font, weight: ty.weight, face: { track: ty.track, ...(ty.stretch && { stretch: ty.stretch }) }, leading: ty.leading, enter: ty.enter, by: ty.by, emFont: ty.em === 'serif' ? 'Instrument Serif' : undefined, glow: tl.look.texture.bloom, align: ty.align, scale: ty.scale, cased, em: ty.em };
}
