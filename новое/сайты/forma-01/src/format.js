const currency = new Intl.NumberFormat('en-GB', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const integer = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 })

export const money = (value) => currency.format(Number(value || 0))
export const int = (value) => integer.format(Number(value || 0))
export const grams = (value) => `${Number(value || 0).toFixed(1)} g`
export const cubic = (value) => `${Number(value || 0).toFixed(1)} cm³`
export const millimetres = (value) => `${Math.round(Number(value || 0))} mm`

export function duration(minutes) {
  const total = Math.max(0, Math.round(Number(minutes) || 0))
  const hours = Math.floor(total / 60)
  const rest = total % 60
  return `${hours} h ${String(rest).padStart(2, '0')} m`
}

export function shortDuration(minutes) {
  const total = Math.max(0, Math.round(Number(minutes) || 0))
  return `${Math.floor(total / 60)}h${String(total % 60).padStart(2, '0')}`
}

export function pad(value, size = 2) {
  return String(value).padStart(size, '0')
}
