import { useRef, useState } from 'react'
import AnimatedNumber from './AnimatedNumber'
import { cubic, duration, grams, money, pad } from '../format'

function Section({ index, title, note, id, children }) {
  return (
    <section id={id} className="border-b border-line px-5 py-5" data-intro>
      <div className="flex items-baseline justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <span className="num text-[10px] text-orange">{index}</span>
          <span className="label !text-bone">{title}</span>
        </div>
        {note ? <span className="label text-right">{note}</span> : null}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  )
}

function Segmented({ options, value, onChange, suffix = '' }) {
  return (
    <div className="flex gap-1">
      {options.map((option) => {
        const optionValue = typeof option === 'object' ? option.value : option
        const label = typeof option === 'object' ? option.label : option
        return (
          <button
            key={String(optionValue)}
            type="button"
            onClick={() => onChange(optionValue)}
            className={`seg ${value === optionValue ? 'seg-active' : ''}`}
            aria-pressed={value === optionValue}
          >
            {label}
            {suffix}
          </button>
        )
      })}
    </div>
  )
}

export default function ConfigPanel({
  catalog,
  config,
  quote,
  quoteState,
  quoteError,
  share,
  shareState,
  shareUrl,
  apiState,
  onModel,
  onMaterial,
  onColor,
  onPatch,
  onShare,
  onOrder,
}) {
  const [breakdown, setBreakdown] = useState(false)
  const scrollRef = useRef(null)

  const jumpTo = (id) => {
    const container = scrollRef.current
    if (!container) return
    const target = container.querySelector(`#${id}`)
    if (!target) return
    const top = target.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop
    container.scrollTo({ top, behavior: 'smooth' })
  }

  if (!catalog || !config) {
    return (
      <aside className="flex min-h-[420px] flex-col border-t border-line bg-graphite lg:min-h-0 lg:border-l lg:border-t-0">
        <div className="flex h-11 items-center justify-between border-b border-line px-5">
          <span className="label !text-bone">configuration</span>
          <span className="num text-[10px] text-dim">{apiState === 'offline' ? 'offline' : 'loading'}</span>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6">
          <span className="font-mono text-[11px] text-muted">
            {apiState === 'offline' ? 'no catalog / demo api offline' : 'reading catalog…'}
          </span>
          <span className="font-mono text-[9px] text-dim">local demo engine / browser storage</span>
        </div>
      </aside>
    )
  }

  const model = catalog.models.find((item) => item.code === config.model_code) || catalog.models[0]
  const material = catalog.materials.find((item) => item.code === config.material_code) || catalog.materials[0]
  const ready = Boolean(quote) && quoteState !== 'error'
  const armLabel = model.code === 'DS-03' ? 'panel height' : 'arm length'

  const rows = [
    ['mass', quote ? grams(quote.mass_g) : '—'],
    ['volume', quote ? cubic(quote.volume_cm3) : '—'],
    ['print', quote ? duration(quote.print_minutes) : '—'],
    ['lead', quote ? `${quote.lead_time_days} d` : '—'],
    ['batch', `× ${pad(config.quantity)}`],
    ['unit', quote ? money(quote.unit_price) : '—'],
  ]

  return (
    <aside className="flex flex-col border-t border-line bg-graphite lg:min-h-0 lg:border-l lg:border-t-0">
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-line px-5" data-intro>
        <span className="label !text-bone">configuration</span>
        <span className="num text-[10px] text-dim">{share ? `#${share}` : 'draft'}</span>
      </div>

      <div className="flex shrink-0 border-b border-line">
        {[
          ['panel-model', '01', 'model'],
          ['panel-finish', '02', 'finish'],
          ['panel-geometry', '03', 'geometry'],
        ].map(([id, index, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => jumpTo(id)}
            className="flex h-8 flex-1 items-center justify-center gap-2 border-r border-line font-mono text-[9px] uppercase tracking-label text-muted transition-colors duration-120 last:border-r-0 hover:bg-graphite2 hover:text-bone"
          >
            <span className="text-dim">{index}</span>
            {label}
          </button>
        ))}
      </div>

      <div ref={scrollRef} className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
        <Section id="panel-model" index="01" title="model" note={`rev ${model.version}`}>
          <div className="border-t border-line">
            {catalog.models.map((item) => {
              const active = item.code === config.model_code
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => onModel(item.code)}
                  className={`flex w-full items-start gap-3 border-b border-line px-2 py-3 text-left transition-colors duration-120 ${
                    active ? 'bg-graphite2' : 'hover:bg-graphite2'
                  }`}
                  aria-pressed={active}
                >
                  <span className={`mt-[5px] h-2 w-2 shrink-0 ${active ? 'bg-orange' : 'border border-line'}`} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="num text-[11px] text-bone">{item.code}</span>
                      <span className="label">{item.printed_parts + item.hardware_parts} pcs</span>
                    </span>
                    <span className="mt-1 block text-[13px] leading-tight text-bone">{item.name}</span>
                    <span className="mt-1 block font-mono text-[10px] leading-snug text-dim">{item.tagline}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </Section>

        <Section id="panel-finish" index="02" title="finish" note={`lead ${material.lead_time_days} d`}>
          <div className="border-t border-line">
            {catalog.materials.map((item) => {
              const active = item.code === config.material_code
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => onMaterial(item.code)}
                  className={`flex w-full items-start gap-3 border-b border-line px-2 py-3 text-left transition-colors duration-120 ${
                    active ? 'bg-graphite2' : 'hover:bg-graphite2'
                  }`}
                  aria-pressed={active}
                >
                  <span className={`mt-[5px] h-2 w-2 shrink-0 ${active ? 'bg-orange' : 'border border-line'}`} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="num text-[11px] text-bone">{item.code}</span>
                      <span className="label">{item.family}</span>
                    </span>
                    <span className="mt-1 block text-[13px] leading-tight text-bone">{item.name}</span>
                    <span className="mt-1 block font-mono text-[10px] leading-snug text-dim">{item.finish_note}</span>
                  </span>
                </button>
              )
            })}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
            {material.colors.map((color) => {
              const active = color.code === config.color_code
              return (
                <button
                  key={color.code}
                  type="button"
                  onClick={() => onColor(color.code)}
                  className="group flex items-center gap-2.5 text-left"
                  aria-pressed={active}
                >
                  <span className={`swatch ${active ? 'swatch-active' : ''}`} style={{ background: color.hex }} />
                  <span className="min-w-0">
                    <span className={`block truncate text-[11px] ${active ? 'text-bone' : 'text-muted group-hover:text-bone'}`}>
                      {color.name}
                    </span>
                    <span className="block num text-[9px] text-dim">{color.code}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </Section>

        <Section id="panel-geometry" index="03" title="geometry" note={`${model.min_arm_mm}–${model.max_arm_mm} mm`}>
          <div className="flex items-baseline justify-between">
            <span className="label">size class</span>
            <span className="num text-[10px] text-dim">{config.size}</span>
          </div>
          <div className="mt-2">
            <Segmented
              options={catalog.sizes.map((size) => ({ value: size.code, label: size.code }))}
              value={config.size}
              onChange={(value) => onPatch({ size: value })}
            />
          </div>

          <div className="mt-5">
            <div className="flex items-baseline justify-between">
              <span className="label">{armLabel}</span>
              <span className="num text-[12px] text-bone">{config.arm_length_mm} mm</span>
            </div>
            <input
              type="range"
              className="rng mt-2"
              min={model.min_arm_mm}
              max={model.max_arm_mm}
              step={1}
              value={config.arm_length_mm}
              onChange={(event) => onPatch({ arm_length_mm: Number(event.target.value) })}
              aria-label={`${armLabel} in millimetres`}
            />
            <div className="mt-1 flex items-center justify-between gap-3">
              <span className="num text-[9px] text-dim">{model.min_arm_mm}</span>
              <span className="tick-row flex-1" />
              <span className="num text-[9px] text-dim">{model.max_arm_mm}</span>
            </div>
          </div>

          <div className="mt-5">
            <div className="flex items-baseline justify-between">
              <span className="label">wall</span>
              <span className="num text-[10px] text-dim">mm</span>
            </div>
            <div className="mt-2">
              <Segmented
                options={catalog.walls.map((wall) => ({ value: wall, label: wall.toFixed(1) }))}
                value={config.wall_mm}
                onChange={(value) => onPatch({ wall_mm: value })}
              />
            </div>
          </div>

          <div className="mt-5">
            <div className="flex items-baseline justify-between">
              <span className="label">infill</span>
              <span className="num text-[10px] text-dim">%</span>
            </div>
            <div className="mt-2">
              <Segmented
                options={catalog.infills.map((infill) => ({ value: infill, label: String(infill) }))}
                value={config.infill_pct}
                onChange={(value) => onPatch({ infill_pct: value })}
              />
            </div>
          </div>

          <div className="mt-5 flex items-end justify-between gap-4">
            <div>
              <span className="label">batch</span>
              <div className="mt-2 flex h-9 items-center border border-line">
                <button
                  type="button"
                  onClick={() => onPatch({ quantity: Math.max(1, config.quantity - 1) })}
                  className="h-full w-9 text-muted transition-colors duration-120 hover:bg-bone hover:text-graphite"
                  aria-label="decrease quantity"
                >
                  −
                </button>
                <span className="num w-12 text-center text-[13px]">{pad(config.quantity)}</span>
                <button
                  type="button"
                  onClick={() => onPatch({ quantity: Math.min(catalog.max_quantity, config.quantity + 1) })}
                  className="h-full w-9 text-muted transition-colors duration-120 hover:bg-bone hover:text-graphite"
                  aria-label="increase quantity"
                >
                  +
                </button>
              </div>
            </div>
            <div className="text-right">
              <span className="label">max</span>
              <div className="num mt-2 h-9 leading-9 text-[11px] text-dim">{pad(catalog.max_quantity)} pcs</div>
            </div>
          </div>
        </Section>
      </div>

      <div className="shrink-0 border-t border-line bg-graphite px-5 pb-4 pt-4" data-intro>
        <div className="flex items-baseline justify-between">
          <span className="label !text-bone">output</span>
          <button
            type="button"
            onClick={() => setBreakdown((value) => !value)}
            className={`font-mono text-[9px] uppercase tracking-label transition-colors duration-120 ${
              quoteState === 'calc' ? 'text-orange' : quoteState === 'error' ? 'text-orange' : 'text-muted hover:text-bone'
            }`}
          >
            {quoteState === 'calc' ? 'calculating' : quoteState === 'error' ? 'quote rejected' : breakdown ? 'hide lines' : 'show lines'}
          </button>
        </div>

        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5">
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-2 border-b border-linesoft pb-1">
              <dt className="label">{label}</dt>
              <dd className="num text-[11px] text-bone">{value}</dd>
            </div>
          ))}
        </dl>

        {breakdown && quote ? (
          <div className="mt-3 space-y-1 border border-line p-2">
            {quote.lines.map((line) => (
              <div key={line.code} className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-[9px] uppercase tracking-technical text-dim">
                  {line.code} / {line.label}
                </span>
                <span className="num text-[10px] text-muted">{money(line.amount)}</span>
              </div>
            ))}
            {quote.discount < 1 ? (
              <div className="flex items-baseline justify-between gap-2 border-t border-line pt-1">
                <span className="font-mono text-[9px] uppercase tracking-technical text-orange">
                  qty tier / −{Math.round((1 - quote.discount) * 100)}%
                </span>
                <span className="num text-[10px] text-orange">{quote.discount.toFixed(2)}×</span>
              </div>
            ) : null}
          </div>
        ) : null}

        {quoteState === 'error' ? (
          <div className="mt-3 border border-orange px-2 py-1.5 font-mono text-[10px] leading-snug text-orange">
            {quoteError || 'demo engine rejected the configuration'}
          </div>
        ) : null}

        <div className="mt-3 flex items-end justify-between border-t border-line pt-3">
          <div>
            <span className="label">total</span>
            <div className="mt-1 font-mono text-[9px] text-dim">
              {quote ? `${quote.currency} / incl. assembly` : 'demo quote'}
            </div>
          </div>
          <AnimatedNumber value={quote ? quote.total : 0} format={money} className="num text-[24px] leading-none" />
        </div>

        <div className="mt-1 flex items-center justify-between">
          <span className="num text-[9px] text-dim">{quote ? `ref ${quote.quote_ref}` : 'ref —'}</span>
          <span className="num text-[9px] text-dim">{quote ? `mass ${quote.mass_g} g` : '—'}</span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            className="btn"
            onClick={onShare}
            disabled={!ready || shareState === 'busy'}
          >
            {shareState === 'busy' ? 'saving' : shareState === 'copied' ? 'link copied' : 'share build'}
          </button>
          <button type="button" className="btn btn-primary" onClick={onOrder} disabled={!ready}>
            request build
          </button>
        </div>

        {shareState === 'manual' && shareUrl ? (
          <div className="mt-2 select-all truncate border border-line px-2 py-1 font-mono text-[9px] text-muted">
            {shareUrl}
          </div>
        ) : null}
        {shareState === 'error' ? (
          <div className="mt-2 font-mono text-[9px] uppercase tracking-technical text-orange">
            save failed / local storage unavailable
          </div>
        ) : null}
      </div>
    </aside>
  )
}
