// A 3D prop, made to order: props/<name>.json in a project. Parts are simple shapes with soft edges, each with a material
// preset and a colour from the brand, so any model can make a good-looking object by filling in numbers, and every number
// is checked. Units are arbitrary: a prop is scaled to its place in a shot.
import { z } from 'zod';

const n = (lo: number, hi: number) => z.number().min(lo).max(hi);
const Vec3 = z.tuple([n(-20, 20), n(-20, 20), n(-20, 20)]);
const Deg3 = z.tuple([n(-360, 360), n(-360, 360), n(-360, 360)]);
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'use a six-digit hex colour such as #1B34E8');

export const PropColour = z.union([z.enum(['primary', 'accent', 'ink', 'paper', 'white', 'black']), hex])
	.describe('a brand colour by its role (primary, accent, ink, paper), white, black, or a hex colour');
export const PropMaterial = z.enum(['glossy', 'matte', 'soft', 'rubber', 'metal', 'chrome', 'gold', 'glass', 'frosted', 'ceramic', 'clay', 'glow', 'neon'])
	.describe('glossy (lacquered plastic), matte, soft (soft-touch), rubber, metal (brushed), chrome (mirror), gold, glass (clear), frosted (glass), ceramic, clay (chalky, no shine), glow (lights up), neon (glows strongly)');

const common = {
	name: z.string().max(40).optional().describe('what this part is, for people reading the file'),
	at: Vec3.optional().describe('position [x, y, z]; y is up'),
	turn: Deg3.optional().describe('rotation in degrees around x, y and z'),
	scale: z.union([n(0.01, 20), Vec3]).optional().describe('a size multiplier, one number or [x, y, z]'),
	material: PropMaterial.default('glossy'),
	colour: PropColour.default('primary'),
	repeat: z.strictObject({ count: z.int().min(2).max(40), step: Vec3.describe('the move from one copy to the next'), turn: Deg3.optional().describe('degrees added per copy') }).optional().describe('copies in a row'),
	around: z.strictObject({ count: z.int().min(2).max(120), radius: n(0, 20), axis: z.enum(['x', 'y', 'z']).default('y'), start: n(-360, 360).default(0).describe('degrees of the first copy'), face: z.boolean().default(true).describe('each copy turns to face outward') }).optional().describe('copies around a circle'),
};
const round = n(0, 0.5).default(0.15).describe('how rounded the edges are, as a share of the smallest side; 0 is sharp, 0.5 fully round');

const Box = z.strictObject({ ...common, kind: z.literal('box'), size: Vec3.describe('[width, height, depth]'), round }).describe('a box with rounded edges');
const Cylinder = z.strictObject({ ...common, kind: z.literal('cylinder'), radius: n(0.01, 20), height: n(0.01, 40), round }).describe('a cylinder standing on y, with rounded rims');
const Cone = z.strictObject({ ...common, kind: z.literal('cone'), radius: n(0.01, 20), top: n(0, 20).default(0).describe('radius at the top; more than 0 makes a frustum'), height: n(0.01, 40), round }).describe('a cone or a frustum standing on y');
const Sphere = z.strictObject({ ...common, kind: z.literal('sphere'), radius: n(0.01, 20) }).describe('a sphere; squash it with scale');
const Capsule = z.strictObject({ ...common, kind: z.literal('capsule'), radius: n(0.01, 20), length: n(0, 40).describe('the straight part between the round ends') }).describe('a pill standing on y');
const Torus = z.strictObject({ ...common, kind: z.literal('torus'), radius: n(0.01, 20), tube: n(0.005, 10), arc: n(1, 360).default(360).describe('degrees of the ring') }).describe('a ring lying flat (around y)');
const Lathe = z.strictObject({ ...common, kind: z.literal('lathe'), profile: z.array(z.tuple([n(0, 20), n(-20, 20)])).min(2).max(40).describe('[radius, height] points from bottom to top; the outline is spun around y'), smooth: z.boolean().default(true).describe('curve through the points instead of straight lines') }).describe('a turned shape: vase, cup, bottle, bulb, trophy cup, button');
const Shape = z.strictObject({
	...common, kind: z.literal('shape'),
	shape: z.enum(['circle', 'rounded-square', 'star', 'heart', 'hexagon', 'polygon', 'path']).describe('the outline, drawn in x and y and pushed out along z'),
	size: n(0.01, 20).describe('its width'), depth: n(0.001, 20).default(0.2).describe('how far it is pushed out'),
	points: z.int().min(3).max(24).default(5).describe('points of a star, sides of a polygon'),
	path: z.string().max(4000).optional().describe('for shape "path": an SVG path (d) in a box about 100 wide, y down as in SVG'),
	bevel: n(0, 0.5).default(0.12).describe('how rounded the front and back edges are, as a share of the depth'),
}).describe('a flat outline pushed into 3D: a coin, a badge, a star, a heart, a logo mark, an icon');
const Tube = z.strictObject({ ...common, kind: z.literal('tube'), points: z.array(Vec3).min(2).max(24).describe('the line it follows'), radius: n(0.002, 5), smooth: z.boolean().default(true), closed: z.boolean().default(false) }).describe('a round tube along a line: a handle, a cable, a ribbon, a frame');
const Label = z.strictObject({
	...common, kind: z.literal('label'), text: z.string().min(1).max(40), size: n(0.02, 10).describe('the height of a capital letter'),
	font: z.enum(['display', 'body']).default('display').describe('the brand\'s headline or text font'), weight: z.int().min(300).max(900).default(700),
	material: PropMaterial.default('matte'), colour: PropColour.default('ink'),
}).describe('flat printed text, facing +z: put it on a face, just in front of it');
const Library = z.strictObject({ ...common, kind: z.literal('model'), model: z.string().regex(/^[a-z0-9][a-z0-9-]*$/).describe('a model named in assets.json'), size: n(0.01, 40).describe('its longest side') }).describe('a model from the asset library, as one part (its own materials are kept)');

export type PropPart = z.infer<typeof Box> | z.infer<typeof Cylinder> | z.infer<typeof Cone> | z.infer<typeof Sphere> | z.infer<typeof Capsule> | z.infer<typeof Torus> | z.infer<typeof Lathe> | z.infer<typeof Shape> | z.infer<typeof Tube> | z.infer<typeof Label> | z.infer<typeof Library> | PropGroup;
export interface PropGroup { kind: 'group'; name?: string; at?: [number, number, number]; turn?: [number, number, number]; scale?: number | [number, number, number]; repeat?: z.infer<typeof common.repeat>; around?: z.infer<typeof common.around>; parts: PropPart[] }
const Group: z.ZodType<PropGroup> = z.lazy(() => z.strictObject({
	name: common.name, at: common.at, turn: common.turn, scale: common.scale, repeat: common.repeat, around: common.around,
	kind: z.literal('group'), parts: z.array(PropPartSchema).min(1).max(60),
}).describe('parts that move together, so they can be repeated or turned as one')) as z.ZodType<PropGroup>;
export const PropPartSchema: z.ZodType<PropPart> = z.lazy(() => z.discriminatedUnion('kind', [Box, Cylinder, Cone, Sphere, Capsule, Torus, Lathe, Shape, Tube, Label, Library, Group as never])) as z.ZodType<PropPart>;
/** The kinds a part can be, for the guide. */
export const PROP_KINDS = { box: Box, cylinder: Cylinder, cone: Cone, sphere: Sphere, capsule: Capsule, torus: Torus, lathe: Lathe, shape: Shape, tube: Tube, label: Label, model: Library } as const;

/** How many meshes a list of parts makes, copies included, and how deep its groups go. */
function weigh(parts: PropPart[], depth = 1): { meshes: number; depth: number } {
	let meshes = 0, deepest = depth;
	for (const p of parts) {
		const copies = (p.repeat?.count ?? 1) * (p.around?.count ?? 1);
		if (p.kind === 'group') { const w = weigh(p.parts, depth + 1); meshes += copies * w.meshes; deepest = Math.max(deepest, w.depth); } else meshes += copies;
	}
	return { meshes, depth: deepest };
}
export const MAX_MESHES = 3000;

export const Prop = z.strictObject({
	about: z.string().min(3).max(200).describe('what it is, in a sentence'),
	parts: z.array(PropPartSchema).min(1).max(80),
}).superRefine((p, ctx) => {
	const w = weigh(p.parts);
	if (w.depth > 4) ctx.addIssue({ code: 'custom', path: ['parts'], message: `groups go ${w.depth} deep: at most 4` });
	if (w.meshes > MAX_MESHES) ctx.addIssue({ code: 'custom', path: ['parts'], message: `makes ${w.meshes} pieces with its copies: at most ${MAX_MESHES}; use fewer copies (repeat, around) inside groups that are copied` });
	const paths = (ps: PropPart[], at: (string | number)[]): void => ps.forEach((x, i) => {
		if (x.kind === 'shape' && x.shape === 'path' && !x.path?.trim()) ctx.addIssue({ code: 'custom', path: [...at, i, 'path'], message: 'a "path" shape needs its path: an SVG path such as "M10 10 L90 10 L50 90 Z"' });
		if (x.kind === 'group') paths(x.parts, [...at, i, 'parts']);
	});
	paths(p.parts, ['parts']);
}).describe('a 3D prop: parts with soft edges, materials and brand colours');
export type Prop = z.infer<typeof Prop>;
