import { reactive } from 'vue'
import type { Driver, GlobalState, PreDepartureTask, RiskScenario, Route, Vehicle } from './types'
import { DEMO_ROUTES, routeForScenario, routePointAt } from './demo-map-data'
import {
  AGENT_DECISIONS,
  CARGO_TYPES,
  PRE_DEPARTURE_STEPS,
  VehicleStatus,
  WarningLevel,
} from '../utils/constants'

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

let _id = 0
function genId(prefix: string) {
  _id += 1
  return `${prefix}_${_id}`
}

const SCENARIOS: RiskScenario[] = [
  {
    id: 1,
    name: '场景1 正常',
    level: null,
    summary: '车辆沿规划路线稳定运行，人车货路环均处于低风险状态。',
    driverState: '注意力集中，无疲劳和分心行为。',
    vehicleState: '速度、方向和轨迹均符合计划。',
    cargoState: '低载或空载，货物无异常。',
    roadState: '路线畅通，无施工、事故和拥堵。',
    envState: '天气良好，白天光照充足。',
    action: '持续采集与记录，不触发干预。',
    dataSource: '北京演示路线 + 生成正常状态',
  },
  {
    id: 2,
    name: '场景2 提示',
    level: WarningLevel.L1,
    summary: '满载车辆经过水源地缓冲区，夜间低照度，车端进行屏幕提示。',
    driverState: '驾驶员状态良好，注意力集中。',
    vehicleState: '车况正常，速度保持在安全区间。',
    cargoState: '满载，温度、压力、液位均正常。',
    roadState: '道路通行正常，交通流较稳定。',
    envState: '水源地缓冲区 + 夜间低照度。',
    action: '车端显示屏提示“请谨慎驾驶”。',
    dataSource: '北京演示路线 + 生成水源地/夜间风险',
  },
  {
    id: 3,
    name: '场景3 预警',
    level: WarningLevel.L2,
    summary: '前方施工合流、历史事故多发、交通流速骤降，触发声光预警。',
    driverState: '驾驶员状态正常，但需要提前减速。',
    vehicleState: '车辆轨迹正常，速度开始下降。',
    cargoState: '满载，货物传感正常。',
    roadState: '前方施工合流，近期追尾事故多发，拥堵上升。',
    envState: '夜间低照度，能见度一般。',
    action: '车端预警提示音，云端生成风险研判。',
    dataSource: '北京演示路线 + 生成施工/事故黑点/拥堵',
  },
  {
    id: 4,
    name: '场景4 警示',
    level: WarningLevel.L3,
    summary: '疲劳驾驶、频繁变道、长下坡、浓雾多因子耦合，远端押运员介入。',
    driverState: '疲劳，有急加速、急减速和偏离车道风险。',
    vehicleState: '速度变化率较大，轨迹出现异常波动。',
    cargoState: '满载，温压液位接近预警阈值。',
    roadState: '长下坡路段，前方事故，交通流密度较大。',
    envState: '浓雾、夜间、低能见度，周边有水源地。',
    action: '云端警示，远端押运员语音提醒驾驶员。',
    dataSource: '北京演示路线 + 生成疲劳/变道/浓雾/长下坡',
  },
  {
    id: 5,
    name: '场景5 报警',
    level: WarningLevel.L4,
    summary: '急刹、方向突变、罐体压力升高、保护区环境风险叠加，启动应急联动。',
    driverState: '猛踩刹车，驾驶行为极端异常。',
    vehicleState: '速度急剧降低，方向突变，有倾覆风险。',
    cargoState: '压力升高，存在泄漏风险。',
    roadState: '前方事故黑点，车头时距过小，高碰撞风险。',
    envState: '自然保护区、积雪、夜间低照度和低能见度。',
    action: '启动应急预案，联动公安、应急、环保、消防。',
    dataSource: '北京演示路线 + 生成压力/泄漏/保护区/应急流程',
  },
]

function buildRoutes(): Route[] {
  return DEMO_ROUTES.map(route => ({
    id: route.id,
    name: route.name,
    startName: route.startName,
    endName: route.endName,
    points: route.points,
    distance: route.distance,
    speedLimit: 80,
  }))
}

function generateDrivers(count: number): Driver[] {
  const names = ['张建国', '李明', '王强', '赵海', '刘志远', '陈鹏', '杨磊', '高峰']
  return Array.from({ length: count }, (_, i) => ({
    id: `d${i + 1}`,
    name: names[i % names.length],
    workerId: `BJY${String(1001 + i)}`,
    age: 31 + (i % 18),
    driveYears: 5 + (i % 15),
    qualification: i % 11 !== 0,
    safetyScore: 76 + (i % 20),
    behaviorVector: [22 + i * 3, 80 - i * 2, 70 - i, 78 - i, 24 + i * 4, 10 + i],
    memoryProgress: 58 + (i % 35),
  }))
}

function generateVehicles(drivers: Driver[], routes: Route[]): Vehicle[] {
  return routes.map((route, i) => {
    const first = route.points[0]
    const seed = DEMO_ROUTES[i]
    return {
      id: `v${i + 1}`,
      plate: seed?.plate || `京危${String(i + 1).padStart(3, '0')}`,
      vin: `LGBJDEMO${String(100000 + i)}`,
      type: '危化品运输罐车',
      company: '昆仑物流',
      driverId: drivers[i % drivers.length].id,
      status: i === 0 ? VehicleStatus.Normal : VehicleStatus.Warning,
      lng: first[0],
      lat: first[1],
      speed: 45,
      direction: 30,
      cargo: CARGO_TYPES[i % CARGO_TYPES.length],
      cargoWeight: i === 0 ? 30 : 18 + i * 2,
      routeId: route.id,
      routeProgress: 0,
      warningLevel: i === 0 ? null : WarningLevel.L1,
      tankTemp: 34,
      tankPressure: 0.18,
      tankLevel: 82,
    }
  })
}

function createInitialState(): GlobalState {
  const routes = buildRoutes()
  const drivers = generateDrivers(Math.max(8, routes.length))
  const vehicles = generateVehicles(drivers, routes)
  return {
    vehicles,
    drivers,
    routes,
    activeScenario: SCENARIOS[0],
    scenarios: SCENARIOS,
    demoProgress: 0,
    autoPlay: true,
    warnings: [],
    decisions: [],
    waybills: [],
    preDepartureTasks: [],
    stats: {
      inTransit: 3,
      totalVehicles: vehicles.length,
      todayWarnings: 0,
      onlineOperators: 6,
      completedTasks: 12,
      l1Count: 0,
      l2Count: 0,
      l3Count: 0,
      l4Count: 0,
    },
    selectedVehicleId: 'v1',
    startTime: Date.now(),
  }
}

export const store = reactive<GlobalState>(createInitialState())

function mainVehicle() {
  return store.vehicles[0]
}

function activeRoute() {
  const route = routeForScenario(store.activeScenario.id)
  return {
    id: route.id,
    name: route.name,
    startName: route.startName,
    endName: route.endName,
    points: route.points,
    distance: route.distance,
    speedLimit: 80,
  }
}

function applyScenarioToVehicle() {
  const vehicle = mainVehicle()
  const scenario = store.activeScenario
  vehicle.warningLevel = scenario.level
  vehicle.status = scenario.level && scenario.level >= WarningLevel.L3
    ? VehicleStatus.Danger
    : scenario.level
      ? VehicleStatus.Warning
      : VehicleStatus.Normal

  vehicle.cargoWeight = scenario.id === 1 ? 8 : 32
  vehicle.tankTemp = [34, 35, 37, 43, 61][scenario.id - 1]
  vehicle.tankPressure = [0.18, 0.2, 0.23, 0.31, 0.42][scenario.id - 1]
  vehicle.tankLevel = [18, 86, 85, 83, 78][scenario.id - 1]

  const driver = store.drivers.find(d => d.id === vehicle.driverId)
  if (driver) {
    driver.safetyScore = [94, 90, 84, 67, 48][scenario.id - 1]
    driver.behaviorVector = [
      [14, 88, 86, 90, 12, 8],
      [18, 84, 80, 84, 16, 10],
      [34, 76, 66, 70, 28, 16],
      [72, 48, 42, 44, 76, 35],
      [94, 30, 25, 22, 90, 58],
    ][scenario.id - 1]
    driver.memoryProgress = clamp(driver.memoryProgress + 1, 0, 99)
  }
}

function pushScenarioEvent(force = false) {
  const scenario = store.activeScenario
  if (!scenario.level && !force) return
  const now = Date.now()
  if (scenario.level) {
    store.warnings.unshift({
      id: genId('w'),
      vehicleId: 'v1',
      level: scenario.level,
      type: `scenario-${scenario.id}`,
      desc: `${mainVehicle().plate} ${scenario.summary}`,
      source: scenario.dataSource,
      timestamp: now,
      handled: false,
    })
    if (store.warnings.length > 40) store.warnings.length = 40
    store.stats.todayWarnings += 1
    store.stats[`l${scenario.level}Count` as 'l1Count' | 'l2Count' | 'l3Count' | 'l4Count'] += 1
  }

  const template = AGENT_DECISIONS[scenario.id - 1]
  store.decisions.unshift({
    id: genId('d'),
    vehicleId: 'v1',
    perception: `[${mainVehicle().plate}] ${template.perception}`,
    judgment: template.judgment,
    confidence: template.confidence,
    action: template.action,
    latency: [18, 22, 28, 35, 42][scenario.id - 1],
    timestamp: now,
  })
  if (store.decisions.length > 30) store.decisions.length = 30
}

let tickCount = 0
function tickVehicle() {
  const route = activeRoute()
  const vehicle = mainVehicle()
  if (!route?.points.length) return
  vehicle.routeId = route.id

  const scenario = store.activeScenario
  const pace = scenario.id >= 4 ? 0.004 : 0.003
  store.demoProgress = (store.demoProgress + pace) % 1
  vehicle.routeProgress = store.demoProgress

  const [lng, lat] = routePointAt(route.points, store.demoProgress)
  vehicle.lng = lng
  vehicle.lat = lat

  const modifier = [1, 0.92, 0.78, 0.58, 0.28][scenario.id - 1]
  vehicle.speed = Math.round(clamp(62 * modifier + Math.sin(tickCount / 3) * 4, 8, 82))
  vehicle.direction = 28 + store.demoProgress * 48 + (scenario.id >= 4 ? Math.sin(tickCount) * 18 : 0)
}

function tickCompanionVehicles() {
  store.vehicles.slice(1).forEach((vehicle, index) => {
    const route = store.routes.find(r => r.id === vehicle.routeId)
    if (!route?.points.length) return
    const progress = (store.demoProgress + (index + 1) * 0.22) % 1
    const [lng, lat] = routePointAt(route.points, progress)
    vehicle.lng = lng
    vehicle.lat = lat
    vehicle.routeProgress = progress
    vehicle.speed = 42 + ((tickCount + index * 9) % 24)
    vehicle.status = VehicleStatus.Warning
    vehicle.warningLevel = index === 0 ? WarningLevel.L1 : WarningLevel.L2
  })
}

function tickPreDeparture() {
  if (store.preDepartureTasks.length) return
  const task: PreDepartureTask = {
    id: genId('pd'),
    waybillId: 'WB-BJ-DEMO-001',
    plate: mainVehicle().plate,
    steps: PRE_DEPARTURE_STEPS.map(step => ({ id: step.id, status: 'passed' })),
    currentStep: PRE_DEPARTURE_STEPS.length,
    result: 'passed',
    startTime: Date.now(),
  }
  store.preDepartureTasks.push(task)
}

function tick() {
  tickCount += 1
  if (store.autoPlay && tickCount % 18 === 0) {
    setScenario(store.activeScenario.id === 5 ? 1 : store.activeScenario.id + 1)
  }
  tickVehicle()
  tickCompanionVehicles()
  applyScenarioToVehicle()
  tickPreDeparture()
  store.stats.inTransit = store.vehicles.filter(v => v.status !== VehicleStatus.Offline && v.status !== VehicleStatus.Parked).length
  if (tickCount % 6 === 1) pushScenarioEvent()
}

let timer: ReturnType<typeof setInterval> | null = null

export function startSimulator() {
  if (timer) return
  applyScenarioToVehicle()
  pushScenarioEvent(true)
  timer = setInterval(tick, 1000)
}

export function stopSimulator() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

export function selectVehicle(id: string | null) {
  store.selectedVehicleId = id
}

export function handleWarning(id: string) {
  const warning = store.warnings.find(w => w.id === id)
  if (warning) warning.handled = true
}

export function setScenario(id: number) {
  const scenario = store.scenarios.find(item => item.id === id)
  if (!scenario) return
  store.activeScenario = scenario
  const route = routeForScenario(id)
  const vehicle = mainVehicle()
  vehicle.routeId = route.id
  vehicle.routeProgress = store.demoProgress
  const [lng, lat] = routePointAt(route.points, store.demoProgress)
  vehicle.lng = lng
  vehicle.lat = lat
  applyScenarioToVehicle()
  pushScenarioEvent(true)
}

export function replayDemo() {
  store.demoProgress = 0
  store.warnings.length = 0
  store.decisions.length = 0
  store.stats.todayWarnings = 0
  store.stats.l1Count = 0
  store.stats.l2Count = 0
  store.stats.l3Count = 0
  store.stats.l4Count = 0
  setScenario(1)
}

export function toggleAutoPlay() {
  store.autoPlay = !store.autoPlay
}

export function useSimulator() {
  return {
    state: store,
    start: startSimulator,
    stop: stopSimulator,
    selectVehicle,
    handleWarning,
    setScenario,
    replayDemo,
    toggleAutoPlay,
  }
}
