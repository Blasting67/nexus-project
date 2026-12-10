import * as THREE from 'three'
import { rbox, tint, type PropKit } from './worldProps'
import { bonfire } from './darkKit'

/**
 * Tierras bajas: lo que rodea a las islas en vez de agua, como el mapa del mundo de Overcooked.
 * Las islas del curso quedan como mesetas y abajo hay campos de cultivo, aldeas con su plaza,
 * caminos de tierra, molinos y arboledas. En el reino de las sombras son pueblos en ruinas,
 * campos de ceniza con grietas de brasa y cementerios.
 */

export type LowlandStyle = 'forest' | 'dark'

const pick = <T,>(items: T[], rand: () => number) => items[Math.floor(rand() * items.length) % items.length]

/** Casita de pueblo con techo de dos aguas y chimenea */
export const cottage = (kit: PropKit, wall: number, roof: number, windowColor = 0x9fd8ff, glow = false) => {
  const g = new THREE.Group()
  const body = kit.mesh(kit.geo('cotBody', () => rbox(1, 0.8, 0.85, 0.12)), wall)
  body.position.y = 0.4
  const r = kit.mesh(
    kit.geo('cotRoof', () => {
      const geo = new THREE.CylinderGeometry(0.66, 0.66, 1.16, 3)
      geo.rotateZ(Math.PI / 2)
      geo.rotateX(-Math.PI / 2)
      geo.rotateY(Math.PI / 2)
      geo.scale(1.02, 0.68, 1)
      return geo
    }),
    roof,
  )
  r.rotation.y = Math.PI / 2
  r.position.y = 1.02
  const door = kit.mesh(kit.geo('cotDoor', () => rbox(0.24, 0.38, 0.06, 0.3)), tint(roof, 0.6), false)
  door.position.set(-0.2, 0.19, 0.44)
  const win = new THREE.Mesh(kit.geo('cotWin', () => rbox(0.22, 0.22, 0.05, 0.3)), glow ? kit.basic(windowColor) : kit.mat(windowColor))
  win.position.set(0.24, 0.48, 0.44)
  const chimney = kit.mesh(kit.geo('cotChimney', () => rbox(0.14, 0.34, 0.14, 0.2)), tint(wall, 0.75))
  chimney.position.set(0.28, 1.25, -0.12)
  g.add(body, r, door, win, chimney)
  if (glow) {
    const halo = new THREE.Mesh(kit.geo('cotWinHalo', () => new THREE.SphereGeometry(0.28, 12, 10)), kit.glow(windowColor, 0.15))
    halo.position.set(0.24, 0.48, 0.5)
    halo.userData.flicker = true
    g.add(halo)
  }
  return g
}

/** Parcela de cultivo con surcos (verde, trigo o calabazas) */
const field = (kit: PropKit, rand: () => number) => {
  const g = new THREE.Group()
  const w = 2.2 + rand() * 1.2
  const d = 1.4 + rand() * 0.8
  const soil = kit.mesh(kit.geo(`fieldSoil${w.toFixed(1)}-${d.toFixed(1)}`, () => rbox(w, 0.12, d, 0.3)), 0x9a6a3e)
  soil.position.y = 0.06
  g.add(soil)
  const crop = pick([0x5cbf4a, 0xf2c14e, 0x7fd05a], rand)
  const rows = Math.max(2, Math.round(d / 0.38))
  for (let i = 0; i < rows; i++) {
    const row = kit.mesh(kit.geo(`fieldRow${w.toFixed(1)}`, () => rbox(w - 0.3, 0.16, 0.18, 0.5)), crop, false)
    row.position.set(0, 0.16, -d / 2 + 0.25 + (i * (d - 0.5)) / Math.max(1, rows - 1))
    g.add(row)
  }
  if (crop === 0x7fd05a && rand() > 0.4) {
    // unas calabazas
    for (let i = 0; i < 3; i++) {
      const p = kit.mesh(kit.geo('pumpkin', () => new THREE.SphereGeometry(0.14, 14, 10)), 0xf28c28)
      p.scale.y = 0.75
      p.position.set(-w / 3 + i * (w / 3), 0.22, (rand() - 0.5) * (d - 0.4))
      g.add(p)
    }
  }
  return g
}

/** Tramo de cerca de madera */
const fence = (kit: PropKit, color = 0xc48a52) => {
  const g = new THREE.Group()
  for (let i = 0; i < 4; i++) {
    const post = kit.mesh(kit.geo('lfPost', () => rbox(0.08, 0.5, 0.08, 0.3)), tint(color, 0.85))
    post.position.set(-0.75 + i * 0.5, 0.25, 0)
    g.add(post)
  }
  ;[0.18, 0.36].forEach((y) => {
    const rail = kit.mesh(kit.geo('lfRail', () => rbox(1.6, 0.06, 0.05, 0.4)), color)
    rail.position.y = y
    g.add(rail)
  })
  return g
}

/** Pozo de la plaza */
const well = (kit: PropKit) => {
  const g = new THREE.Group()
  const ring = kit.mesh(kit.geo('wellRing', () => new THREE.CylinderGeometry(0.38, 0.42, 0.4, 24)), 0xb8b2a6)
  ring.position.y = 0.2
  const water = new THREE.Mesh(kit.geo('wellWater', () => new THREE.CircleGeometry(0.3, 20).rotateX(-Math.PI / 2)), kit.mat(0x2fb0e8))
  water.position.y = 0.38
  g.add(ring, water)
  ;[-0.34, 0.34].forEach((x) => {
    const post = kit.mesh(kit.geo('wellPost', () => rbox(0.07, 0.6, 0.07, 0.3)), 0x8d5a34)
    post.position.set(x, 0.7, 0)
    g.add(post)
  })
  const roof = kit.mesh(kit.geo('wellRoof', () => new THREE.ConeGeometry(0.55, 0.35, 4).rotateY(Math.PI / 4)), 0xe4572e)
  roof.position.y = 1.15
  g.add(roof)
  return g
}

/** Charco o estanquito (el único poquito de agua del campo) */
const pond = (kit: PropKit) => {
  const g = new THREE.Group()
  const rim = kit.mesh(kit.geo('pondRim', () => new THREE.CylinderGeometry(0.95, 1, 0.08, 28)), 0x6fb24f, false)
  rim.position.y = 0.04
  const water = new THREE.Mesh(kit.geo('pondWater', () => new THREE.CylinderGeometry(0.8, 0.8, 0.05, 28)), kit.mat(0x2fb0e8))
  water.position.y = 0.07
  const pad = kit.mesh(kit.geo('pondPad', () => new THREE.CylinderGeometry(0.14, 0.14, 0.02, 14)), 0x4fa83a, false)
  pad.position.set(0.3, 0.1, 0.2)
  g.add(rim, water, pad)
  return g
}

/** Grieta de brasa en la ceniza */
const emberCrack = (kit: PropKit, rand: () => number) => {
  const g = new THREE.Group()
  let x = 0
  let z = 0
  let a = rand() * Math.PI
  for (let i = 0; i < 4; i++) {
    const len = 0.5 + rand() * 0.6
    const seg = new THREE.Mesh(kit.geo(`crack${len.toFixed(1)}`, () => rbox(len, 0.03, 0.08, 0.4)), kit.basic(0xff6a1f))
    seg.position.set(x + (Math.cos(a) * len) / 2, 0.02, z + (Math.sin(a) * len) / 2)
    seg.rotation.y = -a
    g.add(seg)
    x += Math.cos(a) * len
    z += Math.sin(a) * len
    a += (rand() - 0.5) * 1.2
  }
  const glow = new THREE.Mesh(kit.geo('crackGlow', () => new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2)), kit.glow(0xff4a1a, 0.12))
  glow.position.set(x / 2, 0.03, z / 2)
  glow.scale.setScalar(Math.max(0.8, Math.hypot(x, z) / 2 + 0.4))
  glow.userData.flicker = true
  g.add(glow)
  return g
}

/** Campo de ceniza con estacas de un cultivo muerto */
const ashField = (kit: PropKit, rand: () => number) => {
  const g = new THREE.Group()
  const w = 2.2 + rand()
  const d = 1.4 + rand() * 0.6
  const soil = kit.mesh(kit.geo(`ashSoil${w.toFixed(1)}-${d.toFixed(1)}`, () => rbox(w, 0.1, d, 0.3)), 0x3a3438)
  soil.position.y = 0.05
  g.add(soil)
  for (let i = 0; i < 6; i++) {
    const stake = kit.mesh(kit.geo('ashStake', () => rbox(0.05, 0.4, 0.05, 0.3)), 0x5a4a3e)
    stake.position.set(-w / 2 + 0.3 + rand() * (w - 0.6), 0.25, -d / 2 + 0.25 + rand() * (d - 0.5))
    stake.rotation.z = (rand() - 0.5) * 0.5
    g.add(stake)
  }
  return g
}

/** Pieza suelta para el campo */
export const lowlandScatter = (kit: PropKit, style: LowlandStyle, rand: () => number): THREE.Object3D => {
  const r = rand()
  if (style === 'forest') {
    if (r < 0.32) return field(kit, rand)
    if (r < 0.62) return kit.tree(0.8 + rand() * 0.6, pick([0x4fbf3f, 0x3fae4f, 0x63c94a], rand))
    if (r < 0.72) return fence(kit)
    if (r < 0.8) return kit.hill(0.8 + rand() * 0.6, 0x5fbf3f)
    if (r < 0.86) return kit.windmill()
    if (r < 0.92) return pond(kit)
    return kit.berryBush(1)
  }
  if (r < 0.25) return ashField(kit, rand)
  if (r < 0.45) return emberCrack(kit, rand)
  if (r < 0.62) {
    const t = new THREE.Group()
    // árbol seco hecho con el mismo kit de ramas
    const trunk = kit.mesh(kit.geo('llTrunk', () => new THREE.CylinderGeometry(0.08, 0.16, 1.4, 10)), 0x4a3e3c)
    trunk.position.y = 0.7
    t.add(trunk)
    ;[0.6, 0.95, 1.2].forEach((y, i) => {
      const b = kit.mesh(kit.geo(`llBranch${i}`, () => new THREE.CylinderGeometry(0.02, 0.05, 0.5, 8).translate(0, 0.25, 0)), 0x4a3e3c)
      b.position.y = y
      b.rotation.set(0, i * 2.1, 0.8 * (i % 2 ? -1 : 1))
      t.add(b)
    })
    t.scale.setScalar(0.8 + rand() * 0.5)
    return t
  }
  if (r < 0.75) return fence(kit, 0x3a3640)
  if (r < 0.88) {
    const ruin = cottage(kit, 0x5a5464, 0x2a2733, 0xffb347, rand() > 0.5)
    ruin.rotation.z = (rand() - 0.5) * 0.1
    return ruin
  }
  return bonfire(kit, rand() > 0.4)
}

/** Aldea: casitas alrededor de una plaza con pozo (bosque) o con hoguera (sombras) */
export const village = (kit: PropKit, style: LowlandStyle, rand: () => number) => {
  const g = new THREE.Group()
  const forest = style === 'forest'
  const plaza = kit.mesh(kit.geo('villagePlaza', () => new THREE.CylinderGeometry(1.15, 1.2, 0.08, 32)), forest ? 0xf1dfb0 : 0x4a4652, false)
  plaza.position.y = 0.04
  g.add(plaza)
  g.add(forest ? well(kit) : bonfire(kit, true))
  const n = 4 + Math.floor(rand() * 3)
  const walls = forest ? [0xfff3dc, 0xf6e3c8, 0xe9f2f7, 0xfde2e4] : [0x5a5464, 0x4f4a5a, 0x625c6c]
  const roofs = forest ? [0xe4572e, 0x2e86ab, 0xf2a541, 0x8e5bd1, 0x3fae5a] : [0x2a2733, 0x3a2a2a, 0x23262e]
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rand() * 0.4
    const d = 2.1 + rand() * 0.5
    const house = cottage(kit, pick(walls, rand), pick(roofs, rand), forest ? 0x9fd8ff : 0xffb347, !forest || rand() > 0.6)
    house.position.set(Math.cos(a) * d, 0, Math.sin(a) * d)
    // mira hacia la plaza
    house.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a))
    house.scale.setScalar(0.85 + rand() * 0.3)
    g.add(house)
  }
  if (forest && rand() > 0.4) {
    const stall = kit.stall(pick([0xe4572e, 0x2e86ab, 0xf2a541], rand))
    stall.scale.setScalar(0.6)
    stall.position.set(0.2, 0, 1.05)
    g.add(stall)
  }
  return g
}

/** Radio que ocupa una aldea */
export const VILLAGE_R = 3.4
