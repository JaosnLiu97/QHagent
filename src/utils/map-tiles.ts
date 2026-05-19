export interface MapBounds {
  minLng: number
  maxLng: number
  minLat: number
  maxLat: number
}

export interface MapTile {
  key: string
  url: string
  style: Record<string, string>
}

export function createAmapTiles(bounds: MapBounds, zoom = 10) {
  const view = projectedBounds(bounds, zoom)
  const xMin = Math.floor(view.minX)
  const xMax = Math.floor(view.maxX)
  const yMin = Math.floor(view.minY)
  const yMax = Math.floor(view.maxY)
  const tiles: MapTile[] = []

  for (let x = xMin; x <= xMax; x++) {
    for (let y = yMin; y <= yMax; y++) {
      const left = ((x - view.minX) / (view.maxX - view.minX)) * 100
      const top = ((y - view.minY) / (view.maxY - view.minY)) * 100
      const width = (1 / (view.maxX - view.minX)) * 100
      const height = (1 / (view.maxY - view.minY)) * 100
      tiles.push({
        key: `${zoom}-${x}-${y}`,
        url: `https://webrd02.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x=${x}&y=${y}&z=${zoom}`,
        style: {
          left: `${left}%`,
          top: `${top}%`,
          width: `calc(${width}% + 1px)`,
          height: `calc(${height}% + 1px)`,
        },
      })
    }
  }

  return tiles
}

export function projectLngLat(bounds: MapBounds, point: [number, number], zoom = 10) {
  const view = projectedBounds(bounds, zoom)
  const x = lngToTileX(point[0], zoom)
  const y = latToTileY(point[1], zoom)
  return {
    left: `${((x - view.minX) / (view.maxX - view.minX)) * 100}%`,
    top: `${((y - view.minY) / (view.maxY - view.minY)) * 100}%`,
  }
}

function projectedBounds(bounds: MapBounds, zoom: number) {
  return {
    minX: lngToTileX(bounds.minLng, zoom),
    maxX: lngToTileX(bounds.maxLng, zoom),
    minY: latToTileY(bounds.maxLat, zoom),
    maxY: latToTileY(bounds.minLat, zoom),
  }
}

function lngToTileX(lng: number, z: number) {
  return ((lng + 180) / 360) * 2 ** z
}

function latToTileY(lat: number, z: number) {
  const rad = (lat * Math.PI) / 180
  return ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * 2 ** z
}
