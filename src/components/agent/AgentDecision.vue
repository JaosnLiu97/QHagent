<template>
  <div class="tech-panel agent-decision animate-fade-in" style="animation-delay: 0.5s">
    <div class="panel-title">智能体当前动作</div>
    <div class="panel-body">
      <div class="decision-focus" :class="`level-${state.activeScenario.id}`">
        <span>当前结论</span>
        <b>{{ latestDecision?.judgment || '运输状态正常' }}</b>
        <em>置信度 {{ latestDecision ? Math.round(latestDecision.confidence * 100) : 96 }}%</em>
      </div>

      <div class="action-chain">
        <div class="chain-step done">
          <span>感知</span>
          <b>{{ shortText(latestDecision?.perception || '五维数据正常') }}</b>
        </div>
        <div class="chain-step active">
          <span>研判</span>
          <b>{{ state.activeScenario.name }}</b>
        </div>
        <div class="chain-step" :class="{ active: state.activeScenario.id >= 3 }">
          <span>执行</span>
          <b>{{ latestDecision?.action || '持续监测' }}</b>
        </div>
      </div>

      <details class="decision-details">
        <summary>查看最近研判细则</summary>
        <div class="decision-log">
          <div class="log-entry" v-for="d in recentDecisions" :key="d.id">
            <span class="log-time">{{ formatTime(d.timestamp) }}</span>
            <span class="log-text">{{ d.perception }} / {{ d.judgment }} / {{ d.action }}</span>
          </div>
        </div>
      </details>

      <div class="perf-bar">
        <span>延迟 <b>{{ avgLatency }}ms</b></span>
        <span>模型 <b>v2.3.1</b></span>
        <span>算力 <b>{{ computeLoad }}%</b></span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useSimulator } from '../../data/simulator'

const { state } = useSimulator()
const recentDecisions = computed(() => state.decisions.slice(0, 4))
const latestDecision = computed(() => recentDecisions.value[0])

const avgLatency = computed(() => {
  if (state.decisions.length === 0) return 0
  return Math.round(state.decisions.slice(0, 10).reduce((s, d) => s + d.latency, 0) / Math.min(state.decisions.length, 10))
})

const computeLoad = ref(62)
let perfTimer: ReturnType<typeof setInterval>
onMounted(() => {
  perfTimer = setInterval(() => {
    computeLoad.value = 55 + Math.floor(Math.sin(Date.now() / 5000) * 10 + 10)
  }, 3000)
})
onUnmounted(() => clearInterval(perfTimer))

function formatTime(ts: number) {
  const d = new Date(ts)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`
}

function shortText(text: string) {
  return text.replace(/^\[[^\]]+\]\s*/, '').slice(0, 28)
}
</script>

<style scoped>
.agent-decision { height: 100%; display: flex; flex-direction: column; }
.decision-focus {
  padding: 10px;
  border-radius: 8px;
  border: 1px solid rgba(34,197,94,0.32);
  background: rgba(34,197,94,0.08);
  margin-bottom: 8px;
}
.decision-focus span { display: block; color: #94a3b8; font-size: 10px; }
.decision-focus b { display: block; margin-top: 4px; color: #f8fafc; font-size: 14px; line-height: 1.35; }
.decision-focus em { display: block; margin-top: 4px; color: #22c55e; font-style: normal; font-size: 11px; }
.decision-focus.level-3 { border-color: rgba(250,204,21,0.45); background: rgba(250,204,21,0.08); }
.decision-focus.level-4 { border-color: rgba(251,146,60,0.52); background: rgba(251,146,60,0.1); }
.decision-focus.level-5 { border-color: rgba(244,63,94,0.62); background: rgba(244,63,94,0.12); }
.action-chain { display: flex; flex-direction: column; gap: 6px; margin-bottom: 8px; }
.chain-step {
  padding: 7px;
  border-radius: 6px;
  border: 1px solid rgba(30,58,95,0.5);
  background: rgba(0,0,0,0.15);
}
.chain-step.done { border-color: rgba(0,212,255,0.35); }
.chain-step.active { border-color: rgba(0,255,163,0.38); background: rgba(0,255,163,0.06); }
.chain-step span { color: #38bdf8; font-size: 10px; font-weight: 700; }
.chain-step b { display: block; color: #cbd5e1; font-size: 11px; line-height: 1.4; margin-top: 2px; }
.decision-details {
  flex: 1;
  min-height: 0;
  border-top: 1px solid rgba(30,58,95,0.45);
  padding-top: 6px;
}
.decision-details summary {
  cursor: pointer;
  color: #00d4ff;
  font-size: 11px;
  margin-bottom: 6px;
}
.decision-log { max-height: 96px; overflow-y: auto; display: flex; flex-direction: column; gap: 5px; }
.log-entry { font-size: 10px; color: #cbd5e1; line-height: 1.45; border-left: 2px solid rgba(56,189,248,0.35); padding-left: 6px; }
.log-time { color: #64748b; margin-right: 5px; font-family: 'Share Tech Mono', monospace; }
.perf-bar {
  display: flex;
  justify-content: space-between;
  gap: 6px;
  padding-top: 6px;
  font-size: 10px;
  color: #94a3b8;
  border-top: 1px solid rgba(30,58,95,0.3);
}
.perf-bar b { color: #00d4ff; font-family: 'Share Tech Mono', monospace; }
</style>
