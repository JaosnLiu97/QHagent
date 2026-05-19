<template>
  <footer class="status-bar">
    <div class="ticker-area">
      <div class="ticker-inner" v-if="latestWarnings.length > 0">
        <span v-for="w in latestWarnings" :key="w.id" class="ticker-item" :style="{ color: getColor(w.level) }">
          [{{ formatTime(w.timestamp) }}] {{ w.desc }}&nbsp;&nbsp;&nbsp;&nbsp;
        </span>
      </div>
      <div class="ticker-inner ticker-idle" v-else>
        <span class="ticker-item" style="color: #22c55e">系统运行正常，暂无预警信息&nbsp;&nbsp;&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;&nbsp;昆仑物流 · 智能押运安全智能体&nbsp;&nbsp;&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;&nbsp;云边端协同架构 · 实时风险感知</span>
      </div>
    </div>
    <div class="stats-quick">
      <span class="quick-stat">运行 <b>{{ uptime }}</b></span>
      <span class="quick-divider">|</span>
      <span class="quick-stat">处置 <b>{{ handledCount }}</b></span>
      <span class="quick-divider">|</span>
      <span class="quick-stat">通话 <b>{{ callCount }}</b></span>
      <span class="quick-divider">|</span>
      <span class="quick-stat">模型 <b>2</b></span>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useSimulator } from '../../data/simulator'
import { WARNING_LEVEL_CONFIG } from '../../utils/constants'

const { state } = useSimulator()

const latestWarnings = computed(() => state.warnings.slice(0, 8))
const handledCount = computed(() => Math.max(0, state.stats.todayWarnings - state.warnings.filter(w => !w.handled).length))
const callCount = computed(() => Math.floor(state.stats.todayWarnings * 1.3))

const uptime = ref('00:00:00')
let uptimeTimer: ReturnType<typeof setInterval>

onMounted(() => {
  const startTime = state.startTime
  function updateUptime() {
    const elapsed = Math.floor((Date.now() - startTime) / 1000)
    const h = String(Math.floor(elapsed / 3600)).padStart(2, '0')
    const m = String(Math.floor((elapsed % 3600) / 60)).padStart(2, '0')
    const s = String(elapsed % 60).padStart(2, '0')
    uptime.value = `${h}:${m}:${s}`
  }
  updateUptime()
  uptimeTimer = setInterval(updateUptime, 1000)
})
onUnmounted(() => clearInterval(uptimeTimer))

function getColor(level: number) {
  return WARNING_LEVEL_CONFIG[level as keyof typeof WARNING_LEVEL_CONFIG]?.color || '#9ca3af'
}

function formatTime(ts: number) {
  const d = new Date(ts)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`
}
</script>

<style scoped>
.status-bar {
  height: var(--footer-height);
  display: flex;
  align-items: center;
  background: rgba(10,14,26,0.95);
  border-top: 1px solid var(--border-color);
  padding: 0 16px;
  font-size: 12px;
  overflow: hidden;
  flex-shrink: 0;
  position: relative;
}
.status-bar::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(0,212,255,0.2), transparent);
}
.ticker-area {
  flex: 1;
  overflow: hidden;
  position: relative;
  height: 100%;
  display: flex;
  align-items: center;
  mask-image: linear-gradient(90deg, transparent, black 3%, black 97%, transparent);
}
.ticker-inner {
  display: inline-flex;
  white-space: nowrap;
  animation: marquee 25s linear infinite;
}
.ticker-inner.ticker-idle {
  animation-duration: 20s;
}
.ticker-item {
  flex-shrink: 0;
}
@keyframes marquee {
  0% { transform: translateX(0); }
  100% { transform: translateX(-50%); }
}
.stats-quick {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  margin-left: 16px;
  padding-left: 16px;
  border-left: 1px solid var(--border-color);
}
.quick-stat {
  color: var(--text-secondary);
  white-space: nowrap;
}
.quick-stat b {
  color: var(--accent-primary);
  font-family: 'Share Tech Mono', monospace;
  font-size: 13px;
}
.quick-divider { color: var(--border-color); }
</style>
