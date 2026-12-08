import { fireEvent, screen, waitFor } from '@testing-library/react'
import { Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as education from '../../services/education'
import * as identify from '../../services/identify'
import { renderWithProviders } from '../../test/renderWithProviders'
import type { StudentUser } from '../../types/auth'
import type { RouteStopView, StudentRoute as RouteData } from '../../types/educationRoute'
import { DEMO_KEY } from './demoMode'
import { StudentCamera, StudentRouteResult } from '.'

vi.mock('../Adventure/music', () => ({ playStepSound: vi.fn(), playRewardSound: vi.fn() }))
vi.mock('../../components/Camera', () => ({
  CameraScreen: ({ onIdentifyPhoto }: { onIdentifyPhoto: (dataUrl: string) => void }) => (
    <button type="button" onClick={() => onIdentifyPhoto('data:image/jpeg;base64,AAAA')}>Disparar</button>
  ),
}))

const STUDENT: StudentUser = { kind: 'student', id: 9, name: 'Lucía García', firstName: 'Lucía', lastName: 'García', email: 'lucia@alumnos.es', role: 'alumno', classCode: 'VLC4B', className: '4º Primaria B' }
const STOP: RouteStopView = {
  position: 1, kind: 'planta', name: 'Parada 1', latitude: 39.47, longitude: -0.37, mission: true, discovered: false, method: null,
  clues: ['Árbol de raíces aéreas.'], observation: { question: '¿Qué tiene?', options: ['Raíces', 'Agujas'] },
  traits: [], fact: null, commonName: null, scientificName: null,
}
const ROUTE: RouteData = {
  hasRoute: true, className: '4º Primaria B', routeName: 'Ruta del Turia', description: null, distanceMeters: 1000, durationSeconds: 600,
  start: { latitude: 39.47, longitude: -0.37 }, path: [], stops: [STOP], progress: { found: 0, total: 1 }, points: 0, proximityMeters: 40,
}

const open = vi.fn()
const screens = (
  <Routes>
    <Route path="/alumno/camara" element={<StudentCamera onOpenSpecies={open} />} />
    <Route path="/alumno/ruta/resultado" element={<StudentRouteResult />} />
  </Routes>
)

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); open.mockClear(); localStorage.setItem(DEMO_KEY, 'es') })
afterEach(() => vi.restoreAllMocks())

describe('alumno: cámara del recorrido', () => {
  it('lejos de una parada la foto solo añade la planta y abre su ficha', async () => {
    vi.spyOn(education, 'fetchStudentRoute').mockResolvedValue(ROUTE)
    const validate = vi.spyOn(education, 'validateStop')
    const plantnet = vi.spyOn(identify, 'identifyPlant').mockResolvedValue({
      bestMatch: true,
      results: [{ score: 0.9, scientificName: 'Monstera deliciosa', author: null, family: null, genus: null, commonNames: ['Costilla de Adán'], gbifId: null }],
    } as never)
    const add = vi.spyOn(education, 'addStudentPlant').mockResolvedValue({ added: true, points: 10, plants: [] })
    renderWithProviders(screens, { route: '/alumno/camara', user: STUDENT })
    fireEvent.click(screen.getByRole('button', { name: 'Disparar' }))
    expect(await screen.findByText('¡Planta identificada!')).toBeInTheDocument()
    expect(plantnet).toHaveBeenCalledTimes(1)
    expect(validate).not.toHaveBeenCalled()
    expect(add).toHaveBeenCalledWith(expect.objectContaining({ method: 'foto', scientificName: 'Monstera deliciosa' }))
    expect(open).toHaveBeenCalledWith(expect.objectContaining({ scientificName: expect.any(String) }), 'data:image/jpeg;base64,AAAA')
  })

  it('en la parada la misma foto valida la misión', async () => {
    sessionStorage.setItem('naturemaps:edu-at', '1')
    vi.spyOn(education, 'fetchStudentRoute').mockResolvedValue(ROUTE)
    const validate = vi.spyOn(education, 'validateStop').mockResolvedValue({ validated: true, reason: 'ok', stop: { ...STOP, discovered: true, name: 'Ficus' }, points: 10, newPoints: 10 })
    const add = vi.spyOn(education, 'addStudentPlant')
    const plantnet = vi.spyOn(identify, 'identifyPlant')
    renderWithProviders(screens, { route: '/alumno/camara', user: STUDENT })
    fireEvent.click(screen.getByRole('button', { name: 'Disparar' }))
    await waitFor(() => expect(validate).toHaveBeenCalledWith(1, { method: 'demo', result: 'es' }))
    expect(await screen.findByText('¡Planta descubierta!')).toBeInTheDocument()
    expect(add).not.toHaveBeenCalled()
    expect(plantnet).not.toHaveBeenCalled()
    expect(open).not.toHaveBeenCalled()
  })
})
