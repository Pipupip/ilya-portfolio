export default function StatusBar({ quoteRef }) {
  return (
    <footer className="flex min-h-7 shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line px-4 py-1.5">
      <span className="label !text-orange">concept demo / fictional brand</span>
      <span className="label hidden text-center lg:block">
        local demo engine — no real orders, payments or shipping · saved in this browser only
      </span>
      <span className="num text-[10px] text-dim">{quoteRef ? `quote ref ${quoteRef}` : 'quote ref —'}</span>
    </footer>
  )
}
