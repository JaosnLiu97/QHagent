<template>
  <div class="terminal-emergency">
    <button class="emergency-btn" :class="btnState">
      <span class="btn-icon">{{ btnIcon }}</span>
      <span class="btn-text">{{ btnText }}</span>
    </button>
    <div class="status-line" :class="btnState">{{ statusText }}</div>
    <div class="contact-info">
      <span>调度中心: 0531-8888-7777</span>
      <span>联动: 公安 / 应急 / 环保 / 消防</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSimulator } from '../../data/simulator'

const { state } = useSimulator()

const btnState = computed(() => {
  if (state.activeScenario.id >= 5) return 'responding'
  if (state.activeScenario.id >= 4) return 'triggered'
  return 'idle'
})

const btnIcon = computed(() => btnState.value === 'responding' ? '✓' : '!')
const btnText = computed(() => {
  if (btnState.value === 'idle') return '一键报警'
  if (btnState.value === 'triggered') return '远程干预'
  return '应急联动'
})

const statusText = computed(() => {
  if (btnState.value === 'idle') return '未触发报警'
  if (btnState.value === 'triggered') return '云端押运员已接入'
  return '应急预案已启动，等待联动处置'
})
</script>

<style scoped>
.terminal-emergency {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 10px;
}
.emergency-btn {
  width: 120px;
  height: 120px;
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  border: 3px solid #ef4444;
  background: rgba(239,68,68,0.08);
}
.emergency-btn.triggered {
  background: rgba(249,115,22,0.22);
  border-color: #f97316;
  animation: pulse-glow 1s infinite;
}
.emergency-btn.responding {
  background: rgba(239,68,68,0.25);
  border-color: #ef4444;
  box-shadow: 0 0 30px rgba(239,68,68,0.45);
  animation: pulse-glow 0.8s infinite;
}
.btn-icon { font-size: 34px; line-height: 1; color: #ef4444; font-weight: 700; }
.triggered .btn-icon { color: #f97316; }
.responding .btn-icon { color: #fff; }
.btn-text { font-size: 16px; font-weight: 700; color: #ef4444; }
.triggered .btn-text { color: #f97316; }
.responding .btn-text { color: #fff; }
.status-line { font-size: 13px; text-align: center; color: var(--text-muted); }
.status-line.triggered { color: #f97316; font-weight: 600; }
.status-line.responding { color: #ef4444; font-weight: 600; }
.contact-info { display: flex; flex-direction: column; align-items: center; gap: 3px; font-size: 11px; color: var(--text-muted); }
@keyframes pulse-glow {
  0%, 100% { box-shadow: 0 0 15px rgba(239,68,68,0.3); }
  50% { box-shadow: 0 0 35px rgba(239,68,68,0.6); }
}
</style>
