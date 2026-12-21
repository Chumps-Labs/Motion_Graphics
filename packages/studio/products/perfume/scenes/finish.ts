import { direction } from './direction'

// Dye and the light shining through it share one ramp. Keep specular highlights,
// lettering, gilded bevels, lacquered cap and polished hardware in the original light.
const ramps: Record<string, string[]> = {
  ocean:    ['020611','04152c','073662','075888','078bb9','44c8e8','c2f5ff'],
  forest:   ['020b08','021c15','034630','06694a','129364','73c98c','f0ffbb'],
  graphite: ['05070a','10151d','283342','485568','78879b','abbac9','eef9ff'],
  plum:     ['0e0311','1e0728','470c55','721374','a73099','e279ba','ffcde5'],
  copper:   ['110501','261006','53220a','863509','c36223','f1a554','ffe6ab'],
}

// Stops correspond to the original deep red glass, ruby, scarlet and amber light.
// Weight the green channel to recover detail in the orange band after red clips.
const ramp = ramps[direction.finish]?.map(hex => [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)))
const keys = [0, 50, 115, 174, 245, 320, 390]
export function dye(hex: string) {
  if (!ramp) return '#' + hex
  const red = parseInt(hex.slice(0, 2), 16)
  const green = parseInt(hex.slice(2, 4), 16)
  const level = Math.min(390, red + green * .65)
  let i = 1
  while (keys[i] < level) i++
  const p = (level - keys[i - 1]) / (keys[i] - keys[i - 1])
  const [r, g, b] = ramp[i].map((v, j) => Math.round(v * p + ramp[i - 1][j] * (1 - p)))
  return `rgb(${r},${g},${b})`
}

const glass = new Set(['plate', 'cut', 'edge', 'foot', 'liquid', 'sky', 'fire', 'floor'])
export function pigment(id: string, hex: string) {
  if (!glass.has(id)) return '#' + hex
  // The last few stops on a facet are the reflection of the gold collar.
  const facet = id === 'cut' || id === 'edge' || id === 'foot'
  if (facet && parseInt(hex.slice(2, 4), 16) >= 206) return '#' + hex
  return dye(hex)
}
