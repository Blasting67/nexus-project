import * as THREE from 'three'
import { buildKor, type KorRig } from './korModel'
import { PropKit, rbox } from './worldProps'
import { biomeFor, seeded, type Biome } from './biomes'
import { bonfire, darkWorldFor, type DarkWorld } from './darkKit'
import { lowlandScatter, village, VILLAGE_R } from './lowlandKit'
import { buildBot, buildDrone, buildTram, tipFor, type BotRig, type BotStyle } from './npcKit'
import { attachBootJets, buildJetpack, buildSpaceBackdrop, futureWorldFor, halo, lightRing, type FutureWorld, type Jetpack } from './futureKit'

/**
 * Motor del mapa estilo "Super Mario 3D World": un mundo 3D con islas, caminos y Kor
 * caminando de punto en punto. Hay dos escenas:
 *  - overworld: una isla por tema del curso, unidas por puentes.
 *  - world: el interior de un tema, con un punto por lección, la salida y la meta.
 * React solo dibuja la interfaz (tarjeta, etiquetas, transiciones); todo lo 3D vive aquí.
 */

export type MapMode = 'overworld' | 'world'
export type NodeKind = 'world' | 'lesson' | 'start' | 'goal'
export type NodeStatus = 'completed' | 'current' | 'available' | 'locked'
export type Direction = 'left' | 'right' | 'up' | 'down'
/** Aspecto del mapa: 'bosque' (islas con aldea de robots), 'futuro' (plataformas flotantes de neón) o 'sombras' (reino caído con hogueras) */
export type MapSkin = 'bosque' | 'futuro' | 'sombras'

export interface EngineTopic {
  title: string
  status: NodeStatus
  done: number
  total: number
}

export interface EngineLesson {
  title: string
  code: string
  topicIndex: number
  status: NodeStatus
}

export interface CourseData {
  topics: EngineTopic[]
  lessons: EngineLesson[]
  isCourseDone: boolean
}

export interface MapNodeInfo {
  id: string
  kind: NodeKind
  status: NodeStatus
  topicIndex: number
  lessonIndex: number | null
}

export type EnterAction =
  | { type: 'world'; topicIndex: number }
  | { type: 'lesson'; lessonIndex: number }
  | { type: 'exit'; topicIndex: number; cleared: boolean }
  | { type: 'blocked'; message: string }
  | { type: 'none' }

export interface EngineCallbacks {
  /** La escena cambió: React vuelve a dibujar las etiquetas */
  onNodes: (mode: MapMode, topicIndex: number | null, nodes: MapNodeInfo[]) => void
  /** Kor llegó a un punto (moving=false) o va caminando hacia uno (moving=true) */
  onFocus: (node: MapNodeInfo, moving: boolean) => void
  onBlocked: (message: string) => void
  onHover: (id: string | null) => void
}

export type FocusTarget = { lesson: number } | { kind: 'start' | 'goal' } | { topic: number }

interface LevelNode {
  info: MapNodeInfo
  pos: THREE.Vector3
  padTop: number
  anchor: THREE.Vector3
  pad: THREE.Object3D
}

interface Construction {
  id: string
  t: number
  duration: number
  parts: { obj: THREE.Object3D; scale: THREE.Vector3; delay: number }[]
  tiles: THREE.Object3D[]
  scanner: THREE.Object3D | null
  height: number
}

interface Walk {
  from: number
  to: number
  dist: number
  dest: number
}

const UP = new THREE.Vector3(0, 1, 0)
const WALK_SPEED = 4.6
const PAD_H = 0.22
const KOR_SCALE = 0.42
/** Altura del suelo de abajo (las tierras bajas donde están las aldeas; antes era el mar) */
const WATER_Y = -0.9
/** Color de las tierras bajas */
const LOWLAND_FOREST = 0x86c95e
const LOWLAND_DARK = 0x1f1d23
/** Color de lo que aún no se construye en el reino de las sombras: un fantasma azulado */
const SITE = 0x9fb8e0
/** Distancia a la que un vecino le habla a Kor */
const TALK_DIST = 3.2
/** Ancho del globo de diálogo en unidades del mundo */
const BUBBLE_W = 4.4

type SkinWorld = Biome | FutureWorld | DarkWorld

/** Un vecino del mapa: pasea por su zona, recorre un camino, vuela en círculos o se queda junto al fuego */
interface Npc {
  root: THREE.Object3D
  rig: BotRig | null
  mode: 'wander' | 'path' | 'orbit' | 'idle'
  y: number
  home: THREE.Vector2
  radius: number
  target: THREE.Vector2
  wait: number
  speed: number
  phase: number
  curve?: THREE.CatmullRomCurve3
  u?: number
  dir?: number
  side?: number
  lift?: number
  tip: string | null
  bubble: THREE.Sprite | null
  shown: number
  hop: number
  faceYaw?: number
}

const smooth = (t: number) => t * t * (3 - 2 * t)

/** Oscurece (f<1) o aclara (f>1) un color */
const shade = (hex: number, f: number) => new THREE.Color(hex).multiplyScalar(f).getHex()

/** Reparte el espacio: cada cosa ocupa un círculo y nada se encima con nada */
class Placer {
  private items: { x: number; z: number; r: number }[] = []
  add(x: number, z: number, r: number) {
    this.items.push({ x, z, r })
  }
  fits(x: number, z: number, r: number) {
    for (const it of this.items) if (Math.hypot(it.x - x, it.z - z) < it.r + r) return false
    return true
  }
}

/** Radio que ocupa un objeto en el piso y qué tan alto es */
const footprintOf = (obj: THREE.Object3D) => {
  const box = new THREE.Box3().setFromObject(obj)
  const size = box.getSize(new THREE.Vector3())
  return { r: Math.max(size.x, size.z) * 0.5 * 0.92, h: size.y }
}

export class MapEngine {
  private container: HTMLElement
  private cb: EngineCallbacks
  private reduced: boolean
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(38, 1, 0.1, 400)
  private kit = new PropKit()
  private kor: KorRig
  private sun: THREE.DirectionalLight
  private level = new THREE.Group()
  private levelDisposables: { dispose: () => void }[] = []
  private clouds: { obj: THREE.Object3D; speed: number }[] = []
  private bounds = { minX: -10, maxX: 60 }
  private skyTexture: THREE.CanvasTexture
  private water: THREE.Mesh
  private raycaster = new THREE.Raycaster()
  private pointer = new THREE.Vector2()
  private picks: THREE.Object3D[] = []
  private labels = new Map<string, HTMLElement>()
  private korLabel: HTMLElement | null = null

  private course: CourseData = { topics: [], lessons: [], isCourseDone: false }
  private mode: MapMode = 'overworld'
  private worldTopic: number | null = null
  private nodes: LevelNode[] = []
  private segments: THREE.CatmullRomCurve3[] = []
  private segLengths: number[] = []
  private at = 0
  private walk: Walk | null = null

  // animaciones
  private spinners: THREE.Object3D[] = []
  private bouncers: { obj: THREE.Object3D; base: number }[] = []
  private pulsers: THREE.Object3D[] = []
  private bobbers: { obj: THREE.Object3D; base: number; phase: number }[] = []
  private flags: THREE.Object3D[] = []
  private hopT = 0
  private shakeT = 0
  private cheerT = 0
  private lastBlink = 0
  private yaw = 0
  private hovered: string | null = null

  private camTarget = new THREE.Vector3()
  private camPos = new THREE.Vector3()
  private camReady = false
  private visible = true
  private size = { w: 1, h: 1 }
  private timer = new THREE.Timer()
  private raf = 0
  private downAt: { x: number; y: number } | null = null
  private resizeObserver: ResizeObserver
  private intersection: IntersectionObserver
  private disposed = false

  // skin
  private skin: MapSkin
  private future: boolean
  private dark: boolean
  private sparkles: THREE.Object3D[] = []
  private flickers: THREE.Object3D[] = []
  private swingers: THREE.Object3D[] = []
  private rotors: THREE.Object3D[] = []
  private npcs: Npc[] = []
  private npcPicks: THREE.Object3D[] = []
  private talkingTo: Npc | null = null
  private forcedTalk = 0
  private clockers: THREE.Object3D[] = []
  private jet: Jetpack | null = null
  private space: THREE.Group | null = null
  private customSpin: { obj: THREE.Object3D; speed: number }[] = []
  private blinkers: { obj: THREE.Object3D; phase: number }[] = []
  private hullGlows: THREE.Object3D[] = []
  private nodeParts = new Map<string, THREE.Object3D[]>()
  private segTiles: THREE.Object3D[][] = []
  private building: Construction | null = null
  private hoverH = 0
  private skyCanvas: HTMLCanvasElement | null = null

  constructor(container: HTMLElement, callbacks: EngineCallbacks, reducedMotion: boolean, skin: MapSkin = 'bosque') {
    this.container = container
    this.cb = callbacks
    this.reduced = reducedMotion
    this.skin = skin
    this.future = skin === 'futuro'
    this.dark = skin === 'sombras'

    // Si no hay WebGL esto lanza y el componente muestra el mapa clásico
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.renderer.domElement.style.display = 'block'
    this.renderer.domElement.style.width = '100%'
    this.renderer.domElement.style.height = '100%'
    this.renderer.domElement.style.touchAction = 'manipulation'
    container.appendChild(this.renderer.domElement)

    // Cielo con degradado y niebla suave
    const sky = document.createElement('canvas')
    sky.width = 4
    sky.height = 256
    this.skyCanvas = sky
    this.skyTexture = new THREE.CanvasTexture(sky)
    this.skyTexture.colorSpace = THREE.SRGBColorSpace
    this.scene.background = this.skyTexture
    if (this.future) this.paintSky('#04051a', '#160f45', '#3b1d6e')
    else if (this.dark) this.paintSky('#0b0e16', '#262b3a', '#5a5064')
    else this.paintSky('#45b9ff', '#9fe0ff', '#eafaff')
    this.scene.fog = this.future ? new THREE.Fog(0x1b1146, 45, 120) : this.dark ? new THREE.Fog(0x2a2f3c, 26, 90) : new THREE.Fog(0xcdefff, 48, 110)

    this.scene.add(
      this.future
        ? new THREE.HemisphereLight(0xb9c6ff, 0x2a1650, 1.6)
        : this.dark
          ? new THREE.HemisphereLight(0x9aa8d0, 0x231c26, 1.25)
          : new THREE.HemisphereLight(0xffffff, 0x7fae6a, 1.5),
    )
    // en las sombras la luz es de luna: fría y más baja
    this.sun = new THREE.DirectionalLight(this.future ? 0xd9e2ff : this.dark ? 0xb4c2ff : 0xffffff, this.future ? 1.8 : this.dark ? 1.35 : 2.1)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(2048, 2048)
    const sc = this.sun.shadow.camera
    sc.left = -22
    sc.right = 22
    sc.top = 22
    sc.bottom = -22
    sc.near = 1
    sc.far = 70
    this.sun.shadow.bias = -0.0006
    this.sun.shadow.normalBias = 0.02
    this.scene.add(this.sun, this.sun.target)

    const waterGeo = new THREE.PlaneGeometry(600, 600)
    waterGeo.rotateX(-Math.PI / 2)
    this.water = new THREE.Mesh(
      waterGeo,
      new THREE.MeshToonMaterial({ color: this.dark ? LOWLAND_DARK : LOWLAND_FOREST, gradientMap: this.kit.gradient }),
    )
    this.water.position.y = WATER_Y
    this.water.receiveShadow = true
    this.scene.add(this.water)
    if (this.future) {
      // En el futuro no hay mar: las plataformas flotan sobre el vacío
      this.water.visible = false
      this.space = buildSpaceBackdrop(this.kit)
      this.scene.add(this.space)
    }

    for (let i = 0; i < 9; i++) {
      const c = this.kit.cloud(this.future ? 0.7 + (i % 3) * 0.3 : 0.8 + (i % 3) * 0.35)
      if (this.future) c.traverse((o) => ((o as THREE.Mesh).isMesh ? ((o as THREE.Mesh).material = this.kit.glow(0x6b4fd8, 0.18)) : null))
      // bancos de niebla en vez de nubes blancas
      if (this.dark) c.traverse((o) => ((o as THREE.Mesh).isMesh ? ((o as THREE.Mesh).material = this.kit.basic(0x4a4f5e, 0.45)) : null))
      c.position.set(-10 + i * 9, 7 + (i % 3) * 1.6, -14 + ((i * 7) % 11))
      this.clouds.push({ obj: c, speed: 0.25 + (i % 4) * 0.08 })
      this.scene.add(c)
    }

    this.scene.add(this.level)

    this.kor = buildKor()
    this.kor.root.scale.setScalar(KOR_SCALE)
    this.scene.add(this.kor.root)
    // Kor vuela con propulsores en todos los mapas
    this.jet = buildJetpack(this.kit)
    this.kor.body.add(this.jet.pack)
    this.jet.flames.push(...attachBootJets(this.kit, [this.kor.leftLeg, this.kor.rightLeg]))
    this.kit.outline(this.kor.root, 0.3)
    const korShadow = new THREE.Mesh(new THREE.CircleGeometry(0.55, 20), this.future ? this.kit.glow(0x38bdf8, 0.35) : this.kit.basic(0x0f172a, 0.18))
    korShadow.rotation.x = -Math.PI / 2
    korShadow.position.y = 0.02
    korShadow.name = 'korShadow'
    this.scene.add(korShadow)

    const el = this.renderer.domElement
    el.addEventListener('pointerdown', this.onPointerDown)
    el.addEventListener('pointerup', this.onPointerUp)
    el.addEventListener('pointermove', this.onPointerMove)
    el.addEventListener('pointerleave', this.onPointerLeave)

    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(container)
    this.intersection = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting
    })
    this.intersection.observe(container)
    this.resize()
    this.loop()
  }

  // ---------------------------------------------------------------- API pública

  setCourse(data: CourseData) {
    this.course = data
  }

  get currentSkin() {
    return this.skin
  }

  get currentMode() {
    return this.mode
  }

  get currentTopic() {
    return this.worldTopic
  }

  get isWalking() {
    return this.walk !== null
  }

  nodeAtKor(): MapNodeInfo | null {
    return this.nodes[this.at]?.info ?? null
  }

  setLabel(id: string, el: HTMLElement | null) {
    if (el) this.labels.set(id, el)
    else this.labels.delete(id)
  }

  setKorLabel(el: HTMLElement | null) {
    this.korLabel = el
  }

  /** Mapa general con Kor parado en el mundo `topicIndex` */
  showOverworld(topicIndex: number) {
    this.mode = 'overworld'
    this.worldTopic = null
    this.buildOverworld()
    this.placeAt(Math.max(0, Math.min(topicIndex, this.nodes.length - 1)))
  }

  /** Interior de un tema; `focus` dice dónde aparece Kor */
  showWorld(topicIndex: number, focus: FocusTarget) {
    this.mode = 'world'
    this.worldTopic = topicIndex
    this.buildWorld(topicIndex)
    let index = 0
    if ('lesson' in focus) index = this.nodes.findIndex((n) => n.info.lessonIndex === focus.lesson)
    else if ('kind' in focus) index = this.nodes.findIndex((n) => n.info.kind === focus.kind)
    this.placeAt(index < 0 ? 0 : index)
  }

  /** Reconstruye la escena actual (p. ej. cuando cambia el progreso) sin mover a Kor */
  refresh() {
    const id = this.nodes[this.at]?.info.id
    if (this.mode === 'overworld') this.buildOverworld()
    else if (this.worldTopic !== null) this.buildWorld(this.worldTopic)
    const index = this.nodes.findIndex((n) => n.info.id === id)
    this.placeAt(index < 0 ? 0 : index)
  }

  /** Flechas: elige el vecino cuyo camino apunta en esa dirección de la pantalla */
  move(direction: Direction) {
    if (!this.nodes.length) return
    const origin = this.walk ? this.walk.to : this.at
    const screen = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[direction]
    const from = this.toScreen(this.nodes[origin].pos)
    let best = -1
    let bestScore = 0.25
    ;[origin - 1, origin + 1].forEach((n) => {
      if (n < 0 || n >= this.nodes.length) return
      const to = this.toScreen(this.nodes[n].pos)
      const dx = to.x - from.x
      const dy = to.y - from.y
      const len = Math.hypot(dx, dy) || 1
      const score = (dx * screen[0] + dy * screen[1]) / len
      if (score > bestScore) {
        bestScore = score
        best = n
      }
    })
    if (best < 0) best = direction === 'right' || direction === 'up' ? origin + 1 : origin - 1
    if (best < 0 || best >= this.nodes.length) return
    this.goTo(best)
  }

  /** Paso al anterior (-1) o al siguiente (+1) */
  step(delta: -1 | 1) {
    const origin = this.walk ? this.walk.dest : this.at
    const target = origin + delta
    if (target < 0 || target >= this.nodes.length) return
    this.goTo(target)
  }

  /** Clic en un punto: camina hasta él; si Kor ya está ahí devuelve true para entrar */
  walkToId(id: string): boolean {
    const index = this.nodes.findIndex((n) => n.info.id === id)
    if (index < 0) return false
    if (!this.walk && index === this.at) return true
    this.goTo(index)
    return false
  }

  /** Qué pasa si el jugador pulsa Enter donde está Kor */
  enterAction(): EnterAction {
    if (this.walk) return { type: 'none' }
    const node = this.nodes[this.at]
    if (!node) return { type: 'none' }
    const { info } = node
    if (info.kind === 'world') {
      if (info.status === 'locked') return { type: 'blocked', message: 'Este mundo sigue cerrado. Termina el mundo anterior para abrirlo.' }
      return { type: 'world', topicIndex: info.topicIndex }
    }
    if (info.kind === 'lesson') {
      if (info.status === 'locked') return { type: 'blocked', message: 'Lección bloqueada: completa la anterior primero.' }
      return { type: 'lesson', lessonIndex: info.lessonIndex! }
    }
    if (info.kind === 'goal') {
      if (info.status === 'locked') return { type: 'blocked', message: 'La meta se abre cuando completas todas las lecciones de este mundo.' }
      return { type: 'exit', topicIndex: info.topicIndex, cleared: true }
    }
    return { type: 'exit', topicIndex: info.topicIndex, cleared: false }
  }

  /** Kor salta y pone cara feliz */
  cheer() {
    this.cheerT = this.reduced ? 0.6 : 1.3
  }

  /** "No": sacude la cabeza */
  refuse() {
    this.shakeT = 0.6
  }

  /**
   * Animación de "construcción" (solo skin futuro): el puente de luz se tiende pieza a pieza
   * y la lección (o el mundo) se arma con un escáner. Devuelve cuánto dura, en ms.
   */
  construct(id: string): number {
    if (!this.future && !this.dark) return 0
    const index = this.nodes.findIndex((n) => n.info.id === id)
    const parts = this.nodeParts.get(id)
    if (index < 0 || !parts) return 0
    this.finishConstruction()
    const tiles = this.segTiles[index - 1] ?? []
    tiles.forEach((t) => (t.visible = false))
    const items = parts.map((obj, i) => {
      const scale = obj.scale.clone()
      obj.scale.setScalar(0.0001)
      obj.userData.building = true
      return { obj, scale, delay: 0.9 + i * 0.07 }
    })
    const node = this.nodes[index]
    const glowColor = this.future ? (this.worldFor(node.info.topicIndex) as FutureWorld).glow : SITE
    const scanner = new THREE.Group()
    scanner.add(lightRing(this.kit, node.info.kind === 'world' ? 3.2 : 1.9, glowColor, 0.06))
    const disc = new THREE.Mesh(this.kit.geo('scanDisc', () => new THREE.CircleGeometry(1, 40)), this.kit.glow(glowColor, 0.18))
    disc.rotation.x = -Math.PI / 2
    disc.scale.setScalar(node.info.kind === 'world' ? 3.2 : 1.9)
    scanner.add(disc)
    scanner.position.copy(node.pos)
    scanner.visible = false
    this.level.add(scanner)
    const duration = this.reduced ? 0.8 : 0.9 + items.length * 0.07 + 1.2
    this.building = { id, t: 0, duration, parts: items, tiles, scanner, height: node.info.kind === 'world' ? 4.5 : 3.2 }
    return Math.round(duration * 1000)
  }

  private finishConstruction() {
    const b = this.building
    if (!b) return
    b.parts.forEach(({ obj, scale }) => {
      obj.scale.copy(scale)
      obj.userData.building = false
    })
    b.tiles.forEach((t) => (t.visible = true))
    if (b.scanner) this.level.remove(b.scanner)
    this.building = null
  }

  private updateConstruction(dt: number) {
    const b = this.building
    if (!b) return
    b.t += dt
    const tilePhase = this.reduced ? 0.01 : 0.9
    b.tiles.forEach((tile, i) => (tile.visible = b.t >= (i / Math.max(1, b.tiles.length)) * tilePhase))
    const backOut = (x: number) => {
      const c1 = 1.70158
      const c3 = c1 + 1
      return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2)
    }
    b.parts.forEach(({ obj, scale, delay }) => {
      const local = THREE.MathUtils.clamp((b.t - (this.reduced ? 0 : delay)) / 0.45, 0, 1)
      const k = local <= 0 ? 0.0001 : backOut(local)
      obj.scale.set(scale.x * k, scale.y * k, scale.z * k)
    })
    if (b.scanner) {
      const p = THREE.MathUtils.clamp((b.t - 0.8) / Math.max(0.2, b.duration - 0.8), 0, 1)
      b.scanner.visible = p > 0 && p < 1
      const node = this.nodes.find((n) => n.info.id === b.id)
      if (node) b.scanner.position.y = node.pos.y + 0.1 + p * b.height
    }
    if (b.t >= b.duration) this.finishConstruction()
  }

  korScreen(): { x: number; y: number } {
    const p = this.kor.root.position.clone().add(new THREE.Vector3(0, 0.8, 0))
    return this.toScreen(p)
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.raf)
    const el = this.renderer.domElement
    el.removeEventListener('pointerdown', this.onPointerDown)
    el.removeEventListener('pointerup', this.onPointerUp)
    el.removeEventListener('pointermove', this.onPointerMove)
    el.removeEventListener('pointerleave', this.onPointerLeave)
    this.resizeObserver.disconnect()
    this.intersection.disconnect()
    this.clearLevel()
    this.kor.dispose()
    this.kit.dispose()
    this.skyTexture.dispose()
    this.water.geometry.dispose()
    ;(this.water.material as THREE.Material).dispose()
    const shadow = this.scene.getObjectByName('korShadow') as THREE.Mesh | undefined
    shadow?.geometry.dispose()
    this.renderer.dispose()
    el.parentNode?.removeChild(el)
  }

  // ---------------------------------------------------------------- Movimiento

  private goTo(target: number) {
    // Solo se avanza en orden: no se puede ir a un punto cerrado ni pasar por encima de uno
    const dirStep = Math.sign(target - this.at) || 1
    let blockedAt = -1
    for (let i = this.at + dirStep; dirStep > 0 ? i <= target : i >= target; i += dirStep) {
      if (this.nodes[i]?.info.status === 'locked') {
        blockedAt = i
        break
      }
    }
    const locked = blockedAt >= 0 ? this.nodes[blockedAt].info : this.nodes[target]?.info
    if (!locked || blockedAt >= 0) {
      this.refuse()
      if (locked)
        this.cb.onBlocked(
          locked.kind === 'world'
            ? 'Ese mundo todavía está cerrado. Supera el mundo anterior para abrirlo.'
            : locked.kind === 'goal'
              ? 'La meta se abre al completar todas las lecciones del mundo.'
              : 'Esa lección está bloqueada. Completa las anteriores primero.',
        )
      return
    }
    if (this.walk) {
      // Cambia de destino en pleno camino (incluso darse la vuelta)
      const w = this.walk
      const forward = w.to > w.from
      const ahead = forward ? target >= w.to : target <= w.to
      if (ahead) w.dest = target
      else {
        const len = this.segLengths[Math.min(w.from, w.to)]
        this.walk = { from: w.to, to: w.from, dist: Math.max(0, len - w.dist), dest: target }
        this.at = w.to
      }
      this.cb.onFocus(this.nodes[target].info, true)
      return
    }
    if (target === this.at) return
    this.walk = { from: this.at, to: this.at + Math.sign(target - this.at), dist: 0, dest: target }
    this.cb.onFocus(this.nodes[target].info, true)
  }

  private placeAt(index: number) {
    this.walk = null
    this.at = index
    const node = this.nodes[index]
    if (!node) return
    this.kor.root.position.copy(node.pos).setY(node.padTop)
    this.yaw = 0
    this.kor.root.rotation.y = 0
    this.camReady = false
    this.cb.onFocus(node.info, false)
  }

  private updateWalk(dt: number) {
    const walk = this.walk
    if (!walk) return
    const segIndex = Math.min(walk.from, walk.to)
    const curve = this.segments[segIndex]
    const len = this.segLengths[segIndex]
    // En recorridos largos Kor trota más rápido
    const remaining = Math.abs(walk.dest - walk.to)
    walk.dist += WALK_SPEED * (remaining >= 1 ? 1.9 : 1) * dt
    if (walk.dist >= len) {
      this.at = walk.to
      if (walk.to === walk.dest) {
        this.walk = null
        const node = this.nodes[this.at]
        this.kor.root.position.copy(node.pos).setY(node.padTop)
        this.hopT = 0.32
        this.cb.onFocus(node.info, false)
        return
      }
      const next = walk.to + Math.sign(walk.dest - walk.to)
      this.walk = { from: walk.to, to: next, dist: walk.dist - len, dest: walk.dest }
      return
    }
    const forward = walk.to > walk.from
    const u = THREE.MathUtils.clamp(walk.dist / len, 0, 1)
    const t = forward ? u : 1 - u
    const p = curve.getPointAt(t)
    // sube suave al pisar las plataformas de los puntos
    const nearEnd = Math.min(u, 1 - u) * len
    const lift = PAD_H * Math.max(0, 1 - nearEnd / 0.9)
    this.kor.root.position.set(p.x, p.y + lift, p.z)
    const tangent = curve.getTangentAt(t)
    if (!forward) tangent.negate()
    this.yaw = Math.atan2(tangent.x, tangent.z)
  }

  // ---------------------------------------------------------------- Construcción de escenas

  private clearLevel() {
    this.level.clear()
    this.levelDisposables.forEach((d) => d.dispose())
    this.levelDisposables = []
    this.nodes = []
    this.segments = []
    this.segLengths = []
    this.picks = []
    this.spinners = []
    this.bouncers = []
    this.pulsers = []
    this.bobbers = []
    this.flags = []
    this.walk = null
    this.customSpin = []
    this.clockers = []
    this.flickers = []
    this.swingers = []
    this.rotors = []
    this.npcs.forEach((n) => n.bubble?.material.map?.dispose())
    this.npcs.forEach((n) => n.bubble?.material.dispose())
    this.npcs = []
    this.npcPicks = []
    this.talkingTo = null
    this.forcedTalk = 0
    this.blinkers = []
    this.hullGlows = []
    this.nodeParts.clear()
    this.segTiles = []
    this.building = null
  }

  /** Recoge las animaciones declaradas en userData (bob, spin, blink, flag) */
  private register(root: THREE.Object3D, rand: () => number = Math.random) {
    root.traverse((o) => {
      if (o.userData.bob) this.bobbers.push({ obj: o, base: o.position.y, phase: rand() * 6 })
      if (typeof o.userData.spin === 'number') this.customSpin.push({ obj: o, speed: o.userData.spin })
      if (typeof o.userData.blink === 'number') this.blinkers.push({ obj: o, phase: o.userData.blink })
      if (o.name === 'flag') this.flags.push(o)
      if (o.userData.clock) this.clockers.push(o)
      if (o.userData.flicker) this.flickers.push(o)
      if (o.userData.swing) this.swingers.push(o)
      if (o.userData.rotor) this.rotors.push(o)
    })
  }

  /** Versión "plano": todo en alambre del color del mundo, para lo que aún no se construye */
  private blueprint(root: THREE.Object3D, color: number) {
    root.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (mesh.isMesh) {
        mesh.material = this.kit.wire(color, 0.45)
        mesh.castShadow = false
      }
    })
  }

  private worldFor(topicIndex: number): SkinWorld {
    return this.future ? futureWorldFor(topicIndex) : this.dark ? darkWorldFor(topicIndex) : biomeFor(topicIndex)
  }

  /** Color de lo que aún no se construye: neón en el futuro, fantasma en las sombras */
  private siteColor(biome: SkinWorld) {
    return this.future ? this.glowOf(biome) : SITE
  }

  /** Cielo con degradado suave de tres colores */
  private paintSky(top: string, mid: string, bottom: string) {
    if (!this.skyCanvas) return
    const ctx = this.skyCanvas.getContext('2d')!
    const grad = ctx.createLinearGradient(0, 0, 0, 256)
    grad.addColorStop(0, top)
    grad.addColorStop(0.55, mid)
    grad.addColorStop(1, bottom)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 4, 256)
    this.skyTexture.needsUpdate = true
  }

  /** Cielo del futuro teñido con el color de cada mundo */
  private tintSky(top: string, mid: string, bottom: string, fog: number) {
    this.paintSky(top, mid, bottom)
    ;(this.scene.fog as THREE.Fog).color.setHex(fog)
  }

  private glowOf(biome: Biome) {
    return (biome as FutureWorld).glow ?? biome.accent
  }

  /** Losas del suelo: damero de dos tonos (las UV de la tapa son metros) */
  private plazaMat(w: DarkWorld) {
    const c = document.createElement('canvas')
    c.width = 2
    c.height = 2
    const ctx = c.getContext('2d')!
    const a = `#${new THREE.Color(w.ground).getHexString()}`
    const b = `#${new THREE.Color(shade(w.ground, 0.88)).getHexString()}`
    ctx.fillStyle = a
    ctx.fillRect(0, 0, 2, 2)
    ctx.fillStyle = b
    ctx.fillRect(0, 0, 1, 1)
    ctx.fillRect(1, 1, 1, 1)
    const tex = this.own(new THREE.CanvasTexture(c))
    tex.colorSpace = THREE.SRGBColorSpace
    tex.magFilter = THREE.NearestFilter
    tex.minFilter = THREE.LinearMipmapLinearFilter
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(1.25, 1.25)
    const m = this.own(new THREE.MeshToonMaterial({ map: tex, gradientMap: this.kit.gradient }))
    m.userData.outlineColor = shade(w.ground, 0.4)
    return m
  }

  private setWater(color: number) {
    ;(this.water.material as THREE.MeshToonMaterial).color.setHex(color)
  }

  private own<T extends { dispose: () => void }>(item: T): T {
    this.levelDisposables.push(item)
    return item
  }

  /** Losa extruida hacia abajo desde `from`; con `bevel` sus bordes quedan redondeados */
  private slab(outline: THREE.Vector2[], from: number, depth: number, mats: THREE.Material | THREE.Material[], bevel = 0, target: THREE.Object3D = this.level) {
    const geo = this.own(
      new THREE.ExtrudeGeometry(new THREE.Shape(outline), {
        depth,
        bevelEnabled: bevel > 0,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 3,
        curveSegments: 4,
      }),
    )
    geo.rotateX(Math.PI / 2)
    // con bisel la tapa sube `bevel`: se compensa para que la cara de arriba quede en `from`
    geo.translate(0, from - bevel, 0)
    const m = new THREE.Mesh(geo, mats)
    m.receiveShadow = true
    target.add(m)
    return m
  }

  private shoreRing(outline: THREE.Vector2[], amount: number, color: number, y: number, opacity = 1) {
    const g = this.own(new THREE.ShapeGeometry(new THREE.Shape(this.inflate(outline, amount)), 4))
    g.rotateX(Math.PI / 2)
    const m = new THREE.Mesh(g, this.kit.basic(color, opacity, true))
    m.position.y = y
    this.level.add(m)
  }

  /** Tierra con forma orgánica: copete de pasto redondeado, acantilado en franjas y orilla clara */
  private land(outline: THREE.Vector2[], top: number, biome: SkinWorld, foam = true, hulls: { x: number; z: number; r: number }[] = []) {
    if (this.future) return this.floatingLand(outline, top, biome as FutureWorld, hulls)
    if (this.dark) return this.darkLand(outline, top, biome as DarkWorld, foam)
    // acantilado
    const body = this.slab(this.inflate(outline, -0.06), top - 0.2, top - WATER_Y + 2.2, this.kit.mat(biome.side))
    // franjas de tierra (más oscura abajo), como los riscos de los mapas de 16 bits
    this.slab(this.inflate(outline, 0.0), top - 0.78, 0.2, this.kit.mat(shade(biome.side, 0.8)))
    this.slab(this.inflate(outline, 0.02), top - 1.36, 0.6, this.kit.mat(shade(biome.side, 0.66)))
    // copete de pasto redondo que sobresale
    this.slab(outline, top, 0.38, [this.kit.mat(biome.ground), this.kit.mat(biome.groundDark)], 0.16)
    if (foam) {
      // pie del risco: pasto más oscuro y un borde de tierra
      this.shoreRing(outline, 1.0, shade(LOWLAND_FOREST, 0.86), WATER_Y + 0.01)
      this.shoreRing(outline, 0.32, 0xb98a55, WATER_Y + 0.02)
    }
    return body
  }

  /** Tierra del reino caído: losas viejas con musgo, risco de roca oscura y bruma en la orilla */
  private darkLand(outline: THREE.Vector2[], top: number, w: DarkWorld, foam: boolean) {
    const cliff = this.slab(this.inflate(outline, -0.04), top - 0.18, top - WATER_Y + 2.2, this.kit.mat(w.wall))
    // vetas de roca
    this.slab(this.inflate(outline, 0.03), top - 0.7, 0.18, this.kit.mat(shade(w.wall, 0.75)))
    this.slab(this.inflate(outline, 0.05), WATER_Y + 0.35, 0.3, this.kit.mat(shade(w.wall, 0.6)))
    // borde de musgo y el suelo de losas encima
    this.slab(this.inflate(outline, 0.1), top - 0.08, 0.14, this.kit.mat(shade(w.groundDark, 0.9)), 0.05)
    this.slab(outline, top, 0.24, [this.plazaMat(w), this.kit.mat(w.groundDark)], 0.08)
    if (foam) {
      this.shoreRing(outline, 1.0, shade(LOWLAND_DARK, 0.75), WATER_Y + 0.01)
      this.shoreRing(outline, 0.3, shade(w.wall, 0.7), WATER_Y + 0.02)
    }
    return cliff
  }

  /** Plataforma flotante: cubierta metálica, borde de neón y casco con propulsor por debajo */
  private floatingLand(outline: THREE.Vector2[], top: number, w: FutureWorld, hulls: { x: number; z: number; r: number }[], target: THREE.Object3D = this.level) {
    const group = new THREE.Group()
    const shape = new THREE.Shape(outline)
    const geo = this.own(new THREE.ExtrudeGeometry(shape, { depth: 0.45, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.12, bevelSegments: 3, curveSegments: 4 }))
    geo.rotateX(Math.PI / 2)
    geo.translate(0, top - 0.1, 0)
    const deck = new THREE.Mesh(geo, [this.kit.mat(w.ground), this.kit.mat(w.side)])
    deck.receiveShadow = true
    group.add(deck)
    // Placa interior de otro tono con su filete de luz: la cubierta se lee como pieza diseñada
    const inner = this.inflate(outline, -0.55)
    const inlayGeo = this.own(new THREE.ShapeGeometry(new THREE.Shape(inner), 4))
    inlayGeo.rotateX(Math.PI / 2)
    const inlay = new THREE.Mesh(inlayGeo, this.kit.mat(w.groundDark, { doubleSided: true }))
    inlay.position.y = top + 0.012
    inlay.receiveShadow = true
    const seam = this.own(new THREE.BufferGeometry().setFromPoints([...inner, inner[0]].map((q) => new THREE.Vector3(q.x, top + 0.02, q.y))))
    group.add(inlay, new THREE.Line(seam, this.kit.line(w.glow, 0.7)))
    const lipGeo = this.own(new THREE.ExtrudeGeometry(new THREE.Shape(this.inflate(outline, 0.16)), { depth: 0.1, bevelEnabled: false, curveSegments: 4 }))
    lipGeo.rotateX(Math.PI / 2)
    lipGeo.translate(0, top - 0.32, 0)
    group.add(new THREE.Mesh(lipGeo, this.kit.basic(w.glow)))
    hulls.forEach((h) => {
      // casco redondo tipo platillo, con su bulbo de motor abajo
      const hull = new THREE.Mesh(this.kit.geo(`hull${h.r.toFixed(2)}`, () => {
        const R = h.r * 0.8
        const profile = [
          [0.02, -2.75],
          [0.22, -2.6],
          [0.32, -2.2],
          [0.5, -1.55],
          [0.72, -0.85],
          [0.9, -0.32],
          [1, 0],
        ].map(([x, y]) => new THREE.Vector2(x * R, y))
        return new THREE.LatheGeometry(profile, 40)
      }), this.kit.mat(w.side))
      hull.position.set(h.x, top - 0.55, h.z)
      const band = lightRing(this.kit, h.r * 0.48, w.glow, 0.05)
      band.position.set(h.x, top - 1.45, h.z)
      const beam = new THREE.Mesh(this.kit.geo(`beam${h.r.toFixed(2)}`, () => {
        const g = new THREE.ConeGeometry(h.r * 0.3, 3.2, 16, 1, true)
        g.translate(0, -1.6, 0)
        return g
      }), this.kit.glow(w.glow, 0.22))
      beam.position.set(h.x, top - 0.55 - 2.8, h.z)
      const core = halo(this.kit, h.r * 0.22, 0xffffff, 0.8)
      core.rotation.x = Math.PI / 2
      core.position.set(h.x, top - 0.55 - 2.75, h.z)
      group.add(hull, band, beam, core)
      this.hullGlows.push(beam)
    })
    target.add(group)
    return group
  }

  private inflate(outline: THREE.Vector2[], amount: number) {
    const clockwise = THREE.ShapeUtils.isClockWise(outline)
    return outline.map((p, i) => {
      const prev = outline[(i - 1 + outline.length) % outline.length]
      const next = outline[(i + 1) % outline.length]
      const dx = next.x - prev.x
      const dy = next.y - prev.y
      const normal = (clockwise ? new THREE.Vector2(-dy, dx) : new THREE.Vector2(dy, -dx)).normalize()
      return p.clone().add(normal.multiplyScalar(amount))
    })
  }

  private blob(cx: number, cz: number, r: number, rand: () => number, count = 30, jitter = 1) {
    const phase = rand() * Math.PI * 2
    const pts: THREE.Vector2[] = []
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2
      // formas suaves y redondeadas (nada de bordes "temblorosos")
      const rr = r * (1 + 0.06 * Math.sin(a * 2 + phase) + 0.035 * Math.sin(a * 3 + phase * 2) + (rand() - 0.5) * 0.02 * jitter)
      // Shape usa (x, y) y luego y pasa a ser z del mundo
      pts.push(new THREE.Vector2(cx + Math.cos(a) * rr, cz + Math.sin(a) * rr))
    }
    return pts
  }

  /** Contorno tipo "cinta" alrededor de un camino: una sola masa de tierra continua */
  private ribbon(path: THREE.Vector3[], width: (i: number) => number) {
    const left: THREE.Vector2[] = []
    const right: THREE.Vector2[] = []
    path.forEach((p, i) => {
      const a = path[Math.max(0, i - 1)]
      const b = path[Math.min(path.length - 1, i + 1)]
      const t = new THREE.Vector2(b.x - a.x, b.z - a.z).normalize()
      const n = new THREE.Vector2(-t.y, t.x)
      const w = width(i)
      left.push(new THREE.Vector2(p.x + n.x * w, p.z + n.y * w))
      right.push(new THREE.Vector2(p.x - n.x * w, p.z - n.y * w))
    })
    const last = path.length - 1
    const endCap = this.cap(path[last], left[last], path[last - 1])
    const startCap = this.cap(path[0], right[0], path[1])
    return [...left, ...endCap, ...right.reverse(), ...startCap]
  }

  /** Media circunferencia que cierra la cinta, girando por el lado opuesto al vecino */
  private cap(center: THREE.Vector3, from: THREE.Vector2, neighbor: THREE.Vector3) {
    const c = new THREE.Vector2(center.x, center.z)
    const away = c.clone().sub(new THREE.Vector2(neighbor.x, neighbor.z)).normalize()
    const r = from.distanceTo(c)
    const a0 = Math.atan2(from.y - c.y, from.x - c.x)
    let delta = Math.atan2(away.y, away.x) - a0
    while (delta > Math.PI) delta -= Math.PI * 2
    while (delta < -Math.PI) delta += Math.PI * 2
    const sweep = delta >= 0 ? Math.PI : -Math.PI
    const out: THREE.Vector2[] = []
    for (let k = 1; k < 14; k++) {
      const a = a0 + (sweep * k) / 14
      out.push(new THREE.Vector2(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r))
    }
    return out
  }

  private addPad(node: LevelNode, biome: SkinWorld, big: boolean) {
    if (this.future) return this.addFuturePad(node, biome as FutureWorld, big)
    const { info } = node
    const group = new THREE.Group()
    group.position.copy(node.pos)
    const r = big ? 1.15 : 0.85
    const padColor = this.dark
      ? info.status === 'locked'
        ? 0x55505e
        : info.status === 'completed'
          ? 0xc9a24a
          : info.kind === 'start'
            ? 0x6f8fb8
            : 0x9a93a6
      : info.status === 'locked'
        ? 0xa3abb6
        : info.status === 'completed'
          ? 0xffd23f
          : info.kind === 'start'
            ? 0x7dd3fc
            : 0xffffff
    const base = this.kit.mesh(this.kit.geo(`padBase${r}`, () => new THREE.CylinderGeometry(r + 0.12, r + 0.18, PAD_H * 0.6, 40)), this.dark ? 0x3e3a48 : 0x8a5a36)
    base.position.y = PAD_H * 0.3
    const top = this.kit.mesh(this.kit.geo(`padTop${r}`, () => new THREE.CylinderGeometry(r, r, PAD_H, 40)), padColor)
    top.position.y = PAD_H / 2 + 0.04
    group.add(base, top)

    if (info.status === 'current' || (info.kind === 'world' && info.status === 'available')) {
      const ring = new THREE.Mesh(this.kit.geo(`ring${r}`, () => new THREE.TorusGeometry(r + 0.25, 0.07, 8, 40)), this.kit.mat(biome.accent, { emissive: 0x222222 }))
      ring.rotation.x = Math.PI / 2
      ring.position.y = PAD_H + 0.06
      group.add(ring)
      this.pulsers.push(ring)
    }
    if (info.status === 'current') {
      const arrow = this.kit.mesh(this.kit.geo('arrow', () => new THREE.ConeGeometry(0.32, 0.6, 20)), 0xffd23f)
      arrow.rotation.x = Math.PI
      const base = (big ? 4.2 : 2.05) + PAD_H
      arrow.position.y = base
      group.add(arrow)
      this.bouncers.push({ obj: arrow, base })
      this.spinners.push(arrow)
    }
    if (info.status === 'completed' && info.kind !== 'start') {
      const star = this.kit.star()
      star.position.y = big ? 3.6 : 2.25
      star.scale.setScalar(big ? 1 : 0.75)
      group.add(star)
      this.spinners.push(star)
      this.bobbers.push({ obj: star, base: star.position.y, phase: node.pos.x })
    }
    if (info.status === 'locked') {
      const lock = this.kit.lock()
      lock.position.y = PAD_H + 0.05
      lock.scale.setScalar(big ? 1 : 0.8)
      group.add(lock)
    }
    if (info.kind === 'start') {
      // Portal de regreso al mapa general
      const portal = new THREE.Mesh(this.kit.geo('portal', () => new THREE.TorusGeometry(0.75, 0.14, 10, 32)), this.kit.mat(0x38bdf8, { emissive: 0x0b3d5c }))
      portal.position.y = 1.1
      const inner = new THREE.Mesh(this.kit.geo('portalIn', () => new THREE.CircleGeometry(0.66, 28)), this.kit.basic(0xbff0ff, 0.65))
      inner.position.y = 1.1
      group.add(portal, inner)
      this.pulsers.push(inner)
    }
    if (info.kind === 'goal') {
      const pole = this.kit.flagPole(info.status === 'locked' ? 0x9aa3ad : biome.accent, 3.2)
      pole.position.set(0, PAD_H, -0.4)
      group.add(pole)
      const flag = pole.getObjectByName('flag')
      if (flag) this.flags.push(flag)
      if (info.status !== 'locked') {
        const star = this.kit.star()
        star.position.set(0, 4, -0.4)
        group.add(star)
        this.spinners.push(star)
      }
    }
    this.level.add(group)
    node.pad = top
    if (this.dark) {
      // hoguera junto al punto: encendida si ya pasaste por aquí o si te toca, ceniza si está cerrado
      if (info.kind === 'lesson' || info.kind === 'world') {
        const lit = info.status !== 'locked'
        const fire = bonfire(this.kit, lit, (biome as DarkWorld).flame)
        fire.position.set(r + 0.55, PAD_H * 0.3, -0.35)
        fire.scale.setScalar(big ? 1.6 : 1.2)
        group.add(fire)
        this.register(fire)
      }
      this.nodeParts.set(info.id, [...group.children])
    }

    // Zona de clic generosa (invisible)
    const pick = new THREE.Mesh(this.kit.geo(`pick${r}`, () => new THREE.CylinderGeometry(r + 0.6, r + 0.6, 2.4, 12)), this.kit.basic(0xffffff, 0))
    pick.position.copy(node.pos).add(new THREE.Vector3(0, 1.1, 0))
    pick.userData.nodeId = info.id
    this.level.add(pick)
    this.picks.push(pick)
  }

  private addFuturePad(node: LevelNode, w: FutureWorld, big: boolean) {
    const { info } = node
    const group = new THREE.Group()
    group.position.copy(node.pos)
    const r = big ? 1.15 : 0.85
    const locked = info.status === 'locked'
    const base = this.kit.mesh(this.kit.geo(`roundBase${r}`, () => new THREE.CylinderGeometry(r + 0.15, r + 0.28, PAD_H * 0.7, 40)), 0x26305a)
    base.position.y = PAD_H * 0.35
    const topColor = info.status === 'completed' ? 0xffd23f : info.kind === 'start' ? 0x38bdf8 : 0x3a4677
    const top = new THREE.Mesh(this.kit.geo(`roundTop${r}`, () => new THREE.CylinderGeometry(r, r, PAD_H, 40)), locked ? this.kit.wire(w.glow, 0.5) : this.kit.mat(topColor, { emissive: info.status === 'completed' ? 0x5a3d00 : 0x000000 }))
    top.position.y = PAD_H / 2 + 0.04
    top.receiveShadow = true
    group.add(base, top)
    const ring = lightRing(this.kit, r + 0.08, locked ? 0x5b6488 : w.glow, 0.05)
    ring.position.y = PAD_H + 0.06
    group.add(ring)
    if (info.status === 'current' || (info.kind === 'world' && info.status === 'available')) {
      this.pulsers.push(ring)
      const beam = new THREE.Mesh(this.kit.geo(`padBeam${r}`, () => new THREE.CylinderGeometry(r * 0.75, r * 0.95, 5, 20, 1, true)), this.kit.glow(w.glow, 0.14))
      beam.position.y = 2.6
      group.add(beam)
    }
    if (info.status === 'current') {
      const arrow = new THREE.Mesh(this.kit.geo('arrow', () => new THREE.ConeGeometry(0.32, 0.6, 20)), this.kit.mat(0xffd23f, { emissive: 0x6a4a00 }))
      arrow.rotation.x = Math.PI
      const baseY = (big ? 4.2 : 2.3) + PAD_H
      arrow.position.y = baseY
      group.add(arrow)
      this.bouncers.push({ obj: arrow, base: baseY })
      this.spinners.push(arrow)
    }
    if (info.status === 'completed' && info.kind !== 'start') {
      const star = this.kit.star()
      star.position.y = big ? 3.6 : 2.45
      star.scale.setScalar(big ? 1 : 0.7)
      group.add(star)
      this.spinners.push(star)
      this.bobbers.push({ obj: star, base: star.position.y, phase: node.pos.x })
    }
    if (locked) {
      const lock = this.kit.lock()
      this.blueprint(lock, w.glow)
      lock.position.y = PAD_H + 0.1
      lock.scale.setScalar(big ? 1.1 : 0.85)
      lock.userData.spin = 0.6
      group.add(lock)
      this.customSpin.push({ obj: lock, speed: 0.6 })
    }
    if (info.kind === 'start') {
      const portal = lightRing(this.kit, 0.75, 0x38bdf8, 0.09)
      portal.rotation.x = 0
      portal.position.y = 1.15
      const inner = new THREE.Mesh(this.kit.geo('portalIn', () => new THREE.CircleGeometry(0.66, 28)), this.kit.glow(0x7dd3fc, 0.45))
      inner.position.y = 1.15
      group.add(portal, inner)
      this.pulsers.push(inner)
    }
    if (info.kind === 'goal') {
      // Puerta de salto al siguiente mundo
      const gate = new THREE.Group()
      const arch = new THREE.Mesh(this.kit.geo('gateArch', () => new THREE.TorusGeometry(1.15, 0.12, 10, 40, Math.PI)), locked ? this.kit.wire(w.glow, 0.5) : this.kit.basic(w.accent))
      arch.position.y = 1.2
      const field = new THREE.Mesh(this.kit.geo('gateField', () => new THREE.CircleGeometry(1.05, 32, 0, Math.PI)), this.kit.glow(locked ? 0x5b6488 : w.glow, locked ? 0.08 : 0.35))
      field.position.y = 1.2
      ;[-1, 1].forEach((sd) => {
        const pillar = this.kit.mesh(this.kit.geo('gatePillar', () => new THREE.CylinderGeometry(0.15, 0.18, 1.25, 20)), 0x2a3150)
        pillar.position.set(1.15 * sd, 0.62, 0)
        gate.add(pillar)
      })
      gate.add(arch, field)
      gate.position.z = -0.3
      group.add(gate)
      if (!locked) {
        this.pulsers.push(field)
        const star = this.kit.star()
        star.position.set(0, 3.2, -0.3)
        group.add(star)
        this.spinners.push(star)
      }
    }
    this.level.add(group)
    node.pad = top
    this.nodeParts.set(info.id, [...group.children])

    const pick = new THREE.Mesh(this.kit.geo(`pick${r}`, () => new THREE.CylinderGeometry(r + 0.6, r + 0.6, 2.4, 12)), this.kit.basic(0xffffff, 0))
    pick.position.copy(node.pos).add(new THREE.Vector3(0, 1.1, 0))
    pick.userData.nodeId = info.id
    this.level.add(pick)
    this.picks.push(pick)
  }

  /**
   * Decoración con intención: pocas piezas, agrupadas como bosquecitos (cada una pegada a otra,
   * nunca encimada), dentro de la tierra y lejos de caminos, puntos y monumentos.
   */
  private decorateArea(
    placer: Placer,
    rand: () => number,
    biome: SkinWorld,
    y: number,
    budget: number,
    inside: (x: number, z: number, r: number) => boolean,
    candidate: () => [number, number],
  ) {
    const placed: { x: number; z: number; r: number }[] = []
    for (let tries = 0; placed.length < budget && tries < budget * 40; tries++) {
      const obj = biome.scatter(this.kit, rand)
      const r = footprintOf(obj).r + 0.08
      let x: number
      let z: number
      if (placed.length && rand() < 0.55) {
        const anchor = placed[Math.floor(rand() * placed.length)]
        const a = rand() * Math.PI * 2
        const d = anchor.r + r + 0.04 + rand() * 0.3
        x = anchor.x + Math.cos(a) * d
        z = anchor.z + Math.sin(a) * d
      } else [x, z] = candidate()
      if (!inside(x, z, r) || !placer.fits(x, z, r)) continue
      placer.add(x, z, r)
      placed.push({ x, z, r })
      this.placeScatter(obj, x, y, z, rand)
    }
  }

  /** Cinta de camino (tierra apisonada) con puntitos encima, como en los mapas clásicos */
  private roadStrip(points: THREE.Vector3[], biome: SkinWorld) {
    if (points.length < 2) return
    const build = (width: number, color: number, lift: number) => {
      const pos: number[] = []
      points.forEach((p, i) => {
        const a = points[Math.max(0, i - 1)]
        const b = points[Math.min(points.length - 1, i + 1)]
        const t = new THREE.Vector2(b.x - a.x, b.z - a.z).normalize()
        pos.push(p.x - t.y * width, p.y + lift, p.z + t.x * width, p.x + t.y * width, p.y + lift, p.z - t.x * width)
      })
      const idx: number[] = []
      for (let i = 0; i < points.length - 1; i++) {
        const k = i * 2
        idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3)
      }
      const g = this.own(new THREE.BufferGeometry())
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      g.setIndex(idx)
      g.computeVertexNormals()
      const m = new THREE.Mesh(g, this.kit.mat(color, { doubleSided: true }))
      m.receiveShadow = true
      this.level.add(m)
    }
    if (this.dark) {
      // borde de piedra y empedrado viejo
      build(0.66, shade(biome.groundDark, 0.75), 0.012)
      build(0.5, biome.path, 0.022)
      return
    }
    build(0.62, shade(biome.groundDark, 0.92), 0.012)
    build(0.48, biome.path, 0.022)
  }

  /** Marcas sobre el camino: puntitos blancos en el bosque, brasas tenues en las sombras */
  private roadMark(p: THREE.Vector3, tan: THREE.Vector3) {
    if (this.dark) {
      const ember = new THREE.Mesh(this.kit.geo('ember', () => new THREE.SphereGeometry(0.06, 10, 8)), this.kit.basic(0xff8a2a))
      ember.position.set(p.x + tan.z * 0.05, p.y + 0.04, p.z - tan.x * 0.05)
      ember.scale.y = 0.5
      this.level.add(ember)
      return
    }
    const dot = new THREE.Mesh(this.kit.geo('dot', () => new THREE.CylinderGeometry(0.17, 0.17, 0.06, 16)), this.kit.mat(0xffffff))
    dot.position.set(p.x, p.y + 0.04, p.z)
    dot.scale.set(0.75, 0.5, 0.75)
    this.level.add(dot)
  }

  private placeScatter(obj: THREE.Object3D, x: number, y: number, z: number, rand: () => number) {
    obj.position.set(x, y, z)
    // los recortes planos miran hacia la cámara
    obj.rotation.y = obj.userData.faceCamera ? (rand() - 0.5) * 0.7 : rand() * Math.PI * 2
    this.register(obj, rand)
    this.level.add(obj)
  }

  private buildOverworld() {
    this.clearLevel()
    const topics = this.course.topics
    const rand = seeded(7)
    const islands: { cx: number; cz: number; r: number; top: number }[] = []
    const placer = new Placer()
    if (this.future) this.tintSky('#04051a', '#160f45', '#3b1d6e', 0x1b1146)
    if (this.dark) {
      this.tintSky('#0b0e16', '#262b3a', '#5a5064', 0x2a2f3c)
      this.setWater(LOWLAND_DARK)
    }

    topics.forEach((topic, i) => {
      const biome = this.worldFor(i)
      const cx = i * 12.5
      const cz = Math.sin(i * 1.3) * 5
      const r = i === topics.length - 1 ? 5 : 4.4
      const top = biome.height
      islands.push({ cx, cz, r, top })
      this.land(this.blob(cx, cz, r, rand, 36, 0.6), top, biome, true, [{ x: cx, z: cz, r }])

      const pos = new THREE.Vector3(cx, top, cz + 1.3)
      const node: LevelNode = {
        info: { id: `world-${i}`, kind: 'world', status: topic.status, topicIndex: i, lessonIndex: null },
        pos,
        padTop: top + PAD_H + 0.04,
        anchor: pos.clone().add(new THREE.Vector3(0, 2.2, 0)),
        pad: new THREE.Object3D(),
      }
      this.nodes.push(node)
      this.addPad(node, biome, true)

      const landmark = biome.landmark(this.kit)
      landmark.position.set(cx, top, cz - 1.9)
      const lmFoot = footprintOf(landmark)
      placer.add(cx, cz - 1.9, lmFoot.r + 0.2)
      placer.add(pos.x, pos.z, 1.9)
      // zona libre entre el punto y la cámara (para que nada tape a Kor ni su etiqueta)
      placer.add(pos.x, pos.z + 2, 1.5)
      if (this.future && topic.status === 'locked') this.blueprint(landmark, this.glowOf(biome))
      else this.register(landmark, rand)
      this.level.add(landmark)
      if (this.future || this.dark) this.nodeParts.set(node.info.id, [...(this.nodeParts.get(node.info.id) ?? []), ...landmark.children])

      // Clic en la isla también lleva al mundo
      const islandPick = new THREE.Mesh(this.kit.geo(`islandPick${r}`, () => new THREE.CylinderGeometry(r, r, 1, 16)), this.kit.basic(0xffffff, 0))
      islandPick.position.set(cx, top + 0.5, cz)
      islandPick.userData.nodeId = node.info.id
      this.level.add(islandPick)
      this.picks.push(islandPick)
    })

    // Caminos y puentes entre islas
    const allSamples: THREE.Vector3[] = []
    for (let i = 0; i < this.nodes.length - 1; i++) {
      const A = this.nodes[i].pos
      const B = this.nodes[i + 1].pos
      const mid = A.clone().add(B).multiplyScalar(0.5)
      const dir = B.clone().sub(A)
      const perp = new THREE.Vector3(-dir.z, 0, dir.x).normalize().multiplyScalar(i % 2 ? 1.4 : -1.4)
      const ctrl = mid.clone().add(perp)
      const bez = new THREE.QuadraticBezierCurve3(A, ctrl, B)
      const pts: THREE.Vector3[] = []
      const N = 36
      for (let k = 0; k <= N; k++) {
        const t = k / N
        const p = bez.getPoint(t)
        const on = islands.find((isl) => Math.hypot(p.x - isl.cx, p.z - isl.cz) < isl.r * 0.88)
        if (on) p.y = on.top + 0.02
        else p.y = THREE.MathUtils.lerp(A.y, B.y, smooth(t)) + Math.sin(Math.PI * t) * 0.35 + 0.05
        pts.push(p)
      }
      const curve = new THREE.CatmullRomCurve3(pts)
      this.segments.push(curve)
      this.segLengths.push(curve.getLength())
      allSamples.push(...pts)
      this.decoratePath(curve, islands, this.worldFor(i), i)
    }
    allSamples.forEach((p) => placer.add(p.x, p.z, 0.85))

    // Decoración en cada isla: pocas piezas, agrupadas a propósito y sin encimarse
    islands.forEach((isl, i) => {
      const biome = this.worldFor(i)
      const local = seeded(100 + i * 31)
      this.decorateArea(placer, local, biome, isl.top, 7, (x, z, r) => Math.hypot(x - isl.cx, z - isl.cz) + r < isl.r - 0.35, () => {
        const a = Math.PI + local() * Math.PI // mitad de atrás primero
        const d = 1.4 + local() * (isl.r - 1.6)
        return [isl.cx + Math.cos(a) * d, isl.cz + Math.sin(a) * d * (local() > 0.65 ? -1 : 1)]
      })
    })

    // Islotes de fondo para dar profundidad
    const islets: { x: number; z: number; r: number }[] = []
    for (let i = 0; i < topics.length; i++) {
      const biome = this.worldFor(i)
      const x = i * 12.5 + 5
      const z = -16 - (i % 2) * 5
      const rr = 2.2 + (i % 3) * 0.6
      islets.push({ x, z, r: rr })
      if (this.future) {
        // Islotes flotantes que suben y bajan
        const floater = new THREE.Group()
        const y = biome.height * 0.4 + 1.5 + (i % 3)
        this.floatingLand(this.blob(0, 0, rr, rand, 18), 0, biome as FutureWorld, [{ x: 0, z: 0, r: rr }], floater)
        const deco = biome.scatter(this.kit, rand)
        floater.add(deco)
        this.register(deco, rand)
        floater.position.set(x, y, z)
        floater.userData.bob = true
        this.bobbers.push({ obj: floater, base: y, phase: i * 1.7 })
        this.level.add(floater)
        continue
      }
      this.land(this.blob(x, z, rr, rand, 24), biome.height * 0.4, biome)
      this.decorateArea(new Placer(), rand, biome, biome.height * 0.4, 3, (px, pz, r) => Math.hypot(px - x, pz - z) + r < rr - 0.3, () => [x + (rand() - 0.5) * rr, z + (rand() - 0.5) * rr])
    }

    // Abajo, alrededor de las mesetas: aldeas, campos y caminos (en el futuro, el vacío del espacio)
    if (!this.future) {
      const avoid = [
        ...islands.map((isl) => ({ x: isl.cx, z: isl.cz, r: isl.r + 1.1 })),
        ...islets.map((it) => ({ x: it.x, z: it.z, r: it.r + 0.9 })),
        ...allSamples.filter((_, k) => k % 2 === 0).map((q) => ({ x: q.x, z: q.z, r: 1.1 })),
      ]
      this.buildLowlands(rand, avoid, -18, (topics.length - 1) * 12.5 + 18, 0)
    }

    this.spawnOverworldNpcs(islands, placer, rand)
    this.kit.outline(this.level)
    this.bounds = { minX: -20, maxX: (topics.length - 1) * 12.5 + 20 }
    this.cb.onNodes('overworld', null, this.nodes.map((n) => n.info))
  }

  private decoratePath(curve: THREE.CatmullRomCurve3, islands: { cx: number; cz: number; r: number }[], biome: SkinWorld, segIndex: number) {
    if (this.future) return this.lightPath(curve, islands, biome as FutureWorld, segIndex)
    const len = curve.getLength()
    const plankGeo = this.kit.geo('plank', () => rbox(1.35, 0.12, 0.3, 0.35))
    const stoneGeo = this.kit.geo('bridgeStone', () => rbox(1.5, 0.18, 0.36, 0.25))
    const parapetGeo = this.kit.geo('parapet', () => rbox(0.16, 0.3, 0.7, 0.35))
    const postGeo = this.kit.geo('post', () => new THREE.CylinderGeometry(0.06, 0.07, 0.7, 12))
    let plankCount = 0
    let run: THREE.Vector3[] = []
    const flush = () => {
      this.roadStrip(run, biome)
      run = []
    }
    for (let d = 0; d <= len; d += 0.36) {
      const t = Math.min(1, d / len)
      const p = curve.getPointAt(t)
      const tan = curve.getTangentAt(t)
      const onIsland = islands.some((isl) => Math.hypot(p.x - isl.cx, p.z - isl.cz) < isl.r * 0.9)
      if (onIsland) {
        run.push(p)
        if (d > 0.9 && d < len - 0.9 && Math.round(d / 0.36) % 3 === 0) this.roadMark(p, tan)
        continue
      }
      if (run.length) flush()
      if (d < 0.9 || d > len - 0.9) continue
      if (this.dark) {
        // puente de piedra antiguo con pretiles
        const stone = this.kit.mesh(stoneGeo, plankCount % 2 ? 0x6f6a78 : 0x625d6c)
        stone.position.set(p.x, p.y - 0.08, p.z)
        stone.lookAt(p.clone().add(tan))
        this.level.add(stone)
        if (plankCount % 2 === 0) {
          const side = new THREE.Vector3().crossVectors(tan, UP).normalize().multiplyScalar(0.72)
          ;[1, -1].forEach((sd) => {
            const wall = this.kit.mesh(parapetGeo, 0x55505e)
            wall.position.copy(p).add(side.clone().multiplyScalar(sd)).add(new THREE.Vector3(0, 0.12, 0))
            wall.lookAt(wall.position.clone().add(tan))
            this.level.add(wall)
          })
        }
        plankCount++
        continue
      }
      const plank = this.kit.mesh(plankGeo, plankCount % 3 === 0 ? 0xa86f3d : 0xc48a52)
      plank.position.set(p.x, p.y - 0.06, p.z)
      plank.lookAt(p.clone().add(tan))
      this.level.add(plank)
      if (plankCount % 6 === 0) {
        const side = new THREE.Vector3().crossVectors(tan, UP).normalize().multiplyScalar(0.72)
        ;[1, -1].forEach((s) => {
          const post = this.kit.mesh(postGeo, 0x8d5a34)
          post.position.copy(p).add(side.clone().multiplyScalar(s)).add(new THREE.Vector3(0, 0.25, 0))
          this.level.add(post)
        })
      }
      plankCount++
    }
    if (run.length) flush()
  }

  /** Camino de luz: losetas hexagonales sobre las plataformas y puentes de luz sólida en el vacío */
  private lightPath(curve: THREE.CatmullRomCurve3, islands: { cx: number; cz: number; r: number }[], w: FutureWorld, segIndex: number) {
    const len = curve.getLength()
    const target = this.nodes[segIndex + 1]
    const built = target ? target.info.status !== 'locked' : true
    const tiles: THREE.Object3D[] = []
    const hexGeo = this.kit.geo('roundTile', () => new THREE.CylinderGeometry(0.2, 0.2, 0.05, 24))
    const panelGeo = this.kit.geo('lightPanel', () => rbox(1.1, 0.07, 0.3, 0.45))
    const railGeo = this.kit.geo('lightRail', () => new THREE.SphereGeometry(0.07, 12, 8))
    let step = 0
    for (let d = 0.9; d < len - 0.9; d += 0.36, step++) {
      const t = d / len
      const p = curve.getPointAt(t)
      const tan = curve.getTangentAt(t)
      const onIsland = islands.length === 0 || islands.some((isl) => Math.hypot(p.x - isl.cx, p.z - isl.cz) < isl.r * 0.9)
      if (onIsland) {
        if (step % 2) continue
        const tile = new THREE.Mesh(hexGeo, built ? this.kit.basic(w.path) : this.kit.glow(w.path, 0.15))
        tile.position.set(p.x, p.y + 0.04, p.z)
        this.level.add(tile)
        tiles.push(tile)
        continue
      }
      const piece = new THREE.Group()
      piece.position.set(p.x, p.y - 0.05, p.z)
      piece.lookAt(p.clone().add(tan))
      const panel = new THREE.Mesh(panelGeo, this.kit.glow(w.path, built ? 0.45 : 0.1))
      piece.add(panel)
      ;[-1, 1].forEach((sd) => {
        const rail = new THREE.Mesh(railGeo, built ? this.kit.basic(w.glow) : this.kit.glow(w.glow, 0.15))
        rail.position.set(0.62 * sd, 0.35, 0)
        piece.add(rail)
      })
      this.level.add(piece)
      tiles.push(piece)
    }
    this.segTiles[segIndex] = tiles
  }

  private buildWorld(topicIndex: number) {
    this.clearLevel()
    const biome = this.worldFor(topicIndex)
    const rand = seeded(500 + topicIndex * 97)
    const lessons = this.course.lessons
      .map((lesson, index) => ({ lesson, index }))
      .filter((item) => item.lesson.topicIndex === topicIndex)
    const topic = this.course.topics[topicIndex]
    const topicDone = topic?.status === 'completed'
    const placer = new Placer()
    if (this.future) {
      const fw = biome as FutureWorld
      const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`
      this.tintSky('#04051a', hex(shade(fw.side, 1.6)), hex(shade(fw.glow, 0.35)), shade(fw.side, 1.3))
    }
    if (this.dark) {
      const cw = biome as DarkWorld
      this.tintSky(cw.sky[0], cw.sky[1], cw.sky[2], cw.sky[3])
      this.setWater(LOWLAND_DARK)
    }

    const infos: MapNodeInfo[] = [
      { id: `start-${topicIndex}`, kind: 'start', status: 'available', topicIndex, lessonIndex: null },
      ...lessons.map(({ lesson, index }) => ({ id: `lesson-${index}`, kind: 'lesson' as const, status: lesson.status, topicIndex, lessonIndex: index })),
      { id: `goal-${topicIndex}`, kind: 'goal', status: topicDone ? 'completed' : 'locked', topicIndex, lessonIndex: null },
    ]
    const count = infos.length
    // En el futuro cada lección es su propia plataforma flotante: se separan más para que haya puentes
    const spacing = this.future ? (count > 6 ? 5.8 : 6.3) : count > 6 ? 4.4 : 5
    const positions = infos.map((_, i) => new THREE.Vector3(i * spacing, 0, Math.sin(i * 1.35) * (this.future ? 3.2 : 2.6)))

    // Segmentos con una curvita suave, como los caminos punteados de los mapas
    const samples: THREE.Vector3[] = []
    for (let i = 0; i < count - 1; i++) {
      const A = positions[i]
      const B = positions[i + 1]
      const mid = A.clone().add(B).multiplyScalar(0.5)
      const dir = B.clone().sub(A)
      const perp = new THREE.Vector3(-dir.z, 0, dir.x).normalize().multiplyScalar(i % 2 ? 0.9 : -0.9)
      const bez = new THREE.QuadraticBezierCurve3(A, mid.add(perp), B)
      const pts = bez.getPoints(24).map((p) => p.setY(0.02))
      const curve = new THREE.CatmullRomCurve3(pts)
      this.segments.push(curve)
      this.segLengths.push(curve.getLength())
      samples.push(...(i === 0 ? pts : pts.slice(1)))
    }

    // Bosque y sombras: una sola tierra continua que sigue el camino.
    // Futuro: un archipiélago de plataformas redondas, una por punto, unidas por puentes de luz.
    const spine = new THREE.CatmullRomCurve3(positions).getSpacedPoints(count * 14)
    const widthAt = (i: number) => 3.4 + Math.sin(i * 0.23) * 0.45 + Math.sin(i * 0.61) * 0.22
    const discs = positions.map((q, i) => ({ cx: q.x, cz: q.z, r: i === 0 || i === count - 1 ? 2.7 : 2.45 }))
    if (this.future) {
      discs.forEach((d, i) => this.land(this.blob(d.cx, d.cz, d.r, seeded(900 + topicIndex * 31 + i), 32, 0.4), 0, biome, false, [{ x: d.cx, z: d.cz, r: d.r }]))
    } else {
      const outline = this.ribbon(spine, widthAt)
      this.land(outline, 0, biome, true, [])
    }

    // Camino: tierra con puntitos (bosque) o asfalto con raya (ciudad); en el futuro son losetas de luz
    if (!this.future) {
      this.roadStrip(samples, biome)
      this.segments.forEach((curve) => {
        const len = curve.getLength()
        for (let d = 1.2; d < len - 1.2; d += this.dark ? 0.6 : 0.75) {
          const t = d / len
          this.roadMark(curve.getPointAt(t).setY(0.005), curve.getTangentAt(t))
        }
      })
    }
    samples.forEach((p) => placer.add(p.x, p.z, 0.95))
    positions.forEach((q) => {
      placer.add(q.x, q.z, 1.7)
      placer.add(q.x, q.z + 2.1, 1.3)
    })

    infos.forEach((info, i) => {
      const pos = positions[i]
      const node: LevelNode = {
        info,
        pos,
        padTop: PAD_H + 0.04,
        anchor: pos.clone().add(new THREE.Vector3(0, info.kind === 'goal' ? 4.8 : info.kind === 'start' ? 2.3 : 3.3, 0)),
        pad: new THREE.Object3D(),
      }
      this.nodes.push(node)
      this.addPad(node, biome, false)
    })

    if (this.future || this.dark) {
      // Futuro: puentes de luz y una estructura por lección. Sombras: un santuario por lección.
      if (this.future) this.segments.forEach((curve, i) => this.lightPath(curve, discs, biome as FutureWorld, i))
      const fw = biome as FutureWorld | DarkWorld
      infos.forEach((info, i) => {
        if (info.kind !== 'lesson') return
        const local = i - 1
        const struct = fw.lessonProp(this.kit, topicIndex * 2 + local)
        const pos = positions[i]
        const side = i % 2 ? 1 : -1
        struct.position.set(pos.x + 0.6 * side, 0, pos.z - (this.dark ? 2.3 : 1.55))
        struct.rotation.y = -0.3 * side
        placer.add(struct.position.x, struct.position.z, footprintOf(struct).r + 0.1)
        if (info.status === 'locked') this.blueprint(struct, this.siteColor(biome))
        else this.register(struct, rand)
        this.level.add(struct)
        this.nodeParts.set(info.id, [...(this.nodeParts.get(info.id) ?? []), ...struct.children])
      })
    }

    // Monumento del mundo detrás de la meta
    const last = positions[count - 1]
    const landmark = biome.landmark(this.kit)
    landmark.position.set(last.x + 3.4, 0, last.z - 2.2)
    landmark.rotation.y = -0.5
    if (this.future) {
      // el monumento flota en su propia isla, detrás de la meta
      landmark.position.set(last.x + 4.6, 0.6, last.z - 3.6)
      const lmDisc = { cx: landmark.position.x, cz: landmark.position.z, r: 3 }
      this.land(this.blob(lmDisc.cx, lmDisc.cz, lmDisc.r, seeded(77 + topicIndex), 32, 0.4), 0.6, biome, false, [{ x: lmDisc.cx, z: lmDisc.cz, r: 3 }])
      discs.push(lmDisc)
    }
    if (this.future && !topicDone) this.blueprint(landmark, this.glowOf(biome))
    else this.register(landmark, rand)
    this.level.add(landmark)

    placer.add(landmark.position.x, landmark.position.z, footprintOf(landmark).r + 0.2)

    // Decoración a los lados del camino, agrupada y sin encimarse
    const deckDiscs = discs.slice(0, count)
    const insideLand = (x: number, z: number, r: number) => {
      if (this.future) return deckDiscs.some((d) => Math.hypot(d.cx - x, d.cz - z) + r < d.r - 0.35)
      let best = Infinity
      let bi = 0
      spine.forEach((p, i) => {
        const d = Math.hypot(p.x - x, p.z - z)
        if (d < best) {
          best = d
          bi = i
        }
      })
      return best + r < widthAt(bi) - 0.3
    }
    const candidate = (): [number, number] => {
      if (this.future) {
        const d = deckDiscs[Math.floor(rand() * deckDiscs.length)]
        const a = Math.PI + rand() * Math.PI
        const k = 1.3 + rand() * (d.r - 1.5)
        return [d.cx + Math.cos(a) * k, d.cz + Math.sin(a) * k]
      }
      const p = spine[Math.floor(rand() * spine.length)]
      const side = rand() > 0.38 ? -1 : 1 // más cosas atrás del camino que adelante
      return [p.x + (rand() - 0.5) * 1.5, p.z + side * (1.8 + rand() * 1.4)]
    }
    // primero los vecinos (reservan su espacio), luego la decoración alrededor
    this.spawnWorldNpcs(topicIndex, placer, rand, insideLand, candidate)
    this.decorateArea(placer, rand, biome, 0, Math.round(count * (this.future ? 1.3 : 2.2)), insideLand, candidate)

    // Islas de fondo
    const bgIslands: { x: number; z: number; r: number }[] = []
    for (let i = 0; i < 4; i++) {
      const x = i * (count * spacing) / 3 - 2
      const z = this.future ? -21 - (i % 2) * 5 : -17 - (i % 2) * 5
      if (!this.future) bgIslands.push({ x, z, r: 3.8 })
      if (this.future) {
        const floater = new THREE.Group()
        const rr = 2.2 + rand() * 1
        const y = -3 + (i % 3) * 1.2
        this.floatingLand(this.blob(0, 0, rr, rand, 18), 0, biome as FutureWorld, [{ x: 0, z: 0, r: rr }], floater)
        const deco = biome.scatter(this.kit, rand)
        floater.add(deco)
        this.register(deco, rand)
        floater.position.set(x, y, z)
        this.bobbers.push({ obj: floater, base: y, phase: i * 1.3 })
        this.level.add(floater)
        continue
      }
      const rr = 2.4 + rand() * 1.2
      this.land(this.blob(x, z, rr, rand, 24), 0.2, biome)
      this.decorateArea(new Placer(), rand, biome, 0.2, 3, (px, pz, r) => Math.hypot(px - x, pz - z) + r < rr - 0.3, () => [x + (rand() - 0.5) * rr, z + (rand() - 0.5) * rr])
    }

    // Tierras bajas con aldeas alrededor del camino del mundo
    if (!this.future) {
      const avoid = [
        ...spine.filter((_, k) => k % 2 === 0).map((q, k) => ({ x: q.x, z: q.z, r: widthAt(k * 2) + 1.1 })),
        ...bgIslands,
      ]
      this.buildLowlands(rand, avoid, -16, count * spacing + 14, topicIndex)
    }

    this.kit.outline(this.level)
    this.bounds = { minX: -20, maxX: count * spacing + 20 }
    this.cb.onNodes('world', topicIndex, this.nodes.map((n) => n.info))
  }

  // ---------------------------------------------------------------- Tierras bajas

  /**
   * Lo que rodea a las mesetas del curso, como el mapa del mundo de Overcooked: aldeas con su
   * plaza y vecinos, caminos de tierra entre ellas, campos, arboledas y molinos. En las sombras,
   * pueblos en ruinas, campos de ceniza y grietas de brasa.
   */
  private buildLowlands(rand: () => number, avoid: { x: number; z: number; r: number }[], minX: number, maxX: number, topicIndex: number) {
    const style = this.dark ? 'dark' : 'forest'
    const y = WATER_Y
    const placer = new Placer()
    avoid.forEach((a) => placer.add(a.x, a.z, a.r))
    const roadBiome = this.worldFor(topicIndex)

    // aldeas en dos franjas: una al frente (abajo en pantalla) y otra al fondo
    const bands = [11.5, -12.5]
    bands.forEach((bandZ, b) => {
      const towns: THREE.Vector3[] = []
      for (let x = minX + (b ? 7 : 2); x < maxX; x += 13 + rand() * 4) {
        for (let tries = 0; tries < 12; tries++) {
          const cx = x + (rand() - 0.5) * 5
          const cz = bandZ + (rand() - 0.5) * 4
          if (!placer.fits(cx, cz, VILLAGE_R)) continue
          placer.add(cx, cz, VILLAGE_R)
          const town = village(this.kit, style, rand)
          town.position.set(cx, y, cz)
          town.rotation.y = (rand() - 0.5) * 0.6
          this.register(town, rand)
          this.level.add(town)
          towns.push(new THREE.Vector3(cx, y + 0.005, cz))
          // vecinos de la aldea
          const n = 1 + (rand() > 0.5 ? 1 : 0)
          for (let k = 0; k < n; k++) {
            const a = rand() * Math.PI * 2
            this.spawnWanderer(cx + Math.cos(a) * 0.9, y, cz + Math.sin(a) * 0.9, 0.7, topicIndex, 10 + k + towns.length, rand)
          }
          break
        }
      }
      // camino de tierra que une las aldeas de la franja
      for (let k = 0; k < towns.length - 1; k++) {
        const A = towns[k]
        const B = towns[k + 1]
        const mid = A.clone().add(B).multiplyScalar(0.5).add(new THREE.Vector3(0, 0, (rand() - 0.5) * 3))
        const pts = new THREE.QuadraticBezierCurve3(A, mid, B).getPoints(30)
        // que no se meta a las plazas ni a las mesetas
        const run = pts.filter((q) => q.distanceTo(A) > 1.4 && q.distanceTo(B) > 1.4 && avoid.every((a) => Math.hypot(q.x - a.x, q.z - a.z) > a.r - 0.6))
        if (run.length < 6) continue
        this.roadStrip(run, roadBiome)
        run.forEach((q, i) => {
          placer.add(q.x, q.z, 0.75)
          if (i % 4 === 2 && i < run.length - 1) this.roadMark(q, run[i + 1].clone().sub(q).normalize())
        })
      }
    })

    // campos, arboledas y lo demás, repartido sin encimarse
    const budget = Math.round((maxX - minX) * 0.75)
    let placed = 0
    for (let tries = 0; placed < budget && tries < budget * 25; tries++) {
      const x = minX + rand() * (maxX - minX)
      const z = rand() > 0.5 ? 7 + rand() * 9 : -8 - rand() * 10
      const obj = lowlandScatter(this.kit, style, rand)
      const r = footprintOf(obj).r + 0.15
      if (!placer.fits(x, z, r)) continue
      placer.add(x, z, r)
      obj.position.set(x, y, z)
      obj.rotation.y = rand() * Math.PI * 2
      this.register(obj, rand)
      this.level.add(obj)
      placed++
    }
  }

  // ---------------------------------------------------------------- Vecinos (NPCs)

  private botStyle(): BotStyle {
    return this.future ? 'future' : this.dark ? 'dark' : 'forest'
  }

  private botColor(topicIndex: number, n: number) {
    if (this.future) return [0x38bdf8, 0xff7ad9, 0xffd166, 0x3dff8b, 0xb57bff][(topicIndex + n) % 5]
    if (this.dark) return [0x6b6478, 0x5a6470, 0x786a5a][(topicIndex + n) % 3]
    return [0x4fa8e8, 0xf2a541, 0xe5484d, 0x22b573, 0x9b87f5][(topicIndex + n) % 5]
  }

  private addNpc(root: THREE.Object3D, rig: BotRig | null, npc: Partial<Npc> & Pick<Npc, 'mode' | 'y'>, tip: string | null) {
    const full: Npc = {
      root,
      rig,
      home: new THREE.Vector2(root.position.x, root.position.z),
      radius: 0.8,
      target: new THREE.Vector2(root.position.x, root.position.z),
      wait: 0.5 + Math.random() * 2,
      speed: 0.75,
      phase: Math.random() * 6,
      bubble: null,
      shown: 0,
      hop: 0,
      ...npc,
      tip,
    }
    this.register(root)
    this.level.add(root)
    this.npcs.push(full)
    if (tip) {
      // zona de clic para que el vecino te dé su consejo
      const pick = new THREE.Mesh(this.kit.geo('npcPick', () => new THREE.CylinderGeometry(0.6, 0.6, 1.6, 10)), this.kit.basic(0xffffff, 0))
      pick.position.y = 0.7
      pick.userData.npc = this.npcs.length - 1
      root.add(pick)
      this.npcPicks.push(pick)
    }
    return full
  }

  /** Robotito que pasea por un círculo libre del suelo */
  private spawnWanderer(x: number, y: number, z: number, radius: number, topicIndex: number, n: number, rand: () => number) {
    const rig = buildBot(this.kit, this.botStyle(), this.botColor(topicIndex, n), rand)
    rig.root.position.set(x, y, z)
    rig.root.rotation.y = rand() * Math.PI * 2
    return this.addNpc(rig.root, rig, { mode: 'wander', y, radius, speed: rig.hovers ? 0.9 : 0.6 }, tipFor(topicIndex, n))
  }

  /** Corrillo: dos o tres vecinos reunidos alrededor de algo (fogata, hoguera u holograma) */
  private spawnGathering(x: number, y: number, z: number, topicIndex: number, rand: () => number) {
    const center = new THREE.Group()
    center.position.set(x, y, z)
    if (this.dark) center.add(bonfire(this.kit, true, (this.worldFor(topicIndex) as DarkWorld).flame))
    else if (this.future) {
      const fw = this.worldFor(topicIndex) as FutureWorld
      const table = this.kit.mesh(this.kit.geo('holoTable', () => new THREE.CylinderGeometry(0.35, 0.45, 0.5, 28)), 0x2a3150)
      table.position.y = 0.25
      const holo = new THREE.Mesh(this.kit.geo('holoCone', () => new THREE.ConeGeometry(0.45, 0.8, 28, 1, true).rotateX(Math.PI)), this.kit.glow(fw.glow, 0.28))
      holo.position.y = 0.95
      const orb = new THREE.Mesh(this.kit.geo('holoOrb', () => new THREE.SphereGeometry(0.18, 18, 14)), this.kit.basic(fw.accent))
      orb.position.y = 1.05
      orb.userData.bob = true
      orb.userData.spin = 1.2
      center.add(table, holo, orb)
    } else center.add(this.kit.campfire())
    this.register(center, rand)
    this.level.add(center)
    const n = 2 + (rand() > 0.5 ? 1 : 0)
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + rand() * 0.5
      const rig = buildBot(this.kit, this.botStyle(), this.botColor(topicIndex, k + 3), rand)
      rig.root.position.set(x + Math.cos(a) * 0.95, y, z + Math.sin(a) * 0.95)
      // mira hacia el centro
      const yaw = Math.atan2(x - rig.root.position.x, z - rig.root.position.z)
      rig.root.rotation.y = yaw
      this.addNpc(rig.root, rig, { mode: 'idle', y, faceYaw: yaw }, k === 0 ? tipFor(topicIndex, 2 + k) : null)
    }
  }

  /** Vecino que va y viene por un camino, un poco a un lado para no estorbar */
  private spawnPathWalker(curve: THREE.CatmullRomCurve3, topicIndex: number, n: number, rand: () => number, lift = 0) {
    const rig = buildBot(this.kit, this.botStyle(), this.botColor(topicIndex, n + 7), rand)
    const u = 0.2 + rand() * 0.6
    rig.root.position.copy(curve.getPointAt(u))
    this.addNpc(rig.root, rig, { mode: 'path', y: 0, curve, u, dir: rand() > 0.5 ? 1 : -1, side: rand() > 0.5 ? 0.55 : -0.55, speed: 0.7, lift }, tipFor(topicIndex, n + 1))
  }

  private spawnDrone(x: number, y: number, z: number, radius: number, color: number, rand: () => number) {
    const drone = buildDrone(this.kit, color)
    drone.position.set(x + radius, y, z)
    this.addNpc(drone, null, { mode: 'orbit', y, home: new THREE.Vector2(x, z), radius, speed: 0.35 + rand() * 0.25, phase: rand() * 6 }, null)
  }

  private spawnWorldNpcs(
    topicIndex: number,
    placer: Placer,
    rand: () => number,
    inside: (x: number, z: number, r: number) => boolean,
    candidate: () => [number, number],
  ) {
    const findSpot = (r: number) => {
      for (let tries = 0; tries < 80; tries++) {
        const [x, z] = candidate()
        if (inside(x, z, r) && placer.fits(x, z, r)) {
          placer.add(x, z, r)
          return [x, z] as const
        }
      }
      return null
    }
    const lessons = this.nodes.length
    // un corrillo por mundo
    const spot = findSpot(1.7)
    if (spot) this.spawnGathering(spot[0], 0, spot[1], topicIndex, rand)
    // vecinos que pasean
    const wanderers = Math.min(5, 2 + Math.floor(lessons / 2))
    for (let n = 0; n < wanderers; n++) {
      const free = findSpot(1.05)
      if (free) this.spawnWanderer(free[0], 0, free[1], 0.75, topicIndex, n, rand)
    }
    // alguien que recorre el camino (en el futuro va flotando sobre los puentes)
    if (this.segments.length > 1) this.spawnPathWalker(this.segments[Math.floor(rand() * this.segments.length)], topicIndex, 5, rand, this.future ? 0.05 : 0)
    // drones vigías en el futuro
    if (this.future) {
      const fw = this.worldFor(topicIndex) as FutureWorld
      for (let k = 0; k < 3; k++) {
        const node = this.nodes[Math.min(this.nodes.length - 1, 1 + k * 2)]
        this.spawnDrone(node.pos.x, 2.6 + k * 0.4, node.pos.z - 0.5, 1.6 + rand(), k % 2 ? fw.accent : fw.glow, rand)
      }
    }
  }

  private spawnOverworldNpcs(islands: { cx: number; cz: number; r: number; top: number }[], placer: Placer, rand: () => number) {
    islands.forEach((isl, i) => {
      // un vecino por isla, en la mitad delantera para que se vea
      for (let tries = 0; tries < 60; tries++) {
        const a = rand() * Math.PI * 2
        const d = 1.6 + rand() * (isl.r - 2.4)
        const x = isl.cx + Math.cos(a) * d
        const z = isl.cz + Math.sin(a) * d
        if (Math.hypot(x - isl.cx, z - isl.cz) + 1 < isl.r - 0.3 && placer.fits(x, z, 0.9)) {
          placer.add(x, z, 0.9)
          this.spawnWanderer(x, isl.top, z, 0.6, i, i, rand)
          break
        }
      }
    })
    if (this.future) {
      // tranvías aéreos que van y vienen entre las islas, y drones encima de cada una
      this.segments.forEach((curve, i) => {
        if (i % 2) return
        const fw = this.worldFor(i) as FutureWorld
        const tram = buildTram(this.kit, fw.glow)
        tram.position.copy(curve.getPointAt(0.5))
        this.addNpc(tram, null, { mode: 'path', y: 0, curve, u: rand(), dir: 1, side: -1.6, speed: 2.2, lift: 2.2 }, null)
      })
      islands.forEach((isl, i) => this.spawnDrone(isl.cx, isl.top + 3.2, isl.cz - 0.6, 2.2, (this.worldFor(i) as FutureWorld).glow, rand))
    } else {
      // viajeros por los puentes
      this.segments.forEach((curve, i) => {
        if (i % 2 === 0) this.spawnPathWalker(curve, i, i, rand)
      })
    }
  }

  /** Globo de diálogo dibujado en un canvas y puesto como sprite sobre el vecino */
  private makeBubble(text: string) {
    const scale = 2
    const width = 300 * scale
    const pad = 18 * scale
    const font = `600 ${20 * scale}px system-ui, -apple-system, "Segoe UI", sans-serif`
    const measure = document.createElement('canvas').getContext('2d')!
    measure.font = font
    const words = text.split(' ')
    const lines: string[] = []
    let line = ''
    words.forEach((w) => {
      const test = line ? `${line} ${w}` : w
      if (measure.measureText(test).width > width - pad * 2 && line) {
        lines.push(line)
        line = w
      } else line = test
    })
    if (line) lines.push(line)
    const lineH = 26 * scale
    const tail = 14 * scale
    const height = pad * 2 + lines.length * lineH + tail
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')!
    const [bg, fg, border] = this.future ? ['#141a3a', '#e6f6ff', '#5fe0ff'] : this.dark ? ['#e8dcc0', '#2b2118', '#6b5233'] : ['#ffffff', '#1f2937', '#1f2937']
    const r = 18 * scale
    const h = height - tail
    ctx.fillStyle = bg
    ctx.strokeStyle = border
    ctx.lineWidth = 3 * scale
    ctx.beginPath()
    ctx.moveTo(r + 3, 3)
    ctx.arcTo(width - 3, 3, width - 3, h - 3, r)
    ctx.arcTo(width - 3, h - 3, 3, h - 3, r)
    ctx.lineTo(width / 2 + tail, h - 3)
    ctx.lineTo(width / 2, height - 3)
    ctx.lineTo(width / 2 - tail, h - 3)
    ctx.arcTo(3, h - 3, 3, 3, r)
    ctx.arcTo(3, 3, width - 3, 3, r)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = fg
    ctx.font = font
    ctx.textBaseline = 'top'
    lines.forEach((l, i) => ctx.fillText(l, pad, pad + i * lineH + 2 * scale))
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 4
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }))
    const worldW = BUBBLE_W
    sprite.scale.set(worldW, (worldW * height) / width, 1)
    sprite.center.set(0.5, 0)
    sprite.renderOrder = 999
    sprite.visible = false
    return sprite
  }

  private updateNpcs(dt: number, time: number) {
    const motion = this.reduced ? 0.25 : 1
    const kor = this.kor.root.position
    let nearest: Npc | null = null
    let nearestD = TALK_DIST
    this.npcs.forEach((n) => {
      const p = n.root.position
      let moving = false
      if (n.mode === 'wander') {
        if (n.wait > 0) n.wait -= dt
        else {
          const dx = n.target.x - p.x
          const dz = n.target.y - p.z
          const d = Math.hypot(dx, dz)
          if (d < 0.05) {
            n.wait = 1.2 + Math.random() * 2.5
            const a = Math.random() * Math.PI * 2
            const k = Math.random() * n.radius
            n.target.set(n.home.x + Math.cos(a) * k, n.home.y + Math.sin(a) * k)
          } else {
            const step = Math.min(d, n.speed * dt * motion)
            p.x += (dx / d) * step
            p.z += (dz / d) * step
            moving = true
            this.turnTo(n.root, Math.atan2(dx, dz), dt)
          }
        }
      } else if (n.mode === 'path' && n.curve) {
        const len = n.curve.getLength()
        n.u = (n.u ?? 0) + ((n.dir ?? 1) * n.speed * dt * motion) / len
        if (n.u > 0.97 || n.u < 0.03) {
          n.dir = -(n.dir ?? 1)
          n.u = THREE.MathUtils.clamp(n.u, 0.03, 0.97)
        }
        const q = n.curve.getPointAt(n.u)
        const tan = n.curve.getTangentAt(n.u)
        const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize().multiplyScalar(n.side ?? 0)
        p.set(q.x + side.x, q.y + (n.lift ?? 0), q.z + side.z)
        this.turnTo(n.root, Math.atan2(tan.x * (n.dir ?? 1), tan.z * (n.dir ?? 1)), dt)
        moving = true
      } else if (n.mode === 'orbit') {
        const a = time * n.speed * motion + n.phase
        p.set(n.home.x + Math.cos(a) * n.radius, n.y + Math.sin(time * 1.3 + n.phase) * 0.2, n.home.y + Math.sin(a) * n.radius)
        n.root.rotation.y = -a
      } else if (n.mode === 'idle' && n.faceYaw !== undefined) {
        this.turnTo(n.root, n.faceYaw, dt)
      }

      // cuerpo: pasitos si camina, flotar si es de los que vuelan, saltito al saludar
      if (n.rig) {
        const walkT = time * 9 + n.phase
        if (n.rig.hovers) n.rig.body.position.y = Math.sin(time * 2.4 + n.phase) * 0.06 * motion
        n.rig.legs.forEach((leg, i) => (leg.rotation.x = moving ? Math.sin(walkT + i * Math.PI) * 0.6 * motion : leg.rotation.x * 0.8))
        if (!n.rig.hovers) n.rig.body.position.y = moving ? Math.abs(Math.sin(walkT)) * 0.04 * motion : 0
        if (n.hop > 0) {
          n.hop = Math.max(0, n.hop - dt)
          n.rig.body.position.y += Math.sin((1 - n.hop / 0.5) * Math.PI) * 0.35
        }
        if (n.mode !== 'path') p.y = n.y
      }

      if (n.tip) {
        const d = Math.hypot(kor.x - p.x, kor.z - p.z)
        if (d < nearestD) {
          nearestD = d
          nearest = n
        }
      }
    })

    // habla el vecino más cercano a Kor (o el que le diste clic)
    if (this.forcedTalk > 0) this.forcedTalk -= dt
    const speaker = this.forcedTalk > 0 ? this.talkingTo : nearest
    if (speaker !== this.talkingTo && this.forcedTalk <= 0) {
      if (speaker && speaker !== this.talkingTo) speaker.hop = 0.5
      this.talkingTo = speaker
    }
    this.npcs.forEach((n) => {
      const on = n === this.talkingTo
      if (on && !n.bubble && n.tip) {
        n.bubble = this.makeBubble(n.tip)
        n.root.add(n.bubble)
      }
      n.shown += ((on ? 1 : 0) - n.shown) * Math.min(1, dt * 10)
      if (n.bubble) {
        n.bubble.visible = n.shown > 0.02
        const s = 0.6 + 0.4 * n.shown
        const k = 1 / (n.root.scale.x || 1)
        n.bubble.position.set(0, 1.35 * k, 0)
        n.bubble.material.opacity = n.shown
        n.bubble.scale.set(BUBBLE_W * s * k, n.bubble.userData.h0 ? n.bubble.userData.h0 * s * k : n.bubble.scale.y, 1)
        if (!n.bubble.userData.h0) n.bubble.userData.h0 = n.bubble.scale.y
      }
    })
  }

  private turnTo(obj: THREE.Object3D, yaw: number, dt: number) {
    let diff = yaw - obj.rotation.y
    while (diff > Math.PI) diff -= Math.PI * 2
    while (diff < -Math.PI) diff += Math.PI * 2
    obj.rotation.y += diff * Math.min(1, dt * 6)
  }

  // ---------------------------------------------------------------- Entrada (ratón / toque)

  private onPointerDown = (e: PointerEvent) => {
    this.downAt = { x: e.clientX, y: e.clientY }
  }

  private onPointerUp = (e: PointerEvent) => {
    const down = this.downAt
    this.downAt = null
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return
    // clic en un vecino: te da su consejo
    if (this.npcPicks.length) {
      this.raycaster.setFromCamera(this.pointerFrom(e), this.camera)
      const hit = this.raycaster.intersectObjects(this.npcPicks, false)[0]
      const npc = hit ? this.npcs[hit.object.userData.npc as number] : null
      if (npc) {
        this.talkingTo = npc
        this.forcedTalk = 5
        npc.hop = 0.5
        return
      }
    }
    const id = this.pick(e)
    if (!id) return
    this.clickHandler?.(id)
  }

  /** React decide qué hacer con un clic sobre un punto (caminar o entrar) */
  clickHandler: ((id: string) => void) | null = null

  private onPointerMove = (e: PointerEvent) => {
    const id = this.pick(e)
    if (id !== this.hovered) {
      this.hovered = id
      this.cb.onHover(id)
    }
    const overNpc = !id && this.npcPicks.length > 0 && this.raycaster.intersectObjects(this.npcPicks, false).length > 0
    this.renderer.domElement.style.cursor = id || overNpc ? 'pointer' : 'default'
  }

  private onPointerLeave = () => {
    if (this.hovered) {
      this.hovered = null
      this.renderer.domElement.style.cursor = 'default'
      this.cb.onHover(null)
    }
  }

  private pointerFrom(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect()
    return this.pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1)
  }

  private pick(e: PointerEvent): string | null {
    this.raycaster.setFromCamera(this.pointerFrom(e), this.camera)
    const hit = this.raycaster.intersectObjects(this.picks, false)[0]
    return (hit?.object.userData.nodeId as string | undefined) ?? null
  }

  // ---------------------------------------------------------------- Bucle

  private resize() {
    const w = this.container.clientWidth || 1
    const h = this.container.clientHeight || 1
    this.size = { w, h }
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
  }

  private toScreen(v: THREE.Vector3) {
    const p = v.clone().project(this.camera)
    return { x: (p.x * 0.5 + 0.5) * this.size.w, y: (-p.y * 0.5 + 0.5) * this.size.h, behind: p.z > 1 }
  }

  private loop = () => {
    if (this.disposed) return
    this.raf = requestAnimationFrame(this.loop)
    this.timer.update()
    const dt = Math.min(this.timer.getDelta(), 0.1)
    const time = this.timer.getElapsed()
    if (!this.visible) return

    this.updateWalk(dt)
    this.animateKor(dt, time)
    this.animateLevel(dt, time)
    this.updateCamera(dt)
    this.updateLabels()
    this.renderer.render(this.scene, this.camera)
  }

  private animateKor(dt: number, time: number) {
    this.animateFlyingKor(dt, time)
  }

  /** Kor con propulsores: flota, se inclina hacia adelante al volar y las llamas crecen */
  private animateFlyingKor(dt: number, time: number) {
    const k = this.kor
    const moving = this.walk !== null
    const targetYaw = moving ? this.yaw : 0
    let diff = targetYaw - k.root.rotation.y
    while (diff > Math.PI) diff -= Math.PI * 2
    while (diff < -Math.PI) diff += Math.PI * 2
    k.root.rotation.y += diff * Math.min(1, dt * 10)

    const damp = Math.min(1, dt * 6)
    const character = k.root.children[0]
    character.rotation.x += ((moving ? 0.32 : 0) - character.rotation.x) * damp
    // piernas juntas hacia atrás y brazos pegados, como superhéroe
    const legT = moving ? 0.55 : 0.18
    k.leftLeg.rotation.x += (legT - k.leftLeg.rotation.x) * damp
    k.rightLeg.rotation.x += (legT - k.rightLeg.rotation.x) * damp
    const armT = moving ? 0.6 : 0.15
    k.leftArm.rotation.x += (armT - k.leftArm.rotation.x) * damp
    k.rightArm.rotation.x += (armT - k.rightArm.rotation.x) * damp
    k.body.rotation.z = moving ? Math.sin(time * 3) * 0.04 : 0

    const hoverTarget = moving ? 0.75 : 0.42
    this.hoverH += (hoverTarget - this.hoverH) * Math.min(1, dt * 4)
    let lift = this.hoverH + (this.reduced ? 0 : Math.sin(time * 2.6) * 0.07)
    if (this.hopT > 0) {
      this.hopT = Math.max(0, this.hopT - dt)
      lift += Math.sin((1 - this.hopT / 0.32) * Math.PI) * 0.25
    }
    let happy = false
    if (this.cheerT > 0) {
      const total = this.reduced ? 0.6 : 1.3
      const p = 1 - this.cheerT / total
      this.cheerT = Math.max(0, this.cheerT - dt)
      happy = true
      if (!this.reduced) {
        lift += Math.sin(p * Math.PI) * 1.3
        k.root.rotation.y = p * Math.PI * 4
      }
      k.leftArm.rotation.z = -2.4
      k.rightArm.rotation.z = 2.4
    } else {
      k.leftArm.rotation.z *= 0.8
      k.rightArm.rotation.z *= 0.8
    }
    if (this.shakeT > 0) {
      this.shakeT = Math.max(0, this.shakeT - dt)
      k.head.rotation.y = Math.sin(this.shakeT * 30) * 0.45 * (this.shakeT / 0.6)
    } else {
      k.head.rotation.y *= 0.85
    }
    const antenna = Math.sin(time * (moving ? 8 : 2)) * (moving ? 0.2 : 0.06)
    k.leftAntenna.rotation.z = 0.12 + antenna
    k.rightAntenna.rotation.z = -0.12 - antenna

    // llamas de los propulsores
    if (this.jet) {
      const power = (moving ? 1.3 : 0.85) + (this.cheerT > 0 ? 0.6 : 0)
      this.jet.flames.forEach((f, i) => {
        const flicker = this.reduced ? 1 : 0.85 + Math.random() * 0.3
        f.scale.set(1, power * flicker * (i % 2 ? 0.9 : 1), 1)
      })
    }

    if (happy) {
      k.setFace(1, true)
      this.lastBlink = time
    } else if (time - this.lastBlink > 3.4) {
      const b = (time - this.lastBlink - 3.4) / 0.16
      if (b >= 1) {
        this.lastBlink = time
        k.setFace(1)
      } else {
        k.setFace(Math.abs(Math.cos(b * Math.PI)))
      }
    }

    const base = k.root.position.y
    const shadow = this.scene.getObjectByName('korShadow')
    if (shadow) {
      shadow.position.set(k.root.position.x, base + 0.05, k.root.position.z)
      shadow.scale.setScalar(1.1 - Math.min(0.5, lift * 0.35))
    }
    character.position.y = 1.92 + lift / KOR_SCALE
  }

  private animateLevel(dt: number, time: number) {
    const motion = this.reduced ? 0.2 : 1
    this.customSpin.forEach(({ obj, speed }) => (obj.rotation.y += dt * speed * motion))
    this.blinkers.forEach(({ obj, phase }) => obj.scale.setScalar(Math.sin(time * 4 + phase) > 0.2 ? 1 : 0.55))
    this.hullGlows.forEach((o, i) => (o.scale.y = 0.85 + Math.sin(time * 6 + i) * 0.15 * motion))
    if (this.space) this.space.rotation.y += dt * 0.004 * motion
    this.updateConstruction(dt)
    this.sparkles.forEach((w, i) => (w.visible = this.reduced || Math.sin(time * 1.7 + i * 2.3) > -0.55))
    this.clockers.forEach((c) => (c.rotation.z -= dt * 0.8 * motion))
    this.flickers.forEach((f, i) => {
      const k = this.reduced ? 1 : 0.88 + Math.sin(time * 17 + i * 3.1) * 0.08 + Math.sin(time * 7.3 + i) * 0.06
      f.scale.set(k, k * (1 + (this.reduced ? 0 : Math.sin(time * 11 + i) * 0.08)), k)
    })
    this.swingers.forEach((b, i) => (b.rotation.z = Math.sin(time * 1.6 + i) * 0.25 * motion))
    this.rotors.forEach((r) => (r.rotation.y += dt * 25 * motion))
    this.updateNpcs(dt, time)
    this.spinners.forEach((o) => (o.rotation.y += dt * 1.8 * motion))
    this.bouncers.forEach(({ obj, base }) => (obj.position.y = base + Math.abs(Math.sin(time * 3.2)) * 0.45 * motion))
    this.pulsers.forEach((o) => {
      if (!o.userData.building) o.scale.setScalar(1 + Math.sin(time * 3.4) * 0.08 * motion)
    })
    this.bobbers.forEach(({ obj, base, phase }) => (obj.position.y = base + Math.sin(time * 1.6 + phase) * 0.14 * motion))
    this.flags.forEach((f, i) => (f.rotation.y = Math.sin(time * 3 + i) * 0.35 * motion))
    this.clouds.forEach((c) => {
      c.obj.position.x += c.speed * dt * motion
      if (c.obj.position.x > this.bounds.maxX + 15) c.obj.position.x = this.bounds.minX - 15
    })
    this.nodes.forEach((n) => {
      if (n.pad.userData.building) return
      const target = n.info.id === this.hovered ? 1.1 : 1
      n.pad.scale.x += (target - n.pad.scale.x) * Math.min(1, dt * 12)
      n.pad.scale.z = n.pad.scale.x
    })
  }

  private updateCamera(dt: number) {
    const p = this.kor.root.position
    const portrait = this.size.w / this.size.h < 1
    const far = this.mode === 'overworld' ? 1.3 : 1.05
    const zoom = (portrait ? 1.3 : 1) * far
    const offset = new THREE.Vector3(0, 13 * zoom, 15.5 * zoom)
    // Mira un poco hacia adelante en el sentido del camino; en vertical deja a Kor arriba de la tarjeta
    const desiredTarget = new THREE.Vector3(p.x + (portrait ? 0 : 1.2), p.y * 0.6, p.z + (portrait ? 2.6 : -0.5))
    if (!this.camReady) {
      this.camTarget.copy(desiredTarget)
      this.camPos.copy(desiredTarget).add(offset)
      this.camReady = true
    } else {
      const k = 1 - Math.exp(-dt * (this.reduced ? 10 : 4))
      this.camTarget.lerp(desiredTarget, k)
      this.camPos.lerp(desiredTarget.clone().add(offset), k)
    }
    this.camera.position.copy(this.camPos)
    this.camera.lookAt(this.camTarget)
    this.sun.position.copy(this.camTarget).add(new THREE.Vector3(9, 16, 8))
    this.sun.target.position.copy(this.camTarget)
  }

  private updateLabels() {
    this.nodes.forEach((n) => {
      const el = this.labels.get(n.info.id)
      if (!el) return
      const s = this.toScreen(n.anchor)
      if (s.behind || s.x < -80 || s.x > this.size.w + 80 || s.y < -40 || s.y > this.size.h + 60) {
        el.style.visibility = 'hidden'
        return
      }
      el.style.visibility = 'visible'
      el.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0) translate(-50%, -100%)`
    })
    if (this.korLabel) {
      const s = this.toScreen(this.kor.root.position.clone().add(new THREE.Vector3(0, 2, 0)))
      this.korLabel.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0) translate(-50%, -100%)`
    }
  }
}
