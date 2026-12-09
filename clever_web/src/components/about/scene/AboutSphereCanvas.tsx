import React, { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { TeamMember } from '../types'
import { createCameraController, type CameraController } from './cameraController'
import { createConstellation, type ConstellationHandle } from './constellationBuilder'
import { createKorHead, type KorHeadHandle } from './korHeadBuilder'
import { readSceneThemePalette } from './sceneTheme'

export interface AboutSphereCanvasProps {
  members: TeamMember[]
  leadSlug: string
  themeKey: string
  selectedIndex: number | null
  isMobile: boolean
  reducedMotion: boolean
  cardRef: React.RefObject<HTMLDivElement | null>
  tooltipRef: React.RefObject<HTMLDivElement | null>
  labelRefs: React.RefObject<(HTMLSpanElement | null)[]>
  onSelect: (index: number | null) => void
  onHover: (index: number | null) => void
  onWebGLUnavailable: () => void
}

const CLICK_DRAG_THRESHOLD_PX = 6

function computeHomeDistance(width: number, height: number): number {
  const aspect = Math.max(width / Math.max(height, 1), 0.5)
  if (aspect < 0.85) return 14.2
  if (aspect < 1.15) return 12.2
  return 10.8
}

/**
 * Positions an HTML overlay element directly in DOM via translate3d (zero React re-renders per frame).
 */
function placeFloatingElement(
  el: HTMLDivElement,
  worldPos: THREE.Vector3,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number,
  mode: 'card' | 'tooltip',
  tempVec: THREE.Vector3,
): void {
  tempVec.copy(worldPos).project(camera)

  if (tempVec.z > 1 || tempVec.z < -1) {
    el.style.opacity = '0'
    el.style.pointerEvents = 'none'
    return
  }

  const px = (tempVec.x * 0.5 + 0.5) * width
  const py = (-tempVec.y * 0.5 + 0.5) * height

  const elW = el.offsetWidth || (mode === 'card' ? 320 : 160)
  const elH = el.offsetHeight || (mode === 'card' ? 280 : 40)
  const marginLeft = width >= 768 ? 248 : 20
  const marginRight = 20
  const marginTop = 24
  const marginBottom = 24

  let left: number
  let top: number

  if (mode === 'tooltip') {
    left = px - elW / 2
    top = py - elH - 22
    if (top < marginTop) {
      top = py + 22
    }
    left = THREE.MathUtils.clamp(left, marginLeft, Math.max(marginLeft, width - elW - marginRight))
    top = THREE.MathUtils.clamp(top, marginTop, Math.max(marginTop, height - elH - marginBottom))
  } else {
    // Compute apparent screen radius of the focused cube so the card always sits clearly beside it
    const distToCam = Math.max(camera.position.distanceTo(worldPos), 0.5)
    const vFovRad = THREE.MathUtils.degToRad(camera.fov)
    const cubeScreenRadius = (0.55 / (distToCam * Math.tan(vFovRad * 0.5))) * (height * 0.5)
    const gap = Math.max(110, Math.round(cubeScreenRadius + 28))

    top = THREE.MathUtils.clamp(py - elH / 2, marginTop, Math.max(marginTop, height - elH - marginBottom))

    if (px + gap + elW + marginRight <= width) {
      // Place cleanly to the right of the cube
      left = px + gap
    } else if (px - gap - elW >= marginLeft) {
      // Place cleanly to the left of the cube
      left = px - gap - elW
    } else {
      // Fallback: pick whichever side has more room without overlapping the cube
      const rightSpace = width - marginRight - (px + gap)
      const leftSpace = px - gap - marginLeft
      left = rightSpace >= leftSpace ? Math.max(px + gap, width - elW - marginRight) : Math.min(px - gap - elW, marginLeft)
      left = THREE.MathUtils.clamp(left, marginLeft, Math.max(marginLeft, width - elW - marginRight))
    }
  }

  el.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`
  el.style.opacity = '1'
  el.style.pointerEvents = mode === 'card' ? 'auto' : 'none'
}

export const AboutSphereCanvas: React.FC<AboutSphereCanvasProps> = ({
  members,
  leadSlug,
  themeKey,
  selectedIndex,
  isMobile,
  reducedMotion,
  cardRef,
  tooltipRef,
  labelRefs,
  onSelect,
  onHover,
  onWebGLUnavailable,
}) => {
  const containerRef = useRef<HTMLDivElement>(null)

  const selectedIndexRef = useRef<number | null>(selectedIndex)
  const hoveredIndexRef = useRef<number | null>(null)
  const isMobileRef = useRef(isMobile)
  const reducedMotionRef = useRef(reducedMotion)
  const onSelectRef = useRef(onSelect)
  const onHoverRef = useRef(onHover)
  const onWebGLUnavailableRef = useRef(onWebGLUnavailable)

  useEffect(() => {
    selectedIndexRef.current = selectedIndex
    isMobileRef.current = isMobile
    reducedMotionRef.current = reducedMotion
    onSelectRef.current = onSelect
    onHoverRef.current = onHover
    onWebGLUnavailableRef.current = onWebGLUnavailable
  }, [selectedIndex, isMobile, reducedMotion, onSelect, onHover, onWebGLUnavailable])

  const controllerRef = useRef<CameraController | null>(null)
  const constellationRef = useRef<ConstellationHandle | null>(null)
  const korHeadRef = useRef<KorHeadHandle | null>(null)
  const lightsRef = useRef<{
    ambient: THREE.AmbientLight
    key: THREE.DirectionalLight
    rim: THREE.DirectionalLight
  } | null>(null)

  // Live-update 3D colors whenever user theme or accent color changes (zero scene teardown)
  useEffect(() => {
    const syncTheme = () => {
      const palette = readSceneThemePalette()
      korHeadRef.current?.applyTheme(palette)
      constellationRef.current?.applyTheme(palette)
      const lights = lightsRef.current
      if (lights) {
        lights.ambient.intensity = palette.isDark ? 1.35 : 1.75
        lights.key.color.copy(palette.primary).lerp(new THREE.Color('#ffffff'), 0.65)
        lights.rim.color.copy(palette.crownColor)
      }
    }

    // Run after PlatformContext's attribute effect commits to documentElement
    const raf = window.requestAnimationFrame(syncTheme)
    return () => window.cancelAnimationFrame(raf)
  }, [themeKey])

  // Trigger camera transitions whenever selectedIndex changes
  useEffect(() => {
    const controller = controllerRef.current
    const constellation = constellationRef.current
    if (!controller || !constellation) return

    if (selectedIndex === null) {
      controller.returnToIdle(reducedMotionRef.current)
      return
    }

    const node = constellation.nodes[selectedIndex]
    if (!node) return

    const worldPos = new THREE.Vector3()
    node.group.getWorldPosition(worldPos)
    controller.focusOn(worldPos, isMobileRef.current, reducedMotionRef.current)
  }, [selectedIndex])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let width = container.clientWidth || window.innerWidth
    let height = container.clientHeight || window.innerHeight

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      })
    } catch {
      onWebGLUnavailableRef.current()
      return
    }

    const canvas = renderer.domElement
    canvas.style.display = 'block'
    canvas.style.width = '100%'
    canvas.style.height = '100%'
    canvas.style.touchAction = 'none'
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobileRef.current ? 1.5 : 2))
    renderer.setSize(width, height, false)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    container.appendChild(canvas)

    const scene = new THREE.Scene()
    const initialPalette = readSceneThemePalette()

    const camera = new THREE.PerspectiveCamera(42, width / Math.max(height, 1), 0.1, 100)
    const homeDist = computeHomeDistance(width, height)
    const initialCamPos = new THREE.Vector3(0, 0.75, homeDist)
    camera.position.copy(initialCamPos)

    const controls = new OrbitControls(camera, canvas)
    controls.enableDamping = true
    controls.dampingFactor = 0.06
    controls.enablePan = false
    controls.minDistance = 6.2
    controls.maxDistance = 17.5
    controls.autoRotate = !reducedMotionRef.current
    controls.autoRotateSpeed = 0.55
    controls.target.set(0, 0, 0)
    controls.update()

    const ambientLight = new THREE.AmbientLight(0xffffff, initialPalette.isDark ? 1.35 : 1.75)
    scene.add(ambientLight)

    const keyLight = new THREE.DirectionalLight(
      initialPalette.primary.clone().lerp(new THREE.Color('#ffffff'), 0.65),
      1.45,
    )
    keyLight.position.set(6, 8, 7)
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight(initialPalette.crownColor, 0.75)
    rimLight.position.set(-6, 3, -5)
    scene.add(rimLight)

    lightsRef.current = { ambient: ambientLight, key: keyLight, rim: rimLight }

    const korHead = createKorHead(initialPalette)
    scene.add(korHead.group)
    korHeadRef.current = korHead

    const constellation = createConstellation(members, leadSlug, isMobileRef.current, initialPalette)
    scene.add(constellation.root)
    constellationRef.current = constellation

    const cameraController = createCameraController(camera, controls, initialCamPos)
    controllerRef.current = cameraController

    if (selectedIndexRef.current !== null) {
      const node = constellation.nodes[selectedIndexRef.current]
      if (node) {
        const wPos = new THREE.Vector3()
        node.group.getWorldPosition(wPos)
        cameraController.focusOn(wPos, isMobileRef.current, true)
      }
    }

    // Also watch data-theme / style attribute mutations directly on <html>
    const themeObserver = new MutationObserver(() => {
      const palette = readSceneThemePalette()
      korHead.applyTheme(palette)
      constellation.applyTheme(palette)
      ambientLight.intensity = palette.isDark ? 1.35 : 1.75
      keyLight.color.copy(palette.primary).lerp(new THREE.Color('#ffffff'), 0.65)
      rimLight.color.copy(palette.crownColor)
    })
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'style'],
    })

    const raycaster = new THREE.Raycaster()
    const pointerNdc = new THREE.Vector2(-99, -99)
    let pointerDirty = false
    let pointerInside = false
    let pointerDownPos: { x: number; y: number } | null = null

    const updatePointerNdc = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1
    }

    const pickMemberIndex = (): number | null => {
      raycaster.setFromCamera(pointerNdc, camera)
      const hits = raycaster.intersectObjects(constellation.hitMeshes, false)
      if (hits.length === 0) return null
      const idx = hits[0].object.userData?.memberIndex
      return typeof idx === 'number' ? idx : null
    }

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      pointerInside = true
      updatePointerNdc(e.clientX, e.clientY)
      pointerDirty = true
    }

    const onPointerLeave = () => {
      pointerInside = false
      pointerDirty = false
      if (hoveredIndexRef.current !== null) {
        hoveredIndexRef.current = null
        canvas.style.cursor = 'grab'
        onHoverRef.current(null)
      }
    }

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY }
      if (e.pointerType !== 'touch' && hoveredIndexRef.current === null) {
        canvas.style.cursor = 'grabbing'
      }
    }

    const onPointerUp = (e: PointerEvent) => {
      if (!pointerDownPos) return
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y)
      pointerDownPos = null

      if (dist >= CLICK_DRAG_THRESHOLD_PX) {
        if (e.pointerType !== 'touch') {
          canvas.style.cursor = hoveredIndexRef.current !== null ? 'pointer' : 'grab'
        }
        return
      }

      updatePointerNdc(e.clientX, e.clientY)
      const hitIdx = pickMemberIndex()
      if (hitIdx !== null) {
        onSelectRef.current(hitIdx)
      } else if (selectedIndexRef.current !== null) {
        onSelectRef.current(null)
      }
    }

    const onContextLost = (e: Event) => {
      e.preventDefault()
      onWebGLUnavailableRef.current()
    }

    canvas.style.cursor = 'grab'
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerleave', onPointerLeave)
    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointerup', onPointerUp)
    canvas.addEventListener('webglcontextlost', onContextLost)

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      const nextW = Math.max(Math.round(entry.contentRect.width), 1)
      const nextH = Math.max(Math.round(entry.contentRect.height), 1)
      if (nextW === width && nextH === height) return
      width = nextW
      height = nextH
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobileRef.current ? 1.5 : 2))
      renderer.setSize(width, height, false)

      const updatedHome = new THREE.Vector3(0, 0.75, computeHomeDistance(width, height))
      cameraController.setDefaultHome(updatedHome)
    })
    resizeObserver.observe(container)

    let rafId = 0
    let lastTime = performance.now()
    let elapsed = 0
    const tempWorldPos = new THREE.Vector3()
    const tempProjVec = new THREE.Vector3()

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate)

      const deltaTime = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now
      elapsed += deltaTime

      const reduced = reducedMotionRef.current

      cameraController.update(deltaTime, reduced)
      korHead.update(elapsed, reduced)
      constellation.update(deltaTime, elapsed, hoveredIndexRef.current, selectedIndexRef.current, reduced)

      if (pointerDirty && pointerInside) {
        pointerDirty = false
        const hit = pickMemberIndex()
        if (hit !== hoveredIndexRef.current) {
          hoveredIndexRef.current = hit
          canvas.style.cursor = hit !== null ? 'pointer' : 'grab'
          onHoverRef.current(hit)
        }
      }

      renderer.render(scene, camera)

      const selIdx = selectedIndexRef.current
      const cardEl = cardRef.current
      if (cardEl && !isMobileRef.current) {
        if (selIdx !== null && constellation.nodes[selIdx]) {
          constellation.nodes[selIdx].group.getWorldPosition(tempWorldPos)
          placeFloatingElement(cardEl, tempWorldPos, camera, width, height, 'card', tempProjVec)
        } else {
          cardEl.style.opacity = '0'
          cardEl.style.pointerEvents = 'none'
        }
      }

      const tipEl = tooltipRef.current
      const hovIdx = hoveredIndexRef.current
      if (tipEl && !isMobileRef.current) {
        if (hovIdx !== null && hovIdx !== selIdx && constellation.nodes[hovIdx]) {
          constellation.nodes[hovIdx].group.getWorldPosition(tempWorldPos)
          placeFloatingElement(tipEl, tempWorldPos, camera, width, height, 'tooltip', tempProjVec)
        } else {
          tipEl.style.opacity = '0'
        }
      }

      // Project subtle first-name labels below each cube with depth attenuation (0 React re-renders)
      const labels = labelRefs.current
      if (labels) {
        const camCenterDist = camera.position.length()
        const sidebarClearX = width >= 768 ? 244 : 62
        for (let i = 0; i < constellation.nodes.length; i++) {
          const labelEl = labels[i]
          if (!labelEl) continue

          // Hide all labels while a member is focused (floating card already shows full info)
          if (selIdx !== null || hovIdx === i) {
            labelEl.style.opacity = '0'
            continue
          }

          const node = constellation.nodes[i]
          node.group.getWorldPosition(tempWorldPos)
          const nodeCamDist = camera.position.distanceTo(tempWorldPos)

          tempProjVec.copy(tempWorldPos).project(camera)
          if (tempProjVec.z > 1 || tempProjVec.z < -1) {
            labelEl.style.opacity = '0'
            continue
          }

          const px = (tempProjVec.x * 0.5 + 0.5) * width
          const py = (-tempProjVec.y * 0.5 + 0.5) * height + 30

          if (px < sidebarClearX || px > width - 24 || py < 16 || py > height - 16) {
            labelEl.style.opacity = '0'
            continue
          }

          // Front hemisphere (closer than sphere center) = full crispness; back hemisphere = softly faded
          const depthRatio = THREE.MathUtils.clamp(
            (camCenterDist + 3.4 - nodeCamDist) / 6.8,
            0,
            1,
          )
          const opacity = 0.24 + depthRatio * 0.72
          const scale = 0.88 + depthRatio * 0.12

          labelEl.style.transform = `translate3d(${Math.round(px)}px, ${Math.round(py)}px, 0) translate(-50%, 0) scale(${scale.toFixed(3)})`
          labelEl.style.opacity = opacity.toFixed(2)
        }
      }
    }

    rafId = window.requestAnimationFrame(animate)

    return () => {
      window.cancelAnimationFrame(rafId)
      themeObserver.disconnect()
      resizeObserver.disconnect()
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerleave', onPointerLeave)
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('webglcontextlost', onContextLost)

      controls.dispose()
      korHead.dispose()
      constellation.dispose()
      renderer.dispose()

      controllerRef.current = null
      constellationRef.current = null
      korHeadRef.current = null
      lightsRef.current = null

      if (canvas.parentNode === container) {
        container.removeChild(canvas)
      }
    }
  }, [members, leadSlug, cardRef, tooltipRef, labelRefs])

  return (
    <div
      ref={containerRef}
      className="ab-canvas-host"
      role="application"
      aria-label="Esfera interactiva 3D del equipo de Cleverkor. Usa el ratón o el dedo para rotar y selecciona un cubo para ver el perfil."
    />
  )
}
