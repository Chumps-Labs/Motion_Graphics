// The product window: a captured screen drawn as a background and its regions, each its own picture, so parts can move alone.
// The built-in shots and custom scenes share it.
import type { CSSProperties } from 'react';
import type { Brand, Rect, Screen } from '@mgs/spec';
import { assetUrl, Pic } from './assets.tsx';
import { tint } from './backdrop.tsx';
import { ease, prog } from './time.ts';

export const fill: CSSProperties = { position: 'absolute', inset: 0 };
export const box = (r: Rect): CSSProperties => ({ position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h });

export interface LayerLook { opacity?: number; transform?: string; clip?: string; shadow?: number; ring?: number; /** a wash of the accent colour as something changes */ flash?: number }

/** A captured screen's background: the page without its regions. */
export const Base = ({ screen, w, opacity = 1 }: { screen: Screen; w: number; opacity?: number }) => <Pic src={assetUrl(screen.base)} style={{ ...fill, width: w, height: (screen.height * w) / screen.width, opacity }} />;

/** A captured screen's regions, each as its own picture. */
export function Regions({ screen, w, brand, look, before, old }: { screen: Screen; w: number; brand: Brand; look: (region: string, i: number) => LayerLook | null; /** the previous screen, and how its regions look until they're replaced */ before?: Screen; old?: (region: string) => LayerLook | null }) {
	const s = w / screen.width;
	// Old and new pictures of a region share one place in the stack, so a new card never hides rows still waiting their turn.
	const stack = screen.regions.flatMap((r, i) => {
		const was = before?.regions.find((x) => x.name === r.name);
		return [...(was ? [{ r: was, l: old?.(r.name) ?? null, key: `${r.name}-old` }] : []), { r, l: look(r.name, i), key: r.name }];
	});
	return (
		<>
			{stack.map(({ r, l, key }) => {
				if (!l) return null;
				return (
					<div key={key} style={{ position: 'absolute', left: r.rect.x * s, top: r.rect.y * s, width: r.rect.w * s, height: r.rect.h * s, opacity: l.opacity, transform: l.transform, clipPath: l.clip, transformStyle: 'preserve-3d' }}>
						{!!l.shadow && <div style={{ ...fill, borderRadius: 16 * s, boxShadow: `0 ${30 * l.shadow}px ${70 * l.shadow}px ${-12 * l.shadow}px ${tint(brand.colours.ink, brand.colours.primary, 0.3).replace(')', ` / ${0.42 * l.shadow})`)}` }} />}
						<Pic src={assetUrl(r.layer)} style={{ position: 'absolute', left: (r.pic.x - r.rect.x) * s, top: (r.pic.y - r.rect.y) * s, width: r.pic.w * s, height: r.pic.h * s }} />
						{!!l.flash && l.flash > 0.01 && <div style={{ ...fill, borderRadius: 10 * s, background: brand.colours.accent, opacity: l.flash * 0.34 }} />}
						{!!l.ring && <div style={{ position: 'absolute', inset: -5 * s, borderRadius: 18 * s, border: `${3.5 * s}px solid ${brand.colours.primary}`, opacity: l.ring }} />}
					</div>
				);
			})}
		</>
	);
}

export const windowStyle = (brand: Brand): CSSProperties => ({
	borderRadius: 22, overflow: 'hidden', background: '#fff',
	boxShadow: `0 0 0 1px ${tint(brand.colours.ink, brand.colours.paper, 0.86)}, 0 50px 120px -30px ${tint(brand.colours.ink, brand.colours.primary, 0.5).replace(')', ' / .38)')}, 0 12px 30px -12px ${tint(brand.colours.ink, brand.colours.primary, 0.4).replace(')', ' / .2)')}`,
});

export function Cursor({ brand, press }: { brand: Brand; press: number }) {
	return (
		<svg width={64} height={64} viewBox="0 0 24 24" style={{ position: 'absolute', left: -9, top: -5, overflow: 'visible', transform: `scale(${1 - press * 0.18})`, transformOrigin: '20% 10%', filter: 'drop-shadow(0 7px 9px rgb(10 14 40 / .34))' }}>
			<path d="M4 2l15 11.2-6.6.9-3.4 6.1z" fill={brand.colours.ink} stroke="#fff" strokeWidth={1.5} strokeLinejoin="round" />
		</svg>
	);
}

/** Down in 80 ms, up in 220 ms, around the moment of the click. */
export const tap = (t: number, at: number) => prog(t, at - 0.06, 0.08, ease.linear) - prog(t, at + 0.04, 0.22, ease.enter);
