import * as THREE from 'three'
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

export type CameraState = 'IDLE' | 'FOCUS_TRANSITION' | 'FOCUSED' | 'RETURN_TRANSITION'

export interface CameraController {
  readonly state: CameraState
  focusOn: (worldPos: THREE.Vector3, isMobile: boolean, reducedMotion: boolean) => void
  returnToIdle: (reducedMotion: boolean) => void
  update: (deltaTime: number, reducedMotion: boolean) => void
  setDefaultHome: (pos: THREE.Vector3) => void
}

const EPSILON = 0.025
const TRANSITION_SPEED = 5.5

export function createCameraController(
  camera: THREE.PerspectiveCamera,
  controls: OrbitControls,
  initialPosition: THREE.Vector3,
): CameraController {
  let state: CameraState = 'IDLE'

  const defaultHomePos = initialPosition.clone()
  const savedCameraPos = initialPosition.clone()
  const savedTarget = new THREE.Vector3(0, 0, 0)

  const goalCameraPos = initialPosition.clone()
  const goalTarget = new THREE.Vector3(0, 0, 0)

  const radialDir = new THREE.Vector3()
  const rightDir = new THREE.Vector3()
  const worldUp = new THREE.Vector3(0, 1, 0)

  const setDefaultHome = (pos: THREE.Vector3) => {
    defaultHomePos.copy(pos)
    if (state === 'IDLE') {
      savedCameraPos.copy(pos)
    }
  }

  const focusOn = (worldPos: THREE.Vector3, isMobile: boolean, reducedMotion: boolean) => {
    // Only snapshot the user's free-orbit viewpoint when leaving IDLE
    if (state === 'IDLE') {
      savedCameraPos.copy(camera.position)
      savedTarget.copy(controls.target)
    }

    radialDir.copy(worldPos)
    if (radialDir.lengthSq() < 0.0001) {
      radialDir.set(0, 0, 1)
    } else {
      radialDir.normalize()
    }

    const focusDistance = isMobile ? 3.25 : 2.85
    goalCameraPos.copy(worldPos).addScaledVector(radialDir, focusDistance)
    goalTarget.copy(worldPos)

    if (isMobile) {
      // Shift target slightly downward so the focused cube sits neatly above the bottom sheet
      goalTarget.y -= 0.48
      goalCameraPos.y -= 0.15
    } else {
      // Shift target slightly to camera-right so the cube frames to the left,
      // leaving clean open space to the right for the floating info card
      rightDir.crossVectors(worldUp, radialDir)
      if (rightDir.lengthSq() > 0.0001) {
        rightDir.normalize()
        goalTarget.addScaledVector(rightDir, 0.72)
        goalCameraPos.addScaledVector(rightDir, 0.35)
      }
    }

    controls.autoRotate = false
    controls.enabled = false

    if (reducedMotion) {
      camera.position.copy(goalCameraPos)
      controls.target.copy(goalTarget)
      camera.lookAt(goalTarget)
      state = 'FOCUSED'
      return
    }

    state = 'FOCUS_TRANSITION'
  }

  const returnToIdle = (reducedMotion: boolean) => {
    if (state === 'IDLE') return

    goalCameraPos.copy(savedCameraPos.lengthSq() > 0.1 ? savedCameraPos : defaultHomePos)
    goalTarget.copy(savedTarget)

    controls.autoRotate = false
    controls.enabled = false

    if (reducedMotion) {
      camera.position.copy(goalCameraPos)
      controls.target.copy(goalTarget)
      controls.enabled = true
      controls.autoRotate = false
      controls.update()
      state = 'IDLE'
      return
    }

    state = 'RETURN_TRANSITION'
  }

  const update = (deltaTime: number, reducedMotion: boolean) => {
    if (state === 'IDLE') {
      controls.autoRotate = !reducedMotion
      controls.update()
      return
    }

    if (state === 'FOCUSED') {
      camera.lookAt(goalTarget)
      return
    }

    const alpha = 1 - Math.exp(-TRANSITION_SPEED * deltaTime)
    camera.position.lerp(goalCameraPos, alpha)
    controls.target.lerp(goalTarget, alpha)
    camera.lookAt(controls.target)

    const posDist = camera.position.distanceTo(goalCameraPos)
    const targetDist = controls.target.distanceTo(goalTarget)

    if (posDist < EPSILON && targetDist < EPSILON) {
      camera.position.copy(goalCameraPos)
      controls.target.copy(goalTarget)
      camera.lookAt(goalTarget)

      if (state === 'FOCUS_TRANSITION') {
        state = 'FOCUSED'
      } else if (state === 'RETURN_TRANSITION') {
        state = 'IDLE'
        controls.enabled = true
        controls.autoRotate = !reducedMotion
        controls.update()
      }
    }
  }

  return {
    get state() {
      return state
    },
    focusOn,
    returnToIdle,
    update,
    setDefaultHome,
  }
}
