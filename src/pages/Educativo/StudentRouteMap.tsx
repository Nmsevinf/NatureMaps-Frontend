import { useNavigate } from 'react-router-dom'
import { fetchStudentRoute } from '../../services/education'
import { EduButton, EduHalo, EduScreen, Loading, Notice, StudentNav } from './ui'
import { RoutePath } from './RoutePath'
import { useLoad } from './useLoad'
import { furthestReached, nextTarget, readVisited, walkKey } from './walk'

/** Camino de la ruta: paradas numeradas sobre un sendero, con la siguiente misión marcada. */
export function StudentRouteMap() {
  const navigate = useNavigate()
  const route = useLoad(fetchStudentRoute, 'alumno-ruta')
  const chip = 'VISTA ALUMNO'
  if (route.loading) return <EduScreen title="Mapa de la ruta" chip={chip} back="/alumno/ruta" nav><Loading /></EduScreen>
  if (route.error || !route.data || !route.data.hasRoute) {
    return (
      <EduScreen title="Mapa de la ruta" chip={chip} back="/alumno/ruta" nav>
        <Notice tone="error">{route.error ?? 'Tu clase no tiene ruta.'}</Notice>
        <EduButton variant="outline" onClick={route.reload}>Reintentar</EduButton>
      </EduScreen>
    )
  }
  const { stops, progress, routeName, className } = route.data
  const visited = readVisited(walkKey(route.data))
  const target = nextTarget(stops, visited)
  const furthest = furthestReached(stops, visited)
  const done = target === null
  // Hacia la parada que toca se camina; las plantas que ya quedaron atrás se abren para ver sus pistas.
  const open = (position: number) => {
    if (position === target?.position) navigate('/alumno/ruta/caminar')
    else if (stops[position - 1]?.mission) navigate(`/alumno/ruta/parada/${position}`)
  }

  return (
    <div className="flex min-h-full flex-col bg-surface text-edu-ink">
      <header className="px-4 pt-[calc(28px+var(--app-top-inset))] pb-5">
        <div className="flex items-center justify-between">
          <button type="button" aria-label="Volver" onClick={() => navigate('/alumno/ruta')} className="grid size-10 place-items-center rounded-full bg-surface text-edu-green shadow-[0_2px_6px_rgb(31_122_77/0.25)] focus-visible:outline-2 focus-visible:outline-edu-green">←</button>
          <span className="rounded-full border-[1.5px] border-edu-green px-3 py-1.5 text-[12px] font-bold text-edu-green">{className}</span>
        </div>
        <h1 className="mt-3.5 font-display text-[34px] leading-[1.05] font-light text-balance">{routeName}</h1>
        <p className="mt-1 text-small">{stops.length} paradas · {progress.found}/{progress.total} descubiertas</p>
      </header>
      <section aria-label="Camino de la ruta" className="edu-path-bg edu-halo relative flex-1 overflow-hidden pb-40">
        <EduHalo />
        <div className="relative">
          <RoutePath stops={stops} target={target?.position ?? null} furthest={furthest} onSelect={open} />
          {done && (
            <p role="status" className="mx-6 -mt-4 rounded-full bg-edu-lilac px-5 py-3 text-center font-bold text-edu-lilac-ink shadow-edu">
              ¡Enhorabuena!<span className="block text-small font-semibold">¡Has llegado hasta el final de la ruta!</span>
            </p>
          )}
        </div>
      </section>
      <div className="sticky bottom-0 -mt-36 px-4 pb-[calc(12px+env(safe-area-inset-bottom,0px))]"><StudentNav glass /></div>
    </div>
  )
}
