<template>
  <div class="tech-panel pre-departure animate-fade-in" style="animation-delay: 0.3s">
    <div class="panel-title">起运前智能准入</div>
    <div class="panel-body">
      <div class="task-area" v-if="currentTask">
        <div class="task-header">
          <span class="task-plate">{{ currentTask.plate }}</span>
          <span class="task-waybill">运单: {{ currentTask.waybillId }}</span>
          <span class="task-result" :class="currentTask.result || 'checking'">
            {{ currentTask.result === 'passed' ? '已通过' : currentTask.result === 'failed' ? '已拒绝' : '检查中' }}
          </span>
        </div>
        <div class="steps-row">
          <div
            v-for="step in currentTask.steps"
            :key="step.id"
            class="step-item"
            :class="step.status"
          >
            <div class="step-icon">
              <span v-if="step.status === 'passed'" class="icon-pass">✓</span>
              <span v-else-if="step.status === 'failed'" class="icon-fail">✕</span>
              <span v-else-if="step.status === 'checking'" class="icon-checking"></span>
              <span v-else class="icon-pending">{{ step.id }}</span>
            </div>
            <div class="step-name">{{ stepNames[step.id - 1] }}</div>
          </div>
        </div>
        <div class="fail-reason" v-if="currentTask.failReason">
          拒绝原因: {{ currentTask.failReason }}
        </div>
      </div>
      <div class="queue-area">
        <div class="queue-title">待发车辆队列</div>
        <div class="queue-list">
          <div class="queue-item" v-for="task in recentTasks" :key="task.id">
            <span class="queue-plate">{{ task.plate }}</span>
            <span class="queue-status" :class="task.result || 'checking'">
              {{ task.result === 'passed' ? '✓' : task.result === 'failed' ? '✕' : '...' }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSimulator } from '../../data/simulator'

const { state } = useSimulator()
const stepNames = ['身份核验', '资质校验', '运单匹配', '车辆检查', '准入判定']

const currentTask = computed(() => state.preDepartureTasks[0] || null)
const recentTasks = computed(() => state.preDepartureTasks.slice(1, 5))
</script>

<style scoped>
.pre-departure { height: 100%; }
.task-area { margin-bottom: 10px; }
.task-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}
.task-plate {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-bright);
  font-family: monospace;
}
.task-waybill {
  font-size: 11px;
  color: var(--text-muted);
  flex: 1;
}
.task-result {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 4px;
}
.task-result.checking { background: rgba(59,130,246,0.15); color: #3b82f6; }
.task-result.passed { background: rgba(34,197,94,0.15); color: #22c55e; }
.task-result.failed { background: rgba(239,68,68,0.15); color: #ef4444; }

.steps-row {
  display: flex;
  gap: 4px;
  align-items: flex-start;
}
.step-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
.step-icon {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: bold;
  border: 2px solid var(--border-color);
  color: var(--text-muted);
  background: var(--bg-panel);
  position: relative;
}
.step-item.passed .step-icon {
  border-color: #22c55e;
  color: #22c55e;
  background: rgba(34,197,94,0.1);
}
.step-item.failed .step-icon {
  border-color: #ef4444;
  color: #ef4444;
  background: rgba(239,68,68,0.1);
}
.step-item.checking .step-icon {
  border-color: #3b82f6;
  color: #3b82f6;
  background: rgba(59,130,246,0.1);
}
.icon-checking {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #3b82f6;
  animation: blink 1s infinite;
}
.step-name {
  font-size: 10px;
  color: var(--text-muted);
  text-align: center;
}
.step-item.passed .step-name { color: #22c55e; }
.step-item.failed .step-name { color: #ef4444; }
.step-item.checking .step-name { color: #3b82f6; }
.fail-reason {
  font-size: 11px;
  color: #ef4444;
  margin-top: 8px;
  padding: 4px 8px;
  background: rgba(239,68,68,0.08);
  border-radius: 4px;
}
.queue-area { margin-top: 8px; }
.queue-title {
  font-size: 11px;
  color: var(--text-muted);
  margin-bottom: 6px;
}
.queue-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.queue-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 8px;
  background: rgba(0,0,0,0.15);
  border-radius: 4px;
  font-size: 12px;
}
.queue-plate {
  color: var(--text-secondary);
  font-family: monospace;
}
.queue-status { font-size: 11px; }
.queue-status.checking { color: #3b82f6; }
.queue-status.passed { color: #22c55e; }
.queue-status.failed { color: #ef4444; }
</style>
