<template>
  <div class="tech-panel warning-panel animate-fade-in" style="animation-delay: 0.4s">
    <div class="panel-title">
      <span>分级预警处置</span>
      <span class="unhandled-badge" v-if="unhandledCount > 0">{{ unhandledCount }} 未处理</span>
    </div>
    <div class="panel-body">
      <div class="current-warning" :class="`level-${state.activeScenario.id}`">
        <div>
          <span>当前主车</span>
          <b>{{ mainVehicle?.plate || '京危001' }}</b>
        </div>
        <div>
          <span>当前等级</span>
          <b>{{ currentLevelText }}</b>
        </div>
        <p>{{ state.activeScenario.summary }}</p>
      </div>

      <div class="level-title">按“事件处置动作”聚合，不是车辆数量</div>
      <div class="level-indicators">
        <div class="level-card" v-for="lvl in levels" :key="lvl.level" :class="[`l${lvl.level}`, { active: state.activeScenario.level === lvl.level }]">
          <div class="level-top">
            <b>{{ lvl.name }}</b>
            <span>{{ lvl.count }}</span>
          </div>
          <em>{{ lvl.action }}</em>
        </div>
      </div>

      <div class="warning-list">
        <div
          class="warning-item"
          v-for="w in recentWarnings"
          :key="w.id"
          :style="{ borderLeftColor: getColor(w.level) }"
          :class="{ handled: w.handled }"
        >
          <div class="w-main">
            <span class="w-level" :style="{ color: getColor(w.level) }">L{{ w.level }}</span>
            <span class="w-desc">{{ w.desc }}</span>
          </div>
          <button v-if="!w.handled" class="handle-btn" @click="handleWarning(w.id)">处理</button>
          <span v-else class="handled-tag">已处理</span>
        </div>
        <div class="warning-empty" v-if="recentWarnings.length === 0">暂无预警事件</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSimulator } from '../../data/simulator'
import { WARNING_LEVEL_CONFIG } from '../../utils/constants'

const { state, handleWarning } = useSimulator()
const mainVehicle = computed(() => state.vehicles[0])

const levels = computed(() => [
  { level: 1, name: '一级提示', count: state.stats.l1Count, action: '车端屏幕 + 语音提醒' },
  { level: 2, name: '二级预警', count: state.stats.l2Count, action: '声光告警 + 云端记录' },
  { level: 3, name: '三级警示', count: state.stats.l3Count, action: '远程押运员介入' },
  { level: 4, name: '四级报警', count: state.stats.l4Count, action: '企业 + 社会应急联动' },
])

const recentWarnings = computed(() => state.warnings.slice(0, 4))
const unhandledCount = computed(() => state.warnings.filter(w => !w.handled).length)
const currentLevelText = computed(() => state.activeScenario.level ? `L${state.activeScenario.level} ${state.activeScenario.name}` : '正常监测')

function getColor(level: number) {
  return WARNING_LEVEL_CONFIG[level as keyof typeof WARNING_LEVEL_CONFIG]?.color || '#9ca3af'
}
</script>

<style scoped>
.warning-panel { height: 100%; display: flex; flex-direction: column; }
.unhandled-badge {
  margin-left: auto;
  font-size: 10px;
  padding: 2px 8px;
  border-radius: 10px;
  background: rgba(239,68,68,0.15);
  color: #ef4444;
  font-weight: 700;
}
.current-warning {
  padding: 9px;
  border-radius: 8px;
  background: rgba(34,197,94,0.08);
  border: 1px solid rgba(34,197,94,0.28);
  margin-bottom: 8px;
}
.current-warning > div {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  font-size: 10px;
  color: #94a3b8;
}
.current-warning b { color: #f8fafc; }
.current-warning p { margin: 7px 0 0; color: #dbeafe; font-size: 11px; line-height: 1.45; }
.current-warning.level-3 { border-color: rgba(250,204,21,0.45); background: rgba(250,204,21,0.08); }
.current-warning.level-4 { border-color: rgba(251,146,60,0.5); background: rgba(251,146,60,0.10); }
.current-warning.level-5 { border-color: rgba(244,63,94,0.62); background: rgba(244,63,94,0.12); }
.level-title { font-size: 10px; color: #94a3b8; margin-bottom: 5px; }
.level-indicators {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 5px;
  margin-bottom: 8px;
}
.level-card {
  padding: 7px;
  border-radius: 6px;
  background: rgba(0,0,0,0.18);
  border: 1px solid rgba(30,58,95,0.45);
}
.level-card.active { box-shadow: inset 0 0 18px rgba(255,255,255,0.08), 0 0 12px rgba(0,212,255,0.14); }
.level-top { display: flex; align-items: center; justify-content: space-between; }
.level-top b { font-size: 11px; color: #e5e7eb; }
.level-top span { font-family: 'Orbitron', monospace; font-size: 18px; font-weight: 800; }
.level-card em { display: block; margin-top: 3px; font-style: normal; color: #94a3b8; font-size: 9px; }
.l1 .level-top span { color: #3b82f6; }
.l2 .level-top span { color: #eab308; }
.l3 .level-top span { color: #f97316; }
.l4 .level-top span { color: #ef4444; }
.warning-list { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 5px; }
.warning-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px;
  border-left: 3px solid;
  background: rgba(0,0,0,0.14);
  border-radius: 0 5px 5px 0;
  font-size: 11px;
}
.warning-item.handled { opacity: 0.45; }
.w-main { flex: 1; min-width: 0; display: flex; align-items: center; gap: 6px; }
.w-level { font-weight: 800; font-family: 'Orbitron', monospace; }
.w-desc { color: #cbd5e1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.handle-btn {
  font-size: 9px;
  padding: 2px 6px;
  border-radius: 3px;
  border: 1px solid rgba(0,212,255,0.3);
  background: rgba(0,212,255,0.1);
  color: #00d4ff;
  cursor: pointer;
}
.handled-tag { font-size: 9px; color: #22c55e; }
.warning-empty { text-align: center; padding: 10px; color: #22c55e; font-size: 12px; }
</style>
