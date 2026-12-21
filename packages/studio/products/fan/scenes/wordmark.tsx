import { wide } from 'mgs'
import { direction } from './direction'
import { ink } from './finish'
import { ramp } from './timing'

const display = { fontFamily: 'Baskerville Old Face,Times New Roman,serif', letterSpacing: '-.043em' }
const caption = { fontFamily: 'Inter,Arial,sans-serif', fontWeight: 500 }
const room = 704

// Measure with the actual fonts. Keep a whole line down to 32px, then choose
// the most balanced pair of lines, preferring a break between words.
function rows(text: string) {
  const needed = (s: string) => wide(s, caption) * .32 + 1.5 * s.length
  if (needed(text) <= room) return [text]
  let best = [text], cost = Infinity
  for (let i = 1; i < text.length; i++) {
    const pair = [text.slice(0, i).trimEnd(), text.slice(i).trimStart()]
    const width = Math.max(...pair.map(needed))
    const penalty = text[i] === ' ' && width <= room ? 0 : room
    if (width + penalty < cost) {
      best = pair
      cost = width + penalty
    }
  }
  return best
}

export function Wordmark({ t }: { t: number }) {
  const { name, line } = direction
  const p = ramp(t, 8.74, 9.59), q = ramp(t, 9.14, 9.98)
  const size = Math.min(309, room * 100 / wide(name, display))
  const lines = rows(line)
  const widths = lines.map(s => wide(s, caption) / 100)
  const sub = Math.min(37, ...lines.map((s, i) => (room - 1.5 * s.length) / widths[i]))
  const track = Math.min(10 + 10 * (1 - q), ...lines.map((s, i) => (room - widths[i] * sub) / s.length))
  const gap = Math.max(0, 32 - size * .13)
  const top = 493 - (size + gap + lines.length * sub * 1.4) / 2
  return <div style={{ position: 'absolute', textAlign: 'center', left: 120, width: 780, top,
    lineHeight: 1, color: ink, whiteSpace: 'pre' }}>
    <div style={{ ...display, fontSize: size, paddingRight: size * .06, opacity: p,
      transform: 'translateY(' + ((1 - p) * 39) + 'px)' }}>{name}</div>
    <div style={{ ...caption, fontSize: sub, letterSpacing: track, lineHeight: 1.4, marginTop: gap,
      paddingLeft: track, opacity: q, transform: 'translateY(' + ((1 - q) * 16) + 'px)' }}>{lines.join('\n')}</div>
  </div>
}
