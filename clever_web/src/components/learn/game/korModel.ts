import * as THREE from 'three'

/**
 * Kor (Cleverkor) en versión "personaje de mapa": el mismo diseño que CleverkorMascot3D
 * (casco blanco, visor con la cara, orejeras, antenas, micrófono, pecho con la K)
 * pero armado como un THREE.Group que se puede mover por el mundo y animar al caminar.
 * Mira hacia +Z. Mide ~3.6 unidades: escálalo desde afuera.
 */
export interface KorRig {
  root: THREE.Group
  body: THREE.Group
  head: THREE.Group
  leftArm: THREE.Group
  rightArm: THREE.Group
  leftLeg: THREE.Group
  rightLeg: THREE.Group
  leftAntenna: THREE.Mesh
  rightAntenna: THREE.Mesh
  /** Dibuja la cara. blink: 1 abierto, 0 cerrado. happy: ojos felices (al ganar). */
  setFace: (blink: number, happy?: boolean) => void
  dispose: () => void
}

export const buildKor = (): KorRig => {
  const disposables: { dispose: () => void }[] = []
  const track = <T extends { dispose: () => void }>(item: T) => {
    disposables.push(item)
    return item
  }

  const root = new THREE.Group()
  const character = new THREE.Group()
  // Los pies quedan en y = 0 del root
  character.position.y = 1.92
  root.add(character)

  const whiteMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 }))
  const darkMat = track(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 }))
  const cyanMat = track(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }))

  const faceCanvas = document.createElement('canvas')
  faceCanvas.width = 512
  faceCanvas.height = 512
  const ctx = faceCanvas.getContext('2d')!
  const faceTexture = track(new THREE.CanvasTexture(faceCanvas))
  faceTexture.colorSpace = THREE.SRGBColorSpace

  const setFace = (blink: number, happy = false) => {
    ctx.fillStyle = '#0b101d'
    ctx.fillRect(0, 0, 512, 512)
    ctx.fillStyle = '#ffffff'
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 18
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    if (happy) {
      // ojos de "^ ^"
      ctx.beginPath()
      ctx.moveTo(120, 245)
      ctx.lineTo(165, 200)
      ctx.lineTo(210, 245)
      ctx.moveTo(302, 245)
      ctx.lineTo(347, 200)
      ctx.lineTo(392, 245)
      ctx.stroke()
    } else {
      const h = 75 * blink
      if (h > 8) {
        ctx.save()
        ctx.translate(165, 228)
        ctx.rotate(-0.08)
        ctx.beginPath()
        ctx.ellipse(0, 0, 34, h, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      } else {
        ctx.beginPath()
        ctx.moveTo(130, 228)
        ctx.lineTo(200, 228)
        ctx.stroke()
      }
      // el ojo de "mayor que", seña de Kor
      ctx.beginPath()
      ctx.moveTo(360, 198)
      ctx.lineTo(308, 228)
      ctx.lineTo(360, 258)
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.arc(256, 265, 48, 0.12 * Math.PI, 0.88 * Math.PI, false)
    ctx.closePath()
    ctx.fill()
    faceTexture.needsUpdate = true
  }
  setFace(1)

  // --- Cabeza ---
  const head = new THREE.Group()
  head.position.set(0, 0.48, 0)
  character.add(head)

  const helmet = new THREE.Mesh(track(new THREE.SphereGeometry(1, 32, 24)), whiteMat)
  helmet.scale.set(1.16, 0.96, 1)
  head.add(helmet)

  const visorGeo = track(new THREE.SphereGeometry(0.88, 32, 24))
  const vPos = visorGeo.attributes.position
  const vUv = visorGeo.attributes.uv
  for (let i = 0; i < vPos.count; i++) vUv.setXY(i, (vPos.getX(i) / 0.88) * 0.46 + 0.5, (vPos.getY(i) / 0.88) * 0.46 + 0.5)
  vUv.needsUpdate = true
  const visorMat = track(new THREE.MeshBasicMaterial({ map: faceTexture }))
  const visor = new THREE.Mesh(visorGeo, visorMat)
  visor.position.set(0, -0.02, 0.38)
  visor.scale.set(1.1, 0.9, 0.82)
  head.add(visor)

  const rim = new THREE.Mesh(track(new THREE.TorusGeometry(0.85, 0.08, 14, 40)), darkMat)
  rim.position.set(0, -0.02, 0.44)
  rim.scale.set(1.12, 0.92, 0.4)
  head.add(rim)

  const earOuterGeo = track(new THREE.CylinderGeometry(0.25, 0.25, 0.16, 20))
  const earInnerGeo = track(new THREE.CylinderGeometry(0.16, 0.16, 0.18, 20))
  ;[-1, 1].forEach((side) => {
    const ear = new THREE.Group()
    ear.position.set(1.18 * side, 0.02, 0.05)
    const outer = new THREE.Mesh(earOuterGeo, darkMat)
    outer.rotation.z = Math.PI / 2
    const inner = new THREE.Mesh(earInnerGeo, whiteMat)
    inner.rotation.z = Math.PI / 2
    ear.add(outer, inner)
    head.add(ear)
  })

  const antennaGeo = track(new THREE.CapsuleGeometry(0.07, 0.44, 8, 12))
  const leftAntenna = new THREE.Mesh(antennaGeo, darkMat)
  leftAntenna.position.set(-1.02, 0.7, 0.04)
  leftAntenna.rotation.z = 0.12
  const rightAntenna = new THREE.Mesh(antennaGeo, darkMat)
  rightAntenna.position.set(1.02, 0.7, 0.04)
  rightAntenna.rotation.z = -0.12
  head.add(leftAntenna, rightAntenna)

  const micCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.16, -0.08, 0.15),
    new THREE.Vector3(0.98, -0.3, 0.55),
    new THREE.Vector3(0.72, -0.4, 0.82),
    new THREE.Vector3(0.44, -0.36, 0.88),
  ])
  head.add(new THREE.Mesh(track(new THREE.TubeGeometry(micCurve, 16, 0.035, 8, false)), darkMat))
  const micLed = new THREE.Mesh(track(new THREE.SphereGeometry(0.05, 10, 10)), cyanMat)
  micLed.position.set(0.44, -0.36, 0.9)
  head.add(micLed)

  const neck = new THREE.Mesh(track(new THREE.CylinderGeometry(0.4, 0.44, 0.18, 20)), darkMat)
  neck.position.set(0, -0.4, 0)
  character.add(neck)

  // --- Cuerpo ---
  const body = new THREE.Group()
  body.position.set(0, -0.92, 0)
  character.add(body)

  const torso = new THREE.Mesh(track(new THREE.SphereGeometry(0.68, 24, 20)), whiteMat)
  torso.scale.set(0.98, 0.9, 0.82)
  body.add(torso)

  const badgeCanvas = document.createElement('canvas')
  badgeCanvas.width = 256
  badgeCanvas.height = 180
  const bctx = badgeCanvas.getContext('2d')!
  bctx.fillStyle = '#0f172a'
  bctx.beginPath()
  bctx.roundRect(16, 16, 224, 148, 28)
  bctx.fill()
  bctx.strokeStyle = '#38bdf8'
  bctx.lineWidth = 18
  bctx.lineCap = 'round'
  bctx.lineJoin = 'round'
  bctx.beginPath()
  bctx.moveTo(90, 48)
  bctx.lineTo(90, 132)
  bctx.moveTo(165, 54)
  bctx.lineTo(95, 90)
  bctx.lineTo(168, 126)
  bctx.stroke()
  const badgeTexture = track(new THREE.CanvasTexture(badgeCanvas))
  badgeTexture.colorSpace = THREE.SRGBColorSpace
  const badge = new THREE.Mesh(track(new THREE.PlaneGeometry(0.42, 0.28)), track(new THREE.MeshBasicMaterial({ map: badgeTexture, transparent: true })))
  badge.position.set(0, 0.05, 0.54)
  body.add(badge)

  const belt = new THREE.Mesh(track(new THREE.TorusGeometry(0.56, 0.045, 10, 32)), darkMat)
  belt.rotation.x = Math.PI / 2
  belt.position.y = -0.42
  body.add(belt)

  // Brazos: el pivote está en el hombro y el brazo cuelga hacia abajo, así se balancean al caminar
  const armGeo = track(new THREE.CapsuleGeometry(0.13, 0.3, 8, 12))
  const gloveGeo = track(new THREE.SphereGeometry(0.18, 16, 14))
  const cuffGeo = track(new THREE.TorusGeometry(0.14, 0.03, 8, 18))
  const makeArm = (side: number) => {
    const arm = new THREE.Group()
    arm.position.set(0.6 * side, 0.18, 0.02)
    const upper = new THREE.Mesh(armGeo, whiteMat)
    upper.position.set(0.1 * side, -0.2, 0)
    upper.rotation.z = 0.35 * side
    const cuff = new THREE.Mesh(cuffGeo, darkMat)
    cuff.position.set(0.17 * side, -0.36, 0)
    cuff.rotation.x = Math.PI / 2
    const glove = new THREE.Mesh(gloveGeo, whiteMat)
    glove.position.set(0.2 * side, -0.46, 0.02)
    arm.add(upper, cuff, glove)
    body.add(arm)
    return arm
  }
  const leftArm = makeArm(-1)
  const rightArm = makeArm(1)

  const legGeo = track(new THREE.CapsuleGeometry(0.14, 0.24, 8, 12))
  const bootGeo = track(new THREE.SphereGeometry(0.2, 16, 14))
  const makeLeg = (side: number) => {
    const leg = new THREE.Group()
    leg.position.set(0.28 * side, -0.58, 0.02)
    const mesh = new THREE.Mesh(legGeo, whiteMat)
    mesh.position.y = -0.12
    const boot = new THREE.Mesh(bootGeo, darkMat)
    boot.position.set(0, -0.26, 0.08)
    boot.scale.set(0.9, 0.72, 1.3)
    leg.add(mesh, boot)
    body.add(leg)
    return leg
  }
  const leftLeg = makeLeg(-1)
  const rightLeg = makeLeg(1)

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) obj.castShadow = true
  })

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    leftAntenna,
    rightAntenna,
    setFace,
    dispose: () => disposables.forEach((item) => item.dispose()),
  }
}
