<template>
  <div class="terminal-map">
    <div class="nav-map" v-if="vehicle && route">
      <div ref="mapRef" class="terminal-leaflet"></div>

      <div class="turn-banner" :class="`level-${state.activeScenario.id}`">
        <div class="turn-icon">{{ turnIcon }}</div>
        <div class="turn-text">
          <span>{{ navInstruction.primary }}</span>
          <b>{{ navInstruction.secondary }}</b>
        </div>
        <div class="nav-speed">
          <b>{{ Math.round(vehicle.speed) }}</b>
          <i>km/h</i>
        </div>
      </div>

      <div class="nav-legend">
        <span><i class="planned"></i>规划路线</span>
        <span><i class="actual"></i>当前轨迹</span>
        <span><i class="risk"></i>风险点</span>
      </div>

      <div class="lane-card">
        <span>建议动作</span>
        <div class="lane-actions">
          <b :class="{ active: state.activeScenario.id <= 2 }">保持直行</b>
          <b :class="{ active: state.activeScenario.id === 3 }">提前减速</b>
          <b :class="{ active: state.activeScenario.id >= 4 }">远程介入</b>
        </div>
      </div>

      <div class="route-info">
        <div class="route-labels">
          <span>{{ route.startName }}</span>
          <strong>{{ (vehicle.routeProgress * 100).toFixed(1) }}%</strong>
          <span>{{ route.endName }}</span>
        </div>
        <div class="route-bar">
          <div class="route-fill" :style="{ width: (vehicle.routeProgress * 100) + '%' }"></div>
          <div class="route-dot" :style="{ left: (vehicle.routeProgress * 100) + '%' }"></div>
        </div>
        <p>{{ state.activeScenario.action }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import L from 'leaflet'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { sceneMapFor } from '../../data/demo-map-data'
import { useSimulator } from '../../data/simulator'

const { state } = useSimulator()
const mapRef = ref<HTMLDivElement | null>(null)
let map: L.Map | null = null
let baseRouteLayer: L.LayerGroup | null = null
let historyLayer: L.LayerGroup | null = null
let riskLayer: L.LayerGroup | null = null
let vehicleLayer: L.LayerGroup | null = null
let userMoved = false

const sceneMap = computed(() => sceneMapFor(state.activeScenario.id))
const vehicle = computed(() => state.vehicles.find(v => v.id === state.selectedVehicleId) || state.vehicles[0])
const route = computed(() => sceneMap.value.route)

const turnIcon = computed(() => {
  if (state.activeScenario.id >= 5) return '!'
  if (state.activeScenario.id >= 4) return '!'
  if (state.activeScenario.id >= 3) return '↓'
  return '↑'
})

const navInstruction = computed(() => {
  const id = state.activeScenario.id
  if (id >= 5) return { primary: '立即靠右减速', secondary: '启动应急联动，等待调度指令' }
  if (id === 4) return { primary: '前方高风险路段', secondary: '远程押运员已接入' }
  if (id === 3) return { primary: '前方施工合流', secondary: '300米后减速通过' }
  if (id === 2) return { primary: '经过环境敏感区', secondary: '保持车距，谨慎驾驶' }
  return { primary: '沿规划路线行驶', secondary: route.value?.corridor || '押运路线正常' }
})

const historyPoints = computed(() => {
  const r = route.value
  if (!r || !vehicle.value) return []
  const progressIndex = Math.floor((r.points.length - 1) * vehicle.value.routeProgress)
  return r.points.slice(0, Math.max(2, progressIndex + 1))
})

const riskPoints = computed(() => sceneMap.value.riskPoints)

const renderKey = computed(() => [
  state.activeScenario.id,
  vehicle.value?.lng.toFixed(6),
  vehicle.value?.lat.toFixed(6),
  vehicle.value?.speed,
  vehicle.value?.routeProgress.toFixed(3),
].join('|'))

watch(renderKey, () => {
  renderLayers()
  followVehicle()
})

watch(() => state.activeScenario.id, () => {
  if (!userMoved) {
    fitRoute()
  }
})

onMounted(async () => {
  await nextTick()
  initMap()
  renderLayers()
})

onUnmounted(() => {
  map?.remove()
  map = null
})

function initMap() {
  if (!mapRef.value || map) return

  map = L.map(mapRef.value, {
    zoomControl: false,
    attributionControl: false,
    preferCanvas: true,
    scrollWheelZoom: true,
  })

  L.tileLayer('https://wprd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scl=1&style=7&x={x}&y={y}&z={z}', {
    subdomains: ['1', '2', '3', '4'],
    minZoom: 4,
    maxZoom: 18,
  }).addTo(map)

  L.control.zoom({ position: 'bottomright' }).addTo(map)
  baseRouteLayer = L.layerGroup().addTo(map)
  historyLayer = L.layerGroup().addTo(map)
  riskLayer = L.layerGroup().addTo(map)
  vehicleLayer = L.layerGroup().addTo(map)

  map.on('dragstart zoomstart', () => {
    userMoved = true
  })

  fitRoute()
}

function renderLayers() {
  if (!map || !route.value || !vehicle.value) return
  renderBaseRoute()
  renderHistory()
  renderRiskPoints()
  renderVehicle()
}

function renderBaseRoute() {
  baseRouteLayer?.clearLayers()
  if (!baseRouteLayer || !route.value) return

  L.polyline(toLatLngs(route.value.points), {
    color: '#07111f',
    weight: 10,
    opacity: 0.88,
    lineCap: 'round',
    lineJoin: 'round',
  }).addTo(baseRouteLayer)

  L.polyline(toLatLngs(route.value.points), {
    color: '#3abff8',
    weight: 5,
    opacity: 0.82,
    lineCap: 'round',
    lineJoin: 'round',
  }).addTo(baseRouteLayer)

  L.polyline(toLatLngs(route.value.points), {
    color: '#dbeafe',
    weight: 1.4,
    opacity: 0.92,
    dashArray: '6 8',
    lineCap: 'round',
  }).addTo(baseRouteLayer)
}

function renderHistory() {
  historyLayer?.clearLayers()
  if (!historyLayer || !historyPoints.value.length) return

  L.polyline(toLatLngs(historyPoints.value), {
    color: '#22c55e',
    weight: 6,
    opacity: 0.98,
    lineCap: 'round',
    lineJoin: 'round',
  }).addTo(historyLayer)
}

function renderRiskPoints() {
  riskLayer?.clearLayers()
  if (!riskLayer) return

  riskPoints.value.forEach(risk => {
    L.circle(toLatLng(risk.point), {
      radius: 1100 + risk.level * 320,
      color: riskColor(risk.level),
      weight: 1,
      opacity: 0.34,
      fillColor: riskColor(risk.level),
      fillOpacity: 0.09,
    }).addTo(riskLayer!)

    L.marker(toLatLng(risk.point), {
      icon: riskIcon(risk.level),
      zIndexOffset: 600,
    }).addTo(riskLayer!)
  })
}

function renderVehicle() {
  vehicleLayer?.clearLayers()
  if (!vehicleLayer || !vehicle.value) return

  L.marker([vehicle.value.lat, vehicle.value.lng], {
    icon: vehicleIcon(vehicle.value.plate, state.activeScenario.id),
    zIndexOffset: 900,
  }).addTo(vehicleLayer)
}

function fitRoute() {
  if (!map || !route.value?.points.length) return
  map.fitBounds(L.latLngBounds(toLatLngs(route.value.points)), {
    paddingTopLeft: [36, 86],
    paddingBottomRight: [36, 92],
    animate: false,
  })
}

function followVehicle() {
  if (!map || !vehicle.value || userMoved) return
  if (state.demoProgress % 0.04 < 0.004) {
    map.panTo([vehicle.value.lat, vehicle.value.lng], { animate: true, duration: 0.35 })
  }
}

function toLatLng(point: [number, number]) {
  return L.latLng(point[1], point[0])
}

function toLatLngs(points: [number, number][]) {
  return points.map(toLatLng)
}

function riskColor(level: number) {
  return ['#38bdf8', '#facc15', '#fb923c', '#f43f5e', '#f43f5e'][Math.max(0, level - 1)] || '#38bdf8'
}

function vehicleIcon(plate: string, level: number) {
  return L.divIcon({
    className: '',
    html: `<div class="terminal-vehicle level-${level}"><span>${plate}</span><b>${Math.round(vehicle.value?.speed || 0)} km/h</b></div>`,
    iconSize: [82, 42],
    iconAnchor: [41, 21],
  })
}

function riskIcon(level: number) {
  return L.divIcon({
    className: '',
    html: `<div class="terminal-risk risk-${level}">${level}</div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  })
}
</script>

<style scoped>
.terminal-map {
  height: 100%;
  display: flex;
  flex-direction: column;
}
.nav-map {
  position: relative;
  flex: 1;
  overflow: hidden;
  border-radius: 8px;
  background: #07111f;
  box-shadow: inset 0 0 0 1px rgba(56,189,248,0.24);
}
.terminal-leaflet {
  width: 100%;
  height: 100%;
  background: #07111f;
}
.nav-map :deep(.leaflet-tile-pane) {
  filter: invert(1) hue-rotate(180deg) saturate(0.9) brightness(0.58) contrast(1.12);
}
.nav-map :deep(.leaflet-control-zoom) {
  border: 1px solid rgba(56,189,248,0.28);
  border-radius: 6px;
  overflow: hidden;
  box-shadow: 0 10px 22px rgba(0,0,0,0.30);
}
.nav-map :deep(.leaflet-control-zoom a) {
  width: 28px;
  height: 28px;
  line-height: 28px;
  border: 0;
  border-bottom: 1px solid rgba(56,189,248,0.14);
  background: rgba(5,18,34,0.90);
  color: #dbeafe;
}
.turn-banner {
  position: absolute;
  left: 50%;
  top: 12px;
  z-index: 500;
  display: grid;
  grid-template-columns: 42px minmax(220px, auto) 64px;
  align-items: center;
  gap: 10px;
  padding: 9px 10px;
  border-radius: 8px;
  background: rgba(8,13,24,0.82);
  border: 1px solid rgba(34,197,94,0.36);
  box-shadow: 0 12px 24px rgba(0,0,0,0.18);
  transform: translateX(-50%);
  width: max-content;
  max-width: calc(100% - 24px);
  backdrop-filter: blur(8px);
}
.turn-icon {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border-radius: 8px;
  background: #22c55e;
  color: #07111f;
  font-size: 24px;
  font-weight: 900;
}
.turn-text {
  min-width: 0;
  text-align: center;
}
.turn-text span {
  display: block;
  color: #f8fafc;
  font-size: 18px;
  font-weight: 900;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.turn-text b {
  display: block;
  margin-top: 3px;
  color: #38bdf8;
  font-size: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.turn-banner.level-3 { border-color: rgba(250,204,21,0.58); }
.turn-banner.level-2 { border-color: rgba(56,189,248,0.52); }
.turn-banner.level-2 .turn-icon { background: #38bdf8; }
.turn-banner.level-3 .turn-icon { background: #facc15; }
.turn-banner.level-4 { border-color: rgba(251,146,60,0.66); }
.turn-banner.level-4 .turn-icon { background: #fb923c; }
.turn-banner.level-5 { border-color: rgba(244,63,94,0.76); box-shadow: 0 0 24px rgba(244,63,94,0.24); }
.turn-banner.level-5 .turn-icon { background: #f43f5e; color: #fff; }
.nav-speed {
  text-align: center;
  border-left: 1px solid rgba(148,163,184,0.18);
}
.nav-speed b {
  display: block;
  color: #38bdf8;
  font-size: 22px;
  font-family: 'Orbitron', monospace;
}
.nav-speed i {
  color: #94a3b8;
  font-size: 9px;
  font-style: normal;
}
.nav-legend {
  position: absolute;
  left: 16px;
  top: 82px;
  z-index: 500;
  display: flex;
  gap: 9px;
  padding: 5px 8px;
  border-radius: 6px;
  background: rgba(8,13,24,0.68);
  border: 1px solid rgba(148,163,184,0.18);
  color: #dbeafe;
  font-size: 10px;
  backdrop-filter: blur(8px);
}
.nav-legend span {
  display: flex;
  align-items: center;
  gap: 4px;
}
.nav-legend i {
  width: 14px;
  height: 3px;
  display: inline-block;
  border-radius: 2px;
}
.planned { background: #38bdf8; }
.actual { background: #22c55e; }
.risk { background: #f43f5e; }
.lane-card {
  position: absolute;
  left: 14px;
  bottom: 78px;
  z-index: 500;
  padding: 8px;
  border-radius: 8px;
  background: rgba(8,13,24,0.76);
  border: 1px solid rgba(56,189,248,0.24);
  backdrop-filter: blur(8px);
}
.lane-card > span {
  display: block;
  margin-bottom: 6px;
  color: #94a3b8;
  font-size: 10px;
}
.lane-actions {
  display: flex;
  gap: 6px;
}
.lane-actions b {
  min-width: 78px;
  text-align: center;
  padding: 6px 8px;
  border-radius: 5px;
  color: #94a3b8;
  border: 1px solid rgba(148,163,184,0.18);
  font-size: 11px;
}
.lane-actions b.active {
  color: #07111f;
  background: #22c55e;
  border-color: #22c55e;
}
.route-info {
  position: absolute;
  left: 10px;
  right: 10px;
  bottom: 8px;
  z-index: 500;
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(8,13,24,0.86);
  border: 1px solid rgba(56,189,248,0.28);
  backdrop-filter: blur(8px);
}
.route-labels {
  display: flex;
  justify-content: space-between;
  color: #94a3b8;
  font-size: 10px;
  margin-bottom: 5px;
}
.route-labels strong {
  color: #38bdf8;
  font-family: 'Share Tech Mono', monospace;
}
.route-bar {
  height: 6px;
  position: relative;
  overflow: visible;
  border-radius: 3px;
  background: rgba(255,255,255,0.12);
}
.route-fill {
  height: 100%;
  border-radius: 3px;
  background: linear-gradient(90deg, #38bdf8, #22c55e);
  transition: width 1s ease;
}
.route-dot {
  position: absolute;
  top: -3px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #38bdf8;
  box-shadow: 0 0 9px #38bdf8;
  transform: translateX(-50%);
  transition: left 1s ease;
}
.route-info p {
  margin: 5px 0 0;
  color: #22c55e;
  font-size: 11px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.nav-map :deep(.terminal-vehicle) {
  min-width: 82px;
  padding: 6px 9px;
  border: 1px solid rgba(255,255,255,0.88);
  border-radius: 18px;
  display: flex;
  flex-direction: column;
  align-items: center;
  color: #07111f;
  box-shadow: 0 0 18px currentColor;
}
.nav-map :deep(.terminal-vehicle span) {
  color: #07111f;
  font-size: 10px;
  font-weight: 900;
}
.nav-map :deep(.terminal-vehicle b) {
  color: #07111f;
  font-size: 9px;
  font-family: 'Share Tech Mono', monospace;
}
.nav-map :deep(.terminal-risk) {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 2px solid rgba(255,255,255,0.88);
  color: #07111f;
  font-size: 11px;
  font-weight: 900;
  box-shadow: 0 0 16px currentColor;
}
.nav-map :deep(.level-1) { background: #22c55e; color: #22c55e; }
.nav-map :deep(.level-2) { background: #38bdf8; color: #38bdf8; }
.nav-map :deep(.level-3) { background: #facc15; color: #facc15; }
.nav-map :deep(.level-4) { background: #fb923c; color: #fb923c; }
.nav-map :deep(.level-5) { background: #f43f5e; color: #f43f5e; }
.nav-map :deep(.risk-1) { background: #38bdf8; color: #38bdf8; }
.nav-map :deep(.risk-2) { background: #facc15; color: #facc15; }
.nav-map :deep(.risk-3) { background: #fb923c; color: #fb923c; }
.nav-map :deep(.risk-4) { background: #f43f5e; color: #f43f5e; }
@media (max-width: 1200px) {
  .turn-banner {
    grid-template-columns: 36px minmax(160px, auto) 56px;
  }
  .turn-text span {
    font-size: 15px;
  }
  .lane-card {
    display: none;
  }
}
</style>
