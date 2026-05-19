<template>
  <div class="scenario-control" :class="[riskClass, { embedded }]" :style="riskStyle">
    <div class="scenario-main">
      <div class="scenario-title">
        <span>五级风险联动</span>
        <b>{{ state.activeScenario.name }}</b>
      </div>

      <div class="scenario-tabs" aria-label="场景切换">
        <button
          v-for="scenario in state.scenarios"
          :key="scenario.id"
          class="scenario-tab"
          :class="{ active: scenario.id === state.activeScenario.id }"
          @click="setScenario(scenario.id)"
        >
          {{ scenario.id }}
        </button>
      </div>

      <div class="scenario-actions">
        <button class="icon-btn" @click="toggleAutoPlay">{{ state.autoPlay ? '暂停' : '播放' }}</button>
        <button class="icon-btn" @click="replayDemo">重播</button>
      </div>
    </div>

    <div class="scenario-summary">{{ state.activeScenario.summary }}</div>

    <div class="scenario-strip">
      <span
        v-for="item in workflowItems"
        :key="item"
        :class="{ on: workflowOn(item) }"
      >
        {{ item }}
      </span>
    </div>

    <div class="factor-line">
      <i v-for="factor in factors" :key="factor.label" :class="{ hot: factor.hot }">
        <b>{{ factor.label }}</b>{{ factor.text }}
      </i>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSimulator } from '../../data/simulator'

defineProps<{ embedded?: boolean }>()

const { state, setScenario, replayDemo, toggleAutoPlay } = useSimulator()
const workflowItems = ['车端感知', '屏幕提示', '云端研判', '远程干预', '应急联动']
const riskColors = ['#22c55e', '#38bdf8', '#facc15', '#fb923c', '#f43f5e']

const riskClass = computed(() => `risk-${state.activeScenario.id}`)
const riskColor = computed(() => riskColors[state.activeScenario.id - 1] || riskColors[0])
const riskStyle = computed(() => ({
  '--risk-color': riskColor.value,
  '--risk-soft': `${riskColor.value}24`,
  '--risk-bg': `${riskColor.value}12`,
}))

const factors = computed(() => {
  const id = state.activeScenario.id
  return [
    { label: '人', text: state.activeScenario.driverState, hot: id >= 4 },
    { label: '车', text: state.activeScenario.vehicleState, hot: id >= 4 },
    { label: '货', text: state.activeScenario.cargoState, hot: id >= 5 },
    { label: '路', text: state.activeScenario.roadState, hot: id >= 3 },
    { label: '环', text: state.activeScenario.envState, hot: id >= 2 },
  ]
})

function workflowOn(item: string) {
  const index = workflowItems.indexOf(item) + 1
  return state.activeScenario.id >= index
}
</script>

<style scoped>
.scenario-control {
  position: fixed;
  left: 30%;
  right: 23%;
  bottom: 38px;
  z-index: 40;
  padding: 8px 10px;
  border: 1px solid var(--risk-color);
  border-radius: 8px;
  background: linear-gradient(180deg, rgba(9,14,25,0.91), rgba(7,10,18,0.94));
  box-shadow: 0 0 18px var(--risk-soft), 0 10px 22px rgba(0,0,0,0.32);
  backdrop-filter: blur(12px);
}
.scenario-control.embedded {
  position: absolute;
  left: 14px;
  right: 14px;
  bottom: 12px;
  z-index: 18;
  padding: 9px 11px;
  background: linear-gradient(180deg, rgba(9,14,25,0.82), rgba(7,10,18,0.90));
}
.scenario-control.risk-5 { animation: highRiskPulse 1.1s infinite; }
.scenario-main {
  display: grid;
  grid-template-columns: minmax(150px, 1fr) auto auto;
  align-items: center;
  gap: 10px;
}
.scenario-title {
  min-width: 0;
  display: flex;
  align-items: baseline;
  gap: 8px;
}
.scenario-title span {
  color: #94a3b8;
  font-size: 10px;
}
.scenario-title b {
  min-width: 0;
  color: var(--risk-color);
  font-size: 16px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.scenario-actions,
.scenario-tabs {
  display: flex;
  align-items: center;
  gap: 5px;
}
.icon-btn,
.scenario-tab {
  border: 1px solid var(--risk-color);
  background: rgba(15,23,42,0.72);
  color: var(--risk-color);
  border-radius: 6px;
  cursor: pointer;
}
.icon-btn {
  padding: 4px 9px;
  font-size: 11px;
}
.scenario-tab {
  width: 24px;
  height: 22px;
  font-weight: 800;
  font-family: 'Share Tech Mono', monospace;
}
.scenario-tab.active {
  background: var(--risk-color);
  color: #06111f;
}
.scenario-summary {
  margin-top: 5px;
  color: #dbeafe;
  font-size: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.scenario-strip {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 5px;
  margin-top: 7px;
}
.scenario-strip span {
  min-width: 0;
  padding: 4px 5px;
  border-radius: 5px;
  border: 1px solid rgba(148,163,184,0.16);
  background: rgba(255,255,255,0.025);
  color: #94a3b8;
  font-size: 10px;
  text-align: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.scenario-strip span.on {
  color: var(--risk-color);
  border-color: var(--risk-color);
  background: var(--risk-bg);
}
.factor-line {
  display: flex;
  gap: 5px;
  margin-top: 7px;
}
.factor-line i {
  flex: 1;
  min-width: 0;
  padding: 4px 6px;
  border-radius: 5px;
  background: rgba(15,23,42,0.62);
  border: 1px solid rgba(148,163,184,0.16);
  color: #cbd5e1;
  font-size: 10px;
  font-style: normal;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.factor-line b {
  margin-right: 4px;
  color: #38bdf8;
}
.factor-line i.hot {
  border-color: var(--risk-color);
  background: var(--risk-bg);
  color: #f8fafc;
  font-weight: 700;
}
.factor-line i.hot b { color: var(--risk-color); }
@keyframes highRiskPulse {
  0%, 100% { box-shadow: 0 0 18px var(--risk-soft), 0 10px 22px rgba(0,0,0,0.32); }
  50% { box-shadow: 0 0 34px var(--risk-soft), 0 10px 22px rgba(0,0,0,0.32); }
}
@media (max-width: 1280px) {
  .scenario-control { left: 26%; right: 20%; }
  .scenario-control.embedded { left: 10px; right: 10px; }
  .factor-line { display: none; }
}
</style>
