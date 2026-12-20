// Drop in one licensed pack once for all auto scores. Descriptive filenames
// double as search metadata. Keep the cache independent of unused audio.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join, parse } from 'node:path';
import { HOME_DIR } from '../env.ts';
import type { SoundFile } from './recordings.ts';

export function collection(root = join(HOME_DIR, 'sounds')): SoundFile[] {
	if (!existsSync(root)) return [];
	const sounds: SoundFile[] = [];
	for (const folder of readdirSync(root, { withFileTypes: true })) {
		if (!folder.isDirectory()) continue;
		const dir = join(root, folder.name);
		const meta = join(dir, 'collection.json');
		if (!existsSync(meta)) continue;
		const { licence, source } = JSON.parse(readFileSync(meta, 'utf8').replace(/^\uFEFF/, ''));
		if (typeof licence !== 'string' || !licence.trim() || typeof source !== 'string' || !source.trim())
			throw new Error(meta + ' needs source and licence for the collection');
		for (const file of readdirSync(dir, { withFileTypes: true })) {
			if (!file.isFile() || !/^\.(wav|ogg|mp3|flac|m4a)$/i.test(extname(file.name))) continue;
			const words: string[] = parse(file.name).name.toLowerCase().match(/[a-z]+/g) ?? [];
			const tokens = words.filter(w => !['loop', 'take', 'mono', 'stereo', 'sfx', 'fx', 'khz', 'bit'].includes(w));
			if (tokens.length < 2) continue;
			const action = tokens[0] + '.' + tokens.slice(1).join('-');
			sounds.push({ path: join(dir, file.name), action, loop: words.includes('loop'), collection: { source, licence, name: folder.name } });
		}
	}
	return sounds.sort((a, b) => a.path.localeCompare(b.path, 'en'));
}
