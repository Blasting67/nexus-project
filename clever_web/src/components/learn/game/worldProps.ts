import * as THREE from 'three'

/**
 * Piezas de escenografía low-poly estilo "juego de plataformas": árboles, puestos,
 * velas japonesas gigantes, montañas, palmeras, pirámides, castillo...
 * Todo comparte materiales toon (cacheados por color) para que se vea caricaturesco
 * y sea barato de dibujar.
 */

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
      m = new THREE.MeshToonMaterial({
        color,
        gradientMap: this.gradient,
        emissive: opts.emissive ?? 0x000000,
        transparent: opts.transparent || (opts.opacity ?? 1) < 1,
        opacity: opts.opacity ?? 1,
        side: opts.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
      })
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
    const trunk = this.mesh(this.geo('trunk', () => new THREE.CylinderGeometry(0.14, 0.2, 0.8, 8)), 0x8d5a34)
    trunk.position.y = 0.4
    const crown = this.mesh(this.geo('crown', () => new THREE.SphereGeometry(0.62, 12, 10)), leaf)
    crown.position.y = 1.15
    const crown2 = this.mesh(this.geo('crown2', () => new THREE.SphereGeometry(0.42, 10, 8)), leaf)
    crown2.position.set(0.32, 1.55, 0.1)
    g.add(trunk, crown, crown2)
    g.scale.setScalar(scale)
    return g
  }

  pine(scale = 1, leaf = 0x2e7d4f) {
    const g = new THREE.Group()
    const trunk = this.mesh(this.geo('trunk', () => new THREE.CylinderGeometry(0.14, 0.2, 0.8, 8)), 0x7a4b2a)
    trunk.position.y = 0.3
    g.add(trunk)
    ;[0, 1, 2].forEach((i) => {
      const cone = this.mesh(this.geo(`pine${i}`, () => new THREE.ConeGeometry(0.75 - i * 0.18, 0.9, 9)), leaf)
      cone.position.y = 0.9 + i * 0.5
      g.add(cone)
    })
    g.scale.setScalar(scale)
    return g
  }

  bush(scale = 1, color = 0x5cbf4a) {
    const g = new THREE.Group()
    const geo = this.geo('bush', () => new THREE.SphereGeometry(0.32, 10, 8))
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
    const r = this.mesh(this.geo('rock', () => new THREE.DodecahedronGeometry(0.45, 0)), color)
    r.scale.set(scale, scale * 0.7, scale)
    r.position.y = 0.2 * scale
    return r
  }

  cloud(scale = 1) {
    const g = new THREE.Group()
    const geo = this.geo('cloud', () => new THREE.SphereGeometry(1, 12, 10))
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
    const body = this.mesh(this.geo('lockBody', () => new THREE.BoxGeometry(0.62, 0.5, 0.26)), 0xffc93c)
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
    const base = this.mesh(this.geo('stallBase', () => new THREE.BoxGeometry(1.4, 0.7, 0.9)), 0xfff3dc)
    base.position.y = 0.35
    const counter = this.mesh(this.geo('stallCounter', () => new THREE.BoxGeometry(1.5, 0.12, 1)), 0xb07a45)
    counter.position.y = 0.76
    g.add(base, counter)
    ;[-0.65, 0.65].forEach((x) => {
      const post = this.mesh(this.geo('stallPost', () => new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6)), 0xb07a45)
      post.position.set(x, 1.2, 0.4)
      g.add(post)
    })
    for (let i = 0; i < 5; i++) {
      const stripe = this.mesh(this.geo('awning', () => new THREE.BoxGeometry(0.32, 0.08, 1.15)), i % 2 ? 0xffffff : awning)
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
    const steps = this.mesh(this.geo('exSteps', () => new THREE.BoxGeometry(3.2, 0.3, 2.2)), 0xe9e2d0)
    steps.position.y = 0.15
    const floor = this.mesh(this.geo('exFloor', () => new THREE.BoxGeometry(2.8, 0.2, 1.8)), 0xf6f1e4)
    floor.position.y = 0.4
    g.add(steps, floor)
    for (let i = 0; i < 5; i++) {
      const col = this.mesh(this.geo('exCol', () => new THREE.CylinderGeometry(0.13, 0.15, 1.6, 10)), 0xfdfaf2)
      col.position.set(-1.1 + i * 0.55, 1.3, 0.6)
      g.add(col)
    }
    const back = this.mesh(this.geo('exBack', () => new THREE.BoxGeometry(2.6, 1.6, 0.8)), 0xf0e6d0)
    back.position.set(0, 1.3, -0.3)
    const roofBase = this.mesh(this.geo('exRoofBase', () => new THREE.BoxGeometry(3, 0.25, 2)), 0xe9e2d0)
    roofBase.position.y = 2.2
    const roof = this.mesh(this.geo('exRoof', () => new THREE.CylinderGeometry(0.01, 1.7, 0.8, 4, 1)), 0x2e86ab)
    roof.rotation.y = Math.PI / 4
    roof.scale.set(1.25, 1, 0.75)
    roof.position.y = 2.72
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
    const body = this.mesh(this.geo('candleBody', () => new THREE.BoxGeometry(0.7, 1, 0.7)), color)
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
    const base = this.mesh(this.geo(`mnt${height}`, () => new THREE.ConeGeometry(height * 0.62, height, 7)), color)
    base.position.y = height / 2
    const snow = this.mesh(this.geo(`snow${height}`, () => new THREE.ConeGeometry(height * 0.62 * 0.36, height * 0.36, 7)), 0xffffff)
    snow.position.y = height - height * 0.18 + 0.01
    g.add(base, snow)
    return g
  }

  // ---------- Islas Cripto ----------

  palm(scale = 1) {
    const g = new THREE.Group()
    const segGeo = this.geo('palmSeg', () => new THREE.CylinderGeometry(0.11, 0.14, 0.5, 7))
    for (let i = 0; i < 5; i++) {
      const s = this.mesh(segGeo, i % 2 ? 0xa06a3b : 0x8d5a34)
      s.position.set(i * 0.06, 0.25 + i * 0.45, 0)
      s.rotation.z = -0.08
      g.add(s)
    }
    const leafGeo = this.geo('palmLeaf', () => {
      const geo = new THREE.SphereGeometry(0.5, 8, 6)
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
    const blockGeo = this.geo('chainBlock', () => new THREE.BoxGeometry(0.7, 0.7, 0.7))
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
    const mark = this.mesh(this.geo('signMark', () => new THREE.BoxGeometry(0.07, 0.28, 0.1)), 0x2b2d42, false)
    mark.position.set(0, 1.13, 0.05)
    g.add(post, tri, mark)
    return g
  }

  // ---------- Castillo DeFi ----------

  castle(scale = 1) {
    const g = new THREE.Group()
    const stone = 0xd9d2f0
    const roofC = 0x7c5cff
    const wall = this.mesh(this.geo('cWall', () => new THREE.BoxGeometry(3, 1.6, 1.6)), stone)
    wall.position.y = 0.8
    const keep = this.mesh(this.geo('cKeep', () => new THREE.BoxGeometry(1.4, 2.8, 1.2)), stone)
    keep.position.set(0, 1.4, -0.2)
    const keepRoof = this.mesh(this.geo('cKeepRoof', () => new THREE.ConeGeometry(1.05, 1.3, 4)), roofC)
    keepRoof.rotation.y = Math.PI / 4
    keepRoof.position.set(0, 3.45, -0.2)
    const gate = this.mesh(this.geo('cGate', () => new THREE.CylinderGeometry(0.42, 0.42, 0.2, 14, 1, false, 0, Math.PI)), 0x3b2f5e, false)
    gate.rotation.z = Math.PI / 2
    gate.rotation.y = Math.PI / 2
    gate.position.set(0, 0.5, 0.81)
    const door = this.mesh(this.geo('cDoor', () => new THREE.BoxGeometry(0.84, 0.5, 0.2)), 0x3b2f5e, false)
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
      const merlon = this.mesh(this.geo('cMerlon', () => new THREE.BoxGeometry(0.3, 0.3, 0.3)), stone)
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
}
