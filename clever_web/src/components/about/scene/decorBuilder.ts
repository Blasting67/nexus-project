import * as THREE from 'three'

/**
 * Decoración ligera de la red de /conocenos: monedas de criptomonedas y pequeñas velas japonesas
 * flotando en los huecos entre los cubos de los integrantes. Solo es visual: no se puede seleccionar.
 */

export interface DecorHandle {
  group: THREE.Group
  update: (elapsed: number, reducedMotion: boolean) => void
  dispose: () => void
}

interface CoinSpec {
  id: string
  color: string
  ink: string
  draw: (ctx: CanvasRenderingContext2D) => void
}

const strokeSetup = (ctx: CanvasRenderingContext2D, color: string, width = 9) => {
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
}

const letter = (text: string, size = 64) => (ctx: CanvasRenderingContext2D) => {
  ctx.font = `800 ${size}px system-ui, "Segoe UI", Arial, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 64, 68)
}

const COINS: CoinSpec[] = [
  {
    id: 'btc',
    color: '#f7931a',
    ink: '#ffffff',
    draw: (ctx) => {
      letter('B', 66)(ctx)
      strokeSetup(ctx, '#ffffff', 6)
      ctx.beginPath()
      ctx.moveTo(56, 28)
      ctx.lineTo(56, 38)
      ctx.moveTo(70, 28)
      ctx.lineTo(70, 38)
      ctx.moveTo(56, 98)
      ctx.lineTo(56, 108)
      ctx.moveTo(70, 98)
      ctx.lineTo(70, 108)
      ctx.stroke()
    },
  },
  {
    id: 'eth',
    color: '#627eea',
    ink: '#ffffff',
    draw: (ctx) => {
      ctx.fillStyle = 'rgba(255,255,255,0.95)'
      ctx.beginPath()
      ctx.moveTo(64, 20)
      ctx.lineTo(92, 66)
      ctx.lineTo(64, 82)
      ctx.lineTo(36, 66)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,0.7)'
      ctx.beginPath()
      ctx.moveTo(36, 72)
      ctx.lineTo(64, 88)
      ctx.lineTo(92, 72)
      ctx.lineTo(64, 110)
      ctx.closePath()
      ctx.fill()
    },
  },
  {
    id: 'xrp',
    color: '#3a4250',
    ink: '#ffffff',
    draw: (ctx) => {
      strokeSetup(ctx, '#ffffff', 9)
      ctx.beginPath()
      ctx.moveTo(34, 34)
      ctx.quadraticCurveTo(64, 74, 94, 34)
      ctx.moveTo(34, 98)
      ctx.quadraticCurveTo(64, 58, 94, 98)
      ctx.stroke()
    },
  },
  {
    id: 'sol',
    color: '#8b5cf6',
    ink: '#ffffff',
    draw: (ctx) => {
      ctx.fillStyle = '#ffffff'
      for (const [y, dir] of [
        [36, 1],
        [60, -1],
        [84, 1],
      ] as const) {
        ctx.beginPath()
        ctx.moveTo(36 + (dir > 0 ? 10 : 0), y)
        ctx.lineTo(92 + (dir > 0 ? 0 : -10), y)
        ctx.lineTo(92 + (dir > 0 ? -10 : 0), y + 12)
        ctx.lineTo(36 + (dir > 0 ? 0 : 10), y + 12)
        ctx.closePath()
        ctx.fill()
      }
    },
  },
  {
    id: 'ada',
    color: '#2563eb',
    ink: '#ffffff',
    draw: (ctx) => {
      letter('A', 64)(ctx)
      strokeSetup(ctx, '#ffffff', 5)
      ctx.beginPath()
      ctx.moveTo(42, 64)
      ctx.lineTo(86, 64)
      ctx.moveTo(40, 76)
      ctx.lineTo(88, 76)
      ctx.stroke()
    },
  },
  { id: 'ltc', color: '#94a3b8', ink: '#ffffff', draw: letter('Ł', 66) },
  { id: 'doge', color: '#c2a633', ink: '#ffffff', draw: letter('Ð', 64) },
]

function createCoinTexture(spec: CoinSpec): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = spec.color
  ctx.beginPath()
  ctx.arc(64, 64, 62, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = 'rgba(255,255,255,0.35)'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.arc(64, 64, 52, 0, Math.PI * 2)
  ctx.stroke()

  ctx.fillStyle = spec.ink
  spec.draw(ctx)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.needsUpdate = true
  return texture
}

/** Generador pseudoaleatorio con semilla: la decoración queda siempre en el mismo lugar. */
function seededRandom(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Busca puntos libres dentro de la esfera: lejos de los cubos, de Kor (centro) y entre sí.
 */
function findFreeSpots(
  count: number,
  nodePositions: THREE.Vector3[],
  sphereRadius: number,
  rand: () => number,
  taken: THREE.Vector3[] = [],
  yRange: [number, number] = [-1, 1],
): THREE.Vector3[] {
  const spots: THREE.Vector3[] = []
  const candidate = new THREE.Vector3()

  for (let attempt = 0; attempt < 600 && spots.length < count; attempt++) {
    const u = yRange[0] + rand() * (yRange[1] - yRange[0])
    const theta = rand() * Math.PI * 2
    const r = sphereRadius * (0.72 + rand() * 0.2)
    const xz = Math.sqrt(1 - u * u)
    candidate.set(Math.cos(theta) * xz * r, u * r * 0.82, Math.sin(theta) * xz * r)

    // Fuera de la zona de Kor
    if (Math.hypot(candidate.x, candidate.z) < 1.7 && Math.abs(candidate.y) < 1.9) continue
    // Lejos de los cubos y de las otras piezas
    if (nodePositions.some((p) => p.distanceTo(candidate) < 1.05)) continue
    if (spots.some((p) => p.distanceTo(candidate) < 1.0)) continue
    if (taken.some((p) => p.distanceTo(candidate) < 1.0)) continue

    spots.push(candidate.clone())
  }
  return spots
}

export function createDecor(nodePositions: THREE.Vector3[], sphereRadius: number, isMobile: boolean, isDark: boolean): DecorHandle {
  const group = new THREE.Group()
  group.name = 'about-decor'

  const geometries: THREE.BufferGeometry[] = []
  const materials: THREE.Material[] = []
  const textures: THREE.Texture[] = []

  const rand = seededRandom(20261210)
  const coinCount = isMobile ? 5 : COINS.length
  const candleClusterCount = isMobile ? 3 : 6
  const mainSpots = findFreeSpots(coinCount + candleClusterCount, nodePositions, sphereRadius, rand)

  // Refuerzo en la parte inferior de la esfera: más velas y algunas monedas
  const lowerCoins = isMobile ? 2 : 4
  const lowerCandles = isMobile ? 2 : 5
  const lowerSpots = findFreeSpots(lowerCoins + lowerCandles, nodePositions, sphereRadius, rand, mainSpots, [-0.98, -0.4])

  // Orden final: monedas (principales + inferiores) y luego grupos de velas (principales + inferiores)
  const coinSpots = [...mainSpots.slice(0, coinCount), ...lowerSpots.slice(0, lowerCoins)]
  const candleSpots = [...mainSpots.slice(coinCount), ...lowerSpots.slice(lowerCoins)]

  const floaters: Array<{ obj: THREE.Object3D; base: THREE.Vector3; phase: number; spin: number; rot: number }> = []

  // ---------- Monedas ----------
  const coinGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.036, 28)
  geometries.push(coinGeo)

  for (let i = 0; i < coinSpots.length; i++) {
    const spec = COINS[(i * 3) % COINS.length]
    const front = createCoinTexture(spec)
    // La cara trasera queda girada 180° respecto a la frontal: se compensa girando su textura
    const back = front.clone()
    back.center.set(0.5, 0.5)
    back.rotation = Math.PI
    back.needsUpdate = true
    textures.push(front, back)

    const edgeMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(spec.color).lerp(new THREE.Color('#ffffff'), 0.25),
      transparent: true,
      opacity: 0.9,
    })
    const frontMat = new THREE.MeshBasicMaterial({ map: front, transparent: true, opacity: isDark ? 0.92 : 0.96 })
    const backMat = new THREE.MeshBasicMaterial({ map: back, transparent: true, opacity: isDark ? 0.92 : 0.96 })
    materials.push(edgeMat, frontMat, backMat)

    const coin = new THREE.Mesh(coinGeo, [edgeMat, frontMat, backMat])
    // De pie y con el logo derecho: primero se levanta la moneda (x) y luego se gira sobre su eje (z)
    coin.rotation.set(Math.PI / 2, 0, Math.PI / 2, 'ZYX')

    const holder = new THREE.Group()
    holder.position.copy(coinSpots[i])
    holder.add(coin)
    holder.rotation.y = rand() * Math.PI * 2
    group.add(holder)
    floaters.push({ obj: holder, base: coinSpots[i].clone(), phase: rand() * Math.PI * 2, spin: 0.5 + rand() * 0.4, rot: holder.rotation.y })
  }

  // ---------- Velas japonesas (grupos de 3 o 4) ----------
  const boxGeo = new THREE.BoxGeometry(1, 1, 1)
  const boxEdges = new THREE.EdgesGeometry(boxGeo)
  geometries.push(boxGeo, boxEdges)

  const upFill = new THREE.MeshBasicMaterial({ color: '#34d399', transparent: true, opacity: isDark ? 0.5 : 0.65, depthWrite: false })
  const downFill = new THREE.MeshBasicMaterial({ color: '#f87171', transparent: true, opacity: isDark ? 0.5 : 0.65, depthWrite: false })
  const upLine = new THREE.LineBasicMaterial({ color: '#6ee7b7', transparent: true, opacity: 0.95 })
  const downLine = new THREE.LineBasicMaterial({ color: '#fca5a5', transparent: true, opacity: 0.95 })
  materials.push(upFill, downFill, upLine, downLine)

  for (const spot of candleSpots) {

    const cluster = new THREE.Group()
    cluster.position.copy(spot)
    cluster.rotation.y = rand() * Math.PI * 2

    const candles = 3 + Math.floor(rand() * 2)
    let level = 0
    for (let k = 0; k < candles; k++) {
      const up = rand() > 0.4
      const bodyH = 0.1 + rand() * 0.16
      const wickH = bodyH + 0.07 + rand() * 0.08
      const x = (k - (candles - 1) / 2) * 0.12
      const centerY = level + (up ? bodyH / 2 : -bodyH / 2)

      const fill = new THREE.Mesh(boxGeo, up ? upFill : downFill)
      fill.scale.set(0.07, bodyH, 0.07)
      fill.position.set(x, centerY, 0)
      const edge = new THREE.LineSegments(boxEdges, up ? upLine : downLine)
      edge.scale.copy(fill.scale)
      edge.position.copy(fill.position)
      const wick = new THREE.Mesh(boxGeo, up ? upFill : downFill)
      wick.scale.set(0.014, wickH, 0.014)
      wick.position.set(x, centerY, 0)
      cluster.add(wick, fill, edge)

      level += up ? bodyH * 0.7 : -bodyH * 0.7
    }
    // Centra el grupo verticalmente
    cluster.children.forEach((child) => (child.position.y -= level / 2))

    group.add(cluster)
    floaters.push({ obj: cluster, base: spot.clone(), phase: rand() * Math.PI * 2, spin: 0.18 + rand() * 0.15, rot: cluster.rotation.y })
  }

  const update = (elapsed: number, reducedMotion: boolean) => {
    if (reducedMotion) return
    for (const f of floaters) {
      f.obj.position.y = f.base.y + Math.sin(elapsed * 1.1 + f.phase) * 0.05
      f.obj.rotation.y = f.rot + elapsed * f.spin
    }
  }

  const dispose = () => {
    geometries.forEach((g) => g.dispose())
    materials.forEach((m) => m.dispose())
    textures.forEach((t) => t.dispose())
  }

  return { group, update, dispose }
}
