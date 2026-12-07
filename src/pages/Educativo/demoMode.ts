// Modo demo del recorrido: la cámara es la real, pero se camina con pasos virtuales y el resultado
// de la identificación se da por bueno, para poder probar la ruta en clase sin salir a la calle. La preferencia se guarda
// en el navegador. Las fotos nunca se envían ni se guardan en este modo.

export type DemoChoice = 'off' | 'es'

export const DEMO_KEY = 'naturemaps:edu-demo'

export const DEMO_OPTIONS: { value: DemoChoice; label: string }[] = [
  { value: 'off', label: 'Real' },
  { value: 'es', label: 'Demo' },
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
    // Antes había tres resultados simulados; ahora basta con «Demo» y los valores antiguos valen igual.
    const value = localStorage.getItem(DEMO_KEY)
    return value === 'es' || value === 'otra' || value === 'alterna' ? 'es' : 'off'
  } catch {
    return 'off'
  }
}

export function saveDemo(choice: DemoChoice) {
  try { localStorage.setItem(DEMO_KEY, choice) } catch { /* sin almacenamiento: se queda en memoria */ }
}

