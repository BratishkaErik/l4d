/**
 * DTO-контракты, строго согласованные с планируемым бэкендом на Kotlin + Spring Boot 4 (Jackson).
 *
 * Соглашения:
 * - Идентификаторы: UUID в виде строки
 * - Календарные даты (LocalDate): 'YYYY-MM-DD'
 * - Временные метки (Instant): ISO-8601 UTC 'YYYY-MM-DDTHH:mm:ssZ'
 * - Enum-значения: UPPER_SNAKE_CASE (нативная сериализация Kotlin enum class)
 * - Денежные значения: BigDecimal на бэкенде / number (до 2 знаков) на фронтенде
 */

export type FoodCategory =
  | 'DAIRY'
  | 'MEAT'
  | 'VEGETABLES'
  | 'FRUITS'
  | 'DRINKS'
  | 'BAKERY'
  | 'GRAINS'
  | 'SAUCES'
  | 'READY_MEAL'
  | 'FROZEN'
  | 'SWEETS'
  | 'OTHER'

export type StorageZone = 'MAIN' | 'DOOR' | 'CRISPER' | 'FREEZER'

export type UnitType = 'GRAM' | 'KILOGRAM' | 'MILLILITER' | 'LITER' | 'PIECE'

export type ExpiryStatus = 'EXPIRED' | 'EXPIRING_SOON' | 'FRESH'

export type CurrencyCode = 'RUB' | 'KZT' | 'USD' | 'EUR'

export type NutritionBasis = 'PER_100' | 'PER_UNIT'

export type ConsumeReason = 'EATEN' | 'WASTED'

export type Gender = 'MALE' | 'FEMALE'

export type ActivityLevel = 'SEDENTARY' | 'LIGHT' | 'MODERATE' | 'ACTIVE' | 'VERY_ACTIVE'

export type FitnessGoal = 'LOSE' | 'MAINTAIN' | 'GAIN'

export type MealType = 'BREAKFAST' | 'LUNCH' | 'DINNER' | 'SNACK'

export type DiaryDayStatus = 'OPEN' | 'ARCHIVED'

/**
 * Запись о съеденном продукте / приёме пищи в дневнике калорий.
 * Таблица: diary_entries
 */
export interface DiaryEntryDto {
  id: string
  date: string // LocalDate YYYY-MM-DD
  mealType: MealType
  fridgeItemId: string | null
  templateId: string | null
  name: string
  category: FoodCategory
  quantity: number
  unit: UnitType
  caloriesKcal: number
  proteinG: number
  fatG: number
  carbsG: number
  cost: number
  currency: CurrencyCode
  notes: string | null
  eatenAt: string // Instant
}

export interface CreateDiaryEntryRequest {
  mealType: MealType
  fridgeItemId?: string | null
  templateId?: string | null
  /** Если true и указан fridgeItemId — автоматически списать количество из холодильника */
  deductFromFridge?: boolean
  name: string
  category: FoodCategory
  quantity: number
  unit: UnitType
  caloriesKcal: number
  proteinG: number
  fatG: number
  carbsG: number
  cost?: number
  currency?: CurrencyCode
  notes?: string | null
}

/**
 * День в дневнике калорий (текущий или архивированный в историю).
 * Таблица: diary_days
 */
export interface DiaryDayDto {
  id: string
  date: string // LocalDate YYYY-MM-DD (UNIQUE)
  status: DiaryDayStatus
  calorieGoalSnapshot: number
  proteinGoalG: number
  fatGoalG: number
  carbsGoalG: number
  totalCaloriesKcal: number
  totalProteinG: number
  totalFatG: number
  totalCarbsG: number
  totalCost: number
  currency: CurrencyCode
  notes: string | null
  archivedAt: string | null // Instant
  entries: DiaryEntryDto[]
  createdAt: string
  updatedAt: string
}

export interface ArchiveDiaryDayRequest {
  notes?: string | null
}

/**
 * Профиль человека для автоматического расчёта нормы КБЖУ.
 * В Kotlin / JPA: @Embeddable data class NutritionProfileDto(...)
 */
export interface NutritionProfileDto {
  gender: Gender
  ageYears: number
  heightCm: number
  weightKg: number
  activityLevel: ActivityLevel
  goal: FitnessGoal
  peopleCount: number
}

/**
 * Встраиваемый объект КБЖУ.
 * В Kotlin / JPA: @Embeddable data class NutritionDto(...)
 */
export interface NutritionDto {
  caloriesKcal: number
  proteinG: number
  fatG: number
  carbsG: number
}

/**
 * Справочник сохранённых продуктов (шаблоны с запомненным КБЖУ и ценой).
 * GET /api/v1/food-templates
 */
export interface FoodTemplateDto {
  id: string
  name: string
  brand: string | null
  category: FoodCategory
  defaultZone: StorageZone
  defaultUnit: UnitType
  defaultQuantity: number
  defaultShelfLifeDays: number
  defaultPrice: number
  currency: CurrencyCode
  nutritionBasis: NutritionBasis
  nutrition: NutritionDto
  notes: string | null
  usageCount: number
  lastUsedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface CreateFoodTemplateRequest {
  name: string
  brand?: string | null
  category: FoodCategory
  defaultZone: StorageZone
  defaultUnit: UnitType
  defaultQuantity: number
  defaultShelfLifeDays: number
  defaultPrice: number
  currency?: CurrencyCode
  nutritionBasis: NutritionBasis
  nutrition: NutritionDto
  notes?: string | null
}

export type UpdateFoodTemplateRequest = Partial<CreateFoodTemplateRequest>

/**
 * Конкретная позиция продукта в холодильнике.
 * GET /api/v1/fridge-items
 */
export interface FridgeItemDto {
  id: string
  templateId: string | null
  name: string
  brand: string | null
  category: FoodCategory
  zone: StorageZone
  quantity: number
  initialQuantity: number
  unit: UnitType
  price: number
  currency: CurrencyCode
  nutritionBasis: NutritionBasis
  nutrition: NutritionDto
  purchasedAt: string // LocalDate YYYY-MM-DD
  expiresAt: string // LocalDate YYYY-MM-DD
  openedAt: string | null // LocalDate YYYY-MM-DD
  notes: string | null
  createdAt: string // Instant
  updatedAt: string // Instant
  /**
   * Бэкенд может возвращать вычисленный статус и остаток дней.
   * Если отсутствуют, фронтенд надёжно пересчитает их по expiresAt и порогам настроек.
   */
  daysLeft?: number
  status?: ExpiryStatus
}

export interface CreateFridgeItemRequest {
  templateId?: string | null
  name: string
  brand?: string | null
  category: FoodCategory
  zone: StorageZone
  quantity: number
  unit: UnitType
  price: number
  currency?: CurrencyCode
  nutritionBasis: NutritionBasis
  nutrition: NutritionDto
  purchasedAt: string
  expiresAt: string
  openedAt?: string | null
  notes?: string | null
  /**
   * Если true — бэкенд автоматически создаёт/обновляет FoodTemplate
   * с этим названием, КБЖУ и ценой.
   */
  saveAsTemplate?: boolean
  defaultShelfLifeDays?: number
}

export interface UpdateFridgeItemRequest {
  name?: string
  brand?: string | null
  category?: FoodCategory
  zone?: StorageZone
  quantity?: number
  unit?: UnitType
  price?: number
  currency?: CurrencyCode
  nutritionBasis?: NutritionBasis
  nutrition?: NutritionDto
  purchasedAt?: string
  expiresAt?: string
  openedAt?: string | null
  notes?: string | null
  saveAsTemplate?: boolean
}

export interface ConsumeFridgeItemRequest {
  amount: number
  reason: ConsumeReason
}

/**
 * Настройки пользователя / холодильника.
 * GET / PUT /api/v1/settings
 */
export interface FridgeSettingsDto {
  /** Дней до срока и меньше — красный (по умолчанию 0: просрочено + сегодня) */
  dangerThresholdDays: number
  /** Дней до срока и меньше — жёлтый (по умолчанию 3: 1..3 дня) */
  warningThresholdDays: number
  currency: CurrencyCode
  dailyCalorieGoal: number
  /** Опциональный профиль параметров человека для авторасчёта КБЖУ */
  nutritionProfile?: NutritionProfileDto | null
}

/**
 * Агрегированная сводка по холодильнику.
 * GET /api/v1/fridge-items/summary
 */
export interface FridgeSummaryDto {
  totalItems: number
  expiredCount: number
  expiringSoonCount: number
  freshCount: number
  totalValue: number
  atRiskValue: number
  totalCaloriesKcal: number
  totalProteinG: number
  totalFatG: number
  totalCarbsG: number
  currency: CurrencyCode
}

/**
 * Query-параметры фильтрации списка продуктов.
 */
export interface FridgeItemsQuery {
  search?: string
  status?: ExpiryStatus | 'ALL'
  category?: FoodCategory | 'ALL'
  zone?: StorageZone | 'ALL'
  sortBy?: 'expiresAt' | 'createdAt' | 'price' | 'calories' | 'name'
  sortDir?: 'asc' | 'desc'
  page?: number
  size?: number
}

/**
 * Стандартный ответ Spring Data Page (в упрощённом виде).
 */
export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

/**
 * RFC 7807 ProblemDetail (стандартный формат ошибок в Spring Boot 3+/4+).
 */
export interface ProblemDetailDto {
  type?: string
  title?: string
  status: number
  detail?: string
  instance?: string
  errors?: Record<string, string>
}

export interface HealthResponseDto {
  status: 'UP' | 'DOWN'
  service?: string
  version?: string
  timestamp?: string
}

export interface ExportBundleDto {
  schemaVersion: 1
  exportedAt: string
  settings: FridgeSettingsDto
  templates: FoodTemplateDto[]
  items: FridgeItemDto[]
  diaryDays?: DiaryDayDto[]
}
