<template>
  <div class="terminal-driver" v-if="driver && vehicle">
    <div class="section-title">驾驶员与押运信息</div>

    <div class="driver-card">
      <div class="driver-avatar">{{ driver.name.charAt(0) }}</div>
      <div class="driver-info">
        <div class="driver-name">{{ driver.name }}</div>
        <div class="driver-tags">
          <span>{{ driver.workerId }}</span>
          <span>{{ driver.driveYears }}年驾龄</span>
          <span :class="driver.qualification ? 'ok' : 'err'">{{ driver.qualification ? '资质有效' : '资质异常' }}</span>
        </div>
      </div>
      <div class="score-badge" :class="scoreClass">
        <b>{{ compositeScore }}</b>
        <span>综合分</span>
      </div>
    </div>

    <div class="status-grid">
      <div class="status-card primary">
        <span>当前状态</span>
        <b>{{ driverStateTitle }}</b>
        <p>{{ state.activeScenario.driverState }}</p>
      </div>
      <div class="status-card">
        <span>押运员</span>
        <b>在线</b>
        <p>远程通话可用，必要时接入语音提醒。</p>
      </div>
      <div class="status-card">
        <span>运单与车辆</span>
        <b>已匹配</b>
        <p>{{ vehicle.cargo }} · {{ vehicle.cargoWeight }}吨 · {{ vehicle.plate }}</p>
      </div>
      <div class="status-card">
        <span>应急联络</span>
        <b>{{ state.activeScenario.id >= 5 ? '待确认' : '待命' }}</b>
        <p>企业调度、应急、环保、消防链路保持在线。</p>
      </div>
    </div>

    <div class="intervention-card">
      <span>车端建议</span>
      <b>{{ state.activeScenario.action }}</b>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSimulator } from '../../data/simulator'
import { driverCompositeScore } from '../../utils/driver-score'

const { state } = useSimulator()
const vehicle = computed(() => state.vehicles.find(v => v.id === state.selectedVehicleId) || state.vehicles[0])
const driver = computed(() => {
  if (!vehicle.value) return null
  return state.drivers.find(d => d.id === vehicle.value!.driverId) || null
})

const compositeScore = computed(() => driver.value ? driverCompositeScore(driver.value) : 0)
const scoreClass = computed(() => {
  const s = compositeScore.value
  if (s > 80) return 'high'
  if (s > 60) return 'mid'
  return 'low'
})
const driverStateTitle = computed(() => {
  const id = state.activeScenario.id
  if (id >= 5) return '极端异常'
  if (id >= 4) return '疲劳风险'
  if (id >= 3) return '需要提前减速'
  if (id >= 2) return '谨慎通过'
  return '状态正常'
})
</script>

<style scoped>
.terminal-driver {
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 10px;
  gap: 9px;
}
.section-title {
  color: #00d4ff;
  font-size: 13px;
  font-weight: 800;
}
.driver-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px;
  border-radius: 8px;
  border: 1px solid rgba(56,189,248,0.26);
  background: rgba(0,212,255,0.06);
}
.driver-avatar {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  color: #00d4ff;
  border: 2px solid rgba(0,212,255,0.36);
  background: rgba(0,212,255,0.14);
  font-size: 18px;
  font-weight: 800;
}
.driver-info {
  flex: 1;
  min-width: 0;
}
.driver-name {
  color: #f8fafc;
  font-size: 16px;
  font-weight: 800;
}
.driver-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 5px;
}
.driver-tags span {
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 4px;
  color: #94a3b8;
  background: rgba(255,255,255,0.05);
}
.driver-tags .ok { color: #22c55e; }
.driver-tags .err { color: #ef4444; }
.score-badge {
  min-width: 58px;
  border-radius: 8px;
  padding: 5px 8px;
  text-align: center;
  background: rgba(34,197,94,0.10);
}
.score-badge b {
  display: block;
  font-family: 'Orbitron', monospace;
  font-size: 22px;
}
.score-badge span {
  color: #94a3b8;
  font-size: 9px;
}
.score-badge.high b { color: #22c55e; }
.score-badge.mid b { color: #eab308; }
.score-badge.low b { color: #ef4444; }
.status-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  min-height: 0;
}
.status-card,
.intervention-card {
  border-radius: 8px;
  border: 1px solid rgba(30,58,95,0.58);
  background: rgba(0,0,0,0.16);
  padding: 9px;
}
.status-card.primary {
  grid-column: span 2;
  border-color: rgba(34,197,94,0.35);
  background: rgba(34,197,94,0.06);
}
.status-card span,
.intervention-card span {
  display: block;
  color: #00ffa3;
  font-size: 10px;
  font-weight: 800;
  margin-bottom: 4px;
}
.status-card b {
  color: #f8fafc;
  font-size: 12px;
}
.status-card p,
.intervention-card b {
  display: block;
  margin: 4px 0 0;
  color: #dbeafe;
  font-size: 11px;
  line-height: 1.45;
}
.intervention-card {
  margin-top: auto;
  border-color: rgba(56,189,248,0.24);
}
</style>
