import { Camera, Eye, Lightbulb } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { fetchStudentRoute, validateStop } from '../../services/education'
import { cn } from '../../utils/cn'
import { DemoSwitch } from './DemoSwitch'
import type { RouteResultState } from './routeResult'
import { EduButton, EduCard, EduScreen, Loading, Notice, SectionTitle } from './ui'
import { errorMessage, useLoad } from './useLoad'

/** Misión de una parada: pistas por rasgos, foto y, si falla el GPS o la foto, validar por observación. */
export function StudentStop() {
  const { position: raw } = useParams()
  const position = Number(raw)
  const navigate = useNavigate()
  const route = useLoad(fetchStudentRoute, 'alumno-ruta')
  const [shown, setShown] = useState(1)
  const [observing, setObserving] = useState(false)
  const [answer, setAnswer] = useState<number | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const chip = 'VISTA ALUMNO'
  const back = '/alumno/ruta/mapa'

  if (route.loading) return <EduScreen title={`Parada ${raw}`} chip={chip} back={back}><Loading /></EduScreen>
  const stop = route.data?.stops[position - 1]
  if (route.error || !route.data || !stop) {
    return (
      <EduScreen title={`Parada ${raw}`} chip={chip} back={back}>
        <Notice tone="error">{route.error ?? 'No existe esa parada.'}</Notice>
      </EduScreen>
    )
  }
  if (!stop.mission) return <Navigate to={back} replace />
  const revealed = stop.clues.slice(0, shown)

  async function confirm() {
    if (answer === null || busy) return
    setBusy(true)
    setMessage(null)
    try {
      const result = await validateStop(position, { method: 'observacion', answer })
      if (result.validated) {
        const state: RouteResultState = { kind: 'parada', stop: result.stop, newPoints: result.newPoints, points: result.points }
        navigate('/alumno/ruta/resultado', { state })
      } else {
        setMessage(result.reason === 'lejos' ? 'Parece que todavía estás lejos de la parada.' : 'Mira otra vez la planta: esa no es la característica que tiene.')
      }
    } catch (error) {
      setMessage(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <EduScreen title={stop.discovered ? stop.name : `Parada ${stop.position}`} subtitle="Encuentra esta planta" chip={chip} back={back} halo>
      {stop.discovered && <Notice>Ya has descubierto esta planta.</Notice>}
      <EduCard className="flex flex-col gap-3 p-4">
        <SectionTitle aside={`${revealed.length}/${stop.clues.length}`}>Pistas</SectionTitle>
        <ol className="flex flex-col gap-2.5">
          {revealed.map((clue, index) => (
            <li key={clue} className="flex gap-2.5 text-body">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-edu-soft text-small font-bold text-edu-deep">{index + 1}</span>
              <span>{clue}</span>
            </li>
          ))}
        </ol>
        {shown < stop.clues.length && (
          <EduButton variant="dashed" onClick={() => setShown(shown + 1)}><Lightbulb size={18} aria-hidden="true" />Otra pista</EduButton>
        )}
      </EduCard>
      {!stop.discovered && (
        <>
          <EduButton block onClick={() => navigate(`/alumno/camara?parada=${stop.position}`)}><Camera size={20} aria-hidden="true" />Hacer la foto</EduButton>
          <DemoSwitch />
          {!observing ? (
            <EduButton variant="outline" block onClick={() => setObserving(true)}><Eye size={20} aria-hidden="true" />Validar por observación</EduButton>
          ) : stop.observation && (
            <EduCard className="flex flex-col gap-2.5 p-4">
              <SectionTitle>{stop.observation.question}</SectionTitle>
              <div role="radiogroup" aria-label={stop.observation.question} className="flex flex-col gap-2">
                {stop.observation.options.map((option, index) => (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={answer === index}
                    onClick={() => setAnswer(index)}
                    className={cn('rounded-2xl border-[1.5px] px-3.5 py-3 text-left text-body focus-visible:outline-2 focus-visible:outline-edu-green', answer === index ? 'border-edu-green bg-edu-soft font-bold' : 'border-edu-line bg-surface')}
                  >
                    {option}
                  </button>
                ))}
              </div>
              {message && <Notice tone="warn">{message}</Notice>}
              <EduButton block disabled={answer === null || busy} onClick={() => void confirm()}>Confirmar lo que veo</EduButton>
            </EduCard>
          )}
        </>
      )}
    </EduScreen>
  )
}
