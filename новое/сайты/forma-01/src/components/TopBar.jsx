export default function TopBar({ apiState, clock, quoteRef }) {
  const stateLabel = apiState === 'online' ? 'demo api / local' : apiState === 'offline' ? 'demo api offline' : 'api link'
  const stateColor = apiState === 'online' ? 'bg-signal' : apiState === 'offline' ? 'bg-orange' : 'bg-muted'

  return (
    <header className="h-14 shrink-0 border-b border-line bg-graphite">
      <div className="grid h-full grid-cols-[56px_minmax(0,1fr)_auto]">
        <div className="flex items-center justify-center border-r border-line">
          <span className="h-2 w-2 bg-orange" />
        </div>

        <div className="flex min-w-0 items-center gap-5 px-4 md:px-5">
          <div className="flex shrink-0 items-baseline gap-1">
            <span className="text-[15px] font-medium tracking-[0.02em]">FORMA</span>
            <span className="font-mono text-[10px] text-orange">/01</span>
          </div>
          <span className="hidden h-4 w-px bg-line md:block" />
          <span className="label hidden truncate md:block">modular printed hardware — concept demo</span>
          <span className="label ml-auto hidden shrink-0 xl:block">configurator / demo 1.0.0</span>
        </div>

        <div className="flex items-stretch divide-x divide-line border-l border-line">
          <div className="flex items-center gap-2 px-3 md:px-4">
            <span className={`h-1.5 w-1.5 ${stateColor}`} />
            <span className="label whitespace-nowrap">{stateLabel}</span>
          </div>
          <div className="hidden items-center px-4 lg:flex">
            <span className="num text-[11px] text-muted">{clock}</span>
          </div>
          <div className="hidden items-center px-4 xl:flex">
            <span className="num text-[10px] text-dim">{quoteRef ? `ref ${quoteRef}` : 'ref —'}</span>
          </div>
        </div>
      </div>
    </header>
  )
}
