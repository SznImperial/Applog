import { deflateSync } from 'zlib'
import { mkdirSync, writeFileSync } from 'fs'
import { dirname, resolve } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..')

function crc32(buf) {
  let crc = 0xffffffff
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i]
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
    }
  }
  return (crc ^ 0xffffffff) >>> 0
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii')
  const lenBuf = Buffer.alloc(4)
  lenBuf.writeUInt32BE(data.length, 0)
  const crcInput = Buffer.concat([typeBuf, data])
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(crcInput), 0)
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf])
}

function renderIconPng(size) {
  const raw = Buffer.alloc(size * (1 + size * 4))
  const pad = size * 0.08
  const radius = size * 0.22

  for (let y = 0; y < size; y++) {
    const rowStart = y * (1 + size * 4)
    raw[rowStart] = 0 // filter: None

    for (let x = 0; x < size; x++) {
      const px = rowStart + 1 + x * 4
      const cx = x + 0.5
      const cy = y + 0.5

      // Rounded rect SDF
      const half = size / 2 - pad
      const dx = Math.max(Math.abs(cx - size / 2) - (half - radius), 0)
      const dy = Math.max(Math.abs(cy - size / 2) - (half - radius), 0)
      const dist = Math.hypot(dx, dy) - radius

      if (dist > 0.75) {
        raw[px] = 0
        raw[px + 1] = 0
        raw[px + 2] = 0
        raw[px + 3] = 0
        continue
      }

      const edgeAlpha = dist > -0.75 ? Math.round(((0.75 - dist) / 1.5) * 255) : 255

      // Base dark obsidian (#111419) with subtle border (#26303d)
      let r = 0x11
      let g = 0x14
      let b = 0x19

      if (dist > -Math.max(1.5, size * 0.03)) {
        r = 0x24
        g = 0x2c
        b = 0x38
      }

      // Normalize coords [0..1] inside icon for clean geometric ledger lines + teal checkmark/dot
      const nx = cx / size
      const ny = cy / size

      // Top accent bar / header dot (teal #14b8a6)
      const dotDist = Math.hypot(nx - 0.33, ny - 0.34)
      if (dotDist < 0.065) {
        r = 0x14
        g = 0xb8
        b = 0xa6
      }

      // Top line (teal #14b8a6)
      if (nx >= 0.45 && nx <= 0.72 && Math.abs(ny - 0.34) <= 0.038) {
        r = 0x14
        g = 0xb8
        b = 0xa6
      }

      // Middle line (crisp light #eceff4)
      if (nx >= 0.28 && nx <= 0.72 && Math.abs(ny - 0.51) <= 0.036) {
        r = 0xec
        g = 0xef
        b = 0xf4
      }

      // Bottom line (secondary #969fac)
      if (nx >= 0.28 && nx <= 0.58 && Math.abs(ny - 0.67) <= 0.036) {
        r = 0x96
        g = 0x9f
        b = 0xac
      }

      raw[px] = r
      raw[px + 1] = g
      raw[px + 2] = b
      raw[px + 3] = edgeAlpha
    }
  }

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // RGBA
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0

  const idat = deflateSync(raw, { level: 9 })
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0))
  ])
}

function buildIco(sizes) {
  const frames = sizes.map((size) => ({ size, png: renderIconPng(size) }))
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2) // ICO type
  header.writeUInt16LE(frames.length, 4)

  const dirEntries = []
  let offset = 6 + frames.length * 16

  for (const frame of frames) {
    const entry = Buffer.alloc(16)
    entry[0] = frame.size === 256 ? 0 : frame.size
    entry[1] = frame.size === 256 ? 0 : frame.size
    entry[2] = 0
    entry[3] = 0
    entry.writeUInt16LE(1, 4) // color planes
    entry.writeUInt16LE(32, 6) // bpp
    entry.writeUInt32LE(frame.png.length, 8)
    entry.writeUInt32LE(offset, 12)
    dirEntries.push(entry)
    offset += frame.png.length
  }

  return Buffer.concat([header, ...dirEntries, ...frames.map((f) => f.png)])
}

mkdirSync(resolve(root, 'resources'), { recursive: true })
mkdirSync(resolve(root, 'build'), { recursive: true })

writeFileSync(resolve(root, 'resources/icon.png'), renderIconPng(256))
writeFileSync(resolve(root, 'build/icon.ico'), buildIco([16, 32, 48, 256]))
console.log('Generated resources/icon.png and build/icon.ico')
