import type { VehicleStatus, WarningLevel } from '../utils/constants'

export interface Vehicle {
  id: string
  plate: string
  vin: string
  type: string
  company: string
  driverId: string
  status: VehicleStatus
  lng: number
  lat: number
  speed: number
  direction: number
  cargo: string
  cargoWeight: number
  routeId: string
  routeProgress: number
  warningLevel: WarningLevel | null
  tankTemp: number
  tankPressure: number
  tankLevel: number
}

export interface Driver {
  id: string
  name: string
  workerId: string
  age: number
  driveYears: number
  qualification: boolean
  safetyScore: number
  behaviorVector: number[]
  memoryProgress: number
}

export interface Route {
  id: string
  name: string
  startName: string
  endName: string
  points: [number, number][]
  distance: number
  speedLimit: number
}

export interface RiskScenario {
  id: number
  name: string
  level: WarningLevel | null
  summary: string
  driverState: string
  vehicleState: string
  cargoState: string
  roadState: string
  envState: string
  action: string
  dataSource: string
}

export interface Waybill {
  id: string
  vehicleId: string
  driverId: string
  startName: string
  endName: string
  cargo: string
  weight: number
  status: 'pending' | 'in_transit' | 'loading' | 'unloading' | 'completed'
  createTime: number
}

export interface WarningEvent {
  id: string
  vehicleId: string
  level: WarningLevel
  type: string
  desc: string
  source: string
  timestamp: number
  handled: boolean
}

export interface AgentDecisionLog {
  id: string
  vehicleId: string
  perception: string
  judgment: string
  confidence: number
  action: string
  latency: number
  timestamp: number
}

export interface PreDepartureTask {
  id: string
  waybillId: string
  plate: string
  steps: { id: number; status: 'pending' | 'checking' | 'passed' | 'failed' }[]
  currentStep: number
  result: 'checking' | 'passed' | 'failed' | null
  failReason?: string
  startTime: number
}

export interface GlobalStats {
  inTransit: number
  totalVehicles: number
  todayWarnings: number
  onlineOperators: number
  completedTasks: number
  l1Count: number
  l2Count: number
  l3Count: number
  l4Count: number
}

export interface GlobalState {
  vehicles: Vehicle[]
  drivers: Driver[]
  routes: Route[]
  activeScenario: RiskScenario
  scenarios: RiskScenario[]
  demoProgress: number
  autoPlay: boolean
  warnings: WarningEvent[]
  decisions: AgentDecisionLog[]
  waybills: Waybill[]
  preDepartureTasks: PreDepartureTask[]
  stats: GlobalStats
  selectedVehicleId: string | null
  startTime: number
}
