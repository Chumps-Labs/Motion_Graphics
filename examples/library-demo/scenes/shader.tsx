import { clamp, Fill, glsl, Icon, scene, spring, Title } from 'mgs';
import { memo, Three, THREE } from 'mgs/3d';

// The plane is drawn straight to the frame's corners, whatever the camera does.
const VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
/** A field of simplex noise, in two of the brand's colours. The noise functions come from the library's shader code. */
const fragment = (noise: string) => `
uniform float uTime; uniform vec3 uA; uniform vec3 uB; uniform vec2 uAspect; varying vec2 vUv;
${noise}
void main() {
	vec2 p = vUv * uAspect;
	float n = snoise(vec3(p * 1.6, uTime * 0.22)) + 0.35 * snoise(vec3(p * 4.0 + 7.0, uTime * 0.4));
	gl_FragColor = vec4(mix(uA, uB, smoothstep(-0.55, 0.85, n)), 1.0);
	#include <colorspace_fragment>
}`;

export default scene({
	cues: ({ b }) => [{ kind: 'bloom', at: 0.1, gain: 0.6 }, { kind: 'pop', at: b(1.5), gain: 0.8 }, { kind: 'chime', at: b(3), gain: 0.6 }],
	music: ({ b }) => ({ energy: [[0, 1]], final: b(3) }),
	draw: ({ t, b, f, wide, c }) => {
		const material = memo('noise field', () => new THREE.ShaderMaterial({
			vertexShader: VERTEX, fragmentShader: fragment(glsl('noise')),
			uniforms: { uTime: { value: 0 }, uA: { value: new THREE.Color(c.ink) }, uB: { value: new THREE.Color(c.primary) }, uAspect: { value: new THREE.Vector2(f.w / f.h, 1) } },
		}));
		material.uniforms.uTime.value = t;
		const rise = spring(t - b(1.5), 0.72, 12);
		return (
			<Fill color={c.ink}>
				<Three f={f} t={t}>
					<mesh material={material} frustumCulled={false}>
						<planeGeometry args={[2, 2]} />
					</mesh>
				</Three>
				<div style={{ position: 'absolute', left: wide ? 110 : f.w / 2 - 80, top: wide ? 300 : 520, opacity: clamp(rise * 3), transform: `translateY(${(1 - rise) * 80}px) rotate(${(1 - rise) * -20}deg)` }}>
					<Icon name="rocket" size={160} color={c.accent} />
				</div>
				<Title lines={['Shaders, icons, fonts.', '*All from the library.*']} font="Space Grotesk" weight={700} x={wide ? 110 : f.safe.x + 10} y={wide ? 520 : 760} w={wide ? 1200 : f.safe.w - 20} h={wide ? 260 : 320} size={wide ? 110 : 96} align={wide ? 'left' : 'center'} t={t} at={[b(2), b(2.6)]} enter="blur" color="#fff" em={c.accent} />
			</Fill>
		);
	},
});
