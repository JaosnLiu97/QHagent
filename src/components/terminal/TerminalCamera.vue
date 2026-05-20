<template>
  <div class="terminal-camera">
    <div class="camera-cell" :class="{ 'has-warning': hasDMSWarning, fallback: dmsState === 'fallback' }">
      <video
        ref="dmsVideoRef"
        class="video-feed"
        :class="{ hidden: dmsState === 'fallback' }"
        muted
        autoplay
        playsinline
      />
      <canvas ref="dmsRef" :class="{ hidden: dmsState !== 'fallback' }"></canvas>
      <div class="video-badge" :class="dmsState">{{ dmsBadge }}</div>
      <div class="cell-label">{{ dmsChannel?.name }} · {{ dmsChannel?.kind }}</div>
    </div>

    <div class="camera-cell" :class="{ 'has-warning': hasADASWarning, fallback: adasState === 'fallback' }">
      <video
        ref="adasVideoRef"
        class="video-feed"
        :class="{ hidden: adasState === 'fallback' }"
        muted
        autoplay
        playsinline
      />
      <canvas ref="adasRef" :class="{ hidden: adasState !== 'fallback' }"></canvas>
      <div class="video-badge" :class="adasState">{{ adasBadge }}</div>
      <div class="cell-label">{{ adasChannel?.name }} · {{ adasChannel?.kind }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import flvjs from 'flv.js'
import { drawDMS, drawADAS } from '../../utils/canvas-drawings'
import { SAMPLE_VIDEO_CHANNELS } from '../../data/sample-telemetry'
import { useSimulator } from '../../data/simulator'
import type { SampleVideoChannel } from '../../data/sample-telemetry'

type VideoState = 'loading' | 'ready' | 'fallback'

const { state } = useSimulator()
const dmsRef = ref<HTMLCanvasElement | null>(null)
const adasRef = ref<HTMLCanvasElement | null>(null)
const dmsVideoRef = ref<HTMLVideoElement | null>(null)
const adasVideoRef = ref<HTMLVideoElement | null>(null)
const dmsState = ref<VideoState>('loading')
const adasState = ref<VideoState>('loading')
const players: flvjs.Player[] = []
let frameId: number
let tick = 0
let resizeObserver: ResizeObserver | null = null

const dmsChannel = SAMPLE_VIDEO_CHANNELS.find(channel => channel.id === 'cab-front')
const adasChannel = SAMPLE_VIDEO_CHANNELS.find(channel => channel.id === 'front-road')
const vehicle = computed(() => state.vehicles.find(v => v.id === state.selectedVehicleId) || state.vehicles[0])

const hasDMSWarning = computed(() =>
  state.activeScenario.id >= 4 || state.warnings.some(w => w.vehicleId === state.selectedVehicleId && !w.handled)
)
const hasADASWarning = computed(() =>
  state.activeScenario.id >= 3 || state.warnings.some(w => w.vehicleId === state.selectedVehicleId && !w.handled)
)

const dmsBadge = computed(() => badgeText(dmsState.value))
const adasBadge = computed(() => badgeText(adasState.value))

flvjs.LoggingControl.applyConfig({
  enableDebug: false,
  enableVerbose: false,
  enableInfo: false,
  enableWarn: false,
  enableError: true,
})

function badgeText(videoState: VideoState) {
  if (videoState === 'ready') return '真实 FLV 已接入'
  if (videoState === 'fallback') return '视频加载失败 · 模拟兜底'
  return '真实视频加载中'
}

function initFlvPlayer(channel: SampleVideoChannel | undefined, video: HTMLVideoElement | null, stateRef: typeof dmsState) {
  if (!channel || !video) {
    stateRef.value = 'fallback'
    return
  }

  video.muted = true
  video.volume = 0

  const replay = () => {
    video.currentTime = 0
    void video.play().catch(() => undefined)
  }
  const markReady = () => {
    stateRef.value = 'ready'
    void video.play().catch(() => undefined)
  }
  const markFallback = () => {
    stateRef.value = 'fallback'
  }

  video.addEventListener('loadeddata', markReady)
  video.addEventListener('canplay', markReady)
  video.addEventListener('ended', replay)
  video.addEventListener('error', markFallback)

  if (!flvjs.isSupported()) {
    stateRef.value = 'fallback'
    return
  }

  const player = flvjs.createPlayer(
    {
      type: 'flv',
      url: channel.url,
      isLive: false,
      hasAudio: false,
      hasVideo: true,
    },
    {
      enableWorker: false,
      lazyLoad: false,
      autoCleanupSourceBuffer: true,
    },
  )

  player.on(flvjs.Events.ERROR, markFallback)
  player.attachMediaElement(video)
  player.load()
  players.push(player)
  void video.play().catch(() => undefined)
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
  if (dmsState.value === 'fallback' && dmsRef.value) {
    const prepared = prepareCanvas(dmsRef.value)
    if (prepared) drawDMS(prepared.ctx, prepared.width, prepared.height, tick, plate)
  }
  if (adasState.value === 'fallback' && adasRef.value) {
    const prepared = prepareCanvas(adasRef.value)
    if (prepared) drawADAS(prepared.ctx, prepared.width, prepared.height, tick, plate)
  }
  frameId = requestAnimationFrame(animate)
}

onMounted(async () => {
  await nextTick()
  initFlvPlayer(dmsChannel, dmsVideoRef.value, dmsState)
  initFlvPlayer(adasChannel, adasVideoRef.value, adasState)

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
  players.forEach(player => {
    player.pause()
    player.unload()
    player.detachMediaElement()
    player.destroy()
  })
  players.length = 0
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
.camera-cell.fallback {
  border-color: rgba(244,63,94,0.42);
}
.camera-cell canvas,
.video-feed {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
  background: #030712;
}
.hidden {
  display: none;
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
.video-badge.ready {
  border-color: rgba(34,197,94,0.34);
  color: #86efac;
}
.video-badge.fallback {
  border-color: rgba(244,63,94,0.36);
  color: #fecaca;
}
.cell-label {
  position: absolute;
  bottom: 4px;
  left: 6px;
  max-width: calc(100% - 12px);
  font-size: 11px;
  color: #cbd5e1;
  background: rgba(8,13,24,0.76);
  padding: 2px 8px;
  border-radius: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
