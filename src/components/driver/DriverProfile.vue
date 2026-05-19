<template>
  <div class="tech-panel driver-profile animate-fade-in" style="animation-delay: 0.6s">
    <div class="panel-title">
      <span>驾驶员画像</span>
      <button class="detail-btn" @click="$emit('show-driver')">查看详情 →</button>
    </div>
    <div class="panel-body">
      <template v-if="currentDriver">
        <div class="driver-info">
          <div class="driver-avatar">{{ currentDriver.name.charAt(0) }}</div>
          <div class="driver-meta">
            <div class="driver-name">{{ currentDriver.name }}</div>
            <div class="driver-tags">
              <span class="tag">{{ currentDriver.workerId }}</span>
              <span class="tag">{{ currentDriver.driveYears }}年驾龄</span>
              <span class="tag score" :class="scoreClass">{{ compositeScore }}分</span>
            </div>
          </div>
        </div>
        <div class="radar-chart" ref="radarRef"></div>
        <div class="memory-section">
          <div class="memory-label">边端记忆积累</div>
          <div class="memory-bar">
            <div class="memory-fill" :style="{ width: currentDriver.memoryProgress + '%' }"></div>
          </div>
          <div class="memory-value">{{ currentDriver.memoryProgress }}%</div>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import * as echarts from 'echarts'
import { useSimulator } from '../../data/simulator'
import { DRIVER_BEHAVIOR_DIMS } from '../../utils/constants'
import { driverAbilityVector, driverCompositeScore } from '../../utils/driver-score'

defineEmits<{ 'show-driver': [] }>()

const { state } = useSimulator()
const radarRef = ref<HTMLElement | null>(null)
let radarChart: echarts.ECharts | null = null
const currentIndex = ref(0)

let cycleTimer: ReturnType<typeof setInterval>
onMounted(() => {
  nextTick(initRadar)
  cycleTimer = setInterval(() => {
    currentIndex.value = (currentIndex.value + 1) % state.drivers.length
  }, 15000)
})
onUnmounted(() => {
  clearInterval(cycleTimer)
  radarChart?.dispose()
})

const currentDriver = computed(() => state.drivers[currentIndex.value] || null)
const compositeScore = computed(() => currentDriver.value ? driverCompositeScore(currentDriver.value) : 0)

const scoreClass = computed(() => {
  const s = compositeScore.value
  if (s > 80) return 'high'
  if (s > 60) return 'mid'
  return 'low'
})

function initRadar() {
  if (!radarRef.value) return
  radarChart = echarts.init(radarRef.value)
  updateRadar()
}

function updateRadar() {
  if (!radarChart || !currentDriver.value) return
  const d = currentDriver.value
  radarChart.setOption({
    backgroundColor: 'transparent',
    radar: {
      indicator: DRIVER_BEHAVIOR_DIMS.map(name => ({ name, max: 100 })),
      shape: 'polygon',
      radius: '65%',
      axisName: { color: '#9ca3af', fontSize: 9 },
      splitArea: { areaStyle: { color: ['rgba(0,212,255,0.02)', 'rgba(0,212,255,0.04)'] } },
      splitLine: { lineStyle: { color: '#1e3a5f' } },
      axisLine: { lineStyle: { color: '#1e3a5f' } },
    },
    series: [{
      type: 'radar',
      data: [{
        value: driverAbilityVector(d),
        name: d.name,
        lineStyle: { color: '#38bdf8', width: 2 },
        areaStyle: { color: 'rgba(56,189,248,0.16)' },
        itemStyle: { color: '#38bdf8' },
      }],
    }],
  } as echarts.EChartsOption, true)
}

watch(currentIndex, () => nextTick(updateRadar))
</script>

<style scoped>
.driver-profile { height: 100%; display: flex; flex-direction: column; }
.detail-btn {
  margin-left: auto;
  font-size: 10px;
  padding: 2px 8px;
  border-radius: 4px;
  border: 1px solid var(--border-color);
  background: transparent;
  color: var(--accent-primary);
  cursor: pointer;
  transition: all 0.2s;
}
.detail-btn:hover {
  background: rgba(0, 212, 255, 0.1);
  border-color: var(--accent-primary);
}
.driver-info {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 6px;
  flex-shrink: 0;
}
.driver-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: linear-gradient(135deg, rgba(0,212,255,0.2), rgba(0,255,163,0.2));
  border: 1px solid rgba(0,212,255,0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 700;
  color: var(--accent-primary);
  flex-shrink: 0;
}
.driver-meta { flex: 1; }
.driver-name {
  font-size: 14px;
  font-weight: 700;
  color: var(--text-bright);
}
.driver-tags {
  display: flex;
  gap: 4px;
  margin-top: 3px;
  flex-wrap: wrap;
}
.tag {
  font-size: 9px;
  padding: 1px 5px;
  border-radius: 3px;
  background: rgba(255,255,255,0.05);
  color: var(--text-muted);
  border: 1px solid rgba(30,58,95,0.3);
}
.tag.score.high { color: #22c55e; border-color: rgba(34,197,94,0.3); }
.tag.score.mid { color: #eab308; border-color: rgba(234,179,8,0.3); }
.tag.score.low { color: #ef4444; border-color: rgba(239,68,68,0.3); }
.radar-chart {
  height: 120px;
  flex-shrink: 0;
}
.memory-section {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 4px 0;
  flex-shrink: 0;
}
.memory-label {
  font-size: 10px;
  color: var(--text-muted);
  flex-shrink: 0;
}
.memory-bar {
  flex: 1;
  height: 6px;
  background: rgba(255,255,255,0.05);
  border-radius: 3px;
  overflow: hidden;
}
.memory-fill {
  height: 100%;
  background: linear-gradient(90deg, #00d4ff, #00ffa3);
  border-radius: 3px;
  transition: width 1s ease;
}
.memory-value {
  font-size: 11px;
  color: var(--accent-primary);
  font-family: 'Share Tech Mono', monospace;
  flex-shrink: 0;
  width: 35px;
  text-align: right;
}
</style>
