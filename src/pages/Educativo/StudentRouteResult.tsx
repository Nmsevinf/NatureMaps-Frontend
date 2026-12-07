import { Leaf, MapPinOff, SearchX, Sparkles, X } from 'lucide-react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { addStudentPlant } from '../../services/education'
import { useState } from 'react'
import { playRewardSound } from '../Adventure/music'
import type { RouteResultState } from './routeResult'
import { EduButton, EduCard, EduScreen, Notice } from './ui'

/** Resultado de una foto o de una validación: parada descubierta, «no es esa», planta identificada… */
export function StudentRouteResult() {
  const navigate = useNavigate()
  const state = useLocation().state as RouteResultState | null
  const [added, setAdded] = useState(false)
  if (!state) return <Navigate to="/alumno/ruta/mapa" replace />
  const chip = 'VISTA ALUMNO'
  const mapa = '/alumno/ruta/mapa'

  if (state.kind === 'parada') {
    const { stop } = state
    return (
      <EduScreen title="¡Planta descubierta!" subtitle={stop.commonName ?? stop.name} chip={chip} halo
        footer={<EduButton block onClick={() => navigate(mapa)}>Seguir la ruta</EduButton>}>
        <EduCard className="flex flex-col items-center gap-2 p-5 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-edu-soft text-edu-green"><Sparkles size={32} aria-hidden="true" /></span>
          <p className="font-display text-[26px] leading-tight font-light">{stop.name}</p>
          {stop.scientificName && <p className="text-small text-edu-muted italic">{stop.scientificName}</p>}
          {state.newPoints > 0 && <p className="rounded-full bg-edu-green px-4 py-1.5 font-bold text-white">+{state.newPoints} puntos</p>}
        </EduCard>
        {stop.traits.length > 0 && (
          <EduCard className="flex flex-col gap-2 p-4">
            <h2 className="font-display text-[20px] font-light">Lo que has aprendido</h2>
            <ul className="flex flex-wrap gap-2">{stop.traits.map((trait) => <li key={trait} className="rounded-full bg-edu-soft px-3 py-1.5 text-small font-semibold text-edu-deep">{trait}</li>)}</ul>
            {stop.fact && <p className="text-body">{stop.fact}</p>}
          </EduCard>
        )}
      </EduScreen>
    )
  }
  if (state.kind === 'identificada') {
    return (
      <EduScreen title="¡Planta identificada!" subtitle={state.name} chip={chip} halo
        footer={<div className="flex gap-3"><EduButton variant="outline" className="flex-1" onClick={() => navigate('/alumno/plantas')}>Mis plantas</EduButton><EduButton className="flex-1" onClick={() => navigate(-2)}>Seguir</EduButton></div>}>
        <EduCard className="flex flex-col items-center gap-2 p-5 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-edu-soft text-edu-green"><Leaf size={32} aria-hidden="true" /></span>
          <p className="font-display text-[26px] leading-tight font-light">{state.name}</p>
          <p className="text-small text-edu-muted italic">{state.scientificName}</p>
          {state.added ? <p className="rounded-full bg-edu-green px-4 py-1.5 font-bold text-white">Añadida a tus plantas · +10 puntos</p> : <Notice>Esta planta ya estaba en tu lista.</Notice>}
        </EduCard>
      </EduScreen>
    )
  }
  if (state.kind === 'otra') {
    const retry = state.position === null ? '/alumno/camara' : `/alumno/camara?parada=${state.position}`
    return (
      <EduScreen title="No es esa planta" chip={chip} halo
        footer={<EduButton block onClick={() => navigate(retry)}>Probar otra vez</EduButton>}>
        <EduCard className="flex flex-col items-center gap-2 p-5 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-edu-rose text-edu-rose-ink"><X size={32} aria-hidden="true" /></span>
          <p className="text-body">Esta planta no es la de la parada{state.position === null ? '' : ` ${state.position}`}. Vuelve a leer las pistas y busca otra.</p>
          {state.identified && <p className="text-small text-edu-muted">Parece una <b>{state.identified}</b>.</p>}
        </EduCard>
        {state.scientificName && state.identified && !added && (
          <EduButton variant="outline" block onClick={() => { void addStudentPlant({ scientificName: state.scientificName as string, commonName: state.identified as string, method: 'foto' }).then(() => { playRewardSound(); setAdded(true) }) }}>Añadir a mis plantas</EduButton>
        )}
        {added && <Notice>Añadida a tus plantas.</Notice>}
        {state.position !== null && <EduButton variant="dashed" block onClick={() => navigate(`/alumno/ruta/parada/${state.position}`)}>Volver a las pistas</EduButton>}
      </EduScreen>
    )
  }
  if (state.kind === 'lejos') {
    return (
      <EduScreen title="Todavía estás lejos" chip={chip} halo
        footer={<EduButton block onClick={() => navigate(`/alumno/ruta/parada/${state.position}`)}>Volver a la parada</EduButton>}>
        <EduCard className="flex flex-col items-center gap-2 p-5 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-edu-amber text-edu-amber-ink"><MapPinOff size={32} aria-hidden="true" /></span>
          <p className="text-body">La planta parece la correcta, pero tu posición no está en la parada. Acércate o valida por observación.</p>
        </EduCard>
      </EduScreen>
    )
  }
  return (
    <EduScreen title="No he podido identificarla" chip={chip} halo
      footer={<EduButton block onClick={() => navigate(state.position === null ? '/alumno/camara' : `/alumno/camara?parada=${state.position}`)}>Hacer otra foto</EduButton>}>
      <EduCard className="flex flex-col items-center gap-2 p-5 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-edu-amber text-edu-amber-ink"><SearchX size={32} aria-hidden="true" /></span>
        <p className="text-body">Haz la foto más cerca de las hojas o de la flor, con buena luz.</p>
      </EduCard>
    </EduScreen>
  )
}
