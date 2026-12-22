import { useEffect, useState } from 'react'
import { api } from '../api'
import { money, pad } from '../format'

const TELEGRAM_LABELS = {
  sent: 'sent',
  stub: 'stub / local demo',
  failed: 'failed / stored',
  pending: 'pending',
}

function deliveryNote(status) {
  if (status === 'sent') return 'Demo build: the request was stored locally in this browser. Nothing was sent to a server.'
  if (status === 'failed') return 'Demo build: the request was stored locally in this browser. Nothing was sent to a server.'
  return 'Demo build only — the request is stored in this browser (localStorage). Nothing was sent to FORMA, charged or queued for production.'
}

export default function OrderPanel({ open, onClose, configHash, config, catalog, quote }) {
  const [form, setForm] = useState({ name: '', contact: '', note: '' })
  const [state, setState] = useState('idle')
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (!open) return
    setState('idle')
    setResult(null)
    setError('')
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const model = catalog?.models.find((item) => item.code === config?.model_code)
  const material = catalog?.materials.find((item) => item.code === config?.material_code)
  const color = material?.colors.find((item) => item.code === config?.color_code)

  const submit = async (event) => {
    event.preventDefault()
    if (!configHash) {
      setError('configuration is not stored yet')
      return
    }
    if (form.name.trim().length < 2) {
      setError('name / minimum 2 characters')
      return
    }
    if (form.contact.trim().length < 3) {
      setError('contact / minimum 3 characters')
      return
    }
    setState('busy')
    setError('')
    try {
      const order = await api.createOrder({
        config_hash: configHash,
        name: form.name.trim(),
        contact: form.contact.trim(),
        note: form.note.trim(),
      })
      setResult(order)
      setState('done')
    } catch (requestError) {
      setError(requestError.message || 'request failed')
      setState('error')
    }
  }

  return (
    <div className={`fixed inset-0 z-50 ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open}>
      <div
        className={`absolute inset-0 bg-black/70 transition-opacity duration-200 ${open ? 'opacity-100' : 'opacity-0'}`}
        onClick={onClose}
      />
      <aside
        className={`absolute right-0 top-0 flex h-full w-full max-w-[440px] flex-col border-l border-line bg-graphite transition-transform duration-300 ease-out ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="demo build request"
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-line px-5">
          <div className="flex items-baseline gap-3">
            <span className="label !text-bone">demo request</span>
            <span className="num text-[10px] text-dim">{configHash ? `#${configHash}` : 'draft'}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="font-mono text-[10px] uppercase tracking-label text-muted transition-colors duration-120 hover:text-bone"
          >
            close
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {state === 'done' && result ? (
            <div className="px-5 py-6">
              <div className="label !text-signal">demo request stored</div>
              <div className="mt-2 num text-[26px] leading-none text-bone">{result.number}</div>
              <p className="mt-3 font-mono text-[11px] leading-relaxed text-muted">
                {deliveryNote(result.telegram_status)}
              </p>

              <dl className="mt-6 border-t border-line">
                {[
                  ['model', `${config?.model_code} / ${config?.size}`],
                  ['finish', `${material?.code} / ${color?.name}`],
                  ['batch', `${pad(config?.quantity)} pcs`],
                  ['total', money(result.total)],
                  ['telegram', TELEGRAM_LABELS[result.telegram_status] || result.telegram_status],
                  ['status', result.status],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-baseline justify-between gap-3 border-b border-line py-2.5">
                    <dt className="label">{label}</dt>
                    <dd className="num text-right text-[11px] text-bone">{value}</dd>
                  </div>
                ))}
              </dl>

              <button type="button" className="btn mt-6 w-full" onClick={onClose}>
                close
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="px-5 py-6">
              <div className="border border-line p-3">
                <div className="flex items-baseline justify-between">
                  <span className="label">build</span>
                  <span className="num text-[10px] text-dim">{configHash ? `#${configHash}` : 'unsaved'}</span>
                </div>
                <div className="mt-2 text-[13px] text-bone">{model ? `${model.code} / ${model.name}` : '—'}</div>
                <div className="mt-1 font-mono text-[10px] leading-relaxed text-dim">
                  {material ? material.name : '—'}
                  {color ? ` / ${color.name}` : ''}
                  {config ? ` / ${config.size} / arm ${config.arm_length_mm} mm` : ''}
                </div>
                <div className="mt-1 font-mono text-[10px] leading-relaxed text-dim">
                  {config ? `wall ${config.wall_mm} mm / infill ${config.infill_pct}% / qty ${config.quantity}` : '—'}
                </div>
                <div className="mt-3 flex items-baseline justify-between border-t border-line pt-2">
                  <span className="label">total</span>
                  <span className="num text-[15px] text-bone">{quote ? money(quote.total) : '—'}</span>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                <label className="block">
                  <span className="label">name</span>
                  <input
                    className="field mt-1"
                    value={form.name}
                    onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
                    placeholder="name or company"
                    maxLength={80}
                    minLength={2}
                    required
                    autoComplete="name"
                  />
                </label>
                <label className="block">
                  <span className="label">contact</span>
                  <input
                    className="field mt-1"
                    value={form.contact}
                    onChange={(event) => setForm((prev) => ({ ...prev, contact: event.target.value }))}
                    placeholder="you@example.com or @handle"
                    maxLength={140}
                    minLength={3}
                    required
                    autoComplete="email"
                  />
                </label>
                <label className="block">
                  <span className="label">note</span>
                  <textarea
                    className="field mt-1 h-20 resize-none py-2"
                    value={form.note}
                    onChange={(event) => setForm((prev) => ({ ...prev, note: event.target.value }))}
                    placeholder="deadline, packaging, tolerances"
                    maxLength={600}
                  />
                </label>
              </div>

              {error ? (
                <div className="mt-4 border border-orange px-2 py-1.5 font-mono text-[10px] leading-snug text-orange">
                  {error}
                </div>
              ) : null}

              <button type="submit" className="btn btn-primary mt-5 w-full" disabled={state === 'busy' || !quote}>
                {state === 'busy' ? 'transmitting' : 'send request'}
              </button>

              <p className="mt-3 font-mono text-[9px] leading-relaxed text-dim">
                Concept demo: nothing is transmitted, charged or produced. The quote is recalculated locally and the
                request is kept in this browser only.
              </p>
            </form>
          )}
        </div>
      </aside>
    </div>
  )
}
