import { Camera, Leaf } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { fetchStudentPlants } from '../../services/education'
import { EduButton, EduCard, EduScreen, Loading, Notice } from './ui'
import { useLoad } from './useLoad'

const METHOD = { foto: 'Con foto', observacion: 'Por observación', demo: 'Demo' } as const

/** Lista de plantas identificadas por el alumno (de la ruta o por libre) y sus puntos. */
export function StudentPlants() {
  const navigate = useNavigate()
  const list = useLoad(fetchStudentPlants, 'alumno-plantas')
  const chip = 'VISTA ALUMNO'
  if (list.loading) return <EduScreen title="Mis plantas" chip={chip} back="/alumno/ruta" nav><Loading /></EduScreen>
  if (list.error || !list.data) {
    return (
      <EduScreen title="Mis plantas" chip={chip} back="/alumno/ruta" nav>
        <Notice tone="error">{list.error ?? 'No se pudo cargar tu lista.'}</Notice>
        <EduButton variant="outline" onClick={list.reload}>Reintentar</EduButton>
      </EduScreen>
    )
  }
  const { plants, points } = list.data
  return (
    <EduScreen title="Mis plantas" subtitle={`${plants.length} identificadas · ${points} puntos`} chip={chip} back="/alumno/ruta" halo nav
      footer={<EduButton block onClick={() => navigate('/alumno/camara')}><Camera size={20} aria-hidden="true" />Identificar una planta</EduButton>}>
      {plants.length === 0 && <Notice>Todavía no has identificado ninguna planta. ¡Haz tu primera foto!</Notice>}
      <ul className="flex flex-col gap-2.5">
        {plants.map((plant) => (
          <li key={plant.scientificName}>
            <EduCard className="flex items-center gap-3 p-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-edu-soft text-edu-green"><Leaf size={20} aria-hidden="true" /></span>
              <span className="flex-1">
                <span className="block text-body font-semibold">{plant.commonName ?? plant.scientificName}</span>
                <span className="block text-caption text-edu-muted italic">{plant.scientificName}</span>
              </span>
              <span className="text-caption font-semibold text-edu-deep">{plant.stopPosition === null ? 'Libre' : `Parada ${plant.stopPosition}`} · {METHOD[plant.method]}</span>
            </EduCard>
          </li>
        ))}
      </ul>
    </EduScreen>
  )
}
