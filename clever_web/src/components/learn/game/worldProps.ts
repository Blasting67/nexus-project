import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

/** Caja con esquinas redondeadas: nada de cubos duros, todo se ve "de juguete" */
export const rbox = (w: number, h: number, d: number, round = 0.22) =>
  new RoundedBoxGeometry(w, h, d, 3, Math.max(0.01, Math.min(w, h, d) * round))

/** Aclara (f > 1) u oscurece (f < 1) un color */
export const tint = (hex: number, f: number) => {
  const c = new THREE.Color(hex)
  if (f >= 1) c.lerp(new THREE.Color(0xffffff), Math.min(1, f - 1))
  else c.multiplyScalar(f)
  return c.getHex()
}

/**
 * Piezas de escenografía low-poly estilo "juego de plataformas": árboles, puestos,
 * velas japonesas gigantes, montañas, palmeras, pirámides, castillo...
 * Todo comparte materiales toon (cacheados por color) para que se vea caricaturesco
 * y sea barato de dibujar.
 */

/** Grosor del contorno de caricatura (fracción de la distancia a la cámara: ~2 px en pantalla) */
export const OUTLINE_PX = 0.0014

export class PropKit {
  private mats = new Map<string, THREE.Material>()
  private geos = new Map<string, THREE.BufferGeometry>()
  private extra: { dispose: () => void }[] = []
  readonly gradient: THREE.DataTexture

  constructor() {
    // Rampa de 3 tonos: da el sombreado "cel" de juego de Nintendo
    const data = new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255])
    this.gradient = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat)
    this.gradient.minFilter = THREE.NearestFilter
    this.gradient.magFilter = THREE.NearestFilter
    this.gradient.generateMipmaps = false
    this.gradient.needsUpdate = true
  }

  mat(color: number, opts: { emissive?: number; transparent?: boolean; opacity?: number; doubleSided?: boolean } = {}) {
    const key = `${color}-${opts.emissive ?? 0}-${opts.opacity ?? 1}-${opts.doubleSided ? 2 : 1}`
    let m = this.mats.get(key)
    if (!m) {
      const common = {
        color,
        emissive: opts.emissive ?? 0x000000,
        transparent: opts.transparent || (opts.opacity ?? 1) < 1,
        opacity: opts.opacity ?? 1,
        side: opts.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
      }
      m = new THREE.MeshToonMaterial({ ...common, gradientMap: this.gradient })
      this.mats.set(key, m)
    }
    return m
  }

  basic(color: number, opacity = 1, doubleSided = false) {
    const key = `basic-${color}-${opacity}-${doubleSided}`
    let m = this.mats.get(key)
    if (!m) {
      m = new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, side: doubleSided ? THREE.DoubleSide : THREE.FrontSide })
      this.mats.set(key, m)
    }
    return m
  }

  /** Brillo aditivo (neón, hologramas, llamas) */
  glow(color: number, opacity = 0.85) {
    const key = `glow-${color}-${opacity}`
    let m = this.mats.get(key)
    if (!m) {
      m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
      this.mats.set(key, m)
    }
    return m
  }

  /** Línea fina (contornos) */
  line(color: number, opacity = 1) {
    const key = `line-${color}-${opacity}`
    let m = this.mats.get(key)
    if (!m) {
      m = new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity })
      this.mats.set(key, m)
    }
    return m as THREE.LineBasicMaterial
  }

  /** Alambre tipo plano/blueprint */
  wire(color: number, opacity = 0.7) {
    const key = `wire-${color}-${opacity}`
    let m = this.mats.get(key)
    if (!m) {
      m = new THREE.MeshBasicMaterial({ color, wireframe: true, transparent: true, opacity, depthWrite: false })
      this.mats.set(key, m)
    }
    return m
  }

  /**
   * Contorno de caricatura: la malla se dibuja otra vez por dentro (cara trasera) inflada en
   * espacio de cámara, así el trazo mide lo mismo a cualquier distancia.
   */
  outlineMat(color: number) {
    const key = `outline-${color}`
    let m = this.mats.get(key)
    if (!m) {
      m = new THREE.ShaderMaterial({
        uniforms: { color: { value: new THREE.Color(color) }, thickness: { value: OUTLINE_PX } },
        vertexShader: `
          uniform float thickness;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vec3 n = normalize(normalMatrix * normal);
            mv.xyz += n * thickness * max(1.0, -mv.z);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: `
          uniform vec3 color;
          void main() { gl_FragColor = vec4(color, 1.0); }`,
        side: THREE.BackSide,
      })
      this.mats.set(key, m)
    }
    return m
  }

  /** Pone contorno a todas las mallas sólidas de un objeto (no a brillos, alambres ni zonas de clic) */
  outline(root: THREE.Object3D, darkness = 0.38) {
    const targets: THREE.Mesh[] = []
    root.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh || mesh.userData.outline || mesh.userData.noOutline || mesh.userData.isOutline) return
      const mat = mesh.material as THREE.Material
      if (Array.isArray(mesh.material)) {
        targets.push(mesh)
        return
      }
      const solidMat = mat instanceof THREE.MeshToonMaterial || mat instanceof THREE.MeshStandardMaterial
      if (!solidMat || mat.transparent || mat.side === THREE.DoubleSide) return
      targets.push(mesh)
    })
    targets.forEach((mesh) => {
      const base = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshToonMaterial
      const ink = typeof base.userData.outlineColor === 'number' ? base.userData.outlineColor : tint(base.color.getHex(), darkness)
      const shell = new THREE.Mesh(mesh.geometry, this.outlineMat(ink))
      shell.userData.isOutline = true
      shell.castShadow = false
      shell.receiveShadow = false
      shell.raycast = () => {}
      mesh.userData.outline = shell
      mesh.add(shell)
    })
  }

  geo<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
    let g = this.geos.get(key)
    if (!g) {
      g = make()
      this.geos.set(key, g)
    }
    return g as T
  }

  /** Para geometrías/texturas únicas que no se cachean */
  keep<T extends { dispose: () => void }>(item: T): T {
    this.extra.push(item)
    return item
  }

  mesh(geo: THREE.BufferGeometry, color: number, shadow = true) {
    const m = new THREE.Mesh(geo, this.mat(color))
    m.castShadow = shadow
    m.receiveShadow = true
    return m
  }

  dispose() {
    this.mats.forEach((m) => m.dispose())
    this.geos.forEach((g) => g.dispose())
    this.extra.forEach((e) => e.dispose())
    this.gradient.dispose()
    this.mats.clear()
    this.geos.clear()
    this.extra = []
  }

  // ---------- Piezas genéricas ----------

  tree(scale = 1, leaf = 0x4caf50) {
    const g = new THREE.Group()
    const trunk = this.mesh(this.geo('trunk', () => new THREE.CylinderGeometry(0.14, 0.2, 0.8, 12)), 0x8d5a34)
    trunk.position.y = 0.4
    // copa esponjada: tres bolas que se encajan, con un brillo más claro arriba
    const crown = this.mesh(this.geo('crown', () => new THREE.SphereGeometry(0.62, 18, 14)), leaf)
    crown.position.y = 1.15
    const crown2 = this.mesh(this.geo('crown2', () => new THREE.SphereGeometry(0.44, 16, 12)), leaf)
    crown2.position.set(0.34, 1.5, 0.08)
    const crown3 = this.mesh(this.geo('crown3', () => new THREE.SphereGeometry(0.38, 16, 12)), leaf)
    crown3.position.set(-0.32, 1.42, -0.06)
    const shine = this.mesh(this.geo('crownShine', () => new THREE.SphereGeometry(0.2, 12, 10)), tint(leaf, 1.35), false)
    shine.position.set(-0.12, 1.62, 0.36)
    shine.scale.set(1, 0.6, 0.6)
    g.add(trunk, crown, crown2, crown3, shine)
    g.scale.setScalar(scale)
    return g
  }

  pine(scale = 1, leaf = 0x2e7d4f) {
    const g = new THREE.Group()
    const trunk = this.mesh(this.geo('trunk', () => new THREE.CylinderGeometry(0.14, 0.2, 0.8, 12)), 0x7a4b2a)
    trunk.position.y = 0.3
    g.add(trunk)
    ;[0, 1, 2].forEach((i) => {
      const cone = this.mesh(this.geo(`pine${i}`, () => new THREE.ConeGeometry(0.75 - i * 0.18, 0.9, 18)), leaf)
      cone.position.y = 0.9 + i * 0.5
      g.add(cone)
    })
    g.scale.setScalar(scale)
    return g
  }

  bush(scale = 1, color = 0x5cbf4a) {
    const g = new THREE.Group()
    const geo = this.geo('bush', () => new THREE.SphereGeometry(0.32, 16, 12))
    ;[
      [0, 0.22, 0],
      [0.3, 0.18, 0.05],
      [-0.28, 0.17, -0.02],
    ].forEach(([x, y, z]) => {
      const b = this.mesh(geo, color)
      b.position.set(x, y, z)
      g.add(b)
    })
    g.scale.setScalar(scale)
    return g
  }

  flower(color: number) {
    const g = new THREE.Group()
    const stem = this.mesh(this.geo('stem', () => new THREE.CylinderGeometry(0.03, 0.03, 0.3, 5)), 0x3f8f3a, false)
    stem.position.y = 0.15
    const head = this.mesh(this.geo('petal', () => new THREE.SphereGeometry(0.11, 8, 6)), color, false)
    head.position.y = 0.32
    const eye = this.mesh(this.geo('petalEye', () => new THREE.SphereGeometry(0.05, 6, 5)), 0xffe066, false)
    eye.position.set(0, 0.34, 0.08)
    g.add(stem, head, eye)
    return g
  }

  rock(scale = 1, color = 0x9aa3ad) {
    const r = this.mesh(this.geo('rock', () => new THREE.SphereGeometry(0.45, 14, 10)), color)
    r.scale.set(scale, scale * 0.7, scale)
    r.position.y = 0.2 * scale
    return r
  }

  cloud(scale = 1) {
    const g = new THREE.Group()
    const geo = this.geo('cloud', () => new THREE.SphereGeometry(1, 18, 14))
    ;[
      [0, 0, 0, 1],
      [1.1, -0.2, 0.1, 0.75],
      [-1.1, -0.25, 0, 0.7],
      [0.4, 0.45, -0.1, 0.7],
    ].forEach(([x, y, z, s]) => {
      const m = new THREE.Mesh(geo, this.mat(0xffffff))
      m.position.set(x, y, z)
      m.scale.set(s, s * 0.8, s * 0.8)
      g.add(m)
    })
    g.scale.setScalar(scale)
    return g
  }

  star(color = 0xffd23f) {
    const shape = new THREE.Shape()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.5 : 0.22
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2
      const x = Math.cos(a) * r
      const y = Math.sin(a) * r
      if (i === 0) shape.moveTo(x, y)
      else shape.lineTo(x, y)
    }
    shape.closePath()
    const geo = this.geo('star', () => {
      const g = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 })
      g.center()
      return g
    })
    const m = new THREE.Mesh(geo, this.mat(color, { emissive: 0x5a3d00 }))
    m.castShadow = true
    return m
  }

  lock() {
    const g = new THREE.Group()
    const body = this.mesh(this.geo('lockBody', () => rbox(0.62, 0.5, 0.26)), 0xffc93c)
    body.position.y = 0.25
    const shackle = this.mesh(this.geo('lockShackle', () => new THREE.TorusGeometry(0.2, 0.06, 8, 16, Math.PI)), 0x8a94a3)
    shackle.position.y = 0.5
    const hole = this.mesh(this.geo('lockHole', () => new THREE.CylinderGeometry(0.06, 0.06, 0.3, 8)), 0x3d2a00, false)
    hole.rotation.x = Math.PI / 2
    hole.position.set(0, 0.26, 0.03)
    g.add(body, shackle, hole)
    return g
  }

  flagPole(color: number, height = 2.4) {
    const g = new THREE.Group()
    const pole = this.mesh(this.geo(`pole${height}`, () => new THREE.CylinderGeometry(0.06, 0.06, height, 8)), 0xe8e8e8)
    pole.position.y = height / 2
    const ball = this.mesh(this.geo('poleBall', () => new THREE.SphereGeometry(0.14, 10, 8)), 0xffd23f)
    ball.position.y = height + 0.08
    const flagGeo = this.geo('flag', () => {
      const s = new THREE.Shape()
      s.moveTo(0, 0)
      s.lineTo(0.9, -0.3)
      s.lineTo(0, -0.6)
      s.closePath()
      return new THREE.ShapeGeometry(s)
    })
    const flag = new THREE.Mesh(flagGeo, this.mat(color, { doubleSided: true }))
    flag.position.set(0.05, height - 0.05, 0)
    flag.name = 'flag'
    flag.castShadow = true
    g.add(pole, ball, flag)
    return g
  }

  // ---------- Pradera del Mercado ----------

  stall(awning: number) {
    const g = new THREE.Group()
    const base = this.mesh(this.geo('stallBase', () => rbox(1.4, 0.7, 0.9)), 0xfff3dc)
    base.position.y = 0.35
    const counter = this.mesh(this.geo('stallCounter', () => rbox(1.5, 0.12, 1)), 0xb07a45)
    counter.position.y = 0.76
    g.add(base, counter)
    ;[-0.65, 0.65].forEach((x) => {
      const post = this.mesh(this.geo('stallPost', () => new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6)), 0xb07a45)
      post.position.set(x, 1.2, 0.4)
      g.add(post)
    })
    for (let i = 0; i < 5; i++) {
      const stripe = this.mesh(this.geo('awning', () => rbox(0.32, 0.08, 1.15)), i % 2 ? 0xffffff : awning)
      stripe.position.set(-0.64 + i * 0.32, 1.68, 0.1)
      stripe.rotation.x = 0.28
      g.add(stripe)
    }
    const fruitColors = [0xe4572e, 0xf2c14e, 0x7a9e3d, 0xf2a541]
    fruitColors.forEach((c, i) => {
      const fruit = this.mesh(this.geo('fruit', () => new THREE.SphereGeometry(0.11, 8, 6)), c, false)
      fruit.position.set(-0.45 + i * 0.3, 0.9, 0.25)
      g.add(fruit)
    })
    return g
  }

  exchange() {
    // "La Bolsa": templo con columnas
    const g = new THREE.Group()
    const steps = this.mesh(this.geo('exSteps', () => rbox(3.2, 0.3, 2.2)), 0xe9e2d0)
    steps.position.y = 0.15
    const floor = this.mesh(this.geo('exFloor', () => rbox(2.8, 0.2, 1.8)), 0xf6f1e4)
    floor.position.y = 0.4
    g.add(steps, floor)
    for (let i = 0; i < 5; i++) {
      const col = this.mesh(this.geo('exCol', () => new THREE.CylinderGeometry(0.13, 0.15, 1.6, 10)), 0xfdfaf2)
      col.position.set(-1.1 + i * 0.55, 1.3, 0.6)
      g.add(col)
    }
    const back = this.mesh(this.geo('exBack', () => rbox(2.6, 1.6, 0.8)), 0xf0e6d0)
    back.position.set(0, 1.3, -0.3)
    const roofBase = this.mesh(this.geo('exRoofBase', () => rbox(3, 0.25, 2)), 0xe9e2d0)
    roofBase.position.y = 2.2
    // frontón triangular (prisma) como el de una bolsa de valores clásica
    const roof = this.mesh(
      this.geo('exRoof', () => {
        const g = new THREE.CylinderGeometry(1, 1, 3.1, 3)
        g.rotateZ(Math.PI / 2)
        g.rotateX(-Math.PI / 2)
        return g
      }),
      0x2e86ab,
    )
    roof.scale.set(1, 0.55, 0.9)
    roof.position.y = 2.6
    g.add(back, roofBase, roof)
    return g
  }

  // ---------- Valle de las Velas ----------

  candle(up: boolean, bodyH: number) {
    const g = new THREE.Group()
    const color = up ? 0x22b573 : 0xe5484d
    const wickGeo = this.geo('wick', () => new THREE.CylinderGeometry(0.06, 0.06, 1, 6))
    const lower = this.mesh(wickGeo, 0x2b2d42)
    lower.scale.y = 0.6
    lower.position.y = 0.3
    const body = this.mesh(this.geo('candleBody', () => rbox(0.7, 1, 0.7)), color)
    body.scale.y = bodyH
    body.position.y = 0.6 + bodyH / 2
    const upper = this.mesh(wickGeo, 0x2b2d42)
    upper.scale.y = 0.7
    upper.position.y = 0.6 + bodyH + 0.35
    g.add(lower, body, upper)
    g.userData.bob = true
    return g
  }

  // ---------- Cordillera del Indicador ----------

  mountain(height: number, color = 0x8d9aa8) {
    const g = new THREE.Group()
    const base = this.mesh(this.geo(`mnt${height}`, () => new THREE.ConeGeometry(height * 0.62, height, 20)), color)
    base.position.y = height / 2
    const snow = this.mesh(this.geo(`snow${height}`, () => new THREE.ConeGeometry(height * 0.62 * 0.36 + 0.02, height * 0.36, 20)), 0xffffff)
    snow.position.y = height - height * 0.18 + 0.01
    g.add(base, snow)
    return g
  }

  // ---------- Islas Cripto ----------

  palm(scale = 1) {
    const g = new THREE.Group()
    const segGeo = this.geo('palmSeg', () => new THREE.CylinderGeometry(0.11, 0.14, 0.5, 12))
    for (let i = 0; i < 5; i++) {
      const s = this.mesh(segGeo, i % 2 ? 0xa06a3b : 0x8d5a34)
      s.position.set(i * 0.06, 0.25 + i * 0.45, 0)
      s.rotation.z = -0.08
      g.add(s)
    }
    const leafGeo = this.geo('palmLeaf', () => {
      const geo = new THREE.SphereGeometry(0.5, 14, 8)
      geo.scale(1.6, 0.18, 0.5)
      geo.translate(0.7, 0, 0)
      return geo
    })
    for (let i = 0; i < 6; i++) {
      const leaf = this.mesh(leafGeo, 0x3aa655)
      leaf.position.set(0.3, 2.4, 0)
      leaf.rotation.y = (i / 6) * Math.PI * 2
      leaf.rotation.z = -0.35
      g.add(leaf)
    }
    const coco = this.mesh(this.geo('coco', () => new THREE.SphereGeometry(0.12, 8, 6)), 0x6b4423)
    coco.position.set(0.35, 2.25, 0.12)
    g.add(coco)
    g.scale.setScalar(scale)
    return g
  }

  chain(count = 4) {
    // Bloques enlazados: la cadena de bloques hecha escultura
    const g = new THREE.Group()
    const blockGeo = this.geo('chainBlock', () => rbox(0.7, 0.7, 0.7))
    const linkGeo = this.geo('chainLink', () => new THREE.TorusGeometry(0.2, 0.06, 8, 16))
    const colors = [0x38bdf8, 0x7c5cff, 0xf7931a, 0x22b573]
    for (let i = 0; i < count; i++) {
      const b = this.mesh(blockGeo, colors[i % colors.length])
      b.position.set(i * 1.1, 0.35 + (i % 2) * 0.15, 0)
      b.rotation.y = i * 0.25
      g.add(b)
      if (i < count - 1) {
        const l = this.mesh(linkGeo, 0xd6dde6)
        l.position.set(i * 1.1 + 0.55, 0.45, 0)
        l.rotation.y = Math.PI / 2
        g.add(l)
      }
    }
    return g
  }

  // ---------- Desierto del Riesgo ----------

  pyramid(size: number) {
    const p = this.mesh(this.geo(`pyr${size}`, () => new THREE.ConeGeometry(size, size * 1.1, 4)), 0xe2b065)
    p.rotation.y = Math.PI / 4
    p.position.y = (size * 1.1) / 2
    return p
  }

  cactus(scale = 1) {
    const g = new THREE.Group()
    const c = 0x4f9a4a
    const trunk = this.mesh(this.geo('cactusTrunk', () => new THREE.CapsuleGeometry(0.22, 1.2, 6, 10)), c)
    trunk.position.y = 0.8
    const armGeo = this.geo('cactusArm', () => new THREE.CapsuleGeometry(0.13, 0.45, 6, 8))
    const a1 = this.mesh(armGeo, c)
    a1.position.set(0.36, 1.05, 0)
    const a1b = this.mesh(this.geo('cactusElbow', () => new THREE.CapsuleGeometry(0.13, 0.2, 6, 8)), c)
    a1b.position.set(0.22, 0.75, 0)
    a1b.rotation.z = Math.PI / 2
    const a2 = this.mesh(armGeo, c)
    a2.position.set(-0.36, 1.25, 0)
    const a2b = this.mesh(this.geo('cactusElbow', () => new THREE.CapsuleGeometry(0.13, 0.2, 6, 8)), c)
    a2b.position.set(-0.22, 0.98, 0)
    a2b.rotation.z = Math.PI / 2
    g.add(trunk, a1, a1b, a2, a2b)
    g.scale.setScalar(scale)
    return g
  }

  warningSign() {
    const g = new THREE.Group()
    const post = this.mesh(this.geo('signPost', () => new THREE.CylinderGeometry(0.05, 0.05, 1, 6)), 0x6b4a2f)
    post.position.y = 0.5
    const tri = this.mesh(this.geo('signTri', () => new THREE.CylinderGeometry(0.5, 0.5, 0.08, 3)), 0xffc93c)
    tri.rotation.x = Math.PI / 2
    tri.rotation.y = Math.PI / 2
    tri.position.y = 1.15
    const mark = this.mesh(this.geo('signMark', () => rbox(0.07, 0.28, 0.1)), 0x2b2d42, false)
    mark.position.set(0, 1.13, 0.05)
    g.add(post, tri, mark)
    return g
  }

  // ---------- Castillo DeFi ----------

  castle(scale = 1) {
    const g = new THREE.Group()
    const stone = 0xd9d2f0
    const roofC = 0x7c5cff
    const wall = this.mesh(this.geo('cWall', () => rbox(3, 1.6, 1.6)), stone)
    wall.position.y = 0.8
    const keep = this.mesh(this.geo('cKeep', () => rbox(1.4, 2.8, 1.2)), stone)
    keep.position.set(0, 1.4, -0.2)
    const keepRoof = this.mesh(this.geo('cKeepRoof', () => new THREE.ConeGeometry(1.05, 1.3, 4)), roofC)
    keepRoof.rotation.y = Math.PI / 4
    keepRoof.position.set(0, 3.45, -0.2)
    const gate = this.mesh(this.geo('cGate', () => new THREE.CylinderGeometry(0.42, 0.42, 0.2, 14, 1, false, 0, Math.PI)), 0x3b2f5e, false)
    gate.rotation.z = Math.PI / 2
    gate.rotation.y = Math.PI / 2
    gate.position.set(0, 0.5, 0.81)
    const door = this.mesh(this.geo('cDoor', () => rbox(0.84, 0.5, 0.2)), 0x3b2f5e, false)
    door.position.set(0, 0.25, 0.81)
    g.add(wall, keep, keepRoof, gate, door)
    ;[-1.5, 1.5].forEach((x) => {
      const tower = this.mesh(this.geo('cTower', () => new THREE.CylinderGeometry(0.45, 0.5, 2.4, 12)), stone)
      tower.position.set(x, 1.2, 0.3)
      const roof = this.mesh(this.geo('cTowerRoof', () => new THREE.ConeGeometry(0.62, 1.1, 12)), roofC)
      roof.position.set(x, 2.95, 0.3)
      g.add(tower, roof)
      const flag = this.flagPole(0xffd23f, 0.8)
      flag.position.set(x, 3.4, 0.3)
      g.add(flag)
    })
    for (let i = 0; i < 6; i++) {
      const merlon = this.mesh(this.geo('cMerlon', () => rbox(0.3, 0.3, 0.3)), stone)
      merlon.position.set(-0.9 + i * 0.36, 1.75, 0.65)
      g.add(merlon)
    }
    const coin = this.mesh(this.geo('cCoin', () => new THREE.CylinderGeometry(0.32, 0.32, 0.08, 20)), 0xffd23f)
    coin.rotation.x = Math.PI / 2
    coin.position.set(0, 2.2, 0.42)
    g.add(coin)
    g.scale.setScalar(scale)
    return g
  }

  crystal(color = 0x9b87f5) {
    const c = this.mesh(this.geo('crystal', () => new THREE.OctahedronGeometry(0.4, 0)), color)
    c.scale.set(0.7, 1.4, 0.7)
    c.position.y = 0.55
    return c
  }

  // ---------- Piezas redondas del bosque renovado ----------

  /** Colina redonda de fondo con lunares claros (las lomitas de los mapas de 16 bits) */
  hill(scale = 1, color = 0x5fbf3f) {
    const g = new THREE.Group()
    const dome = this.mesh(this.geo('hillDome', () => new THREE.SphereGeometry(1, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2)), color)
    dome.scale.set(1, 1.25, 1)
    g.add(dome)
    const spot = this.geo('hillSpot', () => new THREE.SphereGeometry(0.16, 10, 8))
    ;[
      [0.35, 0.95, 0.62],
      [-0.45, 0.7, 0.7],
      [0.05, 0.45, 0.93],
    ].forEach(([x, y, z]) => {
      const s = this.mesh(spot, tint(color, 1.3), false)
      s.position.set(x, y, z)
      s.scale.set(1, 0.8, 0.35)
      g.add(s)
    })
    const sprout = this.mesh(this.geo('hillSprout', () => new THREE.SphereGeometry(0.18, 12, 10)), tint(color, 0.85))
    sprout.position.set(0, 1.27, 0)
    g.add(sprout)
    g.scale.setScalar(scale)
    return g
  }

  /** Arbusto con moras: tres bolitas y puntitos de color */
  berryBush(scale = 1, color = 0x4fb848, berry = 0xff5a6e) {
    const g = this.bush(1, color)
    const geo = this.geo('berry', () => new THREE.SphereGeometry(0.06, 8, 6))
    ;[
      [0.12, 0.42, 0.22],
      [-0.2, 0.34, 0.24],
      [0.38, 0.3, 0.22],
    ].forEach(([x, y, z]) => {
      const b = this.mesh(geo, berry, false)
      b.position.set(x, y, z)
      g.add(b)
    })
    g.scale.setScalar(scale)
    return g
  }

  /** Hongo gordito de bosque */
  mushroom(scale = 1, cap = 0xe5484d) {
    const g = new THREE.Group()
    const stem = this.mesh(this.geo('mushStem', () => new THREE.CylinderGeometry(0.16, 0.2, 0.4, 14)), 0xfff1d6)
    stem.position.y = 0.2
    const top = this.mesh(this.geo('mushCap', () => new THREE.SphereGeometry(0.36, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2)), cap)
    top.position.y = 0.36
    top.scale.set(1, 0.85, 1)
    g.add(stem, top)
    const dot = this.geo('mushDot', () => new THREE.SphereGeometry(0.07, 8, 6))
    ;[
      [0.16, 0.6, 0.18],
      [-0.18, 0.56, 0.12],
      [0.02, 0.66, -0.2],
    ].forEach(([x, y, z]) => {
      const d = this.mesh(dot, 0xffffff, false)
      d.position.set(x, y, z)
      g.add(d)
    })
    g.scale.setScalar(scale)
    return g
  }

  // ---------- Aldea de robots del bosque ----------

  /** Choza redonda con techo de paja */
  hut(roof = 0xe8b44a) {
    const g = new THREE.Group()
    const wall = this.mesh(this.geo('hutWall', () => new THREE.CylinderGeometry(0.55, 0.6, 0.7, 24)), 0xf3e2c0)
    wall.position.y = 0.35
    const cap = this.mesh(this.geo('hutRoof', () => new THREE.ConeGeometry(0.82, 0.75, 24)), roof)
    cap.position.y = 1.05
    const door = this.mesh(this.geo('hutDoor', () => rbox(0.26, 0.4, 0.08, 0.35)), 0x8d5a34, false)
    door.position.set(0, 0.2, 0.57)
    const win = this.mesh(this.geo('hutWin', () => new THREE.CylinderGeometry(0.08, 0.08, 0.05, 16).rotateX(Math.PI / 2)), 0x7fdcf4, false)
    win.position.set(0.32, 0.45, 0.46)
    win.rotation.y = 0.6
    const chimney = this.mesh(this.geo('hutChimney', () => new THREE.CylinderGeometry(0.07, 0.08, 0.3, 12)), 0xb07a45)
    chimney.position.set(-0.25, 1.25, 0)
    g.add(wall, cap, door, win, chimney)
    return g
  }

  /** Molino con aspas que giran */
  windmill() {
    const g = new THREE.Group()
    const tower = this.mesh(this.geo('wmTower', () => new THREE.CylinderGeometry(0.38, 0.58, 1.9, 24)), 0xf3e2c0)
    tower.position.y = 0.95
    const cap = this.mesh(this.geo('wmCap', () => new THREE.ConeGeometry(0.5, 0.6, 24)), 0xe4572e)
    cap.position.y = 2.2
    const door = this.mesh(this.geo('wmDoor', () => rbox(0.26, 0.42, 0.08, 0.35)), 0x8d5a34, false)
    door.position.set(0, 0.21, 0.54)
    g.add(tower, cap, door)
    const blades = new THREE.Group()
    blades.position.set(0, 1.75, 0.5)
    const hub = this.mesh(this.geo('wmHub', () => new THREE.SphereGeometry(0.1, 12, 10)), 0x8d5a34)
    blades.add(hub)
    for (let i = 0; i < 4; i++) {
      const blade = this.mesh(this.geo('wmBlade', () => rbox(0.18, 0.9, 0.04, 0.3).translate(0, 0.5, 0)), i % 2 ? 0xffffff : 0xf2c14e)
      blade.rotation.z = (i / 4) * Math.PI * 2
      blades.add(blade)
    }
    blades.userData.clock = true
    g.add(blades)
    return g
  }

  /** Fogata de campamento con troncos para sentarse */
  campfire() {
    const g = new THREE.Group()
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      const st = this.mesh(this.geo('cfStone', () => new THREE.SphereGeometry(0.1, 10, 8)), 0x9aa3ad)
      st.position.set(Math.cos(a) * 0.32, 0.05, Math.sin(a) * 0.32)
      st.scale.set(1, 0.7, 1)
      g.add(st)
    }
    ;[0, 1, 2].forEach((i) => {
      const log = this.mesh(this.geo('cfLog', () => new THREE.CylinderGeometry(0.05, 0.06, 0.5, 10).rotateZ(Math.PI / 2)), 0x8d5a34)
      log.position.y = 0.08
      log.rotation.y = (i / 3) * Math.PI
      g.add(log)
    })
    const outer = new THREE.Mesh(this.geo('cfFlame', () => new THREE.ConeGeometry(0.17, 0.5, 16)), this.glow(0xff8a2a, 0.85))
    outer.position.y = 0.32
    outer.userData.flicker = true
    const inner = new THREE.Mesh(this.geo('cfFlameIn', () => new THREE.ConeGeometry(0.09, 0.3, 14)), this.basic(0xffe08a))
    inner.position.y = 0.22
    inner.userData.flicker = true
    g.add(outer, inner)
    return g
  }
}
