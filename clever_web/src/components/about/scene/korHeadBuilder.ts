import * as THREE from 'three'
import type { SceneThemePalette } from './sceneTheme'

export interface KorHeadHandle {
  group: THREE.Group
  applyTheme: (palette: SceneThemePalette) => void
  update: (elapsed: number, reducedMotion: boolean) => void
  dispose: () => void
}

/**
 * Generates a single 512x256 2-frame sprite sheet (open eyes | blinking)
 * so Kor blinks by shifting UV offset without ever re-uploading a texture to the GPU.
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

    // Signature "<" eye from CleverkorMascot3D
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

/**
 * Applies a vertical bottom -> mid -> top vertex color gradient based on the active theme palette.
 */
function applyHologramGradient(geometry: THREE.BufferGeometry, palette: SceneThemePalette): void {
  const pos = geometry.attributes.position
  geometry.computeBoundingBox()
  const minY = geometry.boundingBox ? geometry.boundingBox.min.y : -1
  const maxY = geometry.boundingBox ? geometry.boundingBox.max.y : 1
  const span = Math.max(maxY - minY, 0.001)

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
    const t = THREE.MathUtils.clamp((pos.getY(i) - minY) / span, 0, 1)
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
  group.name = 'kor-hologram-head'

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

  // Low-poly holographic helmet (icosahedron detail 2 = 320 triangles)
  const helmetGeo = trackGeo(new THREE.IcosahedronGeometry(0.66, 2))
  applyHologramGradient(helmetGeo, initialPalette)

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

  const helmetCore = new THREE.Mesh(helmetGeo, holoSolidMat)
  helmetCore.scale.set(1.16, 0.96, 1.0)
  group.add(helmetCore)

  const helmetWire = new THREE.Mesh(helmetGeo, holoWireMat)
  helmetWire.scale.set(1.175, 0.975, 1.015)
  group.add(helmetWire)

  // Low-poly visor with Kor's iconic face sprite sheet
  const faceTexture = createKorFaceSpriteSheet()
  textures.push(faceTexture)

  const visorGeo = trackGeo(new THREE.SphereGeometry(0.56, 16, 12))
  const vPos = visorGeo.attributes.position
  const vUvs = visorGeo.attributes.uv
  for (let i = 0; i < vPos.count; i++) {
    const vx = vPos.getX(i)
    const vy = vPos.getY(i)
    vUvs.setXY(i, (vx / 0.56) * 0.45 + 0.5, (vy / 0.56) * 0.45 + 0.5)
  }
  vUvs.needsUpdate = true

  const visorMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: faceTexture,
      transparent: true,
      opacity: 0.94,
    }),
  )
  const visor = new THREE.Mesh(visorGeo, visorMat)
  visor.position.set(0, -0.02, 0.25)
  visor.scale.set(1.08, 0.88, 0.8)
  group.add(visor)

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

  const rimGeo = trackGeo(new THREE.TorusGeometry(0.55, 0.042, 8, 22))
  const rim = new THREE.Mesh(rimGeo, edgeWireMat)
  rim.position.set(0, -0.02, 0.3)
  rim.scale.set(1.11, 0.91, 0.42)
  group.add(rim)

  const earGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.11, 10))
  const earWireGeo = trackGeo(new THREE.EdgesGeometry(earGeo))
  const earLineMat = trackMat(
    new THREE.LineBasicMaterial({
      color: initialPalette.wireColor,
      transparent: true,
      opacity: 0.88,
    }),
  )

  for (const side of [-1, 1]) {
    const earGroup = new THREE.Group()
    earGroup.position.set(side * 0.78, 0.02, 0.03)
    const earMesh = new THREE.Mesh(earGeo, accentSolidMat)
    earMesh.rotation.z = Math.PI / 2
    earGroup.add(earMesh)

    const earEdges = new THREE.LineSegments(earWireGeo, earLineMat)
    earEdges.rotation.z = Math.PI / 2
    earGroup.add(earEdges)
    group.add(earGroup)
  }

  const antennaGeo = trackGeo(new THREE.CapsuleGeometry(0.042, 0.28, 4, 8))
  const tipGeo = trackGeo(new THREE.OctahedronGeometry(0.062, 0))

  for (const side of [-1, 1]) {
    const ant = new THREE.Mesh(antennaGeo, accentSolidMat)
    ant.position.set(side * 0.67, 0.47, 0.03)
    ant.rotation.z = -side * 0.14
    group.add(ant)

    const antWire = new THREE.Mesh(antennaGeo, edgeWireMat)
    antWire.position.copy(ant.position)
    antWire.rotation.copy(ant.rotation)
    group.add(antWire)

    const tip = new THREE.Mesh(tipGeo, tipGlowMat)
    tip.position.set(side * 0.7, 0.68, 0.03)
    group.add(tip)
  }

  const micCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.76, -0.05, 0.1),
    new THREE.Vector3(0.64, -0.2, 0.36),
    new THREE.Vector3(0.46, -0.27, 0.54),
    new THREE.Vector3(0.28, -0.24, 0.59),
  ])
  const micTubeGeo = trackGeo(new THREE.TubeGeometry(micCurve, 10, 0.024, 6, false))
  const micTube = new THREE.Mesh(micTubeGeo, edgeWireMat)
  group.add(micTube)

  const micLedGeo = trackGeo(new THREE.OctahedronGeometry(0.036, 0))
  const micLed = new THREE.Mesh(micLedGeo, ledGlowMat)
  micLed.position.set(0.27, -0.24, 0.61)
  group.add(micLed)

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
  halo.position.y = -0.35
  group.add(halo)

  const applyTheme = (palette: SceneThemePalette) => {
    const blend = palette.isDark ? THREE.AdditiveBlending : THREE.NormalBlending

    applyHologramGradient(helmetGeo, palette)

    holoSolidMat.opacity = palette.isDark ? 0.24 : 0.34
    holoWireMat.opacity = palette.isDark ? 0.78 : 0.85
    holoWireMat.blending = blend
    holoWireMat.needsUpdate = true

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
  }

  let nextBlinkAt = 2.6
  let blinkEndAt = -1
  let isBlinking = false

  const update = (elapsed: number, reducedMotion: boolean) => {
    if (!reducedMotion) {
      group.position.y = Math.sin(elapsed * 1.55) * 0.09
      group.rotation.y = Math.sin(elapsed * 0.65) * 0.16
      group.rotation.z = Math.sin(elapsed * 0.9) * 0.03
      halo.rotation.z = elapsed * 0.45
    } else {
      group.position.y = 0
      group.rotation.y = 0
      group.rotation.z = 0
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
