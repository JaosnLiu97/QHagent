<template>
  <div class="tech-panel main-map animate-fade-in" style="animation-delay: 0.2s">
    <div class="panel-title command-title">
      <span>智能押运一张图</span>
      <div class="mode-tabs">
        <button
          v-for="mode in mapModes"
          :key="mode"
          class="mode-tab"
          :class="{ active: activeMapMode === mode }"
          @click="activeMapMode = mode"
        >
          {{ mode }}
        </button>
      </div>
      <div class="map-controls">
        <button class="ctrl-btn" :class="{ active: showRoadLabels }" @click="showRoadLabels = !showRoadLabels">路网</button>
        <button class="ctrl-btn" :class="{ active: showRiskLayers }" @click="showRiskLayers = !showRiskLayers">风险</button>
        <button class="ctrl-btn" :class="{ active: showHistory }" @click="showHistory = !showHistory">轨迹</button>
        <button class="ctrl-btn" :class="{ active: showHeat }" @click="showHeat = !showHeat">热力</button>
      </div>
    </div>

    <div class="panel-body map-body">
      <div class="gis-map command-map">
        <div class="tile-layer" aria-hidden="true">
          <img
            v-for="tile in mapTiles"
            :key="tile.key"
            class="map-tile"
            :src="tile.url"
            :style="tile.style"
            alt=""
            draggable="false"
          >
        </div>
        <div class="map-shade" aria-hidden="true"></div>
        <div class="map-grid" aria-hidden="true"></div>

        <div class="map-source">
          {{ sceneMap.title }} | {{ sampleOverview.pointCount }}点真实轨迹 | {{ activeMapMode }}
        </div>

        <div class="map-tools" aria-hidden="true">
          <button>+</button>
          <button>-</button>
          <button>⌖</button>
        </div>

        <button class="sidebar-toggle toggle-left" @click="leftCollapsed = !leftCollapsed">
          {{ leftCollapsed ? '>' : '<' }}
        </button>
        <button class="sidebar-toggle toggle-right" @click="rightCollapsed = !rightCollapsed">
          {{ rightCollapsed ? '<' : '>' }}
        </button>

        <aside class="map-sidebar map-left" :class="{ collapsed: leftCollapsed }">
          <div class="sidebar-title">
            <span>监管对象</span>
            <b>{{ sampleOverview.plate }}</b>
          </div>
          <div class="search-strip">
            <span>真实轨迹</span>
            <strong>{{ sampleOverview.distanceKm }} km</strong>
          </div>
          <div class="metric-grid">
            <div><span>轨迹点</span><b>{{ sampleOverview.pointCount }}</b></div>
            <div><span>均速</span><b>{{ sampleOverview.avgMovingSpeed }}</b></div>
            <div><span>最高</span><b>{{ sampleOverview.maxSpeed }}</b></div>
            <div><span>停车</span><b>{{ sampleOverview.stopCount }}</b></div>
          </div>
          <div class="sidebar-section">
            <div class="section-label">风险场景落点</div>
            <button
              v-for="risk in sceneMap.riskPoints.length ? sceneMap.riskPoints : allRiskPoints"
              :key="risk.id"
              class="risk-card"
              :class="`risk-${risk.level}`"
            >
              <i>L{{ risk.level }}</i>
              <span>
                <b>{{ risk.name }}</b>
                <em>{{ risk.desc }}</em>
              </span>
            </button>
          </div>
        </aside>

        <svg class="gis-layer route-layer" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polyline :points="linePoints(mainRoute?.points || [])" class="route-shadow" />
          <polyline :points="linePoints(mainRoute?.points || [])" class="planned-route" />
          <polyline
            v-for="segment in trafficSegments"
            :key="segment.key"
            :points="linePoints(segment.points)"
            class="traffic-segment"
            :class="`traffic-${segment.level}`"
          />
          <polyline v-if="showHistory" :points="linePoints(historyPoints)" class="history-route" />
        </svg>

        <div class="road-labels" v-if="showRoadLabels">
          <span
            v-for="label in sceneMap.labels"
            :key="label.text"
            class="road-tag"
            :class="label.kind || 'area'"
            :style="pointStyle(label.point)"
          >
            {{ label.text }}
          </span>
        </div>

        <div class="heat-layer" v-if="showHeat">
          <span
            v-for="point in heatPoints"
            :key="point.key"
            class="heat-pulse"
            :style="pointStyle(point.point)"
          />
        </div>

        <div class="sample-node-layer" v-if="showHistory">
          <span
            v-for="node in sampleNodes"
            :key="node.index"
            class="sample-node"
            :class="`traffic-${speedLevel(node.speed)}`"
            :style="pointStyle([node.lng, node.lat])"
          />
        </div>

        <div class="risk-layer" v-if="showRiskLayers">
          <div
            v-for="risk in riskPoints"
            :key="risk.id"
            class="risk-node"
            :class="`risk-${risk.level}`"
            :style="pointStyle(risk.point)"
          >
            <b>{{ risk.level }}</b>
            <span>{{ risk.name }}</span>
          </div>
        </div>

        <button
          v-for="vehicle in visibleVehicles"
          :key="vehicle.id"
          class="vehicle-marker"
          :class="vehicleClass(vehicle)"
          :style="pointStyle([vehicle.lng, vehicle.lat])"
          @click="selectVehicle(vehicle.id)"
        >
          <span>{{ vehicle.plate }}</span>
          <b>{{ Math.round(vehicle.speed) }} km/h</b>
        </button>

        <div class="route-card">
          <div>
            <strong>{{ mainRoute?.name }}</strong>
            <span>{{ mainRoute?.corridor }} | {{ currentSample?.time }}</span>
          </div>
          <i :class="vehicleClass(mainVehicle)">{{ mainVehicle ? getStatusLabel(mainVehicle.status) : '待命' }}</i>
        </div>

        <aside class="map-sidebar map-right" :class="{ collapsed: rightCollapsed }">
          <div class="sidebar-title">
            <span>车辆态势</span>
            <b>{{ mainVehicle?.plate || sampleOverview.plate }}</b>
          </div>
          <div class="vehicle-live-card">
            <div>
              <span>当前位置</span>
              <b>{{ currentSample?.location || '轨迹回放中' }}</b>
            </div>
            <div class="vehicle-kpis">
              <span><b>{{ Math.round(mainVehicle?.speed || 0) }}</b>km/h</span>
              <span><b>{{ (mainVehicle?.tankPressure || 0).toFixed(2) }}</b>MPa</span>
              <span><b>{{ (mainVehicle?.tankTemp || 0).toFixed(1) }}</b>C</span>
            </div>
          </div>

          <div class="speed-card">
            <div class="section-label">真实速度曲线</div>
            <div class="speed-bars">
              <span
                v-for="bar in speedBars"
                :key="bar.key"
                :class="`traffic-${bar.level}`"
                :style="{ height: `${bar.height}%` }"
              />
            </div>
            <div class="speed-legend">
              <span>0</span>
              <span>{{ sampleOverview.maxSpeed }} km/h</span>
            </div>
          </div>

          <div class="sidebar-section">
            <div class="section-label">超速报警样本 {{ overspeedOverview.count }}</div>
            <div class="overspeed-list">
              <div v-for="alert in topOverspeedAlerts" :key="alert.id" class="overspeed-item">
                <span>{{ alert.plate }}</span>
                <b>{{ alert.startSpeed }} km/h</b>
                <em>{{ alert.location }}</em>
              </div>
            </div>
          </div>
        </aside>

        <div class="mile-panel">
          <div class="mile-bar">
            <div class="mile-fill" :style="{ width: `${Math.round(state.demoProgress * 100)}%` }"></div>
          </div>
          <div class="mile-meta">
            <span>{{ sampleOverview.startTime }}</span>
            <b>{{ Math.round(state.demoProgress * 100) }}%</b>
            <span>{{ sampleOverview.endTime }}</span>
          </div>
        </div>

        <ScenarioControl embedded />

        <transition name="popup">
          <div class="vehicle-popup" v-if="selectedVehicle">
            <div class="popup-header">
              <span class="popup-plate">{{ selectedVehicle.plate }}</span>
              <span class="popup-status" :class="vehicleClass(selectedVehicle)">
                {{ getStatusLabel(selectedVehicle.status) }}
              </span>
              <button class="popup-close" @click="closePopup">x</button>
            </div>
            <div class="popup-route">{{ selectedRoute?.name }} | {{ selectedRoute?.distance }} km</div>
            <div class="popup-body">
              <div class="popup-section-title">人车货路环风险因子</div>
              <div class="popup-row" :class="{ hot: factorHot('人') }"><span>人</span><span>{{ state.activeScenario.driverState }}</span></div>
              <div class="popup-row" :class="{ hot: factorHot('车') }"><span>车</span><span>{{ Math.round(selectedVehicle.speed) }} km/h / {{ state.activeScenario.vehicleState }}</span></div>
              <div class="popup-row" :class="{ hot: factorHot('货') }"><span>货</span><span>{{ selectedVehicle.tankPressure.toFixed(2) }} MPa / {{ selectedVehicle.tankTemp.toFixed(1) }} C</span></div>
              <div class="popup-row" :class="{ hot: factorHot('路') }"><span>路</span><span>{{ state.activeScenario.roadState }}</span></div>
              <div class="popup-row" :class="{ hot: factorHot('环') }"><span>环</span><span>{{ state.activeScenario.envState }}</span></div>
            </div>
          </div>
        </transition>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import ScenarioControl from '../scenario/ScenarioControl.vue'
import { sceneMapFor } from '../../data/demo-map-data'
import {
  SAMPLE_OVERSPEED_ALERTS,
  SAMPLE_OVERSPEED_OVERVIEW,
  SAMPLE_ROUTE_RISK_POINTS,
  SAMPLE_TRACK_OVERVIEW,
  SAMPLE_TRACK_POINTS,
} from '../../data/sample-telemetry'
import { useSimulator } from '../../data/simulator'
import type { Vehicle } from '../../data/types'
import { VehicleStatus, VEHICLE_STATUS_CONFIG } from '../../utils/constants'
import { createAmapTiles, projectLngLat } from '../../utils/map-tiles'

const { state, selectVehicle } = useSimulator()
const mapModes = ['实时轨迹', '超速报警', '临停监护', '应急联动']
const activeMapMode = ref(mapModes[0])
const showRoadLabels = ref(true)
const showRiskLayers = ref(true)
const showHistory = ref(true)
const showHeat = ref(true)
const leftCollapsed = ref(false)
const rightCollapsed = ref(false)

const sampleOverview = SAMPLE_TRACK_OVERVIEW
const overspeedOverview = SAMPLE_OVERSPEED_OVERVIEW
const allRiskPoints = SAMPLE_ROUTE_RISK_POINTS

const sceneMap = computed(() => sceneMapFor(state.activeScenario.id))
const mapTiles = computed(() => createAmapTiles(sceneMap.value.bounds, sceneMap.value.zoom))

const mainRoute = computed(() => sceneMap.value.route)
const mainVehicle = computed(() => state.vehicles[0])
const visibleVehicles = computed(() => state.vehicles.filter(vehicle => isInBounds([vehicle.lng, vehicle.lat])))

const selectedVehicle = computed(() => {
  if (!state.selectedVehicleId) return mainVehicle.value
  return state.vehicles.find(v => v.id === state.selectedVehicleId) || mainVehicle.value
})

const selectedRoute = computed(() => {
  if (!selectedVehicle.value) return mainRoute.value
  if (selectedVehicle.value.id === 'v1') return mainRoute.value
  return state.routes.find(route => route.id === selectedVehicle.value?.routeId) || mainRoute.value
})

const currentSample = computed(() => {
  const index = Math.min(SAMPLE_TRACK_POINTS.length - 1, Math.max(0, Math.floor(state.demoProgress * (SAMPLE_TRACK_POINTS.length - 1))))
  return SAMPLE_TRACK_POINTS[index]
})

const historyPoints = computed(() => {
  const route = mainRoute.value
  if (!route) return []
  const progressIndex = Math.floor((route.points.length - 1) * state.demoProgress)
  return route.points.slice(0, Math.max(2, progressIndex + 1))
})

const trafficSegments = computed(() => {
  return SAMPLE_TRACK_POINTS.slice(1).map((point, index) => {
    const from = SAMPLE_TRACK_POINTS[index]
    return {
      key: `${from.index}-${point.index}`,
      points: [[from.lng, from.lat], [point.lng, point.lat]] as [number, number][],
      level: speedLevel(point.speed),
    }
  })
})

const heatPoints = computed(() => {
  return SAMPLE_TRACK_POINTS
    .filter((_, index) => index % 14 === 0)
    .map(point => ({ key: `h-${point.index}`, point: [point.lng, point.lat] as [number, number] }))
})

const sampleNodes = computed(() => SAMPLE_TRACK_POINTS.filter((_, index) => index % 10 === 0))

const riskPoints = computed(() => {
  return sceneMap.value.riskPoints.length ? sceneMap.value.riskPoints : allRiskPoints
})

const speedBars = computed(() => {
  const max = Math.max(1, sampleOverview.maxSpeed)
  return SAMPLE_TRACK_POINTS
    .filter((_, index) => index % 4 === 0)
    .map(point => ({
      key: point.index,
      height: Math.max(7, Math.round((point.speed / max) * 100)),
      level: speedLevel(point.speed),
    }))
})

const topOverspeedAlerts = computed(() => {
  return [...SAMPLE_OVERSPEED_ALERTS].sort((a, b) => b.startSpeed - a.startSpeed).slice(0, 5)
})

function pointStyle(point: [number, number]) {
  return projectLngLat(sceneMap.value.bounds, point, sceneMap.value.zoom)
}

function isInBounds(point: [number, number]) {
  const bounds = sceneMap.value.bounds
  return point[0] >= bounds.minLng
    && point[0] <= bounds.maxLng
    && point[1] >= bounds.minLat
    && point[1] <= bounds.maxLat
}

function linePoints(points: [number, number][]) {
  return points
    .map(point => {
      const style = pointStyle(point)
      return `${Number.parseFloat(style.left).toFixed(3)},${Number.parseFloat(style.top).toFixed(3)}`
    })
    .join(' ')
}

function vehicleClass(vehicle: Vehicle | null | undefined) {
  if (!vehicle) return 'level-0'
  if (vehicle.warningLevel === 4) return 'level-4'
  if (vehicle.warningLevel === 3) return 'level-3'
  if (vehicle.warningLevel === 2) return 'level-2'
  if (vehicle.warningLevel === 1) return 'level-1'
  if (vehicle.status === VehicleStatus.Parked) return 'parked'
  return 'level-0'
}

function getStatusLabel(status: VehicleStatus) {
  return VEHICLE_STATUS_CONFIG[status]?.label || '未知'
}

function speedLevel(speed: number) {
  if (speed <= 5) return 'stop'
  if (speed < 35) return 'slow'
  if (speed >= 54) return 'fast'
  return 'smooth'
}

function factorHot(name: '人' | '车' | '货' | '路' | '环') {
  const hotMap: Record<number, string[]> = {
    1: [],
    2: ['环'],
    3: ['路', '环'],
    4: ['人', '车', '路', '环'],
    5: ['人', '车', '货', '路', '环'],
  }
  return hotMap[state.activeScenario.id]?.includes(name)
}

function closePopup() {
  selectVehicle(null)
}
</script>

<style scoped>
.main-map { height: 100%; display: flex; flex-direction: column; }
.command-title { min-height: 34px; }
.mode-tabs {
  margin-left: 10px;
  display: flex;
  gap: 5px;
}
.mode-tab,
.ctrl-btn {
  border-radius: 4px;
  border: 1px solid rgba(56,189,248,0.26);
  background: rgba(8,13,24,0.56);
  color: #9fb3c8;
  cursor: pointer;
}
.mode-tab {
  padding: 4px 9px;
  font-size: 11px;
}
.mode-tab.active {
  background: rgba(34,197,94,0.18);
  border-color: rgba(34,197,94,0.72);
  color: #bbf7d0;
}
.map-controls { margin-left: auto; display: flex; gap: 6px; }
.ctrl-btn {
  font-size: 10px;
  padding: 3px 9px;
}
.ctrl-btn.active { background: rgba(56,189,248,0.16); border-color: #38bdf8; color: #e0f2fe; }
.map-body { position: relative; display: flex; flex-direction: column; }
.gis-map {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  border-radius: 8px;
  background:
    linear-gradient(135deg, #071322, #0b1827 48%, #07111c),
    repeating-linear-gradient(90deg, rgba(56,189,248,0.08) 0 1px, transparent 1px 78px),
    repeating-linear-gradient(0deg, rgba(56,189,248,0.05) 0 1px, transparent 1px 74px);
  box-shadow: inset 0 0 0 1px rgba(56,189,248,0.26), inset 0 0 78px rgba(2,6,23,0.38);
}
.tile-layer {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  filter: saturate(0.65) contrast(1.15) brightness(0.56) hue-rotate(168deg);
  opacity: 0.88;
}
.map-tile {
  position: absolute;
  object-fit: cover;
  user-select: none;
  display: block;
  max-width: none;
}
.map-shade {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background:
    linear-gradient(90deg, rgba(4,16,29,0.66), rgba(4,16,29,0.08) 28%, rgba(4,16,29,0.10) 70%, rgba(4,16,29,0.72)),
    linear-gradient(180deg, rgba(2,6,23,0.38), rgba(2,6,23,0.04) 34%, rgba(2,6,23,0.46));
}
.map-grid {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
  background:
    repeating-linear-gradient(90deg, rgba(125,211,252,0.04) 0 1px, transparent 1px 90px),
    repeating-linear-gradient(0deg, rgba(125,211,252,0.03) 0 1px, transparent 1px 90px);
  mix-blend-mode: screen;
}
.gis-map::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 25;
  pointer-events: none;
  background: linear-gradient(180deg, rgba(2,6,23,0), rgba(2,6,23,0.12));
}
.map-source {
  position: absolute;
  top: 10px;
  right: 58px;
  z-index: 15;
  color: rgba(226,232,240,0.90);
  font-size: 11px;
  padding: 4px 8px;
  border-radius: 4px;
  background: rgba(4,16,29,0.74);
  border: 1px solid rgba(148,163,184,0.18);
}
.map-tools {
  position: absolute;
  top: 46px;
  left: 306px;
  z-index: 16;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid rgba(148,163,184,0.22);
  border-radius: 4px;
}
.map-tools button {
  width: 28px;
  height: 28px;
  border: 0;
  border-bottom: 1px solid rgba(148,163,184,0.16);
  background: rgba(5,18,34,0.86);
  color: #dbeafe;
  font-weight: 800;
}
.map-tools button:last-child { border-bottom: 0; }
.sidebar-toggle {
  position: absolute;
  top: 50%;
  z-index: 18;
  width: 24px;
  height: 54px;
  border: 1px solid rgba(56,189,248,0.32);
  background: rgba(5,18,34,0.88);
  color: #38bdf8;
  cursor: pointer;
}
.toggle-left { left: 270px; border-radius: 0 8px 8px 0; }
.toggle-right { right: 270px; border-radius: 8px 0 0 8px; }
.map-sidebar {
  position: absolute;
  top: 12px;
  bottom: 126px;
  z-index: 17;
  width: 270px;
  border: 1px solid rgba(56,189,248,0.22);
  background: linear-gradient(180deg, rgba(5,18,34,0.91), rgba(7,10,18,0.88));
  box-shadow: 0 14px 34px rgba(0,0,0,0.28);
  backdrop-filter: blur(10px);
  overflow: hidden;
  transition: transform 0.25s ease;
}
.map-left { left: 12px; border-radius: 8px; padding: 12px; }
.map-right { right: 12px; border-radius: 8px; padding: 12px; }
.map-left.collapsed { transform: translateX(-296px); }
.map-right.collapsed { transform: translateX(296px); }
.map-left.collapsed + .route-layer,
.map-right.collapsed { pointer-events: none; }
.sidebar-title {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
  padding-bottom: 9px;
  border-bottom: 1px solid rgba(148,163,184,0.14);
}
.sidebar-title span { color: #94a3b8; font-size: 11px; }
.sidebar-title b { color: #f8fafc; font-size: 17px; font-family: 'Share Tech Mono', monospace; }
.search-strip {
  margin-top: 10px;
  display: flex;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  border: 1px solid rgba(56,189,248,0.20);
  border-radius: 6px;
  background: rgba(2,8,23,0.46);
  font-size: 12px;
}
.search-strip span { color: #dbeafe; }
.search-strip strong { color: #38bdf8; }
.metric-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
  margin-top: 10px;
}
.metric-grid div {
  min-width: 0;
  padding: 8px 4px;
  border-radius: 5px;
  background: rgba(255,255,255,0.035);
  border: 1px solid rgba(148,163,184,0.12);
  text-align: center;
}
.metric-grid span,
.metric-grid b { display: block; line-height: 1.2; }
.metric-grid span { color: #8fb3cf; font-size: 10px; }
.metric-grid b { margin-top: 4px; color: #f8fafc; font-size: 15px; font-family: 'Share Tech Mono', monospace; }
.sidebar-section { margin-top: 13px; }
.section-label {
  color: #38bdf8;
  font-size: 11px;
  font-weight: 800;
  margin-bottom: 7px;
}
.risk-card {
  width: 100%;
  display: grid;
  grid-template-columns: 34px 1fr;
  gap: 8px;
  align-items: start;
  margin-bottom: 7px;
  padding: 8px;
  border: 1px solid rgba(148,163,184,0.16);
  border-radius: 6px;
  background: rgba(2,8,23,0.38);
  text-align: left;
  cursor: pointer;
}
.risk-card i {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  font-style: normal;
  font-weight: 900;
  color: #06111f;
}
.risk-card span { min-width: 0; }
.risk-card b,
.risk-card em {
  display: block;
  line-height: 1.35;
}
.risk-card b { color: #f8fafc; font-size: 12px; }
.risk-card em {
  margin-top: 3px;
  color: #9fb3c8;
  font-size: 10px;
  font-style: normal;
}
.gis-layer { position: absolute; inset: 0; width: 100%; height: 100%; }
.route-layer { z-index: 6; pointer-events: none; }
.planned-route {
  fill: none;
  stroke: rgba(37,168,255,0.36);
  stroke-width: 1.2;
  stroke-linecap: round;
  stroke-linejoin: round;
  vector-effect: non-scaling-stroke;
}
.route-shadow {
  fill: none;
  stroke: rgba(2,8,23,0.82);
  stroke-width: 7;
  stroke-linecap: round;
  stroke-linejoin: round;
  vector-effect: non-scaling-stroke;
}
.traffic-segment,
.history-route {
  fill: none;
  stroke-width: 3.4;
  stroke-linecap: round;
  stroke-linejoin: round;
  vector-effect: non-scaling-stroke;
}
.history-route {
  stroke: #22c55e;
  stroke-width: 4.6;
  filter: drop-shadow(0 0 10px rgba(34,197,94,0.9));
}
.traffic-smooth { color: #22c55e; stroke: #22c55e; background: #22c55e; }
.traffic-slow { color: #facc15; stroke: #facc15; background: #facc15; }
.traffic-fast { color: #fb923c; stroke: #fb923c; background: #fb923c; }
.traffic-stop { color: #94a3b8; stroke: #94a3b8; background: #94a3b8; }
.road-tag {
  position: absolute;
  z-index: 9;
  padding: 3px 7px;
  border-radius: 4px;
  background: rgba(4,16,29,0.74);
  border: 1px solid rgba(148,163,184,0.18);
  color: #f8fafc;
  font-size: 11px;
  text-shadow: 0 1px 2px rgba(0,0,0,0.55);
  pointer-events: none;
  transform: translate(-50%, -50%);
}
.road-tag.road { color: #fde68a; border-color: rgba(250,204,21,0.28); }
.road-tag.water { color: #7dd3fc; border-color: rgba(125,211,252,0.32); }
.road-tag.area { color: #e0f2fe; }
.road-tag.risk { color: #fed7aa; border-color: rgba(251,146,60,0.36); }
.heat-layer,
.risk-layer,
.sample-node-layer { position: absolute; inset: 0; pointer-events: none; }
.heat-layer { z-index: 5; }
.heat-pulse {
  position: absolute;
  width: 74px;
  height: 74px;
  margin-left: -37px;
  margin-top: -37px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(34,197,94,0.32), rgba(56,189,248,0.12) 43%, transparent 72%);
  mix-blend-mode: screen;
}
.sample-node-layer { z-index: 8; }
.sample-node {
  position: absolute;
  width: 8px;
  height: 8px;
  margin-left: -4px;
  margin-top: -4px;
  border-radius: 50%;
  box-shadow: 0 0 10px currentColor;
}
.risk-layer { z-index: 10; }
.risk-node {
  position: absolute;
  transform: translate(-50%, -50%);
  display: flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}
.risk-node b {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 12px;
  border: 2px solid rgba(255,255,255,0.94);
}
.risk-node span {
  padding: 4px 8px;
  border-radius: 4px;
  background: rgba(8,13,24,0.88);
  border: 1px solid rgba(148,163,184,0.22);
  color: #f8fafc;
  font-size: 11px;
}
.risk-1 b,
.risk-card.risk-1 i { background: #38bdf8; box-shadow: 0 0 14px #38bdf8; }
.risk-2 b,
.risk-card.risk-2 i { background: #facc15; box-shadow: 0 0 14px #facc15; }
.risk-3 b,
.risk-card.risk-3 i { background: #fb923c; box-shadow: 0 0 16px #fb923c; }
.risk-4 b,
.risk-card.risk-4 i { background: #f43f5e; color: #fff; box-shadow: 0 0 20px #f43f5e; }
.vehicle-marker {
  position: absolute;
  z-index: 12;
  transform: translate(-50%, -50%);
  border: 1px solid rgba(255,255,255,0.86);
  border-radius: 18px;
  padding: 6px 10px;
  font-size: 10px;
  font-weight: 800;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  box-shadow: 0 0 16px currentColor;
}
.vehicle-marker span { line-height: 1.1; color: #07111f; }
.vehicle-marker b { font-family: 'Share Tech Mono', monospace; font-size: 9px; font-weight: 700; color: #07111f; }
.level-0 { background: #22c55e; color: #22c55e; }
.level-1 { background: #38bdf8; color: #38bdf8; }
.level-2 { background: #facc15; color: #facc15; }
.level-3 { background: #fb923c; color: #fb923c; }
.level-4 { background: #f43f5e; color: #f43f5e; }
.parked { background: #94a3b8; color: #94a3b8; }
.route-card {
  position: absolute;
  left: 302px;
  top: 14px;
  z-index: 14;
  display: flex;
  align-items: flex-start;
  gap: 14px;
  max-width: min(430px, calc(100% - 630px));
  padding: 10px 13px;
  border-radius: 8px;
  background: rgba(4,16,29,0.78);
  border: 1px solid rgba(56,189,248,0.25);
  box-shadow: 0 12px 24px rgba(0,0,0,0.20);
}
.route-card strong { display: block; color: #f8fafc; font-size: 17px; line-height: 1.2; }
.route-card span { display: block; margin-top: 4px; color: #38bdf8; font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.route-card i {
  font-style: normal;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 800;
  color: #07111f;
  white-space: nowrap;
}
.vehicle-live-card {
  margin-top: 10px;
  padding: 10px;
  border: 1px solid rgba(56,189,248,0.16);
  border-radius: 6px;
  background: rgba(2,8,23,0.42);
}
.vehicle-live-card span,
.vehicle-live-card b { display: block; line-height: 1.35; }
.vehicle-live-card span { color: #94a3b8; font-size: 10px; }
.vehicle-live-card b { margin-top: 4px; color: #dbeafe; font-size: 11px; font-weight: 500; max-height: 44px; overflow: hidden; }
.vehicle-kpis {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
  margin-top: 10px;
}
.vehicle-kpis span {
  padding: 7px 4px;
  border-radius: 5px;
  background: rgba(255,255,255,0.035);
  color: #8fb3cf;
  text-align: center;
}
.vehicle-kpis b {
  display: inline;
  margin: 0 2px 0 0;
  color: #f8fafc;
  font-family: 'Share Tech Mono', monospace;
  font-size: 16px;
}
.speed-card {
  margin-top: 12px;
}
.speed-bars {
  height: 86px;
  display: flex;
  align-items: end;
  gap: 2px;
  padding: 8px;
  border-radius: 6px;
  border: 1px solid rgba(148,163,184,0.14);
  background: rgba(2,8,23,0.36);
}
.speed-bars span {
  flex: 1;
  min-width: 2px;
  border-radius: 2px 2px 0 0;
  box-shadow: 0 0 8px currentColor;
}
.speed-legend {
  display: flex;
  justify-content: space-between;
  margin-top: 5px;
  color: #94a3b8;
  font-size: 10px;
}
.overspeed-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.overspeed-item {
  display: grid;
  grid-template-columns: 72px 78px 1fr;
  gap: 6px;
  align-items: center;
  min-width: 0;
  padding: 7px;
  border-radius: 5px;
  background: rgba(239,68,68,0.08);
  border-left: 3px solid #f43f5e;
  font-size: 10px;
}
.overspeed-item span { color: #f8fafc; font-weight: 800; white-space: nowrap; }
.overspeed-item b { color: #fecaca; font-family: 'Share Tech Mono', monospace; }
.overspeed-item em { color: #9fb3c8; font-style: normal; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mile-panel {
  position: absolute;
  left: 302px;
  right: 302px;
  bottom: 112px;
  z-index: 14;
  padding: 8px 10px;
  border: 1px solid rgba(56,189,248,0.20);
  border-radius: 8px;
  background: rgba(4,16,29,0.76);
}
.mile-bar { height: 6px; border-radius: 4px; background: rgba(148,163,184,0.22); overflow: hidden; }
.mile-fill { height: 100%; border-radius: 4px; background: linear-gradient(90deg, #38bdf8, #22c55e, #facc15); transition: width 1s ease; }
.mile-meta { display: flex; justify-content: space-between; margin-top: 5px; color: #dbeafe; font-size: 10px; }
.mile-meta b { color: #38bdf8; font-family: 'Share Tech Mono', monospace; }
.vehicle-popup {
  position: absolute;
  top: auto;
  right: 302px;
  bottom: 194px;
  z-index: 16;
  background: rgba(8,13,24,0.88);
  border: 1px solid rgba(56,189,248,0.65);
  border-radius: 8px;
  padding: 10px 12px;
  width: min(310px, 30vw);
  min-width: 260px;
  max-width: 320px;
  box-shadow: 0 12px 28px rgba(0,0,0,0.32);
  backdrop-filter: blur(8px);
}
.command-map :deep(.scenario-control.embedded) {
  left: 282px;
  right: 282px;
}
.popup-header { display: flex; align-items: center; gap: 8px; margin-bottom: 5px; }
.popup-plate { font-size: 16px; font-weight: 800; color: #f8fafc; font-family: 'Share Tech Mono', monospace; flex: 1; }
.popup-status { font-size: 11px; padding: 2px 7px; border-radius: 4px; color: #07111f; }
.popup-close { cursor: pointer; color: #94a3b8; font-size: 14px; border: 0; background: transparent; }
.popup-route { color: #38bdf8; font-size: 11px; margin-bottom: 8px; padding-bottom: 7px; border-bottom: 1px solid rgba(148,163,184,0.18); }
.popup-body { display: flex; flex-direction: column; gap: 5px; }
.popup-section-title { font-size: 10px; color: #38bdf8; }
.popup-row { display: grid; grid-template-columns: 24px 1fr; gap: 7px; font-size: 10px; line-height: 1.35; }
.popup-row span:first-child { color: #94a3b8; }
.popup-row span:last-child { color: #e2e8f0; }
.popup-row.hot {
  padding: 4px 6px;
  margin-left: -6px;
  border-radius: 4px;
  background: rgba(251,146,60,0.13);
  border: 1px solid rgba(251,146,60,0.32);
}
.popup-row.hot span:first-child,
.popup-row.hot span:last-child { color: #fed7aa; font-weight: 700; }
.popup-enter-active { transition: all 0.3s ease; }
.popup-leave-active { transition: all 0.2s ease; }
.popup-enter-from, .popup-leave-to { opacity: 0; transform: translateY(-10px); }
@media (max-width: 1350px) {
  .map-sidebar,
  .sidebar-toggle {
    display: none;
  }
  .route-card {
    left: 14px;
    max-width: min(430px, calc(100% - 120px));
  }
  .mile-panel {
    left: 14px;
    right: 14px;
  }
  .vehicle-popup {
    right: 16px;
  }
  .map-tools {
    left: 14px;
  }
  .command-map :deep(.scenario-control.embedded) {
    left: 14px;
    right: 14px;
  }
}
</style>
