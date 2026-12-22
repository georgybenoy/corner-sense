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

const facadeTexCache = new Map<string, THREE.CanvasTexture>()

/** Procedural urban facade texture with recessed daylight windows (cached by color) */
export function createBuildingFacadeTexture(baseColor: string): THREE.CanvasTexture {
  const cached = facadeTexCache.get(baseColor)
  if (cached) return cached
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
  facadeTexCache.set(baseColor, tex)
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

/** Yellow/black chevron warning collar for parking pillars & dock corners */
export function createYellowHazardTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 64)
  ctx.fillStyle = '#facc15'
  ctx.fillRect(0, 0, 128, 64)
  ctx.fillStyle = '#18181b'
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

/** Procedural corrugated steel warehouse wall + loading shutter bays */
export function createWarehouseTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256)
  ctx.fillStyle = '#9aa5b1'
  ctx.fillRect(0, 0, 512, 256)

  // Vertical corrugated ribs
  for (let x = 0; x < 512; x += 8) {
    ctx.fillStyle = x % 16 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)'
    ctx.fillRect(x, 0, 4, 256)
  }

  // Painted logistics fascia band
  ctx.fillStyle = '#1e293b'
  ctx.fillRect(0, 0, 512, 42)
  ctx.fillStyle = '#f59e0b'
  ctx.fillRect(0, 42, 512, 10)

  // Overhead roll-up shutter doors
  const bays = [70, 224, 378]
  for (const bx of bays) {
    ctx.fillStyle = '#334155'
    ctx.fillRect(bx - 4, 96, 78, 160)
    ctx.fillStyle = '#d5dde5'
    ctx.fillRect(bx, 100, 70, 152)
    for (let y = 112; y < 252; y += 12) {
      ctx.fillStyle = '#94a3b8'
      ctx.fillRect(bx, y, 70, 2)
    }
    // Small door vision windows
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(bx + 12, 128, 18, 12)
    ctx.fillRect(bx + 40, 128, 18, 12)
  }

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Procedural parking-deck brushed concrete with subtle expansion joints */
export function createParkingConcreteTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512)
  ctx.fillStyle = '#6f7780'
  ctx.fillRect(0, 0, 512, 512)

  let seed = 909
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }

  for (let i = 0; i < 11000; i++) {
    const v = 96 + Math.floor(rand() * 34)
    ctx.fillStyle = `rgba(${v},${v + 3},${v + 6},0.28)`
    ctx.fillRect(rand() * 512, rand() * 512, 2, 2)
  }

  ctx.strokeStyle = 'rgba(40,46,54,0.38)'
  ctx.lineWidth = 2
  for (let i = 0; i <= 512; i += 128) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i, 512)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, i)
    ctx.lineTo(512, i)
    ctx.stroke()
  }

  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(3, 3)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

/** Crisp procedural sign plate texture */
export function createRoadSignTexture(
  kind: 'stop' | 'turn_right' | 'turn_left' | 's_bend' | 'dock' | 'parking' | 'speed_15',
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128)
  ctx.clearRect(0, 0, 128, 128)

  if (kind === 'stop') {
    ctx.fillStyle = '#dc2626'
    ctx.strokeStyle = '#f8fafc'
    ctx.lineWidth = 8
    ctx.beginPath()
    const pts = 8
    for (let i = 0; i < pts; i++) {
      const a = (i * Math.PI * 2) / pts + Math.PI / 8
      const x = 64 + Math.cos(a) * 56
      const y = 64 + Math.sin(a) * 56
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#f8fafc'
    ctx.font = 'bold 28px Inter, system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('STOP', 64, 66)
  } else if (kind === 'speed_15') {
    ctx.fillStyle = '#f8fafc'
    ctx.strokeStyle = '#dc2626'
    ctx.lineWidth = 12
    ctx.beginPath()
    ctx.arc(64, 64, 52, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#0f172a'
    ctx.font = 'bold 48px Inter, system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('15', 64, 68)
  } else if (kind === 'parking') {
    ctx.fillStyle = '#1d4ed8'
    ctx.strokeStyle = '#f8fafc'
    ctx.lineWidth = 6
    ctx.fillRect(10, 10, 108, 108)
    ctx.strokeRect(10, 10, 108, 108)
    ctx.fillStyle = '#f8fafc'
    ctx.font = 'bold 68px Inter, system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('P', 64, 68)
  } else if (kind === 'dock') {
    ctx.fillStyle = '#18181b'
    ctx.strokeStyle = '#facc15'
    ctx.lineWidth = 6
    ctx.fillRect(8, 22, 112, 84)
    ctx.strokeRect(8, 22, 112, 84)
    ctx.fillStyle = '#facc15'
    ctx.font = 'bold 26px Inter, system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('BAY', 64, 52)
    ctx.fillStyle = '#f8fafc'
    ctx.font = 'bold 30px Inter, system-ui, sans-serif'
    ctx.fillText('01', 64, 84)
  } else {
    // Yellow warning diamond for turn_right / turn_left / s_bend
    ctx.save()
    ctx.translate(64, 64)
    ctx.rotate(Math.PI / 4)
    ctx.fillStyle = '#facc15'
    ctx.strokeStyle = '#18181b'
    ctx.lineWidth = 5
    ctx.fillRect(-40, -40, 80, 80)
    ctx.strokeRect(-40, -40, 80, 80)
    ctx.restore()

    ctx.strokeStyle = '#18181b'
    ctx.lineWidth = 8
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    if (kind === 'turn_right') {
      ctx.moveTo(50, 86)
      ctx.lineTo(50, 56)
      ctx.lineTo(80, 56)
      ctx.moveTo(70, 44)
      ctx.lineTo(82, 56)
      ctx.lineTo(70, 68)
    } else if (kind === 'turn_left') {
      ctx.moveTo(78, 86)
      ctx.lineTo(78, 56)
      ctx.lineTo(48, 56)
      ctx.moveTo(58, 44)
      ctx.lineTo(46, 56)
      ctx.lineTo(58, 68)
    } else {
      ctx.moveTo(52, 88)
      ctx.lineTo(52, 68)
      ctx.lineTo(76, 58)
      ctx.lineTo(76, 38)
      ctx.moveTo(65, 48)
      ctx.lineTo(76, 36)
      ctx.lineTo(87, 48)
    }
    ctx.stroke()
  }

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
