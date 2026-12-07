import { useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CameraScreen } from '../../components/Camera'
import { addStudentPlant, validateStop } from '../../services/education'
import { identifyPlant } from '../../services/identify'
import type { PlantIdentification } from '../../types/identify'
import { playRewardSound } from '../Adventure/music'
import { DemoSwitch } from './DemoSwitch'
import { DEMO_PLANTS, demoOutcome, readDemo } from './demoMode'
import type { RouteResultState } from './routeResult'

type Status = 'idle' | 'identifying' | 'completed' | 'error'

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, data] = dataUrl.split(',')
  const mime = /data:([^;]+)/.exec(header ?? '')?.[1] ?? 'image/jpeg'
  const bytes = atob(data ?? '')
  const array = new Uint8Array(bytes.length)
  for (let i = 0; i < bytes.length; i++) array[i] = bytes.charCodeAt(i)
  return new Blob([array], { type: mime })
}

function currentPosition(): Promise<{ latitude: number; longitude: number } | null> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) return Promise.resolve(null)
  return new Promise((resolve) => navigator.geolocation.getCurrentPosition(
    (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
    () => resolve(null),
    { timeout: 8000, maximumAge: 30_000 },
  ))
}

/** Fotos «de otra planta» hechas en modo demo en esta sesión: la segunda sí se identifica. */
let otherPhotos = 0

/**
 * Cámara del recorrido. Reutiliza la `CameraScreen` del resto de la app; solo cambia qué se
 * hace con la foto: validar la parada (con `?parada=N`) o identificar una planta por libre.
 * En modo demo el resultado se simula y no se llama a Pl@ntNet ni al GPS.
 */
export function StudentCamera() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const parsed = Number(params.get('parada'))
  const position = Number.isInteger(parsed) && parsed > 0 ? parsed : null
  const photos = useRef(0)
  const [status, setStatus] = useState<Status>('idle')
  const [results, setResults] = useState<PlantIdentification | null>(null)
  const [error, setError] = useState<string | null>(null)

  const go = (state: RouteResultState) => navigate('/alumno/ruta/resultado', { state })

  async function identified(name: string, scientificName: string, method: 'foto' | 'demo') {
    const added = await addStudentPlant({ scientificName, commonName: name, method })
    if (added.added) playRewardSound()
    go({ kind: 'identificada', name, scientificName, added: added.added, points: added.points })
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
        if (demoOutcome(demo, count) === 'es' && position !== null) {
          const result = await validateStop(position, { method: 'demo', result: 'es' })
          playRewardSound()
          go({ kind: 'parada', stop: result.stop, newPoints: result.newPoints, points: result.points })
          return
        }
        // Otra planta: la primera vez «no es esa»; la segunda, distinta, sí se identifica.
        if (otherPhotos++ % 2 === 0) { go({ kind: 'otra', position, identified: null, scientificName: null }); return }
        const plant = DEMO_PLANTS[Math.floor(otherPhotos / 2) % DEMO_PLANTS.length] ?? DEMO_PLANTS[0]!
        await identified(plant.commonName, plant.scientificName, 'demo')
        return
      }
      const result = await identifyPlant(dataUrlToBlob(dataUrl))
      const best = result.bestMatch ? result.results[0] : undefined
      if (!best) { go({ kind: 'sin-identificar', position }); return }
      const commonName = best.commonNames[0] ?? best.scientificName
      if (position === null) { await identified(commonName, best.scientificName, 'foto'); return }
      const here = await currentPosition()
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
        onClose={() => navigate(position === null ? '/alumno/plantas' : `/alumno/ruta/parada/${position}`)}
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
