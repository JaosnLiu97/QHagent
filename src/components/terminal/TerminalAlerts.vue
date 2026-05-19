<template>
  <div class="terminal-alerts">
    <div class="radar-block">
      <div class="radar-head">
        <div>
          <span>人车货路环安全雷达</span>
          <p>外圈越完整越安全，内凹代表对应维度风险升高</p>
        </div>
        <b :class="`score-${state.activeScenario.id}`">整体 {{ overallRisk }}</b>
      </div>
      <div ref="radarRef" class="risk-radar"></div>
    </div>

    <div class="warning-focus" :class="`level-${state.activeScenario.id}`">
      <span>当前预警</span>
      <b>{{ state.activeScenario.name }}</b>
      <p>{{ state.activeScenario.summary }}</p>
      <div class="risk-tags">
        <i v-for="item in riskTags" :key="item.name" :class="{ hot: item.hot }">
          {{ item.name }} {{ item.value }}
        </i>
      </div>
    </div>

    <div class="detail-block">
      <div class="detail-head">
        <span>预警与决策细则</span>
        <b>{{ topDecision?.confidence ? Math.round(topDecision.confidence * 100) : 0 }}%</b>
      </div>
      <div class="decision-focus" v-if="topDecision">
        <i>AI研判</i>
        <strong>{{ topDecision.judgment }}</strong>
        <em>{{ topDecision.action }}</em>
      </div>
      <div class="detail-list">
        <div
          class="detail-item"
          v-for="w in vehicleWarnings"
          :key="w.id"
          :style="{ borderLeftColor: getLevelColor(w.level) }"
        >
          <span class="w-level" :style="{ color: getLevelColor(w.level) }">L{{ w.level }}</span>
          <span class="w-desc">{{ w.desc }}</span>
        </div>
        <div class="detail-item decision" v-for="d in vehicleDecisions" :key="d.id">
          <span class="w-level">AI</span>
          <span class="w-desc">{{ d.perception }} / {{ d.action }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import * as echarts from 'echarts'
import { useSimulator } from '../../data/simulator'
import { WARNING_LEVEL_CONFIG } from '../../utils/constants'

const { state } = useSimulator()
const radarRef = ref<HTMLElement | null>(null)
let radarChart: echarts.ECharts | null = null

const vehicleWarnings = computed(() => state.warnings.filter(w => w.vehicleId === state.selectedVehicleId).slice(0, 3))
const vehicleDecisions = computed(() => state.decisions.filter(d => d.vehicleId === state.selectedVehicleId).slice(0, 2))
const topDecision = computed(() => vehicleDecisions.value[0])

const riskValues = computed(() => {
  const matrix = [
    [10, 8, 6, 8, 8],
    [12, 12, 16, 14, 42],
    [16, 24, 18, 66, 42],
    [74, 70, 36, 80, 78],
    [94, 95, 90, 88, 94],
  ]
  return matrix[state.activeScenario.id - 1] || matrix[0]
})
const safetyValues = computed(() => riskValues.value.map(item => Math.max(4, 100 - item)))
const overallRisk = computed(() => Math.round(riskValues.value.reduce((sum, item) => sum + item, 0) / riskValues.value.length))
const riskTags = computed(() => ['人', '车', '货', '路', '环'].map((name, index) => ({
  name,
  value: riskValues.value[index],
  hot: riskValues.value[index] >= 50,
})))

function getLevelColor(level: number) {
  return WARNING_LEVEL_CONFIG[level as keyof typeof WARNING_LEVEL_CONFIG]?.color || '#9ca3af'
}

function updateRadar() {
  if (!radarRef.value) return
  if (!radarChart) radarChart = echarts.init(radarRef.value)
  const color = ['#22c55e', '#38bdf8', '#eab308', '#f97316', '#ef4444'][state.activeScenario.id - 1]
  radarChart.setOption({
    backgroundColor: 'transparent',
    radar: {
      indicator: ['人', '车', '货', '路', '环'].map(name => ({ name, max: 100 })),
      shape: 'polygon',
      radius: '58%',
      center: ['50%', '56%'],
      axisName: { color: '#e2e8f0', fontSize: 12 },
      splitNumber: 4,
      splitArea: { areaStyle: { color: ['rgba(0,212,255,0.02)', 'rgba(0,212,255,0.05)'] } },
      splitLine: { lineStyle: { color: 'rgba(56,189,248,0.28)' } },
      axisLine: { lineStyle: { color: 'rgba(56,189,248,0.28)' } },
    },
    series: [{
      type: 'radar',
      data: [
        {
          value: [100, 100, 100, 100, 100],
          name: '安全外圈',
          lineStyle: { color: 'rgba(34,197,94,0.46)', width: 1 },
          areaStyle: { color: 'rgba(34,197,94,0.04)' },
          symbol: 'none',
        },
        {
          value: safetyValues.value,
          name: '当前安全余量',
          lineStyle: { color, width: 2 },
          areaStyle: { color: `${color}44` },
          itemStyle: { color },
          symbolSize: 4,
        },
      ],
    }],
  } as echarts.EChartsOption, true)
}

onMounted(() => nextTick(updateRadar))
onUnmounted(() => radarChart?.dispose())
watch(() => state.activeScenario.id, () => nextTick(updateRadar))
</script>

<style scoped>
.terminal-alerts {
  height: 100%;
  display: grid;
  grid-template-columns: 300px minmax(260px, 1fr) 340px;
  gap: 10px;
  padding: 10px;
}
.radar-block,
.warning-focus,
.detail-block {
  min-width: 0;
  min-height: 0;
  border-radius: 8px;
  border: 1px solid rgba(30,58,95,0.58);
  background: rgba(0,0,0,0.16);
}
.radar-block {
  padding: 9px;
}
.radar-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  color: #cbd5e1;
  font-size: 12px;
}
.radar-head span {
  display: block;
  color: #f8fafc;
  font-weight: 700;
}
.radar-head p {
  margin: 3px 0 0;
  color: #94a3b8;
  font-size: 10px;
  line-height: 1.35;
}
.radar-head b {
  color: #22c55e;
  font-family: 'Share Tech Mono', monospace;
  font-size: 14px;
  white-space: nowrap;
}
.risk-radar {
  height: 162px;
}
.score-1 { color: #22c55e; }
.score-2 { color: #38bdf8; }
.score-3 { color: #eab308; }
.score-4 { color: #f97316; }
.score-5 { color: #ef4444; }
.warning-focus {
  padding: 12px;
  border-color: rgba(34,197,94,0.36);
}
.warning-focus > span,
.detail-head span {
  color: #94a3b8;
  font-size: 11px;
}
.warning-focus b {
  display: block;
  margin-top: 5px;
  color: #f8fafc;
  font-size: 18px;
}
.warning-focus p {
  margin: 8px 0;
  color: #dbeafe;
  font-size: 12px;
  line-height: 1.45;
}
.warning-focus.level-2 { border-color: rgba(56,189,248,0.48); background: rgba(56,189,248,0.08); }
.warning-focus.level-3 { border-color: rgba(250,204,21,0.52); background: rgba(250,204,21,0.08); }
.warning-focus.level-4 { border-color: rgba(251,146,60,0.58); background: rgba(251,146,60,0.10); }
.warning-focus.level-5 { border-color: rgba(244,63,94,0.70); background: rgba(244,63,94,0.12); }
.risk-tags {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 7px;
}
.risk-tags i {
  grid-column: span 2;
  font-style: normal;
  padding: 6px 10px;
  border-radius: 5px;
  background: rgba(15,23,42,0.70);
  border: 1px solid rgba(148,163,184,0.18);
  color: #cbd5e1;
  font-size: 13px;
  font-weight: 800;
  text-align: center;
}
.risk-tags i:nth-child(4) { grid-column: 2 / span 2; }
.risk-tags i:nth-child(5) { grid-column: 4 / span 2; }
.risk-tags i.hot {
  color: #fed7aa;
  border-color: rgba(251,146,60,0.56);
  background: rgba(251,146,60,0.14);
  font-weight: 800;
}
.detail-block {
  display: flex;
  flex-direction: column;
  padding: 10px;
  border-color: rgba(56,189,248,0.38);
}
.detail-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}
.detail-head b {
  color: #00ffa3;
  font-family: 'Share Tech Mono', monospace;
}
.decision-focus {
  padding: 8px;
  border-radius: 7px;
  background: rgba(0,212,255,0.07);
  border: 1px solid rgba(0,212,255,0.22);
  margin-bottom: 8px;
}
.decision-focus i,
.decision-focus em {
  display: block;
  font-style: normal;
  font-size: 10px;
  color: #94a3b8;
}
.decision-focus strong {
  display: block;
  margin: 3px 0;
  color: #f8fafc;
  font-size: 13px;
}
.detail-list {
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.detail-item {
  display: flex;
  gap: 6px;
  align-items: center;
  padding: 5px 7px;
  border-left: 3px solid #38bdf8;
  border-radius: 0 5px 5px 0;
  background: rgba(15,23,42,0.56);
  font-size: 11px;
}
.detail-item.decision {
  border-left-color: #00ffa3;
}
.w-level {
  font-weight: 800;
  font-family: 'Orbitron', monospace;
  color: #00ffa3;
}
.w-desc {
  flex: 1;
  min-width: 0;
  color: #dbeafe;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
@media (max-width: 1320px) {
  .terminal-alerts {
    grid-template-columns: 250px 1fr 300px;
  }
}
</style>
