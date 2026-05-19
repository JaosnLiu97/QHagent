import { onMounted, onUnmounted, watch, type Ref } from 'vue'
import * as echarts from 'echarts'

const darkTheme = {
  backgroundColor: 'transparent',
  textStyle: { color: '#9ca3af' },
  title: { textStyle: { color: '#e5e7eb' } },
  legend: { textStyle: { color: '#9ca3af' } },
  line: { itemStyle: { borderWidth: 2 } },
}

export function useEcharts(containerRef: Ref<HTMLElement | null>, option: Ref<echarts.EChartsOption | null>) {
  let chart: echarts.ECharts | null = null

  function init() {
    if (!containerRef.value) return
    chart = echarts.init(containerRef.value)
    if (option.value) {
      chart.setOption({ ...darkTheme, ...option.value }, true)
    }
  }

  function resize() {
    chart?.resize()
  }

  function updateOption(newOption: echarts.EChartsOption) {
    if (chart) {
      chart.setOption({ ...darkTheme, ...newOption }, { notMerge: false, lazyUpdate: true })
    }
  }

  function dispose() {
    chart?.dispose()
    chart = null
  }

  onMounted(() => {
    init()
    window.addEventListener('resize', resize)
  })

  onUnmounted(() => {
    window.removeEventListener('resize', resize)
    dispose()
  })

  watch(option, (newOpt) => {
    if (newOpt && chart) {
      chart.setOption({ ...darkTheme, ...newOpt }, { notMerge: false, lazyUpdate: true })
    }
  }, { deep: true })

  return { updateOption, resize, dispose, getChart: () => chart }
}
