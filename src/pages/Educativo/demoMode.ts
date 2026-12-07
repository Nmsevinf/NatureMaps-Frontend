// Modo demo del recorrido: la cámara es la real, pero el resultado de la identificación se
// simula para poder probar la ruta en clase, sin salir a la calle. La preferencia se guarda
// en el navegador. Las fotos nunca se envían ni se guardan en este modo.

export type DemoChoice = 'off' | 'es' | 'otra' | 'alterna'

export const DEMO_KEY = 'naturemaps:edu-demo'

export const DEMO_OPTIONS: { value: DemoChoice; label: string }[] = [
  { value: 'off', label: 'Real' },
  { value: 'es', label: 'Es la planta' },
  { value: 'otra', label: 'Otra planta' },
  { value: 'alterna', label: 'Alterna' },
]

/** Plantas inventadas que «identifica» la demo cuando se fotografía una planta distinta. */
export const DEMO_PLANTS: { scientificName: string; commonName: string }[] = [
  { scientificName: 'Jacaranda mimosifolia', commonName: 'Jacaranda' },
  { scientificName: 'Nerium oleander', commonName: 'Adelfa' },
  { scientificName: 'Platanus x hispanica', commonName: 'Plátano de sombra' },
  { scientificName: 'Olea europaea', commonName: 'Olivo' },
]

export function readDemo(): DemoChoice {
  try {
    const value = localStorage.getItem(DEMO_KEY)
    return value === 'es' || value === 'otra' || value === 'alterna' ? value : 'off'
  } catch {
    return 'off'
  }
}

export function saveDemo(choice: DemoChoice) {
  try { localStorage.setItem(DEMO_KEY, choice) } catch { /* sin almacenamiento: se queda en memoria */ }
}

/** Resultado de esta foto en modo demo; `count` es el nº de fotos ya hechas en la sesión. */
export function demoOutcome(choice: Exclude<DemoChoice, 'off'>, count: number): 'es' | 'otra' {
  if (choice === 'alterna') return count % 2 === 0 ? 'es' : 'otra'
  return choice
}
