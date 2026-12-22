import * as THREE from 'three'

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  return [c, ctx]
}

/** Procedural asphalt grain texture (subtle matte aggregate + wear) */
export function createAsphaltTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512)
  ctx.fillStyle = '#333a42'
  ctx.fillRect(0, 0, 512, 512)

  // Deterministic pseudo-random speckle
  let seed = 1337
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }

  for (let i = 0; i < 16000; i++) {
    const x = rand() * 512
    const y = rand() * 512
    const tone = 38 + Math.floor(rand() * 34)
    ctx.fillStyle = `rgba(${tone},${tone + 4},${tone + 8},0.35)`
    ctx.fillRect(x, y, rand() < 0.8 ? 1.5 : 2.5, 1.5)
  }

  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(4, 4)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

/** Procedural concrete sidewalk tile texture */
export function createSidewalkTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256)
  ctx.fillStyle = '#c4c7ca'
  ctx.fillRect(0, 0, 256, 256)

  let seed = 42
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }

  for (let i = 0; i < 3500; i++) {
    const v = 175 + Math.floor(rand() * 38)
    ctx.fillStyle = `rgba(${v},${v},${v - 2},0.3)`
    ctx.fillRect(rand() * 256, rand() * 256, 2, 2)
  }

  ctx.strokeStyle = 'rgba(110,118,126,0.35)'
  ctx.lineWidth = 2
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i, 256)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, i)
    ctx.lineTo(256, i)
    ctx.stroke()
  }

  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(0.35, 0.35)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

/** Procedural urban facade texture with recessed daylight windows */
export function createBuildingFacadeTexture(baseColor: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256)
  ctx.fillStyle = baseColor
  ctx.fillRect(0, 0, 256, 256)

  // Subtle horizontal concrete bands
  ctx.fillStyle = 'rgba(255,255,255,0.16)'
  for (let y = 0; y < 256; y += 64) {
    ctx.fillRect(0, y, 256, 6)
  }
  ctx.fillStyle = 'rgba(0,0,0,0.06)'
  for (let y = 58; y < 256; y += 64) {
    ctx.fillRect(0, y, 256, 6)
  }

  // Clean architectural window grid
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const wx = 18 + col * 60
      const wy = 16 + row * 64
      ctx.fillStyle = '#526576'
      ctx.fillRect(wx, wy, 36, 36)
      // Sky reflection tint
      const grad = ctx.createLinearGradient(wx, wy, wx, wy + 36)
      grad.addColorStop(0, '#8ba8c2')
      grad.addColorStop(0.55, '#597187')
      grad.addColorStop(1, '#3b4b5c')
      ctx.fillStyle = grad
      ctx.fillRect(wx + 2, wy + 2, 32, 32)
      // Mullion
      ctx.fillStyle = 'rgba(255,255,255,0.32)'
      ctx.fillRect(wx + 17, wy + 2, 2, 32)
    }
  }

  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Checkered finish-bay pad texture */
export function createFinishPadTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256)
  ctx.fillStyle = 'rgba(16, 185, 129, 0.22)'
  ctx.fillRect(0, 0, 256, 256)

  // Border frame
  ctx.strokeStyle = '#10b981'
  ctx.lineWidth = 14
  ctx.strokeRect(10, 10, 236, 236)

  // Checkered strip at center-end
  const sq = 24
  for (let r = 0; r < 2; r++) {
    for (let col = 0; col < 8; col++) {
      ctx.fillStyle =
        (r + col) % 2 === 0
          ? 'rgba(255,255,255,0.85)'
          : 'rgba(15,23,42,0.75)'
      ctx.fillRect(32 + col * sq, 104 + r * sq, sq, sq)
    }
  }

  // Label
  ctx.fillStyle = '#ecfdf5'
  ctx.font = 'bold 28px Inter, system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('FINISH', 128, 74)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Subtle hazard diagonal stripes for barriers */
export function createHazardStripeTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 64)
  ctx.fillStyle = '#f8fafc'
  ctx.fillRect(0, 0, 128, 64)
  ctx.fillStyle = '#ef4444'
  for (let x = -64; x < 192; x += 32) {
    ctx.beginPath()
    ctx.moveTo(x, 64)
    ctx.lineTo(x + 16, 64)
    ctx.lineTo(x + 48, 0)
    ctx.lineTo(x + 32, 0)
    ctx.closePath()
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
