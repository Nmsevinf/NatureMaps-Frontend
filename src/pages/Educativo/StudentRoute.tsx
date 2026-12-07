import { Camera, Check, Footprints, Leaf, LogOut } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../../context/useApp'
import { useAuth } from '../../context/useAuth'
import { fetchStudentRoute, fetchStudentTest } from '../../services/education'
import { formatNumber } from './constants'
import { EduButton, EduCard, EduScreen, Loading, Notice } from './ui'
import { useLoad } from './useLoad'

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
  const chip = 'VISTA ALUMNO'
  const name = user?.role === 'alumno' ? user.firstName : ''

  const logout = async () => {
    setMode(null)
    await signOut()
    navigate('/', { replace: true })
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
  const next = data.stops.find((stop) => stop.mission && !stop.discovered)
  const finished = test.data?.result ?? null
  const steps = [
    { text: 'Sigue el camino marcado hasta la siguiente parada.', done: false },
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
              <Leaf size={48} className="relative text-edu-green" />
            </div>
            <div className="flex flex-col gap-3 px-4 pb-4">
              <h3 className="text-[18px] font-bold">{next ? `Encuentra la planta de la parada ${next.position}` : '¡Has descubierto todas las plantas!'}</h3>
              {next && next.clues[0] && <p className="text-small text-edu-muted">Primera pista: {next.clues[0]}</p>}
              {next && (
                <ul className="flex flex-col gap-2">
                  {steps.map((step) => (
                    <li key={step.text} className="flex items-start gap-2.5 text-small">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-edu-mint text-edu-green"><Check size={12} aria-hidden="true" /></span>
                      {step.text}
                    </li>
                  ))}
                </ul>
              )}
              <EduButton block onClick={() => navigate(next ? `/alumno/ruta/parada/${next.position}` : '/alumno/ruta/mapa')}>
                {next ? (data.progress.found > 0 ? '¡Sigue la ruta!' : '¡Empieza la ruta!') : 'Ver mi ruta'}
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
      {logoutButton}
    </EduScreen>
  )
}
