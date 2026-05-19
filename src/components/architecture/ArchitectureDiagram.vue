<template>
  <div class="tech-panel arch-diagram animate-fade-in" style="animation-delay: 0.2s">
    <div class="panel-title">云端功能中枢</div>
    <div class="panel-body arch-body">
      <div class="arch-purpose">
        <b>当前用途</b>
        <span>汇聚人车货路环五维数据，输出风险等级、干预动作和应急联动。</span>
      </div>

      <div class="arch-steps">
        <div
          v-for="item in modules"
          :key="item.no"
          class="arch-step"
          :class="{ active: item.active, warn: item.warn, danger: item.danger }"
        >
          <span>{{ item.no }}</span>
          <div>
            <b>{{ item.title }}</b>
            <em>{{ item.desc }}</em>
          </div>
        </div>
      </div>

      <div class="data-loop">
        <span>车端感知</span>
        <i></i>
        <span>云端研判</span>
        <i></i>
        <span>指令下发</span>
        <i></i>
        <span>闭环记录</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSimulator } from '../../data/simulator'

const { state } = useSimulator()

const modules = computed(() => [
  { no: '01', title: '多车监管', desc: '位置、轨迹、速度、任务状态', active: true },
  { no: '02', title: '风险研判', desc: '五维融合，输出风险等级', active: state.activeScenario.id >= 2, warn: state.activeScenario.id >= 3 },
  { no: '03', title: '远程干预', desc: '押运员提醒、路线策略下发', active: state.activeScenario.id >= 4, warn: state.activeScenario.id >= 4 },
  { no: '04', title: '应急联动', desc: '企业、公安、应急、环保协同', active: state.activeScenario.id >= 5, danger: state.activeScenario.id >= 5 },
])
</script>

<style scoped>
.arch-diagram {
  height: 100%;
  display: flex;
  flex-direction: column;
}
.arch-body {
  display: flex;
  flex-direction: column;
  gap: 7px;
  overflow: hidden;
}
.arch-purpose {
  padding: 8px 9px;
  border-radius: 8px;
  background: rgba(0,212,255,0.08);
  border: 1px solid rgba(0,212,255,0.22);
}
.arch-purpose b {
  display: block;
  color: #00d4ff;
  font-size: 12px;
  margin-bottom: 3px;
}
.arch-purpose span {
  display: block;
  color: #dbeafe;
  font-size: 10px;
  line-height: 1.45;
}
.arch-steps {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 7px;
  min-height: 0;
}
.arch-step {
  display: grid;
  grid-template-columns: 30px 1fr;
  gap: 7px;
  align-items: center;
  min-height: 58px;
  padding: 7px;
  border-radius: 8px;
  border: 1px solid rgba(30,58,95,0.55);
  background: rgba(2,6,23,0.30);
}
.arch-step span {
  width: 28px;
  height: 28px;
  display: grid;
  place-items: center;
  border-radius: 6px;
  color: #38bdf8;
  background: rgba(56,189,248,0.10);
  font-family: 'Share Tech Mono', monospace;
  font-size: 11px;
  font-weight: 800;
}
.arch-step b {
  display: block;
  color: #f8fafc;
  font-size: 12px;
  margin-bottom: 2px;
}
.arch-step em {
  display: block;
  color: #94a3b8;
  font-style: normal;
  font-size: 10px;
  line-height: 1.3;
}
.arch-step.active {
  border-color: rgba(34,197,94,0.42);
  box-shadow: inset 0 0 16px rgba(34,197,94,0.08);
}
.arch-step.active span {
  color: #22c55e;
  background: rgba(34,197,94,0.12);
}
.arch-step.warn {
  border-color: rgba(251,191,36,0.55);
  box-shadow: inset 0 0 16px rgba(251,191,36,0.08);
}
.arch-step.warn span {
  color: #facc15;
  background: rgba(250,204,21,0.13);
}
.arch-step.danger {
  border-color: rgba(244,63,94,0.70);
  box-shadow: inset 0 0 20px rgba(244,63,94,0.12);
}
.arch-step.danger span {
  color: #f43f5e;
  background: rgba(244,63,94,0.14);
}
.data-loop {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-top: 0;
  padding-top: 6px;
  border-top: 1px solid rgba(30,58,95,0.45);
  color: #a7f3d0;
  font-size: 10px;
  white-space: nowrap;
}
.data-loop i {
  flex: 1;
  min-width: 8px;
  height: 1px;
  background: linear-gradient(90deg, #00d4ff, transparent);
}
</style>
