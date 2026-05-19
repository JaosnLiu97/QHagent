import type { Driver } from '../data/types'

function clamp(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)))
}

export function driverAbilityVector(driver: Driver) {
  const vector = driver.behaviorVector
  return [
    clamp(100 - (vector[0] || 0)),
    clamp(vector[1] || 0),
    clamp(vector[2] || 0),
    clamp(vector[3] || 0),
    clamp(100 - (vector[4] || 0)),
    clamp(100 - (vector[5] || 0)),
  ]
}

export function driverCompositeScore(driver: Driver) {
  const values = driverAbilityVector(driver)
  return clamp(values.reduce((sum, item) => sum + item, 0) / values.length)
}
