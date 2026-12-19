// The craft codex (M5.5): what top editors, motion designers, 3D artists and colourists do, and why, written as decisions a
// model can act on. One entry is one decision: the situation, what top artists do, why, the numbers, examples from the
// research films, the mistake to avoid, and how the harness checks it. The guide hands a model the entries for the decision
// in front of it; the director and the checks are built from the same entries.
import { z } from 'zod';
import { LOOKS } from './looks.ts';

/** The moments a film is decided at. A model planning a transition is handed the entries for `transition`, and so on. */
export const DECISIONS = {
	treatment: 'the film\'s intent before any shot: the feeling, the pace, what travels, the hero moment',
	medium: 'what the picture is made of, and by what hand: a screen, a lit object, ink, print, a table-top set, or something of its own',
	structure: 'the film\'s shape: which parts, in what order, how long each',
	hook: 'the first two or three seconds',
	pace: 'how long each shot is, and how the lengths vary across the film',
	transition: 'how one shot hands over to the next',
	entrance: 'how a thing arrives on screen',
	exit: 'how a thing leaves',
	hold: 'what happens while a thing stays on screen',
	camera: 'how the camera moves, in 2D or 3D',
	text: 'the words on screen: how many, how big, how they move',
	product: 'how the product is shown',
	peak: 'the biggest moment, and the hush before it',
	ending: 'the last shots: the logo, the next step',
	'3d': 'whether a moment is 3D, and what the 3D shows',
	light: 'the light on 3D objects',
	material: 'what 3D surfaces are made of',
	colour: 'the palette and how it is used across the film',
	texture: 'grain, glow, blur and depth on the picture',
	sound: 'effects and how they meet the picture',
	music: 'the music and how the picture meets it',
} as const;
export type Decision = keyof typeof DECISIONS;
const decision = z.enum(Object.keys(DECISIONS) as [Decision, ...Decision[]]);

export const TRADES = ['story', 'editing', 'motion', 'type', '3d', 'colour', 'sound'] as const;

export const CraftEntry = z.strictObject({
	id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/).describe('a short name, kebab-case'),
	trade: z.enum(TRADES).describe('whose craft it is'),
	when: z.array(decision).min(1).describe('the decisions it guides'),
	situation: z.string().min(10).max(300).describe('when it applies, in one sentence'),
	do: z.string().min(10).max(500).describe('what top artists do'),
	why: z.string().min(10).max(500).describe('the reason: what it does for the viewer'),
	numbers: z.record(z.string(), z.union([z.number(), z.string(), z.tuple([z.number(), z.number()])])).optional().describe('the values, with their units in the key'),
	examples: z.array(z.strictObject({ film: z.string().describe('a research film id, or a description'), at: z.string().optional().describe('where in it'), what: z.string().min(5) })).optional(),
	avoid: z.string().min(10).max(400).describe('the mistake it prevents, as it looks on screen'),
	check: z.string().max(300).optional().describe('how a film is measured against it, if it can be'),
	harness: z.string().max(300).optional().describe('where the harness already does it, so a model need not'),
	evidence: z.enum(['measured', 'practice', 'official', 'owner']).describe('measured: from our research films; practice: established craft; official: a published spec; owner: the owner\'s own pick'),
	sources: z.array(z.string().min(2)).min(1).describe('where it comes from: research film ids, craft.md rule ids, books, pages'),
	looks: z.array(z.enum(Object.keys(LOOKS) as [keyof typeof LOOKS, ...(keyof typeof LOOKS)[]])).min(1).optional().describe('only true of films in these looks (looks.ts); without it, true of every look'),
});
export type CraftEntry = z.infer<typeof CraftEntry>;
export const Codex = z.array(CraftEntry).superRefine((es, ctx) => {
	const seen = new Set<string>();
	es.forEach((e, i) => { if (seen.has(e.id)) ctx.addIssue({ code: 'custom', path: [i, 'id'], message: `"${e.id}" is used twice` }); seen.add(e.id); });
});
