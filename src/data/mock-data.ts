import type { Vehicle, Driver, Route } from './types'
import { VehicleStatus } from '../utils/constants'
import { CARGO_TYPES } from '../utils/constants'

// 山东省典型危化品运输路线 (简化坐标)
export const MOCK_ROUTES: Route[] = [
  {
    id: 'r1', name: '东营-滨州线', startName: '东营港', endName: '滨州化工园',
    points: [[118.67, 37.43], [118.58, 37.40], [118.45, 37.38], [118.30, 37.37], [118.15, 37.40], [118.00, 37.42], [117.95, 37.45], [117.85, 37.48], [117.75, 37.50], [117.65, 37.52], [117.55, 37.55], [117.50, 37.58], [117.45, 37.60], [117.40, 37.62], [117.35, 37.65], [117.30, 37.68], [117.25, 37.70], [117.20, 37.72], [117.15, 37.73], [117.10, 37.75], [117.05, 37.76], [117.00, 37.78], [116.95, 37.80], [116.90, 37.82], [116.85, 37.85], [116.80, 37.87], [116.75, 37.88], [116.70, 37.90], [116.65, 37.92], [116.60, 37.95], [116.55, 37.97], [116.50, 38.00], [116.48, 38.02], [116.45, 38.05], [116.42, 38.07], [116.40, 38.10], [116.38, 38.12], [116.35, 38.14], [116.32, 38.16], [116.30, 38.18]],
    distance: 280, speedLimit: 80
  },
  {
    id: 'r2', name: '东营-烟台线', startName: '东营炼厂', endName: '烟台港',
    points: [[118.67, 37.43], [118.75, 37.42], [118.85, 37.40], [118.95, 37.38], [119.05, 37.36], [119.15, 37.35], [119.25, 37.33], [119.35, 37.32], [119.45, 37.30], [119.55, 37.28], [119.65, 37.25], [119.75, 37.22], [119.85, 37.20], [119.95, 37.18], [120.05, 37.15], [120.15, 37.12], [120.25, 37.10], [120.35, 37.12], [120.45, 37.15], [120.55, 37.18], [120.65, 37.20], [120.75, 37.25], [120.85, 37.30], [120.95, 37.35], [121.05, 37.38], [121.15, 37.42], [121.25, 37.45], [121.30, 37.48], [121.35, 37.50], [121.40, 37.53], [121.42, 37.55]],
    distance: 350, speedLimit: 80
  },
  {
    id: 'r3', name: '东营-潍坊线', startName: '东营港', endName: '潍坊滨海',
    points: [[118.67, 37.43], [118.70, 37.38], [118.75, 37.33], [118.80, 37.28], [118.85, 37.23], [118.88, 37.18], [118.90, 37.13], [118.93, 37.08], [118.95, 37.03], [118.97, 36.98], [118.99, 36.93], [119.00, 36.88], [119.02, 36.83], [119.05, 36.78], [119.08, 36.73], [119.10, 36.70], [119.12, 36.68], [119.15, 36.65], [119.18, 36.63], [119.20, 36.60], [119.22, 36.58]],
    distance: 200, speedLimit: 80
  },
  {
    id: 'r4', name: '滨州-淄博线', startName: '滨州化工园', endName: '淄博石化',
    points: [[117.10, 37.75], [117.15, 37.72], [117.20, 37.68], [117.25, 37.65], [117.30, 37.62], [117.35, 37.58], [117.40, 37.55], [117.45, 37.52], [117.50, 37.48], [117.55, 37.45], [117.60, 37.42], [117.65, 37.38], [117.70, 37.35], [117.75, 37.32], [117.80, 37.28], [117.85, 37.25], [117.88, 37.22], [117.90, 37.18], [117.92, 37.15], [117.95, 37.12], [117.98, 37.10], [118.00, 37.08], [118.02, 37.05]],
    distance: 180, speedLimit: 80
  },
  {
    id: 'r5', name: '东营-济南线', startName: '东营炼厂', endName: '济南炼厂',
    points: [[118.67, 37.43], [118.55, 37.40], [118.43, 37.37], [118.30, 37.35], [118.18, 37.32], [118.05, 37.30], [117.93, 37.27], [117.80, 37.25], [117.68, 37.22], [117.55, 37.20], [117.43, 37.17], [117.30, 37.15], [117.25, 37.12], [117.20, 37.10], [117.15, 37.08], [117.12, 37.05], [117.10, 37.02], [117.08, 36.98], [117.06, 36.95], [117.05, 36.92], [117.04, 36.88], [117.03, 36.85], [117.02, 36.82], [117.01, 36.78], [117.00, 36.75], [116.99, 36.72], [116.98, 36.68], [116.98, 36.65], [116.98, 36.62]],
    distance: 250, speedLimit: 80
  },
  {
    id: 'r6', name: '滨州-德州线', startName: '滨州港', endName: '德州化工园',
    points: [[117.10, 37.75], [117.05, 37.78], [117.00, 37.80], [116.95, 37.82], [116.90, 37.85], [116.85, 37.88], [116.80, 37.90], [116.75, 37.92], [116.70, 37.95], [116.65, 37.97], [116.60, 38.00], [116.55, 38.03], [116.50, 38.05], [116.48, 38.08], [116.45, 38.10], [116.42, 38.13], [116.40, 38.15], [116.38, 38.18], [116.35, 38.20], [116.32, 38.23], [116.30, 38.25], [116.28, 38.28], [116.25, 38.30], [116.22, 38.33], [116.20, 38.35], [116.18, 38.38], [116.15, 38.40], [116.12, 38.43], [116.10, 38.45], [116.08, 38.48], [116.05, 38.50]],
    distance: 300, speedLimit: 80
  },
]

const SURNAMES = ['张', '李', '王', '刘', '陈', '杨', '赵', '黄', '周', '吴', '徐', '孙', '胡', '朱', '高', '林', '何', '郭', '马', '罗', '梁', '宋', '郑', '谢', '韩', '唐', '冯', '于', '董', '萧']
const GIVEN_NAMES = ['建国', '伟', '强', '军', '明', '磊', '勇', '涛', '超', '刚', '志远', '海', '飞', '鹏', '浩', '文', '平', '龙', '辉', '峰', '亮', '东', '波', '彬', '鑫', '杰', '松', '博', '成', '天']

function randomName(): string {
  return SURNAMES[Math.floor(Math.random() * SURNAMES.length)] + GIVEN_NAMES[Math.floor(Math.random() * GIVEN_NAMES.length)]
}

function generatePlate(index: number): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  const prefix = '鲁E'
  const l1 = letters[Math.floor(Math.random() * letters.length)]
  const num = String(1000 + index * 37 + Math.floor(Math.random() * 100)).slice(1)
  return prefix + l1 + num
}

export function generateMockDrivers(count: number): Driver[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `d${i + 1}`,
    name: randomName(),
    workerId: `WH${String(10001 + i)}`,
    age: 28 + Math.floor(Math.random() * 25),
    driveYears: 2 + Math.floor(Math.random() * 18),
    qualification: Math.random() > 0.05,
    safetyScore: 60 + Math.floor(Math.random() * 40),
    behaviorVector: Array.from({ length: 6 }, () => 20 + Math.floor(Math.random() * 60)),
    memoryProgress: 10 + Math.floor(Math.random() * 90),
  }))
}

export function generateMockVehicles(count: number, drivers: Driver[], routes: Route[]): Vehicle[] {
  return Array.from({ length: count }, (_, i) => {
    const route = routes[i % routes.length]
    const driver = drivers[i % drivers.length]
    const progress = Math.random()
    const pointIdx = Math.floor(progress * (route.points.length - 1))
    const point = route.points[pointIdx]

    return {
      id: `v${i + 1}`,
      plate: generatePlate(i),
      vin: `LSGBL${String(10000000000000 + i * 1234567)}`,
      type: '危化品罐车',
      company: '昆仑物流',
      driverId: driver.id,
      status: VehicleStatus.Normal,
      lng: point[0],
      lat: point[1],
      speed: 40 + Math.random() * 40,
      direction: 90,
      cargo: CARGO_TYPES[i % CARGO_TYPES.length],
      cargoWeight: 15 + Math.floor(Math.random() * 25),
      routeId: route.id,
      routeProgress: progress,
      warningLevel: null,
      tankTemp: 35 + Math.random() * 20,
      tankPressure: 0.15 + Math.random() * 0.15,
      tankLevel: 30 + Math.random() * 60,
    }
  })
}
