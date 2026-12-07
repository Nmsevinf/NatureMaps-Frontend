import { Footprints, Leaf, Map as MapIcon } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { fetchStudentRoute } from '../../services/education'
import { EduButton, EduCard, EduScreen, Loading, Notice } from './ui'
import { useLoad } from './useLoad'

const KM = (meters: number) => `${(meters / 1000).toFixed(1).replace('.', ',')} km`

/** Presentación de la ruta de la clase: qué van a descubrir por el camino. */
export function StudentRoute() {
  const navigate = useNavigate()
  const route = useLoad(fetchStudentRoute, 'alumno-ruta')
  const chip = 'VISTA ALUMNO'
  if (route.loading) return <EduScreen title="Tu ruta" chip={chip} back="/alumno/listo"><Loading /></EduScreen>
  if (route.error || !route.data) {
    return (
      <EduScreen title="Tu ruta" chip={chip} back="/alumno/listo">
        <Notice tone="error">{route.error ?? 'No se pudo cargar tu ruta.'}</Notice>
        <EduButton variant="outline" onClick={route.reload}>Reintentar</EduButton>
      </EduScreen>
    )
  }
  const data = route.data
  if (!data.hasRoute) {
    return <EduScreen title="Tu ruta" chip={chip} back="/alumno/listo"><Notice>Tu profesor todavía no ha elegido una ruta para tu clase.</Notice></EduScreen>
  }
  return (
    <EduScreen
      title={`¡Bienvenido a ${data.className}!`}
      subtitle="Hoy vas a descubrir plantas por el camino."
      chip={chip}
      back="/alumno/listo"
      footer={<EduButton block onClick={() => navigate('/alumno/ruta/mapa')}><MapIcon size={20} aria-hidden="true" />Empezar la ruta</EduButton>}
    >
      <EduCard className="flex flex-col gap-2 p-4">
        <h2 className="font-display text-[22px] leading-tight font-light">{data.routeName}</h2>
        {data.description && <p className="text-small text-edu-muted">{data.description}</p>}
        <p className="flex items-center gap-4 text-small font-semibold text-edu-deep">
          {data.distanceMeters !== null && <span className="flex items-center gap-1.5"><Footprints size={16} aria-hidden="true" />{KM(data.distanceMeters)}</span>}
          <span className="flex items-center gap-1.5"><Leaf size={16} aria-hidden="true" />{data.progress.total} plantas por descubrir</span>
        </p>
      </EduCard>
      <Notice>
        Cada parada te da una pista sobre cómo es la planta. Búscala, hazle una foto y confirma lo que ves. Algunas de estas plantas saldrán luego en el test.
      </Notice>
    </EduScreen>
  )
}
