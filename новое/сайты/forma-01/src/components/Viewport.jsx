import { useState } from 'react'
import { int, pad } from '../format'

const VIEWS = [
  { code: 'solid', label: 'solid' },
  { code: 'wireframe', label: 'wire' },
  { code: 'exploded', label: 'exploded' },
]

const PRESETS = [
  { code: 'hero', label: 'frame' },
  { code: 'front', label: 'front' },
  { code: 'side', label: 'side' },
  { code: 'top', label: 'top' },
]

export default function Viewport({
  viewportRef,
  canvasRef,
  model,
  metrics,
  view,
  onView,
  onPreset,
  apiState,
  glState = 'on',
  onRetry,
}) {
  const [touched, setTouched] = useState(false)
  const glOff = glState === 'off'

  return (
    <section
      ref={viewportRef}
      onPointerDown={() => setTouched(true)}
      className="relative min-h-[380px] touch-none overflow-hidden bg-graphite"
    >
      <canvas ref={canvasRef} className={`absolute inset-0 h-full w-full ${glOff ? 'hidden' : ''}`} />

      <span className="pointer-events-none absolute left-3 top-3 z-10 h-2.5 w-2.5 border-l border-t border-line" />
      <span className="pointer-events-none absolute right-3 top-3 z-10 h-2.5 w-2.5 border-r border-t border-line" />
      <span className="pointer-events-none absolute bottom-3 left-3 z-10 h-2.5 w-2.5 border-b border-l border-line" />
      <span className="pointer-events-none absolute bottom-3 right-3 z-10 h-2.5 w-2.5 border-b border-r border-line" />

      <div className="pointer-events-none absolute left-5 top-5 z-10 max-w-[280px]" data-intro>
        <div className="label flex items-center gap-2">
          <span className="inline-block h-1.5 w-1.5 bg-orange" />
          fig. 01 / {model ? model.code : '—'}
        </div>
        <div className="mt-2 text-[13px] leading-snug text-bone">{model ? model.name : 'awaiting catalog'}</div>
        <div className="mt-1 hidden font-mono text-[10px] leading-relaxed text-dim sm:block">
          {model ? model.tagline : 'local demo catalog'}
        </div>
      </div>

      <div className="absolute right-4 top-4 z-10 flex border border-line bg-graphite">
        {VIEWS.map((item) => (
          <button
            key={item.code}
            type="button"
            onClick={() => onView(item.code)}
            disabled={glOff}
            className={`hud-btn ${view === item.code ? 'hud-btn-active' : ''} disabled:pointer-events-none disabled:opacity-40`}
            aria-pressed={view === item.code}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="pointer-events-none absolute left-1/2 top-1/2 z-0 -translate-x-1/2 -translate-y-1/2">
        <div className="relative h-4 w-4 opacity-50">
          <span className="absolute left-1/2 top-0 h-4 w-px -translate-x-1/2 bg-line" />
          <span className="absolute left-0 top-1/2 h-px w-4 -translate-y-1/2 bg-line" />
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-5 left-5 z-10 hidden space-y-1 sm:block" data-intro>
        <div className="flex items-baseline gap-3">
          <span className="label w-[72px]">envelope</span>
          <span className="num text-[10px] text-bone">
            {metrics
              ? `${Math.round(metrics.x)} × ${Math.round(metrics.y)} × ${Math.round(metrics.z)} mm`
              : '— × — × — mm'}
          </span>
        </div>
        <div className="flex items-baseline gap-3">
          <span className="label w-[72px]">triangles</span>
          <span className="num text-[10px] text-bone">{metrics ? int(metrics.triangles) : '—'}</span>
        </div>
        <div className="flex items-baseline gap-3">
          <span className="label w-[72px]">parts</span>
          <span className="num text-[10px] text-bone">{metrics ? pad(metrics.parts) : '—'}</span>
        </div>
        <div className="flex items-baseline gap-3">
          <span className="label w-[72px]">units</span>
          <span className="num text-[10px] text-dim">millimetre / y-up</span>
        </div>
      </div>

      <div className="absolute bottom-5 right-4 z-10 hidden flex-col items-end gap-3 sm:flex">
        <div className="flex items-center gap-1">
          {PRESETS.map((preset) => (
            <button
              key={preset.code}
              type="button"
              onClick={() => onPreset(preset.code)}
              disabled={glOff}
              className="hud-btn border-b-transparent disabled:pointer-events-none disabled:opacity-40"
            >
              {preset.label}
            </button>
          ))}
        </div>
        <div
          className={`font-mono text-[9px] uppercase tracking-label text-dim transition-opacity duration-200 ${
            touched ? 'opacity-0' : 'opacity-100'
          }`}
        >
          {glOff ? '3d viewport unavailable' : 'drag orbit / scroll zoom'}
        </div>
      </div>

      {glOff && apiState !== 'offline' && (
        <div className="absolute inset-0 z-[5] flex items-center justify-center px-5">
          <div className="w-full max-w-[360px] border border-line bg-graphite/90 p-5">
            <div className="label flex items-center gap-2 !text-orange">
              <span className="h-1.5 w-1.5 bg-orange" />
              webgl unavailable
            </div>
            <p className="mt-3 font-mono text-[11px] leading-relaxed text-muted">
              This browser or GPU cannot start WebGL, so the live 3D preview is switched off. The configurator, the
              demo quote and the request form keep working.
            </p>
            <div className="mt-3 font-mono text-[9px] uppercase tracking-label text-dim">
              three.js r169 / webgl2 required for viewport
            </div>
          </div>
        </div>
      )}

      {view === 'exploded' && (
        <div className="pointer-events-none absolute left-1/2 top-4 z-10 -translate-x-1/2 border border-orange px-2 py-1">
          <span className="font-mono text-[9px] uppercase tracking-label text-orange">exploded / separation 1.00</span>
        </div>
      )}

      {apiState === 'offline' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-graphite/95">
          <div className="w-full max-w-[360px] border border-line bg-graphite p-6">
            <div className="label flex items-center gap-2 !text-orange">
              <span className="h-1.5 w-1.5 bg-orange" />
              demo catalog offline
            </div>
            <p className="mt-3 font-mono text-[11px] leading-relaxed text-muted">
              The local demo catalog could not be loaded in this browser. Re-link to try again.
            </p>
            <div className="mt-4 border border-line bg-graphite2 p-2 font-mono text-[10px] text-bone">
              in-browser demo engine / localStorage
            </div>
            <button type="button" onClick={onRetry} className="btn mt-4 w-full">
              retry link
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
