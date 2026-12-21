import { ease, prog, wide, type Frame } from 'mgs'
import { direction } from './direction'

const face = { fontFamily: 'Instrument Sans', fontWeight: 615, letterSpacing: '-.059em' }
const label = { fontFamily: 'Inter', fontWeight: 460, letterSpacing: '.014em' }

// Balance an overlong caption in two lines. Keep words intact whenever possible.
function wrap(text: string, room: number, min: number) {
  const width = (s: string) => wide(s, label) * min / 100
  if (width(text) <= room) return text
  let best = text, cost = Infinity
  for (let i = 1; i < text.length; i++) {
    const first = text.slice(0, i).trimEnd(), second = text.slice(i).trimStart()
    const needed = Math.max(width(first), width(second))
    const score = needed + (needed > room ? room * 2 : 0) + (text[i] === ' ' ? 0 : room)
    if (score < cost) { best = first + '\n' + second; cost = score }
  }
  return best
}

export function Lockup({ f, t, stacked, color, y }: { f: Frame; t: number; stacked: boolean; color: string; y: number }) {
  const { name, line } = direction
  const room = f.portrait ? 862 : stacked ? f.safe.w * .82 : 734
  const x = stacked ? f.safe.x + f.safe.w / 2 : 504
  const title = Math.min(stacked ? 164 : 220, 100 * room / (wide(name, face) + 6))
  const copy = wrap(line, room, f.minText)
  const lines = copy.split('\n')
  const size = Math.min(f.portrait ? 53 : 42, ...lines.map(s => room * 100 / wide(s, label)))
  const gap = 10 + Math.max(0, 12 - .08 * title)
  const top = y - (title + gap + 1.28 * size * lines.length) / 2
  const word = prog(t, 3.95, .78, ease.push), sub = prog(t, 4.27, .72, ease.push)
  return <div style={{ position: 'absolute', left: x - room / 2, top, width: room, textAlign: 'center',
    whiteSpace: 'pre', lineHeight: 1, color }}>
    <div style={{ ...face, fontSize: title, paddingRight: '.059em', opacity: word,
      transform: 'translateY(' + (1 - word) * 46 + 'px)', clipPath: 'inset(0 -5% ' + (1 - word) * 100 + '%)' }}>{name}</div>
    <div style={{ ...label, fontSize: size, marginTop: gap, lineHeight: 1.28, opacity: sub,
      transform: 'translateY(' + (1 - sub) * 22 + 'px)' }}>{copy}</div>
  </div>
}
