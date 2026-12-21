import { open, stat } from 'node:fs/promises';
import { crc32 } from 'node:zlib';
import { ffmpeg } from '@mgs/engine';
import { SpecError } from '@mgs/spec';

const maxBytes = 16 * 1024 ** 2, maxPixels = 4096 ** 2;
const signature = Buffer.from('89504e470d0a1a0a', 'hex');
const invalid = (problem: string) => new SpecError([{ path: 'product image', problem, fix: 'choose a local, still PNG of the product on a transparent background' }]);

// Read only a regular file and bound the read even if it grows between stat and open.
async function readPng(path: string) {
	if (/^[\\/]{2}|^[a-z][a-z0-9+.-]+:/i.test(path)) throw invalid('must be a local file');
	const info = await stat(path).catch(() => undefined);
	if (!info?.isFile()) throw invalid('cannot find that file');
	if (info.size > maxBytes) throw invalid('is larger than 16 MiB');
	const png = Buffer.alloc(info.size);
	const file = await open(path, 'r');
	try {
		let offset = 0;
		while (offset < png.length) {
			const { bytesRead } = await file.read(png, offset, png.length - offset);
			if (!bytesRead) throw invalid('is incomplete');
			offset += bytesRead;
		}
	} finally { await file.close(); }
	return png;
}

// The browser and FFmpeg must see the same single frame. Reject truncated chunks,
// animation, extra headers or appended files before either decoder gets the data.
function dimensions(png: Buffer) {
	if (png.length < 33 || !png.subarray(0, 8).equals(signature) || png.readUInt32BE(8) !== 13 || png.toString('latin1', 12, 16) !== 'IHDR') throw invalid('is not a PNG');
	const width = png.readUInt32BE(16), height = png.readUInt32BE(20);
	if (!width || !height || width > 8192 || height > 8192 || width * height > maxPixels)
		throw invalid('must have nonzero dimensions, at most 8192 pixels per side and 16,777,216 pixels in total');
	for (let offset = 8; offset + 12 <= png.length;) {
		const size = png.readUInt32BE(offset);
		const type = png.toString('latin1', offset + 4, offset + 8);
		const end = offset + 8 + size;
		if (end + 4 > png.length || crc32(png.subarray(offset + 4, end)) !== png.readUInt32BE(end)) throw invalid('is damaged');
		if (type === 'acTL') throw invalid('is animated');
		if (type === 'IHDR' && offset !== 8) throw invalid('has multiple headers');
		if (type === 'IEND' && !size && end + 4 === png.length) return { width, height };
		if (type === 'IEND') break;
		offset = end + 4;
	}
	throw invalid('is not a single complete PNG');
}

/** Measure the subject, retaining the original pixels and transparent margins. */
export async function cutout(path: string) {
	const png = await readPng(path);
	const { width, height } = dimensions(png);
	const alpha = await ffmpeg([
		'-protocol_whitelist', 'pipe', '-xerror', '-threads', '1', '-max_pixels', String(maxPixels),
		'-f', 'png_pipe', '-c:v', 'png', '-i', 'pipe:0', '-frames:v', '1', '-vf', 'format=rgba,alphaextract',
		'-f', 'rawvideo', '-pix_fmt', 'gray', 'pipe:1',
	], [png]).catch(() => { throw invalid('could not be decoded'); });
	if (alpha.length !== width * height) throw invalid('has inconsistent dimensions');

	// Ignore nearly invisible matte fringes for framing. Keep them in the photograph.
	let x = width, y = height, right = -1, bottom = -1, clear = false;
	for (let row = 0, i = 0; row < height; row++) {
		for (let col = 0; col < width; col++, i++) {
			if (alpha[i] < 16) { clear = true; continue; }
			x = Math.min(x, col);
			y = Math.min(y, row);
			right = Math.max(right, col);
			bottom = row;
		}
	}
	if (right < 0) throw invalid('is blank or fully transparent');
	if (!clear) throw invalid('has no transparent background');
	return { png, bounds: { x, y, w: right - x + 1, h: bottom - y + 1, width, height } };
}
