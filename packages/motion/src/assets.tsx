// Pictures. A frame may only be captured once every picture on it is decoded, so each one registers its decode here and
// the page's seek waits for them all.
import { useLayoutEffect, useRef, type CSSProperties } from 'react';

const pending = new Set<Promise<unknown>>();
export async function settle(): Promise<void> {
	while (pending.size) await Promise.all(pending);
}
/** The frame isn't finished until `p` is: the stage waits for it before taking the picture. */
export const track = (p: Promise<unknown>) => {
	const q = p.finally(() => pending.delete(q));
	pending.add(q);
};

export const assetUrl = (key: string) => `/asset/${key}`;

export function Pic({ src, style }: { src: string; style?: CSSProperties }) {
	const ref = useRef<HTMLImageElement>(null);
	useLayoutEffect(() => {
		const img = ref.current!;
		img.src = src;
		// Measuring motion draws neighbouring moments too. A picture that has left the frame since, or changed, cancels its
		// decode; only one that's still on screen must be there.
		track(img.decode().catch(() => { if (img.isConnected && img.getAttribute('src') === src) throw new Error(`could not decode ${src}`); }));
	}, [src]);
	return <img ref={ref} alt="" draggable={false} style={{ display: 'block', ...style }} />;
}
