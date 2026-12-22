import * as THREE from 'three'

const PI = Math.PI
const PLACEHOLDER = new THREE.MeshStandardMaterial({ color: 0x8a8a82, roughness: 0.6 })

function roundedShape(w, h, r) {
  const rr = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2))
  const x = -w / 2
  const y = -h / 2
  const shape = new THREE.Shape()
  shape.moveTo(x + rr, y)
  shape.lineTo(x + w - rr, y)
  shape.quadraticCurveTo(x + w, y, x + w, y + rr)
  shape.lineTo(x + w, y + h - rr)
  shape.quadraticCurveTo(x + w, y + h, x + w - rr, y + h)
  shape.lineTo(x + rr, y + h)
  shape.quadraticCurveTo(x, y + h, x, y + h - rr)
  shape.lineTo(x, y + rr)
  shape.quadraticCurveTo(x, y, x + rr, y)
  return shape
}

function circleHole(x, y, r) {
  const path = new THREE.Path()
  path.absarc(x, y, r, 0, PI * 2, true)
  return path
}

function roundedHole(cx, cy, w, h, r) {
  const shape = roundedShape(w, h, r)
  const points = shape.getPoints(28).map((point) => new THREE.Vector2(point.x + cx, point.y + cy))
  return new THREE.Path(points)
}

function extrude(shape, depth, bevel, steps = 1) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 12,
    steps,
  })
  geometry.computeVertexNormals()
  return geometry
}

function plateGeometry(w, d, t, r, holes = []) {
  const shape = roundedShape(w, d, r)
  for (const hole of holes) {
    if (hole.w) shape.holes.push(roundedHole(hole.x, hole.y, hole.w, hole.h, hole.r ?? 3))
    else shape.holes.push(circleHole(hole.x, hole.y, hole.r))
  }
  const geometry = extrude(shape, t, 0.7)
  geometry.rotateX(-PI / 2)
  geometry.translate(0, 0.7, 0)
  return geometry
}

function slabGeometry(w, h, d, r) {
  const geometry = extrude(roundedShape(w, h, r), d, 0.7)
  geometry.translate(0, 0, -d / 2)
  return geometry
}

function panelGeometry(w, h, d, r, holes = []) {
  const shape = roundedShape(w, h, r)
  for (const hole of holes) {
    if (hole.w) shape.holes.push(roundedHole(hole.x, hole.y, hole.w, hole.h, hole.r ?? 3))
    else shape.holes.push(circleHole(hole.x, hole.y, hole.r))
  }
  const geometry = extrude(shape, d, 0.7)
  geometry.translate(0, 0, -d / 2)
  return geometry
}

function armGeometry(length, height, depth, slots = 2) {
  const shape = roundedShape(length, height, 5)
  if (slots > 0) {
    const slotW = Math.min(20, length * 0.17)
    const slotH = height * 0.4
    for (let i = 0; i < slots; i += 1) {
      const x = -length / 2 + (length * (i + 1)) / (slots + 1)
      shape.holes.push(roundedHole(x, 0, slotW, slotH, 3.5))
    }
  }
  const geometry = extrude(shape, depth, 0.8)
  geometry.translate(0, 0, -depth / 2)
  return geometry
}

function M(geometry, role = 'body') {
  const mesh = new THREE.Mesh(geometry, PLACEHOLDER)
  mesh.userData.role = role
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

function knurlBand(radius, height, count, centerY) {
  const geometry = new THREE.BoxGeometry(1.1, height, 1.7)
  const mesh = new THREE.InstancedMesh(geometry, PLACEHOLDER, count)
  mesh.userData.role = 'body'
  const matrix = new THREE.Matrix4()
  const quaternion = new THREE.Quaternion()
  const axis = new THREE.Vector3(0, 1, 0)
  const position = new THREE.Vector3()
  const scale = new THREE.Vector3(1, 1, 1)

  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * PI * 2
    position.set(Math.cos(angle) * radius, centerY, Math.sin(angle) * radius)
    quaternion.setFromAxisAngle(axis, -angle)
    matrix.compose(position, quaternion, scale)
    mesh.setMatrixAt(i, matrix)
  }
  mesh.instanceMatrix.needsUpdate = true
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

function makeBolt(x, z, y, scale = 1) {
  const group = new THREE.Group()
  group.position.set(x, y, z)

  const head = M(new THREE.CylinderGeometry(4.6 * scale, 4.6 * scale, 3.4, 6), 'metal')
  head.position.y = 1.7

  const shaft = M(new THREE.CylinderGeometry(2.3 * scale, 2.3 * scale, 12, 16), 'metal')
  shaft.position.y = -4

  group.add(head, shaft)
  return group
}

function register(group, parts, object, explode, name, role = 'body') {
  object.name = name
  object.userData.basePos = object.position.clone()
  object.userData.explode = new THREE.Vector3(explode[0], explode[1], explode[2])
  object.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true
      child.receiveShadow = true
      if (!child.userData.role) child.userData.role = role
    }
  })
  group.add(object)
  parts.push(object)
  return object
}

function buildClamp(group, parts, armLength) {
  const baseW = 96
  const baseD = 76
  const baseT = 14

  const base = M(
    plateGeometry(baseW, baseD, baseT, 8, [
      { x: -36, y: -26, r: 2.8 },
      { x: 36, y: -26, r: 2.8 },
      { x: -36, y: 26, r: 2.8 },
      { x: 36, y: 26, r: 2.8 },
    ]),
  )
  register(group, parts, base, [0, 0, 0], 'P-101 / BASE PLATE')

  const columnH = 64
  const column = new THREE.Group()
  column.position.y = baseT

  const shaft = M(new THREE.CylinderGeometry(13, 13.6, columnH, 40))
  shaft.position.y = columnH / 2
  const flange = M(new THREE.CylinderGeometry(20, 21, 5, 40))
  flange.position.y = 2.5
  const knurl = knurlBand(13.5, columnH * 0.4, 34, columnH * 0.3)

  column.add(shaft, flange, knurl)
  register(group, parts, column, [0, 22, 0], 'P-102 / COLUMN')

  const topY = baseT + columnH
  const hinge = new THREE.Group()
  hinge.position.y = topY

  const drum = M(new THREE.CylinderGeometry(17, 17, 32, 48))
  drum.rotation.x = PI / 2

  const capFront = M(new THREE.CylinderGeometry(11, 11, 3, 32))
  capFront.rotation.x = PI / 2
  capFront.position.z = 17.5

  const capBack = M(new THREE.CylinderGeometry(11, 11, 3, 32))
  capBack.rotation.x = PI / 2
  capBack.position.z = -17.5

  const axle = M(new THREE.CylinderGeometry(3.2, 3.2, 42, 20), 'metal')
  axle.rotation.x = PI / 2

  const ring = M(new THREE.CylinderGeometry(6.4, 6.4, 2, 32), 'accent')
  ring.rotation.x = PI / 2
  ring.position.z = 20

  hinge.add(drum, capFront, capBack, axle, ring)
  register(group, parts, hinge, [0, 44, 0], 'P-103 / KNUCKLE')

  const arm = M(armGeometry(armLength, 26, 18, 2))
  arm.position.set(6 + armLength / 2, topY, 0)
  register(group, parts, arm, [56, 10, 0], 'P-104 / LOAD ARM')

  const head = new THREE.Group()
  head.position.set(6 + armLength, topY, 0)

  const back = M(slabGeometry(12, 46, 30, 3))
  back.position.set(6, 0, 0)

  const jawTop = M(slabGeometry(38, 9, 30, 3))
  jawTop.position.set(31, 19, 0)

  const jawBottom = M(slabGeometry(38, 9, 30, 3))
  jawBottom.position.set(31, -19, 0)

  const padTop = M(new THREE.BoxGeometry(30, 2.2, 24), 'rubber')
  padTop.position.set(31, 13.4, 0)

  const padBottom = M(new THREE.BoxGeometry(30, 2.2, 24), 'rubber')
  padBottom.position.set(31, -13.4, 0)

  const screw = M(new THREE.CylinderGeometry(3, 3, 26, 20), 'metal')
  screw.position.set(34, 29, 0)

  const knob = M(new THREE.CylinderGeometry(8, 8, 6, 32))
  knob.position.set(34, 43, 0)

  const knobRing = M(new THREE.CylinderGeometry(8.6, 8.6, 1.2, 32), 'accent')
  knobRing.position.set(34, 40.2, 0)

  head.add(back, jawTop, jawBottom, padTop, padBottom, screw, knob, knobRing)
  register(group, parts, head, [96, 8, 0], 'P-105 / JAW HEAD')

  const boltY = baseT + 0.2
  const corners = [
    [-36, -26],
    [36, -26],
    [-36, 26],
    [36, 26],
  ]
  corners.forEach(([x, z], index) => {
    const bolt = makeBolt(x, z, boltY)
    register(group, parts, bolt, [x * 0.5, 30, z * 0.5], `H-10${index + 1} / M5 BOLT`)
  })
}

function buildArm(group, parts, armLength) {
  const baseW = 112
  const baseD = 96
  const baseT = 16

  const base = M(
    plateGeometry(baseW, baseD, baseT, 9, [
      { x: -42, y: -34, r: 3 },
      { x: 42, y: -34, r: 3 },
      { x: -42, y: 34, r: 3 },
      { x: 42, y: 34, r: 3 },
    ]),
  )
  register(group, parts, base, [0, 0, 0], 'P-201 / BASE PLATE')

  const columnH = 72
  const column = new THREE.Group()
  column.position.y = baseT

  const shaft = M(new THREE.CylinderGeometry(15, 15.8, columnH, 40))
  shaft.position.y = columnH / 2
  const flange = M(new THREE.CylinderGeometry(23, 24, 6, 40))
  flange.position.y = 3
  const knurl = knurlBand(15.5, columnH * 0.38, 38, columnH * 0.3)

  column.add(shaft, flange, knurl)
  register(group, parts, column, [0, 24, 0], 'P-202 / COLUMN')

  const topY = baseT + columnH
  const hinge = new THREE.Group()
  hinge.position.y = topY

  const drum = M(new THREE.CylinderGeometry(19, 19, 36, 48))
  drum.rotation.x = PI / 2

  const capFront = M(new THREE.CylinderGeometry(12.5, 12.5, 3, 32))
  capFront.rotation.x = PI / 2
  capFront.position.z = 19.5

  const capBack = M(new THREE.CylinderGeometry(12.5, 12.5, 3, 32))
  capBack.rotation.x = PI / 2
  capBack.position.z = -19.5

  const axle = M(new THREE.CylinderGeometry(3.6, 3.6, 46, 20), 'metal')
  axle.rotation.x = PI / 2

  const ring = M(new THREE.CylinderGeometry(7.2, 7.2, 2, 32), 'accent')
  ring.rotation.x = PI / 2
  ring.position.z = 22

  hinge.add(drum, capFront, capBack, axle, ring)
  register(group, parts, hinge, [0, 48, 0], 'P-203 / KNUCKLE')

  const rear = M(armGeometry(46, 24, 20, 1))
  rear.position.set(-16, topY, 0)
  register(group, parts, rear, [-42, 14, 0], 'P-204 / REAR ARM')

  const weight = M(slabGeometry(24, 44, 32, 4))
  weight.position.set(-42, topY, 0)
  register(group, parts, weight, [-78, 8, 0], 'P-205 / COUNTERWEIGHT')

  const arm = M(armGeometry(armLength, 24, 20, 3))
  arm.position.set(8 + armLength / 2, topY, 0)
  register(group, parts, arm, [60, 12, 0], 'P-206 / LOAD ARM')

  const head = new THREE.Group()
  head.position.set(8 + armLength, topY, 0)

  const riser = M(slabGeometry(14, 30, 26, 3))
  riser.position.set(7, 4, 0)

  const plate = M(
    plateGeometry(74, 56, 8, 6, [
      { x: 0, y: 0, r: 3.4 },
      { x: -27, y: 0, r: 2.2 },
      { x: 27, y: 0, r: 2.2 },
    ]),
  )
  plate.position.set(44, 18, 0)

  const stud = M(new THREE.CylinderGeometry(3, 3, 16, 20), 'metal')
  stud.position.set(44, 28, 0)

  const knob = M(new THREE.CylinderGeometry(9, 9, 5, 32))
  knob.position.set(44, 20, 0)

  const pad = M(new THREE.CylinderGeometry(11, 11, 1.6, 32), 'rubber')
  pad.position.set(44, 22.4, 0)

  head.add(riser, plate, stud, knob, pad)
  register(group, parts, head, [104, 10, 0], 'P-207 / CAMERA PLATE')

  const boltY = baseT + 0.2
  const corners = [
    [-42, -34],
    [42, -34],
    [-42, 34],
    [42, 34],
  ]
  corners.forEach(([x, z], index) => {
    const bolt = makeBolt(x, z, boltY, 1.1)
    register(group, parts, bolt, [x * 0.5, 34, z * 0.5], `H-20${index + 1} / M6 BOLT`)
  })
}

function buildDock(group, parts, armLength) {
  const baseW = 104
  const baseD = 86
  const baseT = 12

  const base = M(
    plateGeometry(baseW, baseD, baseT, 8, [
      { x: -40, y: -30, r: 2.8 },
      { x: 40, y: -30, r: 2.8 },
      { x: -40, y: 30, r: 2.8 },
      { x: 40, y: 30, r: 2.8 },
      { x: 0, y: -14, w: 36, h: 12, r: 6 },
    ]),
  )
  register(group, parts, base, [0, 0, 0], 'P-301 / BASE PLATE')

  const height = 86 + (armLength - 100) * 0.35
  const shell = new THREE.Group()
  shell.position.set(0, baseT, -14)
  shell.rotation.x = -0.22

  const face = M(
    panelGeometry(92, height, 8, 6, [
      { x: 0, y: height * 0.26, w: 34, h: 9, r: 4 },
      { x: -28, y: height * 0.26, r: 2.4 },
      { x: 28, y: height * 0.26, r: 2.4 },
    ]),
  )
  face.position.y = height / 2

  const lip = M(slabGeometry(92, 6, 18, 3))
  lip.position.set(0, 3, 9)

  const rib = M(slabGeometry(56, height * 0.5, 10, 4))
  rib.position.set(0, height * 0.28, -15)

  const foot = M(slabGeometry(84, 8, 22, 3))
  foot.position.set(0, 4, 6)

  shell.add(face, lip, rib, foot)
  register(group, parts, shell, [0, 36, 26], 'P-302 / DOCK SHELL')

  const channel = M(slabGeometry(22, 6, 12, 2), 'accent')
  channel.position.set(0, baseT + 3, 24)
  register(group, parts, channel, [0, 14, 54], 'P-303 / CABLE LIP')

  const boltY = baseT + 0.2
  const corners = [
    [-40, -30],
    [40, -30],
    [-40, 30],
    [40, 30],
  ]
  corners.forEach(([x, z], index) => {
    const bolt = makeBolt(x, z, boltY, 0.9)
    register(group, parts, bolt, [x * 0.55, 26, z * 0.55], `H-30${index + 1} / M4 BOLT`)
  })
}

export function buildAssembly(code, armLength) {
  const group = new THREE.Group()
  const parts = []

  if (code === 'AR-02') buildArm(group, parts, armLength)
  else if (code === 'DS-03') buildDock(group, parts, armLength)
  else buildClamp(group, parts, armLength)

  return { group, parts }
}

export { PLACEHOLDER }
