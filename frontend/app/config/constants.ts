import type {
  CurrencyCode,
  FoodCategory,
  FridgeSettingsDto,
  StorageZone,
  UnitType,
} from '~/types/api'
import type { CategoryMeta, CurrencyMeta, UnitMeta, ZoneMeta } from '~/types/domain'

export const DEFAULT_SETTINGS: FridgeSettingsDto = {
  dangerThresholdDays: 0,
  warningThresholdDays: 3,
  currency: 'KZT',
  dailyCalorieGoal: 2200,
}

export const STORAGE_KEYS = {
  ITEMS: 'l4d.fridge.items.v2',
  TEMPLATES: 'l4d.fridge.templates.v2',
  SETTINGS: 'l4d.fridge.settings.v2',
  DIARY_DAYS: 'l4d.fridge.diary.v1',
  API_CONFIG_OVERRIDE: 'l4d.fridge.apiConfig.v1',
  VIEW_MODE: 'l4d.fridge.viewMode.v1',
} as const

export const ICONIFY_BASE = 'https://api.iconify.design/fluent-emoji-flat'

export const CATEGORIES: CategoryMeta[] = [
  { value: 'DAIRY', label: 'Молочное', shortLabel: 'Молоко', emoji: '🥛', iconUrl: `${ICONIFY_BASE}/glass-of-milk.svg`, color: '#0369a1', bg: '#e0f2fe' },
  { value: 'MEAT', label: 'Мясо и рыба', shortLabel: 'Мясо', emoji: '🥩', iconUrl: `${ICONIFY_BASE}/cut-of-meat.svg`, color: '#b91c1c', bg: '#fee2e2' },
  { value: 'VEGETABLES', label: 'Овощи и зелень', shortLabel: 'Овощи', emoji: '🥦', iconUrl: `${ICONIFY_BASE}/broccoli.svg`, color: '#15803d', bg: '#dcfce7' },
  { value: 'FRUITS', label: 'Фрукты и ягоды', shortLabel: 'Фрукты', emoji: '🍎', iconUrl: `${ICONIFY_BASE}/red-apple.svg`, color: '#c2410c', bg: '#ffedd5' },
  { value: 'DRINKS', label: 'Напитки', shortLabel: 'Напитки', emoji: '🧃', iconUrl: `${ICONIFY_BASE}/beverage-box.svg`, color: '#0f766e', bg: '#ccfbf1' },
  { value: 'BAKERY', label: 'Выпечка и хлеб', shortLabel: 'Хлеб', emoji: '🥖', iconUrl: `${ICONIFY_BASE}/baguette-bread.svg`, color: '#a16207', bg: '#fef9c3' },
  { value: 'GRAINS', label: 'Крупы и яйца', shortLabel: 'Крупы/Яйца', emoji: '🥚', iconUrl: `${ICONIFY_BASE}/egg.svg`, color: '#854d0e', bg: '#fef3c7' },
  { value: 'SAUCES', label: 'Соусы, паста и специи', shortLabel: 'Соусы', emoji: '🍝', iconUrl: `${ICONIFY_BASE}/jar.svg`, color: '#7e22ce', bg: '#f3e8ff' },
  { value: 'READY_MEAL', label: 'Готовые блюда', shortLabel: 'Готовое', emoji: '🍱', iconUrl: `${ICONIFY_BASE}/bento-box.svg`, color: '#4338ca', bg: '#e0e7ff' },
  { value: 'FROZEN', label: 'Заморозка', shortLabel: 'Заморозка', emoji: '🧊', iconUrl: `${ICONIFY_BASE}/ice.svg`, color: '#1d4ed8', bg: '#dbeafe' },
  { value: 'SWEETS', label: 'Сладости', shortLabel: 'Сладкое', emoji: '🍫', iconUrl: `${ICONIFY_BASE}/chocolate-bar.svg`, color: '#9d174d', bg: '#fce7f3' },
  { value: 'OTHER', label: 'Другое', shortLabel: 'Другое', emoji: '📦', iconUrl: `${ICONIFY_BASE}/package.svg`, color: '#475569', bg: '#f1f5f9' },
]

export const CATEGORY_MAP: Record<FoodCategory, CategoryMeta> = Object.fromEntries(
  CATEGORIES.map(c => [c.value, c]),
) as Record<FoodCategory, CategoryMeta>

export const STORAGE_ZONES: ZoneMeta[] = [
  { value: 'MAIN', label: 'Основная камера', shortLabel: 'Камера' },
  { value: 'CRISPER', label: 'Ящик для овощей', shortLabel: 'Ящик' },
  { value: 'DOOR', label: 'Дверца', shortLabel: 'Дверца' },
  { value: 'FREEZER', label: 'Морозилка', shortLabel: 'Морозилка' },
]

export const ZONE_MAP: Record<StorageZone, ZoneMeta> = Object.fromEntries(
  STORAGE_ZONES.map(z => [z.value, z]),
) as Record<StorageZone, ZoneMeta>

export const UNITS: UnitMeta[] = [
  { value: 'GRAM', label: 'Граммы (г)', shortLabel: 'г', step: 50, baseFactorTo100: 0.01 },
  { value: 'KILOGRAM', label: 'Килограммы (кг)', shortLabel: 'кг', step: 0.1, baseFactorTo100: 10 },
  { value: 'MILLILITER', label: 'Миллилитры (мл)', shortLabel: 'мл', step: 100, baseFactorTo100: 0.01 },
  { value: 'LITER', label: 'Литры (л)', shortLabel: 'л', step: 0.25, baseFactorTo100: 10 },
  { value: 'PIECE', label: 'Штуки (шт)', shortLabel: 'шт', step: 1, baseFactorTo100: null },
]

export const UNIT_MAP: Record<UnitType, UnitMeta> = Object.fromEntries(
  UNITS.map(u => [u.value, u]),
) as Record<UnitType, UnitMeta>

export const CURRENCIES: CurrencyMeta[] = [
  { value: 'KZT', symbol: '₸', label: 'Казахстанский тенге (₸)' },
  { value: 'RUB', symbol: '₽', label: 'Российский рубль (₽)' },
  { value: 'USD', symbol: '$', label: 'Доллар США ($)' },
  { value: 'EUR', symbol: '€', label: 'Евро (€)' },
]

export const CURRENCY_MAP: Record<CurrencyCode, CurrencyMeta> = Object.fromEntries(
  CURRENCIES.map(c => [c.value, c]),
) as Record<CurrencyCode, CurrencyMeta>

export const QUICK_SHELF_LIFE_DAYS = [2, 3, 5, 7, 14, 30] as const

export const MEAL_TYPES = [
  { value: 'BREAKFAST', label: 'Завтрак', shortLabel: 'Завтрак', iconUrl: `${ICONIFY_BASE}/cooking.svg` },
  { value: 'LUNCH', label: 'Обед', shortLabel: 'Обед', iconUrl: `${ICONIFY_BASE}/bowl-with-spoon.svg` },
  { value: 'DINNER', label: 'Ужин', shortLabel: 'Ужин', iconUrl: `${ICONIFY_BASE}/bento-box.svg` },
  { value: 'SNACK', label: 'Перекус', shortLabel: 'Перекус', iconUrl: `${ICONIFY_BASE}/red-apple.svg` },
] as const
