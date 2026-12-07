import { fireEvent, screen, waitFor } from '@testing-library/react'
import { Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as education from '../../services/education'
import { renderWithProviders } from '../../test/renderWithProviders'
import type { StudentUser } from '../../types/auth'
import type { RouteStopView, StudentRoute as RouteData } from '../../types/educationRoute'
import { DEMO_KEY, readDemo } from './demoMode'
import { StudentPlants, StudentRoute, StudentRouteMap, StudentRouteResult, StudentStop, StudentWalk } from '.'
import { markVisited, walkKey } from './walk'

vi.mock('../Adventure/music', () => ({ playStepSound: vi.fn(), playRewardSound: vi.fn() }))

const STUDENT: StudentUser = { kind: 'student', id: 9, name: 'Lucía García', firstName: 'Lucía', lastName: 'García', email: 'lucia@alumnos.es', role: 'alumno', classCode: 'VLC4B', className: '4º Primaria B' }

const STOP: RouteStopView = {
  position: 1, kind: 'planta', name: 'Parada 1', latitude: 39.47, longitude: -0.37, mission: true, discovered: false, method: null,
  clues: ['Árbol de raíces aéreas.', 'Hojas pequeñas y brillantes.', 'Copa muy ancha.'],
  observation: { question: '¿Qué tiene este árbol?', options: ['Raíces que cuelgan', 'Hojas en aguja'] },
  traits: [], fact: null, commonName: null, scientificName: null,
}
const POI: RouteStopView = { ...STOP, position: 2, kind: 'poi', name: 'Torres de Serranos', mission: false, clues: [], observation: null }
const ROUTE: RouteData = {
  hasRoute: true, className: '4º Primaria B', routeName: 'Ruta del Turia', description: 'Un paseo por el río.', distanceMeters: 2400, durationSeconds: 1800,
  start: { latitude: 39.47, longitude: -0.37 }, path: [{ latitude: 39.47, longitude: -0.37 }, { latitude: 39.48, longitude: -0.38 }],
  stops: [STOP, POI], progress: { found: 0, total: 1 }, points: 0, proximityMeters: 40,
}

const screens = (
  <Routes>
    <Route path="/alumno/ruta" element={<StudentRoute />} />
    <Route path="/alumno/ruta/mapa" element={<StudentRouteMap />} />
    <Route path="/alumno/ruta/caminar" element={<StudentWalk />} />
    <Route path="/alumno/ruta/parada/:position" element={<StudentStop />} />
    <Route path="/alumno/ruta/resultado" element={<StudentRouteResult />} />
    <Route path="/alumno/plantas" element={<StudentPlants />} />
    <Route path="/alumno/camara" element={<p>Cámara</p>} />
  </Routes>
)
const at = (route: string | { pathname: string; state?: unknown }) => renderWithProviders(screens, { route, user: STUDENT })

beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())

describe('alumno: recorrido', () => {
  it('presenta la ruta de la clase', async () => {
    vi.spyOn(education, 'fetchStudentRoute').mockResolvedValue(ROUTE)
    vi.spyOn(education, 'fetchStudentTest').mockResolvedValue({ published: false, className: '4º Primaria B', classCode: 'VLC4B', routeName: 'Ruta del Turia', questions: [], result: null })
    at('/alumno/ruta')
    expect(await screen.findByText('Ruta: Ruta del Turia')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /¡hola, lucía!/i })).toBeInTheDocument()
    expect(screen.getByText('Ruta: Ruta del Turia')).toBeInTheDocument()
    expect(screen.getByText('Primera pista: Árbol de raíces aéreas.')).toBeInTheDocument()
    expect(screen.getByText('0 de 1 plantas')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /empieza la ruta/i })).toBeInTheDocument()
  })

  it('avisa si la clase no tiene ruta', async () => {
    vi.spyOn(education, 'fetchStudentRoute').mockResolvedValue({ ...ROUTE, hasRoute: false })
    vi.spyOn(education, 'fetchStudentTest').mockResolvedValue({ published: false, className: '4º Primaria B', classCode: 'VLC4B', routeName: null, questions: [], result: null })
    at('/alumno/ruta')
    expect(await screen.findByText(/todavía no ha elegido una ruta/i)).toBeInTheDocument()
  })

  it('el mapa lista las paradas: la de planta es misión y la otra no', async () => {
    vi.spyOn(education, 'fetchStudentRoute').mockResolvedValue(ROUTE)
    at('/alumno/ruta/mapa')
    expect(await screen.findByRole('region', { name: /camino de la ruta/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Parada 1, misión, siguiente' })).toBeEnabled()
    // El punto cultural lleva su nombre e icono propios y queda bloqueado hasta llegar a él.
    expect(screen.getByRole('button', { name: 'Parada 2, punto cultural: Torres de Serranos' })).toBeDisabled()
    expect(screen.getByText('2 paradas · 0/1 descubiertas')).toBeInTheDocument()
  })

  it('la misión enseña las pistas de una en una', async () => {
    vi.spyOn(education, 'fetchStudentRoute').mockResolvedValue(ROUTE)
    at('/alumno/ruta/parada/1')
    expect(await screen.findByText('Árbol de raíces aéreas.')).toBeInTheDocument()
    expect(screen.queryByText('Hojas pequeñas y brillantes.')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /otra pista/i }))
    expect(screen.getByText('Hojas pequeñas y brillantes.')).toBeInTheDocument()
  })

  it('validar por observación: un rasgo equivocado avisa y el correcto lleva al resultado', async () => {
    vi.spyOn(education, 'fetchStudentRoute').mockResolvedValue(ROUTE)
    const validate = vi.spyOn(education, 'validateStop')
      .mockResolvedValueOnce({ validated: false, reason: 'rasgo_incorrecto', stop: STOP, points: 0, newPoints: 0 })
      .mockResolvedValueOnce({ validated: true, reason: 'ok', stop: { ...STOP, discovered: true, name: 'Ficus', traits: ['Raíces aéreas'], fact: 'Cuelgan de las ramas.' }, points: 10, newPoints: 10 })
    at('/alumno/ruta/parada/1')
    fireEvent.click(await screen.findByRole('button', { name: /validar por observación/i }))
    fireEvent.click(screen.getByRole('radio', { name: 'Hojas en aguja' }))
    fireEvent.click(screen.getByRole('button', { name: /confirmar lo que veo/i }))
    expect(await screen.findByText(/no es la característica/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: 'Raíces que cuelgan' }))
    fireEvent.click(screen.getByRole('button', { name: /confirmar lo que veo/i }))
    expect(await screen.findByText('¡Planta descubierta!')).toBeInTheDocument()
    expect(screen.getByText('+10 puntos')).toBeInTheDocument()
    expect(screen.getByText('Raíces aéreas')).toBeInTheDocument()
    expect(validate).toHaveBeenLastCalledWith(1, { method: 'observacion', answer: 0 })
  })

  it('el selector de demo se guarda en el navegador', async () => {
    vi.spyOn(education, 'fetchStudentRoute').mockResolvedValue(ROUTE)
    at('/alumno/ruta/parada/1')
    fireEvent.click(await screen.findByRole('radio', { name: 'Demo' }))
    expect(localStorage.getItem(DEMO_KEY)).toBe('es')
    expect(screen.getByText(/caminas con pasos virtuales/i)).toBeInTheDocument()
  })

  it('«No es esa planta» deja volver a probar', () => {
    at({ pathname: '/alumno/ruta/resultado', state: { kind: 'otra', position: 1, identified: null, scientificName: null } })
    expect(screen.getByText('No es esa planta')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /probar otra vez/i }))
    expect(screen.getByText('Cámara')).toBeInTheDocument()
  })

  it('mis plantas muestra las identificadas y los puntos', async () => {
    vi.spyOn(education, 'fetchStudentPlants').mockResolvedValue({
      points: 20,
      plants: [
        { scientificName: 'Ficus microcarpa', commonName: 'Laurel de Indias', method: 'foto', stopPosition: 1, foundAt: '2026-12-07T10:00:00Z' },
        { scientificName: 'Jacaranda mimosifolia', commonName: 'Jacaranda', method: 'demo', stopPosition: null, foundAt: '2026-12-07T10:05:00Z' },
      ],
    })
    at('/alumno/plantas')
    expect(await screen.findByText('Laurel de Indias')).toBeInTheDocument()
    expect(screen.getByText('2 identificadas · 20 puntos')).toBeInTheDocument()
    expect(screen.getByText(/Libre · Demo/)).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', { name: /identificar una planta/i })).toBeInTheDocument())
  })
})

describe('alumno: caminar de parada en parada', () => {
  const walkDemo = () => localStorage.setItem(DEMO_KEY, 'es')
  const walkTo = async (steps: number) => {
    const button = await screen.findByRole('button', { name: /dar un paso/i })
    for (let step = 0; step < steps; step++) fireEvent.click(button)
  }

  it('el inicio manda a caminar hasta la siguiente parada, no a saltar a la planta', async () => {
    vi.spyOn(education, 'fetchStudentRoute').mockResolvedValue({ ...ROUTE, stops: [{ ...STOP, discovered: true, name: 'Ficus' }, POI], progress: { found: 1, total: 1 } })
    vi.spyOn(education, 'fetchStudentTest').mockResolvedValue({ published: false, className: '4º Primaria B', classCode: 'VLC4B', routeName: 'Ruta del Turia', questions: [], result: null })
    at('/alumno/ruta')
    expect(await screen.findByText('Camina hasta la parada 2: Torres de Serranos')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /sigue la ruta/i })).toBeInTheDocument()
  })

  it('una planta ya descubierta más adelante no da la ruta por terminada', async () => {
    walkDemo()
    vi.spyOn(education, 'fetchStudentRoute').mockResolvedValue({ ...ROUTE, stops: [STOP, { ...POI, position: 2 }, { ...STOP, position: 3, discovered: true, name: 'Ficus' }], progress: { found: 1, total: 2 } })
    at('/alumno/ruta/caminar')
    expect(await screen.findByText(/camina hasta la parada 1 · faltan/i)).toBeInTheDocument()
  })

  it('«Reiniciar la ruta» borra el avance y vuelve a la parada 1', async () => {
    const stops = [{ ...STOP, discovered: true, name: 'Ficus' }, POI]
    vi.spyOn(education, 'fetchStudentRoute').mockResolvedValue({ ...ROUTE, stops, progress: { found: 1, total: 1 } })
    vi.spyOn(education, 'fetchStudentTest').mockResolvedValue({ published: false, className: '4º Primaria B', classCode: 'VLC4B', routeName: 'Ruta del Turia', questions: [], result: null })
    const reset = vi.spyOn(education, 'resetStudentRoute').mockResolvedValue({ ...ROUTE, stops: [STOP, POI], progress: { found: 0, total: 1 } })
    localStorage.setItem('naturemaps:edu-walk:4º Primaria B:Ruta del Turia', '[2]')
    at('/alumno/ruta')
    fireEvent.click(await screen.findByRole('button', { name: /reiniciar la ruta/i }))
    expect(await screen.findByText('Camina hasta la parada 1 y encuentra su planta')).toBeInTheDocument()
    expect(reset).toHaveBeenCalled()
    expect(localStorage.getItem('naturemaps:edu-walk:4º Primaria B:Ruta del Turia')).toBeNull()
  })

  it('caminando se llega a la planta y se puede ir a buscarla', async () => {
    walkDemo()
    vi.spyOn(education, 'fetchStudentRoute').mockResolvedValue(ROUTE)
    at('/alumno/ruta/caminar')
    expect(await screen.findByText(/camina hasta la parada 1 · faltan unos \d+ pasos/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /buscar la planta/i })).not.toBeInTheDocument()
    expect(document.querySelectorAll('.edu-walk-guide')).toHaveLength(5)
    await walkTo(4)
    expect(document.querySelector('.edu-walk-guide')).toBeNull()
    expect(await screen.findByText('¡Has llegado a la parada 1!')).toBeInTheDocument()
    expect(screen.getByText('Pista: Árbol de raíces aéreas.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /buscar la planta/i }))
    expect(await screen.findByText('Árbol de raíces aéreas.')).toBeInTheDocument()
  })

  it('un punto cultural se visita y se recuerda: la siguiente vez ya no es el destino', async () => {
    walkDemo()
    const route: RouteData = { ...ROUTE, stops: [{ ...STOP, discovered: true, name: 'Ficus' }, POI], progress: { found: 1, total: 1 } }
    vi.spyOn(education, 'fetchStudentRoute').mockResolvedValue(route)
    at('/alumno/ruta/caminar')
    await walkTo(4)
    expect(await screen.findByText('¡Has llegado a la parada 2!')).toBeInTheDocument()
    expect(screen.getByText(/Torres de Serranos/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /terminar la ruta/i }))
    await waitFor(() => expect(screen.getByRole('region', { name: /camino de la ruta/i })).toBeInTheDocument())
    expect(JSON.parse(localStorage.getItem(walkKey(route)) ?? '[]')).toEqual([2])
  })

  it('con todas las paradas alcanzadas se vuelve al camino', async () => {
    walkDemo()
    const route: RouteData = { ...ROUTE, stops: [{ ...STOP, discovered: true, name: 'Ficus' }, POI], progress: { found: 1, total: 1 } }
    markVisited(walkKey(route), 2)
    vi.spyOn(education, 'fetchStudentRoute').mockResolvedValue(route)
    at('/alumno/ruta/caminar')
    expect(await screen.findByRole('region', { name: /camino de la ruta/i })).toBeInTheDocument()
    expect(screen.getByText(/has llegado hasta el final de la ruta/i)).toBeInTheDocument()
  })
})

describe('modo demo', () => {
  it('los valores antiguos de la demo equivalen a «Demo»', () => {
    expect(readDemo()).toBe('off')
    for (const old of ['es', 'otra', 'alterna']) {
      localStorage.setItem(DEMO_KEY, old)
      expect(readDemo()).toBe('es')
    }
  })
})
