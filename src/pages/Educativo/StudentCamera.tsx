import { useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CameraScreen } from '../../components/Camera'
import { addStudentPlant, fetchStudentRoute, validateStop } from '../../services/education'
import { identifyPlant } from '../../services/identify'
import type { PlantIdentification, PlantMatch } from '../../types/identify'
import type { StudentRoute } from '../../types/educationRoute'
import { playRewardSound } from '../Adventure/music'
import { distanceMeters } from '../Adventure/RouteOverlay'
import { DemoSwitch } from './DemoSwitch'
import { DEMO_PLANTS, demoOutcome, readDemo } from './demoMode'
import type { RouteResultState } from './routeResult'
import { readArrived } from './walk'

type Status = 'idle' | 'identifying' | 'completed' | 'error'
type Here = { latitude: number; longitude: number } | null

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, data] = dataUrl.split(',')
  const mime = /data:([^;]+)/.exec(header ?? '')?.[1] ?? 'image/jpeg'
  const bytes = atob(data ?? '')
  const array = new Uint8Array(bytes.length)
  for (let i = 0; i < bytes.length; i++) array[i] = bytes.charCodeAt(i)
  return new Blob([array], { type: mime })
}

function currentPosition(): Promise<Here> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) return Promise.resolve(null)
  return new Promise((resolve) => navigator.geolocation.getCurrentPosition(
    (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
    () => resolve(null),
    { timeout: 8000, maximumAge: 30_000 },
  ))
}

/** Fotos «de otra planta» hechas en modo demo en esta sesión: la segunda sí se identifica. */
let otherPhotos = 0

/** Una especie que no viene de Pl@ntNet (modo demo) con la forma que espera la ficha. */
function matchOf(scientificName: string, commonName: string): PlantMatch {
  return { score: 1, scientificName, author: null, family: null, genus: null, commonNames: [commonName], gbifId: null }
}

/** Parada de planta sin descubrir en la que está el alumno: la de la ruta que tiene a menos de 40 m. */
async function stopHere(demo: boolean, here: Here): Promise<{ position: number | null; route: StudentRoute | null }> {
  let route: StudentRoute | null = null
  try { route = await fetchStudentRoute() } catch { return { position: null, route: null } }
  if (!route.hasRoute) return { position: null, route }
  const pending = route.stops.filter((stop) => stop.mission && !stop.discovered)
  if (demo) {
    const arrived = readArrived()
    return { position: pending.find((stop) => stop.position === arrived)?.position ?? null, route }
  }
  if (!here) return { position: null, route }
  const near = pending
    .map((stop) => ({ stop, meters: distanceMeters(here, stop) }))
    .filter((item) => item.meters <= route.proximityMeters)
    .sort((a, b) => a.meters - b.meters)[0]
  return { position: near?.stop.position ?? null, route }
}

/**
 * Cámara del recorrido. Reutiliza la `CameraScreen` del resto de la app; solo cambia qué se
 * hace con la foto. Con `?parada=N` (o si el alumno está junto a una parada de planta) la foto
 * valida esa parada; en cualquier otro sitio solo identifica la planta, la añade a «Mis plantas»
 * y abre su ficha. En modo demo el resultado se simula y no se llama a Pl@ntNet ni al GPS.
 */
export function StudentCamera({ onOpenSpecies }: { onOpenSpecies?: (match: PlantMatch, photo: string | null) => void }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const parsed = Number(params.get('parada'))
  const requested = Number.isInteger(parsed) && parsed > 0 ? parsed : null
  const photos = useRef(0)
  const [status, setStatus] = useState<Status>('idle')
  const [results, setResults] = useState<PlantIdentification | null>(null)
  const [error, setError] = useState<string | null>(null)

  const go = (state: RouteResultState) => navigate('/alumno/ruta/resultado', { state })

  async function identified(match: PlantMatch, method: 'foto' | 'demo') {
    const name = match.commonNames[0] ?? match.scientificName
    const added = await addStudentPlant({ scientificName: match.scientificName, commonName: name, method })
    if (added.added) playRewardSound()
    onOpenSpecies?.(match, null)
    go({ kind: 'identificada', name, scientificName: match.scientificName, added: added.added, points: added.points })
  }

  async function handle(dataUrl: string) {
    setStatus('identifying')
    setResults(null)
    setError(null)
    const demo = readDemo()
    const count = photos.current++
    try {
      if (demo !== 'off') {
        await new Promise((resolve) => setTimeout(resolve, 700))
        const position = requested ?? (await stopHere(true, null)).position
        if (position !== null && demoOutcome(demo, count) === 'es') {
          const result = await validateStop(position, { method: 'demo', result: 'es' })
          playRewardSound()
          go({ kind: 'parada', stop: result.stop, newPoints: result.newPoints, points: result.points })
          return
        }
        // Junto a una parada, la primera foto de otra planta es «no es esa»; la segunda, distinta, sí se identifica.
        if (position !== null && otherPhotos++ % 2 === 0) { go({ kind: 'otra', position, identified: null, scientificName: null }); return }
        const plant = DEMO_PLANTS[(otherPhotos + count) % DEMO_PLANTS.length] ?? DEMO_PLANTS[0]!
        await identified(matchOf(plant.scientificName, plant.commonName), 'demo')
        return
      }
      const result = await identifyPlant(dataUrlToBlob(dataUrl))
      const best = result.bestMatch ? result.results[0] : undefined
      if (!best) { go({ kind: 'sin-identificar', position: requested }); return }
      const commonName = best.commonNames[0] ?? best.scientificName
      const here = await currentPosition()
      const position = requested ?? (await stopHere(false, here)).position
      if (position === null) { await identified(best, 'foto'); return }
      const check = await validateStop(position, { method: 'foto', scientificName: best.scientificName, ...here })
      if (check.validated) {
        playRewardSound()
        go({ kind: 'parada', stop: check.stop, newPoints: check.newPoints, points: check.points })
      } else if (check.reason === 'lejos') {
        go({ kind: 'lejos', position })
      } else {
        go({ kind: 'otra', position, identified: commonName, scientificName: best.scientificName })
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No se ha podido identificar la planta.')
      setStatus('error')
    }
  }

  return (
    <div className="relative h-full">
      <CameraScreen
        onClose={() => navigate(requested === null ? '/alumno/plantas' : `/alumno/ruta/parada/${requested}`)}
        onPhotoCaptured={() => { setStatus('idle'); setResults(null); setError(null) }}
        onIdentifyPhoto={(dataUrl) => void handle(dataUrl)}
        identificationStatus={status}
        identificationResults={results}
        identificationError={error}
      />
      <div className="absolute inset-x-3 top-[calc(64px+var(--app-top-inset))] z-20 rounded-2xl bg-surface/90 p-2 shadow-edu">
        <DemoSwitch />
      </div>
    </div>
  )
}
