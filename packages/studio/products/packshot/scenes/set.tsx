import { memo } from 'react'
import { Fill, tint } from 'mgs'
import { direction } from './direction'

// Light on the cyc, the glaze of the plinth, and the lettering share one pigment.
const pigment = {
  original: '#70503D', forest: '#175947', ocean: '#225987',
  graphite: '#404857', plum: '#76385C', copper: '#98491E',
}[direction.finish]
export const ink = tint(pigment, '#110F13', .47)
const glaze = (p: number) => tint('#FFFBF5', pigment, p)

export function Backdrop({ light, shift }: { light: number; shift: number }) {
  const x = 31 + 16 * shift, beam = 34 + shift * 14
  return <Fill style={{ background: 'radial-gradient(ellipse 80% 97% at ' + x + '% 45%, ' +
    glaze(.055) + ', ' + glaze(.185) + ' 56%, ' + glaze(.535) + ' 100%)' }}>
    <Fill style={{ background: 'linear-gradient(119deg, transparent ' + (beam - 40) + '%, #fffaf08c ' +
      (beam - 36) + '%, #fffaf04d ' + (beam - 21) + '%, transparent ' + (beam - 18) + '%, transparent ' +
      (beam - 12) + '%, #fffdf682 ' + (beam - 9) + '%, #fffdf660 ' + beam + '%, transparent ' + (beam + 5) + '%)' }}/>
    <Fill style={{ background: 'linear-gradient(0deg, ' + glaze(.26) + ', transparent 30%)' }}/>
    <Fill style={{ background: 'radial-gradient(ellipse at 62% 34%, ' + pigment + ', ' + ink + ')', opacity: .83 * (1 - light) }}/>
  </Fill>
}

// A lathed ceramic pedestal. Equal angular steps project into finer flutes at the edges.
export const Plinth = memo(function Plinth({ radius }: { radius: number }) {
  const r = radius, b = r * .14
  const flutes = Math.ceil(r / 5)
  const point = (i: number) => {
    const a = Math.PI * (i / flutes - .5)
    return { x: r * Math.sin(a), y: b * Math.cos(a) }
  }
  return <svg width={2 * r} height={b + 1} viewBox={[-r, -b, 2 * r, b + 1].join(' ')}
    style={{ position: 'absolute', left: -r, top: -b, overflow: 'visible' }}>
    <defs>
      <linearGradient id="glaze">
        <stop stopColor={glaze(.42)}/><stop offset=".06" stopColor={glaze(.24)}/>
        <stop offset=".3" stopColor={glaze(.16)}/><stop offset=".67" stopColor={glaze(.52)}/>
        <stop offset=".94" stopColor={glaze(.76)}/><stop offset="1" stopColor={glaze(.57)}/>
      </linearGradient>
      <linearGradient id="flute">
        <stop stopColor={ink} stopOpacity=".12"/><stop offset=".21" stopColor={ink} stopOpacity=".29"/>
        <stop offset=".72" stopColor="#fff" stopOpacity=".22"/><stop offset="1" stopColor="#fff" stopOpacity=".04"/>
      </linearGradient>
      <linearGradient id="lip" x1="0" y1="0" x2=".85" y2=".42">
        <stop stopColor="#fffef9"/><stop offset=".54" stopColor={glaze(.07)}/><stop offset="1" stopColor={glaze(.29)}/>
      </linearGradient>
    </defs>
    <rect x={-r} y={0} width={2*r} height={1080} fill="url(#glaze)"/>
    {Array.from({length: flutes}, (_, i) => {
      const a = point(i), c = point(i + 1)
      return <path key={i} d={'M' + a.x + ' ' + (a.y + 8) + 'L' + c.x + ' ' + (c.y + 8) + 'V1080H' + a.x + 'Z'} fill="url(#flute)"/>
    })}
    <ellipse rx={r} ry={b} cy={7} fill={ink} opacity=".18"/>
    <ellipse rx={r} ry={b} cy={4} fill="url(#glaze)"/>
    <ellipse rx={r} ry={b} fill="url(#lip)" stroke="#ffffffab" strokeWidth={2}/>
  </svg>
})
