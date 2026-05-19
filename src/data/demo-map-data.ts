import {
  SAMPLE_ROUTE_POINTS,
  SAMPLE_ROUTE_RISK_POINTS,
  SAMPLE_TRACK_BOUNDS,
  SAMPLE_TRACK_OVERVIEW,
} from './sample-telemetry'

export interface DemoRouteSeed {
  id: string
  name: string
  plate: string
  startName: string
  endName: string
  corridor: string
  points: [number, number][]
  distance: number
}

export interface DemoRiskPoint {
  id: string
  name: string
  type: string
  level: number
  point: [number, number]
  desc: string
}

export interface DemoMapBounds {
  minLng: number
  maxLng: number
  minLat: number
  maxLat: number
}

export interface DemoSceneMap {
  scenarioId: number
  title: string
  subtitle: string
  bounds: DemoMapBounds
  zoom: number
  route: DemoRouteSeed
  expectedRoute: [number, number][]
  riskPoints: DemoRiskPoint[]
  labels: {
    text: string
    point: [number, number]
    kind?: 'road' | 'water' | 'area' | 'risk'
  }[]
}

function interpolate(seed: [number, number][], stepsPerSegment = 8) {
  const result: [number, number][] = []
  for (let i = 0; i < seed.length - 1; i++) {
    const [startLng, startLat] = seed[i]
    const [endLng, endLat] = seed[i + 1]
    for (let step = 0; step < stepsPerSegment; step++) {
      const t = step / stepsPerSegment
      result.push([
        Number((startLng + (endLng - startLng) * t).toFixed(6)),
        Number((startLat + (endLat - startLat) * t).toFixed(6)),
      ])
    }
  }
  result.push(seed[seed.length - 1])
  return result
}

function makeRoute(
  id: string,
  name: string,
  startName: string,
  endName: string,
  corridor: string,
  seed: [number, number][],
  distance: number,
  plate = '京危001',
  stepsPerSegment = 12,
): DemoRouteSeed {
  return {
    id,
    name,
    plate,
    startName,
    endName,
    corridor,
    points: interpolate(seed, stepsPerSegment),
    distance,
  }
}

export const SCENE_1_ROUTE = makeRoute(
  'scene-route-1',
  '来广营危化仓-怀柔中转站',
  '来广营危化仓',
  '怀柔中转站',
  '机场北线-京承高速-G45',
  [
    [116.544, 40.098],
    [116.574, 40.112],
    [116.608, 40.132],
    [116.642, 40.158],
    [116.676, 40.194],
    [116.704, 40.236],
    [116.732, 40.278],
  ],
  42,
)

export const SCENE_2_ROUTE = makeRoute(
  'scene-route-2',
  '顺义危化仓-潮白河缓冲区',
  '顺义危化仓',
  '潮白河缓冲区外侧',
  '顺平路-右堤路-白马路',
  [
    [116.562, 40.102],
    [116.594, 40.118],
    [116.626, 40.136],
    [116.662, 40.158],
    [116.696, 40.182],
    [116.730, 40.208],
  ],
  31,
)

export const SCENE_3_ROUTE = makeRoute(
  'scene-route-3',
  '首都机场北线-施工合流段',
  '机场北线货运口',
  '京密路接驳点',
  '机场北线-S12-京密路',
  [
    [116.528, 40.080],
    [116.568, 40.092],
    [116.612, 40.106],
    [116.654, 40.126],
    [116.694, 40.154],
    [116.738, 40.186],
  ],
  28,
)

export const SCENE_4_ROUTE = makeRoute(
  'scene-route-4',
  '怀柔山区长下坡-雾区路段',
  '怀柔北检查站',
  '琉璃庙临时停靠区',
  '京加路-G111-山区联络线',
  [
    [116.642, 40.338],
    [116.676, 40.356],
    [116.716, 40.382],
    [116.752, 40.414],
    [116.790, 40.448],
    [116.832, 40.482],
    [116.874, 40.512],
  ],
  36,
)

export const SCENE_5_ROUTE = makeRoute(
  'scene-route-5',
  '密云水库南岸保护区外侧',
  '溪翁庄危化品临停点',
  '密云中转安全区',
  '水库南线-保护区边界外侧道路',
  [
    [116.822, 40.430],
    [116.862, 40.426],
    [116.902, 40.428],
    [116.944, 40.434],
    [116.986, 40.444],
    [117.026, 40.456],
    [117.064, 40.466],
  ],
  24,
)

const SAMPLE_REAL_ROUTE = makeRoute(
  'sample-track-ji-a1v139',
  '冀A1V139 张家口-沽源真实轨迹',
  '四杰屯服务区',
  '九连城临停点',
  'G1013海张高速-G207锡海线-S244',
  SAMPLE_ROUTE_POINTS,
  SAMPLE_TRACK_OVERVIEW.distanceKm,
  SAMPLE_TRACK_OVERVIEW.plate,
  1,
)

const SAMPLE_ROUTE_LABELS: DemoSceneMap['labels'] = [
  { text: '四杰屯起运', point: SAMPLE_ROUTE_POINTS[0], kind: 'area' },
  { text: 'G1013 海张高速', point: SAMPLE_ROUTE_POINTS[38], kind: 'road' },
  { text: 'G207 锡海线', point: SAMPLE_ROUTE_POINTS[108], kind: 'road' },
  { text: '九连城临停', point: SAMPLE_ROUTE_POINTS[SAMPLE_ROUTE_POINTS.length - 1], kind: 'risk' },
]

export const DEMO_SCENE_MAPS: DemoSceneMap[] = [
  {
    scenarioId: 1,
    title: '场景1 正常通行',
    subtitle: '真实轨迹回放：车辆沿张家口至沽源方向稳定运行。',
    bounds: { ...SAMPLE_TRACK_BOUNDS },
    zoom: 10,
    route: SAMPLE_REAL_ROUTE,
    expectedRoute: SAMPLE_REAL_ROUTE.points,
    riskPoints: [],
    labels: SAMPLE_ROUTE_LABELS,
  },
  {
    scenarioId: 2,
    title: '场景2 水源地缓冲提示',
    subtitle: '起运核验通过后，车端对夜间低照度与环境敏感路段进行轻提示。',
    bounds: { ...SAMPLE_TRACK_BOUNDS },
    zoom: 10,
    route: SAMPLE_REAL_ROUTE,
    expectedRoute: SAMPLE_REAL_ROUTE.points,
    riskPoints: [SAMPLE_ROUTE_RISK_POINTS[0]],
    labels: SAMPLE_ROUTE_LABELS,
  },
  {
    scenarioId: 3,
    title: '场景3 施工合流预警',
    subtitle: '真实速度曲线出现波动，结合道路风险与车距信息触发声光预警。',
    bounds: { ...SAMPLE_TRACK_BOUNDS },
    zoom: 10,
    route: SAMPLE_REAL_ROUTE,
    expectedRoute: SAMPLE_REAL_ROUTE.points,
    riskPoints: [SAMPLE_ROUTE_RISK_POINTS[1]],
    labels: SAMPLE_ROUTE_LABELS,
  },
  {
    scenarioId: 4,
    title: '场景4 山区雾区警示',
    subtitle: '山区长距离运行叠加疲劳、低照度和浓雾，远端押运员介入。',
    bounds: { ...SAMPLE_TRACK_BOUNDS },
    zoom: 10,
    route: SAMPLE_REAL_ROUTE,
    expectedRoute: SAMPLE_REAL_ROUTE.points,
    riskPoints: [SAMPLE_ROUTE_RISK_POINTS[2]],
    labels: SAMPLE_ROUTE_LABELS,
  },
  {
    scenarioId: 5,
    title: '场景5 保护区外侧报警',
    subtitle: '轨迹末端长时间临停，触发远端确认、视频抽查与应急联动预案。',
    bounds: { ...SAMPLE_TRACK_BOUNDS },
    zoom: 10,
    route: SAMPLE_REAL_ROUTE,
    expectedRoute: SAMPLE_REAL_ROUTE.points,
    riskPoints: [SAMPLE_ROUTE_RISK_POINTS[3]],
    labels: SAMPLE_ROUTE_LABELS,
  },
]

export const DEMO_MAP_BOUNDS = DEMO_SCENE_MAPS[0].bounds

export const DEMO_ROUTES: DemoRouteSeed[] = [
  SAMPLE_REAL_ROUTE,
  makeRoute(
    'demo-route-companion-2',
    '张家口北环-沽源联络线',
    '张家口北环',
    '沽源联络站',
    'G1013-G207联络线',
    [
      [114.846, 40.760],
      [114.790, 40.842],
      [114.710, 41.020],
      [114.780, 41.250],
      [114.934, 41.462],
    ],
    156,
    '冀A1V140',
    6,
  ),
  makeRoute(
    'demo-route-companion-3',
    '万全服务区-九连城巡检线',
    '万全服务区',
    '九连城巡检点',
    '西环路-G207-S244',
    [
      [114.800, 40.752],
      [114.690, 40.892],
      [114.634, 41.094],
      [114.756, 41.286],
      [114.998, 41.560],
    ],
    182,
    '冀A1V141',
    6,
  ),
]

export const EXPECTED_SAFE_ROUTE = DEMO_SCENE_MAPS[0].expectedRoute
export const DEMO_RISK_POINTS = DEMO_SCENE_MAPS.flatMap(map => map.riskPoints)

export function sceneMapFor(scenarioId: number) {
  return DEMO_SCENE_MAPS.find(map => map.scenarioId === scenarioId) || DEMO_SCENE_MAPS[0]
}

export function routeForScenario(scenarioId: number) {
  return sceneMapFor(scenarioId).route
}

export function expectedRouteForScenario(scenarioId: number) {
  return sceneMapFor(scenarioId).expectedRoute
}

export function riskPointsForScenario(scenarioId: number) {
  return sceneMapFor(scenarioId).riskPoints
}

export function routePointAt(points: [number, number][], progress: number) {
  const index = Math.min(points.length - 1, Math.max(0, Math.floor(progress * (points.length - 1))))
  return points[index]
}
