// Modo demo del recorrido: se camina con pasos virtuales (sin GPS) para poder probar la ruta en clase
// sin salir a la calle. La cámara y la identificación de plantas son las reales (Pl@ntNet): solo se
// simula dónde está el alumno. En una parada la foto cuenta como válida. La preferencia se guarda en el navegador.

export type DemoChoice = 'off' | 'es'

export const DEMO_KEY = 'naturemaps:edu-demo'

export const DEMO_OPTIONS: { value: DemoChoice; label: string }[] = [
  { value: 'off', label: 'Real' },
  { value: 'es', label: 'Demo' },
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

