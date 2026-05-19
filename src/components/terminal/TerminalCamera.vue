<template>
  <div class="terminal-camera">
    <div class="camera-cell" :class="{ 'has-warning': hasDMSWarning }">
      <video v-if="dmsVideoReady" class="video-feed" :src="dmsVideoPath" autoplay muted loop playsinline></video>
      <canvas v-else ref="dmsRef"></canvas>
      <div class="video-badge">可接入真实 DMS 视频</div>
      <div class="cell-label">DMS 驾驶员监控</div>
    </div>
    <div class="camera-cell" :class="{ 'has-warning': hasADASWarning }">
      <video v-if="adasVideoReady" class="video-feed" :src="adasVideoPath" autoplay muted loop playsinline></video>
      <canvas v-else ref="adasRef"></canvas>
      <div class="video-badge">可接入真实 ADAS 视频</div>
      <div class="cell-label">ADAS 前方路况</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { drawDMS, drawADAS } from '../../utils/canvas-drawings'
import { useSimulator } from '../../data/simulator'

const { state } = useSimulator()
const dmsRef = ref<HTMLCanvasElement | null>(null)
const adasRef = ref<HTMLCanvasElement | null>(null)
const dmsVideoPath = '/videos/dms-driver.mp4'
const adasVideoPath = '/videos/adas-road.mp4'
const dmsVideoReady = ref(false)
const adasVideoReady = ref(false)
let frameId: number
let tick = 0
let resizeObserver: ResizeObserver | null = null

const vehicle = computed(() => state.vehicles.find(v => v.id === state.selectedVehicleId))

const hasDMSWarning = computed(() =>
  state.activeScenario.id >= 4 || state.warnings.some(w => w.vehicleId === state.selectedVehicleId && !w.handled)
)
const hasADASWarning = computed(() =>
  state.activeScenario.id >= 3 || state.warnings.some(w => w.vehicleId === state.selectedVehicleId && !w.handled)
)

async function checkVideo(path: string) {
  try {
    const res = await fetch(path, { method: 'HEAD' })
    return res.ok
  } catch {
    return false
  }
}

function prepareCanvas(canvas: HTMLCanvasElement) {
  const rect = canvas.getBoundingClientRect()
  const ratio = window.devicePixelRatio || 1
  const width = Math.max(1, Math.floor(rect.width))
  const height = Math.max(1, Math.floor(rect.height))
  const pixelWidth = Math.floor(width * ratio)
  const pixelHeight = Math.floor(height * ratio)
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth
    canvas.height = pixelHeight
  }
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  return { ctx, width, height }
}

function animate() {
  tick++
  const plate = vehicle.value?.plate
  if (!dmsVideoReady.value && dmsRef.value) {
    const prepared = prepareCanvas(dmsRef.value)
    if (prepared) drawDMS(prepared.ctx, prepared.width, prepared.height, tick, plate)
  }
  if (!adasVideoReady.value && adasRef.value) {
    const prepared = prepareCanvas(adasRef.value)
    if (prepared) drawADAS(prepared.ctx, prepared.width, prepared.height, tick, plate)
  }
  frameId = requestAnimationFrame(animate)
}

onMounted(async () => {
  dmsVideoReady.value = await checkVideo(dmsVideoPath)
  adasVideoReady.value = await checkVideo(adasVideoPath)
  resizeObserver = new ResizeObserver(() => {
    if (dmsRef.value) prepareCanvas(dmsRef.value)
    if (adasRef.value) prepareCanvas(adasRef.value)
  })
  if (dmsRef.value) resizeObserver.observe(dmsRef.value)
  if (adasRef.value) resizeObserver.observe(adasRef.value)
  frameId = requestAnimationFrame(animate)
})

onUnmounted(() => {
  cancelAnimationFrame(frameId)
  resizeObserver?.disconnect()
})
</script>

<style scoped>
.terminal-camera {
  display: flex;
  flex-direction: column;
  gap: 6px;
  height: 100%;
}
.camera-cell {
  flex: 1;
  position: relative;
  border: 1px solid rgba(56,189,248,0.22);
  border-radius: 6px;
  overflow: hidden;
  background: #0a0e1a;
  transition: border-color 0.3s, box-shadow 0.3s;
}
.camera-cell.has-warning {
  border-color: #facc15;
  box-shadow: 0 0 10px rgba(250,204,21,0.24);
}
.camera-cell canvas,
.video-feed {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
}
.video-badge {
  position: absolute;
  top: 6px;
  right: 6px;
  z-index: 2;
  padding: 2px 7px;
  border-radius: 4px;
  background: rgba(8,13,24,0.72);
  border: 1px solid rgba(56,189,248,0.22);
  color: #7dd3fc;
  font-size: 10px;
}
.cell-label {
  position: absolute;
  bottom: 4px;
  left: 6px;
  font-size: 11px;
  color: #cbd5e1;
  background: rgba(8,13,24,0.76);
  padding: 2px 8px;
  border-radius: 4px;
}
</style>
