import { air, ease, glow, lerp, Pic, prog, scene, Scenery, strike, type CSSProperties, type Frame } from 'mgs'
import { bounds } from './bounds'
import { direction } from './direction'
import photo from './subject.png'
import { Backdrop, ink, Plinth } from './set'
import { Lockup } from './lockup'

const drive = direction.intensity
const aspect = bounds.w / bounds.h
const matte = { '--product': 'url("' + photo + '")' } as CSSProperties
const sweep = (t: number) => t < 3 ? 1 - prog(t, -.25, 2.25, ease.linear) : prog(t, 4.6, 1.8, ease.linear)
const pull = (t: number) => prog(t, 1.15, 1.92, ease.push)
const track = (t: number) => prog(t, 3, 1.82, ease.push)

// One camera on the product and the pedestal. Reframe above unusually wide products.
function frame(f: Frame, t: number) {
  const { w, h, portrait } = f
  const stacked = w <= h || aspect > 1.7
  const maxWidth = w * (stacked ? .78 : .43)
  const height = Math.min(h * (stacked ? .44 : .71), maxWidth / aspect)
  const width = aspect * height
  const x = stacked ? w / 2 : w * .71
  const base = h * (stacked ? .59 : .48) + height / 2
  const titleY = h * (portrait ? .24 : stacked ? .214 : .46)
  const radius = Math.max(306, width * .56 + 44)

  const glide = prog(t, 0, 2.7, ease.linear), retreat = pull(t), slide = track(t)
  const macro = (1.55 + drive * .55 - glide * .39) * Math.min(w / width, h / height)
  const full = Math.min(w * .91 / width, h * .785 / height)
  const z = Math.pow(macro, 1 - retreat) * Math.pow(full, retreat * (1 - slide))
  const turn = -7 * drive * (1 - glide) * (1 - retreat)

  // Aim off centre so even a tall, flat box shows an edge in the opening.
  const aimX = (-.302 + glide * .287) * width * z * (1 - retreat)
  const aimY = (.26 - glide * .295) * height * z * (1 - retreat)
  const cx = lerp(w / 2, x, slide) + aimX
  const cy = lerp(h * .467, base - height / 2, slide) + aimY
  const camera = 'translate(' + cx + 'px,' + cy + 'px) rotate(' + turn + 'deg) scale(' + z + ') translateY(' + height / 2 + 'px)'
  return { stacked, titleY, radius, width, height, camera }
}

function Photograph({ width, height, t }: { width: number; height: number; t: number }) {
  const k = width / bounds.w
  const image: CSSProperties = { position: 'absolute', width: k * bounds.width, height: k * bounds.height,
    left: -width / 2 - k * bounds.x, top: -height - k * bounds.y }
  const mask: CSSProperties = { ...image, maskImage: 'var(--product)', maskSize: '100% 100%', maskRepeat: 'no-repeat' }
  // Let both corners of the slanted softbox clear the silhouette before the hold.
  const reflected = sweep(t), clearance = height * Math.tan(14 * Math.PI / 180) / 2
  const beam = width * .36 + height * .18
  const gain = drive * (t < 3 ? .32 : .14)
  const light = prog(t, .08, 1.92, ease.move)
  return <div style={{ ...matte, position: 'absolute', left: 0, top: 0 }}>
    {/* Flatten the silhouette onto the top plane and blur it after projection. */}
    <div style={{ filter: 'blur(13px)', opacity: .22 }}>
      <div style={{ transformOrigin: '0 0', transform: 'matrix(1,0,-.15,.065,0,0)' }}>
        <div style={{ ...mask, background: ink }}/>
      </div>
    </div>
    <div style={{ position: 'absolute', left: -.67 * width, width: 1.34 * width, top: -19, height: 42,
      background: 'radial-gradient(ellipse closest-side, #140c08b0, #190c0761 50%, transparent 100%)' }}/>
    <div style={{ filter: 'blur(4px)', opacity: .65 }}>
      <div style={{ transformOrigin: '0 100%', transform: 'scaleY(.15)', maskImage: 'linear-gradient(transparent, black)', position: 'absolute', left: -width / 2, top: -77, width, height: 77, overflow: 'hidden' }}>
        <div style={{ ...mask, left: -bounds.x * k, top: 77 - height - bounds.y * k, background: '#130e0b' }}/>
      </div>
    </div>
    <Pic src={photo} style={image}/>
    {reflected > 0 && reflected < 1 && <div style={mask}>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(110deg, transparent, #100d0af0)',
        opacity: .78 * (1 - light) }}/>
      <div style={{ position: 'absolute', top: bounds.y * k, height, width: beam, opacity: gain,
        left: bounds.x * k - beam - clearance + (width + beam + 2 * clearance) * reflected, transform: 'skewX(-14deg)',
        background: 'linear-gradient(90deg, transparent, #fff9 33%, #fff 43%, #fff4 53%, transparent)' }}/>
    </div>}
  </div>
}

export default scene({
  draw: ({ t, f }) => {
    const p = frame(f, t)
    return <>
      <Scenery>
        <Backdrop light={prog(t, .18, 2.55, ease.push)} shift={.35 * pull(t) + .65 * track(t)}/>
        <div style={{ position: 'absolute', transformOrigin: '0 0', transform: p.camera }}>
          <Plinth radius={p.radius}/>
          <Photograph t={t} width={p.width} height={p.height}/>
        </div>
      </Scenery>
      <Lockup f={f} t={t} stacked={p.stacked} color={ink} y={p.titleY}/>
    </>
  },
  sound: () => [
    glow(0, 2, t => Math.sin(Math.PI * sweep(t)) ** 2, { x: sweep, gain: .53 }),
    air(1.15, 3.07, t => drive * pull(t), { size: .74, gain: .65 }),
    strike(2.5, 'felt', { size: .83, force: .5 }),
    air(3, 4.82, t => .55 * track(t), { size: .3, gain: .7 }),
    strike(4.25, 'tine', { size: .57, force: .36, ring: 1.2 }),
    strike(4.58, 'tine', { size: .57, force: .31, tone: 2, ring: 1.35 }),
    glow(4.6, 6.4, t => Math.sin(Math.PI * sweep(t)) ** 2, { tones: [2, 3], gain: .28 }),
  ],
  music: () => ({ final: 4.25, chords: [[0, [0, 7, 14, 19]], [2.5, [-5, 2, 7, 11, 16]], [4.25, [0, 7, 12, 16, 19]]] }),
})
