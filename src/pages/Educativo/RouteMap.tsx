import type { RoutePoint, RouteStopView } from '../../types/educationRoute'

/**
 * Mapa esquemático de la ruta (sin teselas): dibuja el recorrido y las paradas, para que el
 * alumno vea por dónde va sin gastar datos. Las paradas descubiertas salen en verde.
 */
export function RouteMap({ path, stops, selected, onSelect }: {
  path: RoutePoint[]
  stops: RouteStopView[]
  selected?: number
  onSelect?: (position: number) => void
}) {
  const points = [...path, ...stops]
  const lats = points.map((point) => point.latitude)
  const lons = points.map((point) => point.longitude)
  const minLat = Math.min(...lats)
  const maxLat = Math.max(...lats)
  const minLon = Math.min(...lons)
  const maxLon = Math.max(...lons)
  const width = 320
  const height = 220
  const pad = 26
  const spanLon = Math.max(maxLon - minLon, 1e-5)
  const spanLat = Math.max(maxLat - minLat, 1e-5)
  const scale = Math.min((width - pad * 2) / spanLon, (height - pad * 2) / spanLat)
  const offsetX = (width - spanLon * scale) / 2
  const offsetY = (height - spanLat * scale) / 2
  const x = (lon: number) => offsetX + (lon - minLon) * scale
  const y = (lat: number) => height - offsetY - (lat - minLat) * scale
  const line = path.map((point, index) => `${index === 0 ? 'M' : 'L'}${x(point.longitude).toFixed(1)} ${y(point.latitude).toFixed(1)}`).join(' ')

  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Mapa de la ruta con sus paradas" className="w-full rounded-panel border-[1.5px] border-edu-line bg-edu-soft">
      <path d={line} fill="none" stroke="#4CB782" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 8" />
      {stops.map((stop) => {
        const active = stop.position === selected
        const fill = stop.discovered ? '#1F7A4D' : stop.mission ? '#FFFFFF' : '#E4DCFA'
        return (
          <g key={stop.position} transform={`translate(${x(stop.longitude).toFixed(1)} ${y(stop.latitude).toFixed(1)})`}
            onClick={onSelect ? () => onSelect(stop.position) : undefined} className={onSelect ? 'cursor-pointer' : undefined}>
            <circle r={active ? 15 : 12} fill={fill} stroke="#1F7A4D" strokeWidth={active ? 3.5 : 2} />
            <text textAnchor="middle" dy="4" fontSize="12" fontWeight="700" fill={stop.discovered ? '#FFFFFF' : '#165C3A'}>{stop.position}</text>
          </g>
        )
      })}
    </svg>
  )
}
