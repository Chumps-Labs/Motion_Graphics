// The asset library: models, HDRIs, materials, icons, fonts and shader code from open sources on the internet. Nothing is
// downloaded ahead: an asset is fetched the first time a project uses it, kept in the cache, and recorded in the project's lock
// file with its address, checksum, licence and credit. Only what may be sold passes; CC-BY passes with a credit.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { CACHE } from '@mgs/engine';
import { SpecError } from '@mgs/spec';

/** Poly Haven's API terms ask every call to name the software making it. */
const AGENT = 'mgs-motion-graphics/0.1 (launch videos; asset library)';
const LIB = join(CACHE, 'library');

export type Kind = 'model' | 'hdri' | 'material' | 'icon' | 'font' | 'glsl';
export const KINDS: Kind[] = ['model', 'hdri', 'material', 'icon', 'font', 'glsl'];
export interface Hit { ref: string; name: string; kind: Kind; source: string; licence: string; credit?: string; tags: string[]; preview?: string }
export interface FileRef { path: string; url: string; md5?: string; unzip?: boolean }
export interface Resolved { ref: string; kind: Kind; name: string; source: string; page: string; licence: string; credit?: string; files: FileRef[]; main: string; maps?: Record<string, string>; family?: string; weights?: number[] }

// ---------------------------------------------------------------- licences
const FREE = ['CC0-1.0', 'CC0', 'PDDL', 'Public Domain', 'MIT', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC', 'OFL-1.1', 'Unlicense', 'Zlib'];
const WITH_CREDIT = ['CC-BY-4.0', 'CC-BY-3.0', 'CC-BY-2.0'];
/** Whether an asset may go into a video that is sold: free licences pass, CC-BY passes with a credit, the rest is refused. */
export function judge(spdx: string | undefined): { ok: true; credit: boolean } | { ok: false; why: string } {
	const l = (spdx ?? '').trim();
	if (FREE.some((f) => f.toLowerCase() === l.toLowerCase())) return { ok: true, credit: false };
	if (WITH_CREDIT.includes(l.toUpperCase())) return { ok: true, credit: true };
	if (!l) return { ok: false, why: 'its licence is not stated' };
	if (/NC/i.test(l)) return { ok: false, why: `${l} forbids commercial use` };
	if (/ND/i.test(l)) return { ok: false, why: `${l} forbids changes` };
	if (/SA|GPL|MPL/i.test(l)) return { ok: false, why: `${l} would put its terms on the video` };
	return { ok: false, why: `${l} is not on the list of licences that allow selling` };
}

// ---------------------------------------------------------------- fetching
async function get(url: string): Promise<Response> {
	const r = await fetch(url, { headers: { 'user-agent': AGENT, referer: 'https://mgs.example/' }, signal: AbortSignal.timeout(60_000) }).catch((e: Error) => { throw new SpecError([{ path: 'network', problem: `${new URL(url).host} could not be reached: ${e.message}`, fix: 'check the internet connection; assets already used stay in the cache' }]); });
	if (r.status === 404) throw missing(`${new URL(url).host} has nothing at ${new URL(url).pathname}`);
	if (!r.ok) throw new Error(`${url} answered ${r.status}`);
	return r;
}
/** A listing, kept for a day so searches don't ask the source every time. */
async function listing<T>(name: string, url: string): Promise<T> {
	const file = join(LIB, 'listings', `${name}.json`);
	if (existsSync(file) && Date.now() - JSON.parse(readFileSync(file, 'utf8')).at < 864e5) return JSON.parse(readFileSync(file, 'utf8')).data as T;
	const data = (await (await get(url)).json()) as T;
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, JSON.stringify({ at: Date.now(), data }));
	return data;
}
/** An asset a source doesn't have: a problem with the request, said plainly, not a crash. */
const missing = (problem: string) => new SpecError([{ path: 'ref', problem, fix: 'pick another from mgs library <words>' }]);
const words = (q: string) => q.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
/** How well a thing matches the words: whole words in its name count most. */
const score = (q: string[], name: string, tags: string[]) => q.reduce((s, w) => s + (words(name).includes(w) ? 3 : name.toLowerCase().includes(w) ? 2 : 0) + (tags.some((t) => t.toLowerCase() === w) ? 2 : tags.some((t) => t.toLowerCase().includes(w)) ? 1 : 0), 0);

/** The files of a zip, by name: enough of the format for the archives the sources serve (stored or deflated). */
function unzip(buf: Buffer): Record<string, Buffer> {
	const out: Record<string, Buffer> = {};
	let end = buf.length - 22;
	while (end >= 0 && buf.readUInt32LE(end) !== 0x06054b50) end--;
	if (end < 0) throw new Error('not a zip');
	let at = buf.readUInt32LE(end + 16);
	for (let n = buf.readUInt16LE(end + 10); n > 0; n--) {
		const [method, size, nameLen, extraLen, commentLen, local] = [buf.readUInt16LE(at + 10), buf.readUInt32LE(at + 20), buf.readUInt16LE(at + 28), buf.readUInt16LE(at + 30), buf.readUInt16LE(at + 32), buf.readUInt32LE(at + 42)];
		const name = buf.subarray(at + 46, at + 46 + nameLen).toString('utf8');
		const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
		const data = buf.subarray(start, start + size);
		if (!name.endsWith('/')) out[name] = method === 8 ? inflateRawSync(data) : Buffer.from(data);
		at += 46 + nameLen + extraLen + commentLen;
	}
	return out;
}

// ---------------------------------------------------------------- sources
interface Source { id: string; kinds: Kind[]; search(q: string[], kind?: Kind): Promise<Hit[]>; resolve(kind: Kind, id: string, res: string): Promise<Resolved> }

const polyhaven: Source = {
	id: 'polyhaven', kinds: ['model', 'hdri', 'material'],
	async search(q, kind) {
		const types: [Kind, string][] = [['model', 'models'], ['hdri', 'hdris'], ['material', 'textures']];
		const out: Hit[] = [];
		for (const [k, t] of types.filter(([k]) => !kind || k === kind)) {
			const all = await listing<Record<string, { name: string; tags: string[]; categories: string[]; authors: Record<string, string> }>>(`polyhaven-${t}`, `https://api.polyhaven.com/assets?t=${t}`);
			for (const [id, a] of Object.entries(all)) out.push({ ref: `polyhaven:${k}/${id}`, name: a.name, kind: k, source: 'Poly Haven', licence: 'CC0-1.0', tags: [...a.tags, ...a.categories], preview: `https://cdn.polyhaven.com/asset_img/thumbs/${id}.png?width=256` });
		}
		return out;
	},
	async resolve(kind, id, asked) {
		let res = asked;
		const files = (await (await get(`https://api.polyhaven.com/files/${id}`)).json()) as Record<string, Record<string, Record<string, { url: string; md5: string; include?: Record<string, { url: string; md5: string }> }>>>;
		const info = (await (await get(`https://api.polyhaven.com/info/${id}`)).json()) as { name: string; authors: Record<string, string> };
		// The resolution asked for, or the nearest one the asset has.
		const sizes = ['1k', '2k', '4k', '8k'];
		const has = (r: string) => (kind === 'model' ? !!files.gltf?.[r]?.gltf : kind === 'hdri' ? !!files.hdri?.[r]?.hdr : !!(files.Diffuse?.[r]?.jpg ?? files.Diffuse?.[r]?.png));
		res = [res, ...sizes.slice(sizes.indexOf(res) + 1), ...sizes.slice(0, Math.max(0, sizes.indexOf(res))).reverse()].find(has) ?? res;
		const base = { ref: `polyhaven:${kind}/${id}${res === '1k' ? '' : `@${res}`}`, kind, name: info.name, source: 'Poly Haven', page: `https://polyhaven.com/a/${id}`, licence: 'CC0-1.0', credit: `${info.name} by ${Object.keys(info.authors).join(', ')}, Poly Haven (CC0)` };
		if (kind === 'model') {
			const g = files.gltf?.[res]?.gltf;
			if (!g) throw missing(`Poly Haven has no glTF of ${id}`);
			const main = `${id}.gltf`;
			return { ...base, main, files: [{ path: main, url: g.url, md5: g.md5 }, ...Object.entries(g.include ?? {}).map(([path, f]) => ({ path, url: f.url, md5: f.md5 }))] };
		}
		if (kind === 'hdri') {
			const h = files.hdri?.[res]?.hdr;
			if (!h) throw missing(`Poly Haven has no HDRI file of ${id}`);
			return { ...base, main: `${id}.hdr`, files: [{ path: `${id}.hdr`, url: h.url, md5: h.md5 }] };
		}
		// A material: the maps a physical material uses.
		const want: Record<string, string> = { color: 'Diffuse', normal: 'nor_gl', roughness: 'Rough', metalness: 'Metal', ao: 'AO', displacement: 'Displacement' };
		const maps: Record<string, string> = {};
		const list: FileRef[] = [];
		for (const [role, key] of Object.entries(want)) {
			const f = files[key]?.[res]?.jpg ?? files[key]?.[res]?.png;
			if (!f) continue;
			const path = `${role}${f.url.slice(f.url.lastIndexOf('.'))}`;
			maps[role] = path;
			list.push({ path, url: f.url, md5: f.md5 });
		}
		if (!maps.color) throw missing(`Poly Haven has no colour map for ${id}`);
		return { ...base, main: maps.color, maps, files: list };
	},
};

const ambientcg: Source = {
	id: 'ambientcg', kinds: ['material'],
	async search(q) {
		const r = (await (await get(`https://ambientcg.com/api/v2/full_json?type=Material&q=${encodeURIComponent(q.join(' '))}&limit=40&sort=Popular&include=tagData,imageData`)).json()) as { foundAssets: { assetId: string; displayName: string; tags: string[]; previewImage?: Record<string, string> }[] };
		return r.foundAssets.map((a) => ({ ref: `ambientcg:material/${a.assetId}`, name: a.displayName, kind: 'material' as const, source: 'ambientCG', licence: 'CC0-1.0', tags: a.tags, preview: a.previewImage?.['256-PNG'] }));
	},
	async resolve(kind, id, res) {
		const r = (await (await get(`https://ambientcg.com/api/v2/full_json?id=${encodeURIComponent(id)}&include=downloadData`)).json()) as { foundAssets: { displayName: string; downloadFolders: { default: { downloadFiletypeCategories: { zip: { downloads: { attribute: string; fullDownloadPath: string }[] } } } } }[] };
		const a = r.foundAssets[0];
		if (!a) throw missing(`ambientCG has no material ${id}`);
		const zip = a.downloadFolders.default.downloadFiletypeCategories.zip.downloads.find((d) => d.attribute === `${res.toUpperCase()}-JPG`);
		if (!zip) throw missing(`ambientCG has no ${res} JPG set of ${id}`);
		const role: Record<string, string> = { Color: 'color', NormalGL: 'normal', Roughness: 'roughness', Metalness: 'metalness', AmbientOcclusion: 'ao', Displacement: 'displacement' };
		return { ref: `ambientcg:material/${id}${res === '1k' ? '' : `@${res}`}`, kind, name: a.displayName, source: 'ambientCG', page: `https://ambientcg.com/view?id=${id}`, licence: 'CC0-1.0', credit: `${a.displayName}, ambientCG (CC0)`, main: 'color.jpg',
			maps: Object.fromEntries(Object.values(role).map((x) => [x, `${x}.jpg`])), files: [{ path: 'material.zip', url: zip.fullDownloadPath, unzip: true }] };
	},
};
/** ambientCG's zips name maps like Wood049_1K-JPG_Color.jpg: they become color.jpg, normal.jpg and so on. */
const AMBIENT_ROLES: Record<string, string> = { Color: 'color', NormalGL: 'normal', Roughness: 'roughness', Metalness: 'metalness', AmbientOcclusion: 'ao', Displacement: 'displacement' };

const KHRONOS = 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models';
const khronos: Source = {
	id: 'khronos', kinds: ['model'],
	async search() {
		const all = await listing<{ name: string; label: string; tags: string[]; variants: Record<string, string> }[]>('khronos', `${KHRONOS}/model-index.json`);
		// The licence is per model, so search shows it as "see the model" until one is used.
		return all.filter((m) => m.variants['glTF-Binary']).map((m) => ({ ref: `khronos:model/${m.name}`, name: m.label, kind: 'model' as const, source: 'Khronos glTF samples', licence: 'per model', tags: m.tags, preview: `${KHRONOS}/${m.name}/screenshot/screenshot.jpg` }));
	},
	async resolve(kind, id) {
		const all = await listing<{ name: string; label: string; variants: Record<string, string> }[]>('khronos', `${KHRONOS}/model-index.json`);
		const m = all.find((x) => x.name === id);
		if (!m?.variants['glTF-Binary']) throw missing(`the Khronos samples have no binary glTF called ${id}`);
		const meta = (await (await get(`${KHRONOS}/${id}/metadata.json`)).json()) as { legal: { license: string; artist: string; what: string }[] };
		// Every part must pass; the strictest licence decides.
		const verdicts = meta.legal.map((l) => ({ l, v: judge(l.license) }));
		const bad = verdicts.find((x) => !x.v.ok);
		const licence = bad ? bad.l.license : (verdicts.find((x) => x.v.ok && x.v.credit)?.l.license ?? meta.legal[0]?.license);
		return { ref: `khronos:model/${id}`, kind, name: m.label, source: 'Khronos glTF samples', page: `https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/${id}`, licence,
			credit: meta.legal.map((l) => `${m.label} (${l.what}) by ${l.artist}, ${l.license}`).join('; '), main: m.variants['glTF-Binary'], files: [{ path: m.variants['glTF-Binary'], url: `${KHRONOS}/${id}/glTF-Binary/${m.variants['glTF-Binary']}` }] };
	},
};

type IconSets = Record<string, { name: string; author?: { name: string }; license?: { spdx?: string; title?: string } }>;
const iconify: Source = {
	id: 'iconify', kinds: ['icon'],
	async search(q) {
		const sets = await listing<IconSets>('iconify-sets', 'https://api.iconify.design/collections');
		const r = (await (await get(`https://api.iconify.design/search?query=${encodeURIComponent(q.join(' '))}&limit=96`)).json()) as { icons: string[] };
		return r.icons.map((full) => {
			const [set, name] = full.split(':');
			const s = sets[set];
			return { ref: `iconify:icon/${set}:${name}`, name: `${name} (${s?.name ?? set})`, kind: 'icon' as const, source: 'Iconify', licence: s?.license?.spdx ?? s?.license?.title ?? '', tags: [set, ...name.split('-')], preview: `https://api.iconify.design/${set}/${name}.svg` };
		});
	},
	async resolve(kind, id) {
		const [set, name] = id.split(':');
		const s = (await listing<IconSets>('iconify-sets', 'https://api.iconify.design/collections'))[set];
		if (!s) throw missing(`Iconify has no icon set ${set}`);
		return { ref: `iconify:icon/${id}`, kind, name: `${name} from ${s.name}`, source: 'Iconify', page: `https://icon-sets.iconify.design/${set}/${name}/`, licence: s.license?.spdx ?? '', credit: `${s.name} icons by ${s.author?.name ?? 'their authors'}, ${s.license?.spdx ?? s.license?.title}`, main: `${name}.svg`, files: [{ path: `${name}.svg`, url: `https://api.iconify.design/${set}/${name}.svg` }] };
	},
};

type Fonts = { id: string; family: string; weights: number[]; category: string; license: string; subsets: string[] }[];
const fontsource: Source = {
	id: 'fontsource', kinds: ['font'],
	async search(q) {
		const all = await listing<Fonts>('fontsource', 'https://api.fontsource.org/v1/fonts');
		return all.map((f) => ({ ref: `fontsource:font/${f.id}`, name: f.family, kind: 'font' as const, source: 'Fontsource', licence: f.license, tags: [f.category, ...f.subsets.slice(0, 3)] }));
	},
	async resolve(kind, id) {
		const f = (await (await get(`https://api.fontsource.org/v1/fonts/${id}`)).json()) as { family: string; license: string; weights: number[]; variants: Record<string, Record<string, Record<string, { url: { woff2: string } }>>> };
		const weights = f.weights.filter((w) => [400, 500, 600, 700, 800].includes(w));
		const files = weights.flatMap((w) => { const v = f.variants[w]?.normal?.latin ?? Object.values(f.variants[w]?.normal ?? {})[0]; return v ? [{ path: `${w}.woff2`, url: v.url.woff2 }] : []; });
		if (!files.length) throw missing(`Fontsource has no upright weights of ${id}`);
		return { ref: `fontsource:font/${id}`, kind, name: f.family, source: 'Fontsource', page: `https://fontsource.org/fonts/${id}`, licence: f.license, credit: `${f.family}, ${f.license}`, main: files[0].path, files, family: f.family, weights: files.map((x) => Number(x.path.split('.')[0])) };
	},
};

/** GLSL from repositories whose licence was read: the address is pinned, the licence known. */
const SHADERS: Record<string, { url: string; licence: string; credit: string; tags: string[] }> = Object.fromEntries([
	['noise2D', 'simplex noise in 2D'], ['noise3D', 'simplex noise in 3D'], ['noise4D', 'simplex noise in 4D'], ['classicnoise2D', 'classic Perlin noise in 2D'],
	['classicnoise3D', 'classic Perlin noise in 3D'], ['cellular2D', 'cellular (Worley) noise in 2D'], ['cellular3D', 'cellular (Worley) noise in 3D'], ['psrdnoise2D', 'periodic, rotating noise in 2D, with its gradient'],
].map(([n, what]) => [n, { url: `https://cdn.jsdelivr.net/gh/stegu/webgl-noise@master/src/${n}.glsl`, licence: 'MIT', credit: `webgl-noise ${n} by Stefan Gustavson and Ian McEwan (MIT)`, tags: ['noise', ...what.split(' ')] }]));
const glsl: Source = {
	id: 'glsl', kinds: ['glsl'],
	async search() {
		return Object.entries(SHADERS).map(([n, s]) => ({ ref: `glsl:glsl/${n}`, name: `${n}: ${s.tags.slice(1).join(' ')}`, kind: 'glsl' as const, source: 'webgl-noise', licence: s.licence, tags: s.tags }));
	},
	async resolve(kind, id) {
		const s = SHADERS[id];
		if (!s) throw missing(`no shader called ${id}`);
		return { ref: `glsl:glsl/${id}`, kind, name: id, source: 'webgl-noise', page: 'https://github.com/stegu/webgl-noise', licence: s.licence, credit: s.credit, main: `${id}.glsl`, files: [{ path: `${id}.glsl`, url: s.url }] };
	},
};

export const SOURCES: Source[] = [polyhaven, ambientcg, khronos, iconify, fontsource, glsl];

// ---------------------------------------------------------------- search, resolve, fetch
/** Searches every source for the words, best matches first, and drops what can't be sold. */
export async function search(q: string, o: { kind?: Kind; limit?: number } = {}): Promise<{ hits: Hit[]; failed: string[] }> {
	const w = words(q);
	const failed: string[] = [];
	const all = (await Promise.all(SOURCES.filter((s) => !o.kind || s.kinds.includes(o.kind)).map((s) => s.search(w, o.kind).catch(() => { failed.push(s.id); return [] as Hit[]; })))).flat();
	const hits = all.filter((h) => (!o.kind || h.kind === o.kind) && (h.licence === 'per model' || judge(h.licence).ok))
		.map((h) => ({ h, s: score(w, h.name, h.tags) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).map((x) => x.h);
	return { hits: hits.slice(0, o.limit ?? 30), failed };
}

/** Splits a reference: `polyhaven:model/ArmChair_01@2k`. */
export function parseRef(ref: string): { source: Source; kind: Kind; id: string; res: string } {
	const m = /^([a-z]+):([a-z]+)\/([^@]+)(?:@(\w+))?$/.exec(ref);
	const source = m && SOURCES.find((s) => s.id === m[1]);
	if (!m || !source || !source.kinds.includes(m[2] as Kind)) throw new SpecError([{ path: 'assets.json', problem: `"${ref}" is not a library reference`, fix: 'use one from mgs library <words>, such as polyhaven:model/ArmChair_01' }]);
	return { source, kind: m[2] as Kind, id: m[3], res: m[4] ?? '1k' };
}

export interface Locked extends Omit<Resolved, 'files'> { files: (FileRef & { sha256: string })[]; folder: string }

/** Where an asset's files are kept: one folder per reference. */
const folderOf = (ref: string) => join(LIB, ref.replace(/[^a-zA-Z0-9@_-]+/g, '_'));

/** Resolves a reference, checks its licence, and fetches its files into the cache if they aren't there yet. */
export async function fetchAsset(ref: string, known?: Locked): Promise<Locked> {
	const folder = folderOf(ref);
	if (known && known.files.every((f) => existsSync(join(folder, f.path)))) return { ...known, folder };
	const { source, kind, id, res } = parseRef(ref);
	const r = known ?? (await source.resolve(kind, id, res));
	const verdict = judge(r.licence);
	if (!verdict.ok) throw new SpecError([{ path: 'assets.json', problem: `${r.name} (${ref}) can't go into a video you sell: ${verdict.why}`, fix: 'pick another; mgs library only lists what may be used' }]);
	const part = `${folder}.part`;
	rmSync(part, { recursive: true, force: true });
	const files: Locked['files'] = [];
	for (const f of r.files) {
		const buf = Buffer.from(await (await get(f.url)).arrayBuffer());
		if (f.md5 && createHash('md5').update(buf).digest('hex') !== f.md5) throw new Error(`${f.url} arrived damaged (its checksum is wrong)`);
		const sha256 = createHash('sha256').update(buf).digest('hex');
		if (f.unzip) {
			for (const [name, data] of Object.entries(unzip(buf))) {
				const suffix = /_([A-Za-z]+)\.(jpg|png)$/.exec(name);
				const role = suffix && AMBIENT_ROLES[suffix[1]];
				if (role) { mkdirSync(part, { recursive: true }); writeFileSync(join(part, `${role}.jpg`), data); }
			}
			files.push({ ...f, sha256 });
			continue;
		}
		const path = normalize(f.path);
		if (path.startsWith('..')) throw new Error(`${f.path} would leave the asset's folder`);
		mkdirSync(dirname(join(part, path)), { recursive: true });
		writeFileSync(join(part, path), buf);
		files.push({ ...f, sha256 });
	}
	rmSync(folder, { recursive: true, force: true });
	renameSync(part, folder);
	// The maps a zip actually held.
	const maps = r.maps && Object.fromEntries(Object.entries(r.maps).filter(([, p]) => existsSync(join(folder, p))));
	return { ...r, ...(maps ? { maps } : {}), credit: verdict.credit || r.credit ? r.credit : undefined, files, folder };
}
