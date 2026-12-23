import type { ExpiryStatus, FridgeSettingsDto } from '~/types/api'
import { DEFAULT_SETTINGS } from '~/config/constants'

const MS_PER_DAY = 86_400_000

/**
 * Преобразует локальную дату в строку YYYY-MM-DD (без сдвигов часового пояса).
 */
export function toLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Парсит YYYY-MM-DD в полночь локального времени.
 */
export function parseLocalDate(isoDate: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate)
  if (!match) {
    const fallback = new Date()
    fallback.setHours(0, 0, 0, 0)
    return fallback
  }
  const year = Number(match[1])
  const month = Number(match[2]) - 1
  const day = Number(match[3])
  return new Date(year, month, day, 0, 0, 0, 0)
}

/**
 * Прибавляет целое число дней к локальной дате YYYY-MM-DD.
 */
export function addDaysToDate(isoDate: string, days: number): string {
  const d = parseLocalDate(isoDate)
  d.setDate(d.getDate() + Math.round(days))
  return toLocalDateString(d)
}

/**
 * Возвращает целую разницу в днях (expiresAt - today).
 * Отрицательное число означает просрочку.
 */
export function calcDaysLeft(expiresAt: string, referenceDate: Date = new Date()): number {
  const today = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    0,
    0,
    0,
    0,
  )
  const target = parseLocalDate(expiresAt)
  return Math.round((target.getTime() - today.getTime()) / MS_PER_DAY)
}

/**
 * Определяет статус светофора:
 * - EXPIRED (красный): daysLeft <= dangerThresholdDays (по умолчанию <= 0)
 * - EXPIRING_SOON (жёлтый): daysLeft <= warningThresholdDays (по умолчанию 1..3)
 * - FRESH (зелёный): daysLeft > warningThresholdDays (по умолчанию > 3)
 */
export function calcExpiryStatus(
  daysLeft: number,
  settings: Pick<FridgeSettingsDto, 'dangerThresholdDays' | 'warningThresholdDays'> = DEFAULT_SETTINGS,
): ExpiryStatus {
  if (daysLeft <= settings.dangerThresholdDays) {
    return 'EXPIRED'
  }
  if (daysLeft <= settings.warningThresholdDays) {
    return 'EXPIRING_SOON'
  }
  return 'FRESH'
}

export function pluralizeDays(days: number): string {
  const abs = Math.abs(days)
  const mod10 = abs % 10
  const mod100 = abs % 100
  if (mod100 >= 11 && mod100 <= 14) return 'дней'
  if (mod10 === 1) return 'день'
  if (mod10 >= 2 && mod10 <= 4) return 'дня'
  return 'дней'
}

export function formatExpiryLabel(daysLeft: number, status: ExpiryStatus): string {
  if (daysLeft < 0) {
    const overdue = Math.abs(daysLeft)
    return `Просрочено ${overdue} ${pluralizeDays(overdue)}`
  }
  if (daysLeft === 0) {
    return 'Истекает сегодня'
  }
  if (daysLeft === 1) {
    return 'Остался 1 день'
  }
  if (status === 'EXPIRING_SOON') {
    return `Осталось ${daysLeft} ${pluralizeDays(daysLeft)}`
  }
  return `Свежее · ${daysLeft} ${pluralizeDays(daysLeft)}`
}

/**
 * Возвращает прогресс оставшегося срока (0..100%) для полоски свежести на карточке.
 */
export function calcFreshnessProgress(
  purchasedAt: string,
  expiresAt: string,
  daysLeft: number,
): number {
  if (daysLeft < 0) return 0
  const start = parseLocalDate(purchasedAt).getTime()
  const end = parseLocalDate(expiresAt).getTime()
  const totalDays = Math.max(1, Math.round((end - start) / MS_PER_DAY))
  if (daysLeft === 0) return 6
  const ratio = (daysLeft / totalDays) * 100
  return Math.max(6, Math.min(100, Math.round(ratio)))
}
