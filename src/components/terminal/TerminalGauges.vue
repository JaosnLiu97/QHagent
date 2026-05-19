<template>
  <div class="terminal-gauges">
    <canvas ref="gaugeRef"></canvas>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { drawTank } from '../../utils/canvas-drawings'
import { useSimulator } from '../../data/simulator'

const { state } = useSimulator()
const gaugeRef = ref<HTMLCanvasElement | null>(null)
let frameId: number
let tick = 0
let resizeObserver: ResizeObserver | null = null

const vehicle = computed(() => state.vehicles.find(v => v.id === state.selectedVehicleId))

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
  const canvas = gaugeRef.value
  if (canvas) {
    const prepared = prepareCanvas(canvas)
    if (prepared) drawTank(prepared.ctx, prepared.width, prepared.height, tick, vehicle.value || undefined)
  }
  frameId = requestAnimationFrame(animate)
}

onMounted(() => {
  resizeObserver = new ResizeObserver(() => {
    if (gaugeRef.value) prepareCanvas(gaugeRef.value)
  })
  if (gaugeRef.value) resizeObserver.observe(gaugeRef.value)
  frameId = requestAnimationFrame(animate)
})

onUnmounted(() => {
  cancelAnimationFrame(frameId)
  resizeObserver?.disconnect()
})
</script>

<style scoped>
.terminal-gauges {
  height: 100%;
  display: flex;
  align-items: stretch;
  justify-content: stretch;
}
.terminal-gauges canvas {
  width: 100%;
  height: 100%;
  display: block;
}
</style>
