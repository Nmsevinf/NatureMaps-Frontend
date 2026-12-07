import { Leaf } from 'lucide-react'
import type { RouteStopView } from '../../types/educationRoute'
import { cn } from '../../utils/cn'

const WIDTH = 393
const STEP = 118
const TOP = 70
const X = [150, 290, 120, 220, 290, 110]

/** Camino de la ruta al estilo del diseño del alumno: paradas numeradas sobre un sendero sinuoso. */
export function RoutePath({ stops, onSelect }: { stops: RouteStopView[]; onSelect: (position: number) => void }) {
  const points = stops.map((stop, index) => ({ stop, x: X[index % X.length] as number, y: TOP + index * STEP }))
  const height = TOP + Math.max(stops.length, 1) * STEP
  const d = points.reduce((path, point, index) => {
    if (index === 0) return `M${point.x} ${point.y - TOP}`.concat(` L${point.x} ${point.y}`)
    const prev = points[index - 1]!
    const mid = (prev.y + point.y) / 2
    return `${path} C${prev.x} ${mid} ${point.x} ${mid} ${point.x} ${point.y}`
  }, '')
  const next = stops.find((stop) => stop.mission && !stop.discovered)

  return (
    <div className="relative" style={{ height }}>
      <svg viewBox={`0 0 ${WIDTH} ${height}`} className="absolute inset-0 size-full" aria-hidden="true">
        <path d={d} fill="none" stroke="rgb(203 239 217 / 0.85)" strokeWidth="5" strokeLinecap="round" />
      </svg>
      <ol className="absolute inset-0 m-0 list-none p-0">
        {points.map(({ stop, x, y }) => {
          const current = next?.position === stop.position
          return (
            <li key={stop.position} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${(x / WIDTH) * 100}%`, top: y }}>
              {current && (
                <span aria-hidden="true" className="absolute bottom-full left-1/2 mb-0.5 grid size-14 -translate-x-1/2 place-items-center rounded-full rounded-bl-none bg-edu-lilac text-edu-lilac-ink shadow-edu [transform:translateX(-50%)_rotate(-45deg)]">
                  <Leaf size={24} className="rotate-45" />
                </span>
              )}
              <button
                type="button"
                onClick={() => onSelect(stop.position)}
                aria-label={`Parada ${stop.position}${stop.discovered ? ', descubierta' : stop.mission ? ', misión' : ''}`}
                className={cn(
                  'grid size-16 place-items-center rounded-full border-4 border-white/50 text-[22px] font-bold shadow-[0_6px_14px_rgb(0_0_0/0.22)] transition active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white',
                  stop.discovered ? 'bg-edu-mint text-edu-green' : 'bg-white text-edu-deep',
                  current && 'ring-4 ring-edu-lilac',
                )}
              >
                {stop.position}
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
