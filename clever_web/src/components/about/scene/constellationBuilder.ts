import * as THREE from 'three'
import type { TeamMember } from '../types'
import type { SceneThemePalette } from './sceneTheme'

export const SPHERE_RADIUS = 4.15

export interface MemberNode {
  member: TeamMember
  index: number
  isLead: boolean
  accentColor: THREE.Color
  position: THREE.Vector3
  group: THREE.Group
  hitMesh: THREE.Mesh
  bodyMaterial: THREE.MeshStandardMaterial
  edgeMaterial: THREE.LineBasicMaterial
  currentScale: number
  targetScale: number
}

export interface ConstellationHandle {
  root: THREE.Group
  nodes: MemberNode[]
  hitMeshes: THREE.Mesh[]
  applyTheme: (palette: SceneThemePalette) => void
  update: (
    deltaTime: number,
    elapsed: number,
    hoveredIndex: number | null,
    selectedIndex: number | null,
    reducedMotion: boolean,
  ) => void
  dispose: () => void
}

function hashSlug(slug: string): number {
  let h = 2166136261
  for (let i = 0; i < slug.length; i++) {
    h ^= slug.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/**
 * Draws a sleek circular medallion (128x128) for inside each translucent cube:
 * - Immediately paints a unique symmetric geometric emblem seeded from member.slug
 * - If member.detailPhoto or member.photo exists, upgrades the same texture once loaded
 *   with a clean circular-cropped portrait (guarded against unmount/dispose).
 */
function createMemberMedallionTexture(
  member: TeamMember,
  isLead: boolean,
  isDisposed: () => boolean,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')!

  const accent = new THREE.Color(member.color || '#38bdf8')
  const accentHex = `#${accent.getHexString()}`
  const darkHex = `#${accent.clone().multiplyScalar(0.24).getHexString()}`
  const brightHex = `#${accent.clone().lerp(new THREE.Color('#ffffff'), 0.55).getHexString()}`
  const ringHex = isLead ? '#fde047' : brightHex

  const drawFrameRing = () => {
    ctx.strokeStyle = ringHex
    ctx.lineWidth = isLead ? 4.5 : 3.5
    ctx.beginPath()
    ctx.arc(64, 64, 57, 0, Math.PI * 2)
    ctx.stroke()

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(64, 64, 52, 0, Math.PI * 2)
    ctx.stroke()
  }

  const drawUniqueEmblem = () => {
    ctx.clearRect(0, 0, 128, 128)
    ctx.save()
    ctx.beginPath()
    ctx.arc(64, 64, 56, 0, Math.PI * 2)
    ctx.clip()

    // Deep luminous radial backdrop
    const bg = ctx.createRadialGradient(64, 50, 8, 64, 64, 58)
    bg.addColorStop(0, accentHex)
    bg.addColorStop(0.65, darkHex)
    bg.addColorStop(1, '#070d1d')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 128, 128)

    // Deterministic symmetric 5x5 geometric crest (modern, crisp, zero text)
    let seed = hashSlug(member.slug)
    const nextBit = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return (seed >>> 24) & 1
    }

    const cell = 12
    const startX = 64 - 2.5 * cell
    const startY = 64 - 2.5 * cell

    ctx.fillStyle = isLead ? '#fef08a' : '#f0f9ff'
    ctx.shadowColor = accentHex
    ctx.shadowBlur = 8

    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 3; col++) {
        const forceCenter = row === 2 && col === 2
        const on = forceCenter || nextBit() === 1
        if (!on) continue
        const r = 3.2
        const drawDot = (c: number) => {
          const x = startX + c * cell + 1.5
          const y = startY + row * cell + 1.5
          const size = cell - 3
          ctx.beginPath()
          ctx.roundRect(x, y, size, size, r)
          ctx.fill()
        }
        drawDot(col)
        if (col < 2) drawDot(4 - col)
      }
    }

    ctx.restore()
    drawFrameRing()
  }

  drawUniqueEmblem()

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  texture.needsUpdate = true

  const photoSrc = member.detailPhoto || member.photo
  if (photoSrc) {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      if (isDisposed()) return
      ctx.clearRect(0, 0, 128, 128)
      ctx.save()
      ctx.beginPath()
      ctx.arc(64, 64, 56, 0, Math.PI * 2)
      ctx.clip()

      // Soft colored backdrop behind transparent portrait PNGs
      const bg = ctx.createRadialGradient(64, 48, 6, 64, 64, 58)
      bg.addColorStop(0, accentHex)
      bg.addColorStop(1, darkHex)
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, 128, 128)

      // Cover-crop portrait biased slightly toward the top (head/face)
      const iw = img.naturalWidth || 128
      const ih = img.naturalHeight || 128
      const scale = Math.max(114 / iw, 114 / ih)
      const dw = iw * scale
      const dh = ih * scale
      const dx = 64 - dw / 2
      const dy = 64 - dh * 0.42
      ctx.drawImage(img, dx, dy, dw, dh)

      ctx.restore()
      drawFrameRing()
      texture.needsUpdate = true
    }
    img.src = photoSrc
  }

  return texture
}

function createBeamGradientTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 16
  canvas.height = 128
  const ctx = canvas.getContext('2d')!

  const grad = ctx.createLinearGradient(0, 0, 0, 128)
  grad.addColorStop(0, 'rgba(255, 255, 255, 0)')
  grad.addColorStop(0.15, 'rgba(255, 255, 255, 0.65)')
  grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.95)')
  grad.addColorStop(0.86, 'rgba(255, 255, 255, 0.85)')
  grad.addColorStop(1, 'rgba(255, 255, 255, 1)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 16, 128)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.needsUpdate = true
  return texture
}

function createParticleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 32
  canvas.height = 32
  const ctx = canvas.getContext('2d')!

  const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15)
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)')
  grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.72)')
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 32, 32)

  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.moveTo(16, 7)
  ctx.lineTo(25, 16)
  ctx.lineTo(16, 25)
  ctx.lineTo(7, 16)
  ctx.closePath()
  ctx.fill()

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.needsUpdate = true
  return texture
}

function createOrbitLoopGeometry(radius: number, segments = 64): THREE.BufferGeometry {
  const points = new Float32Array(segments * 3)
  for (let i = 0; i < segments; i++) {
    const theta = (i / segments) * Math.PI * 2
    points[i * 3] = Math.cos(theta) * radius
    points[i * 3 + 1] = 0
    points[i * 3 + 2] = Math.sin(theta) * radius
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(points, 3))
  return geo
}

function computeSpherePositions(members: TeamMember[], leadSlug: string): THREE.Vector3[] {
  const positions: THREE.Vector3[] = new Array(members.length)
  const nonLeadIndices: number[] = []
  let leadIdx = -1

  members.forEach((m, idx) => {
    if (m.slug === leadSlug) {
      leadIdx = idx
      const y = 0.62 * SPHERE_RADIUS
      const radial = Math.sqrt(Math.max(SPHERE_RADIUS * SPHERE_RADIUS - y * y, 0.1))
      positions[idx] = new THREE.Vector3(0.32 * radial, y, 0.947 * radial)
    } else {
      nonLeadIndices.push(idx)
    }
  })

  const count = nonLeadIndices.length
  const goldenAngle = Math.PI * (3 - Math.sqrt(5))
  const yMax = 0.68
  const yMin = -0.68

  nonLeadIndices.forEach((memberIdx, i) => {
    const t = count > 1 ? i / (count - 1) : 0.5
    const yNorm = yMax - t * (yMax - yMin)
    const rNorm = Math.sqrt(Math.max(1 - yNorm * yNorm, 0.04))
    const theta = goldenAngle * i + 0.95
    positions[memberIdx] = new THREE.Vector3(
      Math.cos(theta) * rNorm * SPHERE_RADIUS,
      yNorm * SPHERE_RADIUS,
      Math.sin(theta) * rNorm * SPHERE_RADIUS,
    )
  })

  // Spherical repulsion (Thomson relaxation) so every cube has generous, uniform spacing
  // and no two cubes ever sit close enough to cause misclicks
  const forces = positions.map(() => new THREE.Vector3())
  const diff = new THREE.Vector3()
  const maxY = 0.7 * SPHERE_RADIUS

  for (let iter = 0; iter < 48; iter++) {
    for (let i = 0; i < positions.length; i++) forces[i].set(0, 0, 0)

    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        diff.subVectors(positions[i], positions[j])
        const distSq = Math.max(diff.lengthSq(), 0.01)
        const strength = 1 / distSq
        diff.normalize().multiplyScalar(strength)
        forces[i].add(diff)
        forces[j].sub(diff)
      }
    }

    for (let i = 0; i < positions.length; i++) {
      if (i === leadIdx) continue
      positions[i].addScaledVector(forces[i], 0.35)
      positions[i].y = THREE.MathUtils.clamp(positions[i].y, -maxY, maxY)
      // Re-project onto the sphere surface while keeping clear of the central polar beam
      const xzSq = positions[i].x * positions[i].x + positions[i].z * positions[i].z
      const targetXz = Math.sqrt(Math.max(SPHERE_RADIUS * SPHERE_RADIUS - positions[i].y * positions[i].y, 0.1))
      const scaleXz = xzSq > 0.0001 ? targetXz / Math.sqrt(xzSq) : 1
      positions[i].x *= scaleXz
      positions[i].z *= scaleXz
    }
  }

  return positions
}

function buildNeighborWebGeometry(positions: THREE.Vector3[], neighborsPerNode = 3): THREE.BufferGeometry {
  const edgeSet = new Set<string>()
  const segmentPoints: number[] = []
  const arcSteps = 6
  const temp = new THREE.Vector3()

  positions.forEach((pA, i) => {
    const dists = positions
      .map((pB, j) => ({ j, d: i === j ? Infinity : pA.distanceToSquared(pB) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, Math.min(neighborsPerNode, positions.length - 1))

    for (const { j } of dists) {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`
      if (edgeSet.has(key)) continue
      edgeSet.add(key)

      const pB = positions[j]
      let prev = pA.clone()
      for (let s = 1; s <= arcSteps; s++) {
        const alpha = s / arcSteps
        temp.lerpVectors(pA, pB, alpha).normalize().multiplyScalar(SPHERE_RADIUS)
        segmentPoints.push(prev.x, prev.y, prev.z, temp.x, temp.y, temp.z)
        prev = temp.clone()
      }
    }
  })

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(segmentPoints, 3))
  return geo
}

function buildCrownRaysGeometry(positions: THREE.Vector3[]): THREE.BufferGeometry {
  const crown = new THREE.Vector3(0, SPHERE_RADIUS * 1.03, 0)
  const upperNodes = [...positions].sort((a, b) => b.y - a.y).slice(0, Math.min(4, positions.length))
  const points: number[] = []
  const arcSteps = 5
  const temp = new THREE.Vector3()

  for (const target of upperNodes) {
    let prev = crown.clone()
    for (let s = 1; s <= arcSteps; s++) {
      const alpha = s / arcSteps
      temp.lerpVectors(crown, target, alpha).normalize().multiplyScalar(SPHERE_RADIUS * 1.01)
      points.push(prev.x, prev.y, prev.z, temp.x, temp.y, temp.z)
      prev = temp.clone()
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  return geo
}

export function createConstellation(
  members: TeamMember[],
  leadSlug: string,
  isMobile: boolean,
  initialPalette: SceneThemePalette,
): ConstellationHandle {
  const root = new THREE.Group()
  root.name = 'about-constellation-root'

  const geometries: THREE.BufferGeometry[] = []
  const materials: THREE.Material[] = []
  const textures: THREE.Texture[] = []
  let disposed = false

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g)
    return g
  }
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m)
    return m
  }
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t)
    return t
  }

  const initialBlend = initialPalette.isDark ? THREE.AdditiveBlending : THREE.NormalBlending

  // 1. Outer holographic sphere wireframe (low-poly detail 2)
  const outerSphereGeo = trackGeo(new THREE.IcosahedronGeometry(SPHERE_RADIUS * 1.04, 2))
  const outerWireGeo = trackGeo(new THREE.WireframeGeometry(outerSphereGeo))
  const outerWireMat = trackMat(
    new THREE.LineBasicMaterial({
      color: initialPalette.wireColor,
      transparent: true,
      opacity: initialPalette.isDark ? 0.16 : 0.22,
      blending: initialBlend,
      depthWrite: false,
    }),
  )
  root.add(new THREE.LineSegments(outerWireGeo, outerWireMat))

  const shellGeo = trackGeo(new THREE.IcosahedronGeometry(SPHERE_RADIUS * 1.045, 2))
  const shellMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: initialPalette.primary,
      transparent: true,
      opacity: initialPalette.isDark ? 0.05 : 0.04,
      side: THREE.BackSide,
      depthWrite: false,
    }),
  )
  root.add(new THREE.Mesh(shellGeo, shellMat))

  // Subtle tilted orbital rings (2 LineLoop draw calls, zero fill-rate cost)
  const orbitRingGeoA = trackGeo(createOrbitLoopGeometry(SPHERE_RADIUS * 1.15, 64))
  const orbitRingGeoB = trackGeo(createOrbitLoopGeometry(SPHERE_RADIUS * 1.24, 64))
  const orbitRingMatA = trackMat(
    new THREE.LineBasicMaterial({
      color: initialPalette.wireColor,
      transparent: true,
      opacity: initialPalette.isDark ? 0.22 : 0.28,
      blending: initialBlend,
      depthWrite: false,
    }),
  )
  const orbitRingMatB = trackMat(
    new THREE.LineBasicMaterial({
      color: initialPalette.crownColor,
      transparent: true,
      opacity: initialPalette.isDark ? 0.16 : 0.22,
      blending: initialBlend,
      depthWrite: false,
    }),
  )

  const orbitRingA = new THREE.LineLoop(orbitRingGeoA, orbitRingMatA)
  orbitRingA.rotation.set(0.32, 0, -0.24)
  root.add(orbitRingA)

  const orbitRingB = new THREE.LineLoop(orbitRingGeoB, orbitRingMatB)
  orbitRingB.rotation.set(-0.42, 0.4, 0.28)
  root.add(orbitRingB)

  // 2. Central vertical light beam + pedestal
  const beamTexture = trackTex(createBeamGradientTexture())
  const outerBeamGeo = trackGeo(new THREE.CylinderGeometry(0.76, 0.76, SPHERE_RADIUS * 2.45, 20, 1, true))
  const outerBeamMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: beamTexture,
      color: initialPalette.beamColor,
      transparent: true,
      opacity: initialPalette.isDark ? 0.24 : 0.18,
      side: THREE.DoubleSide,
      blending: initialBlend,
      depthWrite: false,
    }),
  )
  const outerBeam = new THREE.Mesh(outerBeamGeo, outerBeamMat)
  outerBeam.position.y = 0.05
  root.add(outerBeam)

  const innerBeamGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.42, SPHERE_RADIUS * 2.38, 16, 1, true))
  const innerBeamMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: beamTexture,
      color: initialPalette.wireColor,
      transparent: true,
      opacity: initialPalette.isDark ? 0.14 : 0.12,
      side: THREE.DoubleSide,
      blending: initialBlend,
      depthWrite: false,
    }),
  )
  const innerBeam = new THREE.Mesh(innerBeamGeo, innerBeamMat)
  innerBeam.position.y = 0.05
  root.add(innerBeam)

  const pedestalY = -SPHERE_RADIUS - 0.52
  const pedestalGroup = new THREE.Group()
  pedestalGroup.position.y = pedestalY

  const baseGeo = trackGeo(new THREE.CylinderGeometry(1.75, 2.1, 0.24, 24))
  const baseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: initialPalette.pedestalColor,
      roughness: 0.55,
      metalness: 0.25,
    }),
  )
  pedestalGroup.add(new THREE.Mesh(baseGeo, baseMat))

  const emitterRingGeo = trackGeo(new THREE.RingGeometry(0.62, 0.82, 24))
  const emitterRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: initialPalette.text,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
    }),
  )
  const emitterRing = new THREE.Mesh(emitterRingGeo, emitterRingMat)
  emitterRing.rotation.x = -Math.PI / 2
  emitterRing.position.y = 0.125
  pedestalGroup.add(emitterRing)

  const emitterCoreGeo = trackGeo(new THREE.CircleGeometry(0.62, 24))
  const emitterCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: initialPalette.wireColor,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    }),
  )
  const emitterCore = new THREE.Mesh(emitterCoreGeo, emitterCoreMat)
  emitterCore.rotation.x = -Math.PI / 2
  emitterCore.position.y = 0.13
  pedestalGroup.add(emitterCore)

  root.add(pedestalGroup)

  // Crown beacon jewel at top of the beam
  const crownGeo = trackGeo(new THREE.OctahedronGeometry(0.22, 0))
  const crownMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: initialPalette.crownColor,
      wireframe: true,
      transparent: true,
      opacity: 0.88,
      blending: initialBlend,
      depthWrite: false,
    }),
  )
  const crownCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: initialPalette.crownColor,
      transparent: true,
      opacity: 0.42,
      blending: initialBlend,
      depthWrite: false,
    }),
  )
  const crownGroup = new THREE.Group()
  crownGroup.position.set(0, SPHERE_RADIUS * 1.03, 0)
  crownGroup.add(new THREE.Mesh(crownGeo, crownCoreMat))
  crownGroup.add(new THREE.Mesh(crownGeo, crownMat))
  root.add(crownGroup)

  // 3. Floating particles (1 draw call)
  const particleCount = isMobile ? 32 : 56
  const particlePositions = new Float32Array(particleCount * 3)
  const particleSpeeds = new Float32Array(particleCount)

  for (let i = 0; i < particleCount; i++) {
    const inBeam = i < particleCount * 0.65
    const angle = Math.random() * Math.PI * 2
    const radius = inBeam ? Math.random() * 0.68 : 1.0 + Math.random() * 1.45
    particlePositions[i * 3] = Math.cos(angle) * radius
    particlePositions[i * 3 + 1] = (Math.random() - 0.5) * (SPHERE_RADIUS * 2.0)
    particlePositions[i * 3 + 2] = Math.sin(angle) * radius
    particleSpeeds[i] = 0.22 + Math.random() * 0.36
  }

  const particleGeo = trackGeo(new THREE.BufferGeometry())
  particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3))
  const particleTex = trackTex(createParticleTexture())
  const particleMat = trackMat(
    new THREE.PointsMaterial({
      size: 0.22,
      map: particleTex,
      color: initialPalette.wireColor,
      transparent: true,
      opacity: initialPalette.isDark ? 0.85 : 0.68,
      blending: initialBlend,
      depthWrite: false,
      sizeAttenuation: true,
    }),
  )
  root.add(new THREE.Points(particleGeo, particleMat))

  // 4. Translucent glass showcase cubes + billboard circular medallion (photo or unique emblem)
  const positions = computeSpherePositions(members, leadSlug)
  const sharedCubeGeo = trackGeo(new THREE.BoxGeometry(0.66, 0.66, 0.66))
  const sharedEdgesGeo = trackGeo(new THREE.EdgesGeometry(sharedCubeGeo))

  const nodes: MemberNode[] = []
  const hitMeshes: THREE.Mesh[] = []

  members.forEach((member, index) => {
    const isLead = member.slug === leadSlug
    const pos = positions[index]

    const nodeGroup = new THREE.Group()
    nodeGroup.position.copy(pos)
    nodeGroup.lookAt(pos.clone().multiplyScalar(2))

    const memberAccent = new THREE.Color(member.color || '#38bdf8')
    const edgeTint = isLead
      ? new THREE.Color('#fde047')
      : memberAccent.clone().lerp(new THREE.Color('#ffffff'), 0.45)

    // Internal billboard medallion (always faces camera; shows photo or unique geometric emblem)
    const medallionTex = trackTex(createMemberMedallionTexture(member, isLead, () => disposed))
    const medallionMat = trackMat(
      new THREE.SpriteMaterial({
        map: medallionTex,
        transparent: true,
        depthWrite: false,
      }),
    )
    const medallionSprite = new THREE.Sprite(medallionMat)
    medallionSprite.scale.set(0.47, 0.47, 1)
    medallionSprite.renderOrder = 1
    nodeGroup.add(medallionSprite)

    // Outer translucent colored glass cube
    const bodyMaterial = trackMat(
      new THREE.MeshStandardMaterial({
        color: memberAccent,
        emissive: memberAccent,
        emissiveIntensity: initialPalette.isDark ? 0.28 : 0.16,
        roughness: 0.18,
        metalness: 0.12,
        transparent: true,
        opacity: initialPalette.isDark ? 0.26 : 0.32,
        depthWrite: false,
      }),
    )

    const hitMesh = new THREE.Mesh(sharedCubeGeo, bodyMaterial)
    hitMesh.renderOrder = 2
    hitMesh.userData = { memberIndex: index, slug: member.slug }
    nodeGroup.add(hitMesh)

    const edgeMaterial = trackMat(
      new THREE.LineBasicMaterial({
        color: edgeTint,
        transparent: true,
        opacity: isLead ? 0.96 : 0.88,
      }),
    )
    const edgeLines = new THREE.LineSegments(sharedEdgesGeo, edgeMaterial)
    edgeLines.scale.setScalar(1.015)
    nodeGroup.add(edgeLines)

    root.add(nodeGroup)
    hitMeshes.push(hitMesh)
    nodes.push({
      member,
      index,
      isLead,
      accentColor: memberAccent,
      position: pos.clone(),
      group: nodeGroup,
      hitMesh,
      bodyMaterial,
      edgeMaterial,
      currentScale: 1,
      targetScale: 1,
    })
  })

  // 5. Network lines connecting neighbor cubes + crown rays
  const webGeo = trackGeo(buildNeighborWebGeometry(positions, 3))
  const webMat = trackMat(
    new THREE.LineBasicMaterial({
      color: initialPalette.wireColor,
      transparent: true,
      opacity: initialPalette.isDark ? 0.4 : 0.45,
      blending: initialBlend,
      depthWrite: false,
    }),
  )
  root.add(new THREE.LineSegments(webGeo, webMat))

  const crownRaysGeo = trackGeo(buildCrownRaysGeometry(positions))
  const crownRaysMat = trackMat(
    new THREE.LineBasicMaterial({
      color: initialPalette.crownColor,
      transparent: true,
      opacity: initialPalette.isDark ? 0.45 : 0.5,
      blending: initialBlend,
      depthWrite: false,
    }),
  )
  root.add(new THREE.LineSegments(crownRaysGeo, crownRaysMat))

  // 6. Single reusable reactive link from Kor (0,0,0) to hovered/selected cube (0 extra draw calls when idle)
  const activeLinkGeo = trackGeo(new THREE.BufferGeometry())
  const activeLinkPositions = new Float32Array(6)
  const activeLinkAttr = new THREE.BufferAttribute(activeLinkPositions, 3)
  activeLinkGeo.setAttribute('position', activeLinkAttr)
  const activeLinkMat = trackMat(
    new THREE.LineBasicMaterial({
      color: initialPalette.wireColor,
      transparent: true,
      opacity: 0.85,
      blending: initialBlend,
      depthWrite: false,
    }),
  )
  const activeLink = new THREE.Line(activeLinkGeo, activeLinkMat)
  activeLink.visible = false
  activeLink.frustumCulled = false
  root.add(activeLink)

  let currentIsDark = initialPalette.isDark
  let lastActiveLinkIdx: number | null = null

  const applyTheme = (palette: SceneThemePalette) => {
    currentIsDark = palette.isDark
    const blend = palette.isDark ? THREE.AdditiveBlending : THREE.NormalBlending

    outerWireMat.color.copy(palette.wireColor)
    outerWireMat.opacity = palette.isDark ? 0.16 : 0.24
    outerWireMat.blending = blend
    outerWireMat.needsUpdate = true

    shellMat.color.copy(palette.primary)
    shellMat.opacity = palette.isDark ? 0.05 : 0.045

    orbitRingMatA.color.copy(palette.wireColor)
    orbitRingMatA.opacity = palette.isDark ? 0.22 : 0.28
    orbitRingMatA.blending = blend
    orbitRingMatA.needsUpdate = true

    orbitRingMatB.color.copy(palette.crownColor)
    orbitRingMatB.opacity = palette.isDark ? 0.16 : 0.22
    orbitRingMatB.blending = blend
    orbitRingMatB.needsUpdate = true

    outerBeamMat.color.copy(palette.beamColor)
    outerBeamMat.blending = blend
    outerBeamMat.needsUpdate = true

    innerBeamMat.color.copy(palette.wireColor)
    innerBeamMat.blending = blend
    innerBeamMat.needsUpdate = true

    baseMat.color.copy(palette.pedestalColor)
    emitterRingMat.color.copy(palette.text)
    emitterCoreMat.color.copy(palette.wireColor)

    crownMat.color.copy(palette.crownColor)
    crownMat.blending = blend
    crownMat.needsUpdate = true
    crownCoreMat.color.copy(palette.crownColor)
    crownCoreMat.blending = blend
    crownCoreMat.needsUpdate = true

    particleMat.color.copy(palette.wireColor)
    particleMat.opacity = palette.isDark ? 0.85 : 0.68
    particleMat.blending = blend
    particleMat.needsUpdate = true

    webMat.color.copy(palette.wireColor)
    webMat.opacity = palette.isDark ? 0.4 : 0.45
    webMat.blending = blend
    webMat.needsUpdate = true

    crownRaysMat.color.copy(palette.crownColor)
    crownRaysMat.opacity = palette.isDark ? 0.45 : 0.5
    crownRaysMat.blending = blend
    crownRaysMat.needsUpdate = true

    activeLinkMat.blending = blend
    activeLinkMat.needsUpdate = true

    for (const node of nodes) {
      node.bodyMaterial.opacity = palette.isDark ? 0.26 : 0.32
    }
  }

  const update = (
    deltaTime: number,
    elapsed: number,
    hoveredIndex: number | null,
    selectedIndex: number | null,
    reducedMotion: boolean,
  ) => {
    const damp = 1 - Math.exp(-10 * deltaTime)

    for (const node of nodes) {
      const isSelected = selectedIndex === node.index
      const isHovered = hoveredIndex === node.index

      node.targetScale = isSelected ? 1.24 : isHovered ? 1.15 : 1.0
      node.currentScale = THREE.MathUtils.lerp(node.currentScale, node.targetScale, damp)
      node.group.scale.setScalar(node.currentScale)

      const baseEmissive = currentIsDark ? 0.35 : 0.22
      const targetEmissive = isSelected ? baseEmissive + 0.48 : isHovered ? baseEmissive + 0.28 : baseEmissive
      node.bodyMaterial.emissiveIntensity = THREE.MathUtils.lerp(
        node.bodyMaterial.emissiveIntensity,
        targetEmissive,
        damp,
      )
      node.edgeMaterial.opacity = isSelected || isHovered ? 1.0 : 0.86

      if (!reducedMotion && !isSelected) {
        const bob = Math.sin(elapsed * 1.4 + node.index * 1.3) * 0.045
        node.group.position.copy(node.position)
        node.group.position.y += bob
      } else {
        node.group.position.copy(node.position)
      }
    }

    // Reactive connection from Kor to hovered or selected cube
    const activeIdx = selectedIndex ?? hoveredIndex
    if (activeIdx !== null && nodes[activeIdx]) {
      const targetNode = nodes[activeIdx]
      activeLink.visible = true
      activeLinkAttr.setXYZ(1, targetNode.group.position.x, targetNode.group.position.y, targetNode.group.position.z)
      activeLinkAttr.needsUpdate = true
      if (lastActiveLinkIdx !== activeIdx) {
        lastActiveLinkIdx = activeIdx
        activeLinkMat.color.copy(targetNode.accentColor)
      }
    } else {
      activeLink.visible = false
      lastActiveLinkIdx = null
    }

    if (!reducedMotion) {
      // Subtle orbital ring drift & beam/pedestal breathing (zero extra draw calls)
      orbitRingA.rotation.y = elapsed * 0.08
      orbitRingB.rotation.y = -elapsed * 0.06
      crownGroup.rotation.y = elapsed * 0.9

      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 1.6)
      outerBeamMat.opacity = (currentIsDark ? 0.21 : 0.16) + pulse * 0.06
      innerBeamMat.opacity = (currentIsDark ? 0.12 : 0.1) + pulse * 0.04
      emitterCoreMat.opacity = 0.78 + pulse * 0.22

      const posAttr = particleGeo.attributes.position as THREE.BufferAttribute
      const minY = -SPHERE_RADIUS
      const maxY = SPHERE_RADIUS
      for (let i = 0; i < particleCount; i++) {
        let py = posAttr.getY(i) + particleSpeeds[i] * deltaTime
        if (py > maxY) py = minY
        posAttr.setY(i, py)
      }
      posAttr.needsUpdate = true
    }
  }

  const dispose = () => {
    disposed = true
    geometries.forEach((g) => g.dispose())
    materials.forEach((m) => m.dispose())
    textures.forEach((t) => t.dispose())
  }

  return { root, nodes, hitMeshes, applyTheme, update, dispose }
}
