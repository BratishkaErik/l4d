import type { CurrencyCode, UnitType } from '~/types/api'
import { CURRENCY_MAP, UNIT_MAP } from '~/config/constants'
import { parseLocalDate } from './expiry'

const RU_SHORT_MONTHS = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']

export function formatPrice(amount: number, currency: CurrencyCode = 'KZT'): string {
  const symbol = CURRENCY_MAP[currency]?.symbol ?? '₸'
  const rounded = Math.round((amount || 0) * 100) / 100
  const hasDecimals = Math.abs(rounded % 1) > 0.001
  const formatted = new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  }).format(rounded)
  return `${formatted} ${symbol}`
}

export function formatNumber(value: number, maxDecimals = 1): string {
  return new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  }).format(value || 0)
}

export function formatQuantity(quantity: number, unit: UnitType): string {
  return `${formatNumber(quantity, 2)} ${UNIT_MAP[unit].shortLabel}`
}

export function formatUnitPrice(
  price: number,
  quantity: number,
  unit: UnitType,
  currency: CurrencyCode = 'KZT',
): string {
  if (!price || !quantity || quantity <= 0) return ''
  const meta = UNIT_MAP[unit]
  if (unit === 'PIECE') {
    return `${formatPrice(price / quantity, currency)} / шт`
  }
  if (unit === 'KILOGRAM') {
    return `${formatPrice(price / quantity, currency)} / кг`
  }
  if (unit === 'LITER') {
    return `${formatPrice(price / quantity, currency)} / л`
  }
  if (unit === 'GRAM') {
    return `${formatPrice((price / quantity) * 100, currency)} / 100 г`
  }
  if (unit === 'MILLILITER') {
    return `${formatPrice((price / quantity) * 100, currency)} / 100 мл`
  }
  return `${formatPrice(price / quantity, currency)} / ${meta.shortLabel}`
}

export function formatShortDate(isoDate: string): string {
  const d = parseLocalDate(isoDate)
  const day = d.getDate()
  const month = RU_SHORT_MONTHS[d.getMonth()] ?? ''
  const currentYear = new Date().getFullYear()
  if (d.getFullYear() !== currentYear) {
    return `${day} ${month} ${d.getFullYear()}`
  }
  return `${day} ${month}`
}

export function formatDateTime(isoInstant: string | null): string {
  if (!isoInstant) return '—'
  const d = new Date(isoInstant)
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}

export function pluralizeItems(count: number): string {
  const abs = Math.abs(count)
  const mod10 = abs % 10
  const mod100 = abs % 100
  if (mod100 >= 11 && mod100 <= 14) return 'продуктов'
  if (mod10 === 1) return 'продукт'
  if (mod10 >= 2 && mod10 <= 4) return 'продукта'
  return 'продуктов'
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}
