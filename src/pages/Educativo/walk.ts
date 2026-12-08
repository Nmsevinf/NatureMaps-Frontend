import type { RouteStopView, StudentRoute } from '../../types/educationRoute'

// Avance del alumno por la ruta. Las plantas se dan por alcanzadas al descubrirlas (lo guarda el
// servidor); las paradas culturales o de patrocinador, al llegar caminando hasta ellas, y eso solo
// se recuerda en este navegador. La siguiente parada es siempre la que viene después de la última
// alcanzada, sea planta o no: así se camina de parada en parada sin saltarse ninguna.

const KEY = 'naturemaps:edu-walk'
const ARRIVED_KEY = 'naturemaps:edu-at'

export function walkKey(route: Pick<StudentRoute, 'className' | 'routeName'>): string {
  return `${KEY}:${route.className}:${route.routeName ?? ''}`
}

export function readVisited(key: string): number[] {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? '[]') as unknown
    return Array.isArray(raw) ? raw.filter((value): value is number => Number.isInteger(value)) : []
  } catch {
    return []
  }
}

export function markVisited(key: string, position: number) {
  try {
    const visited = new Set(readVisited(key))
    visited.add(position)
    localStorage.setItem(key, JSON.stringify([...visited]))
  } catch { /* sin almacenamiento: al volver se pedirá llegar otra vez */ }
}

/** Olvida las paradas culturales visitadas y dónde «ha llegado» el alumno, para volver a empezar la ruta. */
export function resetWalk(key: string) {
  try { localStorage.removeItem(key); sessionStorage.removeItem(ARRIVED_KEY) } catch { /* sin almacenamiento: no hay nada que borrar */ }
}

/** Paradas superadas en orden desde el principio: se camina de una en una, aunque haya otra planta ya descubierta más adelante. */
export function furthestReached(stops: RouteStopView[], visited: number[]): number {
  let count = 0
  for (const stop of stops) {
    const reached = stop.mission ? stop.discovered : visited.includes(stop.position)
    if (!reached) break
    count = stop.position
  }
  return count
}

/** La parada hacia la que toca caminar, o null si ya se ha llegado a la última. */
export function nextTarget(stops: RouteStopView[], visited: number[]): RouteStopView | null {
  return stops[furthestReached(stops, visited)] ?? null
}

/** Parada ya superada: planta descubierta, o parada de otro tipo que queda antes de la última alcanzada. */
export function isDone(stop: RouteStopView, furthest: number): boolean {
  return stop.mission ? stop.discovered : stop.position <= furthest
}

/** En el modo demo no hay GPS: se recuerda en qué parada ha «llegado» el alumno caminando. */
export function setArrived(position: number | null) {
  try {
    if (position === null) sessionStorage.removeItem(ARRIVED_KEY)
    else sessionStorage.setItem(ARRIVED_KEY, String(position))
  } catch { /* sin almacenamiento: la cámara tratará la foto como libre */ }
}

export function readArrived(): number | null {
  try {
    const value = Number(sessionStorage.getItem(ARRIVED_KEY))
    return Number.isInteger(value) && value > 0 ? value : null
  } catch {
    return null
  }
}
