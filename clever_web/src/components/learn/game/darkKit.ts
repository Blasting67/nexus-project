import * as THREE from 'three'
import type { Biome } from './biomes'
import { rbox, tint, type PropKit } from './worldProps'

/**
 * Skin "Reino de las Sombras": un reino caído al estilo de los juegos de almas. Niebla, ruinas
 * góticas, árboles secos, rejas de hierro y hogueras que se encienden al completar lecciones.
 * Cada tema es una región: la Catedral de la Bolsa, la Cripta de las Velas (candelabros con
 * llamas verdes y rojas), el Campanario del Indicador, la Bóveda Encadenada, el Lago del Cisne
 * Negro y la Fortaleza DeFi.
 *
 * Convenciones (las lee el motor): userData.flicker → llama que parpadea, userData.bob, userData.spin.
 */

export interface DarkWorld extends Biome {
  /** Santuario junto a cada lección */
  lessonProp: (kit: PropKit, variant: number) => THREE.Object3D
  /** Algo que flota en el agua negra (faroles, cisnes) */
  waterProp: (kit: PropKit, rand: () => number) => THREE.Object3D
  /** Piedra de los riscos */
  wall: number
  /** Agua de la región */
  water: number
  /** Cielo: arriba, medio, horizonte y niebla */
  sky: [string, string, string, number]
  /** Color de las llamas de la región */
  flame: number
}

const pick = <T,>(items: T[], rand: () => number) => items[Math.floor(rand() * items.length) % items.length]
const solid = (kit: PropKit, key: string, make: () => THREE.BufferGeometry, color: number, shadow = true) => kit.mesh(kit.geo(key, make), color, shadow)

const STONE = 0x6f6a78
const STONE_DARK = 0x4a4654
const IRON = 0x2b2a33
const EMBER = 0xff8a2a

// ---------------------------------------------------------------- fuego

/** Llama: dos conos de brillo y un halo; parpadean */
export const flame = (kit: PropKit, color = EMBER, size = 1) => {
  const g = new THREE.Group()
  const outer = new THREE.Mesh(kit.geo('flameOuter', () => new THREE.ConeGeometry(0.16, 0.48, 16)), kit.glow(color, 0.85))
  outer.position.y = 0.24
  outer.userData.flicker = true
  const inner = new THREE.Mesh(kit.geo('flameInner', () => new THREE.ConeGeometry(0.08, 0.3, 14)), kit.basic(tint(color, 1.6)))
  inner.position.y = 0.16
  inner.userData.flicker = true
  const halo = new THREE.Mesh(kit.geo('flameHalo', () => new THREE.SphereGeometry(0.42, 16, 12)), kit.glow(color, 0.16))
  halo.position.y = 0.25
  halo.userData.flicker = true
  g.add(outer, inner, halo)
  g.scale.setScalar(size)
  return g
}

/** Hoguera: leños cruzados, piedras alrededor y una espada clavada. Apagada = ceniza */
export const bonfire = (kit: PropKit, lit: boolean, color = EMBER) => {
  const g = new THREE.Group()
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2
    const st = solid(kit, 'bfStone', () => new THREE.SphereGeometry(0.1, 10, 8), STONE)
    st.position.set(Math.cos(a) * 0.34, 0.05, Math.sin(a) * 0.34)
    st.scale.set(1, 0.7, 1)
    g.add(st)
  }
  ;[0, 1, 2].forEach((i) => {
    const log = solid(kit, 'bfLog', () => new THREE.CylinderGeometry(0.05, 0.06, 0.55, 10).rotateZ(Math.PI / 2), 0x4a3324)
    log.position.y = 0.08
    log.rotation.y = (i / 3) * Math.PI
    g.add(log)
  })
  const ash = solid(kit, 'bfAsh', () => new THREE.SphereGeometry(0.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), lit ? 0x2b2324 : 0x5c5862, false)
  ash.scale.y = 0.4
  ash.position.y = 0.05
  g.add(ash)
  const sword = new THREE.Group()
  const blade = solid(kit, 'bfBlade', () => rbox(0.05, 0.62, 0.02, 0.3), lit ? 0xd9d4e0 : 0x8a8794)
  blade.position.y = 0.36
  const guard = solid(kit, 'bfGuard', () => rbox(0.2, 0.04, 0.05, 0.4), 0x6b5a3a)
  guard.position.y = 0.68
  const hilt = solid(kit, 'bfHilt', () => new THREE.CylinderGeometry(0.02, 0.02, 0.14, 8), 0x3a2a1c)
  hilt.position.y = 0.77
  sword.add(blade, guard, hilt)
  sword.rotation.z = 0.12
  g.add(sword)
  if (lit) g.add(flame(kit, color, 0.9))
  return g
}

// ---------------------------------------------------------------- piezas sueltas

const deadTree = (kit: PropKit, scale = 1) => {
  const g = new THREE.Group()
  const bark = 0x4a3e3c
  const trunk = solid(kit, 'dtTrunk', () => new THREE.CylinderGeometry(0.09, 0.18, 1.5, 10), bark)
  trunk.position.y = 0.75
  trunk.rotation.z = 0.06
  g.add(trunk)
  ;[
    [0.9, 0.7, 0.55, 0.55],
    [1.2, -0.8, 0.45, 2.3],
    [0.6, 0.9, 0.4, 3.9],
    [1.35, 0.5, 0.35, 5.2],
  ].forEach(([y, tilt, len, rot], i) => {
    const b = solid(kit, `dtBranch${i}`, () => new THREE.CylinderGeometry(0.025, 0.06, len, 8).translate(0, len / 2, 0), bark)
    b.position.y = y
    b.rotation.set(0, rot, tilt)
    g.add(b)
  })
  g.scale.setScalar(scale)
  return g
}

const gravestone = (kit: PropKit, rand: () => number) => {
  const g = new THREE.Group()
  const kind = Math.floor(rand() * 3)
  if (kind === 0) {
    const slab = solid(kit, 'gsSlab', () => rbox(0.42, 0.55, 0.12, 0.2), 0x8a8594)
    slab.position.y = 0.27
    const top = solid(kit, 'gsTop', () => new THREE.CylinderGeometry(0.21, 0.21, 0.12, 20, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), 0x8a8594)
    top.position.y = 0.55
    top.rotation.y = Math.PI / 2
    g.add(slab, top)
  } else if (kind === 1) {
    const post = solid(kit, 'gsCrossPost', () => rbox(0.1, 0.7, 0.1, 0.2), 0x7a7584)
    post.position.y = 0.35
    const bar = solid(kit, 'gsCrossBar', () => rbox(0.38, 0.09, 0.1, 0.2), 0x7a7584)
    bar.position.y = 0.52
    g.add(post, bar)
  } else {
    const slab = solid(kit, 'gsTilted', () => rbox(0.38, 0.45, 0.12, 0.2), 0x6f6a78)
    slab.position.y = 0.2
    slab.rotation.z = 0.25
    g.add(slab)
  }
  const mound = solid(kit, 'gsMound', () => new THREE.SphereGeometry(0.3, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x4f5a45, false)
  mound.scale.set(1, 0.25, 1.4)
  mound.position.z = 0.3
  g.add(mound)
  return g
}

const brokenPillar = (kit: PropKit, rand: () => number) => {
  const g = new THREE.Group()
  const base = solid(kit, 'bpBase', () => rbox(0.6, 0.2, 0.6, 0.15), STONE_DARK)
  base.position.y = 0.1
  const h = 0.6 + rand() * 1.2
  const shaft = solid(kit, `bpShaft${h.toFixed(1)}`, () => new THREE.CylinderGeometry(0.2, 0.22, h, 16), STONE)
  shaft.position.y = 0.2 + h / 2
  g.add(base, shaft)
  const chunk = solid(kit, 'bpChunk', () => new THREE.CylinderGeometry(0.2, 0.2, 0.3, 16), STONE)
  chunk.position.set(0.45, 0.12, 0.2)
  chunk.rotation.z = Math.PI / 2
  g.add(chunk)
  return g
}

const ironFence = (kit: PropKit) => {
  const g = new THREE.Group()
  for (let i = 0; i < 5; i++) {
    const bar = solid(kit, 'fenceBar', () => new THREE.CylinderGeometry(0.025, 0.025, 0.8, 6), IRON)
    bar.position.set(-0.5 + i * 0.25, 0.4, 0)
    const tip = solid(kit, 'fenceTip', () => new THREE.ConeGeometry(0.05, 0.12, 8), IRON, false)
    tip.position.set(-0.5 + i * 0.25, 0.85, 0)
    g.add(bar, tip)
  }
  ;[0.2, 0.62].forEach((y) => {
    const rail = solid(kit, 'fenceRail', () => rbox(1.1, 0.04, 0.04, 0.3), IRON)
    rail.position.y = y
    g.add(rail)
  })
  return g
}

/** Candelabro gótico: una vela alta con llama verde (sube) o roja (baja) */
const candelabra = (kit: PropKit, up: boolean, h = 1.2) => {
  const g = new THREE.Group()
  const stand = solid(kit, 'cdStand', () => new THREE.CylinderGeometry(0.06, 0.18, 0.3, 14), IRON)
  stand.position.y = 0.15
  const stem = solid(kit, `cdStem${h}`, () => new THREE.CylinderGeometry(0.04, 0.04, h, 8), IRON)
  stem.position.y = 0.3 + h / 2
  const dish = solid(kit, 'cdDish', () => new THREE.CylinderGeometry(0.16, 0.08, 0.06, 16), IRON)
  dish.position.y = 0.3 + h
  const wax = solid(kit, 'cdWax', () => new THREE.CylinderGeometry(0.08, 0.09, 0.32, 14), 0xf1e8d8)
  wax.position.y = 0.3 + h + 0.18
  const f = flame(kit, up ? 0x45e07a : 0xff4a4a, 0.55)
  f.position.y = 0.3 + h + 0.34
  g.add(stand, stem, dish, wax, f)
  return g
}

const lanternPost = (kit: PropKit, color = 0xffb347) => {
  const g = new THREE.Group()
  const post = solid(kit, 'dlPost', () => new THREE.CylinderGeometry(0.04, 0.06, 1.4, 10), IRON)
  post.position.y = 0.7
  const arm = solid(kit, 'dlArm', () => rbox(0.36, 0.04, 0.04, 0.3), IRON)
  arm.position.set(0.16, 1.36, 0)
  const cage = solid(kit, 'dlCage', () => rbox(0.16, 0.22, 0.16, 0.2), IRON, false)
  cage.position.set(0.32, 1.2, 0)
  const light = new THREE.Mesh(kit.geo('dlLight', () => new THREE.SphereGeometry(0.07, 12, 10)), kit.basic(color))
  light.position.set(0.32, 1.2, 0)
  light.userData.flicker = true
  const halo = new THREE.Mesh(kit.geo('dlHalo', () => new THREE.SphereGeometry(0.3, 14, 10)), kit.glow(color, 0.18))
  halo.position.set(0.32, 1.2, 0)
  halo.userData.flicker = true
  g.add(post, arm, cage, light, halo)
  return g
}

const ruinedArch = (kit: PropKit) => {
  const g = new THREE.Group()
  ;[-0.6, 0.6].forEach((x, i) => {
    const h = i ? 1.2 : 1.6
    const col = solid(kit, `raCol${h}`, () => rbox(0.3, h, 0.3, 0.15), STONE)
    col.position.set(x, h / 2, 0)
    g.add(col)
  })
  const arc = solid(kit, 'raArc', () => new THREE.TorusGeometry(0.6, 0.14, 10, 24, Math.PI * 0.7), STONE)
  arc.position.y = 1.6
  arc.rotation.z = Math.PI * 0.3
  g.add(arc)
  return g
}

const glowShroom = (kit: PropKit, rand: () => number) => {
  const g = new THREE.Group()
  const color = pick([0x7df9ff, 0xb57bff], rand)
  ;[
    [0, 0, 1],
    [0.18, 0.1, 0.7],
    [-0.14, 0.12, 0.6],
  ].forEach(([x, z, s]) => {
    const stem = solid(kit, 'gsStem', () => new THREE.CylinderGeometry(0.03, 0.04, 0.22, 8), 0xd9d4e0, false)
    stem.position.set(x, 0.11 * s, z)
    stem.scale.setScalar(s)
    const cap = new THREE.Mesh(kit.geo('gsCap', () => new THREE.SphereGeometry(0.1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2)), kit.basic(color))
    cap.position.set(x, 0.22 * s, z)
    cap.scale.setScalar(s)
    g.add(stem, cap)
  })
  return g
}

const floatLantern = (kit: PropKit) => {
  const g = new THREE.Group()
  const base = solid(kit, 'flBase', () => new THREE.CylinderGeometry(0.16, 0.18, 0.06, 16), 0x4a3324)
  const paper = new THREE.Mesh(kit.geo('flPaper', () => new THREE.CylinderGeometry(0.12, 0.14, 0.22, 16)), kit.basic(0xffc46b))
  paper.position.y = 0.14
  const halo = new THREE.Mesh(kit.geo('flHalo', () => new THREE.SphereGeometry(0.35, 14, 10)), kit.glow(0xff9a2e, 0.16))
  halo.position.y = 0.14
  halo.userData.flicker = true
  g.add(base, paper, halo)
  return g
}

// ---------------------------------------------------------------- monumentos

const cathedral = (kit: PropKit) => {
  const g = new THREE.Group()
  const nave = solid(kit, 'ctNave', () => rbox(2.4, 1.8, 1.6, 0.06), 0x7a7486)
  nave.position.y = 0.9
  const roof = solid(
    kit,
    'ctRoof',
    () => {
      const geo = new THREE.CylinderGeometry(1, 1, 2.5, 3)
      geo.rotateZ(Math.PI / 2)
      geo.rotateX(-Math.PI / 2)
      geo.rotateY(Math.PI / 2)
      geo.scale(1, 0.85, 0.85)
      return geo
    },
    0x3a3446,
  )
  roof.rotation.y = Math.PI / 2
  roof.position.y = 2.15
  g.add(nave, roof)
  ;[-1, 1].forEach((s) => {
    const tower = solid(kit, 'ctTower', () => rbox(0.7, 3.2, 0.7, 0.08), 0x6f6a78)
    tower.position.set(0.95 * s, 1.6, 0.6)
    const spire = solid(kit, 'ctSpire', () => new THREE.ConeGeometry(0.5, 1.6, 4).rotateY(Math.PI / 4), 0x3a3446)
    spire.position.set(0.95 * s, 4, 0.6)
    g.add(tower, spire)
  })
  // rosetón y portón
  const rose = new THREE.Mesh(kit.geo('ctRose', () => new THREE.CircleGeometry(0.36, 28)), kit.basic(0xffc46b))
  rose.position.set(0, 1.45, 0.81)
  const roseRim = solid(kit, 'ctRoseRim', () => new THREE.TorusGeometry(0.38, 0.05, 8, 32), 0x4a4654)
  roseRim.position.set(0, 1.45, 0.82)
  const door = solid(kit, 'ctDoor', () => new THREE.CylinderGeometry(0.3, 0.3, 0.1, 20, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), 0x2b2324)
  door.rotation.z = Math.PI / 2
  door.position.set(0, 0.55, 0.82)
  const doorLow = solid(kit, 'ctDoorLow', () => rbox(0.6, 0.55, 0.1, 0.1), 0x2b2324)
  doorLow.position.set(0, 0.28, 0.82)
  g.add(rose, roseRim, door, doorLow)
  // las cotizaciones aún brillan en la fachada
  const ticker = new THREE.Mesh(kit.geo('ctTicker', () => rbox(1.6, 0.14, 0.04, 0.4)), kit.basic(0x45e07a))
  ticker.position.set(0, 2.0, 0.82)
  g.add(ticker)
  return g
}

const candleCrypt = (kit: PropKit) => {
  const g = new THREE.Group()
  const floor = solid(kit, 'ccFloor', () => new THREE.CylinderGeometry(1.9, 2, 0.2, 36), STONE_DARK)
  floor.position.y = 0.1
  g.add(floor)
  const heights = [0.6, 1.0, 0.7, 1.5, 1.1, 1.9]
  heights.forEach((h, i) => {
    const c = candelabra(kit, i !== 2 && i !== 4, h)
    const a = Math.PI + (i / (heights.length - 1)) * Math.PI
    c.position.set(Math.cos(a) * 1.4, 0.2, Math.sin(a) * 1.0 + 0.2)
    g.add(c)
  })
  const altar = solid(kit, 'ccAltar', () => rbox(0.9, 0.5, 0.5, 0.1), 0x7a7486)
  altar.position.set(0, 0.45, -0.3)
  g.add(altar)
  return g
}

const bellTower = (kit: PropKit) => {
  const g = new THREE.Group()
  const shaft = solid(kit, 'btShaft', () => rbox(1.1, 3.4, 1.1, 0.06), 0x6f6a78)
  shaft.position.y = 1.7
  const belfry = new THREE.Group()
  belfry.position.y = 3.4
  ;[
    [-0.45, -0.45],
    [0.45, -0.45],
    [-0.45, 0.45],
    [0.45, 0.45],
  ].forEach(([x, z]) => {
    const col = solid(kit, 'btCol', () => rbox(0.18, 1, 0.18, 0.2), 0x6f6a78)
    col.position.set(x, 0.5, z)
    belfry.add(col)
  })
  const bell = solid(kit, 'btBell', () => new THREE.CylinderGeometry(0.16, 0.36, 0.5, 24, 1, true), 0xb08a3a)
  bell.position.y = 0.55
  bell.userData.swing = true
  const cap = solid(kit, 'btCap', () => new THREE.SphereGeometry(0.16, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0xb08a3a)
  cap.position.y = 0.8
  const roof = solid(kit, 'btRoof', () => new THREE.ConeGeometry(0.85, 1.2, 4).rotateY(Math.PI / 4), 0x3a3446)
  roof.position.y = 1.6
  belfry.add(bell, cap, roof)
  g.add(shaft, belfry)
  const face = new THREE.Mesh(kit.geo('btFace', () => new THREE.CircleGeometry(0.34, 28)), kit.basic(0xe9e0c8))
  face.position.set(0, 2.7, 0.56)
  const hands = new THREE.Group()
  const h1 = solid(kit, 'btHand', () => rbox(0.04, 0.26, 0.02, 0.2), 0x2b2324, false)
  h1.position.y = 0.11
  const h2 = solid(kit, 'btHand2', () => rbox(0.18, 0.04, 0.02, 0.2), 0x2b2324, false)
  h2.position.x = 0.07
  hands.add(h1, h2)
  hands.position.set(0, 2.7, 0.58)
  hands.userData.clock = true
  g.add(face, hands)
  return g
}

const chainedVault = (kit: PropKit) => {
  const g = new THREE.Group()
  const wall = solid(kit, 'cvWall', () => rbox(2.6, 2, 0.8, 0.06), 0x6f6a78)
  wall.position.y = 1
  const doorRing = solid(kit, 'cvDoor', () => new THREE.CylinderGeometry(0.75, 0.75, 0.14, 36).rotateX(Math.PI / 2), 0x8a7a5a)
  doorRing.position.set(0, 1, 0.45)
  const hub = solid(kit, 'cvHub', () => new THREE.CylinderGeometry(0.22, 0.22, 0.12, 20).rotateX(Math.PI / 2), 0x4a3e2c)
  hub.position.set(0, 1, 0.55)
  hub.userData.clock = true
  g.add(wall, doorRing, hub)
  // cadenas cruzadas: los bloques encadenados
  ;[-1, 1].forEach((s) => {
    for (let i = 0; i < 7; i++) {
      const link = solid(kit, 'cvLink', () => new THREE.TorusGeometry(0.1, 0.03, 8, 16), IRON)
      const t = i / 6
      link.position.set(-1.1 * s + 2.2 * s * t, 1.8 - 1.6 * t, 0.62)
      link.rotation.set(0, i % 2 ? Math.PI / 2 : 0, s * 0.62)
      g.add(link)
    }
  })
  const lock = solid(kit, 'cvLock', () => rbox(0.32, 0.36, 0.14, 0.25), 0xb08a3a)
  lock.position.set(0, 1, 0.7)
  g.add(lock)
  return g
}

/** Lago negro con un cisne negro de piedra y cisnes de verdad */
const swanStatueLake = (kit: PropKit) => {
  const g = new THREE.Group()
  const rim = solid(kit, 'slRim', () => new THREE.TorusGeometry(1.8, 0.16, 10, 48).rotateX(Math.PI / 2), STONE)
  rim.position.y = 0.08
  const water = new THREE.Mesh(kit.geo('slWater', () => new THREE.CircleGeometry(1.8, 48).rotateX(-Math.PI / 2)), kit.mat(0x12161f))
  water.position.y = 0.05
  water.receiveShadow = true
  g.add(rim, water)
  const statue = darkSwan(kit, 0x2a2733)
  statue.scale.setScalar(2.2)
  statue.position.set(0, 0.05, -0.3)
  statue.userData.bob = false
  g.add(statue)
  ;[
    [-1, 0.6, 0.6],
    [0.9, 0.7, -2.4],
  ].forEach(([x, z, r]) => {
    const s = darkSwan(kit)
    s.position.set(x, 0.05, z)
    s.rotation.y = r
    g.add(s)
  })
  ;[-1, 1].forEach((sd) => {
    const t = deadTree(kit, 0.9)
    t.position.set(2.4 * sd, 0, -0.8)
    g.add(t)
  })
  return g
}

export const darkSwan = (kit: PropKit, ink = 0x1c1a22) => {
  const g = new THREE.Group()
  const body = solid(kit, `dsBody${ink}`, () => new THREE.SphereGeometry(0.3, 18, 12), ink)
  body.scale.set(1.3, 0.7, 0.85)
  body.position.y = 0.12
  const neck = solid(kit, `dsNeck${ink}`, () => new THREE.TorusGeometry(0.2, 0.055, 8, 18, Math.PI * 1.1), ink)
  neck.position.set(0.2, 0.42, 0)
  neck.rotation.z = -0.35
  const head = solid(kit, `dsHead${ink}`, () => new THREE.SphereGeometry(0.08, 12, 10), ink)
  head.position.set(0.03, 0.6, 0)
  const beak = solid(kit, 'dsBeak', () => new THREE.ConeGeometry(0.035, 0.16, 10).rotateZ(-Math.PI / 2 - 0.5), 0xd63a3a, false)
  beak.position.set(-0.07, 0.55, 0)
  const eye = new THREE.Mesh(kit.geo('dsEye', () => new THREE.SphereGeometry(0.02, 8, 6)), kit.basic(0xff5a5a))
  eye.position.set(0.02, 0.62, 0.07)
  const tail = solid(kit, `dsTail${ink}`, () => new THREE.ConeGeometry(0.14, 0.3, 14).rotateZ(Math.PI / 2 + 0.6), ink)
  tail.position.set(-0.4, 0.24, 0)
  g.add(body, neck, head, beak, eye, tail)
  g.userData.bob = true
  return g
}

const darkCastle = (kit: PropKit) => {
  const g = new THREE.Group()
  const stone = 0x5f5a6a
  const wall = solid(kit, 'dcWall', () => rbox(3.2, 1.6, 1.4, 0.06), stone)
  wall.position.y = 0.8
  const keep = solid(kit, 'dcKeep', () => rbox(1.4, 3.4, 1.2, 0.06), 0x6f6a78)
  keep.position.set(0, 1.7, -0.3)
  const keepRoof = solid(kit, 'dcKeepRoof', () => new THREE.ConeGeometry(1.05, 1.8, 4).rotateY(Math.PI / 4), 0x2a2733)
  keepRoof.position.set(0, 4.3, -0.3)
  g.add(wall, keep, keepRoof)
  ;[-1.6, 1.6].forEach((x) => {
    const tower = solid(kit, 'dcTower', () => new THREE.CylinderGeometry(0.45, 0.55, 2.8, 20), stone)
    tower.position.set(x, 1.4, 0.3)
    const roof = solid(kit, 'dcTowerRoof', () => new THREE.ConeGeometry(0.62, 1.5, 20), 0x2a2733)
    roof.position.set(x, 3.55, 0.3)
    g.add(tower, roof)
  })
  const gate = solid(kit, 'dcGate', () => rbox(0.8, 0.9, 0.1, 0.1), 0x2b2324)
  gate.position.set(0, 0.45, 0.72)
  // el oro de DeFi brilla en las ventanas y en una moneda sobre la puerta
  for (let i = 0; i < 3; i++) {
    const win = new THREE.Mesh(kit.geo('dcWin', () => rbox(0.16, 0.3, 0.04, 0.3)), kit.basic(0xffc94a))
    win.position.set(-0.35 + i * 0.35, 2.6, 0.32)
    g.add(win)
  }
  const coin = new THREE.Mesh(kit.geo('dcCoin', () => new THREE.CylinderGeometry(0.3, 0.3, 0.06, 28).rotateX(Math.PI / 2)), kit.mat(0xffc94a, { emissive: 0x5a3d00 }))
  coin.position.set(0, 1.25, 0.76)
  coin.userData.spin = 1.2
  g.add(gate, coin)
  return g
}

// ---------------------------------------------------------------- santuarios de lección

/** Santuario de una lección: arco de piedra, estandarte con el color del tema y candelabros */
const shrine = (kit: PropKit, variant: number, banner: number) => {
  const g = new THREE.Group()
  const base = solid(kit, 'shBase', () => rbox(1.4, 0.24, 0.9, 0.15), STONE_DARK)
  base.position.y = 0.12
  g.add(base)
  ;[-0.5, 0.5].forEach((x) => {
    const col = solid(kit, 'shCol', () => rbox(0.22, 1.5, 0.22, 0.2), STONE)
    col.position.set(x, 0.99, -0.15)
    g.add(col)
  })
  const lintel = solid(kit, 'shLintel', () => rbox(1.3, 0.22, 0.32, 0.2), STONE)
  lintel.position.set(0, 1.85, -0.15)
  const cloth = new THREE.Mesh(
    kit.geo('shBanner', () => {
      const s = new THREE.Shape()
      s.moveTo(-0.28, 0)
      s.lineTo(0.28, 0)
      s.lineTo(0.28, -0.9)
      s.lineTo(0, -0.72)
      s.lineTo(-0.28, -0.9)
      s.closePath()
      return new THREE.ShapeGeometry(s)
    }),
    kit.mat(banner, { doubleSided: true }),
  )
  cloth.position.set(0, 1.72, -0.12)
  cloth.name = 'flag'
  g.add(lintel, cloth)
  const emblem = new THREE.Mesh(kit.geo('shEmblem', () => new THREE.CircleGeometry(0.12, 20)), kit.basic(variant % 2 ? 0x45e07a : 0xffc94a))
  emblem.position.set(0, 1.35, -0.1)
  g.add(emblem)
  ;[-0.55, 0.55].forEach((x, i) => {
    const c = candelabra(kit, (variant + i) % 2 === 0, 0.35)
    c.position.set(x, 0.24, 0.25)
    c.scale.setScalar(0.8)
    g.add(c)
  })
  return g
}

// ---------------------------------------------------------------- regiones

const scatterFrom = (items: ((kit: PropKit, rand: () => number) => THREE.Object3D)[], weights: number[]) => (kit: PropKit, rand: () => number) => {
  const total = weights.reduce((a, b) => a + b, 0)
  let r = rand() * total
  for (let i = 0; i < items.length; i++) {
    r -= weights[i]
    if (r <= 0) return items[i](kit, rand)
  }
  return items[items.length - 1](kit, rand)
}

const common = [
  (kit: PropKit, rand: () => number) => deadTree(kit, 0.7 + rand() * 0.5),
  (kit: PropKit, rand: () => number) => gravestone(kit, rand),
  (kit: PropKit, rand: () => number) => brokenPillar(kit, rand),
  (kit: PropKit) => lanternPost(kit),
  (kit: PropKit) => ironFence(kit),
  (kit: PropKit, rand: () => number) => glowShroom(kit, rand),
]

const shrineFor = (banner: number) => (kit: PropKit, variant: number) => shrine(kit, variant, banner)
const lanterns = (kit: PropKit) => floatLantern(kit)

export const DARK_WORLDS: DarkWorld[] = [
  {
    name: 'Catedral de la Bolsa',
    tagline: 'Una catedral en ruinas donde aún brillan las cotizaciones',
    ground: 0x5a6150,
    groundDark: 0x474d40,
    side: 0x4a4654,
    wall: 0x4a4654,
    path: 0x8a8476,
    accent: 0xffc94a,
    ui: '#b8862a',
    water: 0x1b2630,
    flame: EMBER,
    sky: ['#0b0e16', '#262b3a', '#5a5064', 0x2a2f3c],
    height: 0,
    landmark: (kit) => cathedral(kit),
    scatter: scatterFrom([...common, (kit) => ruinedArch(kit)], [3, 2.5, 1.5, 1.5, 1, 1, 0.8]),
    lessonProp: shrineFor(0x8a2a2a),
    waterProp: lanterns,
  },
  {
    name: 'Cripta de las Velas',
    tagline: 'Candelabros con llamas verdes y rojas que suben y bajan como el precio',
    ground: 0x4f4a5a,
    groundDark: 0x3e3a48,
    side: 0x3e3a48,
    wall: 0x3e3a48,
    path: 0x7d7686,
    accent: 0x45e07a,
    ui: '#2f9e5a',
    water: 0x161c26,
    flame: 0x45e07a,
    sky: ['#070a10', '#1a2a24', '#3f4a3c', 0x1f2a26],
    height: 0.6,
    landmark: (kit) => candleCrypt(kit),
    scatter: scatterFrom([...common, (kit, rand) => candelabra(kit, rand() > 0.45, 0.4 + rand() * 0.9)], [2, 2.5, 1.5, 1, 1, 1.2, 3]),
    lessonProp: shrineFor(0x2a6a3a),
    waterProp: lanterns,
  },
  {
    name: 'Campanario del Indicador',
    tagline: 'La campana suena cuando el indicador da la señal',
    ground: 0x5c5a66,
    groundDark: 0x4a4854,
    side: 0x45424f,
    wall: 0x45424f,
    path: 0x8b8796,
    accent: 0x8f7bff,
    ui: '#6a55d6',
    water: 0x1a1f2e,
    flame: 0x9f8bff,
    sky: ['#0a0b18', '#252544', '#5b4f78', 0x2b2a44],
    height: 1.4,
    landmark: (kit) => bellTower(kit),
    scatter: scatterFrom([...common, (kit) => ruinedArch(kit)], [2.5, 2, 2, 1.5, 1, 1, 1.2]),
    lessonProp: shrineFor(0x3c3488),
    waterProp: lanterns,
  },
  {
    name: 'Bóveda Encadenada',
    tagline: 'Una bóveda sellada con cadenas: así se protege la cadena de bloques',
    ground: 0x55584e,
    groundDark: 0x43463e,
    side: 0x403e46,
    wall: 0x403e46,
    path: 0x86836f,
    accent: 0xd9a441,
    ui: '#a8741c',
    water: 0x182027,
    flame: 0xffb347,
    sky: ['#0b0c10', '#2a2722', '#5c4a38', 0x2e2a26],
    height: 0.3,
    landmark: (kit) => chainedVault(kit),
    scatter: scatterFrom([...common, (kit) => ironFence(kit)], [2, 2, 2, 1.5, 1.5, 1, 1.5]),
    lessonProp: shrineFor(0x7a5a1a),
    waterProp: lanterns,
  },
  {
    name: 'Lago del Cisne Negro',
    tagline: 'Aguas quietas donde aparece lo que nadie esperaba: aprende a medir el riesgo',
    ground: 0x4a5450,
    groundDark: 0x3a4440,
    side: 0x37363f,
    wall: 0x37363f,
    path: 0x7b7a80,
    accent: 0xd63a3a,
    ui: '#a83232',
    water: 0x10151d,
    flame: 0xff5a5a,
    sky: ['#05060a', '#1b1d2a', '#46384a', 0x1e2028],
    height: 0.2,
    landmark: (kit) => swanStatueLake(kit),
    scatter: scatterFrom([...common, (kit) => darkSwan(kit)], [3.5, 2, 1, 1.5, 1, 1.2, 0.6]),
    lessonProp: shrineFor(0x5a1a24),
    waterProp: (kit, rand) => (rand() < 0.65 ? darkSwan(kit) : floatLantern(kit)),
  },
  {
    name: 'Fortaleza DeFi',
    tagline: 'La fortaleza final, donde el oro de la liquidez arde en las ventanas',
    ground: 0x5a5466,
    groundDark: 0x484254,
    side: 0x403a4c,
    wall: 0x403a4c,
    path: 0x8e8698,
    accent: 0xffc94a,
    ui: '#b8862a',
    water: 0x161826,
    flame: 0xffc94a,
    sky: ['#0c0a14', '#2c2238', '#6a4c58', 0x2e2638],
    height: 2.2,
    landmark: (kit) => darkCastle(kit),
    scatter: scatterFrom([...common, (kit) => ruinedArch(kit)], [2, 1.5, 2, 2, 1.5, 1.2, 1]),
    lessonProp: shrineFor(0x8a6a1a),
    waterProp: lanterns,
  },
]

export const darkWorldFor = (topicIndex: number) => DARK_WORLDS[topicIndex % DARK_WORLDS.length]
