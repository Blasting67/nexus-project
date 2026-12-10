import * as THREE from 'three'
import { rbox, tint, type PropKit } from './worldProps'

/**
 * NPCs: los vecinos de Kor. Robotitos que pasean, recorren los caminos, vuelan como drones
 * o viajan en el tranvía. Cuando Kor pasa cerca (o les das clic) te dan un consejo del tema.
 *
 * Convenciones (las lee el motor): userData.flicker → llama que parpadea,
 * userData.spin → gira en Y, userData.rotor → hélice que gira rápido.
 */

export type BotStyle = 'future' | 'forest' | 'dark'

export interface BotRig {
  root: THREE.Group
  /** Parte que se mece al andar */
  body: THREE.Object3D
  /** Piernas (solo los que caminan) */
  legs: THREE.Object3D[]
  /** Flota en vez de caminar */
  hovers: boolean
}

const pick = <T,>(items: T[], rand: () => number) => items[Math.floor(rand() * items.length) % items.length]

const eyes = (kit: PropKit, head: THREE.Object3D, color: number, z: number, y = 0.02) => {
  ;[-0.08, 0.08].forEach((x) => {
    const e = new THREE.Mesh(kit.geo('npcEye', () => new THREE.SphereGeometry(0.045, 12, 10)), kit.basic(color))
    e.position.set(x, y, z)
    e.scale.set(1, 1.3, 0.5)
    head.add(e)
  })
}

/** Robotito vecino. `color` es el color de su carcasa */
export const buildBot = (kit: PropKit, style: BotStyle, color: number, rand: () => number): BotRig => {
  const root = new THREE.Group()
  const body = new THREE.Group()
  root.add(body)
  const legs: THREE.Object3D[] = []
  const hovers = style === 'future'
  const baseY = hovers ? 0.38 : 0.28

  // torso redondo
  const torso = kit.mesh(kit.geo('npcTorso', () => new THREE.CapsuleGeometry(0.2, 0.16, 8, 16)), color)
  torso.position.y = baseY + 0.22
  const belly = kit.mesh(kit.geo('npcBelly', () => new THREE.SphereGeometry(0.12, 14, 10)), tint(color, 1.4), false)
  belly.position.set(0, baseY + 0.2, 0.13)
  belly.scale.set(1, 1, 0.45)
  body.add(torso, belly)

  // cabeza con visor
  const head = new THREE.Group()
  head.position.y = baseY + 0.62
  const skull = kit.mesh(kit.geo('npcHead', () => new THREE.SphereGeometry(0.24, 20, 16)), style === 'dark' ? 0x8a8f9c : 0xf4f6fb)
  skull.scale.set(1.1, 0.95, 1)
  const visor = kit.mesh(kit.geo('npcVisor', () => new THREE.SphereGeometry(0.19, 20, 14, -Math.PI / 2.6, Math.PI / 1.3, Math.PI / 3.2, Math.PI / 2.6)), 0x1b2033, false)
  visor.scale.set(1.12, 1, 1.05)
  head.add(skull, visor)
  eyes(kit, head, style === 'dark' ? 0xffb347 : style === 'forest' ? 0x7dffb2 : 0x7df9ff, 0.2)
  body.add(head)

  // brazos cortitos
  ;[-1, 1].forEach((s) => {
    const arm = kit.mesh(kit.geo('npcArm', () => new THREE.CapsuleGeometry(0.055, 0.16, 6, 10)), tint(color, 0.85))
    arm.position.set(0.25 * s, baseY + 0.2, 0)
    arm.rotation.z = 0.35 * s
    body.add(arm)
  })

  if (hovers) {
    // flota sobre un aro de luz
    const ring = new THREE.Mesh(kit.geo('npcHoverRing', () => new THREE.TorusGeometry(0.17, 0.035, 8, 28)), kit.basic(0x7df9ff))
    ring.rotation.x = Math.PI / 2
    ring.position.y = 0.14
    const glow = new THREE.Mesh(kit.geo('npcHoverGlow', () => new THREE.ConeGeometry(0.15, 0.3, 20, 1, true)), kit.glow(0x7df9ff, 0.35))
    glow.rotation.x = Math.PI
    glow.position.y = 0.0
    root.add(ring, glow)
    const ant = kit.mesh(kit.geo('npcAnt', () => new THREE.CylinderGeometry(0.015, 0.015, 0.22, 6)), 0x9aa3b8, false)
    ant.position.set(0, 0.3, 0)
    const tip = new THREE.Mesh(kit.geo('npcAntTip', () => new THREE.SphereGeometry(0.05, 10, 8)), kit.basic(pick([0xff5edb, 0xffd166, 0x3dff8b], rand)))
    tip.position.set(0, 0.42, 0)
    tip.userData.blink = rand() * 6
    head.add(ant, tip)
    // a veces carga un cubo de datos
    if (rand() > 0.5) {
      const cube = new THREE.Mesh(kit.geo('npcCube', () => rbox(0.16, 0.16, 0.16, 0.25)), kit.basic(pick([0xffd166, 0x2ee6d6, 0xc06bff], rand)))
      cube.position.set(0, baseY + 0.18, 0.28)
      cube.userData.spin = 2
      body.add(cube)
    }
  } else {
    ;[-0.1, 0.1].forEach((x) => {
      const leg = new THREE.Group()
      leg.position.set(x, baseY, 0)
      const shin = kit.mesh(kit.geo('npcLeg', () => new THREE.CapsuleGeometry(0.06, 0.14, 6, 10).translate(0, -0.13, 0)), tint(color, 0.7))
      const foot = kit.mesh(kit.geo('npcFoot', () => rbox(0.14, 0.07, 0.2, 0.4).translate(0, -0.25, 0.03)), 0x2b2d42)
      leg.add(shin, foot)
      root.add(leg)
      legs.push(leg)
    })
  }

  if (style === 'forest') {
    // sombrero de paja o gorrito de hoja, y a veces mochila o canasta
    if (rand() > 0.45) {
      const brim = kit.mesh(kit.geo('npcStrawBrim', () => new THREE.CylinderGeometry(0.34, 0.36, 0.04, 24)), 0xf2d27a)
      brim.position.y = 0.17
      const crown = kit.mesh(kit.geo('npcStrawCrown', () => new THREE.CylinderGeometry(0.15, 0.2, 0.14, 20)), 0xe8c25a)
      crown.position.y = 0.25
      const band = kit.mesh(kit.geo('npcStrawBand', () => new THREE.CylinderGeometry(0.205, 0.205, 0.04, 20)), 0xe5484d, false)
      band.position.y = 0.21
      head.add(brim, crown, band)
    } else {
      const leaf = kit.mesh(kit.geo('npcLeaf', () => new THREE.SphereGeometry(0.16, 14, 10)), 0x4fbf3f)
      leaf.scale.set(0.5, 0.25, 1)
      leaf.position.set(0.05, 0.27, 0)
      leaf.rotation.z = -0.5
      const stem = kit.mesh(kit.geo('npcLeafStem', () => new THREE.CylinderGeometry(0.015, 0.015, 0.12, 6)), 0x6b4a2f, false)
      stem.position.set(0, 0.22, 0)
      head.add(leaf, stem)
    }
    if (rand() > 0.5) {
      const pack = kit.mesh(kit.geo('npcPack', () => rbox(0.26, 0.28, 0.14, 0.3)), pick([0xc48a52, 0xe5484d, 0x2e86ab], rand))
      pack.position.set(0, baseY + 0.24, -0.22)
      body.add(pack)
    } else {
      const basket = kit.mesh(kit.geo('npcBasket', () => new THREE.CylinderGeometry(0.12, 0.09, 0.12, 16)), 0xc48a52)
      basket.position.set(0.28, baseY + 0.08, 0.08)
      const fruit = kit.mesh(kit.geo('npcFruit', () => new THREE.SphereGeometry(0.06, 10, 8)), 0xff5a6e, false)
      fruit.position.set(0.28, baseY + 0.16, 0.08)
      body.add(basket, fruit)
    }
  }

  if (style === 'dark') {
    // capucha y capa raída, con farol en la mano
    const hood = kit.mesh(kit.geo('npcHood', () => new THREE.SphereGeometry(0.3, 20, 14, 0, Math.PI * 2, 0, Math.PI / 1.7)), 0x3a3446)
    hood.position.y = 0.02
    hood.rotation.x = -0.25
    head.add(hood)
    const cloak = new THREE.Mesh(kit.geo('npcCloak', () => new THREE.ConeGeometry(0.34, 0.62, 20, 1, true)), kit.mat(0x2f2a3a, { doubleSided: true }))
    cloak.castShadow = true
    cloak.position.y = baseY + 0.18
    body.add(cloak)
    if (rand() > 0.35) {
      const lantern = new THREE.Group()
      lantern.position.set(0.32, baseY + 0.05, 0.12)
      const cage = kit.mesh(kit.geo('npcLantern', () => rbox(0.12, 0.16, 0.12, 0.25)), 0x2b2d42, false)
      const flame = new THREE.Mesh(kit.geo('npcLanternFlame', () => new THREE.SphereGeometry(0.07, 12, 10)), kit.basic(0xffb347))
      flame.userData.flicker = true
      const halo = new THREE.Mesh(kit.geo('npcLanternHalo', () => new THREE.SphereGeometry(0.22, 14, 10)), kit.glow(0xff9a2e, 0.22))
      halo.userData.flicker = true
      lantern.add(cage, flame, halo)
      body.add(lantern)
    }
  }

  root.scale.setScalar(1.05)
  return { root, body, legs, hovers }
}

/** Dron vigía: disco con hélices y un ojo; vuela en círculos */
export const buildDrone = (kit: PropKit, color: number) => {
  const g = new THREE.Group()
  const core = kit.mesh(kit.geo('npcDroneCore', () => new THREE.SphereGeometry(0.2, 18, 12)), 0xe8ecf6)
  core.scale.set(1.3, 0.6, 1.3)
  const eye = new THREE.Mesh(kit.geo('npcDroneEye', () => new THREE.SphereGeometry(0.07, 12, 10)), kit.basic(color))
  eye.position.set(0, -0.06, 0.2)
  g.add(core, eye)
  ;[0, 1, 2, 3].forEach((i) => {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4
    const arm = kit.mesh(kit.geo('npcDroneArm', () => new THREE.CylinderGeometry(0.025, 0.025, 0.32, 8).rotateZ(Math.PI / 2)), 0x8a94b8, false)
    arm.position.set(Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2)
    arm.rotation.y = -a
    const rotor = new THREE.Mesh(kit.geo('npcRotor', () => new THREE.CylinderGeometry(0.13, 0.13, 0.015, 20)), kit.glow(color, 0.45))
    rotor.position.set(Math.cos(a) * 0.36, 0.06, Math.sin(a) * 0.36)
    rotor.userData.rotor = true
    g.add(arm, rotor)
  })
  return g
}

/** Cápsula del tranvía aéreo que une las islas del futuro */
export const buildTram = (kit: PropKit, color: number) => {
  const g = new THREE.Group()
  const shell = kit.mesh(kit.geo('tramShell', () => new THREE.CapsuleGeometry(0.42, 1.1, 10, 20).rotateZ(Math.PI / 2)), 0xeef2fb)
  const stripe = kit.mesh(kit.geo('tramStripe', () => new THREE.CylinderGeometry(0.43, 0.43, 0.9, 28).rotateZ(Math.PI / 2)), color, false)
  stripe.scale.set(1, 0.55, 1.01)
  stripe.position.y = -0.12
  const windows = new THREE.Mesh(kit.geo('tramWindows', () => rbox(1.2, 0.2, 0.86, 0.45)), kit.basic(0x9fe8ff))
  windows.position.y = 0.12
  g.add(shell, stripe, windows)
  // pasajeros: dos cabecitas que se asoman
  ;[-0.3, 0.25].forEach((x) => {
    const head = kit.mesh(kit.geo('tramHead', () => new THREE.SphereGeometry(0.13, 14, 10)), 0xf4f6fb, false)
    head.position.set(x, 0.18, 0)
    g.add(head)
  })
  const glow = new THREE.Mesh(kit.geo('tramGlow', () => new THREE.ConeGeometry(0.25, 0.7, 20, 1, true)), kit.glow(color, 0.3))
  glow.rotation.x = Math.PI
  glow.position.y = -0.7
  g.add(glow)
  return g
}

/** Consejos que dan los vecinos, por tema del curso */
export const NPC_TIPS: string[][] = [
  [
    'Una acción es un pedacito de una empresa.',
    'La Bolsa junta a quien compra con quien vende.',
    'Diversificar es no poner todo en un solo lugar.',
    'La inflación hace que tu dinero compre menos con el tiempo.',
  ],
  [
    'Vela verde: cerró más arriba de lo que abrió.',
    'Las mechas marcan el máximo y el mínimo del periodo.',
    'Un soporte es un piso donde el precio suele rebotar.',
    'Más volumen hace más creíble un rompimiento.',
  ],
  [
    'Una media móvil suaviza el ruido del precio.',
    'RSI arriba de 70 suele leerse como sobrecompra.',
    'Ningún indicador acierta siempre: combínalos.',
    'Confirma una señal antes de actuar.',
  ],
  [
    'Cada bloque guarda transacciones y apunta al anterior.',
    'Tu frase semilla es tu llave: nunca la compartas.',
    'Bitcoin tiene un máximo de 21 millones de monedas.',
    'Revisa dos veces la dirección antes de enviar.',
  ],
  [
    'Un cisne negro es un evento raro y de gran impacto.',
    'El stop-loss limita cuánto puedes perder.',
    'Arriesga solo una parte pequeña en cada operación.',
    'El miedo y la euforia son malos consejeros.',
  ],
  [
    'Un pool de liquidez junta tokens para hacer intercambios.',
    'Staking: bloqueas tokens para ayudar a la red y ganar recompensas.',
    'En DeFi, revisa siempre los riesgos del contrato.',
    'Si un rendimiento suena demasiado bueno, desconfía.',
  ],
]

export const tipFor = (topicIndex: number, n: number) => {
  const list = NPC_TIPS[topicIndex % NPC_TIPS.length]
  return list[n % list.length]
}
