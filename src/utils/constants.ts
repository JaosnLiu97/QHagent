export const WarningLevel = {
  L1: 1,
  L2: 2,
  L3: 3,
  L4: 4,
} as const
export type WarningLevel = typeof WarningLevel[keyof typeof WarningLevel]

export const WARNING_LEVEL_CONFIG = {
  [WarningLevel.L1]: { label: '提示', color: '#38bdf8', action: '屏幕提示', interval: [3000, 8000] },
  [WarningLevel.L2]: { label: '预警', color: '#facc15', action: '声光预警', interval: [15000, 30000] },
  [WarningLevel.L3]: { label: '警示', color: '#fb923c', action: '远程干预', interval: [45000, 90000] },
  [WarningLevel.L4]: { label: '报警', color: '#f43f5e', action: '应急联动', interval: [180000, 300000] },
}

export const VehicleStatus = {
  Normal: 'normal',
  Warning: 'warning',
  Danger: 'danger',
  Offline: 'offline',
  Loading: 'loading',
  Unloading: 'unloading',
  Parked: 'parked',
} as const
export type VehicleStatus = typeof VehicleStatus[keyof typeof VehicleStatus]

export const VEHICLE_STATUS_CONFIG = {
  [VehicleStatus.Normal]: { label: '正常行驶', color: '#22c55e' },
  [VehicleStatus.Warning]: { label: '预警中', color: '#facc15' },
  [VehicleStatus.Danger]: { label: '高风险', color: '#f43f5e' },
  [VehicleStatus.Offline]: { label: '离线', color: '#64748b' },
  [VehicleStatus.Loading]: { label: '装货中', color: '#38bdf8' },
  [VehicleStatus.Unloading]: { label: '卸货中', color: '#a78bfa' },
  [VehicleStatus.Parked]: { label: '停靠中', color: '#64748b' },
}

export const WARNING_TYPES = [
  { type: 'environment', desc: '进入环境敏感区域，请谨慎驾驶', level: WarningLevel.L1, source: '环境' },
  { type: 'road', desc: '前方高风险路段，建议降低车速', level: WarningLevel.L2, source: '道路' },
  { type: 'driver', desc: '驾驶员疲劳并存在急加减速风险', level: WarningLevel.L3, source: 'DMS/ADAS' },
  { type: 'emergency', desc: '碰撞与泄漏风险升高，启动应急联动', level: WarningLevel.L4, source: '智能体' },
]

export const AGENT_DECISIONS = [
  { perception: '人车货路环五维数据正常，车辆贴合规划路线', judgment: '运输状态正常', confidence: 0.96, action: '持续监测' },
  { perception: '车辆接近水源地缓冲区，夜间光照不足', judgment: '环境敏感提示', confidence: 0.88, action: '车端屏幕提示谨慎驾驶' },
  { perception: '前方施工合流叠加历史事故黑点，交通流速下降', judgment: '前方高风险路段', confidence: 0.91, action: '触发声光预警并上报云端' },
  { perception: '疲劳、频繁变道、长下坡、浓雾多因子耦合', judgment: '高碰撞风险', confidence: 0.93, action: '远程押运员语音干预' },
  { perception: '急刹、方向突变、罐体压力升高，周边为保护区', judgment: '事故/泄漏风险', confidence: 0.97, action: '启动应急预案并联动公安、消防、环保' },
]

export const PRE_DEPARTURE_STEPS = [
  { id: 1, name: '身份核验', desc: '驾驶员与押运任务身份一致' },
  { id: 2, name: '资质校验', desc: '从业资格证、驾驶证和车辆资质有效' },
  { id: 3, name: '运单匹配', desc: '电子运单与车辆、货物、路线匹配' },
  { id: 4, name: '车辆检查', desc: '车载终端、报警按钮、传感器在线' },
  { id: 5, name: '准入判定', desc: '综合评估后允许发车' },
]

export const CARGO_TYPES = ['液化石油气', '汽油', '柴油', '甲醇', '液氨', '苯类溶剂', '腐蚀品']

export const DRIVER_BEHAVIOR_DIMS = ['操作平稳', '转向稳定', '跟车安全', '速度稳定', '精力状态', '合规记录']
