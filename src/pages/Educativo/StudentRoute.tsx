import { Camera, Check, Footprints, Leaf, LogOut, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../../context/useApp'
import { useAuth } from '../../context/useAuth'
import { fetchStudentRoute, fetchStudentTest, resetStudentRoute } from '../../services/education'
import { formatNumber } from './constants'
import { EduButton, EduCard, EduScreen, Loading, Notice } from './ui'
import { StopIcon } from './RoutePath'
import { useLoad } from './useLoad'
import { furthestReached, nextTarget, readVisited, resetWalk, walkKey } from './walk'

const KM = (meters: number) => `${(meters / 1000).toFixed(1).replace('.', ',')} km`

function today(): string {
  const text = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric' }).format(new Date())
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** Inicio del alumno: saludo, presentación de la ruta con su siguiente misión y «Demuestra lo que has aprendido». */
export function StudentRoute() {
  const navigate = useNavigate()
  const { setMode } = useApp()
  const { user, signOut } = useAuth()
  const route = useLoad(fetchStudentRoute, 'alumno-ruta')
  const test = useLoad(fetchStudentTest, 'alumno-test')
  const [resetting, setResetting] = useState(false)
  const [resetError, setResetError] = useState<string | null>(null)
  const chip = 'VISTA ALUMNO'
  const name = user?.role === 'alumno' ? user.firstName : ''

  const logout = async () => {
    setMode(null)
    await signOut()
    navigate('/', { replace: true })
  }
  const restart = async () => {
    if (!route.data) return
    setResetting(true)
    setResetError(null)
    try {
      const fresh = await resetStudentRoute()
      resetWalk(walkKey(route.data))
      route.setData(fresh)
    } catch {
      setResetError('No se pudo reiniciar la ruta. Inténtalo de nuevo.')
    } finally {
      setResetting(false)
    }
  }
  const logoutButton = <EduButton variant="outline" block onClick={() => void logout()}><LogOut size={20} aria-hidden="true" />Cerrar sesión</EduButton>

  if (route.loading) return <EduScreen title="Tu ruta" chip={chip} halo nav><Loading /></EduScreen>
  if (route.error || !route.data) {
    return (
      <EduScreen title="Tu ruta" chip={chip} halo nav>
        <Notice tone="error">{route.error ?? 'No se pudo cargar tu ruta.'}</Notice>
        <EduButton variant="outline" onClick={route.reload}>Reintentar</EduButton>
        {logoutButton}
      </EduScreen>
    )
  }
  const data = route.data
  const visited = readVisited(walkKey(data))
  const next = nextTarget(data.stops, visited)
  const started = furthestReached(data.stops, visited) > 0
  const finished = test.data?.result ?? null
  const steps = [
    { text: 'Camina siguiendo la flecha de la cámara hasta la parada.', done: false },
    { text: 'Busca la planta que describe la pista.', done: false },
    { text: 'Haz una foto y confirma lo que ves.', done: false },
  ]

  return (
    <EduScreen
      title={`¡Hola, ${name}! Es hora de descubrir las plantas de tu ruta`}
      subtitle={`${today()} · ${data.className}`}
      chip={chip}
      halo
      nav
    >
      {data.hasRoute ? (
        <>
          <div className="flex flex-col gap-0.5">
            <h2 className="font-display text-[24px] leading-tight font-light">Ruta: {data.routeName}</h2>
            <p className="flex items-center gap-4 text-small text-edu-muted">
              <span>{data.stops.length} paradas</span>
              {data.distanceMeters !== null && <span className="flex items-center gap-1"><Footprints size={14} aria-hidden="true" />{KM(data.distanceMeters)}</span>}
              <span className="flex items-center gap-1"><Leaf size={14} aria-hidden="true" />{data.progress.found} de {data.progress.total} plantas</span>
            </p>
          </div>
          <EduCard className="flex flex-col gap-3 overflow-hidden p-0">
            <div className="edu-hero edu-halo relative grid h-28 place-items-center overflow-hidden" aria-hidden="true">
              <span className="relative text-edu-green"><StopIcon kind={next?.kind ?? 'planta'} size={48} /></span>
            </div>
            <div className="flex flex-col gap-3 px-4 pb-4">
              <h3 className="text-[18px] font-bold">
                {!next ? '¡Has llegado al final de la ruta!'
                  : next.mission ? `Camina hasta la parada ${next.position} y encuentra su planta`
                    : `Camina hasta la parada ${next.position}: ${next.name}`}
              </h3>
              {next?.mission && next.clues[0] && <p className="text-small text-edu-muted">Primera pista: {next.clues[0]}</p>}
              {next && !next.mission && <p className="text-small text-edu-muted">{next.kind === 'sponsor' ? 'Comercio colaborador' : 'Parada cultural'} de tu ruta: no hay que identificar nada, solo llegar.</p>}
              {next?.mission && (
                <ul className="flex flex-col gap-2">
                  {steps.map((step) => (
                    <li key={step.text} className="flex items-start gap-2.5 text-small">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-edu-mint text-edu-green"><Check size={12} aria-hidden="true" /></span>
                      {step.text}
                    </li>
                  ))}
                </ul>
              )}
              <EduButton block onClick={() => navigate(next ? '/alumno/ruta/caminar' : '/alumno/ruta/mapa')}>
                {next ? (started ? '¡Sigue la ruta!' : '¡Empieza la ruta!') : 'Ver mi ruta'}
              </EduButton>
              {next && <EduButton variant="outline" block onClick={() => navigate('/alumno/ruta/mapa')}>Ver el camino</EduButton>}
            </div>
          </EduCard>
        </>
      ) : (
        <Notice>Tu profesor todavía no ha elegido una ruta para tu clase.</Notice>
      )}
      <div className="flex flex-col gap-0.5">
        <h2 className="font-display text-[24px] leading-tight font-light">Demuestra lo que has aprendido</h2>
        <p className="text-small text-edu-muted">Responde unas preguntas sencillas para comprobar si lo has entendido todo.</p>
      </div>
      <EduCard className="flex flex-col gap-3 bg-edu-mint p-4">
        {test.loading && <p className="text-small text-edu-muted">Cargando tu test…</p>}
        {finished && (
          <>
            <h3 className="text-[18px] font-bold">Ya has hecho el test. Tu nota: {formatNumber(finished.grade)}</h3>
            <EduButton className="self-end" onClick={() => navigate('/alumno/resultado')}>Ver mi resultado</EduButton>
          </>
        )}
        {test.data && !finished && !test.data.published && <h3 className="text-[18px] font-bold">Tu profesor todavía no ha publicado el test final.</h3>}
        {test.data && !finished && test.data.published && (
          <>
            <h3 className="text-[18px] font-bold">¿Qué sabes de {data.routeName ?? 'tu ruta'}? {test.data.questions.length} {test.data.questions.length === 1 ? 'pregunta' : 'preguntas'}.</h3>
            <EduButton className="self-end" onClick={() => navigate('/alumno/test')}>Empezar test</EduButton>
          </>
        )}
        {test.error && <p className="text-small text-edu-rose-ink">{test.error}</p>}
      </EduCard>
      <EduButton variant="outline" block onClick={() => navigate('/alumno/camara')}><Camera size={20} aria-hidden="true" />Identificar una planta</EduButton>
      {data.hasRoute && (
        <>
          <EduButton variant="outline" block disabled={resetting} onClick={() => void restart()}><RotateCcw size={20} aria-hidden="true" />Reiniciar la ruta</EduButton>
          {resetError && <Notice tone="error">{resetError}</Notice>}
        </>
      )}
      {logoutButton}
    </EduScreen>
  )
}
