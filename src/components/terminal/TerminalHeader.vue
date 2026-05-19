<template>
  <header class="terminal-header">
    <div class="header-left">
      <span class="vehicle-plate">{{ vehicle?.plate || '---' }}</span>
      <span class="vehicle-badge">危化品运输</span>
    </div>
    <div class="header-center">
      <div class="risk-indicator" :class="riskClass">
        <span class="risk-dot"></span>
        <span class="risk-label">{{ riskLabel }}</span>
      </div>
    </div>
    <div class="header-right">
      <div class="header-vehicle-info">
        <span>{{ state.activeScenario.name }}</span>
        <span class="info-sep">|</span>
        <span>{{ vehicle?.cargo || '-' }} {{ vehicle?.cargoWeight || 0 }}吨</span>
      </div>
      <div class="header-time">{{ currentTime }}</div>
      <div class="cloud-status online">
        <span class="cloud-dot"></span>
        <span>云端在线</span>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useSimulator } from '../../data/simulator'

const { state } = useSimulator()

const vehicle = computed(() => state.vehicles.find(v => v.id === state.selectedVehicleId) || null)
const currentTime = ref('')

function updateTime() {
  const now = new Date()
  currentTime.value = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`
}

let timer: ReturnType<typeof setInterval>
onMounted(() => { updateTime(); timer = setInterval(updateTime, 1000) })
onUnmounted(() => clearInterval(timer))

const riskClass = computed(() => {
  const level = vehicle.value?.warningLevel || 0
  if (level >= 4) return 'risk-emergency'
  if (level >= 3) return 'risk-danger'
  if (level >= 1) return 'risk-warning'
  return 'risk-safe'
})

const riskLabel = computed(() => {
  const level = vehicle.value?.warningLevel || 0
  if (level >= 4) return '报警：应急联动'
  if (level >= 3) return '警示：远程干预'
  if (level >= 2) return '预警：高风险路段'
  if (level >= 1) return '提示：谨慎驾驶'
  return '安全运行'
})
</script>

<style scoped>
.terminal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  height: 100%;
  background: linear-gradient(180deg, rgba(10,14,26,0.98), rgba(17,24,39,0.95));
  border-bottom: 1px solid var(--border-color);
  position: relative;
}
.terminal-header::after {
  content: '';
  position: absolute;
  bottom: 0; left: 0; right: 0;
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--accent-primary), transparent);
  opacity: 0.5;
}
.header-left { display: flex; align-items: center; gap: 10px; }
.vehicle-plate { font-size: 22px; font-weight: 700; color: var(--text-bright); font-family: 'Share Tech Mono', monospace; letter-spacing: 1px; }
.vehicle-badge { font-size: 10px; padding: 2px 8px; border-radius: 4px; background: rgba(0,212,255,0.1); color: var(--accent-primary); border: 1px solid rgba(0,212,255,0.2); }
.header-center { position: absolute; left: 50%; transform: translateX(-50%); }
.risk-indicator { display: flex; align-items: center; gap: 8px; padding: 6px 20px; border-radius: 20px; font-size: 16px; font-weight: 700; }
.risk-dot { width: 10px; height: 10px; border-radius: 50%; }
.risk-safe { background: rgba(34,197,94,0.1); color: #22c55e; }
.risk-safe .risk-dot { background: #22c55e; box-shadow: 0 0 8px #22c55e; }
.risk-warning { background: rgba(234,179,8,0.15); color: #eab308; }
.risk-warning .risk-dot { background: #eab308; box-shadow: 0 0 8px #eab308; animation: blink 1.5s infinite; }
.risk-danger { background: rgba(249,115,22,0.15); color: #f97316; }
.risk-danger .risk-dot { background: #f97316; box-shadow: 0 0 8px #f97316; animation: blink 1s infinite; }
.risk-emergency { background: rgba(239,68,68,0.25); color: #ef4444; }
.risk-emergency .risk-dot { background: #ef4444; box-shadow: 0 0 12px #ef4444; animation: blink 0.5s infinite; }
.header-right { display: flex; align-items: center; gap: 16px; }
.header-vehicle-info { font-size: 12px; color: var(--text-secondary); }
.info-sep { margin: 0 4px; color: var(--border-color); }
.header-time { font-family: 'Orbitron', 'Share Tech Mono', monospace; font-size: 18px; color: var(--text-secondary); letter-spacing: 1px; }
.cloud-status { display: flex; align-items: center; gap: 5px; font-size: 11px; padding: 3px 10px; border-radius: 12px; color: #22c55e; background: rgba(34,197,94,0.1); }
.cloud-dot { width: 7px; height: 7px; border-radius: 50%; background: #22c55e; box-shadow: 0 0 4px #22c55e; }
</style>
