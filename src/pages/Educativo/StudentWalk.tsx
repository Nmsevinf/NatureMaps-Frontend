import { ArrowLeft, Footprints, Leaf } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { fetchStudentRoute } from '../../services/education'
import type { RouteStopView, StudentRoute } from '../../types/educationRoute'
import { directionBetween } from '../Adventure/nudges'
import type { Direction } from '../Adventure/nudges'
import { distanceMeters } from '../Adventure/RouteOverlay'
import { playStepSound } from '../Adventure/music'
import { FIELD_OF_VIEW, angleDelta, bearingBetween, offsetForDelta, useHeading } from '../Adventure/useHeading'
import { useSteps } from '../Adventure/useSteps'
import { moveAlong } from '../Adventure/virtualRoute'
import { DemoSwitch } from './DemoSwitch'
import { StopIcon } from './RoutePath'
import { readDemo } from './demoMode'
import type { DemoChoice } from './demoMode'
import { EduButton, EduCard, Loading, Notice } from './ui'
import { useLoad } from './useLoad'
import { markVisited, nextTarget, readVisited, setArrived, walkKey } from './walk'

type Position = { latitude: number; longitude: number }

/** Modo demo: se empieza a 10 m de la parada, cada paso avanza 2,5 m y se llega a 4 m (unos 3 pasos). */
const DEMO_START_METERS = 10
const DEMO_STRIDE_METERS = 2.5
const DEMO_ZONE_METERS = 4

const DIRECTION_NAMES: Record<Direction, string> = {
  n: 'el norte', ne: 'el noreste', e: 'el este', se: 'el sureste', s: 'el sur', so: 'el suroeste', o: 'el oeste', no: 'el noroeste',
}

/** Marca en el suelo: chevrones que se encienden de cerca a lejos y se curvan hacia la parada (`offsetX`, en px). */
const GROUND_CHEVRONS = 5
function GroundPath({ offsetX }: { offsetX: number }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[55%]">
      {Array.from({ length: GROUND_CHEVRONS }, (_, i) => {
        const width = 30 + i * 12
        const y = 14 * i + (9 * i * (i - 1)) / 2
        const shift = offsetX * (1 - i / (GROUND_CHEVRONS - 1))
        return (
          <svg
            key={i}
            viewBox="0 0 24 12"
            width={width}
            height={width / 2}
            className="edu-walk-guide absolute -translate-x-1/2 text-edu-mint drop-shadow-[0_0_8px_rgb(207_255_158/0.8)]"
            style={{ top: y, left: `calc(50% + ${shift}px)`, animationDelay: `${(GROUND_CHEVRONS - 1 - i) * 0.18}s` }}
          >
            <path d="M2 10 L12 2 L22 10" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )
      })}
    </div>
  )
}

/** Posición real (GPS) vigilada mientras la pantalla está abierta; `denied` si no hay permiso o sensor. */
function usePosition(enabled: boolean): { position: Position | null; denied: boolean } {
  const supported = typeof navigator !== 'undefined' && Boolean(navigator.geolocation)
  const [position, setPosition] = useState<Position | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!enabled || !supported) return
    const id = navigator.geolocation.watchPosition(
      (pos) => { setFailed(false); setPosition({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }) },
      () => setFailed(true),
      { enableHighAccuracy: true, maximumAge: 5_000, timeout: 15_000 },
    )
    return () => navigator.geolocation.clearWatch(id)
  }, [enabled, supported])
  return { position, denied: enabled && (!supported || (failed && position === null)) }
}

/** Cámara trasera como fondo; sin cámara (un ordenador) queda un degradado verde. */
function useCamera() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [live, setLive] = useState(false)
  useEffect(() => {
    let cancelled = false
    let stream: MediaStream | null = null
    if (!navigator.mediaDevices?.getUserMedia) return
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      .then((s) => {
        if (cancelled) { s.getTracks().forEach((track) => track.stop()); return }
        stream = s
        if (videoRef.current) videoRef.current.srcObject = s
        setLive(true)
      })
      .catch(() => {})
    return () => { cancelled = true; stream?.getTracks().forEach((track) => track.stop()) }
  }, [])
  return { videoRef, live }
}

/** Camina hasta la siguiente parada de la ruta (la que viene después de la última alcanzada). */
export function StudentWalk() {
  const route = useLoad(fetchStudentRoute, 'alumno-ruta')
  const [tick, setTick] = useState(0)
  if (route.loading) return <div className="p-4"><Loading /></div>
  if (route.error || !route.data || !route.data.hasRoute) {
    return (
      <div className="flex min-h-full flex-col gap-3 p-4">
        <Notice tone="error">{route.error ?? 'Tu clase no tiene ruta.'}</Notice>
        <EduButton variant="outline" onClick={route.reload}>Reintentar</EduButton>
      </div>
    )
  }
  const key = walkKey(route.data)
  const visited = readVisited(key)
  const target = nextTarget(route.data.stops, visited)
  if (!target) return <Navigate to="/alumno/ruta/mapa" replace />
  return <Walk key={`${target.position}-${tick}`} data={route.data} target={target} onVisited={() => { markVisited(key, target.position); setTick((value) => value + 1) }} />
}

function Walk({ data, target, onVisited }: { data: StudentRoute; target: RouteStopView; onVisited: () => void }) {
  const navigate = useNavigate()
  const camera = useCamera()
  const compass = useHeading()
  const [demo, setDemo] = useState<DemoChoice>(readDemo)
  const virtual = demo !== 'off'
  const gps = usePosition(!virtual)
  const goal: Position = { latitude: target.latitude, longitude: target.longitude }

  // Caminata virtual (modo demo): cada paso, del acelerómetro o del botón, acerca siempre a la parada,
  // mire el móvil hacia donde mire, para que andar un poco baste para llegar.
  const startHeading = useRef(compass.heading ?? 0)
  const [virtualPos, setVirtualPos] = useState<Position>(() => moveAlong(goal, startHeading.current + 180, DEMO_START_METERS))
  const stepForward = useCallback(() => {
    playStepSound()
    setVirtualPos((p) => moveAlong(p, bearingBetween(p, goal), DEMO_STRIDE_METERS))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target.position])

  const position = virtual ? virtualPos : gps.position
  const zone = virtual ? DEMO_ZONE_METERS : data.proximityMeters
  const distance = position ? Math.round(distanceMeters(position, goal)) : null
  const arrived = distance !== null && distance <= zone
  const steps = useSteps(virtual && !arrived, stepForward)
  // La cámara, en modo demo, sabe así en qué parada está el alumno (sin GPS que lo diga).
  useEffect(() => { setArrived(arrived && virtual ? target.position : null) }, [arrived, virtual, target.position])

  const delta = position && compass.heading !== null ? angleDelta(bearingBetween(position, goal), compass.heading) : null
  const inView = delta === null || Math.abs(delta) <= FIELD_OF_VIEW / 2
  const width = typeof window === 'undefined' ? 390 : window.innerWidth
  const offsetX = delta === null ? 0 : offsetForDelta(delta, width)
  const direction = position ? directionBetween({ lat: position.latitude, lon: position.longitude }, { lat: goal.latitude, lon: goal.longitude }) : null
  const near = distance === null ? 0 : 1 - Math.min(distance, DEMO_START_METERS * 3) / (DEMO_START_METERS * 3)
  const isLast = target.position === data.stops.length
  const label = target.mission ? `Parada ${target.position}` : target.name
  const sensors = compass.needsPermission || steps.needsPermission

  return (
    <div className="absolute inset-0 z-[1200] overflow-hidden bg-gradient-to-b from-[#1F4D3A] to-[#0B2B22] text-white">
      <video ref={camera.videoRef} autoPlay playsInline muted aria-hidden="true" className={`absolute inset-0 size-full object-cover ${camera.live ? '' : 'hidden'}`} />
      <button
        type="button"
        onClick={() => navigate('/alumno/ruta')}
        aria-label="Volver"
        className="absolute top-[calc(0.75rem+env(safe-area-inset-top,0px))] left-3 z-10 grid size-11 place-items-center rounded-full bg-black/45 active:scale-95"
      >
        <ArrowLeft size={22} aria-hidden="true" />
      </button>
      <p className="absolute top-[calc(0.9rem+env(safe-area-inset-top,0px))] right-3 z-10 rounded-full bg-black/45 px-3 py-1.5 text-caption font-bold">
        Parada {target.position} de {data.stops.length}
      </p>

      {position && !arrived && inView && <GroundPath offsetX={offsetX} />}
      {position && !arrived && (
        <div
          className="pointer-events-none absolute left-1/2 grid -translate-x-1/2 -translate-y-1/2 place-items-center gap-1 text-center transition-[top,transform] duration-300"
          style={{ top: `${36 + 18 * near}%`, transform: `translate(calc(-50% + ${offsetX}px), -50%)`, opacity: inView ? 1 : 0 }}
        >
          <span aria-hidden="true" className={`grid place-items-center rounded-full border-4 border-white shadow-[0_0_30px_8px_rgb(207_255_158/0.55)] ${target.mission ? 'bg-edu-lilac text-edu-lilac-ink' : 'bg-white text-edu-deep'}`} style={{ width: 64 + 40 * near, height: 64 + 40 * near }}>
            <StopIcon kind={target.kind} size={30 + 14 * near} />
          </span>
          <span className="rounded-full bg-black/55 px-3 py-1 text-small font-bold">{label}</span>
        </div>
      )}
      {position && !arrived && !inView && delta !== null && (
        <p role="status" className="absolute inset-x-0 top-[40%] px-6 text-center font-bold text-pretty">{delta > 0 ? '→ Gira a la derecha' : '← Gira a la izquierda'}</p>
      )}

      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 bg-gradient-to-t from-black/75 via-black/40 to-transparent p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
        {arrived ? (
          <EduCard className="flex flex-col gap-3 p-4 text-edu-ink">
            <h1 className="font-display text-[26px] leading-tight font-light">¡Has llegado a la parada {target.position}!</h1>
            {target.mission ? (
              <>
                <p className="text-body">{target.clues[0] ? `Pista: ${target.clues[0]}` : 'Busca la planta que describe la pista.'}</p>
                <EduButton block onClick={() => navigate(`/alumno/ruta/parada/${target.position}`)}><Leaf size={20} aria-hidden="true" />Buscar la planta</EduButton>
              </>
            ) : (
              <>
                <p className="text-body">{target.kind === 'sponsor' ? 'Comercio colaborador' : 'Parada cultural'}: <b>{target.name}</b>. Echa un vistazo a tu alrededor antes de seguir.</p>
                <EduButton block onClick={onVisited}>{isLast ? 'Terminar la ruta' : 'Seguir caminando'}</EduButton>
              </>
            )}
          </EduCard>
        ) : (
          <>
            <p className="text-center font-bold text-pretty" aria-live="polite">
              {virtual
                ? `Camina hasta la parada ${target.position} · faltan unos ${Math.max(0, Math.ceil(((distance ?? 0) - zone) / DEMO_STRIDE_METERS))} pasos`
                : gps.denied
                  ? 'No puedo ver dónde estás. Activa la ubicación del móvil o prueba el modo demo.'
                  : !position
                    ? 'Buscando tu posición…'
                    : `Camina hasta la parada ${target.position} · a ${distance} m hacia ${DIRECTION_NAMES[direction ?? 'n']}`}
            </p>
            {sensors && (
              <button type="button" onClick={() => { void compass.request(); void steps.request() }} className="self-center rounded-full border-2 border-white/80 px-4 py-1.5 text-caption font-bold active:scale-95">Activar sensores de movimiento</button>
            )}
            {virtual && (
              <button type="button" onClick={stepForward} className="inline-flex items-center justify-center gap-2 self-center rounded-full bg-white px-6 py-3 font-bold text-edu-deep active:scale-95"><Footprints size={20} aria-hidden="true" />Dar un paso</button>
            )}
          </>
        )}
        <EduCard className="p-3 text-edu-ink">
          <DemoSwitch onChange={setDemo} />
        </EduCard>
      </div>
    </div>
  )
}
