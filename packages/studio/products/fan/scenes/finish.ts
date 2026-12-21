import { direction } from './direction'

// The red and green channels of the cherry paint separate the specular streaks
// from the coloured body. Keep each original stop and its location on the part.
const levels = [0, 32, 86, 160, 251, 353, 414]
const ramps: Record<string, string> = {
  ocean:    '000000 070E17 0D263B 11456A 316F94 87B7C6 CEB9AB',
  forest:   '000000 06100D 0D2B21 174D39 3C795B 93B99A CEB9AB',
  graphite: '000000 0B0D11 22252C 424751 6C7279 A9AFB2 CEB9AB',
  plum:     '000000 130A14 381831 642649 975175 CF94AF CEB9AB',
  copper:   '000000 1C0D06 492007 813812 BC692C E5A86D CEB9AB',
}
const rgb = (hex: string) => [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16))
const swatches = ramps[direction.finish]?.split(' ').map(rgb)

// Accept the same six-digit colours as the gradient tables in studio.tsx.
export function enamel(hex: string) {
  if (!swatches) return hex
  const [r, g] = rgb(hex)
  const light = r + g
  if (light >= levels.at(-1)!) return hex
  const hi = levels.findIndex(stop => stop > light)
  const lo = hi - 1
  const p = (light - levels[lo]) / (levels[hi] - levels[lo])
  return swatches[lo].map((c, i) =>
    Math.round(c + (swatches[hi][i] - c) * p).toString(16).padStart(2, '0')
  ).join('')
}

export const paint = (data: string) => data.replace(/[A-F\d]{6}/g, enamel)
export const ink = '#' + enamel('511211')
