// Local OFL fonts, loaded explicitly so no host can capture a frame before they're ready.
export async function loadFonts(url: (file: string) => string) {
	const faces = [
		new FontFace('Inter Variable', `url(${url('inter-latin-wght-normal.woff2')}) format('woff2')`, { weight: '100 900' }),
		new FontFace('JetBrains Mono', `url(${url('jetbrains-mono-latin-400-normal.woff2')}) format('woff2')`, { weight: '400' }),
	];
	await Promise.all(faces.map(async (f) => document.fonts.add(await f.load())));
}
