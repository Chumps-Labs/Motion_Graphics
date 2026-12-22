// `mgs guide`: all an agent needs to make a video with no other docs. What can go stale is generated: the commands come from the
// command list, the file reference from the schemas' own descriptions, and the craft, 3D and scene chapters from docs/scenes.md.
import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { Brand, LOOKS, MEDIA, Prop, PROP_KINDS, PropMaterial, Screens, Shot, Video } from '@mgs/spec';
import { COMMANDS } from './api.ts';
import { templates } from './props.ts';
import { craftGuide } from './craft.ts';
import { looksGuide } from './looks.ts';

export const TOPICS = ['spec', 'looks', 'style', '3d', 'scenes', 'products', 'assets', 'props', 'craft', 'checks', 'all'] as const;
export type Topic = (typeof TOPICS)[number];

// ---------------------------------------------------------------- from the schemas
type Json = { prefixItems?: Json[]; type?: string | string[]; enum?: unknown[]; const?: unknown; description?: string; default?: unknown; minimum?: number; maximum?: number; minLength?: number; maxLength?: number; minItems?: number; maxItems?: number; items?: Json; properties?: Record<string, Json>; required?: string[]; anyOf?: Json[]; oneOf?: Json[]; pattern?: string; format?: string; additionalProperties?: Json | boolean };

/** One line on what a field takes. */
function kind(j: Json): string {
	if (j.const !== undefined) return JSON.stringify(j.const);
	if (j.enum) return j.enum.map((e) => JSON.stringify(e)).join(' | ');
	if (j.prefixItems) { const ks = j.prefixItems.map(kind); return ks.every((x) => x === ks[0]) ? `${ks.length} numbers, each ${ks[0].replace(/^number /, '')}` : `[${ks.join(', ')}]`; }
	const alt = j.anyOf ?? j.oneOf;
	if (alt) return alt.map(kind).join(' or ');
	const t = Array.isArray(j.type) ? j.type[0] : j.type;
	const real = (n?: number) => (n !== undefined && Math.abs(n) < 1e12 ? n : undefined); // not the bounds of a safe integer
	const range = (a?: number, b?: number) => { const [lo, hi] = [real(a), real(b)]; return lo !== undefined && hi !== undefined ? (lo < 0 ? ` ${lo} to ${hi}` : ` ${lo}-${hi}`) : lo !== undefined ? ` ≥ ${lo}` : hi !== undefined ? ` ≤ ${hi}` : ''; };
	if (t === 'string') return j.format === 'uri' ? 'URL' : j.maxLength ? `text, up to ${j.maxLength} characters` : 'text';
	if (t === 'integer') return `whole number${range(j.minimum, j.maximum)}`;
	if (t === 'number') return `number${range(j.minimum, j.maximum)}`;
	if (t === 'boolean') return 'true or false';
	if (t === 'array') return `list${j.minItems || j.maxItems ? ` of${range(j.minItems, j.maxItems)}` : ''}: ${kind(j.items ?? {})}`;
	if (t === 'object' && j.properties) return `{ ${Object.entries(j.properties).map(([k, v]) => `${k}${j.required?.includes(k) ? '' : '?'}: ${kind(v)}`).join('; ')} }`;
	if (t === 'object') return 'object';
	return 'value';
}

/** The fields of an object schema as a list: name, what it takes, whether it's needed, its default, and what it's for. */
function fields(schema: z.ZodType, skip: string[] = []): string[] {
	const j = z.toJSONSchema(schema, { io: 'input' }) as Json;
	return Object.entries(j.properties ?? {}).filter(([k]) => !skip.includes(k)).map(([k, v]) => {
		const need = j.required?.includes(k) && v.default === undefined ? '**required**' : v.default !== undefined ? `default ${JSON.stringify(v.default)}` : 'optional';
		const say = v.description ?? v.items?.description;
		return `- \`${k}\` (${need}): ${kind(v)}.${say ? ` ${say[0].toUpperCase()}${say.slice(1)}.` : ''}`;
	});
}

/** A working example of every shot type. */
const EXAMPLES: Record<string, object> = {
	statement: { id: 'hook', type: 'statement', beats: 6, lines: ['214 payments.', '*82 mysteries.*'] },
	ui: { id: 'demo', type: 'ui', beats: 16, screen: 'open', caption: 'Your books, *waiting*', actions: [{ click: 'match-button', to: 'closed', caption: 'One click *matches all*', beats: 8 }, { zoom: 'difference', caption: 'Right to *the last cent*' }] },
	'ui-layers': { id: 'layers', type: 'ui-layers', beats: 8, screen: 'closed', lines: ['Bank, bills,', 'ledger.', '*One place.*'] },
	metric: { id: 'time', type: 'metric', beats: 8, from: 72, value: 3.5, decimals: 1, suffix: ' h', label: 'to close a month, down from three days' },
	clip: { id: 'recording', type: 'clip', beats: 12, src: 'recordings/demo.mp4', from: 2, caption: 'Watch it *work*' },
	code: { id: 'diff', type: 'code', beats: 8, file: 'deploy.yml', before: 'steps:\n  - run: npm test\n  - run: npm run deploy', after: 'steps:\n  - run: npm test\n  - run: lastgood check\n  - run: npm run deploy', caption: 'One line *guards it*' },
	device: { id: 'hero', type: 'device', beats: 8, screen: 'closed', device: 'laptop', move: 'open', lines: ['Bank, bills,', 'ledger.', '*One place.*'] },
	'end-card': { id: 'end', type: 'end-card', beats: 8, cta: 'Try it at tallyport.example', tagline: 'Month-end, minus the month', look: '3d' },
	prop: { id: 'win', type: 'prop', beats: 8, prop: 'trophy', move: 'rise', lines: ['Month closed,', '*first try*'] },
	custom: { id: 'zip', type: 'custom', beats: 10, scene: 'zip', shows: 'The list\'s rows turn into teeth and one click zips 214 pairs shut.' },
};

function spec(): string {
	const shots = (Shot as unknown as { options: z.ZodObject[] }).options;
	return [
		'# The files of a project',
		'',
		'A project is a folder. `video.json` says what plays and for how many beats; `brand.json` holds the name, logo, colours and',
		'fonts; `screens.json` names the product screens that shots can show. Timing is in **beats** of the music: at 120 BPM a beat',
		'is half a second. Shots that are a multiple of 4 beats long put the next cut on a downbeat. Put `*stars*` around words to',
		'emphasise them: they take the accent colour. Run `mgs schema video` for the JSON Schema.',
		'',
		'## video.json',
		'',
		...fields(Video, ['shots']),
		'- `shots` (**required**): 1-30 shots, played in order. Each is one of the types below.',
		'',
		'Fields every shot has: `id` (lowercase, unique), `type`, `beats`, and, except `custom`, `backdrop` ("brand", "paper" or',
		'"ink"; each look\'s world has a default for each type) and `transition` (cut, swap, dip, blur, glitch, zoom, push or wipe;',
		'the default comes from the look\'s cut: most hand-overs one way, chapter turns another).',
		'',
		...shots.flatMap((s) => {
			const type = (z.toJSONSchema(s.shape.type) as Json).const as string;
			const what = s.description ?? '';
			return [`### \`${type}\``, '', `${what[0]?.toUpperCase() ?? ''}${what.slice(1)}.`, '', ...fields(s, ['id', 'type', 'beats', 'backdrop', 'transition']), '', '```json', JSON.stringify(EXAMPLES[type]), '```', ''];
		}),
		'## brand.json',
		'',
		...fields(Brand),
		'- Colours must stand apart: `mgs brand <project>` says where they don\'t. Fonts are open fonts only (OFL).',
		'',
		'## screens.json',
		'',
		'Names the product screens. Each is a captured public page (`{ "capture": "captures/home" }`, made by `mgs capture <url>`),',
		'or an HTML file in the project (`{ "html": "ui/app.html", "state": "open", "width": 1440, "height": 900 }`). In the HTML,',
		'`data-region="name"` marks a part a shot can click, zoom into or move, and `data-group="name"` joins parts that belong',
		'together, like the rows of a list. One page can have several states: the page gets the state as its `#hash` and draws',
		'itself accordingly. Give a phone app a 390 x 844 screen; `ui` shots then use `"device": "phone"` and `device` shots a phone.',
		'`mgs inspect <project>` lists the screens and their region names.',
		'',
		'A product screen as HTML: the page is the screen at its size, each region an absolutely placed element, and the open',
		'fonts are served as `/asset/font-0.woff2` (Instrument Sans), `font-1` (Inter) and `font-2` (JetBrains Mono). Make it look',
		'like the real product: real labels, real numbers from the brief.',
		'',
		'```html',
		'<!doctype html><meta charset="utf-8">',
		'<style>@font-face{font-family:Inter;src:url(/asset/font-1.woff2);font-weight:100 900}',
		'body{width:1440px;height:900px;margin:0;background:#F6F7FB;font:500 16px Inter;position:relative;overflow:hidden}',
		'[data-region]{position:absolute}</style>',
		'<div data-region="match-button" style="left:1228px;top:32px;width:180px;height:50px;background:#1B34E8;color:#fff;border-radius:12px;display:grid;place-items:center">Match all</div>',
		'<div data-region="row-1" data-group="rows" style="left:268px;top:342px;width:740px;height:75px">Juniper Health  $24,800.00</div>',
		'<script>if (location.hash === "#closed") document.querySelector("[data-region=match-button]").textContent = "All matched";</script>',
		'```',
		'',
		'With `screens.json`: `{ "open": { "html": "ui/close.html", "state": "open" }, "closed": { "html": "ui/close.html", "state": "closed" } }`.',
		'',
		...fields(z.strictObject({ name: (Screens as unknown as z.ZodRecord).valueType as z.ZodType })).map((l) => l.replace('`name`', '`<screen name>`')),
	].join('\n');
}

// ---------------------------------------------------------------- from docs/scenes.md
const SCENES = new URL('../../../docs/scenes.md', import.meta.url);
/** Chapters of docs/scenes.md, by heading; links to other files become plain names. */
function chapters(...headings: string[]): string {
	const text = readFileSync(SCENES, 'utf8');
	const parts = text.split(/^(?=## )/m);
	const pick = headings.map((h) => (h === '' ? parts[0] : parts.find((p) => p.startsWith(`## ${h}`))) ?? '');
	return pick.join('\n').replace(/\[`?([^`\]]+)`?\]\(\.\.\/[^)]+\)/g, '`$1`').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim();
}

// ---------------------------------------------------------------- written here
const CHECKS: [rule: string, means: string][] = [
	['reading-time', 'a line is not on screen long enough to read (about 0.34 s a word, after it lands; a sentence across one-word cards needs just that): add beats, or use fewer words'],
	['contrast', 'type does not stand out from what is behind it (3:1 at least): change the backdrop or the colour'],
	['safe-area', 'type runs into the edges, or in 9:16 into the apps\' buttons: move it or use fewer words'],
	['text-size', 'type is smaller than the format\'s minimum: fewer words, so it can be larger'],
	['ui-text-size', 'a zoom shows product text too small to read: zoom into a smaller region'],
	['overlap', 'two pieces of type cover each other'],
	['downbeat', 'a cut or a reveal misses the beat: keep shot lengths to multiples of 4, or let `mgs fix` move it'],
	['still-stretch', 'nothing changes for 3 s: shorten the shot or let something happen'],
	['title-creeps', 'a title keeps drifting after it has landed: let it settle'],
	['first-frame', 'the first frame is empty, and players show it as the thumbnail: start with the picture already there'],
	['ending', 'the video has no ending: finish with an end-card'],
	['product-shown', 'the product never appears: add a ui, device or clip shot'],
	['flashing', 'the picture flashes more than three times a second, which can trigger seizures'],
	['repeatable', 'a scene draws differently at the same time: it depends on something other than `t`'],
	['sound-missing', 'a recording that sounds/manifest.json names is not there'],
	['recording', 'a named action or take cannot be played, a description plays only the nearest recording there is or none, or a Foley-only film has no recordings'],
	['mostly-3d', 'built-in 3D shots fill over half the film: keep 3D for the hero moments'],
	['clutter', 'too much on screen at once'],
	['no-look', 'the film has no look and is made in the plain classic look: choose one for the brief (`mgs looks`)'],
	['same-again', 'the last two films were made in this look and medium too: keep it only if this brief calls for it'],
	['colour-flood', 'vivid colour fills the frame for more of the film than the look\'s world allows (a gallery 10%, colour blocks 60%, a gradient field 75%)'],
	['gradient', 'a gradient runs through hues the brand doesn\'t own; gradient fields belong only to the gradient and neon worlds and liquid gloss, in the brand\'s own colours (a film drawn, printed or built by hand has none to judge)'],
	['palette', 'the brand\'s colours are a slop palette (electric violet with neon) or its ink and paper are colours: in every look'],
];

function overview(): string {
	const width = Math.max(...COMMANDS.map((c) => (c.name + (c.args ?? []).map((a) => ` <${a}>`).join('')).length));
	return [
		'# mgs: how to make a video',
		'',
		'mgs makes launch videos and other motion graphics, in 2D and 3D, with music and sound effects, from a JSON file. You',
		'write what each shot shows and for how many beats; mgs draws it in the brand\'s colours and fonts, checks it like an editor',
		'would, and renders MP4s for 16:9 and 9:16 (and 1:1, 4:5).',
		'',
		'## The way to work',
		'',
		'1. `mgs init <project> --name <Product>`: a folder with a brief, a brand kit, a placeholder logo and a video that renders.',
		'2. `mgs brief <project> --text "..."`: what the product is, who it is for, and the facts the video may use. Invent nothing.',
		'3. The brand: edit `brand.json` and the logo (an SVG is best: a 3D end card raises it), or `mgs brand <project> --from <url>`.',
		'   `mgs brand <project>` checks that the colours stand apart.',
		'4. The product\'s screens: `mgs capture <url> <project>` for a public page, or an HTML page in the project with named',
		'   regions (see `mgs guide spec`). `mgs inspect <project>` lists the region names a shot can use.',
		`5. Choose what the film is made of and how it looks: \`mgs looks\` lists ${Object.keys(LOOKS).length} looks (${Object.values(LOOKS).map((l) => l.name.toLowerCase()).join(', ')})`,
		'   and the options to mix your own. Choose for this brief, not the one you used last: `"style": {"look": "<id>"}`, with `"mix"` to',
		'   swap any part. A style that is not there can be made too: `mgs guide style` takes any style apart.',
		'6. Write `video.json`: the story first, then a shot type for each beat of it. `mgs guide spec` has every type with an',
		'   example; `mgs guide 3d` says when to use 3D. A picture no shot type can make is a `custom` shot (`mgs guide scenes`).',
		'   At each decision, ask what top editors do in your look: `mgs craft transition --look <id>` (or pace, entrance, camera).',
		'7. While writing, `mgs check <project> --quick` (2 s, no browser). Before you finish, the full `mgs check <project>` (about',
		'   a minute: it draws frames), then `mgs fix <project>` for what can be repaired safely; fix the rest by hand.',
		'   `mgs direct <project>` edits the timing to the look\'s pace (lengths that vary, no dead holds) and says why.',
		'8. Look at the motion: `mgs storyboard <project> --strip 5` (frames across every shot; `--shots a,b` for the ones you',
		'   changed), `mgs sheet --cuts` (every cut), or `mgs preview <project>` to watch it play. Look at every picture you make.',
		'9. Sound: `mgs hear <project> -o sound.png` shows it, `mgs soundtrack <project> -o mix.wav` plays it. A film of real objects can run on recorded',
		'   sounds alone (music.score `auto`, `foley()`): see Recorded sounds in `mgs guide scenes`, and `mgs sounds <project>` for what each one really plays.',
		'10. `mgs render <project>`, then `mgs export <project> --preset <where>` for each place it will be posted.',
		'',
		'## Two shortcuts, when the job is exactly theirs',
		'',
		'- `mgs product <new-folder>`: a finished film of a fan, a washer, a perfume, a pen or a photographed product (`mgs products`). Every film of one kind has',
		'  the same shots, cameras and timing: only name, line, colour and energy change. Good for a quick study; for a film of its own, take the way above.',
		'- `mgs geometry <new-folder> --about "brief"`: for an original hard-surface product with moving parts, let the model specify an assembly, joints and shots. Use geometry-guide for the JSON vocabulary, --file for a model-free build, geometry-inspect for visibility and geometry-verify to replay.',
		'- `mgs solo <new-folder> --about "brief"`: one model writes a single 10 to 15 second landscape scene alone. An experiment: look at what it made.',
		'  `mgs solo-verify` compares the files with its saved replies, `mgs solo-review` has it describe the film blind.',
		'',
		'## A good launch video',
		'',
		'- 20 to 35 seconds. One idea per shot; short lines (1-5 words); the facts from the brief only.',
		'- A story shape chosen for the brief, not the same one every time: problem, solution, next step; one flow demo; a feature',
		'  montage; before and after; a teaser that withholds, then reveals; prompt, then result; a manifesto; a list; a story.',
		'- One through-line: a thing that travels, one sentence across cards, a repeated word, a character, one continuous camera,',
		'  or a rhythm that builds. Whichever suits the brief; the look alone can be enough.',
		'- Shot lengths in multiples of 2 or 4 beats where you can, so cuts land on the beat. 3D where it earns its place.',
		'',
		'## Commands',
		'',
		'Every command takes `--json` (one JSON document on stdout) and `--help`. Commands that change files take `--dry-run`.',
		'Exit codes: 0 done, 1 the project has problems (the output says which, and how to fix them), 2 wrong usage, 3 something broke.',
		'',
		...COMMANDS.map((c) => { const u = `mgs ${c.name}${(c.args ?? []).map((a) => ` <${a}>`).join('')}`; return `- \`${u}\`${' '.repeat(width + 4 - u.length)}  ${c.summary}`; }),
		'',
		'## More',
		'',
		'`mgs guide spec` (the files, every shot type), `mgs guide looks` (the style library), `mgs guide style` (any other style, the tools',
		'for drawn, printed, sewn, glossy and handmade films, and films that change style), `mgs guide 3d` (when and how to use 3D), `mgs guide scenes` (custom shots',
		'in code), `mgs guide assets` (free models, HDRIs, materials, icons, fonts and shaders from the internet), `mgs guide props`',
		'(making 3D objects of your own), `mgs guide craft`',
		'(what makes it look made by a studio), `mgs guide checks` (what each check means), `mgs guide all`.',
	].join('\n');
}

/** How to make a prop: the rules and recipes from docs/scenes.md, then every kind of part, the materials and the templates. */
function props(): string {
	const t = readFileSync(new URL('../props/trophy.json', import.meta.url), 'utf8');
	return [chapters('Making 3D props'), '', '## The parts', '', 'Every part takes `at`, `turn`, `scale`, `material`, `colour`, and optionally `repeat` or `around`. A `group` holds',
		'`parts` that move together.', '',
		...Object.entries(PROP_KINDS).flatMap(([k, s]) => [`### \`${k}\``, '', `${(s.description ?? '')[0]?.toUpperCase()}${(s.description ?? '').slice(1)}.`, '', ...fields(s, ['kind', 'name', 'at', 'turn', 'scale', 'material', 'colour', 'repeat', 'around']), '']),
		'## Shared fields', '', ...fields(PROP_KINDS.box, ['kind', 'size', 'round']).filter((l) => /`(at|turn|scale|material|colour|repeat|around)`/.test(l)), '',
		'## Templates', '', ...templates().map((x) => `- \`${x.name}\`: ${x.about}`), '', '## A whole prop: the trophy template', '', '```json', t.trim(), '```',
		'', `File: ${fields(Prop, ['parts']).join(' ')} \`parts\`: 1 to 80 parts.`, `Materials: ${PropMaterial.description}.`].join('\n');
}

/** The guide, or one topic of it, as Markdown. */
export function guide(topic?: Topic): string {
	switch (topic) {
		case undefined: return overview();
		case 'spec': return spec();
		case 'looks': return looksGuide();
		case 'style': return [chapters('Any style'), '', '### The media in the library', '', ...Object.entries(MEDIA).map(([id, m]) => `- **${id}** (${m.name}): ${m.about}. Believable when: ${m.tells}. Fake when: ${m.breaks}. Heard in: ${m.heard}. ${m.builtIn ? 'The built-in shots can draw it.' : 'Made of custom scenes.'}`)].join('\n');
		case '3d': return chapters('2D or 3D', '3D');
		case 'assets': return chapters('The asset library');
		case 'props': return props();
		case 'products': return readFileSync(new URL('../../../docs/product-films.md', import.meta.url), 'utf8');
		case 'scenes': return chapters('', 'The rules', 'What `draw` gets', 'The toolkit', 'Colour', 'Every format', 'Recorded sounds', 'Recorded music', 'Look at it');
		case 'craft': return ['# The craft: what top editors and motion designers do, and why', '', 'Each entry is one decision: when it applies, what top artists do, why, the numbers, and the mistake to avoid. `mgs craft <decision>` gives only the entries for one decision.', '', craftGuide()].join('\n');
		case 'checks': return ['# What the checks mean', '', 'Errors stop a render (unless `--force`); warnings are advice. Each finding names the shot, the time and a fix.', '', ...CHECKS.map(([r, m]) => `- \`${r}\`: ${m}.`)].join('\n');
		case 'all': return [overview(), spec(), guide('looks'), guide('style'), guide('3d'), guide('scenes'), guide('products'), guide('assets'), guide('props'), guide('craft'), guide('checks')].join('\n\n');
	}
}
