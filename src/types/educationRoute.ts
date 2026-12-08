// Recorrido del alumno (modo educativo): la ruta de su clase, las paradas con pistas por
// rasgos y las plantas que ha identificado. Misma forma que `educationRoute.ts` del backend.

export type DiscoveryMethod = 'foto' | 'observacion' | 'demo'

export interface RoutePoint { latitude: number; longitude: number }

export interface RouteStopView {
  position: number
  kind: 'planta' | 'poi' | 'sponsor'
  name: string
  latitude: number
  longitude: number
  /** Solo las paradas de planta son misión. */
  mission: boolean
  discovered: boolean
  method: DiscoveryMethod | null
  clues: string[]
  observation: { question: string; options: string[] } | null
  /** Rasgos y dato curioso: solo salen cuando la planta ya está descubierta. */
  traits: string[]
  fact: string | null
  commonName: string | null
  scientificName: string | null
}

export interface StudentRoute {
  hasRoute: boolean
  className: string
  routeName: string | null
  description: string | null
  distanceMeters: number | null
  durationSeconds: number | null
  start: RoutePoint | null
  path: RoutePoint[]
  stops: RouteStopView[]
  progress: { found: number; total: number }
  points: number
  proximityMeters: number
}

export type ValidationReason = 'ok' | 'otra_planta' | 'lejos' | 'rasgo_incorrecto' | 'ya_descubierta'

export interface StopValidation {
  validated: boolean
  reason: ValidationReason
  stop: RouteStopView
  points: number
  newPoints: number
}

export interface StopValidationRequest {
  method: DiscoveryMethod
  latitude?: number
  longitude?: number
  scientificName?: string
  answer?: number
  result?: 'es' | 'otra'
}

export interface IdentifiedPlant {
  scientificName: string
  commonName: string | null
  method: DiscoveryMethod
  stopPosition: number | null
  foundAt: string
}

export interface PlantList { plants: IdentifiedPlant[]; points: number }
export interface PlantAdded extends PlantList { added: boolean }
