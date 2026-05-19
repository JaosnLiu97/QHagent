<template>
  <div class="driver-detail">
    <div class="driver-list">
      <div
        class="driver-row"
        v-for="(d, i) in state.drivers"
        :key="d.id"
        :class="{ active: i === selectedIndex }"
        @click="selectDriver(i)"
      >
        <div class="row-avatar">{{ d.name.charAt(0) }}</div>
        <div class="row-info">
          <span class="row-name">{{ d.name }}</span>
          <span class="row-id">{{ d.workerId }}</span>
        </div>
        <span class="row-score" :class="scoreClass(d.safetyScore)">{{ d.safetyScore }}</span>
      </div>
    </div>
    <div class="driver-panel" v-if="selected">
      <div class="panel-header">
        <div class="avatar-lg">{{ selected.name.charAt(0) }}</div>
        <div>
          <div class="name-lg">{{ selected.name }}</div>
          <div class="tags-row">
            <span class="tag">{{ selected.workerId }}</span>
            <span class="tag">{{ selected.driveYears }}年驾龄</span>
            <span class="tag" :class="selected.qualification ? 'tag-ok' : 'tag-err'">
              {{ selected.qualification ? '资质有效' : '资质异常' }}
            </span>
          </div>
        </div>
      </div>
      <div class="chart-area">
        <div class="chart-title">行为画像雷达图</div>
        <div ref="radarRef" class="radar-box"></div>
      </div>
      <div class="memory-row">
        <span class="mem-label">边端记忆积累</span>
        <div class="mem-bar"><div class="mem-fill" :style="{ width: selected.memoryProgress + '%' }"></div></div>
        <span class="mem-val">{{ selected.memoryProgress }}%</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import * as echarts from 'echarts'
import { useSimulator } from '../../data/simulator'
import { DRIVER_BEHAVIOR_DIMS } from '../../utils/constants'

const { state } = useSimulator()
const radarRef = ref<HTMLElement | null>(null)
let radarChart: echarts.ECharts | null = null
const selectedIndex = ref(0)

const selected = computed(() => state.drivers[selectedIndex.value] || null)

function selectDriver(i: number) {
  selectedIndex.value = i
}

function scoreClass(score: number) {
  if (score > 80) return 'high'
  if (score > 60) return 'mid'
  return 'low'
}

function initRadar() {
  if (!radarRef.value) return
  radarChart = echarts.init(radarRef.value)
  updateRadar()
}

function updateRadar() {
  if (!radarChart || !selected.value) return
  const d = selected.value
  radarChart.setOption({
    backgroundColor: 'transparent',
    radar: {
      indicator: DRIVER_BEHAVIOR_DIMS.map(name => ({ name, max: 100 })),
      shape: 'polygon',
      radius: '70%',
      axisName: { color: '#9ca3af', fontSize: 10 },
      splitArea: { areaStyle: { color: ['rgba(0,212,255,0.02)', 'rgba(0,212,255,0.04)'] } },
      splitLine: { lineStyle: { color: '#1e3a5f' } },
      axisLine: { lineStyle: { color: '#1e3a5f' } },
    },
    series: [{
      type: 'radar',
      data: [{
        value: d.behaviorVector,
        name: d.name,
        lineStyle: { color: '#00d4ff', width: 2 },
        areaStyle: { color: 'rgba(0,212,255,0.15)' },
        itemStyle: { color: '#00d4ff' },
      }],
    }],
  } as echarts.EChartsOption, true)
}

onMounted(() => {
  nextTick(initRadar)
})
onUnmounted(() => {
  radarChart?.dispose()
})

watch(selectedIndex, () => {
  nextTick(updateRadar)
})
</script>

<style scoped>
.driver-detail {
  display: flex;
  height: 100%;
  gap: 12px;
  padding: 12px;
}
.driver-list {
  width: 180px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex-shrink: 0;
}
.driver-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  border: 1px solid transparent;
}
.driver-row:hover {
  background: rgba(0, 212, 255, 0.05);
}
.driver-row.active {
  background: rgba(0, 212, 255, 0.08);
  border-color: rgba(0, 212, 255, 0.3);
}
.row-avatar {
  width: 28px; height: 28px;
  border-radius: 50%;
  background: rgba(0,212,255,0.15);
  display: flex; align-items: center; justify-content: center;
  font-size: 12px; font-weight: 700;
  color: var(--accent-primary);
  flex-shrink: 0;
}
.row-info {
  flex: 1;
  min-width: 0;
}
.row-name {
  display: block;
  font-size: 12px;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.row-id {
  font-size: 10px;
  color: var(--text-muted);
}
.row-score {
  font-family: 'Share Tech Mono', monospace;
  font-size: 13px;
  font-weight: 700;
  flex-shrink: 0;
}
.row-score.high { color: #22c55e; }
.row-score.mid { color: #eab308; }
.row-score.low { color: #ef4444; }

.driver-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.panel-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
  flex-shrink: 0;
}
.avatar-lg {
  width: 44px; height: 44px;
  border-radius: 50%;
  background: linear-gradient(135deg, rgba(0,212,255,0.2), rgba(0,255,163,0.2));
  border: 2px solid rgba(0,212,255,0.3);
  display: flex; align-items: center; justify-content: center;
  font-size: 18px; font-weight: 700;
  color: var(--accent-primary);
}
.name-lg {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-bright);
}
.tags-row {
  display: flex;
  gap: 6px;
  margin-top: 4px;
}
.tag {
  font-size: 10px;
  padding: 2px 8px;
  border-radius: 4px;
  background: rgba(255,255,255,0.05);
  color: var(--text-muted);
  border: 1px solid rgba(30,58,95,0.3);
}
.tag-ok { color: #22c55e; border-color: rgba(34,197,94,0.3); }
.tag-err { color: #ef4444; border-color: rgba(239,68,68,0.3); }

.chart-area {
  flex: 1;
  min-height: 0;
}
.chart-title {
  font-size: 11px;
  color: var(--text-muted);
  margin-bottom: 4px;
}
.radar-box {
  width: 100%;
  height: calc(100% - 20px);
  min-height: 150px;
}

.memory-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  margin-top: 8px;
}
.mem-label {
  font-size: 11px;
  color: var(--text-muted);
  flex-shrink: 0;
}
.mem-bar {
  flex: 1;
  height: 6px;
  background: rgba(255,255,255,0.05);
  border-radius: 3px;
  overflow: hidden;
}
.mem-fill {
  height: 100%;
  background: linear-gradient(90deg, #00d4ff, #00ffa3);
  border-radius: 3px;
  transition: width 0.8s ease;
}
.mem-val {
  font-size: 12px;
  color: var(--accent-primary);
  font-family: 'Share Tech Mono', monospace;
  flex-shrink: 0;
  width: 40px;
  text-align: right;
}

::-webkit-scrollbar { width: 4px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: rgba(30,58,95,0.4); border-radius: 2px; }
</style>
