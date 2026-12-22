import * as THREE from 'three'

export function createCarbonTexture() {
  const size = 128
  const cell = 16
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#7a7a7a'
  ctx.fillRect(0, 0, size, size)

  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const dark = ((x / cell) + (y / cell)) % 2 === 0
      const gradient = ctx.createLinearGradient(x, y, x + cell, y + cell)
      if (dark) {
        gradient.addColorStop(0, '#4a4a4a')
        gradient.addColorStop(1, '#8e8e8e')
      } else {
        gradient.addColorStop(0, '#a6a6a6')
        gradient.addColorStop(1, '#5e5e5e')
      }
      ctx.fillStyle = gradient
      ctx.fillRect(x, y, cell, cell)
    }
  }

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)'
  ctx.lineWidth = 1
  for (let i = 0; i < size; i += 4) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i, size)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, i)
    ctx.lineTo(size, i)
    ctx.stroke()
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(4, 4)
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

export function createPalette({ family, hex, roughness, carbon, carbonTexture }) {
  const color = new THREE.Color(hex || '#8a8a82')
  const metal = family === 'metal'
  if (carbon) color.lerp(new THREE.Color('#3c3c38'), 0.34)

  const body = new THREE.MeshPhysicalMaterial({
    color,
    metalness: metal ? 1 : carbon ? 0.18 : 0,
    roughness: metal ? Math.min(Math.max(roughness ?? 0.34, 0.18), 0.6) : carbon ? 0.5 : 0.9,
    clearcoat: 0,
    clearcoatRoughness: 1,
    envMapIntensity: metal ? 1.25 : carbon ? 0.95 : 0.4,
    bumpMap: carbon ? carbonTexture : null,
    bumpScale: carbon ? 0.55 : 0,
  })

  const hardware = new THREE.MeshPhysicalMaterial({
    color: 0xb4b4ae,
    metalness: 1,
    roughness: 0.26,
    envMapIntensity: 1.2,
  })

  const rubber = new THREE.MeshStandardMaterial({
    color: 0x0d0d0c,
    metalness: 0,
    roughness: 0.96,
    envMapIntensity: 0.2,
  })

  const accent = new THREE.MeshPhysicalMaterial({
    color: 0xff4500,
    metalness: 0.55,
    roughness: 0.38,
    envMapIntensity: 1.0,
  })

  return { body, metal: hardware, hardware, rubber, accent }
}

export function disposePalette(palette) {
  if (!palette) return
  Object.values(palette).forEach((material) => {
    if (material && material.isMaterial) material.dispose()
  })
}
