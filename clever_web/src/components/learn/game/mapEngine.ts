import * as THREE from 'three'
import { buildKor, type KorRig } from './korModel'
import { PropKit } from './worldProps'
import { biomeFor, seeded, type Biome } from './biomes'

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
const WATER_Y = -0.9

const smooth = (t: number) => t * t * (3 - 2 * t)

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
  private fxLabels = new Map<string, { id: string; el: HTMLElement }>()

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
  private walkPhase = 0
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

  constructor(container: HTMLElement, callbacks: EngineCallbacks, reducedMotion: boolean) {
    this.container = container
    this.cb = callbacks
    this.reduced = reducedMotion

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

    // Cielo con degradado y niebla suave, como los mapas de Nintendo
    const sky = document.createElement('canvas')
    sky.width = 4
    sky.height = 256
    const sctx = sky.getContext('2d')!
    const grad = sctx.createLinearGradient(0, 0, 0, 256)
    grad.addColorStop(0, '#5ec8ff')
    grad.addColorStop(0.55, '#a9e4ff')
    grad.addColorStop(1, '#e6f8ff')
    sctx.fillStyle = grad
    sctx.fillRect(0, 0, 4, 256)
    this.skyTexture = new THREE.CanvasTexture(sky)
    this.skyTexture.colorSpace = THREE.SRGBColorSpace
    this.scene.background = this.skyTexture
    this.scene.fog = new THREE.Fog(0xcdefff, 48, 110)

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x7fae6a, 1.5))
    this.sun = new THREE.DirectionalLight(0xffffff, 2.1)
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
    this.water = new THREE.Mesh(waterGeo, new THREE.MeshToonMaterial({ color: 0x3fb8ec, gradientMap: this.kit.gradient }))
    this.water.position.y = WATER_Y
    this.water.receiveShadow = true
    this.scene.add(this.water)

    for (let i = 0; i < 9; i++) {
      const c = this.kit.cloud(0.8 + (i % 3) * 0.35)
      c.position.set(-10 + i * 9, 7 + (i % 3) * 1.6, -14 + ((i * 7) % 11))
      this.clouds.push({ obj: c, speed: 0.25 + (i % 4) * 0.08 })
      this.scene.add(c)
    }

    this.scene.add(this.level)

    this.kor = buildKor()
    this.kor.root.scale.setScalar(KOR_SCALE)
    this.scene.add(this.kor.root)
    const korShadow = new THREE.Mesh(new THREE.CircleGeometry(0.55, 20), this.kit.basic(0x0f172a, 0.18))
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

  setFxLabel(key: string, id: string, el: HTMLElement | null) {
    if (el) this.fxLabels.set(key, { id, el })
    else this.fxLabels.delete(key)
  }

  hasNode(id: string) {
    return this.nodes.some((n) => n.info.id === id)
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
    // Solo se puede ir a puntos abiertos (se puede pasar de largo por uno cerrado para llegar a uno abierto)
    const locked = this.nodes[target]?.info
    if (!locked || locked.status === 'locked') {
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
  }

  private own<T extends { dispose: () => void }>(item: T): T {
    this.levelDisposables.push(item)
    return item
  }

  /** Tierra con forma orgánica: un polígono extruido hacia abajo, pasto arriba y tierra a los lados */
  private land(outline: THREE.Vector2[], top: number, biome: Biome, foam = true) {
    const shape = new THREE.Shape(outline)
    const geo = this.own(new THREE.ExtrudeGeometry(shape, { depth: top - WATER_Y + 2.2, bevelEnabled: false, curveSegments: 4 }))
    geo.rotateX(Math.PI / 2)
    geo.translate(0, top, 0)
    const mesh = new THREE.Mesh(geo, [this.kit.mat(biome.ground), this.kit.mat(biome.side)])
    mesh.receiveShadow = true
    this.level.add(mesh)
    if (foam) {
      const foamOutline = this.inflate(outline, 0.45)
      const foamGeo = this.own(new THREE.ShapeGeometry(new THREE.Shape(foamOutline), 4))
      foamGeo.rotateX(Math.PI / 2)
      const foamMesh = new THREE.Mesh(foamGeo, this.kit.basic(0xffffff, 0.55, true))
      foamMesh.position.y = WATER_Y + 0.02
      this.level.add(foamMesh)
    }
    return mesh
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

  private blob(cx: number, cz: number, r: number, rand: () => number, count = 30) {
    const phase = rand() * Math.PI * 2
    const pts: THREE.Vector2[] = []
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2
      const rr = r * (1 + 0.07 * Math.sin(a * 3 + phase) + 0.05 * Math.sin(a * 5 + phase * 2) + (rand() - 0.5) * 0.04)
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

  private addPad(node: LevelNode, biome: Biome, big: boolean) {
    const { info } = node
    const group = new THREE.Group()
    group.position.copy(node.pos)
    const r = big ? 1.15 : 0.85
    const padColor =
      info.status === 'locked' ? 0xa3abb6 : info.status === 'completed' ? 0xffd23f : info.kind === 'start' ? 0x7dd3fc : 0xffffff
    const base = this.kit.mesh(this.kit.geo(`padBase${r}`, () => new THREE.CylinderGeometry(r + 0.12, r + 0.18, PAD_H * 0.6, 28)), 0x5b4636)
    base.position.y = PAD_H * 0.3
    const top = this.kit.mesh(this.kit.geo(`padTop${r}`, () => new THREE.CylinderGeometry(r, r, PAD_H, 28)), padColor)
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
      const arrow = this.kit.mesh(this.kit.geo('arrow', () => new THREE.ConeGeometry(0.32, 0.6, 4)), 0xffd23f)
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

    // Zona de clic generosa (invisible)
    const pick = new THREE.Mesh(this.kit.geo(`pick${r}`, () => new THREE.CylinderGeometry(r + 0.6, r + 0.6, 2.4, 12)), this.kit.basic(0xffffff, 0))
    pick.position.copy(node.pos).add(new THREE.Vector3(0, 1.1, 0))
    pick.userData.nodeId = info.id
    this.level.add(pick)
    this.picks.push(pick)
  }

  private placeScatter(obj: THREE.Object3D, x: number, y: number, z: number, rand: () => number) {
    obj.position.set(x, y, z)
    obj.rotation.y = rand() * Math.PI * 2
    if (obj.userData.bob) this.bobbers.push({ obj, base: y, phase: rand() * 6 })
    this.level.add(obj)
  }

  private distToPath(x: number, z: number, samples: THREE.Vector3[]) {
    let best = Infinity
    for (const s of samples) {
      const d = Math.hypot(s.x - x, s.z - z)
      if (d < best) best = d
    }
    return best
  }

  private buildOverworld() {
    this.clearLevel()
    const topics = this.course.topics
    const rand = seeded(7)
    const islands: { cx: number; cz: number; r: number; top: number }[] = []

    topics.forEach((topic, i) => {
      const biome = biomeFor(i)
      const cx = i * 12.5
      const cz = Math.sin(i * 1.3) * 5
      const r = i === topics.length - 1 ? 5 : 4.4
      const top = biome.height
      islands.push({ cx, cz, r, top })
      this.land(this.blob(cx, cz, r, rand), top, biome)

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
      landmark.traverse((o) => {
        if (o.userData.bob) this.bobbers.push({ obj: o, base: o.position.y, phase: rand() * 6 })
        if (o.name === 'flag') this.flags.push(o)
      })
      this.level.add(landmark)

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
      this.decoratePath(curve, islands, biomeFor(i))
    }

    // Decoración en cada isla, lejos del camino y del monumento
    islands.forEach((isl, i) => {
      const biome = biomeFor(i)
      const local = seeded(100 + i * 31)
      let placed = 0
      for (let tries = 0; tries < 60 && placed < 9; tries++) {
        const a = local() * Math.PI * 2
        const d = 1.8 + local() * (isl.r - 2.4)
        const x = isl.cx + Math.cos(a) * d
        const z = isl.cz + Math.sin(a) * d
        if (this.distToPath(x, z, allSamples) < 1.5) continue
        if (Math.hypot(x - isl.cx, z - (isl.cz - 1.9)) < 2.3) continue
        if (Math.hypot(x - isl.cx, z - (isl.cz + 1.3)) < 2.4) continue
        // nada entre el punto y la cámara
        if (z > isl.cz + 0.6 && Math.abs(x - isl.cx) < 2.6) continue
        this.placeScatter(biome.scatter(this.kit, local), x, isl.top, z, local)
        placed++
      }
    })

    // Islotes de fondo para dar profundidad
    for (let i = 0; i < topics.length; i++) {
      const biome = biomeFor(i)
      const x = i * 12.5 + 5
      const z = -16 - (i % 2) * 5
      this.land(this.blob(x, z, 2.2 + (i % 3) * 0.6, rand, 20), biome.height * 0.4, biome)
      const deco = biome.scatter(this.kit, rand)
      this.placeScatter(deco, x, biome.height * 0.4, z, rand)
    }

    this.bounds = { minX: -20, maxX: (topics.length - 1) * 12.5 + 20 }
    this.cb.onNodes('overworld', null, this.nodes.map((n) => n.info))
  }

  private decoratePath(curve: THREE.CatmullRomCurve3, islands: { cx: number; cz: number; r: number }[], biome: Biome) {
    const len = curve.getLength()
    const plankGeo = this.kit.geo('plank', () => new THREE.BoxGeometry(1.35, 0.12, 0.3))
    const dotGeo = this.kit.geo('dot', () => new THREE.CylinderGeometry(0.17, 0.17, 0.06, 10))
    const postGeo = this.kit.geo('post', () => new THREE.CylinderGeometry(0.06, 0.07, 0.7, 6))
    let plankCount = 0
    for (let d = 0.9; d < len - 0.9; d += 0.36) {
      const t = d / len
      const p = curve.getPointAt(t)
      const tan = curve.getTangentAt(t)
      const onIsland = islands.some((isl) => Math.hypot(p.x - isl.cx, p.z - isl.cz) < isl.r * 0.9)
      if (onIsland) {
        if (Math.round(d / 0.36) % 2 === 0) {
          const dot = new THREE.Mesh(dotGeo, this.kit.mat(biome.path))
          dot.position.set(p.x, p.y + 0.03, p.z)
          dot.receiveShadow = true
          this.level.add(dot)
        }
        continue
      }
      const plank = this.kit.mesh(plankGeo, plankCount % 3 === 0 ? 0xa86f3d : 0xbd8350)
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
  }

  private buildWorld(topicIndex: number) {
    this.clearLevel()
    const biome = biomeFor(topicIndex)
    const rand = seeded(500 + topicIndex * 97)
    const lessons = this.course.lessons
      .map((lesson, index) => ({ lesson, index }))
      .filter((item) => item.lesson.topicIndex === topicIndex)
    const topic = this.course.topics[topicIndex]
    const topicDone = topic?.status === 'completed'

    const infos: MapNodeInfo[] = [
      { id: `start-${topicIndex}`, kind: 'start', status: 'available', topicIndex, lessonIndex: null },
      ...lessons.map(({ lesson, index }) => ({ id: `lesson-${index}`, kind: 'lesson' as const, status: lesson.status, topicIndex, lessonIndex: index })),
      { id: `goal-${topicIndex}`, kind: 'goal', status: topicDone ? 'completed' : 'locked', topicIndex, lessonIndex: null },
    ]
    const count = infos.length
    const spacing = count > 6 ? 4.4 : 5
    const positions = infos.map((_, i) => new THREE.Vector3(i * spacing, 0, Math.sin(i * 1.35) * 2.6))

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

    // Una sola tierra continua que sigue el camino
    const spine = new THREE.CatmullRomCurve3(positions).getSpacedPoints(count * 14)
    const outline = this.ribbon(spine, (i) => 3.4 + Math.sin(i * 0.23) * 0.45 + Math.sin(i * 0.61) * 0.22)
    this.land(outline, 0, biome)

    // Camino punteado
    const dotGeo = this.kit.geo('dotBig', () => new THREE.CylinderGeometry(0.2, 0.2, 0.06, 10))
    this.segments.forEach((curve) => {
      const len = curve.getLength()
      for (let d = 1.1; d < len - 1.1; d += 0.62) {
        const p = curve.getPointAt(d / len)
        const dot = new THREE.Mesh(dotGeo, this.kit.mat(biome.path))
        dot.position.set(p.x, 0.03, p.z)
        dot.receiveShadow = true
        this.level.add(dot)
      }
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

    // Monumento del mundo detrás de la meta
    const last = positions[count - 1]
    const landmark = biome.landmark(this.kit)
    landmark.position.set(last.x + 3.4, 0, last.z - 2.2)
    landmark.rotation.y = -0.5
    landmark.traverse((o) => {
      if (o.userData.bob) this.bobbers.push({ obj: o, base: o.position.y, phase: rand() * 6 })
      if (o.name === 'flag') this.flags.push(o)
    })
    this.level.add(landmark)

    // Decoración a ambos lados del camino
    for (let s = 0; s < samples.length; s += 3) {
      const p = samples[s]
      const a = samples[Math.max(0, s - 1)]
      const b = samples[Math.min(samples.length - 1, s + 1)]
      const t = new THREE.Vector2(b.x - a.x, b.z - a.z).normalize()
      ;[1, -1].forEach((side) => {
        if (rand() < 0.35) return
        const off = 1.9 + rand() * 1.4
        const x = p.x - t.y * off * side
        const z = p.z + t.x * off * side
        if (this.distToPath(x, z, samples) < 1.6) return
        if (positions.some((q) => Math.hypot(q.x - x, q.z - z) < 2.2 || (z > q.z && z - q.z < 3.2 && Math.abs(x - q.x) < 1.8))) return
        if (Math.hypot(x - landmark.position.x, z - landmark.position.z) < 2.8) return
        this.placeScatter(biome.scatter(this.kit, rand), x, 0, z, rand)
      })
    }

    // Islas de fondo
    for (let i = 0; i < 4; i++) {
      const x = i * (count * spacing) / 3 - 2
      const z = -13 - (i % 2) * 4
      this.land(this.blob(x, z, 2.4 + rand() * 1.2, rand, 20), 0.2, biome)
      this.placeScatter(biome.scatter(this.kit, rand), x, 0.2, z, rand)
      this.placeScatter(biome.scatter(this.kit, rand), x + 1.1, 0.2, z + 0.6, rand)
    }

    this.bounds = { minX: -20, maxX: count * spacing + 20 }
    this.cb.onNodes('world', topicIndex, this.nodes.map((n) => n.info))
  }

  // ---------------------------------------------------------------- Entrada (ratón / toque)

  private onPointerDown = (e: PointerEvent) => {
    this.downAt = { x: e.clientX, y: e.clientY }
  }

  private onPointerUp = (e: PointerEvent) => {
    const down = this.downAt
    this.downAt = null
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return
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
      this.renderer.domElement.style.cursor = id ? 'pointer' : 'default'
      this.cb.onHover(id)
    }
  }

  private onPointerLeave = () => {
    if (this.hovered) {
      this.hovered = null
      this.renderer.domElement.style.cursor = 'default'
      this.cb.onHover(null)
    }
  }

  private pick(e: PointerEvent): string | null {
    const rect = this.renderer.domElement.getBoundingClientRect()
    this.pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1)
    this.raycaster.setFromCamera(this.pointer, this.camera)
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
    const k = this.kor
    const walking = this.walk !== null
    // Giro suave hacia donde camina; quieto, mira a la cámara
    const targetYaw = walking ? this.yaw : 0
    let diff = targetYaw - k.root.rotation.y
    while (diff > Math.PI) diff -= Math.PI * 2
    while (diff < -Math.PI) diff += Math.PI * 2
    k.root.rotation.y += diff * Math.min(1, dt * 12)

    let lift: number
    if (walking) {
      this.walkPhase += dt * 11
      const s = Math.sin(this.walkPhase)
      k.leftLeg.rotation.x = s * 0.75
      k.rightLeg.rotation.x = -s * 0.75
      k.leftArm.rotation.x = -s * 0.65
      k.rightArm.rotation.x = s * 0.65
      lift = Math.abs(Math.cos(this.walkPhase)) * (this.reduced ? 0.04 : 0.14)
      k.body.rotation.z = s * 0.05
    } else {
      const damp = Math.min(1, dt * 10)
      k.leftLeg.rotation.x *= 1 - damp
      k.rightLeg.rotation.x *= 1 - damp
      k.leftArm.rotation.x *= 1 - damp
      k.rightArm.rotation.x *= 1 - damp
      k.body.rotation.z *= 1 - damp
      lift = this.reduced ? 0 : (Math.sin(time * 2.4) + 1) * 0.03
    }

    if (this.hopT > 0) {
      this.hopT = Math.max(0, this.hopT - dt)
      lift += Math.sin((1 - this.hopT / 0.32) * Math.PI) * 0.35
    }

    let happy = false
    if (this.cheerT > 0) {
      const total = this.reduced ? 0.6 : 1.3
      const p = 1 - this.cheerT / total
      this.cheerT = Math.max(0, this.cheerT - dt)
      happy = true
      if (!this.reduced) {
        lift += Math.abs(Math.sin(p * Math.PI * 2)) * 0.9
        k.root.rotation.y = p * Math.PI * 2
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

    const antenna = walking ? Math.sin(this.walkPhase * 0.5) * 0.25 : Math.sin(time * 2) * 0.06
    k.leftAntenna.rotation.z = 0.12 + antenna
    k.rightAntenna.rotation.z = -0.12 - antenna

    // Parpadeo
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

    const base = this.kor.root.position.y
    // La sombra se queda en el piso aunque Kor salte
    const shadow = this.scene.getObjectByName('korShadow')
    if (shadow) {
      shadow.position.set(k.root.position.x, base + 0.03, k.root.position.z)
      const s = 1 - Math.min(0.5, lift * 0.5)
      shadow.scale.setScalar(s)
    }
    k.root.children[0].position.y = 1.92 + lift / KOR_SCALE
  }

  private animateLevel(dt: number, time: number) {
    const motion = this.reduced ? 0.2 : 1
    this.spinners.forEach((o) => (o.rotation.y += dt * 1.8 * motion))
    this.bouncers.forEach(({ obj, base }) => (obj.position.y = base + Math.abs(Math.sin(time * 3.2)) * 0.45 * motion))
    this.pulsers.forEach((o) => o.scale.setScalar(1 + Math.sin(time * 3.4) * 0.08 * motion))
    this.bobbers.forEach(({ obj, base, phase }) => (obj.position.y = base + Math.sin(time * 1.6 + phase) * 0.14 * motion))
    this.flags.forEach((f, i) => (f.rotation.y = Math.sin(time * 3 + i) * 0.35 * motion))
    this.clouds.forEach((c) => {
      c.obj.position.x += c.speed * dt * motion
      if (c.obj.position.x > this.bounds.maxX + 15) c.obj.position.x = this.bounds.minX - 15
    })
    this.nodes.forEach((n) => {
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
    this.fxLabels.forEach(({ id, el }) => {
      const node = this.nodes.find((n) => n.info.id === id)
      if (!node) {
        el.style.visibility = 'hidden'
        return
      }
      const s = this.toScreen(node.pos.clone().add(new THREE.Vector3(0, 0.9, 0)))
      el.style.visibility = s.behind ? 'hidden' : 'visible'
      el.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0) translate(-50%, -50%)`
    })
    if (this.korLabel) {
      const s = this.toScreen(this.kor.root.position.clone().add(new THREE.Vector3(0, 2, 0)))
      this.korLabel.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0) translate(-50%, -100%)`
    }
  }
}
