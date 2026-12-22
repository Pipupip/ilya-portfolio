export default function Rail() {
  const items = ['spec', 'finish', 'output', 'dossier']

  return (
    <aside className="hidden flex-col justify-between border-r border-line py-5 lg:flex">
      <div className="flex flex-col items-center gap-5">
        {items.map((item, index) => (
          <div key={item} className="flex flex-col items-center gap-2" title={item}>
            <span className="num text-[10px] text-dim">{String(index + 1).padStart(2, '0')}</span>
            <span className={`h-5 w-px ${index === 0 ? 'bg-orange' : 'bg-line'}`} />
          </div>
        ))}
      </div>

      <div className="flex flex-col items-center gap-3">
        <span className="label rotate-180 [writing-mode:vertical-rl]">scroll</span>
        <span className="h-8 w-px bg-line" />
      </div>
    </aside>
  )
}
