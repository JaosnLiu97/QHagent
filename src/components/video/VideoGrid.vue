<template>
  <div class="tech-panel video-grid animate-fade-in" style="animation-delay: 0.3s">
    <div class="panel-title">
      <span>车载多模态感知</span>
      <span class="video-source">数据示例 FLV</span>
    </div>
    <div class="panel-body">
      <div class="video-layout">
        <aside class="channel-rail">
          <button
            v-for="channel in channels"
            :key="channel.id"
            class="channel-btn"
            :class="{ active: activeChannelId === channel.id }"
            @click="activeChannelId = channel.id"
          >
            <span>{{ channel.name }}</span>
            <b>{{ channel.kind }}</b>
          </button>
        </aside>

        <section class="video-wall">
          <div
            v-for="channel in channels"
            :key="channel.id"
            class="video-cell"
            :class="{ active: activeChannelId === channel.id }"
            @click="activeChannelId = channel.id"
          >
            <video
              :ref="bindVideo(channel.id)"
              muted
              autoplay
              playsinline
              controls
            />
            <div class="video-hud">
              <div>
                <span>{{ channel.name }}</span>
                <b>{{ channel.kind }}</b>
              </div>
              <em>{{ channel.focus }}</em>
            </div>
            <div class="video-live">
              <i></i>
              实时回放
            </div>
          </div>
        </section>

        <aside class="focus-panel">
          <div class="focus-title">当前关注</div>
          <strong>{{ activeChannel?.name }}</strong>
          <p>{{ activeChannel?.focus }}</p>
          <div class="focus-metrics">
            <span>DMS</span><b>疲劳/分心</b>
            <span>ADAS</span><b>车距/施工</b>
            <span>罐体</span><b>阀门/盲区</b>
          </div>
          <div class="video-warning" v-if="!flvSupported">
            当前浏览器不支持 MediaSource FLV 播放，已保留视频源用于下载核验。
          </div>
        </aside>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import type { ComponentPublicInstance } from 'vue'
import flvjs from 'flv.js'
import { SAMPLE_VIDEO_CHANNELS } from '../../data/sample-telemetry'

const channels = SAMPLE_VIDEO_CHANNELS
const activeChannelId = ref(channels[0]?.id || '')
const flvSupported = ref(true)
const videoRefs = new Map<string, HTMLVideoElement>()
const players = new Map<string, flvjs.Player>()
const cleanupFns: (() => void)[] = []

flvjs.LoggingControl.applyConfig({
  enableDebug: false,
  enableVerbose: false,
  enableInfo: false,
  enableWarn: false,
  enableError: true,
})

const activeChannel = computed(() => {
  return channels.find(channel => channel.id === activeChannelId.value) || channels[0]
})

function bindVideo(id: string) {
  return (element: Element | ComponentPublicInstance | null) => {
    if (!(element instanceof HTMLVideoElement)) {
      videoRefs.delete(id)
      return
    }
    videoRefs.set(id, element)
  }
}

function initPlayers() {
  flvSupported.value = flvjs.isSupported()
  channels.forEach(channel => {
    const video = videoRefs.get(channel.id)
    if (!video) return

    video.muted = true
    video.volume = 0

    const replay = () => {
      video.currentTime = 0
      void video.play().catch(() => undefined)
    }
    video.addEventListener('ended', replay)
    cleanupFns.push(() => video.removeEventListener('ended', replay))

    if (!flvSupported.value) {
      video.src = channel.url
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
    player.attachMediaElement(video)
    player.load()
    players.set(channel.id, player)
    void video.play().catch(() => undefined)
  })
}

onMounted(() => {
  void nextTick(initPlayers)
})

onUnmounted(() => {
  cleanupFns.forEach(cleanup => cleanup())
  players.forEach(player => {
    player.pause()
    player.unload()
    player.detachMediaElement()
    player.destroy()
  })
  players.clear()
})
</script>

<style scoped>
.video-grid { height: 100%; display: flex; flex-direction: column; }
.video-source {
  margin-left: auto;
  padding: 2px 8px;
  border: 1px solid rgba(34,197,94,0.28);
  border-radius: 10px;
  color: #86efac;
  font-size: 10px;
  font-weight: 700;
}
.video-layout {
  height: 100%;
  display: grid;
  grid-template-columns: 150px minmax(0, 1fr) 180px;
  gap: 8px;
  min-height: 0;
}
.channel-rail,
.focus-panel {
  min-height: 0;
  overflow: hidden;
  border: 1px solid rgba(56,189,248,0.18);
  border-radius: 6px;
  background: rgba(5,18,34,0.72);
}
.channel-rail {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px;
}
.channel-btn {
  text-align: left;
  border: 1px solid rgba(56,189,248,0.16);
  border-radius: 6px;
  background: rgba(8,13,24,0.56);
  color: #dbeafe;
  padding: 8px;
  cursor: pointer;
}
.channel-btn span {
  display: block;
  font-size: 12px;
  font-weight: 800;
  line-height: 1.2;
}
.channel-btn b {
  display: block;
  margin-top: 4px;
  color: #8fb3cf;
  font-size: 10px;
  font-weight: 500;
  line-height: 1.25;
}
.channel-btn.active {
  border-color: rgba(0,212,255,0.78);
  background: rgba(0,110,166,0.22);
  box-shadow: inset 0 0 18px rgba(0,212,255,0.10);
}
.video-wall {
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-template-rows: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.video-cell {
  position: relative;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  border: 1px solid rgba(56,189,248,0.20);
  border-radius: 6px;
  background:
    linear-gradient(135deg, rgba(11,18,32,0.96), rgba(2,8,23,0.98)),
    repeating-linear-gradient(0deg, rgba(56,189,248,0.05) 0 1px, transparent 1px 5px);
  cursor: pointer;
}
.video-cell.active {
  border-color: rgba(0,212,255,0.86);
  box-shadow: 0 0 18px rgba(0,212,255,0.18);
}
.video-cell video {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
  background: #030712;
}
.video-hud {
  position: absolute;
  left: 8px;
  right: 8px;
  bottom: 8px;
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 8px;
  padding: 7px 8px;
  border: 1px solid rgba(148,163,184,0.16);
  border-radius: 5px;
  background: rgba(2,8,23,0.70);
  pointer-events: none;
}
.video-hud span,
.video-hud b,
.video-hud em {
  display: block;
  line-height: 1.2;
}
.video-hud span {
  color: #f8fafc;
  font-size: 12px;
  font-weight: 800;
}
.video-hud b {
  margin-top: 2px;
  color: #38bdf8;
  font-size: 10px;
  font-weight: 500;
}
.video-hud em {
  max-width: 45%;
  color: #cbd5e1;
  font-size: 10px;
  font-style: normal;
  text-align: right;
}
.video-live {
  position: absolute;
  top: 8px;
  right: 8px;
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 3px 7px;
  border-radius: 10px;
  background: rgba(239,68,68,0.18);
  color: #fecaca;
  font-size: 10px;
  font-weight: 800;
}
.video-live i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #ef4444;
  box-shadow: 0 0 8px #ef4444;
  animation: blink 1.2s infinite;
}
.focus-panel {
  padding: 12px;
}
.focus-title {
  color: #38bdf8;
  font-size: 11px;
  font-weight: 800;
}
.focus-panel strong {
  display: block;
  margin-top: 8px;
  color: #f8fafc;
  font-size: 18px;
  line-height: 1.2;
}
.focus-panel p {
  margin-top: 8px;
  color: #dbeafe;
  font-size: 12px;
  line-height: 1.5;
}
.focus-metrics {
  display: grid;
  grid-template-columns: 42px 1fr;
  gap: 7px 8px;
  margin-top: 14px;
  font-size: 11px;
}
.focus-metrics span {
  color: #94a3b8;
}
.focus-metrics b {
  color: #e2e8f0;
  font-weight: 700;
}
.video-warning {
  margin-top: 14px;
  padding: 8px;
  border: 1px solid rgba(250,204,21,0.32);
  border-radius: 5px;
  color: #fde68a;
  font-size: 11px;
  line-height: 1.45;
  background: rgba(250,204,21,0.08);
}
@media (max-width: 1200px) {
  .video-layout { grid-template-columns: 120px minmax(0, 1fr); }
  .focus-panel { display: none; }
  .video-wall { grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-rows: repeat(3, minmax(0, 1fr)); }
}
</style>
