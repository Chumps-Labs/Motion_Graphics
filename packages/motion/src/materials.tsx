// Reflection bands from the desk fan. Offsets follow softboxes, flags and bounce cards.
const chrome='665349:0 241A18:.015 988779:.05 E1DAD0:.11 FFFFFF:.17 B2A396:.24 8F8276:.32 62625C:.39 D6C9BD:.52 FCF5E9:.57 B2937E:.61 82685A:.63 463B37:.73 2D2423:.76 B9ADA0:.9 FFF5E1:.958 88766A:.993 443936:1'
const wine='391215:0 933932:.04 792323:.09 9C3B34:.14 DB8675:.21 CEB5A6:.237 B3685C:.264 A2362A:.32 802018:.415 6B1412:.49 441214:.62 280E10:.72 17090B:.82 230F11:.891 46181B:.931 5A2521:.976 260F0D:1'
const gloss='AB6155:0 EDCFBB:.025 943128:.068 6A1412:.18 80201E:.32 992928:.37 822221:.41 65201B:.5 44100F:.64 270E10:.72 230B0C:.875 571818:.95 85352B:1'
const glass='1A1112 736863 FEF6EA 9A8A7C ADA197 4B403B 211A19 66534C'

const finishes = { chrome, enamel: wine, gloss, nickel: glass, copper: '3E2320:0 A45545:.13 D78264:.43 FFCE9E:.64 D18D72:.79 9D4E3F:.95 8D4233:1' };

/** Place inside SVG defs and use fill="url(#id)" on a part. Angle in degrees.
 * A paint function can recolour individual six-digit RGB stops, without the hash. */
export function StudioLight({ id, material, angle = 0, paint }: {
	id: string; material: 'chrome' | 'enamel' | 'gloss' | 'nickel' | 'copper'; angle?: number; paint?: (hex: string) => string;
}) {
	const tokens = finishes[material].split(' ');
	return <linearGradient id={id} x1="0" y1=".5" x2="1" y2=".5" gradientTransform={'rotate(' + angle + ' .5 .5)'}>
		{tokens.map((token, i) => {
			const [hex, at] = token.split(':');
			return <stop key={i} offset={at ?? i / (tokens.length - 1)} stopColor={'#' + (paint ? paint(hex) : hex)}/>;
		})}
	</linearGradient>;
}

/** SVG cylinder. Top centre is (x,y), view = projected top height / diameter.
 * Side and top accept gradient IDs without # or hex colours. Stack rings by changing y and radius. */
export function TurnedPart({ x = 0, y = 0, radius, height, view, side, top }: {
	x?: number; y?: number; radius: number; height: number; view: number; side: string; top: string;
}) {
	const fill = (s: string) => s.startsWith('#') ? s : 'url(#' + s + ')';
	const ry = radius * view;
	return <g transform={'translate(' + x + ' ' + y + ')'}>
		<path fill={fill(side)} d={'M' + -radius + ',0v' + height + 'a' + radius + ',' + ry + ' 0 0 0 ' + (2 * radius) + ',0V0Z'}/>
		<ellipse rx={radius} ry={ry} fill={fill(top)}/>
	</g>;
}
