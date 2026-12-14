// A project's assets from the library: assets.json names them, assets.lock.json records exactly what was fetched (addresses,
// checksums, licences, credits), so a render can be made again and its licences audited.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Assets } from '@mgs/engine';
import { SpecError, type LibraryAsset } from '@mgs/spec';
import { fetchAsset, parseRef, type Locked } from './library.ts';

const NAME = /^[a-z0-9][a-z0-9-]*$/;
type Lock = Record<string, Omit<Locked, 'folder'>>;
const read = <T>(file: string, fallback: T): T => (existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as T) : fallback);

/** The project's assets.json: name -> library reference. */
export function assetList(dir: string): Record<string, string> {
	const list = read<Record<string, string>>(join(dir, 'assets.json'), {});
	for (const [name, ref] of Object.entries(list)) {
		if (!NAME.test(name)) throw new SpecError([{ path: 'assets.json', problem: `"${name}" is not a name`, fix: 'use lowercase letters, digits and dashes' }]);
		parseRef(ref);
	}
	return list;
}

/** Fetches what isn't in the cache, and gives the page an address for every asset. */
export async function libraryOf(dir: string): Promise<{ library: Record<string, LibraryAsset>; assets: Assets }> {
	const list = assetList(dir);
	const lockFile = join(dir, 'assets.lock.json');
	const lock = read<Lock>(lockFile, {});
	const library: Record<string, LibraryAsset> = {};
	const assets: Assets = {};
	let changed = false;
	for (const [name, ref] of Object.entries(list)) {
		const known = lock[name]?.ref === ref ? (lock[name] as Locked) : undefined;
		const got = await fetchAsset(ref, known);
		if (!known) { const { folder: _, ...entry } = got; lock[name] = entry; changed = true; }
		// The key changes with the files, so a cached render never shows an older asset.
		const key = `lib-${name}-${createHash('sha256').update(ref + got.files.map((f) => f.sha256).join()).digest('hex').slice(0, 12)}`;
		assets[key] = got.folder;
		library[name] = { key, kind: got.kind, main: got.main, ...(got.maps && { maps: got.maps }), ...(got.family && { family: got.family, weights: got.weights }) };
	}
	for (const name of Object.keys(lock)) if (!(name in list)) { delete lock[name]; changed = true; }
	if (changed) writeFileSync(lockFile, `${JSON.stringify(lock, null, 2)}\n`);
	return { library, assets };
}

/** Adds an asset to a project under a name: fetched now, so a licence problem shows at once. */
export async function useAsset(dir: string, ref: string, name: string, o: { dryRun?: boolean } = {}): Promise<Omit<Locked, 'folder'>> {
	if (!NAME.test(name)) throw new SpecError([{ path: 'name', problem: `"${name}" is not a name`, fix: 'use lowercase letters, digits and dashes' }]);
	const got = await fetchAsset(ref);
	const { folder: _, ...entry } = got;
	if (o.dryRun) return entry;
	const list = { ...assetList(dir), [name]: ref };
	writeFileSync(join(dir, 'assets.json'), `${JSON.stringify(list, null, 2)}\n`);
	const lock = read<Lock>(join(dir, 'assets.lock.json'), {});
	lock[name] = entry;
	writeFileSync(join(dir, 'assets.lock.json'), `${JSON.stringify(lock, null, 2)}\n`);
	return entry;
}

/** What a project uses, with licences and the credits a video owes. */
export function assetReport(dir: string) {
	const list = assetList(dir);
	const lock = read<Lock>(join(dir, 'assets.lock.json'), {});
	const rows = Object.entries(list).map(([name, ref]) => ({ name, ref, kind: lock[name]?.kind, source: lock[name]?.source, licence: lock[name]?.licence ?? 'not fetched yet', credit: lock[name]?.credit, page: lock[name]?.page }));
	return { assets: rows, credits: rows.filter((r) => r.credit && !/CC0|MIT|OFL|Apache|ISC|BSD/i.test(r.licence)).map((r) => r.credit!) };
}
