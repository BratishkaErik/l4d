import type {
  CurrencyCode,
  ExpiryStatus,
  FoodCategory,
  FridgeItemDto,
  NutritionDto,
  StorageZone,
} from './api'

/**
 * Обогащённая модель продукта для отображения в UI
 * (с гарантированно вычисленным статусом, остатком дней, ценой остатка и суммарным КБЖУ).
 */
export interface FridgeItemView extends FridgeItemDto {
  daysLeft: number
  status: ExpiryStatus
  statusLabel: string
  freshnessProgress: number // 0..100
  totalNutrition: NutritionDto
  remainingValue: number
  unitPriceLabel: string
}

export interface CategoryMeta {
  value: FoodCategory
  label: string
  shortLabel: string
  emoji: string
  iconUrl: string
  color: string
  bg: string
}

export interface ZoneMeta {
  value: StorageZone
  label: string
  shortLabel: string
}

export interface UnitMeta {
  value: 'GRAM' | 'KILOGRAM' | 'MILLILITER' | 'LITER' | 'PIECE'
  label: string
  shortLabel: string
  step: number
  baseFactorTo100: number | null // null для штучных
}

export interface CurrencyMeta {
  value: CurrencyCode
  symbol: string
  label: string
}

export interface ToastMessage {
  id: string
  type: 'success' | 'error' | 'info' | 'warning'
  title: string
  description?: string
}

export type ViewMode = 'grid' | 'table'
export type ApiMode = 'mock' | 'http'

export interface FridgeFormPrefill {
  templateId?: string | null
  name?: string
  brand?: string | null
  category?: FoodCategory
  zone?: StorageZone
  quantity?: number
  unit?: 'GRAM' | 'KILOGRAM' | 'MILLILITER' | 'LITER' | 'PIECE'
  price?: number
  nutritionBasis?: 'PER_100' | 'PER_UNIT'
  nutrition?: NutritionDto
  shelfLifeDays?: number
  notes?: string | null
}
