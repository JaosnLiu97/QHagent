<template>
  <div class="terminal-root">
    <div class="terminal-grid">
      <div class="cell header-cell"><TerminalHeader /></div>
      <div class="cell camera-cell"><TerminalCamera /></div>
      <div class="cell map-cell"><TerminalMap /></div>
      <div class="cell alerts-cell"><TerminalAlerts /></div>
      <div class="cell gauges-cell"><TerminalGauges /></div>
      <div class="cell driver-cell"><TerminalDriver /></div>
      <div class="cell emergency-cell"><TerminalEmergency /></div>
    </div>
    <router-link to="/" class="nav-cloud-btn">云端大屏 →</router-link>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useSimulator, store } from '../data/simulator'
import TerminalHeader from '../components/terminal/TerminalHeader.vue'
import TerminalCamera from '../components/terminal/TerminalCamera.vue'
import TerminalMap from '../components/terminal/TerminalMap.vue'
import TerminalAlerts from '../components/terminal/TerminalAlerts.vue'
import TerminalGauges from '../components/terminal/TerminalGauges.vue'
import TerminalDriver from '../components/terminal/TerminalDriver.vue'
import TerminalEmergency from '../components/terminal/TerminalEmergency.vue'

const { start, selectVehicle } = useSimulator()

onMounted(() => {
  start()
  if (!store.selectedVehicleId) {
    selectVehicle('v1')
  }
})
</script>

<style scoped>
.terminal-root {
  width: 100vw;
  height: 100vh;
  background: var(--bg-primary);
  overflow: hidden;
  position: relative;
}
.terminal-grid {
  display: grid;
  grid-template-rows: 56px 1fr 220px;
  grid-template-columns: 280px 1fr 300px;
  gap: 8px;
  height: 100%;
  padding: 8px;
}
.cell {
  min-height: 0;
  overflow: hidden;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  background: rgba(0,0,0,0.15);
}
.header-cell {
  grid-column: 1 / -1;
  border: none;
  background: transparent;
}
.camera-cell { grid-row: 2; grid-column: 1; }
.map-cell { grid-row: 2; grid-column: 2; }
.alerts-cell { grid-row: 3; grid-column: 2; }
.gauges-cell { grid-row: 3; grid-column: 1; }
.driver-cell { grid-row: 2; grid-column: 3; }
.emergency-cell { grid-row: 3; grid-column: 3; }

.nav-cloud-btn {
  position: fixed;
  top: 12px;
  right: 16px;
  z-index: 50;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 5px 14px;
  border: 1px solid rgba(0,212,255,0.3);
  border-radius: 16px;
  background: rgba(10,14,26,0.85);
  color: var(--accent-primary);
  font-size: 12px;
  text-decoration: none;
  transition: all 0.3s;
  backdrop-filter: blur(8px);
}
.nav-cloud-btn:hover {
  background: rgba(0,212,255,0.1);
  box-shadow: 0 0 10px rgba(0,212,255,0.15);
}
</style>
