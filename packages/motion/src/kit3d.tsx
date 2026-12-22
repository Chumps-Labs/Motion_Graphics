// The 3D script: what scenes import as 'mgs/3d', plus the built-in 3D shots. Only films that use 3D load it.
import type { Timeline } from '@mgs/spec';
import { loadLogo } from './devices3d.tsx';
import { loadLibrary, setProps } from './library3d.tsx';

export * from './three.tsx';
export * from './devices3d.tsx';
export * from './craft3d.tsx';
export { assemblyScene, AssemblyView } from './assembly3d.tsx';
export { DeviceShot, EndIcon, PropShot } from './shots3d.tsx';
export { Hdri, Material, Model, Prop } from './library3d.tsx';

// A 3D end card raises the logo from its SVG: load it while the page starts, so no frame waits.
const data = document.getElementById('data')?.textContent;
if (data) {
	const tl = (JSON.parse(data) as { timeline: Timeline }).timeline;
	if (tl.shots.some((s) => s.type === 'end-card' && s.look === '3d')) loadLogo(tl.brand.logo);
	setProps(tl.props ?? {}, tl.brand);
}
// The project's models, HDRIs and materials from the library.
loadLibrary();
