import * as THREE from 'three'
import type { SceneThemePalette } from './sceneTheme'

export interface KorHeadHandle {
  group: THREE.Group
  applyTheme: (palette: SceneThemePalette) => void
  update: (elapsed: number, reducedMotion: boolean) => void
  dispose: () => void
}

/**
 * Kor holográfico de cuerpo completo para la esfera de /conocenos.
 * Sigue las proporciones del modelo del mapa (learn/game/korModel.ts) con el estilo
 * holográfico de la cabeza original: malla low-poly con degradado, alambre y visor con la cara.
 * Kor es además la fuente de luz de la escena (luz puntual + resplandor suave).
 */

/** Escala del modelo del mapa (casco de radio 1) a la esfera (casco de radio 0.66). */
const S = 0.66
/** Altura del centro de la cabeza respecto al origen, para que el cuerpo quede centrado. */
const HEAD_Y = 0.5
/** Rango vertical total de Kor (pies → punta de las antenas), para el degradado holográfico. */
const KOR_MIN_Y = HEAD_Y - 1.6
const KOR_MAX_Y = HEAD_Y + 0.75

/**
 * Hoja de sprites 512x256 con 2 cuadros (ojos abiertos | parpadeo):
 * Kor parpadea moviendo el offset UV sin volver a subir la textura a la GPU.
 */
function createKorFaceSpriteSheet(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const ctx = canvas.getContext('2d')!

  const drawFrame = (offsetX: number, blinking: boolean) => {
    ctx.save()
    ctx.translate(offsetX, 0)

    const grad = ctx.createLinearGradient(0, 0, 0, 256)
    grad.addColorStop(0, '#121833')
    grad.addColorStop(0.5, '#0b132b')
    grad.addColorStop(1, '#081833')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 256, 256)

    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)'
    for (let y = 0; y < 256; y += 8) {
      ctx.fillRect(0, y, 256, 2)
    }

    ctx.shadowColor = '#38bdf8'
    ctx.shadowBlur = 10
    ctx.fillStyle = '#f0f9ff'
    ctx.strokeStyle = '#f0f9ff'
    ctx.lineWidth = 8
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    if (!blinking) {
      ctx.save()
      ctx.translate(82, 114)
      ctx.rotate(-0.08)
      ctx.beginPath()
      ctx.ellipse(0, 0, 17, 36, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    } else {
      ctx.beginPath()
      ctx.moveTo(64, 114)
      ctx.lineTo(100, 114)
      ctx.stroke()
    }

    // Ojo "<" característico de CleverkorMascot3D
    ctx.beginPath()
    ctx.moveTo(180, 98)
    ctx.lineTo(154, 114)
    ctx.lineTo(180, 130)
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(128, 134, 24, 0.12 * Math.PI, 0.88 * Math.PI, false)
    ctx.closePath()
    ctx.fill()

    ctx.restore()
  }

  drawFrame(0, false)
  drawFrame(256, true)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = THREE.ClampToEdgeWrapping
  texture.wrapT = THREE.ClampToEdgeWrapping
  texture.repeat.set(0.5, 1)
  texture.offset.set(0, 0)
  texture.needsUpdate = true
  return texture
}

/** Resplandor radial suave que rodea a Kor. */
function createGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.85)')
  grad.addColorStop(0.25, 'rgba(255, 255, 255, 0.4)')
  grad.addColorStop(0.6, 'rgba(255, 255, 255, 0.1)')
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.needsUpdate = true
  return texture
}

/**
 * Degradado vertical (abajo → medio → arriba) con los colores del tema.
 * Se calcula sobre la altura de todo Kor, así cabeza, torso y piernas comparten un solo degradado.
 * `toKorY` convierte la y local de la geometría a la y de Kor (posición y escala de la malla).
 */
function applyHologramGradient(geometry: THREE.BufferGeometry, palette: SceneThemePalette, toKorY: (y: number) => number): void {
  const pos = geometry.attributes.position
  const span = KOR_MAX_Y - KOR_MIN_Y

  const bottomColor = palette.primary.clone()
  const topColor = palette.accent.clone().lerp(palette.gradB, 0.45)
  const midColor = bottomColor.clone().lerp(topColor, 0.5)
  const temp = new THREE.Color()

  let colorAttr = geometry.getAttribute('color') as THREE.BufferAttribute | undefined
  if (!colorAttr || colorAttr.count !== pos.count) {
    colorAttr = new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3)
    geometry.setAttribute('color', colorAttr)
  }

  for (let i = 0; i < pos.count; i++) {
    const t = THREE.MathUtils.clamp((toKorY(pos.getY(i)) - KOR_MIN_Y) / span, 0, 1)
    if (t < 0.5) {
      temp.lerpColors(bottomColor, midColor, t * 2)
    } else {
      temp.lerpColors(midColor, topColor, (t - 0.5) * 2)
    }
    colorAttr.setXYZ(i, temp.r, temp.g, temp.b)
  }
  colorAttr.needsUpdate = true
}

export function createKorHead(initialPalette: SceneThemePalette): KorHeadHandle {
  const group = new THREE.Group()
  group.name = 'kor-hologram'

  const geometries: THREE.BufferGeometry[] = []
  const materials: THREE.Material[] = []
  const textures: THREE.Texture[] = []

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g)
    return g
  }
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m)
    return m
  }

  /** Geometrías holográficas con su conversión a la y de Kor, para recalcular el degradado al cambiar el tema. */
  const gradientParts: Array<{ geo: THREE.BufferGeometry; toKorY: (y: number) => number }> = []
  const holoGeo = <T extends THREE.BufferGeometry>(g: T, toKorY: (y: number) => number): T => {
    trackGeo(g)
    gradientParts.push({ geo: g, toKorY })
    applyHologramGradient(g, initialPalette, toKorY)
    return g
  }

  // ---------- Materiales ----------
  const holoSolidMat = trackMat(
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: initialPalette.isDark ? 0.24 : 0.34,
      depthWrite: false,
    }),
  )
  const holoWireMat = trackMat(
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      wireframe: true,
      transparent: true,
      opacity: initialPalette.isDark ? 0.78 : 0.85,
      blending: initialPalette.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
    }),
  )
  // El cuerpo usa un alambre más tenue: sus piezas son pequeñas y el alambre se amontona
  const bodyWireMat = trackMat(
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      wireframe: true,
      transparent: true,
      opacity: initialPalette.isDark ? 0.42 : 0.6,
      blending: initialPalette.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
    }),
  )
  const edgeWireMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: initialPalette.wireColor,
      wireframe: true,
      transparent: true,
      opacity: initialPalette.isDark ? 0.68 : 0.8,
      blending: initialPalette.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
    }),
  )
  const accentSolidMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: initialPalette.primary.clone().multiplyScalar(0.55),
      transparent: true,
      opacity: initialPalette.isDark ? 0.55 : 0.72,
    }),
  )
  const tipGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: initialPalette.crownColor,
      transparent: true,
      opacity: 0.92,
    }),
  )
  const ledGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: initialPalette.wireColor,
      transparent: true,
      opacity: 0.96,
    }),
  )
  const earLineMat = trackMat(
    new THREE.LineBasicMaterial({
      color: initialPalette.wireColor,
      transparent: true,
      opacity: 0.88,
    }),
  )

  /** Agrega una pieza holográfica (relleno translúcido + alambre) al grupo indicado. */
  const addHoloPart = (parent: THREE.Object3D, geo: THREE.BufferGeometry, position: THREE.Vector3, scale = new THREE.Vector3(1, 1, 1), rotation = new THREE.Euler()) => {
    const core = new THREE.Mesh(geo, holoSolidMat)
    core.position.copy(position)
    core.scale.copy(scale)
    core.rotation.copy(rotation)
    const wire = new THREE.Mesh(geo, bodyWireMat)
    wire.position.copy(position)
    wire.scale.copy(scale).multiplyScalar(1.012)
    wire.rotation.copy(rotation)
    parent.add(core, wire)
  }

  /** Pieza oscura de acento (orejeras, cinturón, botas…) con su alambre luminoso. */
  const addAccentPart = (parent: THREE.Object3D, geo: THREE.BufferGeometry, position: THREE.Vector3, scale = new THREE.Vector3(1, 1, 1), rotation = new THREE.Euler()) => {
    const solid = new THREE.Mesh(geo, accentSolidMat)
    solid.position.copy(position)
    solid.scale.copy(scale)
    solid.rotation.copy(rotation)
    const wire = new THREE.Mesh(geo, edgeWireMat)
    wire.position.copy(position)
    wire.scale.copy(scale).multiplyScalar(1.01)
    wire.rotation.copy(rotation)
    parent.add(solid, wire)
  }

  // ---------- Cabeza (mismo diseño que la versión anterior) ----------
  const head = new THREE.Group()
  head.position.y = HEAD_Y
  group.add(head)

  const helmetGeo = holoGeo(new THREE.IcosahedronGeometry(0.66, 2), (y) => y * 0.96 + HEAD_Y)
  const helmetCore = new THREE.Mesh(helmetGeo, holoSolidMat)
  helmetCore.scale.set(1.16, 0.96, 1.0)
  head.add(helmetCore)
  const helmetWire = new THREE.Mesh(helmetGeo, holoWireMat)
  helmetWire.scale.set(1.175, 0.975, 1.015)
  head.add(helmetWire)

  const faceTexture = createKorFaceSpriteSheet()
  textures.push(faceTexture)

  const visorGeo = trackGeo(new THREE.SphereGeometry(0.56, 16, 12))
  const vPos = visorGeo.attributes.position
  const vUvs = visorGeo.attributes.uv
  for (let i = 0; i < vPos.count; i++) {
    vUvs.setXY(i, (vPos.getX(i) / 0.56) * 0.45 + 0.5, (vPos.getY(i) / 0.56) * 0.45 + 0.5)
  }
  vUvs.needsUpdate = true

  const visorMat = trackMat(new THREE.MeshBasicMaterial({ map: faceTexture, transparent: true, opacity: 0.94 }))
  const visor = new THREE.Mesh(visorGeo, visorMat)
  visor.position.set(0, -0.02, 0.25)
  visor.scale.set(1.08, 0.88, 0.8)
  head.add(visor)

  const rimGeo = trackGeo(new THREE.TorusGeometry(0.55, 0.042, 8, 22))
  const rim = new THREE.Mesh(rimGeo, edgeWireMat)
  rim.position.set(0, -0.02, 0.3)
  rim.scale.set(1.11, 0.91, 0.42)
  head.add(rim)

  const earGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.11, 10))
  const earWireGeo = trackGeo(new THREE.EdgesGeometry(earGeo))
  for (const side of [-1, 1]) {
    const earGroup = new THREE.Group()
    earGroup.position.set(side * 0.78, 0.02, 0.03)
    const earMesh = new THREE.Mesh(earGeo, accentSolidMat)
    earMesh.rotation.z = Math.PI / 2
    const earEdges = new THREE.LineSegments(earWireGeo, earLineMat)
    earEdges.rotation.z = Math.PI / 2
    earGroup.add(earMesh, earEdges)
    head.add(earGroup)
  }

  const antennaGeo = trackGeo(new THREE.CapsuleGeometry(0.042, 0.28, 4, 8))
  const tipGeo = trackGeo(new THREE.OctahedronGeometry(0.062, 0))
  for (const side of [-1, 1]) {
    const ant = new THREE.Mesh(antennaGeo, accentSolidMat)
    ant.position.set(side * 0.67, 0.47, 0.03)
    ant.rotation.z = -side * 0.14
    const antWire = new THREE.Mesh(antennaGeo, edgeWireMat)
    antWire.position.copy(ant.position)
    antWire.rotation.copy(ant.rotation)
    const tip = new THREE.Mesh(tipGeo, tipGlowMat)
    tip.position.set(side * 0.7, 0.68, 0.03)
    head.add(ant, antWire, tip)
  }

  const micCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.76, -0.05, 0.1),
    new THREE.Vector3(0.64, -0.2, 0.36),
    new THREE.Vector3(0.46, -0.27, 0.54),
    new THREE.Vector3(0.28, -0.24, 0.59),
  ])
  head.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(micCurve, 10, 0.024, 6, false)), edgeWireMat))
  const micLed = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.036, 0)), ledGlowMat)
  micLed.position.set(0.27, -0.24, 0.61)
  head.add(micLed)

  // ---------- Cuerpo (proporciones de korModel.ts, escaladas a S) ----------
  // En korModel la cabeza está en y = 0.48 del personaje; aquí todo se mide desde el centro de la cabeza.
  const fromModel = (modelY: number) => HEAD_Y + (modelY - 0.48) * S

  const neckGeo = trackGeo(new THREE.CylinderGeometry(0.4 * S, 0.44 * S, 0.18 * S, 12))
  addAccentPart(group, neckGeo, new THREE.Vector3(0, fromModel(-0.4), 0))

  const body = new THREE.Group()
  const bodyY = fromModel(-0.92)
  body.position.y = bodyY
  group.add(body)

  // Torso: esfera low-poly achatada, igual que el casco
  const torsoScale = new THREE.Vector3(0.98, 0.9, 0.82)
  const torsoGeo = holoGeo(new THREE.IcosahedronGeometry(0.68 * S, 1), (y) => y * torsoScale.y + bodyY)
  addHoloPart(body, torsoGeo, new THREE.Vector3(), torsoScale)

  const beltGeo = trackGeo(new THREE.TorusGeometry(0.56 * S, 0.045 * S, 6, 24))
  const belt = new THREE.Mesh(beltGeo, edgeWireMat)
  belt.rotation.x = Math.PI / 2
  belt.position.y = -0.42 * S
  body.add(belt)

  // Brazos: el pivote está en el hombro para poder balancearlos
  const armGeo = holoGeo(new THREE.CapsuleGeometry(0.13 * S, 0.3 * S, 3, 6), (y) => y + bodyY + 0.18 * S - 0.2 * S)
  const gloveGeo = holoGeo(new THREE.IcosahedronGeometry(0.18 * S, 1), (y) => y + bodyY + 0.18 * S - 0.46 * S)
  const cuffGeo = trackGeo(new THREE.TorusGeometry(0.14 * S, 0.03 * S, 6, 14))
  const arms: THREE.Group[] = []
  for (const side of [-1, 1]) {
    const arm = new THREE.Group()
    arm.position.set(0.6 * S * side, 0.18 * S, 0.02 * S)
    addHoloPart(arm, armGeo, new THREE.Vector3(0.1 * S * side, -0.2 * S, 0), undefined, new THREE.Euler(0, 0, 0.35 * side))
    const cuff = new THREE.Mesh(cuffGeo, edgeWireMat)
    cuff.position.set(0.17 * S * side, -0.36 * S, 0)
    cuff.rotation.x = Math.PI / 2
    arm.add(cuff)
    addHoloPart(arm, gloveGeo, new THREE.Vector3(0.2 * S * side, -0.46 * S, 0.02 * S))
    body.add(arm)
    arms.push(arm)
  }

  // Piernas con botas oscuras
  const legTopY = bodyY - 0.58 * S
  const legGeo = holoGeo(new THREE.CapsuleGeometry(0.14 * S, 0.24 * S, 3, 6), (y) => y + legTopY - 0.12 * S)
  const bootGeo = trackGeo(new THREE.IcosahedronGeometry(0.2 * S, 1))
  for (const side of [-1, 1]) {
    const leg = new THREE.Group()
    leg.position.set(0.28 * S * side, -0.58 * S, 0.02 * S)
    addHoloPart(leg, legGeo, new THREE.Vector3(0, -0.12 * S, 0))
    addAccentPart(leg, bootGeo, new THREE.Vector3(0, -0.26 * S, 0.08 * S), new THREE.Vector3(0.9, 0.72, 1.3))
    body.add(leg)
  }

  // Aro holográfico que gira alrededor de la cintura
  const haloGeo = trackGeo(new THREE.RingGeometry(0.95, 1.0, 28))
  const haloMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: initialPalette.wireColor,
      transparent: true,
      opacity: initialPalette.isDark ? 0.3 : 0.38,
      side: THREE.DoubleSide,
      blending: initialPalette.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
    }),
  )
  const halo = new THREE.Mesh(haloGeo, haloMat)
  halo.rotation.x = Math.PI / 2.2
  halo.position.y = bodyY - 0.2
  group.add(halo)

  // ---------- Luz emitida por Kor ----------
  // Luz puntual desde el pecho: ilumina los cubos de los integrantes (MeshStandardMaterial)
  const korLight = new THREE.PointLight(initialPalette.wireColor, initialPalette.isDark ? 26 : 16, 0, 2)
  korLight.position.set(0, bodyY + 0.15, 0.2)
  group.add(korLight)

  // Resplandor suave detrás de Kor (sprite, siempre de frente a la cámara)
  const glowTexture = createGlowTexture()
  textures.push(glowTexture)
  const glowMat = trackMat(
    new THREE.SpriteMaterial({
      map: glowTexture,
      color: initialPalette.wireColor,
      transparent: true,
      opacity: initialPalette.isDark ? 0.42 : 0.22,
      blending: initialPalette.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
    }),
  )
  const glow = new THREE.Sprite(glowMat)
  glow.scale.set(3.6, 3.6, 1)
  glow.position.set(0, (KOR_MIN_Y + KOR_MAX_Y) / 2, -0.2)
  glow.renderOrder = -1
  group.add(glow)

  let isDark = initialPalette.isDark

  const applyTheme = (palette: SceneThemePalette) => {
    isDark = palette.isDark
    const blend = palette.isDark ? THREE.AdditiveBlending : THREE.NormalBlending

    for (const part of gradientParts) applyHologramGradient(part.geo, palette, part.toKorY)

    holoSolidMat.opacity = palette.isDark ? 0.24 : 0.34
    holoWireMat.opacity = palette.isDark ? 0.78 : 0.85
    holoWireMat.blending = blend
    holoWireMat.needsUpdate = true

    bodyWireMat.opacity = palette.isDark ? 0.42 : 0.6
    bodyWireMat.blending = blend
    bodyWireMat.needsUpdate = true

    edgeWireMat.color.copy(palette.wireColor)
    edgeWireMat.opacity = palette.isDark ? 0.68 : 0.82
    edgeWireMat.blending = blend
    edgeWireMat.needsUpdate = true

    accentSolidMat.color.copy(palette.primary).multiplyScalar(palette.isDark ? 0.55 : 0.68)
    accentSolidMat.opacity = palette.isDark ? 0.55 : 0.75

    tipGlowMat.color.copy(palette.crownColor)
    ledGlowMat.color.copy(palette.wireColor)
    earLineMat.color.copy(palette.wireColor)

    haloMat.color.copy(palette.wireColor)
    haloMat.opacity = palette.isDark ? 0.3 : 0.38
    haloMat.blending = blend
    haloMat.needsUpdate = true

    korLight.color.copy(palette.wireColor)
    glowMat.color.copy(palette.wireColor)
    glowMat.blending = blend
    glowMat.needsUpdate = true
  }

  let nextBlinkAt = 2.6
  let blinkEndAt = -1
  let isBlinking = false

  const update = (elapsed: number, reducedMotion: boolean) => {
    const baseLight = isDark ? 26 : 16
    const baseGlow = isDark ? 0.42 : 0.22

    if (!reducedMotion) {
      group.position.y = Math.sin(elapsed * 1.55) * 0.09
      group.rotation.y = Math.sin(elapsed * 0.65) * 0.16
      group.rotation.z = Math.sin(elapsed * 0.9) * 0.03
      head.rotation.z = Math.sin(elapsed * 1.1) * 0.04
      halo.rotation.z = elapsed * 0.45
      // Balanceo leve de los brazos, a destiempo
      arms[0].rotation.z = -0.06 + Math.sin(elapsed * 1.3) * 0.08
      arms[1].rotation.z = 0.06 + Math.sin(elapsed * 1.3 + Math.PI) * 0.08

      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 1.6)
      korLight.intensity = baseLight * (0.85 + pulse * 0.3)
      glowMat.opacity = baseGlow * (0.8 + pulse * 0.35)
    } else {
      group.position.y = 0
      group.rotation.y = 0
      group.rotation.z = 0
      head.rotation.z = 0
      korLight.intensity = baseLight
      glowMat.opacity = baseGlow
    }

    if (elapsed >= nextBlinkAt && blinkEndAt < 0) {
      blinkEndAt = elapsed + 0.14
      if (!isBlinking) {
        isBlinking = true
        faceTexture.offset.x = 0.5
      }
    } else if (blinkEndAt > 0 && elapsed >= blinkEndAt) {
      blinkEndAt = -1
      nextBlinkAt = elapsed + 3.0 + (elapsed % 1.8)
      if (isBlinking) {
        isBlinking = false
        faceTexture.offset.x = 0
      }
    }
  }

  const dispose = () => {
    geometries.forEach((g) => g.dispose())
    materials.forEach((m) => m.dispose())
    textures.forEach((t) => t.dispose())
  }

  return { group, applyTheme, update, dispose }
}
