// Runs the same scene as a plain page that can be seeked. Two hosts use it:
//  - HyperFrames, through a GSAP-shaped timeline on window.__timelines (no GSAP involved)
//  - our own capture loop, through window.__seek(t)
import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { SCENE, Scene } from '../../scene/Scene';
import { loadFonts } from '../fonts';

// LOOPS=3 repeats the 10 s scene to make a 30 s render, so fixed start-up cost can be separated from per-frame cost.
declare const LOOPS: number;
const DURATION = SCENE.duration * LOOPS;
const root = createRoot(document.getElementById('scene')!);
let now = 0;
const seek = (t: number) => {
	now = Math.min(DURATION - 1e-6, Math.max(0, t));
	flushSync(() => root.render(<Scene t={now % SCENE.duration} />));
};
const tl: Record<string, unknown> = {
	duration: () => DURATION,
	totalDuration: () => DURATION,
	seek: (t: number) => (seek(t), tl),
	time: (t?: number) => (t === undefined ? now : (seek(t), tl)),
	totalTime: (t?: number) => (t === undefined ? now : (seek(t), tl)),
	progress: (p?: number) => (p === undefined ? now / DURATION : (seek(p * DURATION), tl)),
	pause: (t?: number) => (t !== undefined && seek(t), tl),
	play: () => tl, paused: () => true, timeScale: () => 1, getChildren: () => [], eventCallback: () => tl, kill: () => tl, add: () => tl,
};
const w = window as unknown as { __timelines: Record<string, unknown>; __seek: typeof seek; __ready: Promise<void> };
seek(0);
w.__timelines = { ...(w.__timelines ?? {}), main: tl };
w.__seek = seek;
w.__ready = loadFonts((f) => `./assets/${f}`).then(() => seek(now)); // re-draw where we are: a host may have seeked while fonts loaded
