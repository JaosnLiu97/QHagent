<template>
  <div class="dashboard-root">
    <HeaderBar />
    <main class="dashboard-body">
      <div class="col-left">
        <div class="panel-slot overview-slot"><OverviewStats /></div>
        <div class="panel-slot arch-slot"><ArchitectureDiagram /></div>
        <div class="panel-slot pre-slot"><PreDeparture /></div>
      </div>
      <div class="col-center">
        <div class="panel-slot"><MainMap /></div>
      </div>
      <div class="col-right">
        <div class="panel-slot"><WarningPanel /></div>
        <div class="panel-slot"><AgentDecision /></div>
        <div class="panel-slot"><DriverProfile @show-driver="showDriverProfile = true" /></div>
      </div>
    </main>
    <StatusBar />

    <!-- Video Grid Popup -->
    <transition name="overlay-fade">
      <div class="overlay-backdrop" v-if="showVideo" @click="showVideo = false">
        <div class="overlay-container video-overlay" @click.stop>
          <div class="overlay-header">
            <span>车载多模态感知</span>
            <span class="overlay-close" @click="showVideo = false">✕</span>
          </div>
          <VideoGrid />
        </div>
      </div>
    </transition>

    <!-- Driver Profile Popup -->
    <transition name="overlay-fade">
      <div class="overlay-backdrop" v-if="showDriverProfile" @click="showDriverProfile = false">
        <div class="overlay-container driver-overlay" @click.stop>
          <div class="overlay-header">
            <span>驾驶员详情</span>
            <span class="overlay-close" @click="showDriverProfile = false">✕</span>
          </div>
          <DriverProfileDetail />
        </div>
      </div>
    </transition>

    <!-- Video toggle button -->
    <button class="video-toggle-btn" @click="showVideo = !showVideo">
      <span class="btn-icon">▶</span>
      <span>车载感知</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import HeaderBar from '../components/layout/HeaderBar.vue'
import StatusBar from '../components/layout/StatusBar.vue'
import OverviewStats from '../components/overview/OverviewStats.vue'
import ArchitectureDiagram from '../components/architecture/ArchitectureDiagram.vue'
import PreDeparture from '../components/pre-departure/PreDeparture.vue'
import MainMap from '../components/map/MainMap.vue'
import VideoGrid from '../components/video/VideoGrid.vue'
import WarningPanel from '../components/warning/WarningPanel.vue'
import AgentDecision from '../components/agent/AgentDecision.vue'
import DriverProfile from '../components/driver/DriverProfile.vue'
import DriverProfileDetail from '../components/driver/DriverProfileDetail.vue'
import { useSimulator } from '../data/simulator'

const { start } = useSimulator()
const showVideo = ref(false)
const showDriverProfile = ref(false)

onMounted(() => {
  start()
})
</script>

<style>
.dashboard-root {
  width: 100vw;
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--bg-primary);
  position: relative;
}

.dashboard-body {
  flex: 1;
  display: grid;
  grid-template-columns: 18% 64% 18%;
  gap: var(--panel-gap);
  padding: var(--panel-gap);
  overflow: hidden;
  min-height: 0;
}

.col-left, .col-right {
  display: flex;
  flex-direction: column;
  gap: var(--panel-gap);
  min-height: 0;
  overflow: hidden;
}

.col-left > .panel-slot,
.col-right > .panel-slot {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.col-left > .overview-slot { flex: 1.05; }
.col-left > .arch-slot { flex: 1.24; }
.col-left > .pre-slot { flex: 0.96; }

.col-center {
  display: flex;
  flex-direction: column;
  gap: var(--panel-gap);
  min-height: 0;
}

.col-center > .panel-slot {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.panel-slot {
  min-height: 0;
  overflow: hidden;
}

.animate-fade-in {
  animation: fadeInUp 0.5s ease-out both;
}

/* Overlay */
.overlay-backdrop {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(4px);
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
}

.overlay-container {
  background: var(--bg-primary);
  border: 1px solid var(--accent-primary);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 0 40px rgba(0, 212, 255, 0.15);
}

.video-overlay {
  width: 75vw;
  height: 65vh;
  display: flex;
  flex-direction: column;
}

.driver-overlay {
  width: 55vw;
  height: 50vh;
  display: flex;
  flex-direction: column;
}

.overlay-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px;
  font-size: 14px;
  font-weight: 600;
  color: var(--accent-primary);
  border-bottom: 1px solid var(--border-color);
  flex-shrink: 0;
}

.overlay-close {
  cursor: pointer;
  color: var(--text-muted);
  font-size: 16px;
  transition: color 0.2s;
}
.overlay-close:hover { color: var(--text-primary); }

.overlay-container .tech-panel {
  border: none;
  border-radius: 0;
  flex: 1;
}
.overlay-container .tech-panel::before,
.overlay-container .tech-panel::after {
  display: none;
}

/* Video toggle button */
.video-toggle-btn {
  position: fixed;
  bottom: 52px;
  right: 16px;
  z-index: 50;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border: 1px solid var(--accent-primary);
  border-radius: 20px;
  background: rgba(10, 14, 26, 0.9);
  color: var(--accent-primary);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.3s;
  backdrop-filter: blur(8px);
}
.video-toggle-btn:hover {
  background: rgba(0, 212, 255, 0.1);
  box-shadow: 0 0 12px rgba(0, 212, 255, 0.2);
}
.btn-icon {
  font-size: 10px;
}

/* Overlay transitions */
.overlay-fade-enter-active { transition: all 0.3s ease; }
.overlay-fade-leave-active { transition: all 0.2s ease; }
.overlay-fade-enter-from, .overlay-fade-leave-to {
  opacity: 0;
}
.overlay-fade-enter-from .overlay-container,
.overlay-fade-leave-to .overlay-container {
  transform: scale(0.95);
}
</style>
