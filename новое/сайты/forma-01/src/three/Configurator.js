import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import gsap from 'gsap'
import { buildAssembly } from './parts.js'
import { createCarbonTexture, createPalette, disposePalette } from './materials.js'

const PRESET_DIRECTIONS = {
  hero: [1, 0.52, 1.12],
  front: [0, 0.14, 1],
  side: [1, 0.14, 0.02],
  top: [0.001, 1, 0.02],
  detail: [0.72, 0.42, 0.62],
}

const CAMERA_MARGIN = 1.0

function fitDistance(size, direction, aspect, fov) {
  const forward = direction.clone().negate()
  const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), forward).normalize()
  const up = new THREE.Vector3().crossVectors(forward, right).normalize()
  const tanV = Math.tan((fov * Math.PI) / 360)
  const tanH = tanV * (aspect || 1)
  const half = size.clone().multiplyScalar(0.5)
  let distance = 0

  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const point = new THREE.Vector3(half.x * sx, half.y * sy, half.z * sz)
        const along = point.dot(direction)
        const horizontal = Math.abs(point.dot(right)) / tanH + along
        const vertical = Math.abs(point.dot(up)) / tanV + along
        distance = Math.max(distance, horizontal, vertical)
      }
    }
  }

  return distance * CAMERA_MARGIN
}

export class Configurator {
  constructor(canvas, container, { onMetrics } = {}) {
    this.canvas = canvas
    this.container = container
    this.onMetrics = onMetrics
    this.reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)

    this.scene = null
    this.camera = null
    this.renderer = null
    this.controls = null
    this.modelGroup = null
    this.assembly = null
    this.parts = []
    this.leaders = []
    this.palette = null
    this.frame = { center: new THREE.Vector3(0, 60, 0), radius: 160 }
    this.explodeProxy = { t: 0 }
    this.view = 'solid'
    this.userMoved = false
    this.disposed = false
    this.pointer = { x: 0, y: 0 }
    this.pointerTarget = { x: 0, y: 0 }
    this.raf = 0

    this.onPointerMove = this.onPointerMove.bind(this)
    this.tick = this.tick.bind(this)

    this.init()
    if (import.meta.env.DEV) window.__forma = this
  }

  init() {
    const width = this.container.clientWidth || 1
    const height = this.container.clientHeight || 1

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.setSize(width, height, false)
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 0.95
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap

    this.scene = new THREE.Scene()

    this.camera = new THREE.PerspectiveCamera(30, width / height, 1, 6000)
    this.camera.position.set(300, 220, 340)

    this.controls = new OrbitControls(this.camera, this.canvas)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.075
    this.controls.enablePan = false
    this.controls.rotateSpeed = 0.62
    this.controls.zoomSpeed = 0.7
    this.controls.minPolarAngle = 0.16
    this.controls.maxPolarAngle = Math.PI / 2 - 0.03
    this.controls.addEventListener('start', () => {
      this.userMoved = true
    })

    const pmrem = new THREE.PMREMGenerator(this.renderer)
    const room = new RoomEnvironment()
    this.environment = pmrem.fromScene(room, 0.04)
    this.scene.environment = this.environment.texture
    this.scene.environmentIntensity = 0.5
    room.dispose?.()
    pmrem.dispose()

    const key = new THREE.DirectionalLight(0xfff2e0, 1.55)
    key.position.set(260, 380, 220)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    key.shadow.camera.left = -340
    key.shadow.camera.right = 340
    key.shadow.camera.top = 340
    key.shadow.camera.bottom = -340
    key.shadow.camera.near = 10
    key.shadow.camera.far = 1400
    key.shadow.bias = -0.0006
    key.shadow.normalBias = 0.6
    this.key = key

    const fill = new THREE.DirectionalLight(0xdfe8ff, 0.6)
    fill.position.set(-300, 160, 140)

    const rim = new THREE.DirectionalLight(0xffffff, 1.1)
    rim.position.set(80, 180, -340)

    const ambient = new THREE.AmbientLight(0xffffff, 0.1)

    this.scene.add(key, key.target, fill, rim, ambient)

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(2600, 2600),
      new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.34 }),
    )
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -0.15
    floor.receiveShadow = true
    this.scene.add(floor)

    const grid = new THREE.GridHelper(720, 36, 0x3d3d36, 0x252523)
    grid.position.y = -0.6
    grid.material.transparent = true
    grid.material.opacity = 0.32
    grid.material.depthWrite = false
    this.scene.add(grid)

    const origin = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-9, 0.06, 0),
        new THREE.Vector3(9, 0.06, 0),
        new THREE.Vector3(0, 0.06, -9),
        new THREE.Vector3(0, 0.06, 9),
      ]),
      new THREE.LineBasicMaterial({ color: 0xff4500, transparent: true, opacity: 0.7 }),
    )
    this.scene.add(origin)

    this.modelGroup = new THREE.Group()
    this.scene.add(this.modelGroup)

    this.carbonTexture = createCarbonTexture()
    this.wireMaterial = new THREE.MeshBasicMaterial({
      color: 0xeaeae6,
      wireframe: true,
      transparent: true,
      opacity: 0.09,
      depthWrite: false,
    })

    this.palette = createPalette({
      family: 'polymer',
      hex: '#D9D6CC',
      roughness: 0.84,
      carbon: false,
      carbonTexture: this.carbonTexture,
    })

    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(this.container)

    this.container.addEventListener('pointermove', this.onPointerMove)
    this.container.addEventListener('pointerleave', this.onPointerMove)

    this.clock = new THREE.Clock()
    this.tick()
  }

  onPointerMove(event) {
    const rect = this.container.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    if (event.type === 'pointerleave') {
      this.pointerTarget.x = 0
      this.pointerTarget.y = 0
      return
    }
    this.pointerTarget.x = ((event.clientX - rect.left) / rect.width - 0.5) * 2
    this.pointerTarget.y = ((event.clientY - rect.top) / rect.height - 0.5) * 2
  }

  resize() {
    if (this.disposed) return
    const width = this.container.clientWidth || 1
    const height = this.container.clientHeight || 1
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(width, height, false)
    if (!this.userMoved) this.frameAssembly()
  }

  setModel(code, armLength, refit = true) {
    if (this.disposed) return
    this.clearAssembly()

    this.assembly = buildAssembly(code, armLength)
    this.modelGroup.add(this.assembly.group)
    this.parts = this.assembly.parts

    this.buildLeaders()
    this.paint()
    this.applyExplode()

    if (refit) {
      this.userMoved = false
      this.frameAssembly()
      if (!this.reduced) {
        gsap.fromTo(
          this.assembly.group.scale,
          { x: 0.955, y: 0.955, z: 0.955 },
          { x: 1, y: 1, z: 1, duration: 0.45, ease: 'power2.out' },
        )
      }
    }

    this.emitMetrics()
  }

  clearAssembly() {
    if (this.assembly) {
      this.leaders.forEach((line) => {
        line.geometry.dispose()
        line.material.dispose()
      })
      this.leaders = []
      this.assembly.group.traverse((child) => {
        if (child.isMesh || child.isLine) child.geometry?.dispose()
      })
      this.modelGroup.remove(this.assembly.group)
      this.assembly = null
      this.parts = []
    }
  }

  buildLeaders() {
    this.leaders = this.parts.map((part) => {
      const geometry = new THREE.BufferGeometry().setFromPoints([
        part.userData.basePos.clone(),
        part.userData.basePos.clone(),
      ])
      const material = new THREE.LineBasicMaterial({
        color: 0xff4500,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
      const line = new THREE.Line(geometry, material)
      line.visible = false
      this.assembly.group.add(line)
      return line
    })
  }

  paint() {
    if (!this.assembly) return
    const wire = this.view === 'wireframe'
    this.assembly.group.traverse((child) => {
      if (!child.isMesh) return
      const role = child.userData.role || 'body'
      child.material = wire ? this.wireMaterial : this.palette[role] || this.palette.body
    })
  }

  setFinish({ family, hex, roughness, carbon }) {
    if (this.disposed) return
    const next = createPalette({ family, hex, roughness, carbon, carbonTexture: this.carbonTexture })
    const previous = this.palette
    this.palette = next
    this.paint()
    if (previous) disposePalette(previous)
  }

  setSize(scale) {
    if (this.disposed) return
    if (this.reduced) {
      this.modelGroup.scale.setScalar(scale)
      this.emitMetrics()
      return
    }
    gsap.to(this.modelGroup.scale, {
      x: scale,
      y: scale,
      z: scale,
      duration: 0.5,
      ease: 'power2.out',
      onComplete: () => this.emitMetrics(),
    })
  }

  setView(mode) {
    if (this.disposed) return
    const wasExploded = this.view === 'exploded'
    this.view = mode
    this.paint()
    if (mode === 'exploded') {
      this.setExplode(1)
      this.focus('hero')
    } else {
      this.setExplode(0)
      if (wasExploded) this.focus('hero')
    }
  }

  setExplode(target) {
    if (this.disposed) return
    if (this.reduced) {
      this.explodeProxy.t = target
      this.applyExplode()
      return
    }
    gsap.to(this.explodeProxy, {
      t: target,
      duration: 0.95,
      ease: 'power3.inOut',
      overwrite: true,
      onUpdate: () => this.applyExplode(),
    })
  }

  applyExplode() {
    if (!this.assembly) return
    const t = this.explodeProxy.t
    this.parts.forEach((part, index) => {
      part.position.copy(part.userData.basePos).addScaledVector(part.userData.explode, t)
      const line = this.leaders[index]
      if (!line) return
      const array = line.geometry.attributes.position.array
      array[0] = part.userData.basePos.x
      array[1] = part.userData.basePos.y
      array[2] = part.userData.basePos.z
      array[3] = part.position.x
      array[4] = part.position.y
      array[5] = part.position.z
      line.geometry.attributes.position.needsUpdate = true
      line.material.opacity = 0.34 * t
      line.visible = t > 0.01
    })
  }

  frameAssembly() {
    if (!this.assembly) return
    this.modelGroup.rotation.set(0, 0, 0)

    const box = new THREE.Box3().setFromObject(this.modelGroup)
    const size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())
    const radius = Math.max(size.x, size.y, size.z) * 0.62 + 16
    const aspect = this.camera.aspect || 1
    const direction = new THREE.Vector3(1, 0.52, 1.12).normalize()
    const distance = fitDistance(size, direction, aspect, this.camera.fov)

    this.frame = { center: center.clone(), radius, size: size.clone() }

    this.controls.target.copy(center)
    this.controls.minDistance = distance * 0.32
    this.controls.maxDistance = distance * 2.4
    this.controls.minPolarAngle = 0.16
    this.controls.maxPolarAngle = Math.PI / 2 - 0.03

    this.camera.position.copy(center).addScaledVector(direction, distance)
    this.camera.near = Math.max(1, radius * 0.02)
    this.camera.far = radius * 60
    this.camera.updateProjectionMatrix()
    this.controls.update()

    this.key.position.copy(center).add(new THREE.Vector3(radius * 1.6, radius * 2.3, radius * 1.4))
    this.key.target.position.copy(center)
    this.key.target.updateMatrixWorld()
    this.key.shadow.camera.updateProjectionMatrix()
  }

  explodedBox() {
    if (!this.assembly) return null
    const t = this.explodeProxy.t
    this.parts.forEach((part) => {
      part.position.copy(part.userData.basePos).add(part.userData.explode)
    })
    this.assembly.group.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(this.modelGroup)
    this.parts.forEach((part) => {
      part.position.copy(part.userData.basePos).addScaledVector(part.userData.explode, t)
    })
    this.assembly.group.updateMatrixWorld(true)
    return box
  }

  focus(preset = 'hero', zoom = 1) {
    if (this.disposed) return

    let center = this.frame.center.clone()
    let size = (this.frame.size || new THREE.Vector3(200, 200, 200)).clone()
    if (this.view === 'exploded') {
      const box = this.explodedBox()
      if (box) {
        size = box.getSize(new THREE.Vector3())
        center = box.getCenter(new THREE.Vector3())
      }
    }

    const direction = new THREE.Vector3(...(PRESET_DIRECTIONS[preset] || PRESET_DIRECTIONS.hero)).normalize()
    const distance = fitDistance(size, direction, this.camera.aspect || 1, this.camera.fov) * zoom
    const target = center.clone()
    if (preset === 'detail') target.y += size.y * 0.08

    if (this.reduced) {
      this.camera.position.set(
        center.x + direction.x * distance,
        center.y + direction.y * distance,
        center.z + direction.z * distance,
      )
      this.controls.target.copy(target)
      this.controls.update()
      return
    }

    gsap.to(this.camera.position, {
      x: center.x + direction.x * distance,
      y: center.y + direction.y * distance,
      z: center.z + direction.z * distance,
      duration: 1.15,
      ease: 'power3.inOut',
      overwrite: 'auto',
    })
    gsap.to(this.controls.target, {
      x: target.x,
      y: target.y,
      z: target.z,
      duration: 1.15,
      ease: 'power3.inOut',
      overwrite: 'auto',
      onUpdate: () => this.controls.update(),
    })
  }

  emitMetrics() {
    if (!this.onMetrics || !this.assembly) return
    const box = new THREE.Box3().setFromObject(this.modelGroup)
    const size = box.getSize(new THREE.Vector3())
    let triangles = 0
    this.modelGroup.traverse((child) => {
      if (!child.isMesh || !child.geometry) return
      const geometry = child.geometry
      const count = geometry.index ? geometry.index.count : geometry.attributes.position?.count || 0
      triangles += count / 3
    })
    this.onMetrics({
      x: size.x,
      y: size.y,
      z: size.z,
      triangles: Math.round(triangles),
      parts: this.parts.length,
    })
  }

  tick() {
    if (this.disposed) return
    this.raf = requestAnimationFrame(this.tick)

    const delta = Math.min(this.clock.getDelta(), 0.05)
    this.pointer.x += (this.pointerTarget.x - this.pointer.x) * Math.min(1, delta * 4)
    this.pointer.y += (this.pointerTarget.y - this.pointer.y) * Math.min(1, delta * 4)

    this.modelGroup.rotation.y = this.pointer.x * 0.055
    this.modelGroup.rotation.x = this.pointer.y * 0.028

    this.controls.update()
    this.renderer.render(this.scene, this.camera)
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    cancelAnimationFrame(this.raf)
    this.resizeObserver?.disconnect()
    this.container.removeEventListener('pointermove', this.onPointerMove)
    this.container.removeEventListener('pointerleave', this.onPointerMove)

    gsap.killTweensOf(this.explodeProxy)
    gsap.killTweensOf(this.camera.position)
    gsap.killTweensOf(this.controls.target)
    gsap.killTweensOf(this.modelGroup.scale)

    this.clearAssembly()
    disposePalette(this.palette)
    this.wireMaterial.dispose()
    this.carbonTexture.dispose()
    this.controls.dispose()
    this.environment?.dispose()
    this.renderer.dispose()
    this.scene.clear()
  }
}
