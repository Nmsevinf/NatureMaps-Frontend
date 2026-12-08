import type { RouteStopView } from '../../types/educationRoute'

/** Lo que enseña la pantalla de resultado del recorrido (se pasa por el estado de la navegación). */
export type RouteResultState =
  | { kind: 'parada'; stop: RouteStopView; newPoints: number; points: number }
  | { kind: 'otra'; position: number | null; identified: string | null; scientificName: string | null }
  | { kind: 'identificada'; name: string; scientificName: string; added: boolean; points: number }
  | { kind: 'lejos'; position: number }
  | { kind: 'sin-identificar'; position: number | null }
