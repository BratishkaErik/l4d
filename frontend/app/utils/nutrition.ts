import type { FridgeItemDto, NutritionBasis, NutritionDto, UnitType } from '~/types/api'
import { UNIT_MAP } from '~/config/constants'

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

/**
 * Множитель пересчёта количества продукта в базовые единицы КБЖУ
 * (либо в "сотни граммов/мл", либо в штуки).
 */
export function getNutritionMultiplier(
  quantity: number,
  unit: UnitType,
  basis: NutritionBasis,
): number {
  if (quantity <= 0) return 0
  if (basis === 'PER_UNIT') {
    return quantity
  }
  const meta = UNIT_MAP[unit]
  if (meta.baseFactorTo100 === null) {
    // Для штучных продуктов при PER_100 считаем пропорционально 1 шт = 100 г как безопасный фолбэк
    return quantity
  }
  return quantity * meta.baseFactorTo100
}

export function calcTotalNutrition(
  quantity: number,
  unit: UnitType,
  basis: NutritionBasis,
  nutrition: NutritionDto,
): NutritionDto {
  const multiplier = getNutritionMultiplier(quantity, unit, basis)
  return {
    caloriesKcal: Math.round((nutrition.caloriesKcal || 0) * multiplier),
    proteinG: round1((nutrition.proteinG || 0) * multiplier),
    fatG: round1((nutrition.fatG || 0) * multiplier),
    carbsG: round1((nutrition.carbsG || 0) * multiplier),
  }
}

export function calcRemainingValue(item: Pick<FridgeItemDto, 'price' | 'quantity' | 'initialQuantity'>): number {
  if (!item.price || item.quantity <= 0) return 0
  if (!item.initialQuantity || item.initialQuantity <= 0) return round2(item.price)
  const ratio = Math.min(1, Math.max(0, item.quantity / item.initialQuantity))
  return round2(item.price * ratio)
}

export function formatNutritionBasisLabel(basis: NutritionBasis, unit: UnitType): string {
  if (basis === 'PER_UNIT') {
    return `на 1 ${UNIT_MAP[unit].shortLabel}`
  }
  if (unit === 'MILLILITER' || unit === 'LITER') {
    return 'на 100 мл'
  }
  return 'на 100 г'
}

export function calcMacroPercents(nutrition: NutritionDto): {
  protein: number
  fat: number
  carbs: number
} {
  const pKcal = Math.max(0, nutrition.proteinG) * 4
  const fKcal = Math.max(0, nutrition.fatG) * 9
  const cKcal = Math.max(0, nutrition.carbsG) * 4
  const sum = pKcal + fKcal + cKcal
  if (sum <= 0) {
    return { protein: 33, fat: 33, carbs: 34 }
  }
  const protein = Math.round((pKcal / sum) * 100)
  const fat = Math.round((fKcal / sum) * 100)
  const carbs = Math.max(0, 100 - protein - fat)
  return { protein, fat, carbs }
}
