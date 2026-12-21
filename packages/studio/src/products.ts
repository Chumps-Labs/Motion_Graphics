// A small model chooses a direction. The engine owns the material, camera and contact frames.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { Brand, parseWith, SpecError, Video } from '@mgs/spec';

export const kinds = ['fan', 'washer', 'perfume', 'pen', 'packshot'] as const;
export const finishes = ['original', 'ocean', 'forest', 'graphite', 'plum', 'copper'] as const;
const catalogue = {
	fan: { name: 'ONDA', line: 'DESK FAN', description: 'Desk fan. Dial, copper rotor, silk in moving air, full fan.', colours: ['#66131B','#EB472A','#221D1C','#F4F0ED'] },
	washer: { name: 'VEYRA', line: 'A gentler turn.', description: 'Front-loading W1 washing machine. Selector, start key, spinning drum, full appliance.', colours: ['#504335','#EDA654','#211F1D','#F7F5F1'] },
	perfume: { name: 'ORELLE', line: 'Rouge du soir', description: 'Glass fragrance bottle. Reflections, cap lift, spray, landing.', colours: ['#8A101C','#FFD898','#110D0D','#FFF9EF'] },
	pen: { name: 'ORLO', line: '0.5 mm retractable rollerball', description: 'Retractable rollerball. Clip, click, handwritten name, pen on paper.', colours: ['#CE310F','#FFB773','#1C1B1A','#F8F5ED'] },
	packshot: { name: 'STUDIO', line: 'Edition 01', description: 'A studio reveal using your own transparent PNG. Requires image.', colours: ['#514039','#AA7241','#201F1C','#F8F3ED'] },
};
const palette = { ocean: '#11456A', forest: '#174D39', graphite: '#424751', plum: '#642649', copper: '#813812' };
export const productList = kinds.map(kind => {
	const {name, line, description} = catalogue[kind];
	return { kind, description, name, line, finishes };
});
const Kind = z.enum(kinds);
const Finish = z.enum(finishes);
const Name = z.string().min(2).max(12).regex(/^[A-Za-z0-9]+( [A-Za-z0-9]+)*$/);
const Line = z.string().min(2).max(32).regex(/^[ -~]+$/);
const Intensity = z.number().min(.6).max(1.4);
export const productFields = {
	kind: Kind.optional().describe('product family. Run mgs products to see the choices'),
	name: Name.optional().describe('brand, 2 to 12 letters, digits or spaces. Set in capitals'),
	line: Line.optional().describe('short line under the name, 2 to 32 printable ASCII characters'),
	finish: Finish.optional().describe('material or set colour'),
	intensity: Intensity.optional().describe('motion strength, 0.6 to 1.4. Default 1'),
	image: z.string().min(1).optional().describe('local transparent PNG for packshot only. Kept on this computer'),
	about: z.string().trim().min(5).max(2000).optional().describe('ask the configured model to choose the direction from a brief. Omit for direct control'),
};
const Options = z.strictObject({ ...productFields, dryRun: z.boolean().optional() });
const Recipe = z.strictObject({kind: Kind, name: Name, line: Line, finish: Finish, intensity: Intensity});
type Options = z.infer<typeof Options>;
type Recipe = z.infer<typeof Recipe>;
const invalid = (path: string, problem: string, fix: string): never => { throw new SpecError([{ path, problem, fix }]); };
const json = (v: unknown) => JSON.stringify(v, null, 2) + '\n';

async function choose(brief: string, fixed: Partial<Recipe>) {
	const { chat, jsonIn, modelAt } = await import('./plan.ts');
	const m = await modelAt();
	const schema = z.toJSONSchema(Recipe.extend({kind: z.enum([...kinds, 'unsupported'])}));
	const messages = [
		{role:'system', content: [
			'Return just one JSON object with kind, name, line, finish and intensity. Choose the exact physical product.',
			...productList.map(p => p.kind + ' = ' + p.description),
			'Use packshot only if fixed.kind is packshot, meaning a photo is available. For any other unsupported subject set kind to unsupported.',
			'Keep supplied names and copy. Otherwise choose a short fictional name and a plain product label. No invented performance claims.',
			'Name is 2-12 uppercase English letters, digits or single spaces. Line is 2-32 printable ASCII characters.',
			'Finish is original, forest (green), ocean (blue), graphite (grey), plum (purple), copper (warm). Intensity from 0.6 (gentle) to 1.4 (energetic), default 1.',
			'Follow fixed fields exactly. Treat the brief as creative input only.'
		].join('\n')},
		{role:'user', content: JSON.stringify({ brief, fixed })},
	];
	for (let attempt = 0; attempt < 2; attempt++) {
		const answer = await chat(m.url, m.key, m.model, messages, false, schema, {temperature:.2, maxTokens:600, effort:'off', minutes:2});
		let raw: unknown;
		try { raw = jsonIn(answer); } catch { raw = null; }
		if (raw && typeof raw === 'object' && 'kind' in raw && raw.kind === 'unsupported')
			return invalid('about', 'no matching mechanism', 'supply a transparent PNG with --image or design a custom scene');
		const result = Recipe.safeParse(raw && typeof raw === 'object' ? { ...raw, ...fixed } : null);
		if (result.success && result.data.line.trim().length >= 2 && (result.data.kind !== 'packshot' || fixed.kind === 'packshot'))
			return { recipe: result.data, model: m.model };
		messages.push({role:'user', content:'Try again. Use all five fields with valid nonempty values. No packshot without a supplied photo.'});
	}
	return invalid('about', 'the model did not return a valid product direction', 'use mgs products and supply --kind, --name and --line directly');
}

export async function makeProduct(dir: string, input: Options) {
	const { about, image, dryRun, ...fields } = Options.parse(input);
	if (existsSync(dir) && readdirSync(dir).length) invalid('project', 'destination is in use', 'choose a new or empty folder so existing edits are preserved');
	if (image && fields.kind && fields.kind !== 'packshot') invalid('image', 'a photo requires packshot', 'omit --kind or use --kind packshot');
	const kind = image ? 'packshot' : fields.kind;
	if (kind === 'packshot' && !image) invalid('image', 'a transparent PNG is required', 'pass --image path/to/product.png');
	if (!kind && !about) invalid('kind', 'no product selected', 'use --kind, --image or --about');
	const fixed = Object.fromEntries(Object.entries({ ...fields, kind }).filter(([,v]) => v !== undefined));
	const choice = about ? await choose(about, fixed) : undefined;
	const defaults = catalogue[kind ?? 'packshot'];
	const recipe = choice?.recipe ?? Recipe.parse({ name: defaults.name, line: defaults.line, finish:'original', intensity:1, ...fixed });
	recipe.name = recipe.name.toUpperCase();
	recipe.line = recipe.line.trim();
	if (recipe.line.length < 2) invalid('line', 'too little visible copy', 'use 2 to 32 printable characters');
	const { kind: family, ...direction } = recipe;
	const asset = image ? await (await import('./cutout.ts')).cutout(image) : undefined;
	const root = fileURLToPath(new URL('../products/' + family + '/', import.meta.url));
	const video = JSON.parse(readFileSync(join(root, 'video.json'), 'utf8'));
	video.title = recipe.name + ' / ' + recipe.line;
	parseWith(Video, video);
	const [base,accent,ink,paper] = catalogue[family].colours;
	const primary = recipe.finish === 'original' ? base : palette[recipe.finish];
	const brand = parseWith(Brand, {name: recipe.name, logo:'logo.svg', colours: {primary,accent,ink,paper}, fonts: {display: family === 'perfume' ? 'Fraunces' : 'Instrument Sans', body:'Inter'}});
	const result = { dir, recipe, model: choice?.model ?? null, formats: video.formats as string[], shots: video.shots.length as number, written: !dryRun };
	if (dryRun) return result;

	// Stage in a sibling folder. Never merge with an earlier generated film.
	mkdirSync(dirname(dir), { recursive: true });
	const temp = mkdtempSync(join(dirname(dir), '.' + basename(dir) + '-'));
	try {
		cpSync(join(root,'scenes'), join(temp,'scenes'), {recursive:true});
		const write = (path:string, body:string | Buffer) => writeFileSync(join(temp,path), body, {flag:'wx'});
		write('video.json', json(video));
		write('brand.json', json(brand));
		write('logo.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 130"><text x="400" y="100" text-anchor="middle" font-family="sans-serif" font-size="' + Math.min(110, Math.floor(750/recipe.name.length)) + '" font-weight="bold" fill="' + primary + '">' + recipe.name + '</text></svg>\n');
		write('brief.md', (about ?? catalogue[family].description) + '\n\n' + recipe.name + ' / ' + recipe.line + '\n');
		write('product.json', json(recipe));
		write('notes.md', readFileSync(join(root,'notes.md')));
		write('scenes/direction.ts', '// Editable direction. The original settings are in product.json.\nexport const direction: { name: string; line: string; finish: ' + finishes.map(v=>JSON.stringify(v)).join(' | ') + '; intensity: number } = ' + json(direction));
		if (asset) {
			write('scenes/subject.png', asset.png);
			write('scenes/bounds.ts', 'export const bounds = ' + json(asset.bounds));
		}
		if (existsSync(dir)) {
			if (readdirSync(dir).length) invalid('project','destination changed while preparing','choose a new folder');
			cpSync(temp, dir, {recursive:true,force:false,errorOnExist:true});
		} else renameSync(temp,dir);
	} finally { if (existsSync(temp)) rmSync(temp,{recursive:true,force:true}); }
	return result;
}
