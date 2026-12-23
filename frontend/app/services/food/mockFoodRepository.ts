import type {
  ArchiveDiaryDayRequest,
  ConsumeFridgeItemRequest,
  CreateDiaryEntryRequest,
  CreateFoodTemplateRequest,
  CreateFridgeItemRequest,
  DiaryDayDto,
  DiaryEntryDto,
  ExportBundleDto,
  FoodTemplateDto,
  FridgeItemDto,
  FridgeItemsQuery,
  FridgeSettingsDto,
  FridgeSummaryDto,
  HealthResponseDto,
  UpdateFoodTemplateRequest,
  UpdateFridgeItemRequest,
} from '~/types/api'
import type { FoodRepository } from './foodRepository'
import { DEFAULT_SETTINGS, STORAGE_KEYS } from '~/config/constants'
import { DEFAULT_NUTRITION_PROFILE, calculateDailyNutrition } from '~/utils/bmr'
import { addDaysToDate, calcDaysLeft, calcExpiryStatus, toLocalDateString } from '~/utils/expiry'
import { calcRemainingValue, calcTotalNutrition } from '~/utils/nutrition'
import { generateId } from '~/utils/format'

function nowIso(): string {
  return new Date().toISOString()
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

function buildSeedTemplates(): FoodTemplateDto[] {
  const created = nowIso()
  const base: Array<Omit<FoodTemplateDto, 'createdAt' | 'updatedAt' | 'lastUsedAt'>> = [
    {
      id: 'tpl-milk',
      name: 'Молоко 3,2%',
      brand: 'Amiran',
      category: 'DAIRY',
      defaultZone: 'DOOR',
      defaultUnit: 'MILLILITER',
      defaultQuantity: 1000,
      defaultShelfLifeDays: 6,
      defaultPrice: 680,
      currency: 'KZT',
      nutritionBasis: 'PER_100',
      nutrition: { caloriesKcal: 60, proteinG: 3.0, fatG: 3.2, carbsG: 4.7 },
      notes: 'Натуральное, живое',
      usageCount: 9,
    },
    {
      id: 'tpl-chicken',
      name: 'Куриное филе грудки',
      brand: 'Алель Агро',
      category: 'MEAT',
      defaultZone: 'MAIN',
      defaultUnit: 'GRAM',
      defaultQuantity: 700,
      defaultShelfLifeDays: 4,
      defaultPrice: 2150,
      currency: 'KZT',
      nutritionBasis: 'PER_100',
      nutrition: { caloriesKcal: 113, proteinG: 23.6, fatG: 1.9, carbsG: 0.4 },
      notes: 'Охлаждённое, в лотке',
      usageCount: 8,
    },
    {
      id: 'tpl-ayran',
      name: 'Айран 1,5%',
      brand: 'FoodMaster',
      category: 'DAIRY',
      defaultZone: 'DOOR',
      defaultUnit: 'MILLILITER',
      defaultQuantity: 900,
      defaultShelfLifeDays: 7,
      defaultPrice: 540,
      currency: 'KZT',
      nutritionBasis: 'PER_100',
      nutrition: { caloriesKcal: 42, proteinG: 2.9, fatG: 1.5, carbsG: 4.1 },
      notes: null,
      usageCount: 6,
    },
    {
      id: 'tpl-yogurt',
      name: 'Йогурт греческий 2%',
      brand: 'Lactel',
      category: 'DAIRY',
      defaultZone: 'MAIN',
      defaultUnit: 'GRAM',
      defaultQuantity: 250,
      defaultShelfLifeDays: 10,
      defaultPrice: 520,
      currency: 'KZT',
      nutritionBasis: 'PER_100',
      nutrition: { caloriesKcal: 67, proteinG: 8.0, fatG: 2.0, carbsG: 4.2 },
      notes: null,
      usageCount: 5,
    },
    {
      id: 'tpl-avocado',
      name: 'Авокадо Хасс',
      brand: null,
      category: 'FRUITS',
      defaultZone: 'CRISPER',
      defaultUnit: 'PIECE',
      defaultQuantity: 2,
      defaultShelfLifeDays: 4,
      defaultPrice: 980,
      currency: 'KZT',
      nutritionBasis: 'PER_UNIT',
      nutrition: { caloriesKcal: 240, proteinG: 3.0, fatG: 22.0, carbsG: 12.8 },
      notes: 'Спелое',
      usageCount: 4,
    },
    {
      id: 'tpl-bread',
      name: 'Хлеб цельнозерновой',
      brand: 'Аксай Нан',
      category: 'BAKERY',
      defaultZone: 'MAIN',
      defaultUnit: 'GRAM',
      defaultQuantity: 350,
      defaultShelfLifeDays: 5,
      defaultPrice: 380,
      currency: 'KZT',
      nutritionBasis: 'PER_100',
      nutrition: { caloriesKcal: 247, proteinG: 9.2, fatG: 3.4, carbsG: 43.0 },
      notes: 'В нарезке',
      usageCount: 7,
    },
    {
      id: 'tpl-eggs',
      name: 'Яйца куриные С0',
      brand: 'Казгер-Кус',
      category: 'GRAINS',
      defaultZone: 'DOOR',
      defaultUnit: 'PIECE',
      defaultQuantity: 10,
      defaultShelfLifeDays: 25,
      defaultPrice: 780,
      currency: 'KZT',
      nutritionBasis: 'PER_UNIT',
      nutrition: { caloriesKcal: 86, proteinG: 7.0, fatG: 6.3, carbsG: 0.4 },
      notes: 'Десяток',
      usageCount: 11,
    },
    {
      id: 'tpl-mozzarella',
      name: 'Сыр моцарелла мини',
      brand: 'President',
      category: 'DAIRY',
      defaultZone: 'MAIN',
      defaultUnit: 'GRAM',
      defaultQuantity: 150,
      defaultShelfLifeDays: 14,
      defaultPrice: 1190,
      currency: 'KZT',
      nutritionBasis: 'PER_100',
      nutrition: { caloriesKcal: 240, proteinG: 18.0, fatG: 18.0, carbsG: 1.0 },
      notes: 'В рассоле',
      usageCount: 3,
    },
    {
      id: 'tpl-tomato',
      name: 'Помидоры черри',
      brand: 'Шымкент',
      category: 'VEGETABLES',
      defaultZone: 'CRISPER',
      defaultUnit: 'GRAM',
      defaultQuantity: 250,
      defaultShelfLifeDays: 7,
      defaultPrice: 890,
      currency: 'KZT',
      nutritionBasis: 'PER_100',
      nutrition: { caloriesKcal: 24, proteinG: 1.1, fatG: 0.2, carbsG: 4.5 },
      notes: null,
      usageCount: 5,
    },
    {
      id: 'tpl-broccoli',
      name: 'Брокколи',
      brand: null,
      category: 'VEGETABLES',
      defaultZone: 'CRISPER',
      defaultUnit: 'GRAM',
      defaultQuantity: 400,
      defaultShelfLifeDays: 8,
      defaultPrice: 790,
      currency: 'KZT',
      nutritionBasis: 'PER_100',
      nutrition: { caloriesKcal: 34, proteinG: 2.8, fatG: 0.4, carbsG: 6.6 },
      notes: null,
      usageCount: 2,
    },
    {
      id: 'tpl-cottage',
      name: 'Творог 5%',
      brand: 'Amiran',
      category: 'DAIRY',
      defaultZone: 'MAIN',
      defaultUnit: 'GRAM',
      defaultQuantity: 300,
      defaultShelfLifeDays: 6,
      defaultPrice: 760,
      currency: 'KZT',
      nutritionBasis: 'PER_100',
      nutrition: { caloriesKcal: 121, proteinG: 16.0, fatG: 5.0, carbsG: 3.0 },
      notes: null,
      usageCount: 6,
    },
    {
      id: 'tpl-pesto',
      name: 'Паста с соусом песто',
      brand: 'Barilla',
      category: 'SAUCES',
      defaultZone: 'DOOR',
      defaultUnit: 'GRAM',
      defaultQuantity: 190,
      defaultShelfLifeDays: 30,
      defaultPrice: 1950,
      currency: 'KZT',
      nutritionBasis: 'PER_100',
      nutrition: { caloriesKcal: 486, proteinG: 4.5, fatG: 47.0, carbsG: 11.0 },
      notes: 'После вскрытия хранить до 5 дней',
      usageCount: 3,
    },
    {
      id: 'tpl-manty',
      name: 'Манты домашние с говядиной',
      brand: 'Беккер',
      category: 'FROZEN',
      defaultZone: 'FREEZER',
      defaultUnit: 'GRAM',
      defaultQuantity: 700,
      defaultShelfLifeDays: 90,
      defaultPrice: 2490,
      currency: 'KZT',
      nutritionBasis: 'PER_100',
      nutrition: { caloriesKcal: 245, proteinG: 11.5, fatG: 11.8, carbsG: 23.0 },
      notes: 'Держать при −18°C',
      usageCount: 4,
    },
    {
      id: 'tpl-kazy',
      name: 'Казы варёное',
      brand: 'Фермерское',
      category: 'MEAT',
      defaultZone: 'MAIN',
      defaultUnit: 'GRAM',
      defaultQuantity: 350,
      defaultShelfLifeDays: 10,
      defaultPrice: 3850,
      currency: 'KZT',
      nutritionBasis: 'PER_100',
      nutrition: { caloriesKcal: 368, proteinG: 16.5, fatG: 33.0, carbsG: 0.5 },
      notes: 'Нарезка в вакууме',
      usageCount: 3,
    },
    {
      id: 'tpl-kefir',
      name: 'Кефир 2,5%',
      brand: 'ФудМастер',
      category: 'DAIRY',
      defaultZone: 'DOOR',
      defaultUnit: 'MILLILITER',
      defaultQuantity: 900,
      defaultShelfLifeDays: 10,
      defaultPrice: 590,
      currency: 'KZT',
      nutritionBasis: 'PER_100',
      nutrition: { caloriesKcal: 53, proteinG: 3.0, fatG: 2.5, carbsG: 4.0 },
      notes: null,
      usageCount: 4,
    },
    {
      id: 'tpl-flatbread',
      name: 'Лепёшка тандырная',
      brand: 'Пекарня №1',
      category: 'BAKERY',
      defaultZone: 'MAIN',
      defaultUnit: 'PIECE',
      defaultQuantity: 2,
      defaultShelfLifeDays: 3,
      defaultPrice: 340,
      currency: 'KZT',
      nutritionBasis: 'PER_UNIT',
      nutrition: { caloriesKcal: 265, proteinG: 7.5, fatG: 3.2, carbsG: 51.0 },
      notes: null,
      usageCount: 3,
    },
    {
      id: 'tpl-banana',
      name: 'Бананы',
      brand: null,
      category: 'FRUITS',
      defaultZone: 'CRISPER',
      defaultUnit: 'PIECE',
      defaultQuantity: 5,
      defaultShelfLifeDays: 5,
      defaultPrice: 860,
      currency: 'KZT',
      nutritionBasis: 'PER_UNIT',
      nutrition: { caloriesKcal: 105, proteinG: 1.3, fatG: 0.4, carbsG: 27.0 },
      notes: null,
      usageCount: 5,
    },
  ]

  return base.map(t => ({
    ...t,
    lastUsedAt: created,
    createdAt: created,
    updatedAt: created,
  }))
}

function buildSeedItems(templates: FoodTemplateDto[]): FridgeItemDto[] {
  const today = toLocalDateString()
  const now = nowIso()

  const plan: Array<{
    id: string
    templateId: string
    quantity?: number
    purchasedOffset: number
    expiresOffset: number
    openedOffset?: number
    notes?: string | null
  }> = [
    { id: 'item-chicken', templateId: 'tpl-chicken', purchasedOffset: -5, expiresOffset: -1, notes: 'Срочно проверить!' },
    { id: 'item-milk', templateId: 'tpl-milk', quantity: 450, purchasedOffset: -5, expiresOffset: 0, openedOffset: -3, notes: 'Осталось полбутылки на кофе' },
    { id: 'item-avocado', templateId: 'tpl-avocado', quantity: 1, purchasedOffset: -3, expiresOffset: 1, notes: 'На утренний тост' },
    { id: 'item-yogurt', templateId: 'tpl-yogurt', purchasedOffset: -8, expiresOffset: 2 },
    { id: 'item-bread', templateId: 'tpl-bread', quantity: 220, purchasedOffset: -2, expiresOffset: 3 },
    { id: 'item-cottage', templateId: 'tpl-cottage', purchasedOffset: -2, expiresOffset: 5 },
    { id: 'item-tomato', templateId: 'tpl-tomato', purchasedOffset: -1, expiresOffset: 6 },
    { id: 'item-broccoli', templateId: 'tpl-broccoli', purchasedOffset: -1, expiresOffset: 7 },
    { id: 'item-kazy', templateId: 'tpl-kazy', quantity: 280, purchasedOffset: -2, expiresOffset: 8 },
    { id: 'item-mozzarella', templateId: 'tpl-mozzarella', purchasedOffset: -3, expiresOffset: 9 },
    { id: 'item-eggs', templateId: 'tpl-eggs', quantity: 7, purchasedOffset: -4, expiresOffset: 18 },
    { id: 'item-pesto', templateId: 'tpl-pesto', quantity: 140, purchasedOffset: -2, expiresOffset: 24, openedOffset: -1 },
    { id: 'item-manty', templateId: 'tpl-manty', purchasedOffset: -10, expiresOffset: 80 },
  ]

  const tplMap = new Map(templates.map(t => [t.id, t]))

  return plan.flatMap((entry) => {
    const tpl = tplMap.get(entry.templateId)
    if (!tpl) return []
    return [{
      id: entry.id,
      templateId: tpl.id,
      name: tpl.name,
      brand: tpl.brand,
      category: tpl.category,
      zone: tpl.defaultZone,
      quantity: entry.quantity ?? tpl.defaultQuantity,
      initialQuantity: tpl.defaultQuantity,
      unit: tpl.defaultUnit,
      price: tpl.defaultPrice,
      currency: tpl.currency,
      nutritionBasis: tpl.nutritionBasis,
      nutrition: { ...tpl.nutrition },
      purchasedAt: addDaysToDate(today, entry.purchasedOffset),
      expiresAt: addDaysToDate(today, entry.expiresOffset),
      openedAt: entry.openedOffset !== undefined ? addDaysToDate(today, entry.openedOffset) : null,
      notes: entry.notes ?? tpl.notes,
      createdAt: now,
      updatedAt: now,
    }]
  })
}

function getGoalSnapshot(settings: FridgeSettingsDto) {
  const profile = settings.nutritionProfile ?? DEFAULT_NUTRITION_PROFILE
  const calc = calculateDailyNutrition(profile)
  const calorieGoal = settings.dailyCalorieGoal || calc.targetCalories
  return {
    calorieGoalSnapshot: calorieGoal,
    proteinGoalG: calc.proteinG,
    fatGoalG: calc.fatG,
    carbsGoalG: calc.carbsG,
  }
}

function recalculateDayTotals(day: DiaryDayDto): DiaryDayDto {
  let kcal = 0
  let protein = 0
  let fat = 0
  let carbs = 0
  let cost = 0
  for (const e of day.entries) {
    kcal += e.caloriesKcal
    protein += e.proteinG
    fat += e.fatG
    carbs += e.carbsG
    cost += e.cost
  }
  day.totalCaloriesKcal = Math.round(kcal)
  day.totalProteinG = round1(protein)
  day.totalFatG = round1(fat)
  day.totalCarbsG = round1(carbs)
  day.totalCost = round2(cost)
  return day
}

function buildSeedDiaryDays(settings: FridgeSettingsDto): DiaryDayDto[] {
  const today = toLocalDateString()
  const yesterday = addDaysToDate(today, -1)
  const twoDaysAgo = addDaysToDate(today, -2)
  const now = nowIso()
  const goals = getGoalSnapshot(settings)

  const todayDay: DiaryDayDto = recalculateDayTotals({
    id: 'day-today',
    date: today,
    status: 'OPEN',
    ...goals,
    totalCaloriesKcal: 0,
    totalProteinG: 0,
    totalFatG: 0,
    totalCarbsG: 0,
    totalCost: 0,
    currency: settings.currency,
    notes: null,
    archivedAt: null,
    createdAt: now,
    updatedAt: now,
    entries: [
      {
        id: 'de-today-1',
        date: today,
        mealType: 'BREAKFAST',
        fridgeItemId: 'item-eggs',
        templateId: 'tpl-eggs',
        name: 'Яйца куриные С0 (омлет)',
        category: 'GRAINS',
        quantity: 3,
        unit: 'PIECE',
        caloriesKcal: 258,
        proteinG: 21,
        fatG: 18.9,
        carbsG: 1.2,
        cost: 234,
        currency: 'KZT',
        notes: null,
        eatenAt: now,
      },
      {
        id: 'de-today-2',
        date: today,
        mealType: 'BREAKFAST',
        fridgeItemId: 'item-bread',
        templateId: 'tpl-bread',
        name: 'Хлеб цельнозерновой с авокадо',
        category: 'BAKERY',
        quantity: 70,
        unit: 'GRAM',
        caloriesKcal: 173,
        proteinG: 6.4,
        fatG: 2.4,
        carbsG: 30.1,
        cost: 76,
        currency: 'KZT',
        notes: null,
        eatenAt: now,
      },
      {
        id: 'de-today-3',
        date: today,
        mealType: 'LUNCH',
        fridgeItemId: 'item-pesto',
        templateId: 'tpl-pesto',
        name: 'Паста с соусом песто',
        category: 'SAUCES',
        quantity: 220,
        unit: 'GRAM',
        caloriesKcal: 495,
        proteinG: 16.5,
        fatG: 19.2,
        carbsG: 63.0,
        cost: 680,
        currency: 'KZT',
        notes: null,
        eatenAt: now,
      },
    ],
  })

  const yesterdayDay: DiaryDayDto = recalculateDayTotals({
    id: 'day-yesterday',
    date: yesterday,
    status: 'ARCHIVED',
    ...goals,
    totalCaloriesKcal: 0,
    totalProteinG: 0,
    totalFatG: 0,
    totalCarbsG: 0,
    totalCost: 0,
    currency: settings.currency,
    notes: 'Уложился в норму, вечером была пробежка 5 км',
    archivedAt: now,
    createdAt: now,
    updatedAt: now,
    entries: [
      {
        id: 'de-y1',
        date: yesterday,
        mealType: 'BREAKFAST',
        fridgeItemId: null,
        templateId: 'tpl-cottage',
        name: 'Творог 5% с бананом',
        category: 'DAIRY',
        quantity: 200,
        unit: 'GRAM',
        caloriesKcal: 347,
        proteinG: 33.3,
        fatG: 10.4,
        carbsG: 33.0,
        cost: 680,
        currency: 'KZT',
        notes: null,
        eatenAt: now,
      },
      {
        id: 'de-y2',
        date: yesterday,
        mealType: 'LUNCH',
        fridgeItemId: null,
        templateId: 'tpl-chicken',
        name: 'Куриная грудка с рисом и брокколи',
        category: 'MEAT',
        quantity: 420,
        unit: 'GRAM',
        caloriesKcal: 685,
        proteinG: 56.0,
        fatG: 11.5,
        carbsG: 86.0,
        cost: 1290,
        currency: 'KZT',
        notes: null,
        eatenAt: now,
      },
      {
        id: 'de-y3',
        date: yesterday,
        mealType: 'DINNER',
        fridgeItemId: null,
        templateId: 'tpl-manty',
        name: 'Манты домашние (порция)',
        category: 'FROZEN',
        quantity: 300,
        unit: 'GRAM',
        caloriesKcal: 735,
        proteinG: 34.5,
        fatG: 35.4,
        carbsG: 69.0,
        cost: 1067,
        currency: 'KZT',
        notes: null,
        eatenAt: now,
      },
      {
        id: 'de-y4',
        date: yesterday,
        mealType: 'SNACK',
        fridgeItemId: null,
        templateId: 'tpl-ayran',
        name: 'Айран 1,5%',
        category: 'DAIRY',
        quantity: 300,
        unit: 'MILLILITER',
        caloriesKcal: 126,
        proteinG: 8.7,
        fatG: 4.5,
        carbsG: 12.3,
        cost: 180,
        currency: 'KZT',
        notes: null,
        eatenAt: now,
      },
    ],
  })

  const twoDaysAgoDay: DiaryDayDto = recalculateDayTotals({
    id: 'day-two-days-ago',
    date: twoDaysAgo,
    status: 'ARCHIVED',
    ...goals,
    totalCaloriesKcal: 0,
    totalProteinG: 0,
    totalFatG: 0,
    totalCarbsG: 0,
    totalCost: 0,
    currency: settings.currency,
    notes: 'Семейный ужин с казы',
    archivedAt: now,
    createdAt: now,
    updatedAt: now,
    entries: [
      {
        id: 'de-td1',
        date: twoDaysAgo,
        mealType: 'BREAKFAST',
        fridgeItemId: null,
        templateId: 'tpl-yogurt',
        name: 'Йогурт греческий с мёдом',
        category: 'DAIRY',
        quantity: 250,
        unit: 'GRAM',
        caloriesKcal: 265,
        proteinG: 20.0,
        fatG: 5.0,
        carbsG: 36.0,
        cost: 610,
        currency: 'KZT',
        notes: null,
        eatenAt: now,
      },
      {
        id: 'de-td2',
        date: twoDaysAgo,
        mealType: 'LUNCH',
        fridgeItemId: null,
        templateId: 'tpl-flatbread',
        name: 'Лагман и лепёшка тандырная',
        category: 'READY_MEAL',
        quantity: 1,
        unit: 'PIECE',
        caloriesKcal: 860,
        proteinG: 34.0,
        fatG: 28.0,
        carbsG: 118.0,
        cost: 2200,
        currency: 'KZT',
        notes: 'Обед в кафе',
        eatenAt: now,
      },
      {
        id: 'de-td3',
        date: twoDaysAgo,
        mealType: 'DINNER',
        fridgeItemId: null,
        templateId: 'tpl-kazy',
        name: 'Казы варёное с салатом',
        category: 'MEAT',
        quantity: 220,
        unit: 'GRAM',
        caloriesKcal: 810,
        proteinG: 36.3,
        fatG: 72.6,
        carbsG: 4.5,
        cost: 2420,
        currency: 'KZT',
        notes: null,
        eatenAt: now,
      },
    ],
  })

  return [todayDay, yesterdayDay, twoDaysAgoDay]
}

export class MockFoodRepository implements FoodRepository {
  readonly mode = 'mock' as const

  private memoryItems: FridgeItemDto[] | null = null
  private memoryTemplates: FoodTemplateDto[] | null = null
  private memorySettings: FridgeSettingsDto | null = null
  private memoryDiaryDays: DiaryDayDto[] | null = null

  private ensureSeeded(): void {
    if (import.meta.client) {
      if (this.memorySettings === null) {
        const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS)
        this.memorySettings = raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS }
        if (!raw) {
          localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(this.memorySettings))
        }
      }
      if (this.memoryTemplates === null) {
        const raw = localStorage.getItem(STORAGE_KEYS.TEMPLATES)
        this.memoryTemplates = raw ? JSON.parse(raw) : buildSeedTemplates()
        if (!raw) {
          localStorage.setItem(STORAGE_KEYS.TEMPLATES, JSON.stringify(this.memoryTemplates))
        }
      }
      if (this.memoryItems === null) {
        const raw = localStorage.getItem(STORAGE_KEYS.ITEMS)
        this.memoryItems = raw ? JSON.parse(raw) : buildSeedItems(this.memoryTemplates!)
        if (!raw) {
          localStorage.setItem(STORAGE_KEYS.ITEMS, JSON.stringify(this.memoryItems))
        }
      }
      if (this.memoryDiaryDays === null) {
        const raw = localStorage.getItem(STORAGE_KEYS.DIARY_DAYS)
        this.memoryDiaryDays = raw ? JSON.parse(raw) : buildSeedDiaryDays(this.memorySettings!)
        if (!raw) {
          localStorage.setItem(STORAGE_KEYS.DIARY_DAYS, JSON.stringify(this.memoryDiaryDays))
        }
      }
    }
    else {
      if (this.memorySettings === null) this.memorySettings = { ...DEFAULT_SETTINGS }
      if (this.memoryTemplates === null) this.memoryTemplates = buildSeedTemplates()
      if (this.memoryItems === null) this.memoryItems = buildSeedItems(this.memoryTemplates)
      if (this.memoryDiaryDays === null) this.memoryDiaryDays = buildSeedDiaryDays(this.memorySettings)
    }
  }

  private persist(): void {
    if (!import.meta.client) return
    if (this.memoryItems) localStorage.setItem(STORAGE_KEYS.ITEMS, JSON.stringify(this.memoryItems))
    if (this.memoryTemplates) localStorage.setItem(STORAGE_KEYS.TEMPLATES, JSON.stringify(this.memoryTemplates))
    if (this.memorySettings) localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(this.memorySettings))
    if (this.memoryDiaryDays) localStorage.setItem(STORAGE_KEYS.DIARY_DAYS, JSON.stringify(this.memoryDiaryDays))
  }

  private cloneDay(day: DiaryDayDto): DiaryDayDto {
    return {
      ...day,
      entries: day.entries.map(e => ({ ...e })),
    }
  }

  private getOrCreateDay(date: string): DiaryDayDto {
    this.ensureSeeded()
    let day = this.memoryDiaryDays!.find(d => d.date === date)
    if (!day) {
      const now = nowIso()
      const goals = getGoalSnapshot(this.memorySettings!)
      day = {
        id: generateId(),
        date,
        status: 'OPEN',
        ...goals,
        totalCaloriesKcal: 0,
        totalProteinG: 0,
        totalFatG: 0,
        totalCarbsG: 0,
        totalCost: 0,
        currency: this.memorySettings!.currency,
        notes: null,
        archivedAt: null,
        entries: [],
        createdAt: now,
        updatedAt: now,
      }
      this.memoryDiaryDays!.unshift(day)
      this.persist()
    }
    return day
  }

  private upsertTemplateFromItem(payload: {
    templateId?: string | null
    name: string
    brand?: string | null
    category: FridgeItemDto['category']
    zone: FridgeItemDto['zone']
    unit: FridgeItemDto['unit']
    quantity: number
    price: number
    currency: FridgeItemDto['currency']
    nutritionBasis: FridgeItemDto['nutritionBasis']
    nutrition: FridgeItemDto['nutrition']
    notes?: string | null
    defaultShelfLifeDays?: number
  }): FoodTemplateDto {
    this.ensureSeeded()
    const now = nowIso()
    const normalizedName = payload.name.trim().toLowerCase()
    const existing = this.memoryTemplates!.find(
      t =>
        (payload.templateId && t.id === payload.templateId)
        || t.name.trim().toLowerCase() === normalizedName,
    )

    if (existing) {
      existing.name = payload.name.trim()
      existing.brand = payload.brand ?? existing.brand
      existing.category = payload.category
      existing.defaultZone = payload.zone
      existing.defaultUnit = payload.unit
      existing.defaultQuantity = payload.quantity > 0 ? payload.quantity : existing.defaultQuantity
      existing.defaultPrice = payload.price
      existing.currency = payload.currency
      existing.nutritionBasis = payload.nutritionBasis
      existing.nutrition = { ...payload.nutrition }
      if (payload.defaultShelfLifeDays && payload.defaultShelfLifeDays > 0) {
        existing.defaultShelfLifeDays = payload.defaultShelfLifeDays
      }
      if (payload.notes !== undefined) {
        existing.notes = payload.notes
      }
      existing.usageCount += 1
      existing.lastUsedAt = now
      existing.updatedAt = now
      return existing
    }

    const created: FoodTemplateDto = {
      id: generateId(),
      name: payload.name.trim(),
      brand: payload.brand ?? null,
      category: payload.category,
      defaultZone: payload.zone,
      defaultUnit: payload.unit,
      defaultQuantity: payload.quantity,
      defaultShelfLifeDays: payload.defaultShelfLifeDays ?? 7,
      defaultPrice: payload.price,
      currency: payload.currency,
      nutritionBasis: payload.nutritionBasis,
      nutrition: { ...payload.nutrition },
      notes: payload.notes ?? null,
      usageCount: 1,
      lastUsedAt: now,
      createdAt: now,
      updatedAt: now,
    }
    this.memoryTemplates!.unshift(created)
    return created
  }

  async checkHealth(): Promise<HealthResponseDto> {
    return {
      status: 'UP',
      service: 'mock-local-storage',
      timestamp: nowIso(),
    }
  }

  async listItems(query?: FridgeItemsQuery): Promise<FridgeItemDto[]> {
    this.ensureSeeded()
    const settings = this.memorySettings!
    let list = this.memoryItems!.map(item => ({ ...item, nutrition: { ...item.nutrition } }))

    if (query?.search) {
      const q = query.search.trim().toLowerCase()
      list = list.filter(
        i =>
          i.name.toLowerCase().includes(q)
          || (i.brand && i.brand.toLowerCase().includes(q))
          || (i.notes && i.notes.toLowerCase().includes(q)),
      )
    }

    if (query?.category && query.category !== 'ALL') {
      list = list.filter(i => i.category === query.category)
    }

    if (query?.zone && query.zone !== 'ALL') {
      list = list.filter(i => i.zone === query.zone)
    }

    if (query?.status && query.status !== 'ALL') {
      list = list.filter((i) => {
        const status = calcExpiryStatus(calcDaysLeft(i.expiresAt), settings)
        return status === query.status
      })
    }

    const dir = query?.sortDir === 'desc' ? -1 : 1
    const sortBy = query?.sortBy ?? 'expiresAt'
    list.sort((a, b) => {
      if (sortBy === 'expiresAt') return a.expiresAt.localeCompare(b.expiresAt) * dir
      if (sortBy === 'createdAt') return a.createdAt.localeCompare(b.createdAt) * dir
      if (sortBy === 'price') return (calcRemainingValue(a) - calcRemainingValue(b)) * dir
      if (sortBy === 'calories') {
        const cA = calcTotalNutrition(a.quantity, a.unit, a.nutritionBasis, a.nutrition).caloriesKcal
        const cB = calcTotalNutrition(b.quantity, b.unit, b.nutritionBasis, b.nutrition).caloriesKcal
        return (cA - cB) * dir
      }
      return a.name.localeCompare(b.name, 'ru') * dir
    })

    return list
  }

  async getItem(id: string): Promise<FridgeItemDto> {
    this.ensureSeeded()
    const found = this.memoryItems!.find(i => i.id === id)
    if (!found) throw new Error('Продукт не найден')
    return { ...found, nutrition: { ...found.nutrition } }
  }

  async createItem(payload: CreateFridgeItemRequest): Promise<FridgeItemDto> {
    this.ensureSeeded()
    const now = nowIso()
    const currency = payload.currency ?? this.memorySettings!.currency

    let templateId = payload.templateId ?? null
    if (payload.saveAsTemplate !== false) {
      const tpl = this.upsertTemplateFromItem({
        templateId,
        name: payload.name,
        brand: payload.brand,
        category: payload.category,
        zone: payload.zone,
        unit: payload.unit,
        quantity: payload.quantity,
        price: payload.price,
        currency,
        nutritionBasis: payload.nutritionBasis,
        nutrition: payload.nutrition,
        notes: payload.notes,
        defaultShelfLifeDays: payload.defaultShelfLifeDays,
      })
      templateId = tpl.id
    }

    const item: FridgeItemDto = {
      id: generateId(),
      templateId,
      name: payload.name.trim(),
      brand: payload.brand?.trim() || null,
      category: payload.category,
      zone: payload.zone,
      quantity: payload.quantity,
      initialQuantity: payload.quantity,
      unit: payload.unit,
      price: payload.price,
      currency,
      nutritionBasis: payload.nutritionBasis,
      nutrition: { ...payload.nutrition },
      purchasedAt: payload.purchasedAt,
      expiresAt: payload.expiresAt,
      openedAt: payload.openedAt ?? null,
      notes: payload.notes?.trim() || null,
      createdAt: now,
      updatedAt: now,
    }

    this.memoryItems!.unshift(item)
    this.persist()
    return { ...item, nutrition: { ...item.nutrition } }
  }

  async updateItem(id: string, payload: UpdateFridgeItemRequest): Promise<FridgeItemDto> {
    this.ensureSeeded()
    const idx = this.memoryItems!.findIndex(i => i.id === id)
    if (idx === -1) throw new Error('Продукт не найден')
    const existing = this.memoryItems![idx]!
    const updated: FridgeItemDto = {
      ...existing,
      name: payload.name !== undefined ? payload.name.trim() : existing.name,
      brand: payload.brand !== undefined ? (payload.brand?.trim() || null) : existing.brand,
      category: payload.category ?? existing.category,
      zone: payload.zone ?? existing.zone,
      quantity: payload.quantity !== undefined ? payload.quantity : existing.quantity,
      initialQuantity: payload.quantity !== undefined
        ? Math.max(existing.initialQuantity, payload.quantity)
        : existing.initialQuantity,
      unit: payload.unit ?? existing.unit,
      price: payload.price !== undefined ? payload.price : existing.price,
      currency: payload.currency ?? existing.currency,
      nutritionBasis: payload.nutritionBasis ?? existing.nutritionBasis,
      nutrition: payload.nutrition ? { ...payload.nutrition } : { ...existing.nutrition },
      purchasedAt: payload.purchasedAt ?? existing.purchasedAt,
      expiresAt: payload.expiresAt ?? existing.expiresAt,
      openedAt: payload.openedAt !== undefined ? payload.openedAt : existing.openedAt,
      notes: payload.notes !== undefined ? (payload.notes?.trim() || null) : existing.notes,
      updatedAt: nowIso(),
    }

    if (payload.saveAsTemplate) {
      const tpl = this.upsertTemplateFromItem({
        templateId: updated.templateId,
        name: updated.name,
        brand: updated.brand,
        category: updated.category,
        zone: updated.zone,
        unit: updated.unit,
        quantity: updated.initialQuantity,
        price: updated.price,
        currency: updated.currency,
        nutritionBasis: updated.nutritionBasis,
        nutrition: updated.nutrition,
        notes: updated.notes,
      })
      updated.templateId = tpl.id
    }

    this.memoryItems![idx] = updated
    this.persist()
    return { ...updated, nutrition: { ...updated.nutrition } }
  }

  async consumeItem(id: string, payload: ConsumeFridgeItemRequest): Promise<FridgeItemDto | null> {
    this.ensureSeeded()
    const idx = this.memoryItems!.findIndex(i => i.id === id)
    if (idx === -1) throw new Error('Продукт не найден')
    const existing = this.memoryItems![idx]!
    const nextQty = round2(existing.quantity - payload.amount)
    if (nextQty <= 0.001) {
      this.memoryItems!.splice(idx, 1)
      this.persist()
      return null
    }
    existing.quantity = nextQty
    existing.updatedAt = nowIso()
    this.persist()
    return { ...existing, nutrition: { ...existing.nutrition } }
  }

  async deleteItem(id: string): Promise<void> {
    this.ensureSeeded()
    this.memoryItems = this.memoryItems!.filter(i => i.id !== id)
    this.persist()
  }

  async getSummary(): Promise<FridgeSummaryDto> {
    this.ensureSeeded()
    const settings = this.memorySettings!
    let expiredCount = 0
    let expiringSoonCount = 0
    let freshCount = 0
    let totalValue = 0
    let atRiskValue = 0
    let totalCaloriesKcal = 0
    let totalProteinG = 0
    let totalFatG = 0
    let totalCarbsG = 0

    for (const item of this.memoryItems!) {
      const daysLeft = calcDaysLeft(item.expiresAt)
      const status = calcExpiryStatus(daysLeft, settings)
      const value = calcRemainingValue(item)
      const nutrition = calcTotalNutrition(item.quantity, item.unit, item.nutritionBasis, item.nutrition)

      totalValue += value
      if (status === 'EXPIRED') {
        expiredCount += 1
        atRiskValue += value
      }
      else if (status === 'EXPIRING_SOON') {
        expiringSoonCount += 1
        atRiskValue += value
      }
      else {
        freshCount += 1
      }

      totalCaloriesKcal += nutrition.caloriesKcal
      totalProteinG += nutrition.proteinG
      totalFatG += nutrition.fatG
      totalCarbsG += nutrition.carbsG
    }

    return {
      totalItems: this.memoryItems!.length,
      expiredCount,
      expiringSoonCount,
      freshCount,
      totalValue: round2(totalValue),
      atRiskValue: round2(atRiskValue),
      totalCaloriesKcal: Math.round(totalCaloriesKcal),
      totalProteinG: round1(totalProteinG),
      totalFatG: round1(totalFatG),
      totalCarbsG: round1(totalCarbsG),
      currency: settings.currency,
    }
  }

  async listTemplates(search?: string): Promise<FoodTemplateDto[]> {
    this.ensureSeeded()
    let list = this.memoryTemplates!.map(t => ({ ...t, nutrition: { ...t.nutrition } }))
    if (search) {
      const q = search.trim().toLowerCase()
      list = list.filter(
        t =>
          t.name.toLowerCase().includes(q)
          || (t.brand && t.brand.toLowerCase().includes(q)),
      )
    }
    list.sort((a, b) => b.usageCount - a.usageCount || a.name.localeCompare(b.name, 'ru'))
    return list
  }

  async createTemplate(payload: CreateFoodTemplateRequest): Promise<FoodTemplateDto> {
    this.ensureSeeded()
    const now = nowIso()
    const created: FoodTemplateDto = {
      id: generateId(),
      name: payload.name.trim(),
      brand: payload.brand?.trim() || null,
      category: payload.category,
      defaultZone: payload.defaultZone,
      defaultUnit: payload.defaultUnit,
      defaultQuantity: payload.defaultQuantity,
      defaultShelfLifeDays: payload.defaultShelfLifeDays,
      defaultPrice: payload.defaultPrice,
      currency: payload.currency ?? this.memorySettings!.currency,
      nutritionBasis: payload.nutritionBasis,
      nutrition: { ...payload.nutrition },
      notes: payload.notes?.trim() || null,
      usageCount: 0,
      lastUsedAt: null,
      createdAt: now,
      updatedAt: now,
    }
    this.memoryTemplates!.unshift(created)
    this.persist()
    return { ...created, nutrition: { ...created.nutrition } }
  }

  async updateTemplate(id: string, payload: UpdateFoodTemplateRequest): Promise<FoodTemplateDto> {
    this.ensureSeeded()
    const idx = this.memoryTemplates!.findIndex(t => t.id === id)
    if (idx === -1) throw new Error('Шаблон продукта не найден')
    const existing = this.memoryTemplates![idx]!
    const updated: FoodTemplateDto = {
      ...existing,
      ...payload,
      name: payload.name !== undefined ? payload.name.trim() : existing.name,
      brand: payload.brand !== undefined ? (payload.brand?.trim() || null) : existing.brand,
      notes: payload.notes !== undefined ? (payload.notes?.trim() || null) : existing.notes,
      nutrition: payload.nutrition ? { ...payload.nutrition } : { ...existing.nutrition },
      updatedAt: nowIso(),
    }
    this.memoryTemplates![idx] = updated
    this.persist()
    return { ...updated, nutrition: { ...updated.nutrition } }
  }

  async deleteTemplate(id: string): Promise<void> {
    this.ensureSeeded()
    this.memoryTemplates = this.memoryTemplates!.filter(t => t.id !== id)
    this.persist()
  }

  async getSettings(): Promise<FridgeSettingsDto> {
    this.ensureSeeded()
    return { ...this.memorySettings! }
  }

  async updateSettings(payload: FridgeSettingsDto): Promise<FridgeSettingsDto> {
    this.ensureSeeded()
    this.memorySettings = {
      dangerThresholdDays: Math.max(-3, Math.min(7, Math.round(payload.dangerThresholdDays))),
      warningThresholdDays: Math.max(
        Math.max(0, Math.round(payload.dangerThresholdDays)) + 1,
        Math.min(30, Math.round(payload.warningThresholdDays)),
      ),
      currency: payload.currency,
      dailyCalorieGoal: Math.max(500, Math.min(10_000, Math.round(payload.dailyCalorieGoal))),
      nutritionProfile: payload.nutritionProfile !== undefined
        ? (payload.nutritionProfile ? { ...payload.nutritionProfile } : null)
        : this.memorySettings!.nutritionProfile,
    }
    // Синхронизируем цели для незаархивированных (OPEN) дней
    const goals = getGoalSnapshot(this.memorySettings)
    for (const day of this.memoryDiaryDays!) {
      if (day.status === 'OPEN') {
        day.calorieGoalSnapshot = goals.calorieGoalSnapshot
        day.proteinGoalG = goals.proteinGoalG
        day.fatGoalG = goals.fatGoalG
        day.carbsGoalG = goals.carbsGoalG
        day.currency = this.memorySettings.currency
      }
    }
    this.persist()
    return { ...this.memorySettings }
  }

  // ---- Дневник калорий и архив дней ----

  async getDiaryDay(date: string): Promise<DiaryDayDto> {
    const day = this.getOrCreateDay(date)
    if (day.status === 'OPEN') {
      const goals = getGoalSnapshot(this.memorySettings!)
      day.calorieGoalSnapshot = goals.calorieGoalSnapshot
      day.proteinGoalG = goals.proteinGoalG
      day.fatGoalG = goals.fatGoalG
      day.carbsGoalG = goals.carbsGoalG
    }
    return this.cloneDay(day)
  }

  async listDiaryHistory(): Promise<DiaryDayDto[]> {
    this.ensureSeeded()
    return this.memoryDiaryDays!
      .filter(d => d.status === 'ARCHIVED')
      .sort((a, b) => b.date.localeCompare(a.date))
      .map(d => this.cloneDay(d))
  }

  async addDiaryEntry(date: string, payload: CreateDiaryEntryRequest): Promise<DiaryDayDto> {
    const day = this.getOrCreateDay(date)
    if (day.status === 'ARCHIVED') {
      throw new Error('Этот день уже в архиве. Сначала откройте его снова для редактирования.')
    }

    const now = nowIso()
    const entry: DiaryEntryDto = {
      id: generateId(),
      date,
      mealType: payload.mealType,
      fridgeItemId: payload.fridgeItemId ?? null,
      templateId: payload.templateId ?? null,
      name: payload.name.trim(),
      category: payload.category,
      quantity: payload.quantity,
      unit: payload.unit,
      caloriesKcal: Math.round(payload.caloriesKcal),
      proteinG: round1(payload.proteinG),
      fatG: round1(payload.fatG),
      carbsG: round1(payload.carbsG),
      cost: round2(payload.cost ?? 0),
      currency: payload.currency ?? this.memorySettings!.currency,
      notes: payload.notes?.trim() || null,
      eatenAt: now,
    }

    day.entries.push(entry)
    recalculateDayTotals(day)
    day.updatedAt = now

    if (payload.deductFromFridge && payload.fridgeItemId) {
      const itemIdx = this.memoryItems!.findIndex(i => i.id === payload.fridgeItemId)
      if (itemIdx !== -1) {
        const item = this.memoryItems![itemIdx]!
        const nextQty = round2(item.quantity - payload.quantity)
        if (nextQty <= 0.001) {
          this.memoryItems!.splice(itemIdx, 1)
        }
        else {
          item.quantity = nextQty
          item.updatedAt = now
        }
      }
    }

    this.persist()
    return this.cloneDay(day)
  }

  async deleteDiaryEntry(date: string, entryId: string): Promise<DiaryDayDto> {
    const day = this.getOrCreateDay(date)
    if (day.status === 'ARCHIVED') {
      throw new Error('Этот день уже в архиве. Сначала откройте его снова.')
    }
    day.entries = day.entries.filter(e => e.id !== entryId)
    recalculateDayTotals(day)
    day.updatedAt = nowIso()
    this.persist()
    return this.cloneDay(day)
  }

  async archiveDiaryDay(date: string, payload?: ArchiveDiaryDayRequest): Promise<DiaryDayDto> {
    const day = this.getOrCreateDay(date)
    const goals = getGoalSnapshot(this.memorySettings!)
    day.calorieGoalSnapshot = goals.calorieGoalSnapshot
    day.proteinGoalG = goals.proteinGoalG
    day.fatGoalG = goals.fatGoalG
    day.carbsGoalG = goals.carbsGoalG
    recalculateDayTotals(day)
    day.status = 'ARCHIVED'
    day.notes = payload?.notes?.trim() || day.notes
    day.archivedAt = nowIso()
    day.updatedAt = nowIso()
    this.persist()
    return this.cloneDay(day)
  }

  async reopenDiaryDay(date: string): Promise<DiaryDayDto> {
    const day = this.getOrCreateDay(date)
    day.status = 'OPEN'
    day.archivedAt = null
    day.updatedAt = nowIso()
    this.persist()
    return this.cloneDay(day)
  }

  async deleteDiaryDay(date: string): Promise<void> {
    this.ensureSeeded()
    this.memoryDiaryDays = this.memoryDiaryDays!.filter(d => d.date !== date)
    this.persist()
  }

  async exportAll(): Promise<ExportBundleDto> {
    this.ensureSeeded()
    return {
      schemaVersion: 1,
      exportedAt: nowIso(),
      settings: { ...this.memorySettings! },
      templates: this.memoryTemplates!.map(t => ({ ...t, nutrition: { ...t.nutrition } })),
      items: this.memoryItems!.map(i => ({ ...i, nutrition: { ...i.nutrition } })),
      diaryDays: this.memoryDiaryDays!.map(d => this.cloneDay(d)),
    }
  }

  async importAll(bundle: ExportBundleDto): Promise<void> {
    this.ensureSeeded()
    if (!bundle || !Array.isArray(bundle.items) || !Array.isArray(bundle.templates)) {
      throw new Error('Неверный формат файла импорта')
    }
    this.memorySettings = { ...DEFAULT_SETTINGS, ...(bundle.settings ?? {}) }
    this.memoryTemplates = bundle.templates
    this.memoryItems = bundle.items
    if (Array.isArray(bundle.diaryDays)) {
      this.memoryDiaryDays = bundle.diaryDays
    }
    this.persist()
  }

  async resetDemoData(): Promise<void> {
    this.memorySettings = { ...DEFAULT_SETTINGS }
    this.memoryTemplates = buildSeedTemplates()
    this.memoryItems = buildSeedItems(this.memoryTemplates)
    this.memoryDiaryDays = buildSeedDiaryDays(this.memorySettings)
    this.persist()
  }
}
