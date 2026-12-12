import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Brand, Video, parseWith, type Video as VideoT } from '@mgs/spec';
import { ffmpeg } from '../src/env.ts';

const LOGO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="40" height="40"><rect x="4" y="18" width="10" height="18" rx="3" fill="#1B34E8"/><rect x="24" y="4" width="10" height="32" rx="3" fill="#FFC62E"/></svg>';

export function brandIn(dir: string) {
	writeFileSync(join(dir, 'logo.svg'), LOGO);
	const brand = parseWith(Brand, { name: 'Testly', logo: 'logo.svg', colours: { primary: '#1B34E8', accent: '#FFC62E', ink: '#0D1330', paper: '#F4F6FC' } });
	return { brand: { ...brand, logo: 'logo.svg' }, assets: { 'logo.svg': join(dir, 'logo.svg') } };
}

export const video = (v: object): VideoT => parseWith(Video, { spec: 1, title: 'Test', ...v });

export async function rawFrames(path: string, w: number, h: number, filter = 'null'): Promise<Buffer[]> {
	const raw = await ffmpeg(['-i', path, '-vf', filter, '-f', 'rawvideo', '-pix_fmt', 'gray', '-']);
	return Array.from({ length: raw.length / (w * h) }, (_, i) => raw.subarray(i * w * h, (i + 1) * w * h));
}
