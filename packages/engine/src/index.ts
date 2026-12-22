export * from './env.ts';
/** Same kinematics as the browser, with no WebGL dependency during validation. */
export async function inspectRig(a:import('@mgs/spec').Assembly) { return (await import('@mgs/motion/rig')).auditAssembly(a); }
export async function measureTravel(a:import('@mgs/spec').Assembly) { return (await import('@mgs/motion/travel')).screenTravel(a); }
export * from './stage.ts';
export * from './render.ts';
export * from './clip.ts';
export * from './scenes.ts';
export * from './sound/mix.ts';
export * from './sound/music.ts';
export { PALETTES, paletteOf, scoreToPicture } from './sound/picture.ts';
export { directionFor } from './sound/design.ts';
export { collection } from './sound/collection.ts';
export { findSounds, foundSounds, prepareSound, type Found } from './sound/discovery.ts';
export { recordings } from './sound/actions.ts';
export { NothingToPlay } from './sound/production.ts';
export { ACTIONS, spot } from './sound/production.ts';
export { rubbed, STRUCK } from './sound/voices.ts';
export { fft } from './sound/space.ts';
export { SR } from './sound/dsp.ts';
export type { SoundFile } from './sound/recordings.ts';
export type { Track } from './sound/track.ts';
