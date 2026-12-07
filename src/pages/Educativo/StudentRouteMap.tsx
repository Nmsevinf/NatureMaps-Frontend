import { Camera, Check, Lock, Star } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchStudentRoute } from '../../services/education'
import { cn } from '../../utils/cn'
import { RouteMap } from './RouteMap'
import { EduCard, EduScreen, Loading, Notice, EduButton } from './ui'
import { useLoad } from './useLoad'

/** Mapa de la ruta con sus paradas, el progreso y los puntos del alumno. */
export function StudentRouteMap() {
  const navigate = useNavigate()
  const route = useLoad(fetchStudentRoute, 'alumno-ruta')
  const [selected, setSelected] = useState<number | undefined>()
  const chip = 'VISTA ALUMNO'
  if (route.loading) return <EduScreen title="Mapa de la ruta" chip={chip} back="/alumno/ruta"><Loading /></EduScreen>
  if (route.error || !route.data || !route.data.hasRoute) {
    return (
      <EduScreen title="Mapa de la ruta" chip={chip} back="/alumno/ruta">
        <Notice tone="error">{route.error ?? 'Tu clase no tiene ruta.'}</Notice>
        <EduButton variant="outline" onClick={route.reload}>Reintentar</EduButton>
      </EduScreen>
    )
  }
  const { stops, path, progress, points } = route.data
  const next = stops.find((stop) => stop.mission && !stop.discovered)
  return (
    <EduScreen
      title="Mapa de la ruta"
      subtitle={`${progress.found} de ${progress.total} plantas descubiertas`}
      chip={chip}
      back="/alumno/ruta"
      footer={
        <div className="flex gap-3">
          <EduButton variant="outline" className="flex-1" onClick={() => navigate('/alumno/plantas')}><Star size={18} aria-hidden="true" />{points} pts</EduButton>
          {next && <EduButton className="flex-[2]" onClick={() => navigate(`/alumno/ruta/parada/${next.position}`)}>Ir a la parada {next.position}</EduButton>}
        </div>
      }
    >
      <RouteMap path={path} stops={stops} selected={selected} onSelect={setSelected} />
      <ul className="flex flex-col gap-2.5">
        {stops.map((stop) => (
          <li key={stop.position}>
            <EduCard className={cn('flex items-center gap-3 p-3', selected === stop.position && 'border-edu-green')}>
              <span className={cn('grid size-9 shrink-0 place-items-center rounded-full text-small font-bold', stop.discovered ? 'bg-edu-green text-white' : 'bg-edu-soft text-edu-deep')}>
                {stop.discovered ? <Check size={18} aria-hidden="true" /> : stop.position}
              </span>
              <span className="flex-1 text-body font-semibold">{stop.name}</span>
              {stop.mission && !stop.discovered && (
                <button type="button" onClick={() => navigate(`/alumno/ruta/parada/${stop.position}`)} className="rounded-full bg-edu-soft px-3 py-1.5 text-small font-bold text-edu-green focus-visible:outline-2 focus-visible:outline-edu-green">
                  <Camera size={14} className="mr-1 inline" aria-hidden="true" />Misión
                </button>
              )}
              {!stop.mission && <Lock size={16} className="text-edu-muted" aria-label="Parada de paso: no tiene misión" />}
            </EduCard>
          </li>
        ))}
      </ul>
    </EduScreen>
  )
}
