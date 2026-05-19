<template>
  <div class="terminal-map">
    <div class="nav-map" v-if="vehicle && route">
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
      <div class="nav-shade" aria-hidden="true"></div>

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
        <span><i class="expected"></i>安全路径</span>
        <span><i class="actual"></i>当前轨迹</span>
      </div>

      <svg class="nav-layer route-layer" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <polyline :points="linePoints(route.points)" class="route-shadow" />
        <polyline :points="linePoints(route.points)" class="planned-line" />
        <polyline :points="linePoints(expectedPoints)" class="expected-line" />
        <polyline :points="linePoints(historyPoints)" class="actual-line" />
      </svg>

      <span
        v-for="risk in riskPoints"
        :key="risk.id"
        class="risk-dot"
        :class="`risk-${risk.level}`"
        :style="pointStyle(risk.point)"
        :title="risk.desc"
      />

      <span class="vehicle-dot" :class="`level-${state.activeScenario.id}`" :style="pointStyle([vehicle.lng, vehicle.lat])">
        {{ vehicle.plate }}
      </span>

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
import { computed } from 'vue'
import { sceneMapFor } from '../../data/demo-map-data'
import { useSimulator } from '../../data/simulator'
import { createAmapTiles, projectLngLat } from '../../utils/map-tiles'

const { state } = useSimulator()
const sceneMap = computed(() => sceneMapFor(state.activeScenario.id))
const mapTiles = computed(() => createAmapTiles(sceneMap.value.bounds, sceneMap.value.zoom))

const vehicle = computed(() => state.vehicles.find(v => v.id === state.selectedVehicleId) || state.vehicles[0])
const route = computed(() => sceneMap.value.route)
const seedRoute = computed(() => sceneMap.value.route)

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
  return { primary: '沿规划路线行驶', secondary: seedRoute.value?.corridor || '押运路线正常' }
})

const historyPoints = computed(() => {
  const r = route.value
  if (!r) return []
  const progressIndex = Math.floor((r.points.length - 1) * (vehicle.value?.routeProgress || 0))
  return r.points.slice(0, Math.max(2, progressIndex + 1))
})

const expectedPoints = computed(() => {
  const expectedRoute = sceneMap.value.expectedRoute
  const progressIndex = Math.floor((expectedRoute.length - 1) * (vehicle.value?.routeProgress || 0))
  return expectedRoute.slice(progressIndex, Math.min(expectedRoute.length, progressIndex + 36))
})

const riskPoints = computed(() => {
  return sceneMap.value.riskPoints
})

function pointStyle(point: [number, number]) {
  return projectLngLat(sceneMap.value.bounds, point, sceneMap.value.zoom)
}

function linePoints(points: [number, number][]) {
  return points
    .map(point => {
      const style = pointStyle(point)
      return `${Number.parseFloat(style.left).toFixed(3)},${Number.parseFloat(style.top).toFixed(3)}`
    })
    .join(' ')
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
  background: #273842;
  box-shadow: inset 0 0 0 1px rgba(56,189,248,0.24);
}
.tile-layer {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  filter: saturate(1.02) contrast(1.02) brightness(1.03);
}
.map-tile {
  position: absolute;
  object-fit: cover;
  user-select: none;
  display: block;
  max-width: none;
}
.map-picture {
  position: absolute;
  inset: 0;
  z-index: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  user-select: none;
  filter: saturate(1.04) contrast(1.03) brightness(1.04);
}
.nav-shade {
  position: absolute;
  inset: 0;
  z-index: 1;
  background:
    linear-gradient(180deg, rgba(2,6,23,0.02), rgba(2,6,23,0.14)),
    radial-gradient(circle at 50% 55%, rgba(56,189,248,0.04), transparent 42%);
}
.turn-banner {
  position: absolute;
  left: 50%;
  top: 10px;
  z-index: 9;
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
  top: 76px;
  z-index: 8;
  display: flex;
  gap: 9px;
  padding: 5px 8px;
  border-radius: 6px;
  background: rgba(8,13,24,0.70);
  border: 1px solid rgba(148,163,184,0.18);
  color: #dbeafe;
  font-size: 10px;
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
.expected { background: #facc15; }
.actual { background: #22c55e; }
.nav-layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.route-layer { z-index: 4; }
.route-shadow,
.planned-line,
.expected-line,
.actual-line {
  fill: none;
  vector-effect: non-scaling-stroke;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.route-shadow { stroke: rgba(4,10,22,0.94); stroke-width: 6; }
.planned-line {
  stroke: #38bdf8;
  stroke-width: 1.35;
  stroke-dasharray: 1.5 0.75;
  filter: drop-shadow(0 0 5px rgba(56,189,248,0.72));
}
.expected-line {
  stroke: #facc15;
  stroke-width: 1.05;
  stroke-dasharray: 2 1;
}
.actual-line {
  stroke: #22c55e;
  stroke-width: 2.05;
  filter: drop-shadow(0 0 8px rgba(34,197,94,0.86));
}
.vehicle-dot {
  position: absolute;
  z-index: 7;
  transform: translate(-50%, -50%);
  padding: 5px 9px;
  border-radius: 16px;
  background: #22c55e;
  color: #07111f;
  font-size: 11px;
  font-weight: 900;
  border: 1px solid rgba(255,255,255,0.88);
  box-shadow: 0 0 18px #22c55e;
}
.vehicle-dot.level-2 { background: #38bdf8; box-shadow: 0 0 18px #38bdf8; }
.vehicle-dot.level-3 { background: #facc15; box-shadow: 0 0 20px #facc15; }
.vehicle-dot.level-4 { background: #fb923c; box-shadow: 0 0 22px #fb923c; }
.vehicle-dot.level-5 { background: #f43f5e; color: #fff; box-shadow: 0 0 24px #f43f5e; animation: pulse 0.8s infinite; }
.risk-dot {
  position: absolute;
  z-index: 6;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  transform: translate(-50%, -50%);
  border: 2px solid rgba(255,255,255,0.86);
}
.risk-1 { background: #38bdf8; box-shadow: 0 0 12px #38bdf8; }
.risk-2 { background: #facc15; box-shadow: 0 0 14px #facc15; }
.risk-3 { background: #fb923c; box-shadow: 0 0 16px #fb923c; }
.risk-4 { background: #f43f5e; box-shadow: 0 0 20px #f43f5e; animation: pulse 1s infinite; }
.lane-card {
  position: absolute;
  left: 14px;
  bottom: 74px;
  z-index: 8;
  padding: 8px;
  border-radius: 8px;
  background: rgba(8,13,24,0.76);
  border: 1px solid rgba(56,189,248,0.24);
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
  z-index: 9;
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(8,13,24,0.86);
  border: 1px solid rgba(56,189,248,0.28);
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
@keyframes pulse {
  0%, 100% { transform: translate(-50%, -50%) scale(1); }
  50% { transform: translate(-50%, -50%) scale(1.1); }
}
</style>
