<template>
  <div class="tech-panel overview-stats animate-fade-in" style="animation-delay: 0.1s">
    <div class="panel-title">实时概览</div>
    <div class="panel-body">
      <div class="stats-grid">
        <div class="stat-card" v-for="item in statItems" :key="item.label">
          <div class="stat-icon" :style="{ background: item.iconBg }">
            <span class="stat-icon-text">{{ item.icon }}</span>
          </div>
          <div class="stat-info">
            <div class="stat-value">
              <span class="counter-value" :style="{ color: item.color, fontSize: '22px' }">{{ item.value }}</span>
              <span class="stat-unit" v-if="item.unit">{{ item.unit }}</span>
            </div>
            <div class="stat-label">{{ item.label }}</div>
          </div>
          <div class="stat-bar">
            <div class="stat-bar-fill" :style="{ width: item.percent + '%', background: item.color }"></div>
          </div>
        </div>
      </div>
      <div class="pie-section">
        <div class="pie-title">路线车辆分布</div>
        <div ref="pieRef" class="pie-chart"></div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import * as echarts from 'echarts'
import { useSimulator } from '../../data/simulator'

const { state } = useSimulator()
const pieRef = ref<HTMLElement | null>(null)
let pieChart: echarts.ECharts | null = null

const statItems = computed(() => [
  {
    label: '在途车辆',
    value: state.stats.inTransit,
    unit: `/ ${state.stats.totalVehicles}`,
    color: '#00d4ff',
    percent: (state.stats.inTransit / state.stats.totalVehicles) * 100,
    icon: '🚛', iconBg: 'rgba(0,212,255,0.1)'
  },
  {
    label: '今日预警',
    value: state.stats.todayWarnings,
    unit: '起',
    color: state.stats.todayWarnings > 20 ? '#f97316' : '#eab308',
    percent: Math.min(state.stats.todayWarnings / 50 * 100, 100),
    icon: '⚠', iconBg: 'rgba(234,179,8,0.1)'
  },
  {
    label: '在线押运员',
    value: state.stats.onlineOperators,
    unit: '人',
    color: '#00ffa3',
    percent: (state.stats.onlineOperators / 25) * 100,
    icon: '👤', iconBg: 'rgba(0,255,163,0.1)'
  },
  {
    label: '完成任务',
    value: state.stats.completedTasks,
    unit: '单',
    color: '#a78bfa',
    percent: Math.min(state.stats.completedTasks / 100 * 100, 100),
    icon: '✓', iconBg: 'rgba(167,139,250,0.1)'
  },
])

// Route distribution pie chart
const routeDistribution = computed(() => {
  const counts: Record<string, number> = {}
  state.routes.forEach(r => { counts[r.name] = 0 })
  state.vehicles.forEach(v => {
    const route = state.routes.find(r => r.id === v.routeId)
    if (route) counts[route.name]++
  })
  return Object.entries(counts).map(([name, value]) => ({ name, value }))
})

const pieColors = ['#00d4ff', '#00ffa3', '#a78bfa', '#eab308', '#f97316', '#ef4444']

function updatePieChart() {
  if (!pieChart) return
  pieChart.setOption({
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(10,14,26,0.9)',
      borderColor: '#1e3a5f',
      textStyle: { color: '#e5e7eb', fontSize: 11 },
    },
    series: [{
      type: 'pie',
      radius: ['35%', '60%'],
      center: ['50%', '50%'],
      avoidLabelOverlap: true,
      itemStyle: { borderRadius: 4, borderColor: '#0a0e1a', borderWidth: 2 },
      label: { show: true, fontSize: 9, color: '#9ca3af', formatter: '{b}\n{d}%' },
      labelLine: { lineStyle: { color: '#1e3a5f' } },
      data: routeDistribution.value.map((d, i) => ({
        ...d,
        itemStyle: { color: pieColors[i % pieColors.length] },
      })),
    }],
  }, true)
}

onMounted(() => {
  nextTick(() => {
    if (pieRef.value) {
      pieChart = echarts.init(pieRef.value)
      updatePieChart()
    }
  })
})
onUnmounted(() => {
  pieChart?.dispose()
})

watch(routeDistribution, updatePieChart, { deep: true })
</script>

<style scoped>
.overview-stats { height: 100%; display: flex; flex-direction: column; }
.stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  flex-shrink: 0;
}
.stat-card {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  background: rgba(0, 212, 255, 0.02);
  border: 1px solid rgba(30, 58, 95, 0.4);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.3s;
  position: relative;
  overflow: hidden;
}
.stat-card:hover {
  background: rgba(0, 212, 255, 0.06);
  border-color: rgba(0, 212, 255, 0.3);
  transform: translateX(2px);
}
.stat-icon {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.stat-icon-text {
  font-size: 16px;
}
.stat-info {
  flex: 1;
  min-width: 0;
}
.stat-value {
  display: flex;
  align-items: baseline;
  gap: 3px;
}
.stat-unit {
  font-size: 10px;
  color: var(--text-muted);
}
.stat-label {
  font-size: 10px;
  color: var(--text-secondary);
  margin-top: 1px;
}
.stat-bar {
  width: 100%;
  height: 2px;
  background: rgba(255,255,255,0.05);
  border-radius: 1px;
  position: absolute;
  bottom: 0;
  left: 0;
}
.stat-bar-fill {
  height: 100%;
  border-radius: 1px;
  transition: width 0.8s ease;
}

.pie-section {
  flex: 1;
  min-height: 0;
  margin-top: 6px;
  display: flex;
  flex-direction: column;
}
.pie-title {
  font-size: 10px;
  color: var(--text-muted);
  margin-bottom: 2px;
  flex-shrink: 0;
}
.pie-chart {
  flex: 1;
  min-height: 80px;
}
</style>
