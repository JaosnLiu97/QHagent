import type { Vehicle } from '../data/types'

function frame(ctx: CanvasRenderingContext2D, w: number, h: number, title: string, plate?: string) {
  ctx.fillStyle = '#070b14'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = 'rgba(56,189,248,0.22)'
  ctx.lineWidth = 1
  ctx.strokeRect(8, 8, w - 16, h - 16)
  ctx.fillStyle = 'rgba(8,13,24,0.86)'
  ctx.fillRect(0, 0, w, 22)
  ctx.fillStyle = '#cbd5e1'
  ctx.font = '600 11px "Microsoft YaHei", sans-serif'
  ctx.fillText(`${title} | ${new Date().toLocaleTimeString()} | ${plate || '京危001'}`, 10, 15)
}

export function drawDMS(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, plate?: string) {
  frame(ctx, w, h, 'DMS', plate)

  const cx = w / 2
  const cy = h / 2 - 4
  const fatigueScore = 28 + Math.max(0, Math.sin(t * 0.025)) * 34
  const alert = fatigueScore > 48
  const color = alert ? '#facc15' : '#22c55e'

  ctx.strokeStyle = 'rgba(56,189,248,0.45)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.ellipse(cx, cy, Math.min(42, w * 0.12), Math.min(54, h * 0.28), 0, 0, Math.PI * 2)
  ctx.stroke()

  ctx.strokeStyle = color
  ctx.lineWidth = 2
  ctx.strokeRect(cx - 34, cy - 24, 68, 42)

  const blinkPhase = Math.sin(t * 0.06) > 0.74
  const eyeH = blinkPhase ? 2 : 7
  ctx.fillStyle = '#06b6d4'
  ctx.fillRect(cx - 27, cy - 9, 18, eyeH)
  ctx.fillRect(cx + 9, cy - 9, 18, eyeH)

  ctx.fillStyle = color
  ctx.font = '700 13px "Microsoft YaHei", sans-serif'
  ctx.fillText(`疲劳度 ${fatigueScore.toFixed(0)}%`, 14, h - 21)
  ctx.fillStyle = '#cbd5e1'
  ctx.font = '11px "Microsoft YaHei", sans-serif'
  ctx.fillText(`眨眼 ${(5 + Math.sin(t * 0.03) * 2).toFixed(0)} 次/分`, w - 108, h - 21)
}

export function drawADAS(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, plate?: string) {
  frame(ctx, w, h, 'ADAS', plate)

  const vanishY = h * 0.28
  const vanishX = w / 2
  const roadBottom = h - 6

  ctx.fillStyle = '#1f2937'
  ctx.beginPath()
  ctx.moveTo(w * 0.08, roadBottom)
  ctx.lineTo(vanishX - 24, vanishY)
  ctx.lineTo(vanishX + 24, vanishY)
  ctx.lineTo(w * 0.92, roadBottom)
  ctx.closePath()
  ctx.fill()

  ctx.strokeStyle = 'rgba(226,232,240,0.46)'
  ctx.lineWidth = 2
  ctx.setLineDash([12, 10])
  ;[
    [vanishX, vanishY, vanishX, roadBottom],
    [vanishX - 48, vanishY + 24, w * 0.24, roadBottom],
    [vanishX + 48, vanishY + 24, w * 0.76, roadBottom],
  ].forEach(([x1, y1, x2, y2]) => {
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()
  })
  ctx.setLineDash([])

  const carY = h * 0.34 + Math.sin(t * 0.035) * 10
  const carW = Math.max(34, w * 0.16)
  const carH = carW * 0.54
  const carX = vanishX - carW / 2 + Math.sin(t * 0.025) * 6
  ctx.strokeStyle = '#22c55e'
  ctx.lineWidth = 2
  ctx.strokeRect(carX, carY, carW, carH)
  ctx.fillStyle = 'rgba(34,197,94,0.12)'
  ctx.fillRect(carX, carY, carW, carH)
  ctx.fillStyle = '#22c55e'
  ctx.font = '700 12px "Microsoft YaHei", sans-serif'
  ctx.fillText(`${(18 + Math.sin(t * 0.03) * 6).toFixed(0)}m`, carX + carW + 7, carY + carH / 2 + 4)

  if (Math.sin(t * 0.018) > 0.62) {
    const alertX = w * 0.78
    ctx.strokeStyle = '#facc15'
    ctx.lineWidth = 2
    ctx.strokeRect(alertX - 12, h * 0.46, 24, 24)
    ctx.fillStyle = '#facc15'
    ctx.font = '700 11px "Microsoft YaHei", sans-serif'
    ctx.fillText('车道偏离', alertX - 22, h * 0.46 + 42)
  }

  ctx.fillStyle = '#38bdf8'
  ctx.font = '700 13px "Share Tech Mono", monospace'
  ctx.fillText(`${(48 + Math.sin(t * 0.02) * 10).toFixed(0)} km/h`, w - 86, h - 14)
}

export function drawTank(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, vehicle?: Vehicle) {
  frame(ctx, w, h, '罐体', vehicle?.plate)

  const gauges = vehicle
    ? [
        { label: '温度', value: vehicle.tankTemp, unit: 'C', min: 0, max: 90, warn: 55, danger: 70, cx: w * 0.18, cy: h * 0.52, lowDanger: false },
        { label: '压力', value: vehicle.tankPressure, unit: 'MPa', min: 0, max: 0.5, warn: 0.32, danger: 0.4, cx: w * 0.5, cy: h * 0.52, lowDanger: false },
        { label: '液位', value: vehicle.tankLevel, unit: '%', min: 0, max: 100, warn: 22, danger: 12, cx: w * 0.82, cy: h * 0.52, lowDanger: true },
      ]
    : [
        { label: '温度', value: 38 + Math.sin(t * 0.015) * 10, unit: 'C', min: 0, max: 90, warn: 55, danger: 70, cx: w * 0.18, cy: h * 0.52, lowDanger: false },
        { label: '压力', value: 0.22 + Math.sin(t * 0.01) * 0.06, unit: 'MPa', min: 0, max: 0.5, warn: 0.32, danger: 0.4, cx: w * 0.5, cy: h * 0.52, lowDanger: false },
        { label: '液位', value: 78 + Math.sin(t * 0.008) * 8, unit: '%', min: 0, max: 100, warn: 22, danger: 12, cx: w * 0.82, cy: h * 0.52, lowDanger: true },
      ]

  const r = Math.min(w, h) * 0.18
  gauges.forEach(g => {
    const normalizedVal = Math.max(0, Math.min(1, (g.value - g.min) / (g.max - g.min)))
    const endAngle = Math.PI * 0.78 + normalizedVal * Math.PI * 1.44
    const isDanger = g.lowDanger ? g.value < g.danger : g.value > g.danger
    const isWarn = g.lowDanger ? g.value < g.warn : g.value > g.warn
    const color = isDanger ? '#f43f5e' : isWarn ? '#facc15' : '#22c55e'

    ctx.strokeStyle = 'rgba(56,189,248,0.18)'
    ctx.lineWidth = 7
    ctx.beginPath()
    ctx.arc(g.cx, g.cy, r, Math.PI * 0.78, Math.PI * 2.22)
    ctx.stroke()

    ctx.strokeStyle = color
    ctx.lineWidth = 7
    ctx.beginPath()
    ctx.arc(g.cx, g.cy, r, Math.PI * 0.78, endAngle)
    ctx.stroke()

    ctx.fillStyle = color
    ctx.font = '800 16px "Share Tech Mono", monospace'
    ctx.textAlign = 'center'
    ctx.fillText(g.value.toFixed(g.unit === 'MPa' ? 2 : 1), g.cx, g.cy + 5)
    ctx.fillStyle = '#94a3b8'
    ctx.font = '10px "Microsoft YaHei", sans-serif'
    ctx.fillText(g.unit, g.cx, g.cy + 19)
    ctx.fillStyle = '#cbd5e1'
    ctx.font = '12px "Microsoft YaHei", sans-serif'
    ctx.fillText(g.label, g.cx, g.cy + r + 24)
  })
  ctx.textAlign = 'left'
}

export function drawRoad(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, plate?: string) {
  frame(ctx, w, h, '路侧', plate)

  ctx.fillStyle = '#182433'
  ctx.fillRect(0, h * 0.62, w, h * 0.38)
  ctx.strokeStyle = 'rgba(148,163,184,0.25)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, h * 0.62)
  ctx.lineTo(w, h * 0.62)
  ctx.stroke()

  for (let i = 0; i < 5; i++) {
    const x = ((i * 78 + t * 1.5) % (w + 50)) - 25
    ctx.strokeStyle = 'rgba(34,197,94,0.38)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(x, h * 0.62)
    ctx.lineTo(x, h * 0.34)
    ctx.stroke()
    ctx.fillStyle = 'rgba(34,197,94,0.18)'
    ctx.beginPath()
    ctx.arc(x, h * 0.34, 11, 0, Math.PI * 2)
    ctx.fill()
  }

  const rearX = w * 0.74 + Math.sin(t * 0.03) * 18
  ctx.strokeStyle = '#38bdf8'
  ctx.lineWidth = 2
  ctx.strokeRect(rearX - 16, h * 0.5, 32, 20)
  ctx.fillStyle = '#38bdf8'
  ctx.font = '700 11px "Microsoft YaHei", sans-serif'
  ctx.fillText('后车 45m', rearX - 24, h * 0.5 - 8)

  if (Math.sin(t * 0.012) > 0.66) {
    ctx.strokeStyle = '#fb923c'
    ctx.strokeRect(w * 0.2, h * 0.48, 24, 34)
    ctx.fillStyle = '#fb923c'
    ctx.fillText('行人 2.5m', w * 0.2 - 15, h * 0.48 + 50)
  }
}
