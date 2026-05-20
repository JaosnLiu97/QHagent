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
      <button class="layer-menu-btn" :class="{ active: layerMenuOpen }" @click="layerMenuOpen = !layerMenuOpen">
        图层
      </button>
    </div>

    <div class="panel-body map-body">
      <div class="leaflet-shell">
        <div ref="mapRef" class="leaflet-map"></div>

        <div class="map-status-card">
          <div>
            <span>{{ sceneMap.title }}</span>
            <strong>{{ mainVehicle?.plate || sampleOverview.plate }}</strong>
          </div>
          <b :class="`risk-${state.activeScenario.id}`">{{ currentLevelText }}</b>
        </div>

        <div class="track-summary">
          <span>真实轨迹 {{ sampleOverview.distanceKm }} km</span>
          <span>{{ sampleOverview.pointCount }} 点</span>
          <span>最高 {{ sampleOverview.maxSpeed }} km/h</span>
        </div>

        <div class="layer-popover" v-if="layerMenuOpen">
          <button :class="{ active: showRoute }" @click="showRoute = !showRoute">规划路线</button>
          <button :class="{ active: showReplay }" @click="showReplay = !showReplay">轨迹回放</button>
          <button :class="{ active: showRisk }" @click="showRisk = !showRisk">风险点</button>
          <button :class="{ active: showHeat }" @click="showHeat = !showHeat">热力</button>
        </div>

        <aside class="map-detail-drawer" v-if="drawerMode">
          <div class="drawer-head">
            <span>{{ drawerMode === 'vehicle' ? '车辆详情' : '风险详情' }}</span>
            <button @click="closeDrawer">x</button>
          </div>

          <template v-if="drawerMode === 'vehicle'">
            <div class="drawer-title">
              <strong>{{ drawerVehicle?.plate }}</strong>
              <b :class="vehicleClass(drawerVehicle)">{{ getStatusLabel(drawerVehicle?.status) }}</b>
            </div>
            <p>{{ currentSample?.location || '真实轨迹回放中' }}</p>
            <div class="drawer-kpis">
              <span><b>{{ Math.round(drawerVehicle?.speed || 0) }}</b>km/h</span>
              <span><b>{{ (drawerVehicle?.tankPressure || 0).toFixed(2) }}</b>MPa</span>
              <span><b>{{ (drawerVehicle?.tankTemp || 0).toFixed(1) }}</b>C</span>
            </div>
            <div class="speed-mini">
              <span
                v-for="bar in speedBars"
                :key="bar.key"
                :class="`traffic-${bar.level}`"
                :style="{ height: `${bar.height}%` }"
              />
            </div>
          </template>

          <template v-else>
            <div class="drawer-title">
              <strong>{{ drawerRisk?.name || state.activeScenario.name }}</strong>
              <b :class="`risk-${drawerRisk?.level || state.activeScenario.id}`">
                L{{ drawerRisk?.level || state.activeScenario.level || 0 }}
              </b>
            </div>
            <p>{{ drawerRisk?.desc || state.activeScenario.summary }}</p>
            <div class="factor-list">
              <div :class="{ hot: factorHot('人') }"><span>人</span><b>{{ state.activeScenario.driverState }}</b></div>
              <div :class="{ hot: factorHot('车') }"><span>车</span><b>{{ state.activeScenario.vehicleState }}</b></div>
              <div :class="{ hot: factorHot('货') }"><span>货</span><b>{{ state.activeScenario.cargoState }}</b></div>
              <div :class="{ hot: factorHot('路') }"><span>路</span><b>{{ state.activeScenario.roadState }}</b></div>
              <div :class="{ hot: factorHot('环') }"><span>环</span><b>{{ state.activeScenario.envState }}</b></div>
            </div>
          </template>
        </aside>

        <div class="scenario-compact" v-if="!scenarioExpanded">
          <div>
            <span>五级风险联动</span>
            <strong>{{ state.activeScenario.name }}</strong>
            <p>{{ state.activeScenario.summary }}</p>
          </div>
          <button @click="scenarioExpanded = true">展开演练</button>
        </div>

        <button class="scenario-collapse-btn" v-if="scenarioExpanded" @click="scenarioExpanded = false">
          收起
        </button>
        <ScenarioControl v-if="scenarioExpanded" embedded />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import L from 'leaflet'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import ScenarioControl from '../scenario/ScenarioControl.vue'
import { sceneMapFor } from '../../data/demo-map-data'
import type { DemoRiskPoint } from '../../data/demo-map-data'
import {
  SAMPLE_TRACK_OVERVIEW,
  SAMPLE_TRACK_POINTS,
} from '../../data/sample-telemetry'
import { useSimulator } from '../../data/simulator'
import type { Vehicle } from '../../data/types'
import { VehicleStatus, VEHICLE_STATUS_CONFIG, WARNING_LEVEL_CONFIG } from '../../utils/constants'

const { state, selectVehicle } = useSimulator()
const mapModes = ['实时轨迹', '临停监护', '应急联动']
const activeMapMode = ref(mapModes[0])
const showRoute = ref(true)
const showReplay = ref(true)
const showRisk = ref(true)
const showHeat = ref(false)
const layerMenuOpen = ref(false)
const scenarioExpanded = ref(false)
const drawerMode = ref<'vehicle' | 'risk' | null>(null)
const drawerRisk = ref<DemoRiskPoint | null>(null)
const drawerVehicleId = ref<string | null>(null)
const mapRef = ref<HTMLDivElement | null>(null)

let map: L.Map | null = null
let routeLayer: L.LayerGroup | null = null
let replayLayer: L.LayerGroup | null = null
let riskLayer: L.LayerGroup | null = null
let vehicleLayer: L.LayerGroup | null = null
let heatLayer: L.LayerGroup | null = null
let userMovedMap = false

const sampleOverview = SAMPLE_TRACK_OVERVIEW
const sceneMap = computed(() => sceneMapFor(state.activeScenario.id))
const mainRoute = computed(() => sceneMap.value.route)
const mainVehicle = computed(() => state.vehicles[0])
const currentLevelText = computed(() => {
  const level = state.activeScenario.level
  return level ? WARNING_LEVEL_CONFIG[level].label : '正常'
})

const currentSample = computed(() => {
  const index = Math.min(SAMPLE_TRACK_POINTS.length - 1, Math.max(0, Math.floor(state.demoProgress * (SAMPLE_TRACK_POINTS.length - 1))))
  return SAMPLE_TRACK_POINTS[index]
})

const drawerVehicle = computed(() => {
  return state.vehicles.find(vehicle => vehicle.id === drawerVehicleId.value) || mainVehicle.value
})

const riskPoints = computed(() => {
  return sceneMap.value.riskPoints.length ? sceneMap.value.riskPoints : []
})

const speedBars = computed(() => {
  const max = Math.max(1, sampleOverview.maxSpeed)
  return SAMPLE_TRACK_POINTS
    .filter((_, index) => index % 5 === 0)
    .map(point => ({
      key: point.index,
      height: Math.max(8, Math.round((point.speed / max) * 100)),
      level: speedLevel(point.speed),
    }))
})

const renderVersion = computed(() => [
  state.activeScenario.id,
  state.demoProgress.toFixed(3),
  mainVehicle.value?.lng.toFixed(6),
  mainVehicle.value?.lat.toFixed(6),
  mainVehicle.value?.speed,
  mainVehicle.value?.warningLevel,
  showRoute.value,
  showReplay.value,
  showRisk.value,
  showHeat.value,
].join('|'))

watch(renderVersion, () => {
  renderMapLayers()
})

watch(() => state.activeScenario.id, () => {
  if (!userMovedMap) {
    focusScenario()
  }
})

onMounted(async () => {
  await nextTick()
  initMap()
  renderMapLayers()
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
  })

  L.tileLayer('https://wprd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scl=1&style=7&x={x}&y={y}&z={z}', {
    subdomains: ['1', '2', '3', '4'],
    minZoom: 4,
    maxZoom: 18,
  }).addTo(map)
  L.control.zoom({ position: 'bottomright' }).addTo(map)

  routeLayer = L.layerGroup().addTo(map)
  replayLayer = L.layerGroup().addTo(map)
  heatLayer = L.layerGroup().addTo(map)
  riskLayer = L.layerGroup().addTo(map)
  vehicleLayer = L.layerGroup().addTo(map)

  map.on('dragstart zoomstart', () => {
    userMovedMap = true
  })

  map.fitBounds(trackBounds(), { padding: [28, 28], animate: false })
}

function renderMapLayers() {
  if (!map) return
  renderRouteLayer()
  renderReplayLayer()
  renderHeatLayer()
  renderRiskLayer()
  renderVehicleLayer()
}

function renderRouteLayer() {
  routeLayer?.clearLayers()
  if (!routeLayer || !showRoute.value) return

  L.polyline(toLatLngs(mainRoute.value.points), {
    color: '#102235',
    weight: 10,
    opacity: 0.88,
    lineCap: 'round',
    lineJoin: 'round',
  }).addTo(routeLayer)

  L.polyline(toLatLngs(mainRoute.value.points), {
    color: '#35c2ff',
    weight: 4,
    opacity: 0.46,
    lineCap: 'round',
    lineJoin: 'round',
  }).addTo(routeLayer)
}

function renderReplayLayer() {
  replayLayer?.clearLayers()
  if (!replayLayer || !showReplay.value) return

  const points = mainRoute.value.points
  const progressIndex = Math.max(1, Math.floor((points.length - 1) * state.demoProgress))
  const traveled = points.slice(0, progressIndex + 1)

  L.polyline(toLatLngs(traveled), {
    color: '#22c55e',
    weight: 5,
    opacity: 0.98,
    lineCap: 'round',
    lineJoin: 'round',
  }).addTo(replayLayer)

  const sampleStep = Math.max(1, Math.floor(SAMPLE_TRACK_POINTS.length / 48))
  for (let i = sampleStep; i < SAMPLE_TRACK_POINTS.length; i += sampleStep) {
    const point = SAMPLE_TRACK_POINTS[i]
    const prev = SAMPLE_TRACK_POINTS[i - sampleStep] || SAMPLE_TRACK_POINTS[i - 1]
    L.polyline(toLatLngs([[prev.lng, prev.lat], [point.lng, point.lat]]), {
      color: speedColor(point.speed),
      weight: 3,
      opacity: 0.72,
      lineCap: 'round',
    }).addTo(replayLayer)
  }
}

function renderHeatLayer() {
  heatLayer?.clearLayers()
  if (!heatLayer || !showHeat.value) return

  SAMPLE_TRACK_POINTS
    .filter((_, index) => index % 16 === 0)
    .forEach(point => {
      L.circle([point.lat, point.lng], {
        radius: 900,
        color: 'transparent',
        fillColor: speedColor(point.speed),
        fillOpacity: 0.15,
      }).addTo(heatLayer!)
    })
}

function renderRiskLayer() {
  riskLayer?.clearLayers()
  if (!riskLayer || !showRisk.value) return

  riskPoints.value.forEach(risk => {
    const marker = L.marker(toLatLng(risk.point), {
      icon: riskIcon(risk),
      zIndexOffset: 600,
    }).addTo(riskLayer!)
    marker.on('click', () => openRiskDrawer(risk))

    L.circle(toLatLng(risk.point), {
      radius: 1700 + risk.level * 420,
      color: riskColor(risk.level),
      weight: 1,
      opacity: 0.34,
      fillColor: riskColor(risk.level),
      fillOpacity: 0.08,
    }).addTo(riskLayer!)
  })
}

function renderVehicleLayer() {
  vehicleLayer?.clearLayers()
  if (!vehicleLayer || !mainVehicle.value) return

  const vehicle = mainVehicle.value
  const marker = L.marker([vehicle.lat, vehicle.lng], {
    icon: vehicleIcon(vehicle),
    zIndexOffset: 800,
  }).addTo(vehicleLayer)
  marker.on('click', () => openVehicleDrawer(vehicle.id))
}

function focusScenario() {
  if (!map) return
  const focusRisk = riskPoints.value[0]
  if (focusRisk) {
    map.flyTo(toLatLng(focusRisk.point), Math.max(map.getZoom(), 12), { duration: 0.7 })
    return
  }
  map.fitBounds(trackBounds(), { padding: [28, 28], animate: true })
}

function trackBounds() {
  return L.latLngBounds(toLatLngs(mainRoute.value.points))
}

function toLatLng(point: [number, number]) {
  return L.latLng(point[1], point[0])
}

function toLatLngs(points: [number, number][]) {
  return points.map(toLatLng)
}

function speedLevel(speed: number) {
  if (speed <= 5) return 'stop'
  if (speed < 35) return 'slow'
  if (speed >= 54) return 'fast'
  return 'smooth'
}

function speedColor(speed: number) {
  const colors = {
    stop: '#94a3b8',
    slow: '#facc15',
    fast: '#fb923c',
    smooth: '#22c55e',
  }
  return colors[speedLevel(speed)]
}

function riskColor(level: number) {
  return ['#38bdf8', '#facc15', '#fb923c', '#f43f5e', '#f43f5e'][Math.max(0, level - 1)] || '#38bdf8'
}

function vehicleIcon(vehicle: Vehicle) {
  const levelClass = vehicleClass(vehicle)
  return L.divIcon({
    className: '',
    html: `<button class="leaflet-vehicle ${levelClass}"><span>${vehicle.plate}</span><b>${Math.round(vehicle.speed)} km/h</b></button>`,
    iconSize: [86, 42],
    iconAnchor: [43, 21],
  })
}

function riskIcon(risk: DemoRiskPoint) {
  return L.divIcon({
    className: '',
    html: `<button class="leaflet-risk risk-${risk.level}"><b>L${risk.level}</b><span>${risk.name}</span></button>`,
    iconSize: [148, 32],
    iconAnchor: [16, 16],
  })
}

function openVehicleDrawer(id: string) {
  drawerVehicleId.value = id
  drawerRisk.value = null
  drawerMode.value = 'vehicle'
  selectVehicle(id)
}

function openRiskDrawer(risk: DemoRiskPoint) {
  drawerRisk.value = risk
  drawerVehicleId.value = mainVehicle.value?.id || null
  drawerMode.value = 'risk'
}

function closeDrawer() {
  drawerMode.value = null
  drawerRisk.value = null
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

function getStatusLabel(status: Vehicle['status'] | null | undefined) {
  if (!status) return '待命'
  return VEHICLE_STATUS_CONFIG[status]?.label || '未知'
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
.layer-menu-btn,
.layer-popover button {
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
.layer-menu-btn {
  margin-left: auto;
  padding: 4px 11px;
  font-size: 11px;
}
.layer-menu-btn.active {
  color: #e0f2fe;
  border-color: #38bdf8;
  background: rgba(56,189,248,0.16);
}
.map-body { position: relative; display: flex; flex-direction: column; }
.leaflet-shell {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  border-radius: 8px;
  background: #07111c;
  box-shadow: inset 0 0 0 1px rgba(56,189,248,0.26), inset 0 0 78px rgba(2,6,23,0.38);
}
.leaflet-map {
  width: 100%;
  height: 100%;
  background: #07111c;
}
.leaflet-shell :deep(.leaflet-tile-pane) {
  filter: invert(1) hue-rotate(180deg) saturate(0.86) brightness(0.56) contrast(1.12);
}
.leaflet-shell :deep(.leaflet-control-zoom) {
  border: 1px solid rgba(56,189,248,0.26);
  border-radius: 6px;
  overflow: hidden;
  box-shadow: 0 12px 24px rgba(0,0,0,0.26);
}
.leaflet-shell :deep(.leaflet-control-zoom a) {
  width: 28px;
  height: 28px;
  line-height: 28px;
  border: 0;
  border-bottom: 1px solid rgba(56,189,248,0.14);
  background: rgba(5,18,34,0.90);
  color: #dbeafe;
}
.leaflet-shell :deep(.leaflet-control-zoom a:hover) {
  background: rgba(56,189,248,0.18);
  color: #fff;
}
.map-status-card,
.track-summary,
.layer-popover,
.map-detail-drawer,
.scenario-compact {
  position: absolute;
  z-index: 500;
  border: 1px solid rgba(56,189,248,0.22);
  background: linear-gradient(180deg, rgba(5,18,34,0.88), rgba(7,10,18,0.86));
  box-shadow: 0 12px 28px rgba(0,0,0,0.24);
  backdrop-filter: blur(10px);
}
.map-status-card {
  top: 14px;
  left: 14px;
  display: flex;
  align-items: center;
  gap: 12px;
  max-width: min(460px, calc(100% - 32px));
  padding: 9px 12px;
  border-radius: 8px;
}
.map-status-card span,
.track-summary span {
  display: block;
  color: #8fb3cf;
  font-size: 11px;
  line-height: 1.25;
}
.map-status-card strong {
  display: block;
  margin-top: 3px;
  color: #f8fafc;
  font-size: 16px;
  font-family: 'Share Tech Mono', monospace;
}
.map-status-card b {
  padding: 4px 8px;
  border-radius: 5px;
  color: #06111f;
  font-size: 11px;
  white-space: nowrap;
}
.track-summary {
  left: 14px;
  bottom: 76px;
  display: flex;
  gap: 10px;
  padding: 7px 10px;
  border-radius: 7px;
}
.track-summary span {
  color: #dbeafe;
  white-space: nowrap;
}
.layer-popover {
  top: 12px;
  right: 12px;
  width: 118px;
  padding: 8px;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.layer-popover button {
  padding: 6px 8px;
  font-size: 11px;
  text-align: left;
}
.layer-popover button.active {
  color: #bbf7d0;
  border-color: rgba(34,197,94,0.65);
  background: rgba(34,197,94,0.14);
}
.map-detail-drawer {
  top: 12px;
  right: 12px;
  bottom: 76px;
  width: min(288px, 38%);
  padding: 12px;
  border-radius: 9px;
  overflow: hidden;
}
.drawer-head,
.drawer-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}
.drawer-head {
  padding-bottom: 9px;
  border-bottom: 1px solid rgba(148,163,184,0.16);
}
.drawer-head span { color: #38bdf8; font-size: 12px; font-weight: 800; }
.drawer-head button {
  border: 0;
  background: transparent;
  color: #94a3b8;
  cursor: pointer;
}
.drawer-title {
  margin-top: 12px;
}
.drawer-title strong {
  min-width: 0;
  color: #f8fafc;
  font-size: 18px;
  line-height: 1.2;
}
.drawer-title b {
  padding: 3px 7px;
  border-radius: 4px;
  color: #06111f;
  font-size: 10px;
  white-space: nowrap;
}
.map-detail-drawer p {
  margin: 10px 0 0;
  color: #dbeafe;
  font-size: 12px;
  line-height: 1.55;
  max-height: 72px;
  overflow: hidden;
}
.drawer-kpis {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 7px;
  margin-top: 12px;
}
.drawer-kpis span {
  padding: 8px 4px;
  border-radius: 6px;
  background: rgba(255,255,255,0.035);
  color: #9fb3c8;
  text-align: center;
  font-size: 10px;
}
.drawer-kpis b {
  margin-right: 2px;
  color: #f8fafc;
  font-family: 'Share Tech Mono', monospace;
  font-size: 17px;
}
.speed-mini {
  height: 94px;
  display: flex;
  align-items: end;
  gap: 2px;
  margin-top: 13px;
  padding: 8px;
  border: 1px solid rgba(148,163,184,0.14);
  border-radius: 6px;
  background: rgba(2,8,23,0.38);
}
.speed-mini span {
  flex: 1;
  min-width: 2px;
  border-radius: 2px 2px 0 0;
  box-shadow: 0 0 8px currentColor;
}
.factor-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin-top: 12px;
}
.factor-list div {
  display: grid;
  grid-template-columns: 26px 1fr;
  gap: 8px;
  padding: 7px;
  border: 1px solid rgba(148,163,184,0.14);
  border-radius: 6px;
  background: rgba(2,8,23,0.34);
}
.factor-list div.hot {
  border-color: rgba(251,146,60,0.42);
  background: rgba(251,146,60,0.12);
}
.factor-list span {
  color: #38bdf8;
  font-weight: 900;
}
.factor-list b {
  color: #dbeafe;
  font-size: 11px;
  line-height: 1.4;
  font-weight: 500;
}
.scenario-compact {
  left: 14px;
  right: 14px;
  bottom: 12px;
  min-height: 48px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 14px;
  align-items: center;
  padding: 8px 10px;
  border-radius: 8px;
}
.scenario-compact span {
  color: #94a3b8;
  font-size: 10px;
}
.scenario-compact strong {
  margin-left: 8px;
  color: #facc15;
  font-size: 14px;
}
.scenario-compact p {
  margin: 3px 0 0;
  color: #dbeafe;
  font-size: 11px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.scenario-compact button,
.scenario-collapse-btn {
  border: 1px solid rgba(56,189,248,0.35);
  border-radius: 5px;
  background: rgba(56,189,248,0.12);
  color: #7dd3fc;
  font-size: 11px;
  cursor: pointer;
}
.scenario-compact button {
  padding: 6px 10px;
}
.scenario-collapse-btn {
  position: absolute;
  right: 24px;
  bottom: 120px;
  z-index: 540;
  padding: 4px 9px;
}
.leaflet-shell :deep(.scenario-control.embedded) {
  left: 14px;
  right: 14px;
  bottom: 12px;
  z-index: 530;
}
.leaflet-shell :deep(.leaflet-vehicle),
.leaflet-shell :deep(.leaflet-risk) {
  border: 1px solid rgba(255,255,255,0.86);
  cursor: pointer;
  box-shadow: 0 0 18px currentColor;
}
.leaflet-shell :deep(.leaflet-vehicle) {
  min-width: 82px;
  padding: 6px 9px;
  border-radius: 18px;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.leaflet-shell :deep(.leaflet-vehicle span) {
  color: #06111f;
  font-size: 10px;
  font-weight: 900;
}
.leaflet-shell :deep(.leaflet-vehicle b) {
  color: #06111f;
  font-size: 9px;
  font-family: 'Share Tech Mono', monospace;
}
.leaflet-shell :deep(.leaflet-risk) {
  height: 30px;
  display: flex;
  align-items: center;
  gap: 6px;
  border-radius: 16px;
  padding: 3px 9px 3px 4px;
  background: rgba(8,13,24,0.88);
}
.leaflet-shell :deep(.leaflet-risk b) {
  display: grid;
  place-items: center;
  width: 23px;
  height: 23px;
  border-radius: 50%;
  color: #06111f;
  font-size: 10px;
}
.leaflet-shell :deep(.leaflet-risk span) {
  max-width: 108px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #f8fafc;
  font-size: 10px;
  font-weight: 800;
}
.risk-1,
.level-1,
.leaflet-shell :deep(.risk-1 b) { background: #38bdf8; color: #38bdf8; }
.risk-2,
.level-2,
.leaflet-shell :deep(.risk-2 b) { background: #facc15; color: #facc15; }
.risk-3,
.level-3,
.leaflet-shell :deep(.risk-3 b) { background: #fb923c; color: #fb923c; }
.risk-4,
.risk-5,
.level-4,
.leaflet-shell :deep(.risk-4 b),
.leaflet-shell :deep(.risk-5 b) { background: #f43f5e; color: #f43f5e; }
.level-0 { background: #22c55e; color: #22c55e; }
.parked { background: #94a3b8; color: #94a3b8; }
.traffic-smooth { color: #22c55e; background: #22c55e; }
.traffic-slow { color: #facc15; background: #facc15; }
.traffic-fast { color: #fb923c; background: #fb923c; }
.traffic-stop { color: #94a3b8; background: #94a3b8; }
@media (max-width: 1350px) {
  .map-detail-drawer {
    width: min(270px, 48%);
  }
  .track-summary {
    display: none;
  }
}
</style>
