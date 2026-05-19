<template>
  <header class="header-bar">
    <div class="header-left">
      <div class="logo-icon">
        <svg viewBox="0 0 40 40" width="36" height="36">
          <polygon points="20,2 38,12 38,28 20,38 2,28 2,12" fill="none" stroke="#00d4ff" stroke-width="2" opacity="0.8"/>
          <polygon points="20,8 32,14 32,26 20,32 8,26 8,14" fill="rgba(0,212,255,0.1)" stroke="#00d4ff" stroke-width="1"/>
          <text x="20" y="24" text-anchor="middle" fill="#00d4ff" font-size="11" font-weight="bold">KL</text>
        </svg>
      </div>
      <div class="header-title">
        <span class="title-main glow-text">昆仑物流</span>
        <span class="title-divider">|</span>
        <span class="title-sub">智能押运安全智能体</span>
      </div>
    </div>
    <div class="header-center">
      <div class="mini-stats">
        <span class="mini-stat">
          <span class="mini-dot green pulse-dot" style="color: #22c55e"></span>
          在途 <b class="stat-num">{{ state.stats.inTransit }}</b>
        </span>
        <span class="mini-stat">
          <span class="mini-dot yellow" :class="{ 'pulse-dot': state.stats.todayWarnings > 0 }" style="color: #eab308"></span>
          预警 <b class="stat-num" :class="{ 'num-warn': state.stats.todayWarnings > 10 }">{{ state.stats.todayWarnings }}</b>
        </span>
        <span class="mini-stat">
          <span class="mini-dot blue pulse-dot" style="color: #3b82f6"></span>
          完成 <b class="stat-num">{{ state.stats.completedTasks }}</b>
        </span>
      </div>
    </div>
    <div class="header-right">
      <router-link to="/terminal" class="terminal-btn">车载终端</router-link>
      <div class="header-time">{{ currentTime }}</div>
      <div class="status-indicator" :class="statusClass">
        <span class="status-dot"></span>
        <span class="status-text">{{ statusText }}</span>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useSimulator } from '../../data/simulator'

const { state } = useSimulator()
const currentTime = ref('')

function updateTime() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  const h = String(now.getHours()).padStart(2, '0')
  const min = String(now.getMinutes()).padStart(2, '0')
  const s = String(now.getSeconds()).padStart(2, '0')
  currentTime.value = `${y}-${m}-${d} ${h}:${min}:${s}`
}

let timer: ReturnType<typeof setInterval>
onMounted(() => {
  updateTime()
  timer = setInterval(updateTime, 1000)
})
onUnmounted(() => clearInterval(timer))

const statusClass = computed(() => {
  const hasL4 = state.warnings.some(w => w.level === 4 && !w.handled)
  const hasL3 = state.warnings.some(w => w.level === 3 && !w.handled)
  if (hasL4) return 'status-danger'
  if (hasL3) return 'status-warn'
  return 'status-ok'
})

const statusText = computed(() => {
  if (statusClass.value === 'status-danger') return '应急响应中'
  if (statusClass.value === 'status-warn') return '预警监控中'
  return '系统正常运行'
})
</script>

<style scoped>
.header-bar {
  height: var(--header-height);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  background: linear-gradient(180deg, rgba(10,14,26,0.98) 0%, rgba(17,24,39,0.95) 100%);
  border-bottom: 1px solid var(--border-color);
  position: relative;
  z-index: 10;
  flex-shrink: 0;
}
.header-bar::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--accent-primary), transparent);
  opacity: 0.5;
}
.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}
.header-title {
  display: flex;
  align-items: baseline;
  gap: 10px;
}
.title-main {
  font-size: 20px;
  font-weight: 700;
  color: var(--text-bright);
  letter-spacing: 2px;
  text-shadow: 0 0 10px rgba(0, 212, 255, 0.5), 0 0 20px rgba(0, 212, 255, 0.2);
}
.title-divider {
  color: var(--border-color);
  font-size: 20px;
  opacity: 0.5;
}
.title-sub {
  font-size: 16px;
  color: var(--accent-primary);
  letter-spacing: 1px;
}
.header-center {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
}
.mini-stats {
  display: flex;
  gap: 20px;
}
.mini-stat {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: var(--text-secondary);
}
.stat-num {
  font-family: 'Orbitron', 'Share Tech Mono', monospace;
  color: var(--text-bright);
  font-size: 14px;
  transition: color 0.3s;
}
.stat-num.num-warn {
  color: #eab308;
}
.mini-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}
.mini-dot.green { background: #22c55e; box-shadow: 0 0 4px #22c55e; }
.mini-dot.yellow { background: #eab308; box-shadow: 0 0 4px #eab308; }
.mini-dot.blue { background: #3b82f6; box-shadow: 0 0 4px #3b82f6; }
.header-right {
  display: flex;
  align-items: center;
  gap: 20px;
}
.header-time {
  font-family: 'Orbitron', 'Share Tech Mono', monospace;
  font-size: 16px;
  color: var(--text-secondary);
  letter-spacing: 1px;
}
.status-indicator {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 12px;
  transition: all 0.3s;
}
.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  transition: all 0.3s;
}
.status-ok { background: rgba(34, 197, 94, 0.1); }
.status-ok .status-dot { background: #22c55e; box-shadow: 0 0 6px #22c55e; }
.status-ok .status-text { color: #22c55e; }
.status-warn { background: rgba(234, 179, 8, 0.1); }
.status-warn .status-dot { background: #eab308; box-shadow: 0 0 6px #eab308; animation: blink 1.5s infinite; }
.status-warn .status-text { color: #eab308; }
.status-danger { background: rgba(239, 68, 68, 0.1); }
.status-danger .status-dot { background: #ef4444; box-shadow: 0 0 6px #ef4444; animation: blink 0.8s infinite; }
.status-danger .status-text { color: #ef4444; }
.terminal-btn {
  padding: 5px 14px;
  border: 1px solid rgba(167,139,250,0.4);
  border-radius: 16px;
  background: rgba(167,139,250,0.08);
  color: #a78bfa;
  font-size: 12px;
  text-decoration: none;
  transition: all 0.3s;
  white-space: nowrap;
}
.terminal-btn:hover {
  background: rgba(167,139,250,0.15);
  box-shadow: 0 0 10px rgba(167,139,250,0.2);
}
</style>
