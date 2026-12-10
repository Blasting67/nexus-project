import * as THREE from 'three'
import type { Biome } from './biomes'
import { rbox, type PropKit } from './worldProps'

/**
 * Skin "Futuro": plataformas flotantes de metal con bordes de neón, puentes de luz,
 * hologramas y Kor volando con propulsores. Cada mundo tiene su propia paleta.
 *
 * Convenciones de animación (las lee el motor):
 *  - userData.spin = velocidad de giro en Y (rad/s)
 *  - userData.bob = true  → flota arriba y abajo
 *  - userData.blink = fase → parpadea (escala)
 *  - name 'flag' → ondea
 */

export interface FutureWorld extends Biome {
  /** Color del neón principal del mundo */
  glow: number
  /** Estructura única junto a cada lección (blueprint cuando está bloqueada) */
  lessonProp: (kit: PropKit, variant: number) => THREE.Object3D
}

// ---------------------------------------------------------------- materiales y piezas base

const glowMat = (kit: PropKit, color: number, opacity = 0.85) => kit.glow(color, opacity)

const neonBox = (kit: PropKit, w: number, h: number, d: number, color: number) => {
  const m = new THREE.Mesh(kit.geo(`nbox${w}-${h}-${d}`, () => rbox(w, h, d)), kit.basic(color))
  return m
}

const metal = (kit: PropKit, geo: THREE.BufferGeometry, color: number) => kit.mesh(geo, color)

/** Anillo de luz horizontal (para bases, escáneres, halos) */
export const lightRing = (kit: PropKit, r: number, color: number, tube = 0.05) => {
  const ring = new THREE.Mesh(kit.geo(`lring${r}-${tube}`, () => new THREE.TorusGeometry(r, tube, 8, 48)), kit.basic(color))
  ring.rotation.x = Math.PI / 2
  return ring
}

/** Halo aditivo redondo (brillo bajo propulsores, núcleos, etc.) */
export const halo = (kit: PropKit, r: number, color: number, opacity = 0.6) => {
  const h = new THREE.Mesh(kit.geo(`halo${r}`, () => new THREE.CircleGeometry(r, 28)), glowMat(kit, color, opacity))
  h.rotation.x = -Math.PI / 2
  return h
}

const antenna = (kit: PropKit, color: number, height = 2.2) => {
  const g = new THREE.Group()
  const mast = metal(kit, kit.geo(`mast${height}`, () => new THREE.CylinderGeometry(0.05, 0.09, height, 28)), 0x8a94b8)
  mast.position.y = height / 2
  const tip = new THREE.Mesh(kit.geo('antTip', () => new THREE.SphereGeometry(0.12, 10, 8)), kit.basic(color))
  tip.position.y = height + 0.05
  tip.userData.blink = Math.random() * 6
  g.add(mast, tip)
  for (let i = 0; i < 3; i++) {
    const bar = metal(kit, kit.geo('antBar', () => rbox(0.5, 0.04, 0.04)), 0x8a94b8)
    bar.position.y = height * (0.45 + i * 0.18)
    bar.rotation.y = i * 0.9
    g.add(bar)
  }
  return g
}

const crystal = (kit: PropKit, color: number, scale = 1) => {
  const c = new THREE.Mesh(kit.geo('fcrystal', () => new THREE.OctahedronGeometry(0.35, 0)), kit.mat(color, { emissive: color }))
  c.scale.set(0.7 * scale, 1.5 * scale, 0.7 * scale)
  c.position.y = 0.6 * scale
  c.castShadow = true
  c.userData.spin = 0.8
  return c
}

const pylon = (kit: PropKit, color: number) => {
  const g = new THREE.Group()
  const base = metal(kit, kit.geo('pylonBase', () => new THREE.CylinderGeometry(0.28, 0.36, 0.25, 28)), 0x2a3150)
  base.position.y = 0.12
  const body = metal(kit, kit.geo('pylonBody', () => rbox(0.3, 1.2, 0.3)), 0x39436b)
  body.position.y = 0.85
  const stripe = neonBox(kit, 0.32, 0.08, 0.32, color)
  stripe.position.y = 1.1
  const stripe2 = neonBox(kit, 0.32, 0.08, 0.32, color)
  stripe2.position.y = 0.65
  g.add(base, body, stripe, stripe2)
  return g
}

const drone = (kit: PropKit, color: number) => {
  const g = new THREE.Group()
  const core = metal(kit, kit.geo('droneCore', () => new THREE.SphereGeometry(0.22, 12, 10)), 0xdfe6ff)
  const eye = new THREE.Mesh(kit.geo('droneEye', () => new THREE.SphereGeometry(0.08, 14, 10)), kit.basic(color))
  eye.position.set(0, 0, 0.19)
  g.add(core, eye)
  ;[-1, 1].forEach((s) => {
    const arm = metal(kit, kit.geo('droneArm', () => rbox(0.5, 0.04, 0.06)), 0x8a94b8)
    arm.position.x = 0.3 * s
    const rotor = lightRing(kit, 0.16, color, 0.025)
    rotor.position.set(0.55 * s, 0.03, 0)
    g.add(arm, rotor)
  })
  g.position.y = 1.4
  g.userData.bob = true
  return g
}

const dome = (kit: PropKit, color: number) => {
  const g = new THREE.Group()
  const base = metal(kit, kit.geo('domeBase', () => new THREE.CylinderGeometry(0.85, 0.95, 0.25, 32)), 0x2a3150)
  base.position.y = 0.12
  const glass = new THREE.Mesh(
    kit.geo('domeGlass', () => new THREE.SphereGeometry(0.75, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
    kit.glow(color, 0.28),
  )
  glass.position.y = 0.25
  const core = new THREE.Mesh(kit.geo('domeCore', () => new THREE.SphereGeometry(0.22, 16, 12)), kit.basic(color))
  core.position.y = 0.55
  core.userData.spin = 1.4
  const ring = lightRing(kit, 0.88, color, 0.035)
  ring.position.y = 0.26
  g.add(base, glass, core, ring)
  return g
}

// ---------------------------------------------------------------- estructuras por lección

/** Una estructura distinta por lección: así cada parada se ve única */
const LESSON_STRUCTURES: ((kit: PropKit, color: number, accent: number) => THREE.Object3D)[] = [
  // Torre de transmisión
  (kit, color) => {
    const g = new THREE.Group()
    const a = antenna(kit, color, 2.6)
    const dish = metal(kit, kit.geo('dish', () => new THREE.SphereGeometry(0.45, 14, 8, 0, Math.PI * 2, 0, Math.PI / 3)), 0xdfe6ff)
    dish.position.set(0, 1.9, 0.15)
    dish.rotation.x = -1.1
    g.add(a, dish)
    return g
  },
  // Gráfica de barras holográfica
  (kit, color, accent) => {
    const g = new THREE.Group()
    const base = metal(kit, kit.geo('chartBase', () => rbox(1.5, 0.18, 0.6)), 0x2a3150)
    base.position.y = 0.09
    g.add(base)
    ;[0.6, 1.1, 0.8, 1.5].forEach((h, i) => {
      const bar = new THREE.Mesh(kit.geo(`hbar${h}`, () => rbox(0.26, h, 0.26)), kit.glow(i === 3 ? accent : color, 0.75))
      bar.position.set(-0.5 + i * 0.33, 0.18 + h / 2, 0)
      g.add(bar)
    })
    return g
  },
  // Velas neón flotantes
  (kit) => {
    const g = new THREE.Group()
    ;[
      [true, 0.9],
      [false, 0.6],
      [true, 1.3],
    ].forEach(([up, h], i) => {
      const c = new THREE.Group()
      const col = up ? 0x3dff8b : 0xff4d6d
      const wick = neonBox(kit, 0.05, (h as number) + 0.7, 0.05, 0xe8ecff)
      wick.position.y = ((h as number) + 0.7) / 2
      const body = new THREE.Mesh(kit.geo(`fcandle${h}`, () => rbox(0.34, h as number, 0.34)), kit.glow(col, 0.85))
      body.position.y = 0.35 + (h as number) / 2
      c.add(wick, body)
      c.position.set(-0.5 + i * 0.5, 0.3 + i * 0.1, 0)
      c.userData.bob = true
      g.add(c)
    })
    return g
  },
  // Cubo de datos girando
  (kit, color) => {
    const g = new THREE.Group()
    const base = metal(kit, kit.geo('cubeBase', () => new THREE.CylinderGeometry(0.5, 0.6, 0.3, 28)), 0x2a3150)
    base.position.y = 0.15
    const frame = new THREE.Mesh(kit.geo('cubeFrame', () => rbox(0.9, 0.9, 0.9)), kit.wire(color))
    frame.position.y = 1.2
    frame.userData.spin = 0.7
    const inner = new THREE.Mesh(kit.geo('cubeInner', () => rbox(0.45, 0.45, 0.45)), kit.basic(color))
    inner.position.y = 1.2
    inner.userData.spin = -1.3
    g.add(base, frame, inner, halo(kit, 0.6, color, 0.35))
    return g
  },
  // Moneda holográfica
  (kit, _color, accent) => {
    const g = new THREE.Group()
    const ped = metal(kit, kit.geo('coinPed', () => new THREE.CylinderGeometry(0.25, 0.4, 0.6, 28)), 0x2a3150)
    ped.position.y = 0.3
    const coin = new THREE.Mesh(kit.geo('hcoin', () => new THREE.CylinderGeometry(0.5, 0.5, 0.08, 28)), kit.mat(accent, { emissive: 0x6a4a00 }))
    coin.rotation.x = Math.PI / 2
    const holder = new THREE.Group()
    holder.position.y = 1.35
    const coinRing = lightRing(kit, 0.62, accent, 0.03)
    coinRing.rotation.x = 0
    holder.add(coin, coinRing)
    holder.userData.spin = 1.6
    g.add(ped, holder)
    return g
  },
  // Escudo de energía
  (kit, color) => {
    const g = new THREE.Group()
    const gen = metal(kit, kit.geo('shieldGen', () => new THREE.CylinderGeometry(0.3, 0.45, 0.5, 28)), 0x2a3150)
    gen.position.y = 0.25
    const shield = new THREE.Mesh(kit.geo('shieldHex', () => new THREE.CylinderGeometry(0.75, 0.75, 0.06, 28)), kit.glow(color, 0.5))
    shield.rotation.x = Math.PI / 2
    shield.position.y = 1.3
    shield.userData.blink = 1
    const frame = new THREE.Mesh(kit.geo('shieldFrame', () => new THREE.TorusGeometry(0.75, 0.04, 8, 40)), kit.basic(color))
    frame.position.y = 1.3
    g.add(gen, shield, frame)
    return g
  },
  // Domo con núcleo
  (kit, color) => dome(kit, color),
  // Reactor de anillos
  (kit, color, accent) => {
    const g = new THREE.Group()
    const base = metal(kit, kit.geo('reactBase', () => new THREE.CylinderGeometry(0.55, 0.65, 0.35, 28)), 0x2a3150)
    base.position.y = 0.17
    const core = new THREE.Mesh(kit.geo('reactCore', () => new THREE.SphereGeometry(0.3, 16, 12)), kit.basic(accent))
    core.position.y = 1.15
    g.add(base, core)
    ;[0, 1, 2].forEach((i) => {
      const r = new THREE.Mesh(kit.geo(`reactRing${i}`, () => new THREE.TorusGeometry(0.5 + i * 0.12, 0.03, 6, 40)), kit.basic(color))
      r.position.y = 1.15
      r.rotation.set(i * 0.9, i * 0.6, 0)
      const holder = new THREE.Group()
      holder.add(r)
      holder.position.y = 0
      holder.userData.spin = 0.6 + i * 0.5
      g.add(holder)
    })
    return g
  },
  // Dron de vigilancia
  (kit, color) => {
    const g = new THREE.Group()
    const dock = metal(kit, kit.geo('dock', () => new THREE.CylinderGeometry(0.45, 0.5, 0.15, 28)), 0x2a3150)
    dock.position.y = 0.08
    g.add(dock, halo(kit, 0.45, color, 0.4), drone(kit, color))
    return g
  },
]

// ---------------------------------------------------------------- landmarks por mundo

const skyscraper = (kit: PropKit, color: number, h: number) => {
  const g = new THREE.Group()
  const body = metal(kit, kit.geo(`sky${h}`, () => rbox(0.9, h, 0.9)), 0x2b3560)
  body.position.y = h / 2
  g.add(body)
  for (let y = 0.6; y < h - 0.2; y += 0.55) {
    const s = neonBox(kit, 0.92, 0.06, 0.92, color)
    s.position.y = y
    g.add(s)
  }
  const top = antenna(kit, color, 0.9)
  top.position.y = h
  g.add(top)
  return g
}

const LANDMARKS: ((kit: PropKit, w: FutureWorld) => THREE.Object3D)[] = [
  // Distrito Mercado Neón: torres de bolsa con anillo de cotizaciones
  (kit, w) => {
    const g = new THREE.Group()
    const a = skyscraper(kit, w.glow, 3.6)
    const b = skyscraper(kit, w.accent, 2.4)
    b.position.set(1.3, 0, 0.3)
    const c = skyscraper(kit, w.glow, 1.8)
    c.position.set(-1.25, 0, 0.4)
    const ticker = new THREE.Group()
    ticker.add(lightRing(kit, 1.1, w.accent, 0.05))
    ticker.position.y = 2.6
    ticker.userData.spin = 0.9
    g.add(a, b, c, ticker)
    return g
  },
  // Estación de las Velas: velas gigantes de neón
  (kit) => {
    const g = new THREE.Group()
    ;[1.2, 0.8, 1.9, 1.1, 2.6].forEach((h, i) => {
      const up = i !== 1 && i !== 3
      const c = new THREE.Group()
      const col = up ? 0x3dff8b : 0xff4d6d
      const wick = neonBox(kit, 0.08, h + 1, 0.08, 0xe8ecff)
      wick.position.y = (h + 1) / 2
      const body = new THREE.Mesh(kit.geo(`bigcandle${h}`, () => rbox(0.6, h, 0.6)), kit.glow(col, 0.9))
      body.position.y = 0.5 + h / 2
      c.add(wick, body)
      c.position.set(-1.6 + i * 0.8, 0.2, (i % 2) * -0.3)
      c.userData.bob = true
      g.add(c)
    })
    return g
  },
  // Observatorio del Indicador: domo + radar
  (kit, w) => {
    const g = new THREE.Group()
    const d = dome(kit, w.glow)
    d.scale.setScalar(1.6)
    const radar = new THREE.Group()
    const dish = metal(kit, kit.geo('radarDish', () => new THREE.SphereGeometry(0.7, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3)), 0xdfe6ff)
    dish.rotation.x = -1
    const mast = metal(kit, kit.geo('radarMast', () => new THREE.CylinderGeometry(0.07, 0.1, 1.6, 28)), 0x8a94b8)
    mast.position.y = -0.8
    radar.add(dish, mast)
    radar.position.set(1.7, 2, 0.2)
    radar.userData.spin = 0.7
    g.add(d, radar)
    return g
  },
  // Nexo Cripto: bloques orbitando un núcleo
  (kit, w) => {
    const g = new THREE.Group()
    const core = new THREE.Mesh(kit.geo('nexusCore', () => new THREE.SphereGeometry(0.6, 24, 18)), kit.mat(w.glow, { emissive: w.glow }))
    core.position.y = 1.9
    core.userData.spin = 0.5
    const orbit = new THREE.Group()
    orbit.position.y = 1.9
    orbit.userData.spin = 0.8
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      const cube = new THREE.Mesh(kit.geo('nexusCube', () => rbox(0.38, 0.38, 0.38)), kit.basic(i % 2 ? w.glow : w.accent))
      cube.position.set(Math.cos(a) * 1.4, Math.sin(a * 2) * 0.25, Math.sin(a) * 1.4)
      orbit.add(cube)
    }
    orbit.add(lightRing(kit, 1.4, w.glow, 0.02))
    const ped = metal(kit, kit.geo('nexusPed', () => new THREE.CylinderGeometry(0.4, 0.7, 1, 28)), 0x2a3150)
    ped.position.y = 0.5
    g.add(ped, core, orbit)
    return g
  },
  // Reactor del Riesgo: núcleo con anillos y balizas
  (kit, w) => {
    const g = new THREE.Group()
    const tower = metal(kit, kit.geo('riskTower', () => new THREE.CylinderGeometry(0.7, 0.9, 2.4, 28)), 0x3a2a24)
    tower.position.y = 1.2
    const core = new THREE.Mesh(kit.geo('riskCore', () => new THREE.CylinderGeometry(0.45, 0.45, 1.4, 28)), kit.glow(w.glow, 0.9))
    core.position.y = 3
    g.add(tower, core)
    ;[0, 1].forEach((i) => {
      const ring = new THREE.Group()
      ring.add(lightRing(kit, 0.9 + i * 0.3, i ? w.accent : w.glow, 0.05))
      ring.position.y = 2.6 + i * 0.7
      ring.userData.spin = i ? -1.2 : 1.5
      g.add(ring)
    })
    ;[-1, 1].forEach((s) => {
      const beacon = new THREE.Mesh(kit.geo('beacon', () => new THREE.SphereGeometry(0.15, 10, 8)), kit.basic(0xff3b3b))
      beacon.position.set(1.2 * s, 2.2, 0)
      beacon.userData.blink = s
      const post = metal(kit, kit.geo('beaconPost', () => new THREE.CylinderGeometry(0.05, 0.05, 2.1, 28)), 0x8a94b8)
      post.position.set(1.2 * s, 1.05, 0)
      g.add(post, beacon)
    })
    return g
  },
  // Ciudadela DeFi: agujas doradas y cristal flotante
  (kit, w) => {
    const g = new THREE.Group()
    const base = metal(kit, kit.geo('citBase', () => new THREE.CylinderGeometry(1.6, 1.8, 0.6, 28)), 0x3b2c18)
    base.position.y = 0.3
    g.add(base)
    ;[
      [0, 0, 4],
      [-1.1, 0.3, 2.6],
      [1.1, 0.3, 2.6],
      [0, -1, 2.2],
    ].forEach(([x, z, h]) => {
      const spire = metal(kit, kit.geo(`spire${h}`, () => new THREE.ConeGeometry(0.4, h, 24)), 0xe8c26a)
      spire.position.set(x, 0.6 + h / 2, z)
      const band = lightRing(kit, 0.34, w.accent, 0.03)
      band.position.set(x, 0.9, z)
      g.add(spire, band)
    })
    const gem = crystal(kit, w.accent, 1.4)
    gem.position.set(0, 5.2, 0)
    gem.userData.bob = true
    g.add(gem)
    return g
  },
]

const SCATTER: ((kit: PropKit, w: FutureWorld, rand: () => number) => THREE.Object3D)[] = [
  (kit, w) => pylon(kit, w.glow),
  (kit, w, rand) => crystal(kit, rand() > 0.5 ? w.glow : w.accent, 0.8 + rand() * 0.5),
  (kit, w, rand) => antenna(kit, w.glow, 1.4 + rand()),
  (kit, w) => {
    const g = new THREE.Group()
    g.add(halo(kit, 0.4, w.glow, 0.35), drone(kit, w.glow))
    return g
  },
  (kit, w) => {
    const d = dome(kit, w.glow)
    d.scale.setScalar(0.7)
    return d
  },
  (kit, w) => {
    // farol de luz
    const g = new THREE.Group()
    const post = metal(kit, kit.geo('lampPost', () => new THREE.CylinderGeometry(0.05, 0.07, 1.4, 28)), 0x8a94b8)
    post.position.y = 0.7
    const lamp = neonBox(kit, 0.3, 0.12, 0.3, w.glow)
    lamp.position.y = 1.45
    g.add(post, lamp)
    return g
  },
]

const makeWorld = (def: Omit<FutureWorld, 'landmark' | 'scatter' | 'lessonProp'>, index: number): FutureWorld => {
  const world = def as FutureWorld
  world.landmark = (kit) => LANDMARKS[index % LANDMARKS.length](kit, world)
  world.scatter = (kit, rand) => SCATTER[Math.floor(rand() * SCATTER.length) % SCATTER.length](kit, world, rand)
  world.lessonProp = (kit, variant) => LESSON_STRUCTURES[variant % LESSON_STRUCTURES.length](kit, world.glow, world.accent)
  return world
}

export const FUTURE_WORLDS: FutureWorld[] = [
  makeWorld(
    {
      name: 'Distrito Mercado Neón',
      tagline: 'Torres de la bolsa y cotizaciones en órbita: tus primeros pasos en la economía',
      ground: 0x34508f,
      groundDark: 0x2a4178,
      side: 0x1a2547,
      path: 0x2ee6d6,
      accent: 0xffd166,
      glow: 0x2ee6d6,
      ui: '#14b8a6',
      height: 0,
    },
    0,
  ),
  makeWorld(
    {
      name: 'Estación de las Velas',
      tagline: 'Velas japonesas de neón que flotan y siguen el precio',
      ground: 0x24614f,
      groundDark: 0x1c4f40,
      side: 0x12302a,
      path: 0x3dff8b,
      accent: 0xff4d6d,
      glow: 0x3dff8b,
      ui: '#22c55e',
      height: 0.9,
    },
    1,
  ),
  makeWorld(
    {
      name: 'Observatorio del Indicador',
      tagline: 'Radares y domos que miden medias, osciladores y ciclos',
      ground: 0x3443a0,
      groundDark: 0x2a3788,
      side: 0x1a2156,
      path: 0x4da3ff,
      accent: 0xb57bff,
      glow: 0x4da3ff,
      ui: '#3b82f6',
      height: 2.1,
    },
    2,
  ),
  makeWorld(
    {
      name: 'Nexo Cripto',
      tagline: 'Bloques encadenados orbitando un núcleo de consenso',
      ground: 0x4a3390,
      groundDark: 0x3c2878,
      side: 0x22174a,
      path: 0xc06bff,
      accent: 0xff5edb,
      glow: 0xc06bff,
      ui: '#a855f7',
      height: 0.5,
    },
    3,
  ),
  makeWorld(
    {
      name: 'Reactor del Riesgo',
      tagline: 'Escudos, balizas y un reactor que hay que mantener estable',
      ground: 0x6a3a2a,
      groundDark: 0x582f22,
      side: 0x2e1a12,
      path: 0xff7a2f,
      accent: 0xffd23f,
      glow: 0xff7a2f,
      ui: '#f97316',
      height: 1.4,
    },
    4,
  ),
  makeWorld(
    {
      name: 'Ciudadela DeFi',
      tagline: 'La ciudadela dorada del final: liquidez, préstamos y staking',
      ground: 0x6a4c1c,
      groundDark: 0x573d14,
      side: 0x2e2009,
      path: 0xffcf4a,
      accent: 0xff7ad9,
      glow: 0xffcf4a,
      ui: '#eab308',
      height: 3.2,
    },
    5,
  ),
]

export const futureWorldFor = (topicIndex: number) => FUTURE_WORLDS[topicIndex % FUTURE_WORLDS.length]

// ---------------------------------------------------------------- Kor con propulsores

export interface Jetpack {
  pack: THREE.Group
  flames: THREE.Mesh[]
  glows: THREE.Mesh[]
}

/** Mochila con dos propulsores; se monta en kor.body (mira a +Z, la espalda es -Z) */
export const buildJetpack = (kit: PropKit): Jetpack => {
  const pack = new THREE.Group()
  pack.position.set(0, 0.05, -0.5)
  const shell = metal(kit, kit.geo('jetShell', () => rbox(0.62, 0.7, 0.3)), 0xdfe6ff)
  const stripe = neonBox(kit, 0.64, 0.07, 0.32, 0x38bdf8)
  stripe.position.y = 0.12
  pack.add(shell, stripe)
  const flames: THREE.Mesh[] = []
  const glows: THREE.Mesh[] = []
  ;[-1, 1].forEach((s) => {
    const nozzle = metal(kit, kit.geo('jetNozzle', () => new THREE.CylinderGeometry(0.12, 0.16, 0.42, 12)), 0x1e2440)
    nozzle.position.set(0.24 * s, -0.4, -0.06)
    const flame = new THREE.Mesh(
      kit.geo('jetFlame', () => {
        const g = new THREE.ConeGeometry(0.13, 0.7, 12)
        g.rotateX(Math.PI)
        g.translate(0, -0.35, 0)
        return g
      }),
      kit.glow(0xffb347, 0.9),
    )
    flame.position.set(0.24 * s, -0.62, -0.06)
    const core = new THREE.Mesh(
      kit.geo('jetCore', () => {
        const g = new THREE.ConeGeometry(0.07, 0.45, 10)
        g.rotateX(Math.PI)
        g.translate(0, -0.22, 0)
        return g
      }),
      kit.glow(0x9ff3ff, 0.95),
    )
    core.position.copy(flame.position)
    pack.add(nozzle, flame, core)
    flames.push(flame, core)
  })
  return { pack, flames, glows }
}

/** Botas cohete: una llama bajo cada bota (se ven de frente, a diferencia de la mochila) */
export const attachBootJets = (kit: PropKit, legs: THREE.Object3D[]) => {
  const flames: THREE.Mesh[] = []
  legs.forEach((leg) => {
    const outer = new THREE.Mesh(
      kit.geo('bootFlame', () => {
        const g = new THREE.ConeGeometry(0.2, 1.15, 12)
        g.rotateX(Math.PI)
        g.translate(0, -0.57, 0)
        return g
      }),
      kit.glow(0xffa53d, 0.85),
    )
    outer.position.set(0, -0.36, 0.06)
    const inner = new THREE.Mesh(
      kit.geo('bootFlameCore', () => {
        const g = new THREE.ConeGeometry(0.1, 0.75, 10)
        g.rotateX(Math.PI)
        g.translate(0, -0.37, 0)
        return g
      }),
      kit.glow(0xbff6ff, 0.95),
    )
    inner.position.copy(outer.position)
    leg.add(outer, inner)
    flames.push(outer, inner)
  })
  return flames
}

// ---------------------------------------------------------------- espacio de fondo

export const buildSpaceBackdrop = (kit: PropKit) => {
  const g = new THREE.Group()
  // estrellas
  const count = 900
  const pos = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const u = Math.random() * Math.PI * 2
    const v = Math.random() * 0.9 + 0.05
    const r = 170
    pos[i * 3] = Math.cos(u) * Math.sin(v * Math.PI) * r
    pos[i * 3 + 1] = Math.cos(v * Math.PI) * r * 0.6 + 20
    pos[i * 3 + 2] = Math.sin(u) * Math.sin(v * Math.PI) * r
  }
  const starGeo = kit.keep(new THREE.BufferGeometry())
  starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const stars = new THREE.Points(starGeo, kit.keep(new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.85, fog: false })))
  g.add(stars)

  // planeta con anillo
  const planet = new THREE.Mesh(kit.keep(new THREE.SphereGeometry(26, 40, 28)), kit.keep(new THREE.MeshToonMaterial({ color: 0x6d4bd8, gradientMap: kit.gradient, fog: false })))
  planet.position.set(70, 8, -150)
  const ring = new THREE.Mesh(kit.keep(new THREE.RingGeometry(34, 46, 64)), kit.keep(new THREE.MeshBasicMaterial({ color: 0xff8bd8, transparent: true, opacity: 0.35, side: THREE.DoubleSide, fog: false })))
  ring.position.copy(planet.position)
  ring.rotation.set(1.2, 0.3, 0.2)
  const moon = new THREE.Mesh(kit.keep(new THREE.SphereGeometry(6, 24, 16)), kit.keep(new THREE.MeshToonMaterial({ color: 0x7fd8ff, gradientMap: kit.gradient, fog: false })))
  moon.position.set(-80, 30, -140)
  g.add(planet, ring, moon)

  // rejilla de neón muy abajo (sensación de altura)
  const grid = new THREE.GridHelper(600, 120, 0x7c5cff, 0x2b1d6e)
  ;(grid.material as THREE.Material).transparent = true
  ;(grid.material as THREE.Material).opacity = 0.35
  grid.position.y = -26
  kit.keep(grid.geometry)
  kit.keep(grid.material as THREE.Material)
  g.add(grid)
  return g
}
