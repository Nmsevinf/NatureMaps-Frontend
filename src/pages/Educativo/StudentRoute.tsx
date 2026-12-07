import { ClipboardCheck, Footprints, Leaf, LogOut, Map as MapIcon, Star } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../../context/useApp'
import { useAuth } from '../../context/useAuth'
import { fetchStudentRoute, fetchStudentTest } from '../../services/education'
import { formatNumber } from './constants'
import { EduButton, EduCard, EduScreen, Loading, Notice } from './ui'
import { useLoad } from './useLoad'

const KM = (meters: number) => `${(meters / 1000).toFixed(1).replace('.', ',')} km`

/** Inicio del alumno: bienvenida a la clase, presentación de la ruta, sus plantas y su test final. */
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

  if (route.loading) return <EduScreen title="Tu ruta" chip={chip}><Loading /></EduScreen>
  if (route.error || !route.data) {
    return (
      <EduScreen title="Tu ruta" chip={chip}>
        <Notice tone="error">{route.error ?? 'No se pudo cargar tu ruta.'}</Notice>
        <EduButton variant="outline" onClick={route.reload}>Reintentar</EduButton>
        {logoutButton}
      </EduScreen>
    )
  }
  const data = route.data
  const finished = test.data?.result ?? null
  return (
    <EduScreen
      title={`¡Hola, ${name}!`}
      subtitle={`Bienvenido a ${data.className}`}
      chip={chip}
      footer={data.hasRoute ? <EduButton block onClick={() => navigate('/alumno/ruta/mapa')}><MapIcon size={20} aria-hidden="true" />{data.progress.found > 0 ? 'Seguir la ruta' : 'Empezar la ruta'}</EduButton> : undefined}
    >
      {data.hasRoute ? (
        <>
          <EduCard className="flex flex-col gap-2 p-4">
            <h2 className="font-display text-[22px] leading-tight font-light">{data.routeName}</h2>
            {data.description && <p className="text-small text-edu-muted">{data.description}</p>}
            <p className="flex items-center gap-4 text-small font-semibold text-edu-deep">
              {data.distanceMeters !== null && <span className="flex items-center gap-1.5"><Footprints size={16} aria-hidden="true" />{KM(data.distanceMeters)}</span>}
              <span className="flex items-center gap-1.5"><Leaf size={16} aria-hidden="true" />{data.progress.found} de {data.progress.total} plantas</span>
            </p>
          </EduCard>
          <Notice>Cada parada te da una pista sobre cómo es la planta. Búscala, hazle una foto y confirma lo que ves. Algunas de estas plantas saldrán luego en el test.</Notice>
        </>
      ) : (
        <Notice>Tu profesor todavía no ha elegido una ruta para tu clase.</Notice>
      )}
      <EduButton variant="outline" block onClick={() => navigate('/alumno/plantas')}><Star size={20} aria-hidden="true" />Mis plantas · {data.points} puntos</EduButton>
      <EduCard className="flex flex-col gap-2 p-4">
        <h2 className="flex items-center gap-2 font-display text-[20px] font-light"><ClipboardCheck size={20} aria-hidden="true" />Test final</h2>
        {test.loading && <p className="text-small text-edu-muted">Cargando tu test…</p>}
        {finished && (
          <>
            <p className="text-body">Ya has hecho el test. Tu nota: <b>{formatNumber(finished.grade)}</b></p>
            <EduButton variant="outline" onClick={() => navigate('/alumno/resultado')}>Ver mi resultado</EduButton>
          </>
        )}
        {test.data && !finished && !test.data.published && <p className="text-small text-edu-muted">Tu profesor todavía no ha publicado el test final.</p>}
        {test.data && !finished && test.data.published && (
          <>
            <p className="text-small text-edu-muted">{test.data.questions.length} {test.data.questions.length === 1 ? 'pregunta' : 'preguntas'} sobre la ruta.</p>
            <EduButton onClick={() => navigate('/alumno/test')}>Empezar el test</EduButton>
          </>
        )}
        {test.error && <p className="text-small text-edu-rose-ink">{test.error}</p>}
      </EduCard>
      {logoutButton}
    </EduScreen>
  )
}
