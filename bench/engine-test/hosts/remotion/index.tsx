import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Audio, Composition, continueRender, delayRender, registerRoot, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { HtmlInCanvasMotionBlur } from '@remotion/motion-blur';
import { SCENE, Scene } from '../../scene/Scene';
import { loadFonts } from '../fonts';

const Frame = () => <Scene t={(useCurrentFrame() / useVideoConfig().fps) % SCENE.duration} />;

const Video = ({ blur }: { blur: number }) => {
	const [handle] = useState(() => delayRender('fonts'));
	useEffect(() => void loadFonts(staticFile).then(() => continueRender(handle)), [handle]);
	return (
		<AbsoluteFill>
			{blur ? <HtmlInCanvasMotionBlur width={SCENE.width} height={SCENE.height} samples={blur} shutterAngle={180}><Frame /></HtmlInCanvasMotionBlur> : <Frame />}
			<Audio src={staticFile('beat.wav')} />
		</AbsoluteFill>
	);
};

const base = { component: Video, width: SCENE.width, height: SCENE.height, fps: 30, defaultProps: { blur: 0 } };
registerRoot(() => (
	<>
		<Composition id="scene" {...base} durationInFrames={SCENE.duration * 30} />
		<Composition id="scene30" {...base} durationInFrames={SCENE.duration * 90} />
	</>
));
