import * as THREE from 'three'
import type { PropKit } from './worldProps'

/**
 * Un bioma por tema del curso (como los mundos de Mario: pradera, valle, montaña,
 * islas, desierto y castillo final). Si el curso tuviera más temas, se repiten en ciclo.
 */
export interface Biome {
  name: string
  /** Frase corta que aparece en la tarjeta del mundo */
  tagline: string
  ground: number
  groundDark: number
  side: number
  path: number
  accent: number
  /** Color CSS para la interfaz (etiquetas, botones) */
  ui: string
  /** Altura de la isla en el mapa general */
  height: number
  landmark: (kit: PropKit) => THREE.Object3D
  /** Decoración aleatoria (rand en [0,1)) */
  scatter: (kit: PropKit, rand: () => number) => THREE.Object3D
}

const pick = <T,>(items: T[], rand: () => number) => items[Math.floor(rand() * items.length) % items.length]

export const BIOMES: Biome[] = [
  {
    name: 'Pradera del Mercado',
    tagline: 'Puestos, la Bolsa y tus primeros pasos en la economía',
    ground: 0x74d14c,
    groundDark: 0x4fa83a,
    side: 0xc9844a,
    path: 0xf6e7c1,
    accent: 0xe4572e,
    ui: '#2f8f3a',
    height: 0,
    landmark: (kit) => kit.exchange(),
    scatter: (kit, rand) => {
      const r = rand()
      if (r < 0.08) return kit.stall(pick([0xe4572e, 0x2e86ab, 0xf2a541, 0xc0397a], rand))
      if (r < 0.15) return kit.hut(pick([0xe8b44a, 0xc9844a], rand))
      if (r < 0.18) return kit.windmill()
      if (r < 0.45) return kit.tree(0.8 + rand() * 0.5, pick([0x4fbf3f, 0x3fae4f, 0x63c94a], rand))
      if (r < 0.58) return kit.hill(0.7 + rand() * 0.5, 0x5fbf3f)
      if (r < 0.72) return kit.berryBush(0.9 + rand() * 0.4)
      if (r < 0.8) return kit.mushroom(0.8 + rand() * 0.5)
      return kit.flower(pick([0xff6b9a, 0xffffff, 0xffd23f], rand))
    },
  },
  {
    name: 'Valle de las Velas',
    tagline: 'Velas japonesas gigantes que suben y bajan con el precio',
    ground: 0x5cc48a,
    groundDark: 0x43a872,
    side: 0x9b6a42,
    path: 0xf1e2bd,
    accent: 0x22b573,
    ui: '#16794d',
    height: 0.4,
    landmark: (kit) => {
      const g = new THREE.Group()
      const heights = [1.2, 0.8, 1.8, 1.1, 2.4]
      heights.forEach((h, i) => {
        const c = kit.candle(i !== 1 && i !== 3, h)
        c.position.set(-1.6 + i * 0.8, 0, (i % 2) * -0.3)
        g.add(c)
      })
      return g
    },
    scatter: (kit, rand) => {
      const r = rand()
      if (r < 0.2) {
        const c = kit.candle(rand() > 0.45, 0.4 + rand() * 1.2)
        c.scale.setScalar(0.6)
        return c
      }
      if (r < 0.3) return kit.hut(0xe8b44a)
      if (r < 0.6) return kit.tree(0.7 + rand() * 0.5, 0x3fae5a)
      if (r < 0.75) return kit.hill(0.6 + rand() * 0.4, 0x3fb86a)
      if (r < 0.85) return kit.mushroom(0.8, 0xf2a541)
      return kit.berryBush(1, 0x4cb86a, 0xffd23f)
    },
  },
  {
    name: 'Cordillera del Indicador',
    tagline: 'Picos nevados: medias móviles, osciladores y Fibonacci',
    ground: 0xa5d16f,
    groundDark: 0x8cbd57,
    side: 0x8a7a6a,
    path: 0xece3cf,
    accent: 0x2e86ab,
    ui: '#2a6f91',
    height: 1.3,
    landmark: (kit) => {
      const g = new THREE.Group()
      const a = kit.mountain(3.4)
      const b = kit.mountain(2.4, 0x7d8b99)
      b.position.set(-1.7, 0, 0.4)
      const c = kit.mountain(2, 0x9aa7b4)
      c.position.set(1.6, 0, 0.5)
      g.add(a, b, c)
      return g
    },
    scatter: (kit, rand) => {
      const r = rand()
      if (r < 0.5) return kit.pine(0.7 + rand() * 0.5)
      if (r < 0.7) return kit.rock(0.7 + rand() * 0.8)
      if (r < 0.85) return kit.hill(0.6 + rand() * 0.4, 0x8cbd57)
      return kit.mountain(1 + rand() * 0.8)
    },
  },
  {
    name: 'Islas Cripto',
    tagline: 'Playas, palmeras y bloques encadenados',
    ground: 0xf3dc9b,
    groundDark: 0xe8c97c,
    side: 0xc99a5b,
    path: 0xfff6dc,
    accent: 0x7c5cff,
    ui: '#5b3fd6',
    height: 0,
    landmark: (kit) => {
      const g = kit.chain(4)
      g.position.x = -1.6
      const wrap = new THREE.Group()
      wrap.add(g)
      return wrap
    },
    scatter: (kit, rand) => {
      const r = rand()
      if (r < 0.55) return kit.palm(0.7 + rand() * 0.4)
      if (r < 0.75) return kit.rock(0.6, 0xc9b58a)
      return kit.bush(0.8, 0x4cb86a)
    },
  },
  {
    name: 'Desierto del Riesgo',
    tagline: 'Pirámides, cactus y señales de alerta: gestiona tu riesgo',
    ground: 0xf0c27a,
    groundDark: 0xe2ab5c,
    side: 0xb77c45,
    path: 0xfff0d2,
    accent: 0xf2a541,
    ui: '#b45309',
    height: 0.2,
    landmark: (kit) => {
      const g = new THREE.Group()
      const a = kit.pyramid(1.7)
      const b = kit.pyramid(1.1)
      b.position.set(1.9, 0, 0.6)
      const s = kit.warningSign()
      s.position.set(-1.8, 0, 0.8)
      g.add(a, b, s)
      return g
    },
    scatter: (kit, rand) => {
      const r = rand()
      if (r < 0.5) return kit.cactus(0.6 + rand() * 0.4)
      if (r < 0.75) return kit.rock(0.6, 0xc99a5b)
      if (r < 0.88) return kit.warningSign()
      return kit.pyramid(0.6)
    },
  },
  {
    name: 'Castillo DeFi',
    tagline: 'El castillo final: liquidez, préstamos y staking',
    ground: 0xb7a7ee,
    groundDark: 0x9d8ae0,
    side: 0x6f5aa8,
    path: 0xf3eefe,
    accent: 0xffd23f,
    ui: '#6d4fd8',
    height: 2.4,
    landmark: (kit) => kit.castle(1),
    scatter: (kit, rand) => {
      const r = rand()
      if (r < 0.5) return kit.crystal(pick([0x9b87f5, 0x38bdf8, 0xffd23f], rand))
      if (r < 0.75) return kit.pine(0.7, 0x5b4fa8)
      if (r < 0.88) return kit.mushroom(0.9, 0x9b87f5)
      return kit.rock(0.6, 0xa89cd6)
    },
  },
]

export const biomeFor = (topicIndex: number) => BIOMES[topicIndex % BIOMES.length]

/** Generador pseudoaleatorio con semilla: la decoración sale igual en cada visita */
export const seeded = (seed: number) => {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}
