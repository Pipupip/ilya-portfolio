/*
 * FORMA / 01 — demo API.
 *
 * The original project talks to a FastAPI + SQLite backend. This static build
 * keeps exactly the same contract (/api/catalog, /api/quote, /api/configurations,
 * /api/orders) but runs it inside the browser: the catalog and the pricing model
 * are ported 1:1, saved builds and build requests live in localStorage only.
 * Nothing leaves this device; no payments, no real orders, no network calls.
 */

export class ApiError extends Error {
  constructor(message, status, field) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.field = field
  }
}

/* ---------------- catalog (backend/app/seed.py + pricing.py) ---------------- */

const CURRENCY = 'EUR'
const MAX_QUANTITY = 24
const SIZES = [
  { code: 'S', label: 'S', scale: 0.86, note: 'compact' },
  { code: 'M', label: 'M', scale: 1.0, note: 'standard' },
  { code: 'L', label: 'L', scale: 1.16, note: 'heavy' },
]
const WALLS = [1.6, 2.4, 3.2]
const INFILLS = [15, 35, 60]

const MODELS = [
  {
    code: 'MK-01',
    name: 'Modular desk clamp',
    tagline: 'Clamp base / knuckle column / load arm / jaw head',
    description:
      'Four-module assembly. Base is machined, column and arm are printed, jaw head runs on a 6 mm lead screw. Arm modules are interchangeable between MK, AR and DS bodies.',
    version: '1.4',
    printed_volume: 62.0,
    hardware_volume: 38.4,
    printed_parts: 6,
    hardware_parts: 3,
    default_arm_mm: 118,
    min_arm_mm: 80,
    max_arm_mm: 160,
    spec: {
      envelope_mm: [223, 124, 77],
      tolerance: '+/- 0.25 mm',
      hardware: 'M5 / M6 stainless, 6 mm lead screw',
      mount: 'desk 8-46 mm',
      load: '2.4 kg static',
    },
  },
  {
    code: 'AR-02',
    name: 'Articulated arm',
    tagline: 'Wide base / double knuckle / camera plate',
    description:
      'Long-throw arm for cameras and lights. Two locking knuckles, printed rib section, machined base insert. Balance mass is trimmed by the rear counterweight module.',
    version: '1.1',
    printed_volume: 88.5,
    hardware_volume: 54.2,
    printed_parts: 8,
    hardware_parts: 5,
    default_arm_mm: 150,
    min_arm_mm: 110,
    max_arm_mm: 190,
    spec: {
      envelope_mm: [283, 118, 93],
      tolerance: '+/- 0.30 mm',
      hardware: 'M6 stainless, 8 mm pivot',
      mount: '1/4-20 + 3/8-16',
      load: '4.0 kg static',
    },
  },
  {
    code: 'DS-03',
    name: 'Desk dock',
    tagline: 'Low base / fixed rake / cable channel',
    description:
      'Fixed-angle dock for a phone or a small interface. Rake is fixed at 13 degrees from vertical, cable channel runs through the base. No moving parts, two printed shells and one machined counterplate.',
    version: '2.0',
    printed_volume: 74.0,
    hardware_volume: 22.0,
    printed_parts: 5,
    hardware_parts: 2,
    default_arm_mm: 100,
    min_arm_mm: 60,
    max_arm_mm: 120,
    spec: {
      envelope_mm: [101, 93, 84],
      tolerance: '+/- 0.20 mm',
      hardware: 'M4 stainless, 4x rubber foot',
      mount: 'desk, freestanding',
      load: '1.2 kg static',
    },
  },
]

const MATERIALS = [
  {
    code: 'AL-6061',
    name: 'Anodized aluminium 6061-T6',
    family: 'metal',
    density: 2.7,
    price_per_kg: 24.0,
    flow_cm3_h: 6.0,
    finish_cost: 6.5,
    finish_note: 'Type II anodize, 12 um, matte',
    lead_time_days: 5,
    colors: [
      { code: 'AL-GR', name: 'Graphite', hex: '#3A3A38', roughness_hint: 0.34 },
      { code: 'AL-SV', name: 'Raw silver', hex: '#C6C6C0', roughness_hint: 0.28 },
      { code: 'AL-OR', name: 'Signal orange', hex: '#FF4500', roughness_hint: 0.36 },
    ],
  },
  {
    code: 'ABS-M30',
    name: 'Matte ABS M30',
    family: 'polymer',
    density: 1.04,
    price_per_kg: 28.0,
    flow_cm3_h: 11.0,
    finish_cost: 0.0,
    finish_note: 'Bead blast, matte 14 um',
    lead_time_days: 3,
    colors: [
      { code: 'AB-BN', name: 'Bone', hex: '#D9D6CC', roughness_hint: 0.86 },
      { code: 'AB-GR', name: 'Graphite', hex: '#262624', roughness_hint: 0.84 },
      { code: 'AB-OR', name: 'Signal orange', hex: '#E8420A', roughness_hint: 0.82 },
      { code: 'AB-OL', name: 'Olive', hex: '#5A5C43', roughness_hint: 0.88 },
    ],
  },
  {
    code: 'CF-PA12',
    name: 'Carbon fibre PA12',
    family: 'polymer',
    density: 1.06,
    price_per_kg: 96.0,
    flow_cm3_h: 8.5,
    finish_cost: 4.0,
    finish_note: 'Chopped carbon 12% w/w, sealed',
    lead_time_days: 6,
    colors: [
      { code: 'CF-NT', name: 'Carbon weave', hex: '#1A1A18', roughness_hint: 0.42 },
      { code: 'CF-GR', name: 'Graphite', hex: '#2E2E2B', roughness_hint: 0.46 },
      { code: 'CF-OR', name: 'Signal orange', hex: '#C93D08', roughness_hint: 0.44 },
    ],
  },
]

export const CATALOG = {
  currency: CURRENCY,
  max_quantity: MAX_QUANTITY,
  sizes: SIZES,
  walls: WALLS,
  infills: INFILLS,
  models: MODELS,
  materials: MATERIALS,
}

/* ---------------- pricing (backend/app/pricing.py) ---------------- */

const SIZE_SCALE = Object.fromEntries(SIZES.map((item) => [item.code, item.scale]))
const WALL_FACTOR = { 1.6: 0.88, 2.4: 1.0, 3.2: 1.16 }
const INFILL_MASS = { 15: 0.58, 35: 0.8, 60: 1.0 }
const INFILL_FLOW = { 15: 1.12, 35: 1.0, 60: 0.86 }

const MACHINE_RATE = 3.5
const LABOUR_COST = 4.2
const MARGIN = 2.3
const HARDWARE_DENSITY = 2.7
const HARDWARE_PRICE_KG = 9.8
const QTY_TIERS = [
  [10, 0.82],
  [5, 0.88],
  [2, 0.94],
  [1, 1.0],
]

const roundHalf = (value) => Math.ceil(value * 2.0) / 2.0
// Python: round(value + 1e-9, 2) — half-up on the decimal representation.
const money = (value) => Math.round((value + 1e-9) * 100) / 100
const round1 = (value) => Math.round(value * 10) / 10

function qtyDiscount(quantity) {
  for (const [threshold, factor] of QTY_TIERS) {
    if (quantity >= threshold) return factor
  }
  return 1.0
}

export function normaliseConfig(input = {}) {
  return {
    model_code: String(input.model_code || '').trim().toUpperCase(),
    material_code: String(input.material_code || '').trim().toUpperCase(),
    color_code: String(input.color_code || '').trim().toUpperCase(),
    size: input.size === undefined ? 'M' : input.size,
    arm_length_mm: Number(input.arm_length_mm),
    wall_mm: Number(input.wall_mm),
    infill_pct: Number(input.infill_pct),
    quantity: input.quantity === undefined ? 1 : Math.trunc(Number(input.quantity)),
  }
}

function resolve(config) {
  const model = MODELS.find((item) => item.code === config.model_code)
  if (!model) throw new ApiError('unknown model code', 422, 'model_code')
  const material = MATERIALS.find((item) => item.code === config.material_code)
  if (!material) throw new ApiError('unknown material code', 422, 'material_code')
  const color = material.colors.find((item) => item.code === config.color_code)
  if (!color) throw new ApiError('color is not available for this material', 422, 'color_code')
  if (!SIZES.some((item) => item.code === config.size)) {
    throw new ApiError('size must be S, M or L', 422, 'size')
  }
  if (!Number.isInteger(config.arm_length_mm) || config.arm_length_mm < 40 || config.arm_length_mm > 200) {
    throw new ApiError('arm length must be 40..200 mm', 422, 'arm_length_mm')
  }
  if (!(config.arm_length_mm >= model.min_arm_mm && config.arm_length_mm <= model.max_arm_mm)) {
    throw new ApiError(`arm length must be ${model.min_arm_mm}..${model.max_arm_mm} mm`, 422, 'arm_length_mm')
  }
  if (!WALLS.includes(config.wall_mm)) throw new ApiError('wall must be 1.6, 2.4 or 3.2 mm', 422, 'wall_mm')
  if (!INFILLS.includes(config.infill_pct)) throw new ApiError('infill must be 15, 35 or 60 %', 422, 'infill_pct')
  if (!Number.isInteger(config.quantity) || config.quantity < 1) {
    throw new ApiError('quantity must be at least 1', 422, 'quantity')
  }
  if (config.quantity > MAX_QUANTITY) throw new ApiError(`quantity limit is ${MAX_QUANTITY}`, 422, 'quantity')
  return { model, material, color }
}

function canonical(config) {
  return JSON.stringify({
    arm: config.arm_length_mm,
    color: config.color_code,
    infill: config.infill_pct,
    material: config.material_code,
    model: config.model_code,
    qty: config.quantity,
    size: config.size,
    wall: config.wall_mm,
  })
}

function quoteRef(config) {
  return sha256(canonical(config)).slice(0, 12).toUpperCase()
}

export function calculateQuote(input) {
  const config = normaliseConfig(input)
  const { model, material } = resolve(config)

  const scale = SIZE_SCALE[config.size]
  const armRatio = config.arm_length_mm / model.default_arm_mm
  const armFactor = 0.72 + 0.28 * armRatio

  const printedVolume = model.printed_volume * scale ** 3 * WALL_FACTOR[config.wall_mm] * armFactor
  const hardwareVolume = model.hardware_volume * scale ** 3

  const massPrinted = printedVolume * material.density * INFILL_MASS[config.infill_pct]
  const massHardware = hardwareVolume * HARDWARE_DENSITY
  const massG = massPrinted + massHardware

  const flow = material.flow_cm3_h * INFILL_FLOW[config.infill_pct]
  let printMinutes =
    (printedVolume / flow) * 60.0 + model.printed_parts * 6.0 + model.hardware_parts * 2.5 + 8.0
  printMinutes = Math.round(printMinutes)

  const materialCost =
    (massPrinted / 1000.0) * material.price_per_kg + (massHardware / 1000.0) * HARDWARE_PRICE_KG
  const machineCost = (printMinutes / 60.0) * MACHINE_RATE
  const finishCost = material.finish_cost * (scale >= 1.0 ? 1.0 : 0.92)
  const subtotal = materialCost + machineCost + finishCost + LABOUR_COST

  const unitPrice = roundHalf(subtotal * MARGIN)
  const discount = qtyDiscount(config.quantity)
  const total = roundHalf(unitPrice * config.quantity * discount)
  const leadTime =
    material.lead_time_days + (config.quantity > 5 ? 1 : 0) + (material.family === 'metal' ? 2 : 0)

  const lines = [
    { code: 'MAT', label: 'material', amount: money(materialCost), unit: CURRENCY },
    { code: 'MCH', label: 'machine time', amount: money(machineCost), unit: CURRENCY },
    { code: 'FIN', label: 'surface finish', amount: money(finishCost), unit: CURRENCY },
    { code: 'ASM', label: 'assembly + qc', amount: money(LABOUR_COST), unit: CURRENCY },
    { code: 'MGN', label: 'margin', amount: money(unitPrice - subtotal), unit: CURRENCY },
  ]

  return {
    quote_ref: quoteRef(config),
    currency: CURRENCY,
    unit_price: money(unitPrice),
    discount,
    total: money(total),
    mass_g: round1(massG),
    volume_cm3: round1(printedVolume + hardwareVolume),
    print_minutes: printMinutes,
    lead_time_days: leadTime,
    lines,
    config,
  }
}

/* ---------------- browser storage (demo stand-in for SQLite) ---------------- */

const CONFIG_KEY = 'forma01.demo.configurations.v1'
const ORDER_KEY = 'forma01.demo.orders.v1'
const memory = { configs: {}, orders: [] }

function readStore(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : fallback
  } catch {
    return fallback
  }
}

function writeStore(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

function allConfigs() {
  return { ...memory.configs, ...readStore(CONFIG_KEY, {}) }
}

function allOrders() {
  const stored = readStore(ORDER_KEY, [])
  return [...memory.orders, ...(Array.isArray(stored) ? stored : [])]
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // backend alphabet without O, 0, I, 1

function shortHash() {
  const used = allConfigs()
  for (let attempt = 0; attempt < 16; attempt += 1) {
    const bytes = new Uint8Array(7)
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes)
    else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256)
    let code = ''
    for (const byte of bytes) code += ALPHABET[byte % ALPHABET.length]
    if (!used[code]) return code
  }
  throw new ApiError('hash space exhausted', 503)
}

function orderNumber() {
  const now = new Date()
  const yy = String(now.getUTCFullYear()).slice(2)
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0')
  const bytes = new Uint8Array(2)
  if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes)
  else for (let i = 0; i < 2; i += 1) bytes[i] = Math.floor(Math.random() * 256)
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase()
  return `FRM-${yy}${mm}-${hex}`
}

/* ---------------- request helpers ---------------- */

function abortError() {
  try {
    return new DOMException('The operation was aborted.', 'AbortError')
  } catch {
    const error = new Error('The operation was aborted.')
    error.name = 'AbortError'
    return error
  }
}

function delay(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal && signal.aborted) {
      reject(abortError())
      return
    }
    const timer = setTimeout(() => {
      if (signal) signal.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    function onAbort() {
      clearTimeout(timer)
      reject(abortError())
    }
    if (signal) signal.addEventListener('abort', onAbort, { once: true })
  })
}

/* ---------------- api (same shape as the FastAPI client) ---------------- */

export const api = {
  base: 'local demo / browser storage',
  demo: true,

  async health() {
    return { status: 'ok', database: 'browser storage (demo)', telegram: 'stub', version: '1.0.0' }
  },

  async catalog(signal) {
    await delay(90, signal)
    return JSON.parse(JSON.stringify(CATALOG))
  },

  async quote(config, signal) {
    await delay(120, signal)
    return calculateQuote(config)
  },

  async saveConfiguration(config) {
    const quote = calculateQuote(config)
    const hash = shortHash()
    const row = { hash, created_at: new Date().toISOString(), config: quote.config }
    memory.configs[hash] = row
    const stored = readStore(CONFIG_KEY, {})
    stored[hash] = row
    writeStore(CONFIG_KEY, stored)
    return { hash: row.hash, created_at: row.created_at, config: row.config, quote }
  },

  async getConfiguration(code) {
    await delay(80)
    const key = String(code || '').trim().toUpperCase()
    const row = allConfigs()[key]
    if (!row) throw new ApiError('configuration not found', 404)
    return { hash: row.hash, created_at: row.created_at, config: normaliseConfig(row.config), quote: calculateQuote(row.config) }
  },

  async createOrder(payload) {
    await delay(180)
    const hash = String(payload && payload.config_hash ? payload.config_hash : '').trim().toUpperCase()
    const minLength = 7
    const maxLength = 12
    if (!/^[0-9A-Za-z]+$/.test(hash) || hash.length < minLength || hash.length > maxLength) {
      throw new ApiError('invalid configuration hash', 422, 'config_hash')
    }
    const row = allConfigs()[hash]
    if (!row) throw new ApiError('configuration not found', 404)

    const name = String(payload.name || '').trim()
    const contact = String(payload.contact || '').trim()
    const note = String(payload.note || '').trim()
    if (name.length < 2) throw new ApiError('name must be at least 2 characters', 422, 'name')
    if (name.length > 80) throw new ApiError('name must be at most 80 characters', 422, 'name')
    if (contact.length < 3) throw new ApiError('contact must be at least 3 characters', 422, 'contact')
    if (contact.length > 140) throw new ApiError('contact must be at most 140 characters', 422, 'contact')
    if (note.length > 600) throw new ApiError('note must be at most 600 characters', 422, 'note')

    const quote = calculateQuote(row.config)
    const order = {
      number: orderNumber(),
      config_hash: hash,
      status: 'queued',
      telegram_status: 'stub',
      total: quote.total,
      currency: quote.currency,
      created_at: new Date().toISOString(),
      quote,
      customer: { name, contact, note },
    }
    memory.orders.unshift(order)
    const stored = readStore(ORDER_KEY, [])
    const list = Array.isArray(stored) ? stored : []
    list.unshift(order)
    writeStore(ORDER_KEY, list.slice(0, 50))
    return order
  },

  listOrders() {
    return allOrders()
  },
}

/* ---------------- SHA-256 (sync, no dependencies) ---------------- */

const SHA_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
])

function sha256(text) {
  const bytes = new TextEncoder().encode(text)
  const length = bytes.length
  const total = (((length + 9 + 63) >> 6) << 6)
  const msg = new Uint8Array(total)
  msg.set(bytes)
  msg[length] = 0x80
  const view = new DataView(msg.buffer)
  view.setUint32(total - 8, Math.floor(length / 0x20000000))
  view.setUint32(total - 4, (length << 3) >>> 0)

  const h = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ])
  const w = new Uint32Array(64)
  const rotr = (value, bits) => (value >>> bits) | (value << (32 - bits))

  for (let offset = 0; offset < total; offset += 64) {
    for (let i = 0; i < 16; i += 1) w[i] = view.getUint32(offset + i * 4)
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0
    }
    let a = h[0]
    let b = h[1]
    let c = h[2]
    let d = h[3]
    let e = h[4]
    let f = h[5]
    let g = h[6]
    let hh = h[7]
    for (let i = 0; i < 64; i += 1) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)
      const ch = (e & f) ^ (~e & g)
      const t1 = (hh + S1 + ch + SHA_K[i] + w[i]) >>> 0
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)
      const maj = (a & b) ^ (a & c) ^ (b & c)
      const t2 = (S0 + maj) >>> 0
      hh = g
      g = f
      f = e
      e = (d + t1) >>> 0
      d = c
      c = b
      b = a
      a = (t1 + t2) >>> 0
    }
    h[0] = (h[0] + a) >>> 0
    h[1] = (h[1] + b) >>> 0
    h[2] = (h[2] + c) >>> 0
    h[3] = (h[3] + d) >>> 0
    h[4] = (h[4] + e) >>> 0
    h[5] = (h[5] + f) >>> 0
    h[6] = (h[6] + g) >>> 0
    h[7] = (h[7] + hh) >>> 0
  }
  return Array.from(h, (value) => value.toString(16).padStart(8, '0')).join('')
}
