import { Said, wide } from 'mgs'
import { direction } from './direction'

// Didone capitals in 100-unit cap heights. O, R, E and L retain the source artwork.
// [ink width, outline]. The hairlines are 3 units, the main stems are 17.
const O = 'M49 -2C80 -2 98 25 98 50S80 102 49 102S0 76 0 50S18 -2 49 -2ZM49 1C26 1 19 21 19 50S26 99 49 99S79 79 79 50S72 1 49 1Z'
const E = 'M0 0H77L79 28H77Q74 3 51 3H32V47H40Q57 47 57 28H60V69H57Q57 50 40 50H32V97H50Q76 97 81 67H84L81 100H0V97H15V3H0Z'
const glyphs: Record<string, [number, string]> = {
  A: [102, 'M0 97H12L49 -2H53L92 97H102V100H59V97H73L61 66H27L16 97H30V100H0ZM28 63H60L44 20Z'],
  B: [91, 'M0 0H47C75 0 85 11 85 24Q85 42 59 47C80 49 91 58 91 72Q91 100 50 100H0V97H15V3H0ZM32 3V46H43Q67 46 67 24Q67 3 45 3ZM32 49V97H46Q72 97 72 73Q72 49 44 49Z'],
  C: [86, 'M84 0H86V31H83C79 11 67 1 50 1Q19 1 19 50Q19 99 50 99Q76 99 83 68H86V100H84L78 93Q65 102 49 102C21 102 0 79 0 50S22 -2 49 -2Q65 -2 78 7Z'],
  D: [100, 'M0 0H45C82 0 100 20 100 50S82 100 45 100H0V97H15V3H0ZM32 3V97H44Q80 97 80 50Q80 3 44 3Z'],
  E: [84, E],
  F: [78, 'M0 0H76L78 30H75Q73 3 49 3H32V49H41Q58 49 58 29H61V72H58Q58 52 41 52H32V97H49V100H0V97H15V3H0Z'],
  G: [100, 'M84 0H86V31H83Q76 1 50 1Q19 1 19 50Q19 99 51 99Q71 99 71 81V63H55V60H100V63H88V90Q71 102 50 102C22 102 0 80 0 50S22 -2 50 -2Q66 -2 78 7Z'],
  H: [108, 'M0 0H47V3H32V47H76V3H61V0H108V3H93V97H108V100H61V97H76V50H32V97H47V100H0V97H15V3H0Z'],
  I: [47, 'M0 0H47V3H32V97H47V100H0V97H15V3H0Z'],
  J: [64, 'M15 0H64V3H49V72Q49 102 22 102Q0 102 0 85C0 72 18 72 18 84C18 92 9 92 11 95Q14 99 22 99Q32 99 32 78V3H15Z'],
  K: [102, 'M0 0H47V3H32V52L78 3H63V0H98V3H83L48 40L93 97H102V100H57V97H71L36 53L32 57V97H47V100H0V97H15V3H0Z'],
  L: [83, 'M0 0H48V3H32V97H47Q76 97 80 65H83L80 100H0V97H15V3H0Z'],
  M: [123, 'M0 0H34L65 76L94 0H123V3H108V97H123V100H76V97H91V18L59 102H56L19 11V97H34V100H0V97H15V3H0Z'],
  N: [103, 'M0 0H33L84 73V3H69V0H103V3H88V102H84L19 9V97H34V100H0V97H15V3H0Z'],
  O: [98, O],
  P: [87, 'M0 0H46Q87 0 87 27Q87 55 46 55H32V97H48V100H0V97H15V3H0ZM32 3V52H43Q68 52 68 27Q68 3 44 3Z'],
  Q: [104, O],
  R: [102, 'M0 0H45C77 0 84 14 84 25Q84 45 51 49C98 55 67 107 102 97L102 100C52 115 85 51 41 51H32V97H47V100H0V97H15V3H0ZM32 3V48H41Q66 48 66 25T42 3Z'],
  S: [71, 'M63 0H66V27H63Q57 1 34 1Q11 1 11 17C11 44 71 29 71 70C71 91 56 102 35 102Q20 102 9 94L3 100H0V68H3Q9 99 35 99Q61 99 61 80C61 52 2 63 2 27C2 9 16 -2 34 -2Q48 -2 58 6Z'],
  T: [90, 'M2 0H88L90 32H87Q83 3 61 3H54V97H71V100H19V97H37V3H29Q7 3 3 32H0Z'],
  U: [101, 'M0 0H47V3H32V70Q32 98 55 98Q82 98 82 67V3H67V0H101V3H86V67Q86 102 53 102Q15 102 15 68V3H0Z'],
  V: [102, 'M0 0H44V3H30L58 79L86 3H72V0H102V3H90L53 102H49L11 3H0Z'],
  W: [141, 'M0 0H42V3H29L54 78L69 34L58 3H48V0H91V3H77L102 78L125 3H112V0H141V3H129L98 102H94L71 40L50 102H46L10 3H0Z'],
  X: [101, 'M2 0H48V3H33L56 39L81 3H67V0H98V3H85L58 42L92 97H101V100H57V97H72L46 56L17 97H32V100H0V97H13L44 53L13 3H2Z'],
  Y: [101, 'M0 0H45V3H30L58 53L85 3H70V0H101V3H89L59 58V97H75V100H26V97H42V59L10 3H0Z'],
  Z: [83, 'M6 0H82V3L21 97H48Q77 97 80 66H83L81 100H0V97L61 3H36Q11 3 7 30H4Z'],
  0: [74, 'M37 -2C60 -2 74 23 74 50S60 102 37 102S0 77 0 50S14 -2 37 -2ZM37 1Q18 1 18 50T37 99T56 50T37 1Z'],
  1: [51, 'M0 12Q22 10 32 -2H34V97H51V100H0V97H18V14L0 16Z'],
  2: [66, 'M0 97C6 76 47 58 47 23Q47 1 29 1Q14 1 9 13C16 12 20 16 20 22C20 35 1 35 1 22Q2 -2 32 -2Q65 -2 65 24C65 50 26 63 9 85H49Q62 85 63 72H66L64 100H0Z'],
  3: [66, 'M5 17Q7 -2 33 -2Q61 -2 61 21Q61 39 37 46Q66 50 66 72Q66 102 30 102Q0 102 0 81C0 69 18 69 18 81Q18 89 9 90Q13 99 30 99Q48 99 48 73Q48 48 25 48H19V45H25Q44 45 44 21Q44 1 30 1Q17 1 13 10C26 10 26 27 14 27Q5 27 5 17Z'],
  4: [76, 'M0 68L54 -2H60V66H76V71H60V97H73V100H29V97H44V71H0ZM6 66H44V17Z'],
  5: [65, 'M9 0H62L59 15H11L9 46Q19 37 32 37Q65 37 65 68Q65 102 30 102Q0 102 0 82C0 70 18 70 18 82Q18 90 9 91Q13 99 29 99Q47 99 47 70Q47 41 28 41Q17 41 9 51H5Z'],
  6: [70, 'M69 1Q20 4 18 51Q25 38 40 38Q70 38 70 69C70 89 57 102 36 102Q0 102 0 55Q0 1 69 -2ZM17 66Q17 99 36 99Q53 99 53 69Q53 42 37 42Q21 42 17 66Z'],
  7: [68, 'M3 0H68V4Q35 55 34 100H16Q18 71 59 15H20Q6 15 3 31H0Z'],
  8: [68, 'M20 50Q3 41 3 24Q3 -2 34 -2Q64 -2 64 21Q64 36 48 45Q68 55 68 73Q68 102 33 102Q0 102 0 77Q0 60 20 50ZM44 43Q60 35 60 21Q60 1 35 1Q14 1 14 16Q14 30 44 43ZM24 52Q5 61 5 77Q5 99 33 99Q56 99 56 81Q56 66 24 52Z'],
  9: [70, 'M1 99Q50 96 52 49Q45 62 30 62Q0 62 0 31C0 11 13 -2 34 -2Q70 -2 70 45Q70 99 1 102ZM53 34Q53 1 34 1Q17 1 17 31Q17 58 33 58Q49 58 53 34Z'],
  ' ': [36, ''],
}

// Fit by uniform scale. Short marks gain tracking, diagonal pairs get closer.
const name = direction.name.trim()
const track = Math.max(8, 27 - 2 * name.length)
const tight = /^(AV|VA|AW|WA|AT|TA|AY|YA|LT|LV|LY|TO|OT|VO|OV)$/
let advance = 0
const letters = [...name].map((ch, i) => {
  const [width, path] = glyphs[ch]
  if (i) advance += track - (tight.test(name.slice(i - 1, i + 1)) ? 16 : 0)
  const x = advance
  advance += width
  return { ch, x, path }
})

const size = (plaque: boolean) => Math.min(plaque ? .49 : 1.4, (plaque ? 274 : 780) / advance)
export const rise = (p: number) => (1 - p) * 18

export function Mark({ plaque = false }: { plaque?: boolean }) {
  const factor = size(plaque)
  // Draw the counters explicitly. Offsetting each letter's gold gradient keeps
  // one continuous foil reflection from the first stroke to the last.
  return <g transform={`translate(${-advance * factor / 2} ${(plaque ? 274.5 : 489) - 50 * factor}) scale(${factor})`}>
    {letters.map(({x, ch, path}, i) => {
      if (!path) return null
      const id = 'foil-' + i
      return <g key={i} transform={`translate(${x})`} fill={plaque ? `url(#${id})` : '#fff3db'}>
        {plaque && <linearGradient id={id} href="#leaf" gradientUnits="userSpaceOnUse" x1={-x} x2={advance - x}/>}
        <path d={path} fillRule="evenodd"/>
        {ch === 'Q' && <path d="M27 91Q36 76 55 90C71 100 83 120 102 105L104 108C75 139 48 77 29 93Z"/>}
      </g>
    })}
  </g>
}

// The hero mark consists of paths. Pass its actual layout to the reading checks.
export function MarkBounds({p, x}: {p: number, x: number}) {
  const w = advance * size(false), h = 100 * size(false)
  return <div style={{position:'absolute', inset:0, opacity:p}}>
    <Said text={name} x={x - w / 2} y={489 - h / 2 + rise(p)} w={w} h={h}/>
  </div>
}

const italic = {fontFamily:'Times New Roman, serif', fontStyle:'italic'} as const
const width = (s: string) => wide(s, italic) / 100

// Keep the same line breaks on glass and in the title. Split only long lines.
// Prefer word boundaries. An unbroken oversized name may span two lines as well.
function balance(text: string) {
  if (width(text) <= 14) return [text]
  let best = Infinity, lines = [text]
  for (let i = 1; i < text.length; i++) {
    const a = text.slice(0, i).trim(), b = text.slice(i).trim()
    if (!a || !b) continue
    const longest = Math.max(width(a), width(b))
    const cost = longest + (text[i] === ' ' && longest < 23 ? 0 : 12)
    if (cost < best) {
      best = cost
      lines = [a,b]
    }
  }
  return lines
}

export function Scent({plaque = false}: {plaque?: boolean}) {
  const lines = balance(direction.line.trim())
  const max = lines.length === 1 ? (plaque ? 29 : 86) : (plaque ? 21 : 62)
  const fontSize = Math.min(max, (plaque ? 274 : 790) / Math.max(...lines.map(width)))
  const baseline = lines.length === 1 ? (plaque ? 343 : 676) : (plaque ? 332 : 638)
  return <g data-text={plaque ? undefined : direction.line} data-size={fontSize}
    fill={plaque ? 'url(#leaf)' : '#ffe4c5'}>
    {lines.map((line, i) => <text key={i} {...italic} y={baseline + i * fontSize * 1.1}
      fontSize={fontSize} textAnchor="middle">{line}</text>)}
  </g>
}
