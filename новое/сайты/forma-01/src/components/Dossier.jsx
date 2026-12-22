const PARTS = [
  ['P-101', 'base plate', '6061-T6, machined', '96 g'],
  ['P-102', 'column', 'printed, 2.4 mm wall', '12 g'],
  ['P-103', 'knuckle', 'printed + steel axle', '14 g'],
  ['P-104', 'load arm', 'printed, ribbed', '22 g'],
  ['P-105', 'jaw head', 'printed + M6 screw', '12 g'],
]

const FORMULA = [
  ['material', 'printed mass × €/kg + hardware mass × €9.80/kg'],
  ['machine', 'minutes ÷ 60 × €3.50'],
  ['finish', 'per material, €0.00–6.50'],
  ['assembly', '€4.20 flat'],
  ['unit', 'subtotal × 2.30, rounded to €0.50'],
  ['total', 'unit × batch × tier'],
]

const ENDPOINTS = [
  ['GET', '/api/catalog', 'models, finishes, colors, limits'],
  ['POST', '/api/quote', 'local pricing model, no writes'],
  ['POST', '/api/configurations', 'store build in browser, short hash'],
  ['GET', '/api/configurations/{hash}', 'load build saved in this browser'],
  ['POST', '/api/orders', 'store demo request locally (stub)'],
]

export default function Dossier({ catalog, apiBase }) {
  return (
    <section id="dossier" className="border-t border-line bg-graphite">
      <div className="flex items-center justify-between border-b border-line px-5 py-4 lg:px-10">
        <div className="flex items-baseline gap-3">
          <span className="num text-[10px] text-orange">04</span>
          <span className="label !text-bone">dossier</span>
        </div>
        <span className="label hidden sm:block">technical appendix / demo rev 1.0</span>
      </div>

      <div className="border-b border-line bg-graphite2 px-5 py-4 lg:px-10" data-reveal>
        <div className="flex items-start gap-3">
          <span className="mt-[5px] h-2 w-2 shrink-0 bg-orange" />
          <p className="max-w-[760px] text-[12px] leading-relaxed text-muted">
            <span className="text-bone">Concept demo.</span> FORMA / 01 is a fictional product line built as a
            portfolio piece. The original prototype ran on FastAPI + SQLite; this published build ships the same
            catalog, pricing model and API contract as an in-browser demo engine. Quotes are estimates, shared builds
            and &laquo;requests&raquo; live in this browser&rsquo;s localStorage only — nothing is sent, charged or
            manufactured.
          </p>
        </div>
      </div>

      <div className="grid border-b border-line lg:grid-cols-2 lg:divide-x lg:divide-line">
        <article className="border-b border-line px-5 py-10 lg:border-b-0 lg:px-10 lg:py-14" data-reveal>
          <div className="mb-4 flex items-baseline justify-between">
            <span className="label">01 / assembly</span>
            <span className="label">nominal / mk-01</span>
          </div>
          <h2 className="max-w-[440px] text-[24px] font-normal leading-[1.15] tracking-[-0.01em]">
            Four printed modules, three machined inserts, one M6 lead screw.
          </h2>
          <p className="mt-5 max-w-[460px] text-[13px] leading-relaxed text-muted">
            Every joint is serviceable with a 3 mm hex key. No adhesive, no threaded inserts in printed walls, no
            captive nuts. Modules are interchangeable between the MK, AR and DS bodies.
          </p>

          <div className="mt-8 border-t border-line">
            <div className="grid grid-cols-[64px_1fr_1fr_56px] gap-2 border-b border-line py-2">
              <span className="label">p/n</span>
              <span className="label">part</span>
              <span className="label">process</span>
              <span className="label text-right">mass</span>
            </div>
            {PARTS.map(([code, part, process, mass]) => (
              <div key={code} className="grid grid-cols-[64px_1fr_1fr_56px] gap-2 border-b border-line py-2.5">
                <span className="num text-[10px] text-bone">{code}</span>
                <span className="text-[12px] text-bone">{part}</span>
                <span className="font-mono text-[10px] leading-snug text-dim">{process}</span>
                <span className="num text-right text-[10px] text-muted">{mass}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 font-mono text-[9px] leading-relaxed text-dim">
            Nominal values, size M, 35% infill. Actual mass is recalculated per configuration.
          </p>
        </article>

        <article className="px-5 py-10 lg:px-10 lg:py-14" data-reveal>
          <div className="flex items-baseline justify-between">
            <span className="label">02 / materials</span>
            <span className="label">density / finish / lead</span>
          </div>
          <div className="mt-6 border-t border-line">
            {(catalog?.materials || []).map((material) => (
              <div key={material.code} className="border-b border-line py-3.5">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="num text-[11px] text-bone">{material.code}</span>
                  <span className="num text-[10px] text-muted">{material.density.toFixed(2)} g/cm³</span>
                </div>
                <div className="mt-1 flex items-baseline justify-between gap-4">
                  <span className="text-[12px] text-bone">{material.name}</span>
                  <span className="num text-[10px] text-dim">{material.lead_time_days} d</span>
                </div>
                <div className="mt-1 font-mono text-[10px] leading-snug text-dim">{material.finish_note}</div>
              </div>
            ))}
          </div>

          <div className="mt-8">
            <span className="label">03 / quote model</span>
            <div className="mt-4 border-t border-line">
              {FORMULA.map(([key, value]) => (
                <div key={key} className="grid grid-cols-[88px_1fr] gap-3 border-b border-line py-2">
                  <span className="font-mono text-[10px] uppercase tracking-technical text-muted">{key}</span>
                  <span className="font-mono text-[10px] leading-snug text-bone">{value}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 font-mono text-[9px] leading-relaxed text-dim">
              Batch tiers: 2→0.94, 5→0.88, 10→0.82. Mass = volume × density × infill factor. Print time = volume ÷
              flow + 6 min per printed part + 2.5 min per hardware part.
            </p>
          </div>
        </article>
      </div>

      <div className="grid border-b border-line lg:grid-cols-[1fr_1fr] lg:divide-x lg:divide-line">
        <article className="border-b border-line px-5 py-10 lg:border-b-0 lg:px-10" data-reveal>
          <div className="flex items-baseline justify-between">
            <span className="label">05 / interface — contract ported to the browser demo</span>
            <span className="num text-[9px] text-dim">{apiBase}</span>
          </div>
          <div className="mt-5 border-t border-line">
            {ENDPOINTS.map(([method, path, note]) => (
              <div key={path} className="flex items-baseline gap-3 border-b border-line py-2.5">
                <span className={`w-10 shrink-0 font-mono text-[9px] uppercase ${method === 'GET' ? 'text-signal' : 'text-orange'}`}>
                  {method}
                </span>
                <span className="num min-w-0 flex-1 truncate text-[10px] text-bone">{path}</span>
                <span className="hidden font-mono text-[9px] text-dim sm:block">{note}</span>
              </div>
            ))}
          </div>
        </article>

        <article className="px-5 py-10 lg:px-10" data-reveal>
          <span className="label">06 / stack</span>
          <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4">
            {[
              ['frontend', 'React 18 / Vite 5'],
              ['render', 'Three.js r169 / WebGL2'],
              ['motion', 'GSAP 3.12 / ScrollTrigger'],
              ['styles', 'Tailwind 3.4 / custom tokens'],
              ['demo engine', 'ported FastAPI pricing / API contract'],
              ['storage', 'localStorage / in-memory fallback'],
            ].map(([key, value]) => (
              <div key={key} className="border-t border-line pt-2">
                <div className="label">{key}</div>
                <div className="mt-1 font-mono text-[11px] leading-snug text-bone">{value}</div>
              </div>
            ))}
          </div>
          <p className="mt-6 max-w-[420px] font-mono text-[9px] leading-relaxed text-dim">
            Geometry is generated at runtime from extruded profiles and instanced knurling. No external model files,
            no post-processing passes, no environment maps loaded from disk, no fonts or scripts from a CDN. The
            original backend lived in FastAPI + Pydantic + SQLAlchemy + SQLite with an optional Telegram stub.
          </p>
        </article>
      </div>

      <div className="flex flex-col gap-2 px-5 py-6 sm:flex-row sm:items-center sm:justify-between lg:px-10">
        <span className="font-mono text-[9px] uppercase tracking-label text-dim">
          forma / 01 — fictional concept, 2026
        </span>
        <span className="font-mono text-[9px] uppercase tracking-label text-dim">
          demo build 1.0.0 / local quote engine · no real orders or payments
        </span>
      </div>
    </section>
  )
}
